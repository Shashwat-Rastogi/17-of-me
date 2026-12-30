// Movement layer. A clip gives the pose; everything here makes the body carry weight:
// inertialized blends, planted feet, stride and direction warping, counter-rotation, lean, springs, and a ragdoll with muscles.
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,sm=t=>{t=clamp(t);return t*t*(3-2*t);};
const angd=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;};
const q1=Q(),q2=Q(),q3=Q(),v1=V(),v2=V(),v3=V(),v4=V(),v5=V(),v6=V(),UP=V(0,1,0),m1=new THREE.Matrix4();
export const G={hill:()=>0,cam:null,far:16,detail:2};
const LOCO=/^(Walk_|Jog_|Sprint|Hold|HanaWalk|Zombie_Run)/,PLANT=/^(Idle|TreeChop|Mining|Hit_Stomach|Hit_Shoulder|Zombie_Run|Walk_|Jog_|Sprint|Hold|Hana|Sword_(Idle|Regular|Heavy|Light|Block|Upper|Dash|Ground)|Hit_Chest|Celebration|Interact|Yes|NinjaJump_Land|Dodge)/;
const DIR={Walk_Loop:['Walk_Loop','Walk_L_Loop','Walk_Bwd_Loop','Walk_R_Loop'],Jog_Fwd_Loop:['Jog_Fwd_Loop','Jog_Left_Loop','Jog_Bwd_Loop','Jog_Right_Loop']};
const NAT={Walk_Loop:.94,Walk_Formal_Loop:.94,HanaWalk:.94,HoldWalk:.94,Walk_Bwd_Loop:1,Walk_L_Loop:.55,Walk_R_Loop:.55,Jog_Fwd_Loop:6,Jog_Bwd_Loop:3.8,Jog_Left_Loop:2.3,Jog_Right_Loop:2.3,Sprint_Loop:8.4,Zombie_Run_Fwd_Loop:3.9};
export class Motion{
 constructor(a){this.a=a;this.on=true;this.B=[];a.o.traverse(n=>{if(n.isBone)this.B.push(n);});this.i={};this.B.forEach((b,i)=>this.i[b.name]=i);const n=this.B.length;
  this.raw=this.B.map(b=>b.quaternion.clone());this.out=this.raw.map(q=>q.clone());this.prev=this.raw.map(q=>q.clone());this.ax=Array.from({length:n},()=>V());this.x0=new Float32Array(n);this.v0=new Float32Array(n);this.t1=0;this.tt=9;
  const p=this.b('pelvis');this.pp=p.position.clone();this.po=p.position.clone();this.pq=p.position.clone();this.pd=V();this.v=V();this.sv=V();this.lv=V();this.ac=V();this.d=0;this.lean=V();this.feet=['l','r'].map(s=>({s,off:V(),lk:false,p:V(),yaw:0,st:-1}));this.dip=0;this.dv=0;this.hit=V();this.hv=V();this.lag=V();this.lgv=V();this.kc=null;this.first=true;this.ph=0;this.root=V();}
 b(n){return this.B[this.i[n]];}
 // the mixer only writes bones that changed, so give it back exactly what it last wrote
 before(){for(let i=0;i<this.B.length;i++)this.B[i].quaternion.copy(this.raw[i]);this.b('pelvis').position.copy(this.pp);}
 // which clip really fits the way he is moving
 pick(a,dt){const A=this.a;if(dt>0){const dx=A.x-this.root.x,dz=A.z-this.root.z,l=Math.hypot(dx,dz);if(l/dt>16||this.first){this.v.set(0,0,0);this.feet.forEach(f=>{f.lk=false;f.off.set(0,0,0);f.st=-1;});}else this.v.set(dx/dt,0,dz/dt);this.first=false;const k=1-Math.exp(-dt*12);this.lv.copy(this.sv);this.sv.lerp(this.v,k);this.ac.set((this.sv.x-this.lv.x)/dt,0,(this.sv.z-this.lv.z)/dt);this.root.set(A.x,0,A.z);}
  const D=DIR[a];this.th=0;this.sp=Math.hypot(this.sv.x,this.sv.z);if(!D||this.sp<.45||A.scripted)return a;const th=angd(A.ry,Math.atan2(this.sv.x,this.sv.z)),q=this.dq??0,cen=[0,Math.PI/2,Math.PI,-Math.PI/2];if(Math.abs(angd(cen[q],th))>1.05)this.dq=Math.round(((th+Math.PI*2)%(Math.PI*2))/(Math.PI/2))%4;this.th=clamp(angd(cen[this.dq??0],th),-.75,.75);return D[this.dq??0];}
 // step rhythm comes from the ground he covers, and is shared by every gait so the feet never change over in mid-step
 clock(a,t,dt,dur){if(!NAT[a])return t;if(!(dt>0)){this.ph=t/dur;this.lt=t;return t;}const n=NAT[a]*this.a.s,r=this.sp/n;if(this.sp>.22){this.swT=clamp(Math.pow(r,.55),.6,1.38);this.ph+=dt*clamp(r/this.swT,.35,1.9)/dur;}else{this.swT=1;this.ph+=clamp((t-(this.lt??t))/dur,0,.06);}this.lt=t;return((this.ph%1)+1)%1*dur;}
 // inertialization: jump to the new clip at once and let the difference die away with its own speed
 after(sw,dt,dur){const n=this.B.length;if(dt<=0){this.tt=9;}for(let i=0;i<n;i++)this.raw[i].copy(this.B[i].quaternion);const pel=this.b('pelvis');this.pp.copy(pel.position);
  if(sw&&dt>0){this.t1=dur;this.tt=0;for(let i=0;i<n;i++){q1.copy(this.raw[i]).invert();q2.copy(this.out[i]).multiply(q1);if(q2.w<0)q2.set(-q2.x,-q2.y,-q2.z,-q2.w);const s=Math.hypot(q2.x,q2.y,q2.z),an=2*Math.atan2(s,q2.w);this.x0[i]=an;const ax=this.ax[i];if(s>1e-5)ax.set(q2.x/s,q2.y/s,q2.z/s);else ax.set(1,0,0);q3.copy(this.prev[i]).multiply(q1);if(q3.w<0)q3.set(-q3.x,-q3.y,-q3.z,-q3.w);const pr=2*Math.atan2(q3.x*ax.x+q3.y*ax.y+q3.z*ax.z,q3.w);this.v0[i]=clamp((an-pr)/dt,-14,Math.min(0,6));}this.pd.copy(this.po).sub(this.pp);}
  this.tt+=dt;if(this.tt<this.t1){const t=this.tt;for(let i=0;i<n;i++){const x0=this.x0[i];if(x0<1e-4)continue;let v=this.v0[i],T=this.t1;if(v<0)T=Math.min(T,-5*x0/v);if(t>=T)continue;const a0=Math.max(0,(-8*v*T-20*x0)/(T*T)),T2=T*T,T3=T2*T,A=-(a0*T2+6*v*T+12*x0)/(2*T3*T2),B=(3*a0*T2+16*v*T+30*x0)/(2*T2*T2),C=-(3*a0*T2+12*v*T+20*x0)/(2*T3);const x=((((A*t+B)*t+C)*t+a0/2)*t+v)*t+x0;q1.setFromAxisAngle(this.ax[i],x);this.B[i].quaternion.premultiply(q1);}const k=1-sm(t/this.t1);pel.position.addScaledVector(this.pd,k);}
  for(let i=0;i<n;i++){this.prev[i].copy(this.out[i]);this.out[i].copy(this.B[i].quaternion);}this.po.copy(pel.position);this.d=dt;this.fresh=true;}
 turnW(b,q){b.parent.updateWorldMatrix(true,false);b.parent.getWorldQuaternion(q2);q3.copy(q2).invert().multiply(q).multiply(q2);b.quaternion.premultiply(q3);}
 // rotate a bone about the actor's own right / up / forward
 rot(n,x,y,z){if(!x&&!y&&!z)return;const c=Math.cos(this.a.ry),s=Math.sin(this.a.ry);const b=this.b(n);if(y){this.turnW(b,q1.setFromAxisAngle(UP,y));}if(x)this.turnW(b,q1.setFromAxisAngle(v6.set(c,0,-s),x));if(z)this.turnW(b,q1.setFromAxisAngle(v6.set(s,0,c),z));}
 kick(dx,dz,p){const c=Math.cos(this.a.ry),s=Math.sin(this.a.ry);this.hv.x+=(dx*s+dz*c)*p;this.hv.z+=-(dx*c-dz*s)*p;this.hv.y+=(Math.random()-.5)*p*.8;}
 thud(p){this.dv+=p;}
 spring(o,v,k,d,dt){const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;for(let i=0;i<n;i++)for(const e of['x','y','z']){v[e]+=(-k*o[e]-d*v[e])*h;o[e]+=v[e]*h;}}
 // called when the root is in place: body first, then feet
 body(){if(!this.fresh)return;this.fresh=false;const A=this.a,dt=Math.min(this.d,.05),cl=A.a,loco=LOCO.test(cl),c=Math.cos(A.ry),s=Math.sin(A.ry);
  if(dt>0){this.spring(this.hit,this.hv,190,15,dt);{const n=Math.ceil(dt/.012),h=dt/n;for(let i=0;i<n;i++){this.dv+=(-230*this.dip-19*this.dv)*h;this.dip+=this.dv*h;}}
   // hair, sleeves and hems arrive late
   const f=-(this.v.x*s+this.v.z*c),l=-(this.v.x*c-this.v.z*s),tg=v1.set(clamp(l*.055,-.3,.3)-clamp((this.tr||0)*.03,-.2,.2),0,clamp(f*.05,-.32,.32)),n=Math.ceil(dt/.012),h=dt/n;for(let i=0;i<n;i++){this.lgv.x+=(70*(tg.x-this.lag.x)-7*this.lgv.x)*h;this.lgv.z+=(70*(tg.z-this.lag.z)-7*this.lgv.z)*h;this.lgv.y+=(90*(-this.dv*.10-this.lag.y)-8*this.lgv.y)*h;this.lag.addScaledVector(this.lgv,h);}
   this.tr=lerp(this.tr||0,clamp(angd(this.lry??A.ry,A.ry)/dt,-9,9),.25);this.lry=A.ry;}
  const u=A.u;if(u?.uLag)u.uLag.value.copy(this.lag);
  if(!this.on||A.rag)return;const near=!G.cam||G.cam.position.distanceTo(v1.set(A.x,1,A.z))<G.far;if(!near&&!A.big)return;A.o.updateMatrixWorld(true);const S=A.s,pel=this.b('pelvis');
  // direction warp: hips turn to the way he moves, chest stays on the target
  this.ths=lerp(this.ths||0,loco?this.th:0,1-Math.exp(-dt*9));let hy=this.ths*.8,sy=-this.ths*.8;
  const fl=this.b('foot_l'),fr=this.b('foot_r');
  if(loco&&!A.scripted){fl.getWorldPosition(v1);fr.getWorldPosition(v2);const df=((v1.x-v2.x)*s+(v1.z-v2.z)*c)/S,run=clamp(this.sp/5),dl=(v1.x-v2.x)*c-(v1.z-v2.z)*s;hy+=-df*lerp(.13,.17,run)*(1-Math.abs(this.ths));sy+=df*lerp(.30,.34,run)*(1-Math.abs(this.ths));this.sway=lerp(this.sway||0,clamp((v1.y-v2.y)/S,-.2,.2),.3);}else this.sway=lerp(this.sway||0,0,.1);
  // lean into speed and out of a stop
  const af=clamp((this.ac.x*s+this.ac.z*c)*.011,-.20,.20),al=clamp((this.ac.x*c-this.ac.z*s)*.010,-.16,.16)+clamp(this.sp*(this.tr||0)*.006,-.18,.18),k=1-Math.exp(-dt*7);this.lean.x=lerp(this.lean.x,af,k);this.lean.z=lerp(this.lean.z,-al,k);
  // power from the ground: hips, then chest, then shoulders, then the blade
  let hx=0,s2x=0,s2y=0,s3y=0,s3x=0;const K=this.kc;if(K&&K.q<1.35){const f=q=>q<-.35?-sm((q+1.05)/.55):q<.14?lerp(-1,1,sm((q+.35)/.49)):1-sm((q-.14)/1.0),a=K.a;if(K.d){hy+=f(K.q+.20)*.26*K.d*a;s2y+=f(K.q+.09)*.20*K.d*a;s3y+=f(K.q)*.24*K.d*a;hx=.10*f(K.q+.1)*a;}else{hx=.10*f(K.q+.2)*a;s2x=.24*f(K.q+.09)*a;s3x=.22*f(K.q)*a;}}
  this.rot('pelvis',this.lean.x*.55+hx*.5,hy,this.lean.z*.7-this.sway*.22);this.rot('spine_01',this.lean.x*.35+this.hit.x*.25,sy*.35+this.hit.y*.2,this.lean.z*.2+this.sway*.16+this.hit.z*.25);
  this.rot('spine_02',s2x+hx*.5+this.hit.x*.45,sy*.45+s2y,this.hit.z*.45+this.sway*.10);this.rot('spine_03',s3x+this.hit.x*.3,sy*.20+s3y+this.hit.y*.5,this.hit.z*.3);
  this.rot('neck_01',-(this.lean.x*.7+s2x*.5)-this.hit.x*1.1,-(hy+sy+s2y+s3y)*.55,-(this.lean.z)*.6-this.hit.z*.6);
  if(A.air>.03||!PLANT.test(cl)||Math.abs(A.rx||0)>.32||A.noFeet){this.feet.forEach(f=>{f.lk=false;f.st=-1;f.off.multiplyScalar(Math.exp(-dt*14));});if(this.dip>.001){pel.position.y-=0;}return;}
  A.o.updateMatrixWorld(true);this.legs(dt,loco,S,pel);}
 legs(dt,loco,S,pel){const A=this.a,ry=A.ry,y0=A.y,air=A.air>.05;let drop=clamp(this.dip,-.05,.34)*S;const T=[];
  // stride warp: a step is as long as the ground he covers
  this.sw=lerp(this.sw??1,loco?this.swT||1:1,.2);
  const hw=pel.getWorldPosition(v5),hxw=hw.x,hzw=hw.z,vl=Math.max(this.sp,.001),ux=this.sv.x/vl,uz=this.sv.z/vl;
  for(const f of this.feet){const th=this.b('thigh_'+f.s),ca=this.b('calf_'+f.s),ft=this.b('foot_'+f.s),ba=this.b('ball_'+f.s);const p=ft.getWorldPosition(V()),bp=ba.getWorldPosition(v2);f.q=(f.q??Q());ft.getWorldQuaternion(f.q);const h=(bp.y-y0)/S,yaw=Math.atan2(bp.x-p.x,bp.z-p.z);
   if(loco&&Math.abs(this.sw-1)>.01){const al=(p.x-A.x)*ux+(p.z-A.z)*uz,e=al*(this.sw-1);p.x+=ux*e;p.z+=uz*e;}
   let con=!air&&h<.047;if(loco&&this.sp>2.2&&dt>0){const vv=Math.hypot(p.x-(f.rx??p.x),p.z-(f.rz??p.z))/dt;f.vv=vv;con=!air&&h<.125&&vv<this.sp*.42;}f.rx=p.x;f.rz=p.z;f.dn=lerp(f.dn||0,con&&loco?clamp(h-.018,0,.11)*S:0,.45);const wx=p.x+f.off.x,wz=p.z+f.off.z;
   if(f.st>=0){// a small step to catch up after a turn
    f.st+=dt/.24;if(f.st>=1){f.st=-1;f.lk=true;f.p.set(p.x,0,p.z);f.yaw=yaw;}else{const k=sm(f.st);f.off.set((f.p.x-p.x)*(1-k),0,(f.p.z-p.z)*(1-k));f.up=Math.sin(f.st*Math.PI)*.075*S;f.dy=angd(yaw,f.yaw)*(1-k);}}
   else if(con&&f.lk){const ex=f.p.x-p.x,ez=f.p.z-p.z,e=Math.hypot(ex,ez)/S,ey=Math.abs(angd(f.yaw,yaw)),max=loco?.30:.17;if(e>max||ey>.6){if(loco||this.sp>1.6){f.lk=false;}else{const o=this.feet[0]===f?this.feet[1]:this.feet[0];if(o.st<0||e>max*1.8){f.st=0;f.lk=false;}}}if(f.lk||f.st>=0){f.off.set(ex,0,ez);f.dy=angd(yaw,f.yaw);}}
   else if(con&&!f.lk&&dt>0&&this.tt>.10&&f.off.length()<.16*S){f.lk=true;f.p.set(wx,0,wz);f.yaw=yaw;f.dy=0;}
   else if(!con)f.lk=false;
   if(!f.lk&&f.st<0){f.off.multiplyScalar(Math.exp(-dt*13));f.dy=(f.dy||0)*Math.exp(-dt*13);f.up=Math.min(.05,f.off.length()*.35);}else if(f.lk)f.up=0;
   p.x+=f.off.x;p.z+=f.off.z;const g=air?0:G.hill(p.x,p.z)-y0;p.y+=(f.up||0)-f.dn+(g>-1&&g<1?g:0);f.g=g;f.t=p;T.push(f);}
  // hips go down until both feet can reach
  const need=[];for(const f of T){const h=this.b('thigh_'+f.s).getWorldPosition(v1),k=this.b('calf_'+f.s).getWorldPosition(v2),a=this.b('foot_'+f.s).getWorldPosition(v3),L=(h.distanceTo(k)+k.distanceTo(a))*.992,dx=f.t.x-h.x,dz=f.t.z-h.z,hor=Math.min(L*.98,Math.hypot(dx,dz)),maxY=f.t.y+Math.sqrt(L*L-hor*hor);need.push(h.y-maxY);}
  drop=clamp(Math.max(drop,...need),-.03,.42*S);this.dr=lerp(this.dr||0,drop,1-Math.exp(-dt*22));{const pw=pel.getWorldPosition(v1);pw.y-=this.dr;pel.parent.worldToLocal(pw);pel.position.copy(pw);pel.updateMatrixWorld(true);}
  for(const f of T){this.ik2('thigh_'+f.s,'calf_'+f.s,'foot_'+f.s,f.t);const ft=this.b('foot_'+f.s);q1.copy(f.q);if(f.dy){q2.setFromAxisAngle(UP,clamp(f.dy,-.7,.7));q1.premultiply(q2);}
   if(f.lk||f.st<0&&f.g){const e=.12,nx=G.hill(f.t.x-e,f.t.z)-G.hill(f.t.x+e,f.t.z),nz=G.hill(f.t.x,f.t.z-e)-G.hill(f.t.x,f.t.z+e);if(Math.abs(nx)+Math.abs(nz)>.004){v1.set(nx,2*e,nz).normalize();q2.setFromUnitVectors(UP,v1);q1.premultiply(q2);}}
   ft.parent.getWorldQuaternion(q3);ft.quaternion.copy(q3.invert().multiply(q1));ft.updateMatrixWorld(true);}}
 ik2(n0,n1,n2,t){const a=this.b(n0),b=this.b(n1),e=this.b(n2),A=a.getWorldPosition(v1),B=b.getWorldPosition(v2),C=e.getWorldPosition(v3);const u=v4.copy(A).sub(B),w=v5.copy(C).sub(B),la=u.length(),lb=w.length(),D=clamp(t.distanceTo(A),Math.abs(la-lb)+.02,la+lb-.001),now=Math.acos(clamp(u.dot(w)/(la*lb),-1,1)),want=Math.acos(clamp((la*la+lb*lb-D*D)/(2*la*lb),-1,1));v6.crossVectors(u,w);if(v6.lengthSq()<1e-6)v6.set(Math.cos(this.a.ry),0,-Math.sin(this.a.ry));this.turnW(b,q1.setFromAxisAngle(v6.normalize(),want-now));b.updateMatrixWorld(true);e.getWorldPosition(v3);v3.sub(A).normalize();v4.copy(t).sub(A).normalize();this.turnW(a,q1.setFromUnitVectors(v3,v4));a.updateMatrixWorld(true);}
}
// ---------- ragdoll with muscles: the body falls under its own weight while the muscles still try to hold a pose ----------
const PT=['pelvis','spine_03','Head','upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r'],RAD=[.11,.13,.11,.07,.05,.05,.07,.05,.05,.09,.07,.06,.09,.07,.06];
const ST=[[0,1],[1,2],[1,3],[1,6],[3,6],[0,9],[0,12],[9,12],[3,9],[6,12],[3,12],[6,9],[3,4],[4,5],[6,7],[7,8],[9,10],[10,11],[12,13],[13,14],[2,3],[2,6],[0,3],[0,6],[1,9],[1,12]];
export class Rag{constructor(a,imp,pow=1){const m=a.mo;a.o.updateMatrixWorld(true);this.a=a;this.p=PT.map(n=>m.b(n).getWorldPosition(V()));const s=a.s;this.t=0;this.o=this.p.map((p,i)=>{const k=.52+.48*clamp((p.y/s-.1)/1.3);return p.clone().sub(v1.set(imp.x*k,imp.y*(.4+.6*k),imp.z*k).multiplyScalar(pow/60)).sub(v2.set(m.v.x,0,m.v.z).multiplyScalar(.5/60));});this.L=ST.map(([i,j])=>this.p[i].distanceTo(this.p[j]));this.h=1/60;a.rag=this;this.acc=0;}
 // the clip has just been applied: its joints are where the muscles pull to
 step(dt,str){const a=this.a,m=a.mo,s=a.s;this.t+=dt;a.o.updateMatrixWorld(true);const pel=m.b('pelvis').getWorldPosition(v3).clone(),W=PT.map(n=>m.b(n).getWorldPosition(V()).sub(pel).add(this.p[0]));this.acc=Math.min(this.acc+dt,.066);
  while(this.acc>=1/60){this.acc-=1/60;for(let i=0;i<this.p.length;i++){const p=this.p[i],o=this.o[i];v1.copy(p).sub(o).multiplyScalar(.988);o.copy(p);p.add(v1);p.y-=9.8*1.25/3600;if(str>0&&i)p.lerp(W[i],str*(i<3?.7:1));}
   for(let k=0;k<7;k++){ST.forEach(([i,j],n)=>{const A=this.p[i],B=this.p[j];v1.copy(B).sub(A);const l=v1.length()||1e-4;v1.multiplyScalar((l-this.L[n])/l*.5);A.add(v1);B.sub(v1);});
    // knees bend forward, never back
    for(const[h,kn,f]of[[9,10,11],[12,13,14]]){v1.copy(this.p[f]).sub(this.p[h]);v2.copy(this.p[kn]).sub(this.p[h]);const t=v2.dot(v1)/Math.max(1e-4,v1.lengthSq());v2.addScaledVector(v1,-t);v4.copy(this.p[12]).sub(this.p[9]);v5.copy(this.p[1]).sub(this.p[0]);v6.crossVectors(v5,v4).normalize();const d=v2.dot(v6);if(d<.01)this.p[kn].addScaledVector(v6,Math.min(.03,(.01-d)*.4));}
    // a body falls over, it does not stand on its head: hips stay near the chest, knees and feet near the hips
    {const P=this.p,lim=(i,j,h)=>{const e=P[i].y-P[j].y-h*s;if(e>0){const q=e*.35;P[i].y-=q;P[j].y+=q*.25;this.o[i].y=Math.max(this.o[i].y,P[i].y);}};lim(0,1,.10);lim(10,0,.34);lim(13,0,.34);lim(11,0,.30);lim(14,0,.30);}
    for(let i=0;i<this.p.length;i++){const p=this.p[i],g=G.hill(p.x,p.z)+RAD[i]*s;if(p.y<g){const o=this.o[i];p.y=g;o.x+=(p.x-o.x)*.22;o.z+=(p.z-o.z)*.22;if(o.y<p.y)o.y+=(p.y-o.y)*.6;}}}}
  this.pose();}
 frame(up,rt,q){v4.copy(up).normalize();v5.copy(rt).addScaledVector(v4,-rt.dot(v4)).normalize();v6.crossVectors(v5,v4);m1.makeBasis(v5,v4,v6);return q.setFromRotationMatrix(m1);}
 pose(){const m=this.a.mo,p=this.p,w=n=>m.b(n).getWorldPosition(V()),qa=Q(),qb=Q();const pel=m.b('pelvis');
  const fit=(bone,up,rt,up2,rt2)=>{this.frame(up,rt,qa);this.frame(up2,rt2,qb);m.turnW(m.b(bone),qb.multiply(qa.invert()).clone());m.b(bone).updateMatrixWorld(true);};
  fit('pelvis',w('spine_03').sub(w('pelvis')),w('thigh_l').sub(w('thigh_r')),p[1].clone().sub(p[0]),p[9].clone().sub(p[12]));{const l=pel.parent.worldToLocal(p[0].clone());pel.position.copy(l);pel.updateMatrixWorld(true);}
  fit('spine_02',w('spine_03').sub(w('spine_02')),w('upperarm_l').sub(w('upperarm_r')),p[1].clone().sub(w('spine_02')),p[3].clone().sub(p[6]));
  const aim=(b,c,t)=>{const A=w(b);v1.copy(w(c)).sub(A).normalize();v2.copy(t).sub(A).normalize();m.turnW(m.b(b),Q().setFromUnitVectors(v1,v2));m.b(b).updateMatrixWorld(true);};
  aim('neck_01','Head',p[2]);for(const[s,k]of[['l',3],['r',6]]){aim('upperarm_'+s,'lowerarm_'+s,p[k+1]);aim('lowerarm_'+s,'hand_'+s,p[k+2]);}for(const[s,k]of[['l',9],['r',12]]){aim('thigh_'+s,'calf_'+s,p[k+1]);aim('calf_'+s,'foot_'+s,p[k+2]);}
  for(let i=0;i<m.B.length;i++)m.out[i].copy(m.B[i].quaternion);m.po.copy(pel.position);}
}
