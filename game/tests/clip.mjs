export default async({p})=>{const q=new URLSearchParams(process.argv[3]);const part=q.get('part'),pre=+(q.get('ev')||1);let n=0;
await p.evaluate(pc=>{S.man=1;S.seen=pc;__dbg.newGame();const s=document.createElement('style');s.textContent='body>*:not(canvas){display:none!important}';document.head.append(s);
window.look=(x,y,z,a,b,c,f)=>{const d=__dbg,m=d.cam;m.position.set(x,y,z);m.lookAt(a,b,c);m.fov=f;m.updateProjectionMatrix();};},part==='c'?1:0);
const run=async(sec,fn)=>{const N=Math.round(sec*30);for(let i=0;i<N;i++){const sh=i%pre===0;await p.evaluate(([f,t,sh])=>{const d=__dbg;d.step(.01667,2);eval(f)(d,t);if(sh)d.draw();},[fn,i/30,sh]);if(sh)await p.screenshot({path:`/tmp/work/clip/${part}_${String(n).padStart(4,'0')}.jpg`,type:'jpeg',quality:93});n++;}};
if(part==='a'){await p.evaluate(()=>{const d=__dbg;d.enter(8);d.step(.0166,20);d.press('hand');d.step(.0166,30);d.keys.KeyW=1;d.step(.0166,60);});
await run(4.5,`(d,t)=>{const x=(d.P.x+d.H.x)/2,z=(d.P.z+d.H.z)/2,a=d.P.ry+1.15+t*.10;look(x+Math.sin(a)*3.7,.95,z+Math.cos(a)*3.7,x,.82,z,38)}`);}
if(part==='b'){await p.evaluate(()=>{const d=__dbg;d.enter(6);let k=0;while(S.pt<8.4&&k++<2000)d.step(.0166);});
await run(4.2,`(d,t)=>{const H=d.H,h=H.o.getObjectByName('Head').getWorldPosition(d.V()),a=H.ry+(.72-t*.05);look(h.x+Math.sin(a)*(1.12-t*.03),h.y+.06,h.z+Math.cos(a)*(1.12-t*.03),h.x+.02,h.y+.02,h.z,30)}`);}
if(part==='c'){await p.evaluate(()=>{const d=__dbg;d.step(.0166,20);S.lives.push({frames:S.frames.slice(),ev:[],dur:S.t,cr:.2});for(const a of d.en)a.vis(false);d.P.u.uBlk.value=1;d.P.u.uCr.value=.45;d.startChoice();d.step(.0166,560);d.choose('let');let k=0;while(S.ph!=='raid'&&k++<4000)d.step(.0166);S.toS='';S.wt=999;S.wave=9;});
for(const[m,who,sec,gap]of[['draw','v',1.5,3.4],['b','v',1.3,1.8],['spin','v',1.5,1.9],['throw','v',2.2,1.4],['leap','b',1.9,3.6],['kick','v',1.6,1.7]]){
await p.evaluate(([m,who,gap])=>{const d=__dbg,P=d.P;for(const a of d.mobs){a.m=null;a.rag=null;a.held=0;a.vis(false);if(a.pole)a.pole.visible=false;}d.mobs.length=0;const X=0,Z=0;P.x=X;P.z=Z;P.ry=0;P.st='move';P.rag=null;P.vx=P.vz=0;P.air=0;P.inv=3;S.slow=S.stop=S.shake=0;S.wt=999;S.hearts=5;d.spawn(who);const a=window.A=d.mobs[0];a.x=X;a.z=Z+gap;a.ry=Math.PI;a.m.cd=9;if(who==='v')a.m.hp=1;d.step(.0166,30);a.x=X;a.z=Z+gap;P.x=X;P.z=Z;P.ry=0;P.inv=3;d.step(.0166,3);
const K={b:1,spin:3,leap:4,kick:5,draw:6};window.go=()=>m==='throw'?d.throwIt(a):d.swingP(K[m],a);window.g0=0;window.CX=undefined;},[m,who,gap]);
const side=n%2?1:1;await run(sec,`(d,t)=>{if(!g0&&t>.12){g0=1;go();}const P=d.P,x=(P.x+A.x)/2,z=(P.z+A.z)/2;window.CX=CX===undefined?x:CX+(x-CX)*.12;window.CZ=t<.02?z:CZ+(z-CZ)*.12;look(CX+4.1,1.25,CZ+1.5-t*.25,CX,1.0,CZ,40)}`);}}
console.log(part,n);};
