import * as THREE from 'three';
export const uTime={value:0};
// value noise and the crack pattern are looked up, not computed: they used to be most of every frame
const smo=x=>x*x*(3-2*x);
function noiseTex(){const C=64,S=256,r=new Float32Array(C*C).map(()=>Math.random()),d=new Uint16Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=(x+.5)/S*C,v=(y+.5)/S*C,i=u|0,j=v|0,a=smo(u-i),b=smo(v-j),q=(m,n)=>r[(n%C)*C+m%C];d[y*S+x]=THREE.DataUtils.toHalfFloat((q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b);}
 const t=new THREE.DataTexture(d,S,S,THREE.RedFormat,THREE.HalfFloatType);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;}
function crackTex(){const C=4,S=96,p=[];for(let i=0;i<C*C*C*3;i++)p.push(Math.random());const d=new Uint8Array(S*S*S),K=S/C;let o=0;for(let z=0;z<S;z++)for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=(x+.5)/K,v=(y+.5)/K,w=(z+.5)/K,i=u|0,j=v|0,k=w|0;let a=9,b=9;for(let c=-1;c<2;c++)for(let e=-1;e<2;e++)for(let f=-1;f<2;f++){const q=(((k+c+C)%C)*C*C+((j+e+C)%C)*C+(i+f+C)%C)*3,dx=i+f+p[q]-u,dy=j+e+p[q+1]-v,dz=k+c+p[q+2]-w,D=dx*dx+dy*dy+dz*dz;if(D<a){b=a;a=D;}else if(D<b)b=D;}d[o++]=Math.min(255,(Math.sqrt(b)-Math.sqrt(a))*255);}
 const t=new THREE.Data3DTexture(d,S,S,S);t.format=THREE.RedFormat;t.type=THREE.UnsignedByteType;t.unpackAlignment=1;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;}
export const uN={value:noiseTex()},uK3={value:crackTex()};
const NOISE=`
uniform sampler2D uN;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){return texture2D(uN,p/64.).r;}
`;
const CRACK=`uniform highp sampler3D uK3;float crack(vec3 p){return texture(uK3,p/4.).r;}
`;
export {NOISE};
// ---------- character material: one draw call, porcelain + gold cracks ----------
// uv.x: 0 cloth, 0.5 porcelain/lacquer, 1 metal.  uv.y roughness
// surfaces: 8 tiling sheets (height, pattern, pattern) made by tools/detail.py
export const uTex={value:null};
export const uEnv={value:null};
export async function loadSheets(detail,env){const im=u=>new Promise((r,e)=>{const i=new Image();i.onload=()=>r(i);i.onerror=e;i.src=u;});const[a,w]=await Promise.all([im(detail),im(env)]),S=512;
 const arr=a=>{const c=document.createElement('canvas');c.width=S*4;c.height=S*6;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(a,0,0);const o=new Uint8Array(S*S*4*8),W=S*4,px=x.getImageData(0,0,W,S*6).data;
 for(let k=0;k<8;k++){const cx=(k%4)*S,cy=(k>>2)*S;for(let y=0;y<S;y++)for(let i=0;i<S;i++){const q=(k*S*S+(S-1-y)*S+i)*4;for(let h=0;h<3;h++)o[q+h]=px[((cy+y+h*S*2)*W+cx+i)*4];o[q+3]=255;}}
 const t=new THREE.DataArrayTexture(o,S,S,8);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=6;t.needsUpdate=true;return t;};
 uTex.value=arr(a);uEnv.value=arr(w);}
// sample only the sides of the triplanar map that are really seen
const TRI=t=>`vec3 dx=dFdx(p),dy=dFdy(p),r=vec3(0.);w=max(w-.06,0.);w/=w.x+w.y+w.z;if(w.x>0.)r+=textureGrad(${t},vec3(p.zy,l),dx.zy,dy.zy).rgb*w.x;if(w.y>0.)r+=textureGrad(${t},vec3(p.xz,l),dx.xz,dy.xz).rgb*w.y;if(w.z>0.)r+=textureGrad(${t},vec3(p.xy,l),dx.xy,dy.xy).rgb*w.z;return r;`;
export const BUMP=`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1);vec2 dh=vec2(dFdx(gH),dFdy(gH));float cl=.55*max(length(sx),length(sy));dh=clamp(dh,-cl,cl);vec3 gr=sign(de)*(dh.x*r1+dh.y*r2);normal=normalize(max(abs(de),1e-9)*normal-gr);}`;
// world surface with a real relief: layer of the env sheet, metres per tile, relief in metres
export function surf(color,{r=.8,m=0,l=0,s=1,h=.012,flat=0,dark=.55,chip=null,emissive=0,ei=1,side=THREE.FrontSide}={}){const t=new THREE.MeshStandardMaterial({color,roughness:r,metalness:m,emissive,emissiveIntensity:ei,side});
 t.onBeforeCompile=q=>{Object.assign(q.uniforms,{uEnv});q.vertexShader='varying vec3 vO,vON;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vON=normal;');
  q.fragmentShader='varying vec3 vO,vON;uniform highp sampler2DArray uEnv;float gH,gG;\nvec3 tri(vec3 p,vec3 w,float l){'+TRI('uEnv')+'}\n'+q.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 tw=pow(abs(normalize(vON)),vec3(8.));tw/=tw.x+tw.y+tw.z;vec3 P=vO/${s.toFixed(3)};${flat?'P=P.yxz;tw=tw.yxz;':''}
 vec3 e=tri(P,tw,${l}.);gH=e.r*${h.toFixed(4)};gG=e.b;
 diffuseColor.rgb*=mix(${dark.toFixed(2)},1.28,e.g)*mix(.55,1.1,e.r);${chip?`diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${chip})*(.4+.9*e.r),e.b);`:''}`)
  .replace('#include <roughnessmap_fragment>',`float roughnessFactor=clamp(roughness+(.5-e.r)*.28${chip?'+e.b*.3':''},.06,1.);`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+BUMP);};
 t.customProgramCacheKey=()=>['s',l,s,h,flat,dark,chip].join();return t;}
// uv.x holds what the part is made of (0 cloth, .1 patterned cloth, .2 skin, .3 face, .4 hair, .5 porcelain, .6 lacquer, .7 straw, .8 leather, .9 gold, 1 steel); uv.y roughness
export function charMaterial({cracks=0,coat=0,face=0,fs=1,pat=1,c1='#c9231b',c2='#d98a2b',tint='#ffffff',hair='#ffffff'}={}){
  const m=coat?new THREE.MeshPhysicalMaterial({vertexColors:true,side:THREE.DoubleSide,clearcoat:.0}):new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide});
  const u=m.userData.u={uCr:{value:cracks},uHit:{value:0},uRed:{value:0},uDis:{value:0},uPat:{value:1},uBlk:{value:0},uDim:{value:1},uNs:{value:0},uTp:{value:0},uLag:{value:new THREE.Vector3()},uTime,uFlash:{value:new THREE.Color(1,.25,.1)},uGz:{value:new THREE.Vector3(0,0,.50)},uIr:{value:new THREE.Color('#4a2a16')},uFs:{value:fs},uPl:{value:pat},uC1:{value:new THREE.Color(c1)},uC2:{value:new THREE.Color(c2)},uTint:{value:new THREE.Color(tint)},uHair:{value:new THREE.Color(hair)},uQ:{value:new THREE.Vector4(0,0,0,1)}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uN,uK3,uTex});
    s.vertexShader='uniform vec4 uQ;uniform vec3 uLag;varying vec3 vRest,vRN;varying vec2 vMR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position*uQ.w+uQ.xyz;vRN=normal;vMR=uv;').replace('#include <skinning_vertex>',`#include <skinning_vertex>
 {float id=floor(uv.x*10.+.5),w=0.;if(id<1.5){w=(1.-smoothstep(.30,.98,vRest.y))*.9;w+=smoothstep(.24,.36,abs(vRest.x))*(1.-smoothstep(1.24,1.42,vRest.y))*.55;}else if(id==4.)w=(1.-smoothstep(1.25,1.68,vRest.y))*step(vRest.z,.03)*.9+.04;transformed.xz+=uLag.xz*w*.55/uQ.w;transformed.y+=(uLag.y+length(uLag.xz)*.18)*w*.35/uQ.w;}`);
    s.fragmentShader='varying vec3 vRest,vRN;varying vec2 vMR;uniform highp sampler2DArray uTex;uniform float uCr,uHit,uRed,uDis,uTime,uPat,uBlk,uFace,uFs,uPl,uDim,uNs,uTp;uniform vec3 uGz,uIr,uFlash,uC1,uC2,uTint,uHair;float gCr,gGlow,gB,gH,gRo,gId,gSk,gEy=0.;\n'+NOISE+CRACK+`
vec3 tri(vec3 p,vec3 w,float l){${TRI('uTex')}}
`+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
 gId=floor(vMR.x*10.+.5);float por=1.-step(.5,abs(gId-5.));vec3 tw=pow(abs(normalize(vRN)),vec3(gId==1.?14.:6.));tw/=tw.x+tw.y+tw.z;
 float lay=gId==0.?0.:gId==1.?uPl:gId<3.5?3.:gId==4.?2.:gId==5.?4.:gId==7.?6.:5.;float sc=gId==0.?17.:gId==1.?(uPl>6.?5.:3.4/uFs):gId<3.5?16.:gId==4.?5.5:gId==5.?4.6:gId==7.?9.:4.;
 vec3 dt=tri(vRest*sc,tw,lay);gH=dt.r*(gId<1.5?.0006:gId<3.5?.00012:gId==4.?.0006:gId==5.?0.:gId==7.?.0040:.0011);gRo=0.;gSk=0.;
 if(gId<1.5){diffuseColor.rgb*=uTint;if(gId==1.){diffuseColor.rgb=mix(diffuseColor.rgb,uC2*(.3+.7*diffuseColor.r),dt.b*.92);diffuseColor.rgb=mix(diffuseColor.rgb,uC1*(.3+.7*diffuseColor.r),dt.g*.95);}else diffuseColor.rgb*=.92+.14*dt.g;diffuseColor.rgb*=.86+.24*dt.r;}
 else if(gId<3.5){gSk=1.;diffuseColor.rgb*=.95+.10*dt.r;gRo=(dt.g-.5)*.12;
  if(gId==3.&&vMR.y<.1){gSk=0.;gH=0.;vec3 en=normalize(vRN);float e=acos(clamp(dot(en,normalize(vec3(uGz.x,uGz.y,1.))),-1.,1.))/uGz.z;
   float wh=smoothstep(1.08,.98,e),pu=smoothstep(.46,.40,e);vec3 q=en-vec3(uGz.xy,0.);float an=atan(q.y,q.x);vec3 ir=uIr*(.55+.75*smoothstep(1.,.45,e))*(.80+.35*vn(vec2(an*9.,e*2.)));ir*=1.+.9*smoothstep(.2,-.6,q.y/uGz.z)*(1.-e*.4);ir*=smoothstep(1.06,.80,e)*.75+.25;
   vec3 sc=vec3(.82,.78,.75)*(1.-.35*smoothstep(1.1,2.6,e))*mix(vec3(1.),vec3(1.,.80,.76),smoothstep(1.4,2.6,e));diffuseColor.rgb=mix(sc,mix(ir,vec3(.006),pu),wh)*mix(1.,.45,smoothstep(.12,.42,en.y));
   float gl=smoothstep(.115,.085,length(en.xy-uGz.xy-vec2(.13,.17)))+.5*smoothstep(.06,.04,length(en.xy-uGz.xy+vec2(.13,.12)));gEy=gl*.85;}}
 else if(gId==4.){diffuseColor.rgb*=uHair*(.45+1.1*dt.g);gRo=(dt.r-.5)*.25;}
 else if(gId==7.)diffuseColor.rgb*=.55+.75*dt.r;
 else if(gId>5.5){diffuseColor.rgb*=.82+.3*dt.r;gRo=dt.b*.30+dt.g*.12;if(gId==6.)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.7+.02,dt.b*.5);}
 gCr=0.;if(uCr>.001){vec3 q=vRest*7.5+vec3(vn(vRest.xy*22.),vn(vRest.yz*22.),vn(vRest.zx*22.))*.42;
 float ck=crack(q);float area=vn(vRest.xy*3.1+vRest.z*2.7+4.)*.75+.25*vn(vRest.zy*7.);float on=smoothstep(1.02-uCr*1.1,.90-uCr*1.1,area);
 gCr=por*on*(1.-smoothstep(.028+uCr*.05,.05+uCr*.07,ck));gH-=por*on*(1.-smoothstep(.05,.16,ck))*.0022;}
 if(uNs>.5&&gId>9.5)discard;
 if(uDis>0.){float dd=crack(vRest*9.)*.6+vn(vRest.xy*14.+vRest.z*9.)*.7+uTp*(1.80-vRest.y);if(dd<uDis*1.3)discard;gGlow=smoothstep(.16,.0,dd-uDis*1.3)*uDim;}else gGlow=0.;
 float pt=0.;if(por>.5){float wt=smoothstep(.62,.8,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b))/max(max(diffuseColor.r,diffuseColor.b),.001))*step(.12,diffuseColor.b);pt=dt.g*wt*uPat*(1.-step(1.54,vRest.y)*step(vRest.y,1.775)*step(.02,vRest.z));diffuseColor.rgb=mix(diffuseColor.rgb*(.94+.08*dt.r),mix(vec3(.10,.24,.66),vec3(.012,.05,.30),pt),clamp(pt*1.15,0.,.96));gRo=dt.b*.10;}
 float bk=0.;if(uBlk>0.){float bn=vn(vRest.xy*9.+vRest.z*6.);bk=smoothstep(bn-.04,bn+.04,uBlk*1.2-.08);}gB=bk;
 if(bk>0.){float lum=dot(diffuseColor.rgb,vec3(.3,.5,.2));vec3 blk=mix(vec3(.012,.012,.018),vec3(.05,.045,.06),lum);if(por>.5)blk=mix(vec3(.018,.017,.024),vec3(.20,.012,.02),pt*.8);if(gId>8.5)blk=diffuseColor.rgb*vec3(.55,.45,.5);if(diffuseColor.r>.3&&diffuseColor.g<.12)blk=vec3(.30,.01,.02);
 diffuseColor.rgb=mix(diffuseColor.rgb,blk,bk);}
 vec3 cg=mix(vec3(1.,.66,.2),vec3(1.,.08,.03),bk)*mix(.12,1.,uDim);diffuseColor.rgb=mix(diffuseColor.rgb,cg,gCr);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.02,.03)*(.35+diffuseColor.g*1.4),uRed*(1.-gCr)*.85);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 ${BUMP}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(mix(vMR.y+gRo,.25,gCr),.05,1.);')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(step(8.5,gId),1.,gCr);')
    .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>'+(coat?'\nmaterial.clearcoat*=por*(1.-gCr);':''))
    .replace('#include <emissivemap_fragment>',`{vec3 vd=normalize(vViewPosition);float fr=pow(1.-clamp(dot(normal,vd),0.,1.),3.);totalEmissiveRadiance+=diffuseColor.rgb*(por*(1.-gCr)*.10+gSk*(.05+.12*fr)*vec3(1.,.42,.30)+(gId<1.5?fr*.10:0.));totalEmissiveRadiance+=gEy*vec3(.9,.86,.8);}
 totalEmissiveRadiance+=uDim*gCr*mix(vec3(1.,.55,.12)*(.5+uCr*.6),vec3(3.2,.18,.06),gB)+uHit*uFlash+gGlow*vec3(3.,1.6,.4);`);
  };
  m.defines={...m.defines,USE_UV:''};
  if(coat){m.clearcoat=1;m.clearcoatRoughness=.10;}
  return m;}
// ---------- past-life material: pale glazed echo ----------
export function ghostMaterial(){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:true,side:THREE.FrontSide,
  uniforms:{uTime,uN,uK3,uA:{value:1},uCr:{value:0},uRed:{value:0},uGlint:{value:0},uDis:{value:0},uQ:{value:new THREE.Vector4(0,0,0,1)}},
  vertexShader:`#include <common>
#include <skinning_pars_vertex>
attribute vec3 color;uniform vec4 uQ;varying vec3 vN,vV,vR,vC;varying vec2 vMR;
void main(){vC=color;vR=position*uQ.w+uQ.xyz;vMR=uv;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
#include <project_vertex>
vN=normalize(transformedNormal);vV=-mvPosition.xyz;}`,
  fragmentShader:NOISE+CRACK+`uniform float uTime,uA,uCr,uRed,uGlint,uDis;varying vec3 vN,vV,vR,vC;varying vec2 vMR;
void main(){vec3 n=normalize(vN),v=normalize(vV);float f=pow(1.-abs(dot(n,v)),1.6);float L=dot(vC,vec3(.3,.5,.2));
 float ck=1.-smoothstep(.04,.09,crack(vR*7.5));ck*=smoothstep(1.02-uCr*1.1,.9-uCr*1.1,vn(vR.xy*3.1+vR.z*2.7+4.));
 if(uDis>0.&&vn(vR.xy*14.+vR.z*9.)<uDis*1.05)discard;
 vec3 b=mix(vec3(.04,.20,.85),vec3(.45,.80,1.),f)+L*.30;vec3 r=mix(vec3(.38,.0,.03),vec3(1.,.22,.12),f)+L*vec3(.35,.05,.03);
 vec3 c=mix(b,r,uRed)+ck*vec3(1.1,.45,.10)*.75;c+=uGlint*vec3(1.,.5,.3)*step(.95,vMR.x)*1.5;
 float a=mix(.30+.55*f+L*.18,.93,uRed)+ck*.3;gl_FragColor=vec4(c,min(a,1.)*uA);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});return m;}
// ---------- woodblock slash ribbons ----------
const N=72,M=7;
function arcGeo({r0,r1,sweep,lift,twist}){const p=[],uv=[],ix=[];
  for(let i=0;i<=N;i++){const u=i/N,a=(u-.5)*sweep;const w=Math.pow(Math.sin(Math.PI*Math.min(1,.04+u*.96)),.55);
    for(let j=0;j<=M;j++){const v=j/M,mid=(r0+r1)/2+ (r1-r0)*.18*(u-.5),r=mid+(v-.5)*(r1-r0)*(.25+.75*w);
      p.push(Math.sin(a)*r,(u-.5)*lift+Math.sin(v*3.1)*.16+Math.sin(u*7+v*2)*.07+(v-.5)*twist,Math.cos(a)*r);uv.push(u,v);}}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;ix.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g;}
const GEO=[arcGeo({r0:.7,r1:3.0,sweep:4.5,lift:.3,twist:.25}),arcGeo({r0:.8,r1:3.1,sweep:5.9,lift:1.1,twist:-.3}),arcGeo({r0:.7,r1:3.7,sweep:4.2,lift:.2,twist:.2}),arcGeo({r0:1.2,r1:3.7,sweep:4.6,lift:.4,twist:.3})];
const slashFS=NOISE+`uniform float uT,uK,uPale,uTime,uGold,uSeed;varying vec2 vUv;
float fb(vec2 p){return vn(p)*.55+vn(p*2.3+3.1)*.28+vn(p*5.1+7.7)*.17;}
void main(){float u=vUv.x,v=vUv.y;
 float head=smoothstep(-.05,.20,uT)*1.08,age=clamp((head-u),0.,1.);float fade=1.-smoothstep(.22,1.,uT);
 if(u>head)discard;
 vec3 co,hi,md,lo;float w1,brk;
 if(uK<.5){hi=vec3(.85,1.35,1.7);md=vec3(.10,.62,1.25);lo=vec3(.01,.12,.50);}
 else if(uK<1.5){hi=vec3(2.0,.95,.85);md=vec3(1.35,.10,.10);lo=vec3(.42,.0,.05);}
 else if(uK<2.5){hi=vec3(2.6,1.9,.9);md=vec3(1.9,.70,.08);lo=vec3(.65,.10,.0);}
 else if(uK<3.5){hi=vec3(2.0,.55,.40);md=vec3(.95,.03,.03);lo=vec3(.10,.0,.01);}
 else {hi=vec3(1.2,1.3,1.45);md=vec3(.42,.52,.68);lo=vec3(.08,.12,.2);}
 // the cutting edge lives near the tip and thins with age
 float flow=u*7.+uSeed-uT*1.6;
 float warp=(fb(vec2(flow*.9,v*2.4+uSeed))-.5)*.34*(.25+age);
 float V=v+warp;float edge=.88-.05*sin(u*5.+uSeed);
 float d=V-edge;
 float core=exp(-pow(abs(d)*(48.+70.*age),1.15))*(1.-smoothstep(.10,.55,uT))*smoothstep(0.,.10,u);
 float body=smoothstep(-.80,-.02,d)*(1.-smoothstep(.0,.05,d));
 // long filaments drawn out along the swing
 float fil=fb(vec2(flow*1.15,V*17.));float fine=vn(vec2(flow*2.6+uT*3.,V*52.));
 float strand=smoothstep(.46,.80,fil+.28*fine-.05);
 float wet=smoothstep(.30,.75,fb(vec2(flow*2.1,V*6.-uT*2.)));
 // it tears apart as it dies, from tail and from the inside
 float tear=fb(vec2(flow*2.2+uT*1.7,V*7.+uSeed));brk=smoothstep(-.18,.16,tear-(uT*1.05+age*.35-.18+(1.-v)*.22));
 float a=body*(.18+.62*strand+.30*wet)*brk*smoothstep(0.,.14,u);
 vec3 c=mix(lo,md,clamp(strand*.9+body*body*.55,0.,1.));c=mix(c,hi,clamp(strand*strand*body*1.1-.15,0.,1.));
 if(uK<.5){float foam=smoothstep(.66,.80,fb(vec2(flow*4.,V*13.)+uT))*smoothstep(-.42,-.05,d);c=mix(c,vec3(1.25,1.45,1.55),foam);a=max(a,foam*brk*.9);}
 if(uK>1.5&&uK<2.5){float drops=smoothstep(.74,.80,vn(vec2(flow*8.,V*24.)));c+=drops*vec3(2.4,1.2,.3);a=max(a,drops*body*brk);float hot=smoothstep(.4,.9,wet);c*=.75+hot*.7;}
 if(uK>.5&&uK<1.5){float em=smoothstep(.80,.86,vn(vec2(flow*9.,V*21.)+uT*3.));c+=em*vec3(2.2,.5,.2);}
 c=mix(c,vec3(1.,.74,.26)*1.6,uGold*.55*step(uK,1.5)*strand);
 a=clamp(a,0.,1.)*fade;core*=fade;
 vec3 pre=c*a+core*hi*2.1;float al=a*.72+core;
 pre=mix(pre,pre*.42+vec3(.05,.10,.16)*a,uPale);al*=mix(1.,.45,uPale);
 gl_FragColor=vec4(pre,clamp(al,0.,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export class Slashes{constructor(scene){this.scene=scene;this.live=[];this.pool=[];}
  spawn(k,{x,z,ry,y=1.15,scale=1,pale=0,gold=0,tilt=0,yaw=0,mirror=1,dur=.55,top=false}){let m=this.pool.find(o=>!o.visible);
    if(!m){m=new THREE.Mesh(GEO[0],new THREE.ShaderMaterial({uniforms:{uT:{value:0},uK:{value:0},uPale:{value:0},uGold:{value:0},uSeed:{value:0},uTime,uN},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:slashFS,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation,side:THREE.DoubleSide,depthWrite:false}));m.renderOrder=5;m.frustumCulled=false;m.rotation.order='YXZ';this.pool.push(m);this.scene.add(m);}
    m.visible=true;m.geometry=GEO[k];const U=m.material.uniforms;U.uK.value=k;U.uPale.value=pale;U.uGold.value=gold;U.uSeed.value=Math.random()*9;U.uT.value=0;m.material.depthTest=!top;m.renderOrder=top?6:5;m.userData={t:0,dur};
    m.position.set(x,y,z);m.rotation.set(0,ry+yaw,tilt,'YXZ');m.scale.set(scale*mirror,scale,scale);if(k===2){m.rotation.set(0,ry,Math.PI/2+tilt,'YXZ');}
    this.live.push(m);return m;}
  update(dt){this.live=this.live.filter(m=>{m.userData.t+=dt;const q=m.userData.t/m.userData.dur;m.material.uniforms.uT.value=q;m.scale.multiplyScalar(1+dt*.35);if(q>=1){m.visible=false;return false}return true;});}
  clear(){this.live.forEach(m=>m.visible=false);this.live=[];}}
// ---------- shards / droplets / petals: one instanced pool ----------
export class Bits{constructor(scene,n=900){const g=new THREE.TetrahedronGeometry(.09,0);g.scale(1,.35,1.4);this.n=n;this.m=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({roughness:.25,metalness:.1,emissive:0xffffff,emissiveIntensity:0}),n);this.m.frustumCulled=false;this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.p=[];for(let i=0;i<n;i++){this.p.push({l:0});this.m.setColorAt(i,new THREE.Color(1,1,1));}this.i=0;this.o=new THREE.Object3D();this.o.scale.setScalar(0);this.o.updateMatrix();for(let i=0;i<n;i++)this.m.setMatrixAt(i,this.o.matrix);scene.add(this.m);}
  emit(n,pos,{col=[0xffffff],sp=5,up=3,size=1,life=.9,g=12,dir=null,home=null,spread=.3}){for(let k=0;k<n;k++){const i=this.i=(this.i+1)%this.n,p=this.p[i];const a=Math.random()*6.283,e=Math.random();p.x=pos.x+(Math.random()-.5)*spread;p.y=pos.y+(Math.random()-.5)*spread*3;p.z=pos.z+(Math.random()-.5)*spread;const s=sp*(.3+e);p.vx=Math.cos(a)*s+(dir?dir.x*sp:0);p.vz=Math.sin(a)*s+(dir?dir.z*sp:0);p.vy=up*(.2+Math.random());p.l=p.L=life*(.6+Math.random()*.7);p.s=size*(.4+Math.random());p.r=Math.random()*9;p.g=g;p.home=home;this.m.setColorAt(i,new THREE.Color(col[Math.random()*col.length|0]));}this.m.instanceColor.needsUpdate=true;}
  recall(home){for(const p of this.p)if(p.l>0){p.home=home;p.l=p.L=.95;p.vx*=-.2;p.vz*=-.2;p.vy=1;}}
  update(dt){const o=this.o;for(let i=0;i<this.n;i++){const p=this.p[i];if(p.l<=0)continue;p.l-=dt;if(p.home){const h=p.home(),k=1-Math.max(0,p.l/p.L);p.vx+=((h.x-p.x)*30*k-p.vx*4)*dt;p.vy+=((h.y-p.y)*30*k-p.vy*4)*dt;p.vz+=((h.z-p.z)*30*k-p.vz*4)*dt;}else p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.04&&!p.home){p.y=.04;p.vy*=-.35;p.vx*=.6;p.vz*=.6;}o.position.set(p.x,p.y,p.z);p.r+=dt*7;o.rotation.set(p.r,p.r*.7,p.r*1.3);o.scale.setScalar(p.l<=0?0:p.s*Math.min(1,p.l*4));o.updateMatrix();this.m.setMatrixAt(i,o.matrix);}this.m.instanceMatrix.needsUpdate=true;}}
// ---------- ground telegraph ----------
export class Tele{constructor(scene){this.m=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uP:{value:0},uHalf:{value:1},uIn:{value:0},uW:{value:0},uR:{value:1},uF:{value:0},uC:{value:new THREE.Color(1,.12,.05)}},vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float uP,uHalf,uW,uR,uF;uniform vec3 uC;void main(){float r=length(p);float a=abs(atan(p.x,p.y));float e;if(uW>0.){e=min((uW-abs(p.x)*uR)/uR,min(1.-p.y,p.y));}else e=min(1.-r,(uHalf-a)*r);if(e<0.)discard;float l=uW>0.?p.y:r;float f=step(l,uP);float ed=1.-smoothstep(.0,.02,e);float al=.16+.34*f+ed*.7;al+=(1.-smoothstep(0.,.03,abs(l-uP)))*.5;vec3 c=mix(uC,vec3(1.,.95,.8),uF);gl_FragColor=vec4(c,min(al,.9)*smoothstep(0.,.15,uP+.05)+uF*.4);
  #include <colorspace_fragment>
}`}));this.m.renderOrder=2;this.m.position.y=.05;this.m.visible=false;scene.add(this.m);}
  show(x,z,ry,a,p){const U=this.m.material.uniforms;this.m.visible=true;this.m.position.x=x;this.m.position.z=z;this.m.rotation.y=ry;this.m.scale.setScalar(a.r);U.uR.value=a.r;U.uP.value=p;U.uHalf.value=a.half||3.2;U.uW.value=a.w||0;U.uF.value=p>=1?1:0;}
  hide(){this.m.visible=false;}}

// ---------- contact flashes ----------
export class Impacts{constructor(scene){this.l=[];const g=new THREE.PlaneGeometry(1,1);for(let i=0;i<16;i++){const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uC:{value:new THREE.Color()}},vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 p;uniform float uT;uniform vec3 uC;void main(){float r=length(p);float f=pow(1.-uT,2.2);float s=exp(-abs(p.y)*(70.+uT*160.))*exp(-abs(p.x)*2.6);float s2=exp(-abs(p.x+p.y*.35)*95.)*exp(-abs(p.y)*5.);float g=exp(-r*r*34.);float ring=exp(-pow((r-uT*.85)*26.,2.))*.35;vec3 c=(vec3(1.6)*(g*1.6+s*1.3+s2*.7)+uC*(exp(-r*r*7.)*.8+s*1.5+ring*1.6))*f;gl_FragColor=vec4(c*(1.-smoothstep(.7,1.,r)),1.);}`}));m.visible=false;m.renderOrder=8;scene.add(m);this.l.push(m);}this.i=0;}
 hit(x,y,z,size,col){const m=this.l[this.i=(this.i+1)%16];m.visible=true;m.position.set(x,y,z);m.scale.setScalar(size*1.5);m.userData.t=0;m.userData.r=(Math.random()-.5)*1.4;m.material.uniforms.uC.value.set(col);}
 update(dt,cam){for(const m of this.l){if(!m.visible)continue;m.userData.t+=dt/.30;m.material.uniforms.uT.value=Math.min(1,m.userData.t);m.quaternion.copy(cam.quaternion);m.rotateZ(m.userData.r);if(m.userData.t>=1)m.visible=false;}}}
// ---------- hot sparks, spray and embers: streaks stretched along their speed ----------
export class Sparks{constructor(scene,n){const g=new THREE.BoxGeometry(.018,.018,1);this.n=n;this.m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),n);this.m.frustumCulled=false;this.p=[];const c=new THREE.Color(0,0,0);this.o=new THREE.Object3D();this.o.scale.setScalar(0);this.o.updateMatrix();for(let i=0;i<n;i++){this.p.push({l:0});this.m.setColorAt(i,c);this.m.setMatrixAt(i,this.o.matrix);}this.i=0;this.v=new THREE.Vector3();scene.add(this.m);}
 emit(n,x,y,z,o){for(let k=0;k<n;k++){const i=this.i=(this.i+1)%this.n,p=this.p[i],a=Math.random()*6.283,e=Math.pow(Math.random(),.6),sp=(o.sp||8)*(.25+e);const s=o.spread||.15;p.x=x+(Math.random()-.5)*s;p.y=y+(Math.random()-.5)*s;p.z=z+(Math.random()-.5)*s;p.vx=Math.cos(a)*sp*(o.fan??1)+(o.dx||0)*sp;p.vz=Math.sin(a)*sp*(o.fan??1)+(o.dz||0)*sp;p.vy=(Math.random()-.25)*sp*(o.up??1);p.l=p.L=(o.life||.45)*(.5+Math.random());p.g=o.g??14;p.w=(o.w||1)*(.6+Math.random()*.8);p.c=o.col[Math.random()*o.col.length|0];p.drag=o.drag??2.5;}}
 update(dt){const o=this.o,c=new THREE.Color();for(let i=0;i<this.n;i++){const p=this.p[i];if(p.l<=0)continue;p.l-=dt;const d=Math.exp(-p.drag*dt);p.vx*=d;p.vz*=d;p.vy=p.vy*d-p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.03&&p.g>0){p.y=.03;p.vy*=-.4;}const sp=Math.hypot(p.vx,p.vy,p.vz);o.position.set(p.x,p.y,p.z);this.v.set(p.x+p.vx,p.y+p.vy,p.z+p.vz);o.lookAt(this.v);const q=Math.max(0,p.l/p.L);o.scale.set(p.w,p.w,p.l<=0?0:Math.max(.03,sp*.045));if(p.l<=0)o.scale.setScalar(0);o.updateMatrix();this.m.setMatrixAt(i,o.matrix);c.setRGB(p.c[0]*q,p.c[1]*q,p.c[2]*q);this.m.setColorAt(i,c);}this.m.instanceMatrix.needsUpdate=true;this.m.instanceColor.needsUpdate=true;}}
// ---------- the red thread: who is about to reach her ----------
export class Threads{constructor(scene,n){this.l=[];for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,0,.5),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uP:{value:0},uTime},vertexShader:'varying vec2 p;void main(){p=vec2(position.x*2.,position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 p;uniform float uP,uTime;void main(){float w=exp(-abs(p.x)*9.);float f=step(p.y,uP);float pu=.6+.4*sin(p.y*22.-uTime*14.);float a=w*(.12+f*(.5+.5*pu)*(.5+uP))*smoothstep(0.,.08,p.y);gl_FragColor=vec4(vec3(1.4,.10,.05)*a,1.);}'}));m.visible=false;m.renderOrder=3;scene.add(m);this.l.push(m);}}
 set(i,a,b,p){const m=this.l[i];if(p===null){m.visible=false;return;}m.visible=true;const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);m.position.set(a.x,.07,a.z);m.rotation.y=Math.atan2(dx,dz);m.scale.set(.55,1,l);m.material.uniforms.uP.value=p;}}

// red lily petals: small curled leaves that tumble and drift
export function petalGeo(l=.075,w=.034){const P=[],I=[],n=6;for(let i=0;i<=n;i++){const t=i/n,ww=w*Math.sin(Math.PI*Math.min(1,.10+t*.90))*(1-.25*t),z=(t-.5)*l,y=.35*l*(t-.5)*(t-.5)*2;P.push(-ww,y+ww*.5,z,0,y,z,ww,y+ww*.5,z);if(i<n){const a=i*3;I.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g;}
export class Petals{constructor(scene,n){this.n=n;this.m=new THREE.InstancedMesh(petalGeo(),new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.6,side:THREE.DoubleSide,emissive:'#5a0408',emissiveIntensity:.8}),n);this.m.frustumCulled=false;this.o=new THREE.Object3D();this.p=Array.from({length:n},()=>({l:0}));this.o.scale.setScalar(0);this.o.updateMatrix();const c=new THREE.Color();for(let i=0;i<n;i++){this.m.setMatrixAt(i,this.o.matrix);this.m.setColorAt(i,c.set(['#c4101a','#e02a22','#8e0a14','#d8453a'][i%4]));}this.i=0;scene.add(this.m);}
 emit(n,x,y,z,{sp=1,up=1,g=1.4,life=4,dx=0,dz=0,spread=.15}={}){for(let k=0;k<n;k++){const a=Math.random()*6.283,s=sp*(.3+Math.random()*.7);this.p[this.i=(this.i+1)%this.n]={x:x+(Math.random()-.5)*spread,y:y+(Math.random()-.5)*spread,z:z+(Math.random()-.5)*spread,vx:Math.cos(a)*s+dx,vy:up*Math.random()*sp*.8,vz:Math.sin(a)*s+dz,g,l:life*(.7+Math.random()*.5),r:Math.random()*6,q:Math.random()*6,w:2+Math.random()*4,s:.7+Math.random()*.7,f:0};}}
 up(dt){let any=0;for(let i=0;i<this.n;i++){const p=this.p[i];if(p.l<=0&&!p.v)continue;any=1;p.l-=dt;p.v=p.l>0;const dr=Math.exp(-dt*2.2);if(!p.f){p.vx=p.vx*dr+Math.sin(p.r+p.l*2.3)*dt*1.2+.25*dt;p.vz*=dr;p.vy=p.vy*dr-p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.r+=p.w*dt;p.q+=p.w*.6*dt;if(p.y<.02){p.y=.02;p.f=1;p.l=Math.max(p.l,6);p.r=0;}}this.o.position.set(p.x,p.y,p.z);this.o.rotation.set(p.f?0:p.r,p.q,p.f?0:p.r*.6);this.o.scale.setScalar(p.v?p.s*Math.min(1,p.l*1.5):0);this.o.updateMatrix();this.m.setMatrixAt(i,this.o.matrix);}if(any)this.m.instanceMatrix.needsUpdate=true;}}
