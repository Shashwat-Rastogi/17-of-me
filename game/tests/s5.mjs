export default async({p,shot})=>{
 await p.evaluate(()=>{const d=__dbg;S.man=1;d.step(.016,2)});await p.waitForTimeout(600);await shot('d0');await p.evaluate(()=>{const d=__dbg;
 d.newGame();S.god=1;window.fight=n=>{const k=d.keys;for(let i=0;i<n;i++){const D=Math.hypot(d.P.x-d.B.x,d.P.z-d.B.z);k.KeyW=D>2.9?1:0;if(i%9===0)d.press('slash');d.step(.0166)}};fight(62);
 const w=(k,q)=>{for(let i=0;i<200;i++){if(d.P.st==='slash'&&d.P.k===k&&d.P.tt>q)return;fight(1);}};window.w=w;w(0,.18);});await shot('d1');
 await p.evaluate(()=>{w(1,.2)});await shot('d2');await p.evaluate(()=>{w(2,.36)});await shot('d3');
 await p.evaluate(()=>{fight(1000);fight(1000);w(0,.2)});await shot('d4');
 await p.evaluate(()=>{S.hp=5;for(let i=0;i<900&&S.ph!=='turn';i++)fight(1);__dbg.step(.0166,150)});await shot('d5');
 await p.evaluate(()=>{__dbg.keys.KeyW=0;__dbg.step(.0166,150)});await shot('d6');
 await p.evaluate(()=>{for(const g of __dbg.ghosts)g.gone=true;S.swung=true;__dbg.step(.0166,150)});await shot('d7');
 await p.evaluate(()=>{for(let i=0;i<600&&S.ph!=='last';i++)__dbg.step(.0166);__dbg.step(.0166,80)});await shot('d8');
 await p.evaluate(()=>{const d=__dbg;for(let i=0;i<480;i++){if(i%25==0)d.press('slash');d.step(.0166)}});await shot('d9');
 await p.evaluate(()=>{const d=__dbg;for(let i=0;i<800&&S.ph!=='end';i++){d.step(.0166)};d.step(.03,40)});await shot('d10');console.log(await p.evaluate('S.ph'));
 await p.evaluate(()=>{const d=__dbg;d.newGame();S.god=1;fight(400);S.hp=5;for(let i=0;i<900&&S.ph!=='betray';i++)fight(1);d.keys.KeyW=0;S.swung=false;for(let i=0;i<1300&&S.ph!=='mercy';i++){d.P.inv=9;d.step(.0166)}d.step(.0166,190)});await shot('d11');console.log(await p.evaluate('S.ph'));
 await p.evaluate(()=>{const d=__dbg;for(let i=0;i<1300&&S.ph!=='walk';i++)d.step(.0166);d.step(.0166,200)});await shot('d12');
};
