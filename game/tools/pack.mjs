// clips + characters -> assets/chars.glb
import {NodeIO} from '@gltf-transform/core';import {EXTMeshoptCompression,KHRMeshQuantization} from '@gltf-transform/extensions';
import {prune,dedup,resample,quantize,mergeDocuments,meshopt} from '@gltf-transform/functions';import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';import fs from 'fs';
const [,,Q,W,out]=process.argv;await MeshoptEncoder.ready;await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions([EXTMeshoptCompression,KHRMeshQuantization]).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const K1='Kick Punch_Cross Hit_Shoulder_L Hit_Shoulder_R Hit_Stomach Sprint_Exit Sword_Attack Idle_Tired_Loop Interact Idle_Loop Sword_Idle Jog_Fwd_Loop Jog_Bwd_Loop Jog_Left_Loop Jog_Right_Loop Walk_Loop Roll Dodge_Left Dodge_Right Hit_Chest Hit_Head Death01 Death02 Celebration Spell_Double_Shoot_Loop Idle_Torch_Loop Sprint_Loop Crouch_Idle_Loop Walk_Formal_Loop Sword_Enter Fixing_Kneeling GroundSit_Idle_Loop'.split(' ');
const K2='Melee_Hook Melee_Knee OverhandThrow Sword_Aerial_A Sword_Aerial_A_Rec Sword_Aerial_B TreeChopping_Loop Mining_Loop Slide_Start Slide_Loop Slide_Exit Zombie_Run_Fwd_Loop Zombie_Walk_Fwd_Loop Zombie_Idle_Loop Shield_Dash Turn180_L Sword_Regular_A Sword_Regular_A_Rec Sword_Regular_B Sword_Regular_B_Rec Sword_Regular_C Sword_Heavy_A Sword_Heavy_A_Rec Sword_Heavy_B Sword_Heavy_B_Rec Sword_Heavy_C Sword_Heavy_C_Rec Sword_Heavy_D Sword_Light_A Sword_Light_B Sword_Light_C Sword_Light_D Sword_Block Sword_Dash Sword_GroundPound Sword_UpperCut Hit_Knockback NinjaJump_Start NinjaJump_Idle_Loop NinjaJump_Land Idle_Shield_Break Walk_L_Loop Walk_R_Loop Walk_Bwd_Loop MonsterTransformation Idle_FoldArms_Loop Idle_Lantern_Loop Yes KipUp LayToIdle'.split(' ');
const d=await io.read(Q+'/universal-animation-library/Unreal-Godot/UAL1.glb'),d2=await io.read(Q+'/universal-animation-library-2/Unreal-Godot/UAL2.glb');
const r=d.getRoot(),buf=r.listBuffers()[0];
for(const a of r.listAnimations())if(!K1.includes(a.getName())){a.listChannels().forEach(c=>c.dispose());a.listSamplers().forEach(c=>c.dispose());a.dispose();}
const nodes={};r.listNodes().forEach(n=>nodes[n.getName()]=n);
const cp=a=>d.createAccessor().setType(a.getType()).setArray(a.getArray().slice()).setNormalized(a.getNormalized()).setBuffer(buf);
for(const a of d2.getRoot().listAnimations()){if(!K2.includes(a.getName()))continue;const A=d.createAnimation(a.getName());
 for(const c of a.listChannels()){const n=nodes[c.getTargetNode().getName()];if(!n){console.log('miss',c.getTargetNode().getName());continue}const s=c.getSampler();
  const S=d.createAnimationSampler().setInput(cp(s.getInput())).setOutput(cp(s.getOutput())).setInterpolation(s.getInterpolation());A.addSampler(S).addChannel(d.createAnimationChannel().setTargetNode(n).setTargetPath(c.getTargetPath()).setSampler(S));}}
// drop finger leaf + scale + non-pelvis translation channels
for(const a of r.listAnimations())for(const c of a.listChannels()){const n=c.getTargetNode().getName(),p=c.getTargetPath();if(p==='scale'||/leaf/.test(n)||(p==='translation'&&!/^(root|pelvis)$/.test(n)))c.dispose();}
const mn=r.listNodes().find(n=>n.getMesh()&&n.getSkin()),parent=mn.getParentNode?.()||null,skin=mn.getSkin();
const mat=d.createMaterial('char');
const names=fs.readdirSync(W).filter(f=>/^(?!joints).*\.json$/.test(f)).map(f=>f.slice(0,-5));
await MeshoptSimplifier.ready;
const LOD={hero_lo:['hero',13000],villa:['villa',17000],villb:['villb',17000],villc:['villc',17000],elder:['elder',19000],hana:['hana',52000],human:['human',50000],rival:['rival',56000],brute:['brute',40000]};const sz={m0:3,m1:3,m2:3,m3:3,m4:3,m5:3,pos:3,nor:3,col:3,uv:2,j:4,w:4};
for(const nm of [...new Set([...names,'hero_lo'])]){const[src,cap]=LOD[nm]||[nm,0],m=JSON.parse(fs.readFileSync(`${W}/${src}.json`)),b=fs.readFileSync(`${W}/${src}.bin`);
 const D={};for(const k in m){const[o,n,t]=m[k];const C={'<f4':Float32Array,'<u2':Uint16Array,'<u4':Uint32Array}[t];D[k]=new C(b.buffer.slice(b.byteOffset+o,b.byteOffset+o+n*C.BYTES_PER_ELEMENT));}
 if(cap&&D.idx.length/3>cap){const at=new Float32Array(D.pos.length/3*6);for(let i=0;i<D.pos.length/3;i++)for(let c=0;c<3;c++){at[i*6+c]=D.nor[i*3+c];at[i*6+3+c]=D.col[i*3+c];}
  const[i2,er]=MeshoptSimplifier.simplifyWithAttributes(D.idx,D.pos,3,at,6,[.25,.25,.25,.25,.25,.25],null,cap*3,.08,['Prune']);const mp=new Map(),used=[],ni=new Uint32Array(i2.length);i2.forEach((v,k)=>{if(!mp.has(v)){mp.set(v,used.length);used.push(v);}ni[k]=mp.get(v);});for(const k in sz){if(!D[k])continue;const a=D[k],n=sz[k],o=new a.constructor(used.length*n);used.forEach((v,q)=>{for(let c=0;c<n;c++)o[q*n+c]=a[v*n+c];});D[k]=o;}D.idx=ni;console.log(nm,ni.length/3,er.toFixed(3));}
 const ac=(k,t)=>d.createAccessor().setType(t).setArray(D[k]).setBuffer(buf);
 const p=d.createPrimitive().setMaterial(mat).setIndices(ac('idx','SCALAR')).setAttribute('POSITION',ac('pos','VEC3')).setAttribute('NORMAL',ac('nor','VEC3')).setAttribute('COLOR_0',ac('col','VEC3')).setAttribute('TEXCOORD_0',ac('uv','VEC2')).setAttribute('JOINTS_0',ac('j','VEC4')).setAttribute('WEIGHTS_0',ac('w','VEC4'));
 for(let k=0;k<6;k++)if(D['m'+k])p.addTarget(d.createPrimitiveTarget(['blink','smile','sad','angry','open','wide'][k]).setAttribute('POSITION',ac('m'+k,'VEC3')));
 const n=d.createNode(nm).setMesh(d.createMesh(nm).addPrimitive(p)).setSkin(skin);if(parent&&parent.addChild)parent.addChild(n);else r.listScenes()[0].addChild(n);}
mn.setMesh(null);mn.setSkin(null);mn.dispose();
await d.transform(resample({tolerance:.0005}),prune({keepAttributes:true,keepExtras:true}),dedup(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizeColor:8,quantizeTexcoord:12}));
await io.write(out,d);console.log(out,fs.statSync(out).size,r.listAnimations().length,'clips');
