import fs from 'fs';export default async({p,shot})=>{const L=+process.argv[4]>+process.argv[5]?'L':'P';const st=n=>p.evaluate(n=>__dbg.step(.0166,n),n);await p.evaluate(fs.readFileSync('/tmp/work/bot2.js','utf8'));
await shot('p'+L+0);await p.evaluate(()=>{S.man=1;S.seen=1;__dbg.newGame();});await st(260);await shot('p'+L+1);
await p.evaluate(()=>{for(let i=0;i<3000&&S.ph!=='duel';i++)__dbg.step(.0166)});await st(290);await shot('p'+L+2);
await p.evaluate(()=>bot(.5));await st(130);await shot('p'+L+3);await p.evaluate(()=>{for(let i=0;i<3000&&S.ph!=='rev';i++)__dbg.step(.0166)});await st(120);await shot('p'+L+4);
await p.evaluate(()=>__dbg.gh.forEach(g=>g.gone||g.vis(false)));console.log(L,await p.evaluate(()=>JSON.stringify({w:document.documentElement.scrollWidth,iw:innerWidth})));}
