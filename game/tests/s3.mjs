export default async({p,shot})=>{
 await p.evaluate(()=>{const d=__dbg;S.man=1;d.newGame();S.god=1;window.fight=n=>{const k=d.keys;for(let i=0;i<n;i++){const D=Math.hypot(d.P.x-d.B.x,d.P.z-d.B.z);k.KeyW=D>2.9?1:0;k.KeyD=(i>>6)%3===S.life%3?1:0;if(i%9===0)d.press(i%130===0?'dodge':'slash');d.step(.0166)}};fight(1035);});await shot('c1');
 await p.evaluate(()=>{fight(75)});await shot('c2');
 await p.evaluate(()=>{fight(320)});await shot('c3');
 await p.evaluate(()=>{fight(1000);fight(1000);fight(700);});await shot('c4');console.log(await p.evaluate('S.ph+S.life+" "+S.hp'));
};
