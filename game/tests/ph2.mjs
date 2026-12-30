import fs from 'fs';export default async({p,shot})=>{const st=n=>p.evaluate(n=>__dbg.step(.0166,n),n);await p.evaluate(fs.readFileSync('/tmp/work/bot2.js','utf8'));
await p.evaluate(()=>{S.man=1;__dbg.newGame();});await st(120);await shot('w0');await st(170);await shot('w1');
await p.evaluate(()=>{for(let i=0;i<3000&&S.ph!=='duel';i++)__dbg.step(.0166)});await st(200);await shot('w2');await p.evaluate(()=>{for(let i=0;i<3000&&S.ph!=='lost';i++)__dbg.step(.0166)});await st(30);await shot('w3');
await p.evaluate(()=>bot(.5));await p.evaluate(()=>{for(let i=0;i<3000&&S.ph!=='rev';i++)__dbg.step(.0166)});await st(120);await shot('w4');
await p.evaluate(()=>{__dbg.H.z=0;for(const g of __dbg.gh){g.gone=true;g.vis(false)}});await st(30);await shot('w5');}
