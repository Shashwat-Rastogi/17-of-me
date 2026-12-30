export default async({p,shot})=>{
 await p.evaluate(()=>{const d=__dbg;S.man=1;d.step(.016,2)});await p.waitForTimeout(500);await shot('e0');
 await p.evaluate(()=>{const d=__dbg;d.newGame();d.step(.0166,95)});await shot('e1');await p.evaluate(()=>__dbg.step(.0166,190));await shot('e2');await p.evaluate(()=>__dbg.step(.0166,120));await shot('e3');await p.evaluate(()=>__dbg.step(.0166,105));await shot('e4');
 await p.evaluate(()=>{const d=__dbg;for(let i=0;i<300&&S.ph!=='duel';i++)d.step(.0166);S.god=1;window.fight=n=>{const k=d.keys;for(let i=0;i<n;i++){const D=Math.hypot(d.P.x-d.B.x,d.P.z-d.B.z);k.KeyW=D>3.6?1:0;if(i%9===0)d.press('slash');d.step(.0166)}};
 window.w=(k,q)=>{for(let i=0;i<400;i++){if(d.P.st==='slash'&&d.P.k===k&&d.P.tt>q)return;fight(1);}};d.step(.0166,30)});await shot('e5');await p.evaluate(()=>{fight(60);w(0,.18);});await shot('e6');
 await p.evaluate(()=>{w(1,.2)});await shot('e7');await p.evaluate(()=>{w(2,.33)});await shot('e8');
};
