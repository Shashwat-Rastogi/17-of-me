import {createRequire} from 'module';const {chromium}=createRequire('/home/user/game/tools/shot.mjs')('playwright-core');
const mob=process.argv[2]==='m';const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const cx=await br.newContext({viewport:mob?{width:390,height:844}:{width:960,height:540},hasTouch:mob,isMobile:mob,offline:true});const p=await cx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errs.push('NET '+r.url())});
const tap=s=>mob?p.tap(s):p.click(s);const L=(...a)=>console.log(mob?'M':'D',...a);const sh=async n=>{await p.evaluate(()=>{__dbg.ren.render=__dbg.ren.__r;__dbg.draw();});await p.screenshot({path:`/tmp/work/${mob?'m':'d'}${n}.png`});await p.evaluate(()=>{__dbg.ren.render=()=>{}});};
await p.goto('file:///home/user/17-of-me/game/dist/index.html');await p.waitForFunction('window.__ready',{timeout:60000});await p.evaluate(()=>{__dbg.ren.__r=__dbg.ren.render});await sh('t0');
const ph=()=>p.evaluate(()=>S.ph+' k'+S.k+' t'+S.pt.toFixed(1)+' x'+__dbg.P.x.toFixed(1)+' '+__dbg.P.st+' cam'+(S.camYaw||0).toFixed(2));
await tap('#go');await p.waitForTimeout(700);L(await ph());await p.evaluate(()=>__dbg.enter(1));await p.waitForTimeout(300);await tap('#skip');await p.waitForTimeout(300);L('skip->',await ph());
const act=async(sel,btn)=>mob?p.tap(sel):p.mouse.click(400,250,{button:btn});
await p.evaluate(()=>{__dbg.enter(3)});await p.waitForTimeout(200);for(let i=0;i<4;i++){await act('#bslash','left');await p.waitForTimeout(700);}L('hits',await p.evaluate(()=>S.k+' n'+S.n));await sh('t1');
await p.evaluate(()=>{__dbg.enter(4)});await p.waitForFunction('S.bt>1.12&&!S.bhit',{timeout:15000,polling:10});await act('#bparry','right');await p.waitForTimeout(250);L('parry n',await p.evaluate(()=>S.n));
await p.evaluate(()=>__dbg.enter(7));await p.waitForTimeout(700);await act('#bslash','left');await p.waitForTimeout(400);L('hand->',await ph());await sh('t2');
await p.evaluate(()=>{__dbg.enter(11)});await p.waitForTimeout(300);await tap('#skip');await p.waitForTimeout(400);L('intro skip->',await ph());if(!mob){await p.mouse.move(900,300);await p.waitForTimeout(900);L('mouse look',await ph());}
await p.evaluate(()=>{__dbg.H.z=-2;__dbg.P.x=2.4;__dbg.P.z=-3;__dbg.startChoice()});await p.waitForFunction("S.c>=3",{timeout:20000});await p.waitForTimeout(1300);await sh('t3');await tap(process.argv[2]==='m'?'#clet':'#chold');await p.waitForTimeout(500);L('chose',await ph());await p.waitForTimeout(400);await tap('#skip');await p.waitForTimeout(1500);L('fight',await ph());await sh('t4');
await p.waitForFunction("S.ph==='holdend'||S.ph==='raidlose'",{timeout:45000});L(await ph());
L('errors',JSON.stringify(errs));await br.close();
