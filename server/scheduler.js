export default {
 async scheduled(_event,env,ctx){ctx.waitUntil((async()=>{if(!env.CRON_SECRET||!env.PRACTICE_ORIGIN)throw new Error('Scheduler configuration missing');const response=await fetch(`${env.PRACTICE_ORIGIN}/api/internal/dispatch`,{method:'POST',headers:{Authorization:`Bearer ${env.CRON_SECRET}`}});if(!response.ok)throw new Error(`Reminder dispatch failed (${response.status})`);})());},
 async fetch(){return new Response('Joanne practice scheduler',{status:200});}
};
