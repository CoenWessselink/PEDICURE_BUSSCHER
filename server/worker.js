import {handleAuth,getUser,json,validOrigin,rateLimit,hash} from './auth.js';
import {handleDomain,ensureSeed,getInvoiceDetail,DomainError} from './domain.js';
import {invoicePDF} from './pdf.js';
import {handleMail,dispatchOutbox,queueReminders,mailReady} from './mail.js';
const version=typeof __BUILD_SHA__==='undefined'?'development':__BUILD_SHA__;
function secure(response){const r=new Response(response.body,response);r.headers.set('X-Content-Type-Options','nosniff');r.headers.set('Strict-Transport-Security','max-age=2592000');r.headers.set('Referrer-Policy','no-referrer');r.headers.set('X-Frame-Options','DENY');r.headers.set('X-App-Version',version);r.headers.set('Cache-Control','no-store');r.headers.set('X-Robots-Tag','noindex, nofollow');return r;}
async function boundedJSON(request){
 const reader=request.body?.getReader(),chunks=[];let size=0;
 if(reader){for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2_000_000){await reader.cancel();return json({error:'Het bestand is te groot. Gebruik maximaal 1 MB per import.'},413);}if(size<=1_000_000)chunks.push(value);}}
 if(size>1_000_000)return json({error:'Het bestand is te groot. Gebruik maximaal 1 MB per import.'},413);
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 let data;try{data=JSON.parse(new TextDecoder().decode(bytes));}catch{return json({error:'De aanvraag bevat ongeldige JSON.'},400);}
 if(!data||typeof data!=='object'||Array.isArray(data))return json({error:'De aanvraag moet een JSON-object bevatten.'},400);
 return new Request(request,{body:bytes});
}
export default {
 async fetch(request,env,ctx){const url=new URL(request.url),path=url.pathname;
  if(!path.startsWith('/api/'))return env.ASSETS.fetch(request);
  try {
   if(!env.DB)return secure(json({error:'De praktijkadministratie is tijdelijk niet bereikbaar.'},503));
   if(path==='/api/health') {await env.DB.prepare('SELECT 1').first();return secure(json({ok:true,version,environment:env.APP_ENV||'local'}));}
   await ensureSeed(env);
   if(path==='/api/internal/dispatch'){
    const bearer=request.headers.get('authorization');if(!env.CRON_SECRET||bearer!==`Bearer ${env.CRON_SECRET}`||request.method!=='POST')return secure(json({error:'Geen toegang.'},403));
    const reminders=await queueReminders(env),outbox=await dispatchOutbox(env);return secure(json({...reminders,...outbox}));
   }
   const unsafe=!['GET','HEAD','OPTIONS'].includes(request.method);
   if(unsafe){if(!validOrigin(request))return secure(json({error:'Open deze handeling via de website.'},403));const length=Number(request.headers.get('content-length')||0);if(length>2_000_000)return secure(json({error:'Het bestand is te groot. Gebruik maximaal 1 MB per import.'},413));if(!(request.headers.get('content-type')||'').includes('application/json'))return secure(json({error:'Een JSON-aanvraag is vereist.'},415));const checked=await boundedJSON(request);if(checked instanceof Response)return secure(checked);request=checked;}
   const user=await getUser(request,env);
   const auth=await handleAuth(request,env,user,{recoveryAvailable:mailReady(env)});if(auth){if(path==='/api/auth/forgot-password'&&auth.status===202&&mailReady(env))ctx?.waitUntil(dispatchOutbox(env).catch(()=>{}));return secure(auth);}
   if(path.startsWith('/api/admin/')&&!user)return secure(json({error:'Log in om uw praktijk te beheren.'},401));
   if(path==='/api/admin/system'&&user)return secure(json({version,mailConfigured:mailReady(env),environment:env.APP_ENV||'local'}));
   const match=path.match(/^\/api\/admin\/invoices\/([^/]+)\/pdf$/);
   if(match&&request.method==='GET'){const detail=await getInvoiceDetail(env,match[1]);if(!detail)return secure(json({error:'Factuur niet gevonden.'},404));const bytes=await invoicePDF(detail,env);return secure(new Response(bytes,{headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${(detail.invoice.number||'Conceptfactuur').replace(/[^a-zA-Z0-9._-]/g,'-')}.pdf"`}}));}
   const mail=await handleMail(request,env,user);if(mail)return secure(mail);
   if(path.startsWith('/api/public/')&&unsafe){const ip=request.headers.get('CF-Connecting-IP')||'local';if(!await rateLimit(env,`public:${await hash(ip)}:${path}`,30,3600))return secure(json({error:'Er zijn te veel aanvragen gedaan. Probeer het later opnieuw of bel de praktijk.'},429));}
   const result=await handleDomain(request,env,user);
   if(result){if(unsafe&&result.ok&&mailReady(env))ctx?.waitUntil(dispatchOutbox(env).catch(()=>{}));if(unsafe&&result.ok&&!mailReady(env)&&result.headers.get('content-type')?.includes('application/json')){const data=await result.json();if(data.emailStatus==='queued')data.emailStatus='not_configured';return secure(json(data,result.status));}return secure(result);}
   return secure(json({error:'Deze pagina is niet gevonden.'},404));
  }catch(error){if(error instanceof DomainError)return secure(json({error:error.message,code:error.code},error.status));console.error('request_failed',{path,code:error.code||error.name||'error'});return secure(json({error:'De aanvraag is niet afgerond. Probeer opnieuw; opgeslagen gegevens blijven behouden.'},500));}
 }
};
