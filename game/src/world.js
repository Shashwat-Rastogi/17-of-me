import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {uTime,uN,uEnv,NOISE,BUMP,surf} from './fx.js';
// air: haze that thickens near the ground, and glows toward the light
THREE.ShaderChunk.fog_pars_vertex=`#ifdef USE_FOG
varying float vFogDepth;varying vec3 vFogW;
#endif`;
THREE.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\nvarying vec3 vFogW;\n'+THREE.ShaderChunk.fog_pars_fragment.replace('#ifdef USE_FOG','');
THREE.ShaderChunk.fog_vertex=`#ifdef USE_FOG
vFogDepth=-mvPosition.z;vFogW=transpose(mat3(viewMatrix))*mvPosition.xyz;
#endif`;
THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
{float fd=length(vFogW);vec3 fv=vFogW/max(fd,.001);float ff=1.-exp(-fogDensity*fogDensity*fd*fd);
float wy=cameraPosition.y+vFogW.y;float low=exp(-max(wy,0.)*.62)*(1.-exp(-max(fd-5.,0.)*.030))*.62;ff=clamp(ff+low*(1.-ff),0.,1.);
float sg=pow(max(dot(fv,normalize(vec3(0.,.27,-1.))),0.),5.);vec3 fc=fogColor*(1.+sg*vec3(3.4,1.5,1.2)+.35*exp(-max(wy,0.)*.5));gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,ff);}
#endif`;
export const R=18; // arena radius
const wind=`
uniform float uTime;uniform vec3 uP[3];
vec3 sway(vec3 wp,float h){float g=sin(wp.x*.35+uTime*1.7+sin(wp.z*.22+uTime*.6)*1.6)*.5+.5;float f=sin(uTime*5.+wp.x*2.3+wp.z*1.7)*.12;vec3 o=vec3((.06+g*.20+f*.7)*h*h,-g*.10*h*h,(.05+g*.16)*h*h);for(int i=0;i<3;i++){vec2 d=wp.xz-uP[i].xz;float l=length(d);o.xz+=d/max(l,.01)*smoothstep(1.3,.2,l)*.6*h;}return o;}`;
export const uP={value:[new THREE.Vector3(99,0,99),new THREE.Vector3(99,0,99),new THREE.Vector3(99,0,99)]};
function windMat(m,grad){m.onBeforeCompile=s=>{s.uniforms.uTime=uTime;s.uniforms.uP=uP;s.vertexShader=wind+'\n'+s.vertexShader.replace('#include <project_vertex>',`vec4 wpp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wpp=instanceMatrix*wpp;
#endif
wpp.xyz+=sway(wpp.xyz,max(position.y,0.));vec4 mvPosition=viewMatrix*wpp;gl_Position=projectionMatrix*mvPosition;`);
 s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.65));');};return m;}
function lilyGeo(lod){const P=[],C=[],I=[];const tri=(a,b,c,ca,cb,cc)=>{const i=P.length/3;P.push(...a,...b,...c);C.push(...ca,...cb,...cc);I.push(i,i+1,i+2)};
 const g1=[.05,.12,.04],g2=[.16,.30,.08],r0=[.42,.0,.015],r1=[.95,.03,.03],r2=[1.,.16,.10];
 for(const a of lod?[0]:[0,2]){const c=Math.cos(a)*.013,s=Math.sin(a)*.013;tri([-c,0,-s],[c,0,s],[0,.80,0],g1,g1,g2);}
 const np=lod?6:9,sg=lod?2:4;for(let k=0;k<np;k++){const a=k/np*6.283+.3,ca=Math.cos(a),sa=Math.sin(a);let pr=null;
  for(let j=0;j<=sg;j++){const t=j/sg,q=t*3.5,r=.02+.17*Math.sin(Math.min(q,2.2)*.75)+(q>2.2?-(q-2.2)*.02:0),y=.79+.12*Math.sin(q*.95)+.03*t,w=.030*Math.sin(Math.PI*(.12+t*.86));
   const L=[ca*r-sa*w,y,sa*r+ca*w],Rr=[ca*r+sa*w,y,sa*r-ca*w],col=t<.3?r0:t<.8?r1:r2;if(pr){tri(pr.L,pr.R,L,pr.c,pr.c,col);tri(pr.R,Rr,L,pr.c,col,col);}pr={L,R:Rr,c:col};}
  if(!lod){const e=a+.35,x=Math.cos(e),z=Math.sin(e);tri([0,.80,0],[x*.17-.004,.93,z*.17],[x*.17+.004,.935,z*.17],r1,r2,r2);tri([x*.17,.93,z*.17],[x*.27-.003,1.06,z*.27],[x*.27+.006,1.07,z*.27],r2,r2,[1,.75,.3]);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g;}
function grassGeo(){const P=[],C=[],I=[];for(let b=0;b<5;b++){const a=b*2.4,x=Math.cos(b*1.9)*.10,z=Math.sin(b*2.7)*.10,h=.32+.16*((b*37)%5)/5,c=Math.cos(a)*.018,s=Math.sin(a)*.018,lx=Math.cos(a+1.5)*.12,lz=Math.sin(a+1.5)*.12;const i=P.length/3;P.push(x-c,0,z-s,x+c,0,z+s,x+lx*.4-c*.7,h*.6,z+lz*.4-s*.7,x+lx*.4+c*.7,h*.6,z+lz*.4+s*.7,x+lx,h,z+lz);C.push(.07,.12,.05,.07,.12,.05,.20,.30,.09,.20,.30,.09,.52,.58,.24);I.push(i,i+1,i+2,i+1,i+3,i+2,i+2,i+3,i+4);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g;}
export const hill=(x,z)=>{const r=Math.hypot(x,z);const k=Math.max(0,r-R-1);return -k*k*.012+Math.sin(x*.21)*Math.cos(z*.17)*Math.min(1,k*.12)*.7;};
const vn2=(x,y)=>.5+.25*Math.sin(x*3.1+1.7*Math.sin(y*2.3))+.25*Math.sin(y*2.7+1.3*Math.sin(x*1.9+1));
// drifting smoke and ground mist: soft sheets that fade out near the lens and near the ground
function buildAir(scene,low){const N=low?6:28,g=new THREE.PlaneGeometry(1,1),I=new THREE.InstancedBufferGeometry();I.index=g.index;I.setAttribute('position',g.attributes.position);I.setAttribute('uv',g.attributes.uv);const A=new Float32Array(N*4),Bt=new Float32Array(N*4);
 for(let i=0;i<N;i++){const mist=i<N*.6;A.set([(Math.random()-.5)*52,mist?.45+Math.random()*.7:1.8+Math.random()*3.4,(Math.random()-.5)*52,Math.random()*50],i*4);Bt.set([mist?9+Math.random()*7:6+Math.random()*5,mist?1.7+Math.random()*1.3:3.4+Math.random()*2.6,mist?.55:.30,.25+Math.random()*.4],i*4);}
 I.setAttribute('a',new THREE.InstancedBufferAttribute(A,4));I.setAttribute('b',new THREE.InstancedBufferAttribute(Bt,4));I.instanceCount=N;
 const u={uTime,uN,uC:{value:new THREE.Color('#7a3a44')},uG:{value:new THREE.Color('#ff8a5a')},uO:{value:1},uL:{value:new THREE.Vector3(0,1,0)},uLi:{value:0}};
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:`attribute vec4 a,b;uniform float uTime;varying vec2 p;varying vec4 q;varying vec3 W;void main(){vec3 c=a.xyz;c.x=mod(c.x+uTime*b.w-cameraPosition.x+26.,52.)-26.+cameraPosition.x;c.z=mod(c.z+uTime*b.w*.35-cameraPosition.z+26.,52.)-26.+cameraPosition.z;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));c+=r*position.x*b.x+vec3(0.,1.,0.)*position.y*b.y;W=c;p=uv;float d=distance(c,cameraPosition);vec2 e=vec2(26.)-abs(a.xz*0.+vec2(mod(a.x+uTime*b.w-cameraPosition.x+26.,52.)-26.,mod(a.z+uTime*b.w*.35-cameraPosition.z+26.,52.)-26.));q=vec4(a.w,b.z*smoothstep(1.6,7.,d)*smoothstep(0.,6.,min(e.x,e.y)),b.x/b.y,b.w);gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);}`,
  fragmentShader:NOISE+`uniform float uTime,uO,uLi;uniform vec3 uC,uG,uL;varying vec2 p;varying vec4 q;varying vec3 W;void main(){vec2 s=p*vec2(q.z,1.)*2.2+q.x;float t=uTime*.10;float n=vn(s+vec2(-t,t*.3))*.55+vn(s*2.1+vec2(-t*1.7,t*.6))*.3+vn(s*4.6-t)*.15;vec2 e=p*(1.-p)*4.;float f=smoothstep(0.,.75,e.x)*smoothstep(0.,.6,e.y)*smoothstep(.02,.45,W.y+.10);float al=smoothstep(.34,.80,n)*f*q.y*uO;vec3 v=normalize(W-cameraPosition);float sg=pow(max(dot(v,normalize(vec3(0.,.27,-1.))),0.),4.);float l=uLi*exp(-dot(W-uL,W-uL)*.10);vec3 c=uC*(.55+.6*n)+uG*(sg*.50+l*.55);gl_FragColor=vec4(c,al*(.62+.4*sg));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});const M=new THREE.Mesh(I,m);M.frustumCulled=false;M.renderOrder=4;scene.add(M);return{M,u,N,I,update(){}};}
export function buildWorld(scene,low){const gold={value:0},wet={value:1};
 const fog=new THREE.Color('#1c0b16');scene.fog=new THREE.FogExp2(fog,.014);
 const sunDir=new THREE.Vector3(.0,.27,-1).normalize();
 const sky=new THREE.Mesh(new THREE.SphereGeometry(400,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uTime,uN,uDark:{value:0},uDay:{value:0},sd:{value:sunDir}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',
  fragmentShader:NOISE+`varying vec3 d;uniform float uTime,uDark,uDay;uniform vec3 sd;float fbm(vec2 p){return vn(p)*.5+vn(p*2.1)*.28+vn(p*4.3)*.14+vn(p*9.)*.08;}
void main(){vec3 n=normalize(d);float h=max(n.y,0.);float s=dot(n,sd);
 vec3 c=mix(vec3(.20,.020,.028),vec3(.055,.012,.035),smoothstep(0.,.16,h));c=mix(c,vec3(.010,.010,.028),smoothstep(.10,.55,h));
 float ang=acos(clamp(s,-1.,1.));float rr=ang/.165;vec2 mp=vec2(n.x-sd.x,n.y-sd.y);float th=atan(mp.y,mp.x);
 vec2 cp=n.xz/(h+.14)*1.0+uTime*.012;float f=fbm(cp*vec2(.8,2.1));float cl=smoothstep(.42,.80,f);c+=vec3(.34,.030,.026)*cl*smoothstep(.02,.14,h)*(.25+1.6*exp(-rr*.55));
 float st=step(.9978,h21(floor(vec2(atan(n.z,n.x)*160.,n.y*170.))));c+=st*smoothstep(.2,.5,h)*(1.-cl)*vec3(.55,.45,.6)*(.4+.6*sin(uTime*2.+n.x*90.));
 float ray=vn(vec2(th*5.+uTime*.05,1.))*.6+vn(vec2(th*17.-uTime*.08,4.))*.4;
 float cor=exp(-max(rr-1.,0.)*(4.6-2.6*ray))*step(1.,rr);c+=mix(vec3(1.5,.13,.07),vec3(2.3,.85,.45),exp(-max(rr-1.,0.)*16.))*cor*(.55+.6*ray);
 c+=vec3(.55,.035,.03)*exp(-rr*1.0)*.55;
 float dk=smoothstep(1.005,.985,rr);c=mix(c,vec3(.010,.003,.008)+vec3(.06,.006,.008)*vn(mp*38.),dk);
 vec2 az=normalize(n.xz+1e-5);for(int i=0;i<4;i++){float f=float(i);float m=.105-.022*f+.05*(vn(az*(3.+f*1.7)+f*7.)-.35)+.016*vn(az*(13.+5.*f)+f+3.);c=mix(c,mix(vec3(.13,.018,.030),vec3(.012,.008,.018),f/3.),smoothstep(m+.0022,m,n.y)*(.86+.04*f));c=mix(c,vec3(.24,.030,.032),smoothstep(m-.01,m-.12,n.y)*.38);}
 c=mix(c,mix(vec3(1.,.62,.42),vec3(.36,.52,.78),smoothstep(0.,.4,h)),-min(uDark,0.)*.8);c*=1.+max(uDark,0.)*.9;
 if(uDay>.001){vec3 e=mix(vec3(1.25,.56,.20),vec3(.86,.36,.30),smoothstep(0.,.20,h));e=mix(e,vec3(.20,.22,.44),smoothstep(.14,.75,h));e=mix(e,vec3(1.3,.62,.34),cl*.55*smoothstep(.0,.2,h));e+=vec3(1.4,.65,.2)*exp(-rr*.7)*.75;e=mix(e,vec3(3.2,2.3,1.25),smoothstep(.62,.56,rr));for(int i=0;i<4;i++){float f=float(i);float m=.105-.022*f+.05*(vn(az*(3.+f*1.7)+f*7.)-.35)+.016*vn(az*(13.+5.*f)+f+3.);e=mix(e,mix(vec3(.80,.36,.24),vec3(.22,.12,.17),f/3.),smoothstep(m+.0022,m,n.y)*.92);}c=mix(c,e,uDay);}
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`}));sky.renderOrder=20;sky.frustumCulled=false;scene.add(sky);
 const sun=new THREE.DirectionalLight('#ff5a40',2.3);sun.position.copy(sunDir).add(new THREE.Vector3(-.25,.22,0)).normalize().multiplyScalar(40);sun.castShadow=true;sun.shadow.mapSize.set(low?1024:2048,low?1024:2048);const sc=sun.shadow.camera;sc.left=-13;sc.right=13;sc.top=15;sc.bottom=-15;sc.near=5;sc.far=90;sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;scene.add(sun);scene.add(sun.target);const sdir=sun.position.clone();
 const hemi=new THREE.HemisphereLight('#5a62a8','#4a1518',.62);scene.add(hemi);const rim=new THREE.DirectionalLight('#9fb2ea',1.0);rim.position.set(6,8,14);scene.add(rim);
 // ground
 const gg=new THREE.CircleGeometry(110,96,0,6.2832).rotateX(-Math.PI/2);const g2=new THREE.PlaneGeometry(220,220,110,110).rotateX(-Math.PI/2);{const p=g2.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,hill(p.getX(i),p.getZ(i)));g2.computeVertexNormals();}gg.dispose();
 const gm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95});gm.onBeforeCompile=s=>{Object.assign(s.uniforms,{uG:gold,uN,uEnv,uWet:wet});s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');s.fragmentShader='varying vec3 vW;uniform highp sampler2DArray uEnv;uniform float uG,uWet;float gG,gH,gRo;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`float r=length(vW.xz);vec2 w=vW.xz;float n=vn(w*.7)*.5+vn(w*2.3)*.3+vn(w*9.)*.2;float big=vn(w*.16+3.);
 vec3 s1=texture(uEnv,vec3(w/4.1,1.)).rgb,s0=texture(uEnv,vec3(w/1.35,0.)).rgb,s2=texture(uEnv,vec3(w/1.9+.3,2.)).rgb;
 float e=smoothstep(${(R-3.6).toFixed(1)},${(R-.4).toFixed(1)},r+n*3.4-1.7);
 vec3 slab=mix(vec3(.105,.115,.135),vec3(.34,.335,.33),s1.g*.62+big*.30)*(.62+.62*s0.g);slab=mix(slab,vec3(.42,.42,.37),s0.b*.30);slab*=mix(.30,1.,smoothstep(.05,.62,s1.r));
 vec3 soil=mix(vec3(.050,.040,.032),vec3(.13,.105,.075),s2.g)*(.6+.7*s2.r);soil=mix(soil,vec3(.24,.23,.22),s2.b*.6);vec3 moss=mix(vec3(.030,.052,.018),vec3(.13,.17,.055),s2.g*.6+n*.4)*(.65+.6*s2.r);
 float mo=smoothstep(.50,.68,vn(w*.55+9.)*.75+s0.b*.18+(1.-s1.r)*.16);vec3 joint=mix(soil*.8,moss,smoothstep(.3,.6,n));
 float jm=s1.b;vec3 c=mix(slab,joint,jm);c=mix(c,moss,mo*.72*(1.-jm*.4));vec3 out_=mix(soil,moss,smoothstep(.35,.65,vn(w*.9+2.)));c=mix(c,out_,e);
 c=mix(c,vec3(.20,.018,.022)*(.5+n),smoothstep(${(R+4).toFixed(1)},${(R+26).toFixed(1)},r)*.85);
 gH=mix(s1.r*.050+s0.r*.012,s2.r*.045,max(e,jm*.5))+mo*.010*s2.r*(1.-e);
 gG=smoothstep(.55,.95,jm)*(1.-e)*smoothstep(uG*1.35-.05,uG*1.35-.35,r/${R.toFixed(1)}*.9+vn(w*.8)*.35)*step(.001,uG);
 float pu=smoothstep(.56,.66,vn(w*.31+17.)*.72+(1.-s1.r)*.20+.06*n)*(1.-e*.7)*uWet;c*=mix(1.,.42,pu);gH*=(1.-.94*pu)*exp(-length(vViewPosition)*.045);gRo=mix(.86-.18*s0.r-.10*uWet,.13,pu);c=mix(c,vec3(1.,.62,.16),gG);gRo=mix(gRo,.3,gG);
 float pt=step(.86,vn(w*13.))*step(.55,vn(w*1.3+4.));c=mix(c,vec3(.50,.02,.028)*(.7+.6*vn(w*31.)),pt*.9*(1.-gG));gRo=mix(gRo,.8,pt);diffuseColor.rgb=c;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=gRo;').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+BUMP).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gG*vec3(1.,.5,.1)*.55;').replace('#include <opaque_fragment>','outgoingLight=min(outgoingLight,vec3(1.6));\n#include <opaque_fragment>');};
 const ground=new THREE.Mesh(g2,gm);ground.receiveShadow=true;scene.add(ground);
 // lilies + grass
 const o=new THREE.Object3D();const beds=[];const inst=(geo,far,mat,n,f)=>{const SL=18,B=Array.from({length:SL},()=>[]);let c=0;for(let i=0;i<n*4&&c<n;i++){const q=f(i);if(!q)continue;c++;o.position.set(q[0],hill(q[0],q[1])-.03,q[1]);o.rotation.set((Math.random()-.5)*.25,Math.random()*6.28,(Math.random()-.5)*.25);o.scale.setScalar(q[2]);o.updateMatrix();const k=Math.min(SL-1,Math.floor((Math.atan2(q[0],q[1])/6.2832+.5)*SL));B[k].push(o.matrix.clone());}
  for(const l of B){if(!l.length)continue;const m=new THREE.InstancedMesh(geo,mat,l.length),c=new THREE.Vector3(),p=new THREE.Vector3();l.forEach((x,i)=>{m.setMatrixAt(i,x);c.add(p.setFromMatrixPosition(x));});c.divideScalar(l.length);let r=0;l.forEach(x=>r=Math.max(r,p.setFromMatrixPosition(x).distanceTo(c)));m.boundingSphere=new THREE.Sphere(c,r+1.5);m.receiveShadow=true;m.userData={n:l.length,geo,far,c,r};scene.add(m);beds.push(m);}};
 const mk=()=>windMat(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:0x4a0605,emissiveIntensity:.42}));
 const pt=(a,b)=>{const r=Math.sqrt(a*a+Math.random()*(b*b-a*a)),t=Math.random()*6.283;return[Math.cos(t)*r,Math.sin(t)*r]};
 const LG0=lilyGeo(0),LG1=lilyGeo(1),lmk=mk();inst(LG0,LG1,lmk,low?2400:7200,()=>{const p=pt(R-2.6,R+9);if(p[1]>R-2.4&&p[1]<R+4&&Math.abs(p[0])<3.6||Math.abs(p[1])>R-3&&Math.abs(p[0])<1.7&&Math.abs(p[1])<R+20)return null;return[...p,.62+Math.random()*.45]});
 inst(LG1,LG1,lmk,low?3500:12000,()=>{const p=pt(R+8,60);return[...p,.8+Math.random()*.7]});
 const gr=grassGeo();const gmMat=windMat(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
 inst(gr,gr,gmMat,low?2200:7600,()=>{const p=pt(R*.62,R+12);return Math.random()<(Math.hypot(...p)-R*.62)/5?[...p,.7+Math.random()*.7]:null});
 // susuki: tall pale plumes that lean with the wind
 {const P=[],C=[],I=[];const tri=(a,b,c,x,y,z)=>{const i=P.length/3;P.push(...a,...b,...c);C.push(...x,...y,...z);I.push(i,i+1,i+2);};for(let k=0;k<6;k++){const a=k*1.05+.3,h=1.25+.35*((k*31)%5)/5,lx=Math.cos(a)*(.18+.05*k),lz=Math.sin(a)*(.18+.05*k),w=.010;const g1=[.20,.17,.08],g2=[.62,.52,.32],pc=[1.,.88,.70],pd=[.80,.62,.46];const m=[lx*.35,h*.55,lz*.35],e=[lx,h,lz];tri([-w,0,0],[w,0,0],m,g1,g1,g2);tri([m[0]-w*.7,m[1],m[2]],[m[0]+w*.7,m[1],m[2]],e,g2,g2,g2);
   for(let j=0;j<9;j++){const q=j/9,b=[lx*(1+q*.42),h+.30*q-.10*q*q,lz*(1+q*.42)],s=(j%2?1:-1),L=.17*(1-q*.6),dx=Math.cos(a+1.57*s*.7),dz=Math.sin(a+1.57*s*.7);tri(b,[b[0]+lx*.10,b[1]+.035,b[2]+lz*.10],[b[0]+dx*L*.5+lx*.3,b[1]+.05-L*.35,b[2]+dz*L*.5+lz*.3],pd,pc,pc);tri(b,[b[0]+lx*.12,b[1]+.02,b[2]+lz*.12],[b[0]+lx*.35-dx*L*.3,b[1]-L*.25,b[2]+lz*.35-dz*L*.3],pd,pc,pc);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();const sm=windMat(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,color:'#b0a090'}));
  inst(g,g,sm,low?260:900,()=>{const a=Math.random()*6.283,r=R+2.2+Math.pow(Math.random(),1.4)*22,x=Math.cos(a)*r,z=Math.sin(a)*r;if(vn2(x*.16,z*.16)<.50||Math.abs(x)<5.5&&Math.abs(z)>R-2)return null;return[x,z,.8+Math.random()*.6];});}
 const air=buildAir(scene,low);
 // props
 const std=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 const add=(g,m,x,y,z,ry=0,p=scene)=>{const h=new THREE.Mesh(g,m);h.position.set(x,y,z);h.rotation.y=ry;h.castShadow=h.receiveShadow=true;p.add(h);return h;};
 const verm=surf('#b02a17',{r:.50,l:7,s:1.6,h:.010,chip:'.10,.065,.045'}),vermH=surf('#b02a17',{r:.50,l:7,s:1.6,h:.010,flat:1,chip:'.10,.065,.045'}),blk=surf('#2b2326',{r:.62,l:7,s:1.2,h:.008}),stone=surf('#8f8a84',{r:.92,l:0,s:.75,h:.030,dark:.45}),bronze=surf('#4d7f70',{r:.48,m:.75,l:0,s:.9,h:.008,dark:.4}),wood=surf('#5a3a28',{r:.84,l:3,s:1.1,h:.014}),woodH=surf('#5a3a28',{r:.84,l:3,s:1.1,h:.014,flat:1});
 // torii behind the player start
 const T=new THREE.Group();T.position.set(0,-.2,R+6);scene.add(T);for(const s of[-1,1]){add(new THREE.CylinderGeometry(.30,.38,6.4,16),verm,s*2.9,3.2,0,0,T);add(new THREE.CylinderGeometry(.46,.5,.7,16),blk,s*2.9,.3,0,0,T);}
 const beam=(w,h,d,y,m,cv)=>{const g=new THREE.BoxGeometry(w,h,d,24,1,1);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+cv*(p.getX(i)/w*2)**2);g.computeVertexNormals();add(g,m,0,y,0,0,T)};beam(7.2,.42,.42,4.9,vermH,0);beam(8.8,.45,.6,6.4,vermH,.35);beam(9.4,.28,.85,6.78,blk,.42);add(new THREE.BoxGeometry(.8,1.1,.3),verm,0,5.65,0,0,T);
 // the gate at the top of the hill
 const gate=T.clone(true);gate.position.set(0,-.1,-R-.6);gate.scale.setScalar(1.28);scene.add(gate);
 const pmat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uTime,uN,uO:{value:.25},uE:{value:0}},vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NOISE+`varying vec2 p;uniform float uTime,uO,uE;void main(){float n=vn(vec2(p.x*5.,p.y*3.-uTime*.35))*.5+vn(vec2(p.x*13.,p.y*7.-uTime*.8))*.3+vn(vec2(p.x*31.,p.y*2.-uTime*1.4))*.2;float e=smoothstep(0.,.12,p.x)*smoothstep(1.,.88,p.x)*smoothstep(1.,.75,p.y);vec3 c=mix(vec3(1.,.62,.30),vec3(1.3,.06,.04),uE);gl_FragColor=vec4(c*(n*n*1.7+.08)*e*uO*1.6,1.);}`});
 const portal=new THREE.Mesh(new THREE.PlaneGeometry(6.9,6.0),pmat);portal.position.set(0,2.9,-R-.6);scene.add(portal);
 const glight=new THREE.PointLight('#ff8a48',26,15,1.5);glight.position.set(0,2.4,-R+.6);scene.add(glight);
 // sixteen lanterns on the gate, and an empty hook
 const lg=new THREE.SphereGeometry(.17,12,10);lg.scale(1,1.3,1);const lmA=new THREE.MeshStandardMaterial({color:'#ffcf90',emissive:'#ff7a28',emissiveIntensity:1.5});const hung=[],strs=[];for(let i=0;i<17;i++){const x=(i-8)*.39,len=.55+.42*Math.abs(Math.sin(i*2.4))+(i===8?.35:0),y=5.75-len;const st=add(new THREE.CylinderGeometry(.008,.008,len,4),blk,x,5.75-len/2,-R-.25);st.castShadow=false;strs.push(st);const m=new THREE.Mesh(lg,i===8?lmA.clone():lmA);m.position.set(x,y-.2,-R-.25);scene.add(m);if(i===8){m.visible=false;const hk=new THREE.Mesh(new THREE.TorusGeometry(.07,.014,6,14,4.6),bronze);hk.position.set(x,y-.06,-R-.25);scene.add(hk);strs.push(hk);}hung.push(m);}
 // the great white wall and the village watching from it
 const WG=new THREE.Group();WG.position.set(0,0,64);scene.add(WG);const wm=surf('#4c4450',{r:.95,l:0,s:5,h:.12,dark:.35,emissive:'#2c1c28',ei:.45}),segs=[];for(let i=0;i<17;i++){const h=17+((i*37)%5)*.12,sg=new THREE.Group();sg.position.set((i-8)*9.0,-14,0);const m=new THREE.Mesh(new THREE.BoxGeometry(9.02,h,4),wm);m.position.y=h/2;sg.add(m);for(let k=0;k<3;k++){const c=new THREE.Mesh(new THREE.BoxGeometry(1.7,1.2,4.2),wm);c.position.set(-3+k*3,h+.5,0);sg.add(c);}WG.add(sg);segs.push(sg);}
 const VN=110,vl=new THREE.InstancedMesh(new THREE.SphereGeometry(.17,6,5),new THREE.MeshBasicMaterial({color:'#ffffff',fog:false}),VN);vl.frustumCulled=false;const vp=[];for(let i=0;i<VN;i++){const x=(Math.random()-.5)*140;vp.push([x,3.6+Math.random()*.9,61.6-Math.random()*.4,Math.random()]);vl.setColorAt(i,new THREE.Color(1.8,.9,.35));}scene.add(vl);
 const village={on:1,fall:0,update(t){for(let i=0;i<VN;i++){const q=vp[i],lit=q[3]<village.on;const sg=segs[Math.max(0,Math.min(16,Math.round(q[0]/9)+8))];o.position.set(q[0],q[1]+sg.position.y+14,q[2]);o.rotation.set(0,0,0);o.scale.setScalar(lit?1+.2*Math.sin(t*3+i):0);o.updateMatrix();vl.setMatrixAt(i,o.matrix);}vl.instanceMatrix.needsUpdate=true;segs.forEach((s,i)=>{const d=Math.max(0,village.fall-Math.abs(i-8)*.28-.15*(i%3));s.position.y=-14-d*d*3.2;s.rotation.x=-Math.min(1.2,d*d*.16);s.rotation.z=((i%2)-.5)*Math.min(.5,d*.12);});}};
 // the great bell
 const B=new THREE.Group();B.position.set(-R-3.2,-.1,-R*.42);B.rotation.y=1.1;scene.add(B);for(const[x,z]of[[-1.7,-1.7],[1.7,-1.7],[-1.7,1.7],[1.7,1.7]])add(new THREE.CylinderGeometry(.17,.2,4.6,10),wood,x,2.3,z,0,B);
 const roof=new THREE.ConeGeometry(3.9,1.7,4,6);{const p=roof.attributes.position;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getZ(i));p.setY(i,p.getY(i)+(r/3.9)**3*.55-.1);}roof.computeVertexNormals();}add(roof,surf('#3b4653',{r:.55,l:6,s:2.2,h:.055}),0,5.4,0,Math.PI/4,B);add(new THREE.BoxGeometry(3.7,.3,.3),wood,0,4.4,0,0,B);
 const pr=[[0,1.9],[.35,1.88],[.62,1.7],[.72,1.3],[.76,.7],[.80,.25],[.90,.08],[.92,0],[.84,0]].map(a=>new THREE.Vector2(a[0],a[1]));const bell=new THREE.Group();bell.position.y=2.1;B.add(bell);const bm=add(new THREE.LatheGeometry(pr,28),bronze,0,0,0,0,bell);bm.material.side=THREE.DoubleSide;for(const y of[.35,.95,1.35])add(new THREE.TorusGeometry(y>1.3?.72:.78,.03,6,28).rotateX(Math.PI/2),bronze,0,y,0,0,bell);
 // stone lanterns
 for(const[x,z]of[[-4.2,R+2],[4.2,R+2],[R+1.6,-3],[-4.6,-R-.2],[4.6,-R-.2]]){const L=new THREE.Group();L.position.set(x,hill(x,z)-.05,z);scene.add(L);add(new THREE.CylinderGeometry(.42,.5,.3,6),stone,0,.15,0,0,L);add(new THREE.CylinderGeometry(.16,.2,1.0,8),stone,0,.75,0,0,L);add(new THREE.CylinderGeometry(.42,.28,.2,6),stone,0,1.32,0,0,L);add(new THREE.BoxGeometry(.42,.42,.42),new THREE.MeshStandardMaterial({color:'#ffcf80',emissive:'#ff5a20',emissiveIntensity:.9}),0,1.62,0,0,L);add(new THREE.ConeGeometry(.66,.42,6),stone,0,2.02,0,0,L);add(new THREE.SphereGeometry(.1,8,6),stone,0,2.28,0,0,L);}

 // home: a small house, a training post, warm windows
 const HG=new THREE.Group();scene.add(HG);HG.visible=false;const hs=new THREE.Group();hs.position.set(-7.6,-.3,-21.6);hs.rotation.y=.35;hs.scale.setScalar(1.15);HG.add(hs);
 const shoji=new THREE.MeshStandardMaterial({color:'#ffe2b0',emissive:'#ff9a3c',emissiveIntensity:.95,roughness:.9}),thatch=surf('#8a6a42',{r:1,l:5,s:2.4,h:.070,dark:.35}),plank=surf('#7a5232',{r:.8,l:3,s:1.5,h:.016}),dkw=surf('#3f291c',{r:.8,l:3,s:.9,h:.010}),plast=surf('#cdbb9a',{r:.95,l:4,s:2.2,h:.014,dark:.5});
 add(new THREE.BoxGeometry(9.6,.5,6.4),plank,0,.35,.3,0,hs);add(new THREE.BoxGeometry(8.2,2.7,4.4),plast,0,1.95,-.4,0,hs);
 for(let i=0;i<4;i++){const x=-2.85+i*1.9;add(new THREE.BoxGeometry(1.72,2.1,.06),shoji,x,1.72,1.83,0,hs);for(let j=0;j<4;j++)add(new THREE.BoxGeometry(.035,2.1,.05),dkw,x-.86+j*.573,1.72,1.88,0,hs);for(let j=0;j<5;j++)add(new THREE.BoxGeometry(1.72,.035,.05),dkw,x,.72+j*.5,1.88,0,hs);}
 for(const x of[-4.4,-1.5,1.5,4.4])add(new THREE.BoxGeometry(.18,2.7,.18),dkw,x,1.9,3.2,0,hs);add(new THREE.BoxGeometry(9.2,.18,.2),dkw,0,3.2,3.2,0,hs);
 {const g=new THREE.CylinderGeometry(.42,1,1,4,8).rotateY(Math.PI/4);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)+.5;const f=1+.20*(1-y)**3;p.setXYZ(i,p.getX(i)*8.6*f*(1),y*2.7+.16*(1-y)**2*Math.abs(p.getX(i)),p.getZ(i)*5.7*f);}g.computeVertexNormals();add(g,thatch,0,3.15,.2,0,hs);add(new THREE.CylinderGeometry(.2,.2,5.6,8).rotateZ(Math.PI/2),dkw,0,5.9,.2,0,hs);}
 add(new THREE.BoxGeometry(2.2,.25,.7),stone,0,.12,3.9,0,hs);for(const x of[-3.6,3.6]){const l=add(lg,lmA,x,2.65,3.35,0,hs);l.scale.setScalar(1.35);}
 const aux=new THREE.PointLight('#ff9a48',0,17,1.4);scene.add(aux);const spotL=()=>{if(W.isTown){glight.color.set('#ff8a3c');glight.position.set(-8,3.2,-3);glight.distance=aux.distance=26;glight.decay=aux.decay=1.1;aux.color.set('#ff8a3c');aux.position.set(8,3.2,-3);}else{glight.color.set('#ff8a48');glight.position.set(0,2.4,-R+.6);glight.distance=15;glight.decay=1.5;aux.color.set('#ff9a48');aux.position.set(-6.4,2.4,-16.6);aux.distance=17;aux.decay=1.4;aux.intensity=W.isHome?22:0;if(!W.isHome&&W.wasTown)glight.intensity=11;}W.wasTown=W.isTown;};
 const post=new THREE.Group();post.position.set(2.2,0,-1);HG.add(post);add(new THREE.CylinderGeometry(.11,.13,1.9,12),plank,0,.95,0,0,post);for(let i=0;i<9;i++)add(new THREE.TorusGeometry(.125,.024,6,16).rotateX(Math.PI/2),surf('#cdb486',{r:1,l:5,s:.5,h:.006}),0,1.0+i*.045,0,0,post);add(new THREE.CylinderGeometry(.045,.045,.9,8).rotateZ(Math.PI/2),dkw,0,1.5,0,0,post);
 const C=(a,b,d)=>new THREE.Color(a).lerp(new THREE.Color(b),d);let isHome=false;const W={};
 const VG=new THREE.Group();VG.visible=false;scene.add(VG);for(let i=0;i<(low?6:9);i++){const w=i/(low?6:9)*6.283+.35,c=hs.clone();c.position.set(Math.sin(w)*(R+4.6+(i%3)*.8),-.35,Math.cos(w)*(R+4.6+(i%3)*.8));c.rotation.y=w+Math.PI+((i*7)%5-2)*.07;c.scale.setScalar(1.05+.12*(i%3));VG.add(c);}
 const fm=new THREE.MeshBasicMaterial({color:new THREE.Color(2.6,1.1,.3)});const fires=[];for(const[x,z]of[[-8,-7],[8,-7],[-9,6],[9,6]]){add(new THREE.CylinderGeometry(.5,.32,.7,8),dkw,x,.9,z,0,VG);for(const a of[0,2.1,4.2])add(new THREE.CylinderGeometry(.04,.05,1.0,5),dkw,x+Math.cos(a)*.3,.45,z+Math.sin(a)*.3,0,VG);const f=new THREE.Mesh(new THREE.ConeGeometry(.42,1.2,7),fm);f.position.set(x,1.7,z);VG.add(f);fires.push(f);}
 W.fires=fires;W.lily=new THREE.Mesh(LG0,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:0x6a0806,emissiveIntensity:.8}));W.lily.visible=false;W.lily.scale.setScalar(1.05);scene.add(W.lily);
 W.townLit=v=>{shoji.emissiveIntensity=.95*v;if(VG.visible)glight.intensity=aux.intensity=34*(.12+.88*v);fires.forEach((f,i)=>f.visible=i<Math.ceil(v*4));lmA.emissiveIntensity=1.5*(VG.visible?v:1);};
 W.town=v=>{VG.visible=v;if(v)gate.visible=false;W.isTown=v;spotL();W.townLit(1);};
 W.home=v=>{isHome=v;W.isHome=v;HG.visible=v;gate.visible=!v;};
 W.setDay=(d,sc)=>{sky.material.uniforms.uDay.value=d;sun.color.copy(C('#ff5a40','#ffb066',d));sun.intensity=2.6+3.2*d;hemi.color.copy(C('#5a62a8','#ffd3b0',d));hemi.groundColor.copy(C('#4a1518','#7a4a34',d));hemi.intensity=.85-.15*d;rim.color.copy(C('#9fb2ea','#ffd9c0',d));rim.intensity=1.35+.15*d;sc.fog.color.copy(C('#1c0b16','#c9743f',d));sc.fog.density=.014-.005*d;sc.environmentIntensity=W.env?.55-.10*d:.16+.2*d;if(W.env)sc.environment=W.env[d>.45?1:0];air.u.uC.value.copy(C('#4a2430','#c98a5c',d));air.u.uG.value.copy(C('#ff5a3a','#ffca86',d));air.u.uO.value=.85-.25*d;wet.value=1-.75*d;wm.color.copy(C('#4c4450','#b8a392',d));wm.emissive.copy(C('#2c1c28','#6a4a3c',d));if(HG.visible){aux.intensity=22;glight.intensity=0;}};
 // blossom trees (Quaternius, CC0)
 if(window.__TREE__){const T=window.__TREE__,dec=(b,C)=>{const q=atob(b),u=new Uint8Array(q.length);for(let i=0;i<q.length;i++)u[i]=q.charCodeAt(i);return new C(u.buffer);};const ld=(u,srgb)=>{const t=new THREE.TextureLoader().load(u);t.flipY=false;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;};
  const lm=windMat(new THREE.MeshLambertMaterial({map:ld(T.leaf,1),alphaTest:.45,side:THREE.DoubleSide,emissive:'#602030',emissiveIntensity:.06,color:'#c9a3ad'}));lm.onBeforeCompile=(f=>s=>{f(s);s.vertexShader=s.vertexShader.replace('max(position.y,0.)','(.18+.03*position.y)');})(lm.onBeforeCompile);
  const mats={bark:new THREE.MeshStandardMaterial({map:ld(T.bark,1),color:'#8a7a80',roughness:.95}),leaf:lm};const spots=[[R+4.5,-R*.62,2.0,.6],[-R-6.5,-R-3,2.1,2.4],[-R-9,8,1.6,4.1],[R+15,6,1.7,1.2],[17,-R-17,2.2,3.3],[-R-19,-R-13,2.0,5.2]].slice(0,low?4:6);
  for(const q of T.parts){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(dec(q.p,Float32Array),3));g.setAttribute('normal',new THREE.BufferAttribute(dec(q.n,Float32Array),3));g.setAttribute('uv',new THREE.BufferAttribute(dec(q.u,Float32Array),2));g.setIndex(new THREE.BufferAttribute(dec(q.i,Uint16Array),1));const im=new THREE.InstancedMesh(g,mats[q.m],spots.length);spots.forEach((s,i)=>{o.position.set(s[0],hill(s[0],s[1])-.2,s[1]);o.rotation.set(0,s[3],0);o.scale.setScalar(s[2]);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.castShadow=true;im.frustumCulled=false;scene.add(im);}}
 // drifting petals
 const pg=new THREE.PlaneGeometry(.055,.045,2,1);{const p=pg.attributes.position;p.setZ(1,.02);p.setZ(4,.02);}const PN=low?200:620,pm=new THREE.InstancedMesh(pg,new THREE.MeshLambertMaterial({color:'#8d8890',side:THREE.DoubleSide,emissive:'#3a2a30'}),PN);const seeds=[];for(let i=0;i<PN;i++){seeds.push([Math.random()*50,Math.random()*9,Math.random()*50,Math.random()*9,.6+Math.random()]);}
 pm.frustumCulled=false;scene.add(pm);
 const solids={hill:[[-2.9,R+6,.7],[2.9,R+6,.7],[-3.7,-R-.6,.9],[3.7,-R-.6,.9],[-R-3.2,-R*.42,3.4],[R+4.5,-R*.62,1.2]],home:[[-7.6,-21.6,6.2],[-2.9,R+6,.7],[2.9,R+6,.7],[-R-3.2,-R*.42,3.4],[R+4.5,-R*.62,1.2],[2.2,-1,.5]],town:[]};VG.children.forEach(c=>{if(c.isGroup)solids.town.push([c.position.x,c.position.z,4.6]);});
 return Object.assign(W,{post,sun,sky,hemi,bell,gate,portal:pmat,glight,rim,hung,strs,village,segs,gold,hill,beds,air,wet,PN,pm,solids,setQ(q){for(const m of beds)m.count=Math.ceil(m.userData.n*[.4,.7,1][q]);pm.count=Math.ceil(PN*[.3,.6,1][q]);air.I.instanceCount=Math.ceil(air.N*[.25,.6,1][q]);W.lodD=[7,13,20][q];},update(t,cx,cz,cam){{const q=26/sun.shadow.mapSize.x*4,X=Math.round(cx/q)*q,Z=Math.round(cz/q)*q;sun.target.position.set(X,0,Z);sun.position.set(X+sdir.x,sdir.y,Z+sdir.z);}air.update(t,cam);for(const m of beds){const u=m.userData;m.geometry=u.geo===u.far||cam.distanceTo(u.c)-u.r*.6>W.lodD?u.far:u.geo;}village.update(t);{const u=post.userData;u.k=(u.k||0)*.9;post.rotation.x=-u.k*.12*Math.cos(t*40);}W.fires.forEach((f,i)=>{f.scale.set(1+.15*Math.sin(t*9+i),1+.25*Math.sin(t*13+i*2),1);f.rotation.y=t*2;});for(let i=0;i<pm.count;i++){const s=seeds[i];const x=((s[0]+t*1.0*s[4]-cx)%50+50)%50-25+cx,z=((s[2]+t*.9*s[4]-cz)%50+50)%50-25+cz,y=((s[1]-t*.55*s[4])%9+9)%9+Math.sin(t*1.3+s[3])*.35;o.position.set(x,y,z);o.rotation.set(t*2*s[4]+s[3],t+s[3],t*1.4);o.scale.setScalar(1);o.updateMatrix();pm.setMatrixAt(i,o.matrix);}pm.instanceMatrix.needsUpdate=true;}});
}
