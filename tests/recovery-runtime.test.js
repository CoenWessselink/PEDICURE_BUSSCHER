/** Compiled Worker + real D1 auth recovery. Mail transport is an in-process stub. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {Miniflare,Log,LogLevel,convertV4MiniflareOptions} from 'miniflare';

function statements(source){const result=[];let buffer='',trigger=false;for(const raw of source.split('\n')){const line=raw.trim();if(!line||line.startsWith('--'))continue;if(/^CREATE TRIGGER/i.test(line))trigger=true;buffer+=line+'\n';if(line.endsWith(';')&&(!trigger||/END;$/.test(line))){result.push(buffer);buffer='';trigger=false;}}assert.equal(buffer,'');return result;}

test('compiled Worker recovery is private, expires, works once, revokes sessions and sends no live email',{timeout:120000},async t=>{
 const setupToken='recovery-test-activation-not-live',origin='https://recovery.example.test',messages=[];
 const mf=new Miniflare(convertV4MiniflareOptions({
  modules:true,scriptPath:'dist/_worker.js',compatibilityDate:'2026-12-01',d1Databases:{DB:`recovery-${randomUUID()}`},
  assets:{directory:'dist',binding:'ASSETS',run_worker_first:true,routerConfig:{has_user_worker:true}},
  bindings:{APP_ENV:'test',PUBLIC_ORIGIN:origin,MAILER_READY:'true',SETUP_TOKEN_HASH:createHash('sha256').update(setupToken).digest('hex'),SETUP_EXPIRES_AT:new Date(Date.now()+3600000).toISOString()},
  serviceBindings:{MAILER:async request=>{messages.push(await request.json());return new Response(JSON.stringify({id:`test-accepted-${messages.length}`,status:'accepted'}),{status:202,headers:{'Content-Type':'application/json'}});}},
  log:new Log(LogLevel.ERROR),
 }));
 t.after(()=>mf.dispose());
 const db=await mf.getD1Database('DB');
 for(const name of ['server/schema.sql','server/auth-schema.sql'])for(const sql of statements(await readFile(name,'utf8')))await db.prepare(sql).run();
 let cookie='';
 async function call(path,method='GET',body,{publicRequest=false,originHeader=origin}={}){
  const response=await mf.dispatchFetch(`${origin}${path}`,{method,headers:{...(method==='GET'?{}:{Origin:originHeader,'Content-Type':'application/json'}),...(!publicRequest&&cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  return {status:response.status,headers:response.headers,data:await response.json()};
 }
 const password='Recovery-Old-Only-Testing-123!',nextPassword='Recovery-New-Only-Testing-456!';
 const setup=await call('/api/auth/setup','POST',{token:setupToken,email:'owner@example.test',name:'Test eigenaar',password});
 assert.equal(setup.status,200);cookie=setup.headers.get('set-cookie').split(';')[0];const oldCookie=cookie;
 assert.equal((await call('/api/auth/session')).data.recoveryAvailable,true);
 let token;
 await t.test('unknown and known addresses get the same response; only the owner receives a link',async()=>{
  const unknown=await call('/api/auth/forgot-password','POST',{email:'absent@example.test'},{publicRequest:true});
  const known=await call('/api/auth/forgot-password','POST',{email:'owner@example.test'},{publicRequest:true});
  assert.equal(unknown.status,202);assert.deepEqual(unknown.data,known.data);assert.equal(known.status,202);
  for(let i=0;i<30&&messages.length===0;i++)await new Promise(resolve=>setTimeout(resolve,20));
  assert.equal(messages.length,1);
  assert.deepEqual(messages[0].to,['owner@example.test']);
  assert.equal(messages[0].reply_to,'joannebusscher@live.nl');
  token=messages[0].html.match(/#reset=([a-f0-9]{64})/)[1];
  assert.ok(messages[0].html.includes(`${origin}/beheer#reset=`));
  assert.equal(JSON.stringify(known.data).includes(token),false);
  const stored=await db.prepare('SELECT * FROM auth_reset_tokens').first();
  assert.equal(stored.token_hash,createHash('sha256').update(token).digest('hex'));assert.equal(stored.consumed_at,null);
  let outbox;for(let i=0;i<30;i++){outbox=await db.prepare("SELECT status,payload_json FROM outbox WHERE kind='password_reset'").first();if(outbox.status==='sent')break;await new Promise(resolve=>setTimeout(resolve,20));}
  assert.equal(outbox.status,'sent');assert.equal(outbox.payload_json.includes(token),false);
 });
 await t.test('invalid tokens, short passwords and other origins cannot change credentials',async()=>{
  assert.equal((await call('/api/auth/reset-password','POST',{token,newPassword:'short'},{publicRequest:true})).status,400);
  assert.equal((await call('/api/auth/reset-password','POST',{token:'0'.repeat(64),newPassword:nextPassword},{publicRequest:true})).status,400);
  assert.equal((await call('/api/auth/reset-password','POST',{token,newPassword:nextPassword},{publicRequest:true,originHeader:'https://attacker.example'})).status,403);
  assert.equal((await call('/api/auth/login','POST',{email:'owner@example.test',password},{publicRequest:true})).status,200);
 });
 await t.test('concurrent use has one winner and every old session is revoked',async()=>{
  const [results,racingLogin]=await Promise.all([
   Promise.all([1,2].map(()=>call('/api/auth/reset-password','POST',{token,newPassword:nextPassword},{publicRequest:true}))),
   call('/api/auth/login','POST',{email:'owner@example.test',password},{publicRequest:true}),
  ]);
  assert.deepEqual(results.map(x=>x.status).sort(),[200,400]);
  const winner=results.find(x=>x.status===200);assert.equal(winner.data.authenticated,true);
  cookie=oldCookie;assert.equal((await call('/api/auth/session')).data.authenticated,false);
  assert.ok([200,401].includes(racingLogin.status));
  if(racingLogin.status===200){cookie=racingLogin.headers.get('set-cookie').split(';')[0];assert.equal((await call('/api/auth/session')).data.authenticated,false,'an old-password login racing a reset must never survive that reset');}
  cookie=winner.headers.get('set-cookie').split(';')[0];assert.equal((await call('/api/auth/session')).data.authenticated,true);
  assert.equal((await call('/api/auth/login','POST',{email:'owner@example.test',password},{publicRequest:true})).status,401);
  assert.equal((await call('/api/auth/login','POST',{email:'owner@example.test',password:nextPassword},{publicRequest:true})).status,200);
  assert.equal((await call('/api/auth/reset-password','POST',{token,newPassword:password},{publicRequest:true})).status,400);
 });
 await t.test('a new request replaces an earlier link and expired links are refused',async()=>{
  await db.prepare('DELETE FROM auth_rate_limits').run();
  const before=messages.length;
  await call('/api/auth/forgot-password','POST',{email:'owner@example.test'},{publicRequest:true});
  for(let i=0;i<30&&messages.length===before;i++)await new Promise(resolve=>setTimeout(resolve,20));
  const stale=messages.at(-1).html.match(/#reset=([a-f0-9]{64})/)[1];
  const beforeReplacement=messages.length;
  await call('/api/auth/forgot-password','POST',{email:'owner@example.test'},{publicRequest:true});
  assert.equal((await call('/api/auth/reset-password','POST',{token:stale,newPassword:password},{publicRequest:true})).status,400);
  for(let i=0;i<30&&messages.length===beforeReplacement;i++)await new Promise(resolve=>setTimeout(resolve,20));
  const latest=await db.prepare('SELECT token_hash FROM auth_reset_tokens WHERE consumed_at IS NULL').first();assert.ok(latest);
  await db.prepare("UPDATE auth_reset_tokens SET expires_at='2000-01-01T00:00:00.000Z' WHERE token_hash=?").bind(latest.token_hash).run();
  const latestMessage=messages.find(x=>createHash('sha256').update(x.html.match(/#reset=([a-f0-9]{64})/)[1]).digest('hex')===latest.token_hash);
  assert.ok(latestMessage,'the replacement reset message must actually reach the stub transport');
  assert.equal((await call('/api/auth/reset-password','POST',{token:latestMessage.html.match(/#reset=([a-f0-9]{64})/)[1],newPassword:password},{publicRequest:true})).status,400);
  assert.equal((await call('/api/auth/session')).data.authenticated,true,'requesting recovery alone never invalidates an existing login');
 });
});
