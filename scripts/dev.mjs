import { spawn } from 'node:child_process';
const args=process.argv.slice(2);let port=process.env.PORT||'4173';
for(let i=0;i<args.length;i++){if(args[i]==='--port')port=args[i+1];else if(args[i].startsWith('--port='))port=args[i].split('=')[1];}
const child=spawn(process.execPath,['node_modules/wrangler/bin/wrangler.js','pages','dev','dist','--ip','0.0.0.0','--port',port,'--show-interactive-dev-session=false'],{stdio:'inherit',env:{...process.env,WRANGLER_SEND_METRICS:'false'}});
for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>child.kill(s));child.on('exit',c=>process.exit(c||0));
