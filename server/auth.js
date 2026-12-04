const encoder = new TextEncoder();
const COOKIE = '__Host-jb_session';
export const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
export const randomToken = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2, '0')).join('');
export async function hash(value) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))), x => x.toString(16).padStart(2, '0')).join(''); }
function safeEqual(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let diff = 0; for (let i=0;i<a.length;i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i); return diff === 0; }
export async function passwordHash(password, salt = randomToken().slice(0,32)) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256);
  return `pbkdf2:100000:${salt}:${Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join('')}`;
}
async function passwordMatches(password, stored) { const parts = stored.split(':'); return parts.length === 4 && parts[0] === 'pbkdf2' && safeEqual(await passwordHash(password, parts[2]), stored); }
export async function rateLimit(env, key, max=20, seconds=900) {
  const now = Math.floor(Date.now()/1000), expiry = now + seconds;
  const row = await env.DB.prepare('INSERT INTO auth_rate_limits(key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires_at<=? THEN 1 ELSE count+1 END, expires_at=CASE WHEN expires_at<=? THEN ? ELSE expires_at END RETURNING count').bind(key,expiry,now,now,expiry).first();
  return Number(row.count) <= max;
}
export async function getUser(request, env) {
  const cookies = request.headers.get('cookie') || '';
  const token = cookies.split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return await env.DB.prepare('SELECT u.id,u.email,u.name FROM auth_sessions s JOIN auth_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?').bind(await hash(token),new Date().toISOString()).first();
}
export function validOrigin(request) {
  const origin = request.headers.get('origin');
  return origin === new URL(request.url).origin;
}
async function loginResponse(env, user, expectedPasswordHash) {
  const token = randomToken(), now = new Date(), expires = new Date(now.getTime()+12*3600*1000);
  const guard=crypto.randomUUID();
  try { await env.DB.batch([
    env.DB.prepare('INSERT INTO auth_sessions(token_hash,user_id,expires_at,created_at) SELECT ?,id,?,? FROM auth_users WHERE id=? AND password_hash=?').bind(await hash(token),expires.toISOString(),now.toISOString(),user.id,expectedPasswordHash),
    env.DB.prepare('INSERT INTO mutation_guards(id,valid) VALUES(?,CASE WHEN changes()=1 THEN 1 ELSE 0 END)').bind(guard),
    env.DB.prepare('DELETE FROM auth_sessions WHERE expires_at<?').bind(now.toISOString()),
    env.DB.prepare('INSERT INTO auth_audit(id,user_id,action,created_at) VALUES(?,?,?,?)').bind(crypto.randomUUID(),user.id,'login',now.toISOString()),
    env.DB.prepare('DELETE FROM mutation_guards WHERE id=?').bind(guard),
  ]); } catch(error) { if(/constraint|mutation_guards/i.test(String(error.message)))return json({error:'De inloggegevens zijn intussen gewijzigd. Meld u opnieuw aan.'},401);throw error; }
  return json({authenticated:true,user:{id:user.id,email:user.email,name:user.name}},200,{'Set-Cookie':`${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`});
}
export async function handleAuth(request,env,user,{recoveryAvailable=false}={}) {
  const path = new URL(request.url).pathname;
  if (!path.startsWith('/api/auth/')) return null;
  if (path === '/api/auth/session' && request.method === 'GET') {
    const exists = await env.DB.prepare('SELECT id FROM auth_users LIMIT 1').first();
    return json({authenticated:!!user,user,needsSetup:!exists,recoveryAvailable});
  }
  if (request.method !== 'POST') return json({error:'Deze handeling is niet beschikbaar.'},405);
  if (!validOrigin(request)) return json({error:'Open de beheeromgeving via deze website.'},403);
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  if (!await rateLimit(env,`auth:${path}:${await hash(ip)}`,path.endsWith('login')?10:20,900)) return json({error:'Te veel pogingen. Probeer het over 15 minuten opnieuw.'},429);
  const body = await request.json().catch(()=>({}));
  if (path === '/api/auth/forgot-password') {
    const acknowledgement = () => json({ok:true,message:'Als dit e-mailadres bij het beheeraccount hoort en e-mail beschikbaar is, ontvangt u een herstelkoppeling. Deze is 30 minuten geldig.'},202);
    const email = String(body.email||'').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>254 || !recoveryAvailable) return acknowledgement();
    // The response does not reveal whether an owner with this address exists.
    if (!await rateLimit(env,`reset-address:${await hash(email)}`,2,900)) return acknowledgement();
    const record = await env.DB.prepare('SELECT id,email FROM auth_users WHERE email=?').bind(email).first();
    if (!record) return acknowledgement();
    const token = randomToken(), now = new Date().toISOString(), expiresAt = new Date(Date.now()+30*60000).toISOString();
    await env.DB.batch([
      env.DB.prepare('UPDATE auth_reset_tokens SET consumed_at=? WHERE user_id=? AND consumed_at IS NULL').bind(now,record.id),
      env.DB.prepare("UPDATE outbox SET status='cancelled',payload_json=json_remove(payload_json,'$.resetToken'),next_attempt_at=NULL WHERE kind='password_reset' AND json_extract(payload_json,'$.userId')=? AND status IN ('pending','failed')").bind(record.id),
      env.DB.prepare('INSERT INTO auth_reset_tokens(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').bind(await hash(token),record.id,expiresAt,now),
      env.DB.prepare("INSERT INTO outbox(id,kind,to_email,payload_json,status,attempts,created_at) VALUES(?,'password_reset',?,?,'pending',0,?)").bind(crypto.randomUUID(),record.email,JSON.stringify({userId:record.id,resetToken:token,expiresAt}),now),
      env.DB.prepare('INSERT INTO auth_audit(id,user_id,action,created_at) VALUES(?,?,?,?)').bind(crypto.randomUUID(),record.id,'password_reset_requested',now),
    ]);
    return acknowledgement();
  }
  if (path === '/api/auth/reset-password') {
    if (typeof body.newPassword!=='string'||body.newPassword.length<12||body.newPassword.length>128) return json({error:'Kies een nieuw wachtwoord van 12 tot 128 tekens.'},400);
    const invalid = () => json({error:'Deze herstelkoppeling is ongeldig, verlopen of al gebruikt. Vraag een nieuwe koppeling aan.'},400);
    if (typeof body.token!=='string'||!/^[a-f0-9]{64}$/.test(body.token)) return invalid();
    const tokenHash=await hash(body.token), now=new Date().toISOString();
    const record=await env.DB.prepare('SELECT u.id,u.email,u.name FROM auth_reset_tokens r JOIN auth_users u ON u.id=r.user_id WHERE r.token_hash=? AND r.consumed_at IS NULL AND r.expires_at>?').bind(tokenHash,now).first();
    if (!record) return invalid();
    const guard=crypto.randomUUID(), nextHash=await passwordHash(body.newPassword);
    try { await env.DB.batch([
      env.DB.prepare('UPDATE auth_reset_tokens SET consumed_at=? WHERE token_hash=? AND consumed_at IS NULL AND expires_at>?').bind(now,tokenHash,new Date().toISOString()),
      env.DB.prepare('INSERT INTO mutation_guards(id,valid) VALUES(?,CASE WHEN changes()=1 THEN 1 ELSE 0 END)').bind(guard),
      env.DB.prepare('UPDATE auth_users SET password_hash=?,updated_at=? WHERE id=?').bind(nextHash,now,record.id),
      env.DB.prepare('DELETE FROM auth_sessions WHERE user_id=?').bind(record.id),
      env.DB.prepare('UPDATE auth_reset_tokens SET consumed_at=? WHERE user_id=? AND consumed_at IS NULL').bind(now,record.id),
      env.DB.prepare("UPDATE outbox SET status=CASE WHEN status IN ('pending','failed') THEN 'cancelled' ELSE status END,payload_json=json_remove(payload_json,'$.resetToken') WHERE kind='password_reset' AND json_extract(payload_json,'$.userId')=?").bind(record.id),
      env.DB.prepare('INSERT INTO auth_audit(id,user_id,action,created_at) VALUES(?,?,?,?)').bind(crypto.randomUUID(),record.id,'password_reset_completed',now),
      env.DB.prepare('DELETE FROM mutation_guards WHERE id=?').bind(guard),
    ]); } catch(error) { if (/constraint|mutation_guards/i.test(String(error.message))) return invalid(); throw error; }
    return loginResponse(env,record,nextHash);
  }
  if (path === '/api/auth/logout') {
    const token = (request.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
    if (token) await env.DB.prepare('DELETE FROM auth_sessions WHERE token_hash=?').bind(await hash(token)).run();
    return json({ok:true},200,{'Set-Cookie':`${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`});
  }
  if (path === '/api/auth/setup') {
    const existing = await env.DB.prepare('SELECT id FROM auth_users LIMIT 1').first();
    if (existing) return json({error:'Het beheeraccount is al ingesteld. Log in.'},409);
    const expires = env.SETUP_EXPIRES_AT ? Date.parse(env.SETUP_EXPIRES_AT) : 0;
    if (!env.SETUP_TOKEN_HASH || !body.token || !Number.isFinite(expires) || expires <= Date.now() || !safeEqual(await hash(String(body.token)),env.SETUP_TOKEN_HASH)) return json({error:'Deze activatiekoppeling is ongeldig of verlopen.'},403);
    const email = String(body.email||'').trim().toLowerCase(), name = String(body.name||'').trim(), password = String(body.password||'');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>254 || !name || name.length>100 || password.length<12 || password.length>128) return json({error:'Vul uw naam, een geldig e-mailadres en een wachtwoord van minimaal 12 tekens in.'},400);
    const record = {id:'owner',email,name}, storedHash=await passwordHash(password);
    try { await env.DB.prepare('INSERT INTO auth_users(id,email,name,password_hash,created_at,updated_at) VALUES(?,?,?,?,?,?)').bind(record.id,email,name,storedHash,new Date().toISOString(),new Date().toISOString()).run(); }
    catch { return json({error:'Het beheeraccount is inmiddels ingesteld. Log in.'},409); }
    return loginResponse(env,record,storedHash);
  }
  if (path === '/api/auth/login') {
    const email=String(body.email||'').trim().toLowerCase(), password=String(body.password||'');
    if (password.length>128 || email.length>254) return json({error:'E-mailadres of wachtwoord is onjuist.'},401);
    const record=await env.DB.prepare('SELECT * FROM auth_users WHERE email=?').bind(email).first();
    const dummy='pbkdf2:100000:00000000000000000000000000000000:0000000000000000000000000000000000000000000000000000000000000000';
    const matches=await passwordMatches(password,record?.password_hash||dummy);
    if(!record || !matches) return json({error:'E-mailadres of wachtwoord is onjuist.'},401);
    return loginResponse(env,record,record.password_hash);
  }
  if (path === '/api/auth/password') {
    if (!user) return json({error:'Log opnieuw in.'},401);
    const record=await env.DB.prepare('SELECT * FROM auth_users WHERE id=?').bind(user.id).first();
    if (!await passwordMatches(String(body.currentPassword||''),record.password_hash)) return json({error:'Het huidige wachtwoord is onjuist.'},400);
    if (typeof body.newPassword!=='string'||body.newPassword.length<12||body.newPassword.length>128) return json({error:'Kies een nieuw wachtwoord van minimaal 12 tekens.'},400);
    const nextHash=await passwordHash(body.newPassword),guard=crypto.randomUUID();
    try { await env.DB.batch([
      env.DB.prepare('UPDATE auth_users SET password_hash=?,updated_at=? WHERE id=? AND password_hash=?').bind(nextHash,new Date().toISOString(),user.id,record.password_hash),
      env.DB.prepare('INSERT INTO mutation_guards(id,valid) VALUES(?,CASE WHEN changes()=1 THEN 1 ELSE 0 END)').bind(guard),
      env.DB.prepare('DELETE FROM auth_sessions WHERE user_id=?').bind(user.id),
      env.DB.prepare('UPDATE auth_reset_tokens SET consumed_at=? WHERE user_id=? AND consumed_at IS NULL').bind(new Date().toISOString(),user.id),
      env.DB.prepare("UPDATE outbox SET status=CASE WHEN status IN ('pending','failed') THEN 'cancelled' ELSE status END,payload_json=json_remove(payload_json,'$.resetToken') WHERE kind='password_reset' AND json_extract(payload_json,'$.userId')=?").bind(user.id),
      env.DB.prepare('DELETE FROM mutation_guards WHERE id=?').bind(guard),
    ]); } catch(error) { if(/constraint|mutation_guards/i.test(String(error.message)))return json({error:'Het wachtwoord is intussen gewijzigd. Meld u opnieuw aan.'},409);throw error; }
    return loginResponse(env,user,nextHash);
  }
  return json({error:'Niet gevonden.'},404);
}
