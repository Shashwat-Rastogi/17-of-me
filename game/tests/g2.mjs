import fs from 'fs';export default async({p,shot})=>{const st=n=>p.evaluate(n=>__dbg.step(.0166,n),n);await p.evaluate(fs.readFileSync('/tmp/work/bot2.js','utf8'));
 await p.evaluate(()=>{S.man=1;__dbg.newGame()});await st(250);await shot('h0');
 console.log(await p.evaluate(()=>{S.seen=1;S.ph='title';__dbg.newGame();const r=bot(.8,2600);return r}));await shot('h1');
 console.log(await p.evaluate(()=>{let i=0;while(i++<40&&!(S.ph==='duel'&&S.life>=5&&__dbg.P.st==='slash'&&__dbg.P.tt>.16&&__dbg.P.tt<.3&&S.t>3))bot(.8,17+i);return S.life+' '+S.t}));await shot('h2');
 console.log(await p.evaluate(()=>{const r=bot(.9,60000);return r}));
 for(const [i,n] of [[3,170],[4,320],[5,120],[6,290],[7,150],[8,230]]){await st(n);await shot('h'+i);}
};
