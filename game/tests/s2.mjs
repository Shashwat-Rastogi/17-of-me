export default async({p,shot})=>{
 await p.evaluate(()=>{S.man=1;for(const e of document.querySelectorAll('.ui'))e.style.display='none';const d=__dbg;d.step(.03,30);d.look=(x,y,z,tx,ty,tz)=>{d.cam.position.set(x,y,z);d.cam.lookAt(tx,ty,tz)};d.P.x=0;d.P.z=3.2;d.P.ry=0;d.P.place();d.B.x=-2.6;d.B.z=2.2;d.B.ry=.3;d.B.place();d.look(1.4,1.7,6.2,-.3,1.3,3);});await shot('b1');
 await p.evaluate(()=>{const d=__dbg;d.look(-1.2,3.3,6.6,-2.6,2.6,2.2);});await shot('b2');
 await p.evaluate(()=>{const d=__dbg;d.P.mat.userData.u.uCr.value=.6;d.P.ry=Math.PI;d.P.place();d.look(.9,1.8,5.6,0,1.2,3);});await shot('b3');
 await p.evaluate(()=>{const d=__dbg;for(const e of document.querySelectorAll('.ui'))e.style.display='';d.newGame();S.god=1;d.keys.KeyW=1;d.step(.016,62);d.keys.KeyW=0;for(let i=0;i<2;i++){d.press('slash');d.step(.016,26)}d.press('slash');d.step(.016,26)});await shot('b4');
};
