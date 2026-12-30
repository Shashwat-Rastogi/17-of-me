export default async({p,shot})=>{await p.evaluate(()=>{S.man=1;S.seen=1;__dbg.newGame();S.hz0=-10;});console.log(await p.evaluate(()=>Object.keys(__dbg).join()));
await p.evaluate(()=>{S.ph='gate';S.pt=0;for(let i=0;i<870;i++)__dbg.step(.0166)});await shot('r0');
const v=[[0,1.2,.05],[-.8,.6,0],[.8,.6,0],[0,.6,-.9],[0,.6,.9]];
for(let i=0;i<5;i++){await p.evaluate(v=>{window.__cam=v},v[i]);await p.evaluate(()=>{const f=__dbg.fallen,c=__dbg.cam;const h=c.position.clone();f.o.getObjectByName('Head').getWorldPosition(h);const v=window.__cam;c.position.set(h.x+v[0],h.y+v[1],h.z+v[2]);c.lookAt(h.x,h.y+.05,h.z);c.updateMatrixWorld();});await shot('r'+(i+1));}}
