export default async({p,shot})=>{
 await p.evaluate(()=>{S.man=1;__dbg.step(.016,2)});await shot('a_title');
 console.log(JSON.stringify(await p.evaluate(()=>{const o={};const {THREE,B,clips}=__dbg;const v=new THREE.Vector3(),q=new THREE.Vector3();
  for(const a of ['Sword_Regular_A','Sword_Regular_B','Sword_Regular_C','Sword_Heavy_A','Sword_Heavy_B','Sword_Heavy_C','Sword_Heavy_D','Sword_Light_A','Sword_Light_B','Sword_Light_C','Sword_Block','NinjaJump_Land','Sword_GroundPound','Sword_UpperCut']){B.x=B.z=B.ry=0;B.y=0;B.place();let best=0,bt=0,path=[];const d=clips[a].duration;for(let t=0;t<d;t+=.02){B.pose(a,t,0);B.o.updateMatrixWorld(true);v.set(0,0,0);B.hand.localToWorld(v);if(t>0){const s=v.distanceTo(q)/.02;if(s>best){best=s;bt=t}}q.copy(v);}
   o[a]=[+d.toFixed(2),+bt.toFixed(2),+best.toFixed(1)];}return o;})));
 await p.evaluate(()=>{__dbg.newGame();__dbg.step(.016,60)});await shot('a_play');
 await p.evaluate(()=>{const d=__dbg;S.god=1;d.keys.KeyW=1;d.step(.016,55);d.keys.KeyW=0;d.press('slash');d.step(.016,11)});await shot('a_s1');
 await p.evaluate(()=>{const d=__dbg;d.step(.016,14);d.press('slash');d.step(.016,14)});await shot('a_s2');
 await p.evaluate(()=>{const d=__dbg;d.step(.016,14);d.press('slash');d.step(.016,21)});await shot('a_s3');
};
