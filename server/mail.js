import {json} from './auth.js';
import {getInvoiceDetail} from './domain.js';
import {invoicePDF} from './pdf.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fromMinutes=m=>`${Math.floor(m/60)}`.padStart(2,'0')+':'+`${m%60}`.padStart(2,'0');
const nlDate=d=>new Intl.DateTimeFormat('nl-NL',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(d+'T12:00:00Z'));
export const mailReady=env=>!!(env.RESEND_API_KEY&&env.MAIL_FROM);
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.slice(i,i+8192));return btoa(s);};
async function settings(env){const row=await env.DB.prepare('SELECT data_json FROM practice_settings WHERE id=1').first();return JSON.parse(row.data_json);}
function htmlFrame(title,body,practice){return `<html lang="nl"><body style="margin:0;background:#faf6f4;font-family:Arial,sans-serif;color:#30292d"><main style="max-width:560px;margin:32px auto;background:#fff;padding:36px;border-radius:20px"><p style="color:#913c57;letter-spacing:1px">${esc(practice.name)}</p><h1 style="font-size:25px">${esc(title)}</h1>${body}<hr style="border:0;border-top:1px solid #eee;margin:28px 0"><p style="font-size:13px;color:#625b5d">${esc(practice.address)}, ${esc(practice.postalCode)} ${esc(practice.city)}<br>${esc(practice.phone)} · ${esc(practice.email)}</p></main></body></html>`;}
async function message(env,row){const payload=JSON.parse(row.payload_json),conf=await settings(env),practice=conf.practice,origin=env.PUBLIC_ORIGIN||env.CF_PAGES_URL||'https://joannebusscherpedicure.nl';
 if(row.kind==='invoice'){const detail=await getInvoiceDetail(env,payload.invoiceId);if(!detail||detail.invoice.status==='draft')throw new Error('Factuur is niet definitief.');const name=detail.invoice.number;return {subject:`Uw ${detail.invoice.creditOf?'creditnota':'factuur'} ${name} · ${practice.name}`,html:htmlFrame('Uw factuur',`<p>Beste ${esc(detail.client.name)},</p><p>In de bijlage vindt u ${detail.invoice.creditOf?'de creditnota':'uw factuur'} ${esc(name)}.</p><p>Heeft u een vraag? Neem gerust contact op.</p>`,practice),attachments:[{filename:`${name}.pdf`,content:b64(await invoicePDF(detail,env))}]};}
 const appt=await env.DB.prepare('SELECT * FROM appointments WHERE id=?').bind(payload.appointmentId).first();if(!appt)throw new Error('Afspraak bestaat niet meer.');
 const cancelled=row.kind==='appointment_cancelled';
 if(payload.date&&payload.date!==appt.date||payload.startTime&&payload.startTime!==fromMinutes(appt.start_minute))return null;
 if(cancelled&&appt.status!=='cancelled')return null;
 if(!cancelled&&appt.status==='cancelled')return null;
 if(row.kind==='appointment_reminder'){const when=amsterdamTime(appt.date,appt.start_minute);if(appt.status!=='scheduled'||when<=Date.now()||when>Date.now()+Number(conf.reminderHours||24)*3600000)return null;}
 const title=cancelled?'Uw afspraak is geannuleerd':row.kind==='appointment_changed'?'Uw afspraak is gewijzigd':row.kind==='appointment_reminder'?'Herinnering aan uw afspraak':'Uw afspraak is bevestigd';
 const manage=payload.manageToken?`<p><a style="display:inline-block;background:#913c57;color:#fff;padding:14px 20px;text-decoration:none;border-radius:9px" href="${origin}/mijn-afspraak#token=${encodeURIComponent(payload.manageToken)}">Bekijk of wijzig uw afspraak</a></p>`:'';
 const body=`<p>Beste ${esc(appt.client_name)},</p><p>${esc(title)}.</p><p><strong>${esc(nlDate(appt.date))} om ${esc(fromMinutes(appt.start_minute))}</strong></p><p>${esc(appt.service_name)}</p>${cancelled?'':manage}<p>Voor vragen kunt u contact opnemen met de praktijk.</p>`;
 return {subject:`${title} · ${practice.name}`,html:htmlFrame(title,body,practice)};
}
export async function dispatchOutbox(env,limit=15){
 if(!mailReady(env))return {configured:false,sent:0,failed:0};
 const now=new Date().toISOString();
 const pending=await env.DB.prepare("SELECT id FROM outbox WHERE (status IN ('pending','failed') AND attempts<5 AND (next_attempt_at IS NULL OR next_attempt_at<=?)) OR (status='sending' AND next_attempt_at<=?) ORDER BY created_at LIMIT ?").bind(now,now,limit).all();
 let sent=0,failed=0;
 for(const candidate of pending.results){const row=await env.DB.prepare("UPDATE outbox SET status='sending',attempts=attempts+1,next_attempt_at=? WHERE id=? AND ((status IN ('pending','failed') AND attempts<5 AND (next_attempt_at IS NULL OR next_attempt_at<=?)) OR (status='sending' AND next_attempt_at<=?)) RETURNING *").bind(new Date(Date.now()+300000).toISOString(),candidate.id,now,now).first();if(!row)continue;
  try{const msg=await message(env,row);if(msg){const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':row.id},body:JSON.stringify({from:env.MAIL_FROM,to:[row.to_email],...msg})});if(!response.ok)throw new Error(`Mailprovider antwoordde met status ${response.status}.`);}
   const payload=JSON.parse(row.payload_json);delete payload.manageToken;
   await env.DB.prepare("UPDATE outbox SET status=?,sent_at=?,error=NULL,payload_json=?,next_attempt_at=NULL WHERE id=?").bind(msg?'sent':'cancelled',msg?new Date().toISOString():null,JSON.stringify(payload),row.id).run();if(msg)sent++;
  }catch(error){await env.DB.prepare("UPDATE outbox SET status='failed',error=?,next_attempt_at=? WHERE id=?").bind(String(error.message||'Verzenden mislukt').slice(0,200),new Date(Date.now()+Math.min(3600,60*2**row.attempts)*1000).toISOString(),row.id).run();failed++;}
 }
 return {configured:true,sent,failed};
}
export function amsterdamTime(date,minutes){let estimate=Date.parse(date+'T00:00:00Z')+minutes*60000;for(let i=0;i<3;i++){const parts=Object.fromEntries(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(estimate)).map(x=>[x.type,x.value]));const actual=Date.parse(`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:00Z`);const wanted=Date.parse(date+'T00:00:00Z')+minutes*60000;const diff=wanted-actual;estimate+=diff;if(!diff)break;}return estimate;}
export async function queueReminders(env){const conf=await settings(env);await env.DB.prepare("UPDATE booking_requests SET response_json='{}' WHERE expires_at<? AND response_json!='{}'").bind(new Date().toISOString()).run();await env.DB.prepare('DELETE FROM auth_rate_limits WHERE expires_at<?').bind(Math.floor(Date.now()/1000)-86400).run();if(!conf.sendReminders)return {queued:0};const now=Date.now(),until=now+Math.max(1,Number(conf.reminderHours||24))*3600000;
 const candidates=await env.DB.prepare("SELECT id,client_email,date,start_minute FROM appointments WHERE status='scheduled' AND reminder_sent_at IS NULL AND date>=? AND date<=?").bind(new Date(now-86400000).toISOString().slice(0,10),new Date(until+86400000).toISOString().slice(0,10)).all();let queued=0;
 for(const a of candidates.results){const time=amsterdamTime(a.date,a.start_minute);if(time<=now||time>until||!a.client_email)continue;const id=`reminder:${a.id}:${a.date}:${a.start_minute}`;await env.DB.batch([env.DB.prepare("INSERT OR IGNORE INTO outbox(id,kind,to_email,payload_json,status,attempts,created_at) VALUES(?,'appointment_reminder',?,?,'pending',0,?)").bind(id,a.client_email,JSON.stringify({appointmentId:a.id,date:a.date,startTime:fromMinutes(a.start_minute)}),new Date().toISOString()),env.DB.prepare('UPDATE appointments SET reminder_sent_at=? WHERE id=? AND reminder_sent_at IS NULL AND date=? AND start_minute=?').bind(new Date().toISOString(),a.id,a.date,a.start_minute)]);queued++;}
 return {queued};
}
export async function handleMail(request,env,user){const path=new URL(request.url).pathname;if(!user)return null;
 if(path==='/api/admin/outbox'&&request.method==='GET'){const rows=await env.DB.prepare('SELECT id,kind,to_email,status,attempts,error,created_at,sent_at FROM outbox ORDER BY created_at DESC LIMIT 200').all();return json({items:rows.results.map(r=>({...r,toEmail:r.to_email,createdAt:r.created_at,sentAt:r.sent_at})),configured:mailReady(env)});}
 const retry=path.match(/^\/api\/admin\/outbox\/([^/]+)\/retry$/);if(retry&&request.method==='POST'){if(!mailReady(env))return json({error:'E-mail is nog niet gekoppeld. De berichten blijven veilig bewaard.'},503);await env.DB.prepare("UPDATE outbox SET status='pending',attempts=0,next_attempt_at=NULL WHERE id=? AND status!='sent'").bind(retry[1]).run();return json(await dispatchOutbox(env));}
 const send=path.match(/^\/api\/admin\/invoices\/([^/]+)\/send$/);if(send&&request.method==='POST'){const detail=await getInvoiceDetail(env,send[1]);if(!detail)return json({error:'Factuur niet gevonden.'},404);if(detail.invoice.status==='draft')return json({error:'Maak de factuur eerst definitief.'},409);if(!detail.client.email)return json({error:'Vul eerst het e-mailadres van de klant in.'},400);if(!mailReady(env))return json({error:'E-mail is nog niet gekoppeld. U kunt de PDF wel downloaden.'},503);const id=crypto.randomUUID();await env.DB.prepare("INSERT INTO outbox(id,kind,to_email,payload_json,status,attempts,created_at) VALUES(?,'invoice',?,?,'pending',0,?)").bind(id,detail.client.email,JSON.stringify({invoiceId:send[1]}),new Date().toISOString()).run();const result=await dispatchOutbox(env);return json({ok:true,id,...result});}
 return null;
}
