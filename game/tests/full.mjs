import fs from 'fs';export default async({p,shot})=>{for(const f of['bot2','c1bot'])await p.evaluate(fs.readFileSync(`/tmp/work/${f}.js`,'utf8'));const T=process.argv[3].match(/tag=(\w)/)[1];
await p.evaluate(()=>{S.man=1;__dbg.newGame()});console.log(await p.evaluate(()=>c1run()));
await p.evaluate(()=>{let i=0;while(S.ph==='intro'&&i++<3000)__dbg.step(.0166)});await p.evaluate(()=>__dbg.step(.0166,250));await shot('e0');
if(T==='d')await p.evaluate(()=>{let i=0;while(S.ph==='duel'&&i++<3000){S.t>3&&__dbg.en[0].o.visible;__dbg.step(.0166)}});
else await p.evaluate(()=>{let i=0;while(S.ph==='duel'&&i++<3000)__dbg.step(.0166)});
let el=0;for(const[n,f]of[[1,60],[2,160],[3,170],[4,140],[5,200],[6,280]]){await p.evaluate(f=>__dbg.step(.0166,f),f);el+=f;console.log(n,await p.evaluate(()=>S.ph+' '+S.pt.toFixed(1)+' '+document.querySelector('#line').textContent));await shot('e'+n);}
console.log(await p.evaluate(()=>bot(.6)));for(const[n,f]of[[7,1100],[8,90],[9,350]]){await p.evaluate(f=>__dbg.step(.0166,f),f);console.log(n,await p.evaluate(()=>S.ph+' '+S.pt.toFixed(1)+' '+document.querySelector('#line').textContent));await shot('e'+n);}
}
