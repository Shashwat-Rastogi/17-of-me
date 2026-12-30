import {chromium} from 'playwright-core';import http from 'http';import fs from 'fs';import path from 'path';
const root=path.resolve(import.meta.dirname,'..');const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'application/octet-stream'});r.end(b)})}).listen(0);
const [,,script,q='',w='960',h='540']=process.argv;const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const p=await br.newPage({viewport:{width:+w,height:+h}});p.on('console',m=>{if(!/GPU stall|Slow|DevTools/.test(m.text()))console.log('[c]',m.text().slice(0,600))});p.on('pageerror',e=>console.log('[err]',e.message,e.stack?.slice(0,400)));
await p.goto(`http://localhost:${srv.address().port}/index.html?${q}`);await p.waitForFunction('window.__ready',{timeout:60000});
const shot=async n=>{await p.evaluate('__dbg.draw()');const d=await p.evaluate(()=>{__dbg.draw();return 1});await p.screenshot({path:`/tmp/work/${n}.png`,timeout:90000});};
await (await import(path.resolve(script))).default({p,shot});await br.close();srv.close();
