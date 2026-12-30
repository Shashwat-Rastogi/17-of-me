export default async({p,shot})=>{await p.evaluate(()=>{S.man=1;__dbg.newGame();for(let i=0;i<290;i++)__dbg.step(.0166)});
const v=[[0,.1,-.9],[-.6,.1,-.7]];
for(let i=0;i<2;i++){await p.evaluate(v=>{const f=__dbg.P,c=__dbg.cam;const h=c.position.clone();f.o.updateMatrixWorld(true);f.o.getObjectByName('Head').getWorldPosition(h);const a=f.ry;c.position.set(h.x+v[0],h.y+v[1],h.z+v[2]);c.lookAt(h.x,h.y+.05,h.z);c.fov=40;c.updateProjectionMatrix();c.updateMatrixWorld();},v[i]);await shot('q'+i);}}
