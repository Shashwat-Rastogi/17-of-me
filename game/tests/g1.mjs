export default async({p,shot})=>{const st=n=>p.evaluate(n=>__dbg.step(.0166,n),n);
 await p.evaluate(()=>{S.man=1;__dbg.step(.016,30)});await p.waitForTimeout(400);await shot('g0');await p.evaluate(()=>__dbg.newGame());await st(110);await shot('g1');await st(140);await shot("g2");await st(95);await shot("g3");await st(170);await shot('g4');await st(170);await shot('g5');
 await p.evaluate(()=>{const d=__dbg;d.keys.KeyA=1;d.step(.0166,40);d.keys.KeyA=0;for(let i=0;i<50&&!(d.P.st==='slash'&&d.P.tt>.2);i++){d.press('slash');d.step(.0166)}});await shot('g6');
 await p.evaluate(()=>{const d=__dbg;for(let i=0;i<600&&S.ph==='duel';i++)d.step(.0166);d.step(.0166,38)});await shot('g7');console.log(await p.evaluate('S.ph'));
 await p.evaluate(()=>{const d=__dbg;for(let i=0;i<600&&S.ph!=='wake';i++)d.step(.0166);d.step(.0166,70)});await shot('g8');
};
