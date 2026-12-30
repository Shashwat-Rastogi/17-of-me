// Where the hands go. Works from the clip name, so a past life holds its sword the same way when it replays.
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t;
export const X={reach:null,grip:null,live:()=>true};
const HOLD=[-.022,.068,0],REAR=-.15; // the hilt inside the right hand, and where the left hand closes on it
// [grip place, blade direction] in his own space: right, up, forward
const GD={
 k:{idle:[[-.035,.99,.35],[.07,.58,.80]],run:[[-.27,.95,-.04],[-.22,-.10,-.95]],block:[[-.13,1.14,.36],[.56,.80,.12]],rest:[[-.31,.80,.10],[-.18,-.52,.78]]},
 h:{idle:[[-.17,1.30,.16],[-.16,.96,-.22]],run:[[-.19,1.24,.12],[-.22,.90,-.40]],block:[[-.13,1.14,.36],[.56,.80,.12]],rest:[[-.31,.80,.10],[-.18,-.52,.78]]},
 j:{idle:[[-.05,1.62,.14],[-.10,.55,-.83]],run:[[-.10,1.50,.12],[-.12,.60,-.79]],block:[[-.13,1.14,.36],[.56,.80,.12]],rest:[[-.31,.80,.10],[-.18,-.52,.78]]},
 c:{idle:[[-.27,1.22,.16],[-.10,.62,-.78]],run:[[-.27,1.20,.18],[-.10,.62,-.78]],rest:[[-.27,1.22,.16],[-.10,.62,-.78]]},
 p:{idle:[[-.13,1.00,.00],[.24,.12,.96]],run:[[-.16,1.02,.02],[.24,.36,.90]],rest:[[-.27,1.04,.16],[.02,1,.05]]}};
const KIND=n=>/^Sword_Idle/.test(n)?'idle':/^(Jog_|Sprint)/.test(n)?'run':/^Sword_Block/.test(n)?'block':/^Walk_/.test(n)?'walk':/^Idle_Loop/.test(n)?'stand':'';
const TWO=/^Sword_(Regular|Heavy|Light|UpperCut|Ground|Dash|Aerial|Attack|Idle|Block)|^TreeChop|^Mining|^Jog|^Sprint|^Walk_|^Idle_Loop/;
const g=V(),b=V(),p=V(),y=V(),x=V(),t1=V(),t2=V(),m=new THREE.Matrix4(),q=Q(),q2=Q();
function orient(a,bone,yd,zd,w){y.copy(yd).addScaledVector(zd,-yd.dot(zd)).normalize();x.crossVectors(y,zd);m.makeBasis(x,y,zd);q.setFromRotationMatrix(m);bone.parent.getWorldQuaternion(q2);q.premultiply(q2.invert());bone.quaternion.slerp(q,w);bone.updateMatrixWorld(true);}
export function arms(a,dt){const st=a.sty;if(!st||a.rag||a.u.uNs?.value>.5&&st!=='p'){a.gw=a.lw=0;return;}if(st==='p'&&!a.pole?.visible){a.gw=a.lw=0;return;}
 const mo=a.mo,G=GD[st],n=a.req,live=X.live(),jump=!(dt>0),s=a.s,c=Math.cos(a.ry),sn=Math.sin(a.ry);let k=KIND(n);if(k==='walk')k=live||st==='p'?'idle':'';if(k==='stand')k=st==='p'?'rest':live&&st==='c'?'idle':'';if(k==='idle'&&!live)k='rest';if(k==='run'&&!live&&st!=='p')k='';if(!G[k]||a.free)k='';
 const e=(r)=>jump?1:1-Math.exp(-dt*r);
 if(k){const[A,B]=G[k];const T=a.gT??={g:V(...A),b:V(...B)};const f=e(k==='block'?30:11);if((a.gw||0)<.02||jump){T.g.set(...A);T.b.set(...B);}else{T.g.x=lerp(T.g.x,A[0],f);T.g.y=lerp(T.g.y,A[1],f);T.g.z=lerp(T.g.z,A[2],f);t1.set(...B);T.b.lerp(t1,f).normalize();}}
 a.gw=lerp(a.gw||0,k?1:0,e(k?(k==='block'?26:13):34));
 a.o.updateMatrixWorld(true);const hr=mo.b('hand_r'),hl=mo.b('hand_l'),W=(o,v)=>o.set(a.o.position.x+(v.x*c+v.z*sn)*s,a.o.position.y+v.y*s,a.o.position.z+(v.z*c-v.x*sn)*s);
 if(a.gw>.01&&a.gT){// the hands hang from the chest, so breath, steps and hits carry into the blade
  const ch=mo.b('spine_03').getWorldPosition(p),cy=(ch.y-a.o.position.y)/s,run=k==='run',ph=mo.ph*Math.PI*2;t1.copy(a.gT.g);t1.y+=clamp(cy-1.28,-.5,.14)*(run?.6:.9)+Math.sin((a.at||0)*2.2+(a.x*3%6))*.006;t1.x+=run?Math.sin(ph)*.03:0;t1.z+=run?-Math.cos(ph)*.10:0;if(run)t1.y+=Math.cos(ph*2)*.02;t1.x-=mo.lag.x*.10;t1.z+=mo.lag.z*.10;
  W(g,t1);t2.copy(a.gT.b);t2.x-=mo.lag.x*.5+mo.hit.z*.5;t2.y+=mo.hit.x*.6;t2.normalize();b.set(t2.x*c+t2.z*sn,t2.y,t2.z*c-t2.x*sn);
  const sh=mo.b('upperarm_r').getWorldPosition(t2),yd=V().copy(g).sub(sh);y.copy(yd).addScaledVector(b,-yd.dot(b)).normalize();const wr=V().copy(g).addScaledVector(y,-HOLD[1]*s);X.reach(a,'r',wr,a.gw);orient(a,hr,yd,b.clone(),a.gw);if(X.grip)X.grip(a,'r',1);}
 // the left hand finds the hilt wherever the right hand has taken it
 let want=TWO.test(n)&&(k||live)&&!a.free?1:0;if(k==='run'&&(st==='k'||st==='c'))want=0;if(k==='rest'&&st!=='p')want=0;
 const rear=st==='p'?.36:st==='c'?-.17:REAR;hr.updateMatrixWorld(true);const lp=hr.localToWorld(V(HOLD[0],HOLD[1],rear)),bd=V(0,0,1).transformDirection(hr.matrixWorld),sl=mo.b('upperarm_l').getWorldPosition(V()),D=lp.distanceTo(sl)/s;
 if(D>.60||D<.14)want=0;a.lw=lerp(a.lw||0,want,e(want?14:22));
 if(a.lw>.01){const yd=lp.clone().sub(sl);y.copy(yd).addScaledVector(bd,-yd.dot(bd));if(y.lengthSq()<1e-4)return;y.normalize();const wr=lp.addScaledVector(y,-HOLD[1]*s);X.reach(a,'l',wr,a.lw);orient(a,hl,yd,bd,a.lw);if(X.grip&&a.lw>.4)X.grip(a,'l',1);}}
