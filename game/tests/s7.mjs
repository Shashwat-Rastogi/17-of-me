export default async({p,shot})=>{
 await p.evaluate(()=>{const d=__dbg;S.man=1;d.step(.016,2);S.seenIntro=1;d.newGame();S.god=1;window.fight=n=>{const k=d.keys;for(let i=0;i<n;i++){const D=Math.hypot(d.P.x-d.B.x,d.P.z-d.B.z);k.KeyW=D>3.6?1:0;if(i%9===0)d.press('slash');d.step(.0166)}};
 for(let i=0;i<2000&&S.ph==='duel';i++)fight(1);d.step(.0166,36)});await shot('f1');
 await p.evaluate(()=>{const d=__dbg;for(let i=0;i<400&&S.ph!=='rewind';i++)d.step(.0166);d.step(.0166,30)});await shot('f2');
 await p.evaluate(()=>{const d=__dbg;for(let i=0;i<400&&S.ph!=='wake';i++)d.step(.0166);d.step(.0166,55)});await shot('f3');
 await p.evaluate(()=>{const d=__dbg;for(let i=0;i<400&&S.ph!=='duel';i++)d.step(.0166);for(let i=0;i<900&&!S.jq;i++)fight(1);for(let i=0;i<90&&S.jq;i++)d.step(.0166);d.step(.0166,14)});await shot('f4');
 await p.evaluate(()=>{const d=__dbg;for(let i=0;i<5000&&!(S.life===5&&S.t>5.5&&S.ph==='duel');i++)fight(1);});await shot('f5');
 await p.evaluate(()=>{const d=__dbg;S.hp=5;for(let i=0;i<1400&&S.ph!=='turn';i++)fight(1);d.keys.KeyW=0;d.step(.0166,185)});await shot('f6');
 await p.evaluate(()=>{const d=__dbg;d.step(.0166,190)});await shot('f7');
 await p.evaluate(()=>{const d=__dbg;for(let i=0;i<400&&S.ph!=='betray';i++)d.step(.0166);d.step(.0166,220)});await shot('f8');console.log(await p.evaluate('S.ph+S.life'));
};
