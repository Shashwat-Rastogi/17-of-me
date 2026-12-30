import {createRequire} from 'module';const {chromium}=createRequire('/home/user/game/tools/shot.mjs')('playwright-core');
const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const cx=await br.newContext({viewport:{width:412,height:915},deviceScaleFactor:1,hasTouch:true,isMobile:true,ignoreHTTPSErrors:false,userAgent:'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'});const p=await cx.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('c',m.text().slice(0,300))});p.on('requestfailed',r=>console.log('RF',r.url().slice(0,90),r.failure()?.errorText));
const t=Date.now();const r=await p.goto(process.argv[2],{timeout:90000}).catch(e=>console.log('goto',e.message.slice(0,300)));console.log('status',r?.status(),Date.now()-t);
await p.screenshot({path:'/tmp/work/pl0.png',timeout:60000}).catch(()=>{});
await p.waitForFunction('window.__ready',{timeout:90000}).then(()=>console.log('ready',Date.now()-t)).catch(()=>console.log('never ready'));
await p.screenshot({path:'/tmp/work/pl1.png',timeout:90000});await p.tap('#go',{timeout:30000}).catch(e=>console.log('tap',e.message.slice(0,200)));await p.waitForTimeout(6000);await p.screenshot({path:'/tmp/work/pl2.png',timeout:90000});
console.log(await p.evaluate(()=>{const g=__dbg.ren.getContext();return JSON.stringify({ph:S.ph,vu:g.getParameter(g.MAX_VERTEX_UNIFORM_VECTORS),tex:g.getParameter(g.MAX_TEXTURE_IMAGE_UNITS)})}));await br.close();
