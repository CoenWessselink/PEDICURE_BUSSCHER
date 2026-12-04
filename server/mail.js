import {json,hash} from './auth.js';
import {getInvoiceDetail} from './domain.js';
import {invoicePDF} from './pdf.js';
import {mailReady,nativeMailReady,mailProvider} from './mail-config.js';
export {mailReady} from './mail-config.js';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fromMinutes=m=>`${Math.floor(m/60)}`.padStart(2,'0')+':'+`${m%60}`.padStart(2,'0');
const nlDate=d=>new Intl.DateTimeFormat('nl-NL',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(d+'T12:00:00Z'));
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.slice(i,i+8192));return btoa(s);};
const UNKNOWN='[STATUS_ONBEKEND]';
const UNCERTAIN_RETRY='[ONTVANGST_NIET_BEVESTIGD]';
const unknownText=`${UNKNOWN} De maildienst gaf geen zekere ontvangststatus. Er wordt niet automatisch opnieuw verstuurd. Controleer het bericht bij de maildienst.`;
const timestamp=()=>new Date().toISOString();
const cleanPayload=raw=>{const payload=JSON.parse(raw);delete payload.manageToken;delete payload.resetToken;return payload;};
async function settings(env){const row=await env.DB.prepare('SELECT data_json FROM practice_settings WHERE id=1').first();return JSON.parse(row.data_json);}
function htmlFrame(title,body,practice){return `<html lang="nl"><body style="margin:0;background:#faf6f4;font-family:Arial,sans-serif;color:#30292d"><main style="max-width:560px;margin:32px auto;background:#fff;padding:36px;border-radius:20px"><p style="color:#913c57;letter-spacing:1px">${esc(practice.name)}</p><h1 style="font-size:25px">${esc(title)}</h1>${body}<hr style="border:0;border-top:1px solid #eee;margin:28px 0"><p style="font-size:13px;color:#625b5d">${esc(practice.address)}, ${esc(practice.postalCode)} ${esc(practice.city)}<br>${esc(practice.phone)} · ${esc(practice.email)}</p></main></body></html>`;}

async function message(env,row){
 const payload=JSON.parse(row.payload_json),conf=await settings(env),practice=conf.practice;
 const origin=(env.PUBLIC_ORIGIN||env.CF_PAGES_URL||'https://joannebusscherpedicure.nl').replace(/\/$/,'');
 const reply_to=practice.email;
 if(row.kind==='password_reset'){
  if(!payload.resetToken)return null;
  const owner=await env.DB.prepare('SELECT u.email,u.name FROM auth_reset_tokens r JOIN auth_users u ON u.id=r.user_id WHERE r.token_hash=? AND r.user_id=? AND r.consumed_at IS NULL AND r.expires_at>?').bind(await hash(payload.resetToken),payload.userId,timestamp()).first();
  if(!owner||owner.email!==row.to_email)return null;
  return {reply_to,subject:`Wachtwoord herstellen · ${practice.name}`,html:htmlFrame('Kies een nieuw wachtwoord',`<p>Beste ${esc(owner.name)},</p><p>Er is een herstelkoppeling voor het beheeraccount aangevraagd. De koppeling is eenmalig bruikbaar en verloopt 30 minuten na de aanvraag.</p><p><a style="display:inline-block;background:#913c57;color:#fff;padding:14px 20px;text-decoration:none;border-radius:9px" href="${esc(origin)}/beheer#reset=${encodeURIComponent(payload.resetToken)}">Nieuw wachtwoord instellen</a></p><p>Heeft u dit niet aangevraagd? Dan kunt u dit bericht negeren. Uw wachtwoord blijft ongewijzigd.</p>`,practice)};
 }
 if(row.kind==='invoice'){
  const detail=await getInvoiceDetail(env,payload.invoiceId);
  if(detail.invoice.status==='draft')throw new Error('Factuur is niet definitief.');
  const contact=await env.DB.prepare('SELECT email FROM clients WHERE id=?').bind(detail.invoice.clientId).first();
  if(!contact?.email||contact.email!==row.to_email)return null;
  const name=detail.invoice.number;
  return {reply_to,subject:`Uw ${detail.invoice.creditOf?'creditnota':'factuur'} ${name} · ${practice.name}`,html:htmlFrame(detail.invoice.creditOf?'Uw creditnota':'Uw factuur',`<p>Beste ${esc(detail.client.name)},</p><p>In de bijlage vindt u ${detail.invoice.creditOf?'de creditnota':'uw factuur'} ${esc(name)}.</p><p>Heeft u een vraag? Neem gerust contact op.</p>`,practice),attachments:[{filename:`${name}.pdf`,content:b64(await invoicePDF(detail,env))}]};
 }
 const appt=await env.DB.prepare('SELECT * FROM appointments WHERE id=?').bind(payload.appointmentId).first();
 if(!appt)return null;
 // A queued or leased message must not disclose changed customer details to an old recipient.
 if(row.to_email!==appt.client_email||(payload.clientId&&payload.clientId!==appt.client_id))return null;
 if(payload.manageToken&&await hash(payload.manageToken)!==appt.manage_token_hash)return null;
 const cancelled=row.kind==='appointment_cancelled';
 if((payload.date&&payload.date!==appt.date)||(payload.startTime&&payload.startTime!==fromMinutes(appt.start_minute)))return null;
 if(cancelled&&appt.status!=='cancelled')return null;
 if(!cancelled&&appt.status==='cancelled')return null;
 if(row.kind==='appointment_reminder'){const when=amsterdamTime(appt.date,appt.start_minute);if(appt.status!=='scheduled'||when<=Date.now()||when>Date.now()+Number(conf.reminderHours||24)*3600000)return null;}
 const title=cancelled?'Uw afspraak is geannuleerd':row.kind==='appointment_changed'?'Uw afspraak is gewijzigd':row.kind==='appointment_reminder'?'Herinnering aan uw afspraak':'Uw afspraak is bevestigd';
 const manage=payload.manageToken?`<p><a style="display:inline-block;background:#913c57;color:#fff;padding:14px 20px;text-decoration:none;border-radius:9px" href="${esc(origin)}/mijn-afspraak#token=${encodeURIComponent(payload.manageToken)}">Bekijk of wijzig uw afspraak</a></p>`:'';
 const body=`<p>Beste ${esc(appt.client_name)},</p><p>${esc(title)}.</p><p><strong>${esc(nlDate(appt.date))} om ${esc(fromMinutes(appt.start_minute))}</strong></p><p>${esc(appt.service_name)}</p>${cancelled?'':manage}<p>Voor vragen kunt u contact opnemen met de praktijk.</p>`;
 return {reply_to,subject:`${title} · ${practice.name}`,html:htmlFrame(title,body,practice)};
}

class MailFailure extends Error {constructor(message,{retryable=true,unknown=false}={}){super(message);this.retryable=retryable;this.unknown=unknown;}}
async function deliver(env,row,msg){
 const native=nativeMailReady(env);
 let response;
 try {
  response=native
   ? await env.MAILER.fetch(new Request('https://private-mailer/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idempotencyKey:row.id,to:[row.to_email],...msg})}))
   : await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':row.id},body:JSON.stringify({from:env.MAIL_FROM,to:[row.to_email],...msg})});
 } catch {throw new MailFailure(native?unknownText:`${UNCERTAIN_RETRY} De verbinding met de maildienst is tijdelijk mislukt.`,{retryable:!native,unknown:native});}
 const data=await response.json().catch(()=>null);
 if(!response.ok){
  if(native)throw new MailFailure(data?.status==='unknown'?unknownText:(data?.error||`Mailprovider antwoordde met status ${response.status}.`),{retryable:data?.retryable===true,unknown:data?.status==='unknown'});
  throw new MailFailure(`${response.status>=500?UNCERTAIN_RETRY+' ':''}Mailprovider antwoordde met status ${response.status}.`,{retryable:response.status===429||response.status>=500});
 }
 if(typeof data?.id!=='string'||!data.id||data.id.length>998||(native&&data.status!=='accepted'))throw new MailFailure(unknownText,{retryable:false,unknown:true});
 return {provider:mailProvider(env),providerId:data.id};
}

export async function dispatchOutbox(env,limit=15){
 if(!mailReady(env))return {configured:false,sent:0,failed:0};
 const now=timestamp();
 // A native-provider call could have succeeded before an interrupted worker lost
 // its result. Without documented idempotency, an expired lease needs inspection.
 if(nativeMailReady(env))await env.DB.prepare("UPDATE outbox SET status='failed',attempts=5,error=?,next_attempt_at=NULL WHERE status='sending' AND next_attempt_at<=?").bind(unknownText,now).run();
 else await env.DB.prepare("UPDATE outbox SET status='failed',attempts=5,error=?,next_attempt_at=NULL WHERE status='sending' AND next_attempt_at<=?").bind(unknownText,new Date(Date.now()-23*3600000).toISOString()).run();
 // Resend's idempotency is time-limited. Never resume an uncertain old request
 // after that protection may have expired, including after scheduler downtime.
 await env.DB.prepare("UPDATE outbox SET attempts=5,error=?,next_attempt_at=NULL WHERE status='failed' AND error LIKE ? AND created_at<=?").bind(unknownText,UNCERTAIN_RETRY+'%',new Date(Date.now()-23*3600000).toISOString()).run();
 const pending=await env.DB.prepare("SELECT id FROM outbox WHERE (status IN ('pending','failed') AND attempts<5 AND (next_attempt_at IS NULL OR next_attempt_at<=?)) OR (status='sending' AND next_attempt_at<=?) ORDER BY CASE WHEN kind='password_reset' THEN 0 ELSE 1 END,created_at LIMIT ?").bind(now,now,limit).all();
 let sent=0,failed=0;
 for(const candidate of pending.results){
  const row=await env.DB.prepare("UPDATE outbox SET status='sending',attempts=attempts+1,next_attempt_at=? WHERE id=? AND ((status IN ('pending','failed') AND attempts<5 AND (next_attempt_at IS NULL OR next_attempt_at<=?)) OR (status='sending' AND next_attempt_at<=?)) RETURNING *").bind(new Date(Date.now()+300000).toISOString(),candidate.id,now,now).first();
  if(!row)continue;
  let accepted=false;
  try{
   const msg=await message(env,row);
   const receipt=msg?await deliver(env,row,msg):{};
   accepted=!!msg;
   const payload={...cleanPayload(row.payload_json),...receipt};
   await env.DB.prepare("UPDATE outbox SET status=?,sent_at=?,error=NULL,payload_json=?,next_attempt_at=NULL WHERE id=?").bind(msg?'sent':'cancelled',msg?timestamp():null,JSON.stringify(payload),row.id).run();
   if(msg)sent++;
  }catch(error){
   const retryable=!accepted&&error instanceof MailFailure?error.retryable:false;
   await env.DB.prepare("UPDATE outbox SET status='failed',attempts=?,error=?,next_attempt_at=? WHERE id=?").bind(retryable?row.attempts:5,accepted?unknownText:String(error.message||'Verzenden mislukt').slice(0,300),retryable?new Date(Date.now()+Math.min(3600,60*2**row.attempts)*1000).toISOString():null,row.id).run();
   failed++;
  }
 }
 return {configured:true,sent,failed};
}

export function amsterdamTime(date,minutes){let estimate=Date.parse(date+'T00:00:00Z')+minutes*60000;for(let i=0;i<3;i++){const parts=Object.fromEntries(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(estimate)).map(x=>[x.type,x.value]));const actual=Date.parse(`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:00Z`);const wanted=Date.parse(date+'T00:00:00Z')+minutes*60000;const diff=wanted-actual;estimate+=diff;if(!diff)break;}return estimate;}
export async function queueReminders(env){
 const conf=await settings(env),now=Date.now();
 await env.DB.batch([
  env.DB.prepare("UPDATE booking_requests SET response_json='{}' WHERE expires_at<? AND response_json!='{}'").bind(timestamp()),
  env.DB.prepare('DELETE FROM auth_rate_limits WHERE expires_at<?').bind(Math.floor(now/1000)-86400),
  env.DB.prepare("UPDATE outbox SET status=CASE WHEN status IN ('pending','failed') THEN 'cancelled' ELSE status END,payload_json=json_remove(payload_json,'$.resetToken') WHERE kind='password_reset' AND json_extract(payload_json,'$.expiresAt')<=?").bind(timestamp()),
  env.DB.prepare('DELETE FROM auth_reset_tokens WHERE expires_at<?').bind(new Date(now-86400000).toISOString()),
 ]);
 if(!conf.sendReminders)return {queued:0};
 const until=now+Math.max(1,Number(conf.reminderHours||24))*3600000;
 const candidates=await env.DB.prepare("SELECT id,client_id,client_email,date,start_minute FROM appointments WHERE status='scheduled' AND reminder_sent_at IS NULL AND date>=? AND date<=?").bind(new Date(now-86400000).toISOString().slice(0,10),new Date(until+86400000).toISOString().slice(0,10)).all();let queued=0;
 for(const a of candidates.results){
  const time=amsterdamTime(a.date,a.start_minute);if(time<=now||time>until||!a.client_email)continue;
  const id=`reminder:${a.id}:${a.date}:${a.start_minute}:${a.client_id}:${(await hash(a.client_email)).slice(0,16)}`;
  await env.DB.batch([
   env.DB.prepare("INSERT OR IGNORE INTO outbox(id,kind,to_email,payload_json,status,attempts,created_at) VALUES(?,'appointment_reminder',?,?,'pending',0,?)").bind(id,a.client_email,JSON.stringify({appointmentId:a.id,clientId:a.client_id,date:a.date,startTime:fromMinutes(a.start_minute)}),timestamp()),
   env.DB.prepare('UPDATE appointments SET reminder_sent_at=? WHERE id=? AND reminder_sent_at IS NULL AND date=? AND start_minute=? AND client_id=? AND client_email=?').bind(timestamp(),a.id,a.date,a.start_minute,a.client_id,a.client_email),
  ]);queued++;
 }
 return {queued};
}

export async function handleMail(request,env,user){
 const path=new URL(request.url).pathname;if(!user)return null;
 if(path==='/api/admin/outbox'&&request.method==='GET'){
  const rows=await env.DB.prepare("SELECT id,kind,to_email,status,attempts,error,created_at,sent_at,json_extract(payload_json,'$.providerId') AS provider_id FROM outbox ORDER BY created_at DESC LIMIT 200").all();
  return json({items:rows.results.map(r=>({...r,toEmail:r.to_email,createdAt:r.created_at,sentAt:r.sent_at,providerId:r.provider_id,deliveryUncertain:r.error?.startsWith(UNKNOWN)||false,retryable:['pending','failed'].includes(r.status)&&!r.error?.startsWith(UNKNOWN)})),configured:mailReady(env),provider:mailProvider(env)});
 }
 const reconcile=path.match(/^\/api\/admin\/outbox\/([^/]+)\/reconcile$/);
 if(reconcile&&request.method==='POST'){
  const body=await request.json(),note=String(body.note||'').trim();
  if(body.providerChecked!==true||!['accepted','not_sent'].includes(body.outcome)||note.length<10||note.length>500)return json({error:'Controleer de status bij de maildienst, kies de vastgestelde uitkomst en geef een toelichting van 10 tot 500 tekens.'},400);
  const row=await env.DB.prepare('SELECT * FROM outbox WHERE id=?').bind(reconcile[1]).first();
  if(!row)return json({error:'Bericht niet gevonden.'},404);
  if(row.status!=='failed'||!row.error?.startsWith(UNKNOWN))return json({error:'Alleen een bericht met onbekende verzendstatus kan zo worden vastgelegd.'},409);
  const isAccepted=body.outcome==='accepted',guard=crypto.randomUUID(),now=timestamp();
  const payload=isAccepted?cleanPayload(row.payload_json):JSON.parse(row.payload_json);
  payload.reconciledAt=now;payload.reconciliation=body.outcome;
  try{await env.DB.batch([
   env.DB.prepare("UPDATE outbox SET status=?,attempts=5,error=?,sent_at=?,next_attempt_at=NULL,payload_json=? WHERE id=? AND status='failed' AND error LIKE '[STATUS_ONBEKEND]%'").bind(isAccepted?'sent':'failed',isAccepted?null:'Handmatig gecontroleerd: niet verzonden. Kies Opnieuw om het bericht aan te bieden.',isAccepted?now:null,JSON.stringify(payload),row.id),
   env.DB.prepare('INSERT INTO mutation_guards(id,valid) VALUES(?,CASE WHEN changes()=1 THEN 1 ELSE 0 END)').bind(guard),
   env.DB.prepare('INSERT INTO audit_events(id,actor_id,action,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),user.id,'mail_status_reconciled',row.id,JSON.stringify({outcome:body.outcome,note,providerChecked:true}),now),
   env.DB.prepare('DELETE FROM mutation_guards WHERE id=?').bind(guard),
  ]);}catch(error){if(/constraint|mutation_guards/i.test(String(error.message)))return json({error:'De berichtstatus is intussen gewijzigd. Vernieuw het overzicht.'},409);throw error;}
  return json({ok:true,status:isAccepted?'sent':'failed',retryable:!isAccepted});
 }
 const retry=path.match(/^\/api\/admin\/outbox\/([^/]+)\/retry$/);
 if(retry&&request.method==='POST'){
  if(!mailReady(env))return json({error:'E-mail is nog niet gekoppeld. De berichten blijven veilig bewaard.'},503);
  const row=await env.DB.prepare('SELECT status,error FROM outbox WHERE id=?').bind(retry[1]).first();
  if(!row)return json({error:'Bericht niet gevonden.'},404);
  if(!['pending','failed'].includes(row.status)||row.error?.startsWith(UNKNOWN))return json({error:row.error?.startsWith(UNKNOWN)?'Controleer eerst de ontvangststatus bij de maildienst. Dit bericht wordt niet opnieuw aangeboden om dubbele verzending te voorkomen.':'Dit bericht kan niet opnieuw worden aangeboden.'},409);
  await env.DB.prepare("UPDATE outbox SET status='pending',attempts=0,next_attempt_at=NULL WHERE id=? AND status IN ('pending','failed') AND (error IS NULL OR error NOT LIKE '[STATUS_ONBEKEND]%')").bind(retry[1]).run();
  return json(await dispatchOutbox(env));
 }
 const send=path.match(/^\/api\/admin\/invoices\/([^/]+)\/send$/);
 if(send&&request.method==='POST'){
  const detail=await getInvoiceDetail(env,send[1]);
  if(detail.invoice.status==='draft')return json({error:'Maak de factuur eerst definitief.'},409);
  const contact=await env.DB.prepare('SELECT email FROM clients WHERE id=?').bind(detail.invoice.clientId).first();
  if(!contact?.email)return json({error:'Vul eerst het huidige e-mailadres op de klantenkaart in.'},400);
  if(!mailReady(env))return json({error:'E-mail is nog niet gekoppeld. U kunt de PDF wel downloaden.'},503);
  // One atomic statement deduplicates concurrent clicks. A recent accepted send
  // is reused too, so a fast provider cannot turn a double-click into two mails.
  const id=crypto.randomUUID(),now=timestamp(),recent=new Date(Date.now()-30000).toISOString();
  const relevant="kind='invoice' AND json_extract(payload_json,'$.invoiceId')=? AND ((status='failed' AND (error LIKE '[STATUS_ONBEKEND]%' OR error LIKE '[ONTVANGST_NIET_BEVESTIGD]%')) OR (to_email=? AND (status IN ('pending','sending') OR (status='sent' AND sent_at>?))))";
  await env.DB.prepare(`INSERT INTO outbox(id,kind,to_email,payload_json,status,attempts,created_at) SELECT ?,'invoice',?,?,'pending',0,? WHERE NOT EXISTS(SELECT 1 FROM outbox WHERE ${relevant})`).bind(id,contact.email,JSON.stringify({invoiceId:send[1]}),now,send[1],contact.email,recent).run();
  const active=await env.DB.prepare(`SELECT id,status,error FROM outbox WHERE ${relevant} ORDER BY CASE WHEN error LIKE '[STATUS_ONBEKEND]%' THEN 0 ELSE 1 END,created_at DESC LIMIT 1`).bind(send[1],contact.email,recent).first();
  if(active?.error?.startsWith(UNKNOWN))return json({error:'Een eerdere verzending van deze factuur heeft een onbekende status. Controleer en leg die eerst vast bij Berichten.'},409);
  if(active?.error?.startsWith(UNCERTAIN_RETRY))return json({error:'De eerdere verzendopdracht staat nog in de berichtenwachtrij. Controleer Berichten; opnieuw aanbieden gebruikt daar dezelfde berichtsleutel.'},409);
  const result=await dispatchOutbox(env);return json({ok:true,id:active?.id||id,reused:!!active&&active.id!==id,...result});
 }
 return null;
}
