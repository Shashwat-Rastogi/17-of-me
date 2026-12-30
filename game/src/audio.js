let C,M,noise,wind,layers=0,nextBeat=0,beat=0,on=true;
export function initAudio(){if(C){C.resume();return}C=new(window.AudioContext||window.webkitAudioContext)();const comp=C.createDynamicsCompressor();M=C.createGain();M.gain.value=.7;M.connect(comp);comp.connect(C.destination);
 noise=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const w=C.createBufferSource();w.buffer=noise;w.loop=true;const f=C.createBiquadFilter();f.type='bandpass';f.frequency.value=420;f.Q.value=.6;wind=C.createGain();wind.gain.value=.05;const l=C.createOscillator(),lg=C.createGain();l.frequency.value=.13;lg.gain.value=220;l.connect(lg);lg.connect(f.frequency);l.start();w.connect(f);f.connect(wind);wind.connect(M);w.start();}
const now=()=>C?C.currentTime:0;
function env(g,t,a,p,d){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
function nz(t,f0,f1,d,p,q=1,type='bandpass'){if(!C)return;const s=C.createBufferSource();s.buffer=noise;const f=C.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);const g=C.createGain();env(g,t,.008,p,d);s.connect(f);f.connect(g);g.connect(M);s.start(t,Math.random());s.stop(t+d+.1);}
function tn(t,f0,f1,d,p,type='sine'){if(!C)return;const o=C.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+d);const g=C.createGain();env(g,t,.004,p,d);o.connect(g);g.connect(M);o.start(t);o.stop(t+d+.1);}
export const sfx={
 slash(k,v=1){const t=now();nz(t,700+k*200,3800-k*500,.2+k*.05,.35*v,1.4);nz(t+.03,2500,700,.22,.16*v,2);},
 hit(v=1,heavy=0){const t=now();if(v>.5){tn(t,heavy?88:120,30,heavy?.5:.28,.9*v);nz(t,heavy?1400:2200,160,heavy?.3:.16,.55*v,.7,'lowpass');for(let i=0;i<(heavy?7:3);i++){const f=2600+Math.random()*4200;tn(t+Math.random()*.07,f,f*.97,.14+Math.random()*.2,.05,'triangle')}}tn(t,150-heavy*40,45,.18+heavy*.12,.6*v);nz(t,3200,500,.1,.4*v,.8);tn(t,1900,900,.07,.12*v,'triangle');},
 parry(){const t=now();[1180,1770,2637,3951,5274].forEach((f,i)=>tn(t,f*(1+Math.random()*.01),f*.995,.9-.1*i,.2/(1+i*.4)));nz(t,6000,2500,.12,.5);tn(t,90,40,.4,.6);},
 wind(){const t=now();tn(t,110,190,.5,.13,'sawtooth');},
 bossSwing(){const t=now();nz(t,250,1300,.32,.7,.9);tn(t,70,38,.4,.7);},
 slam(){const t=now();tn(t,95,26,.7,.95);nz(t,900,90,.5,.6,.5,'lowpass');},
 dodge(){nz(now(),500,1500,.16,.2,1);},
 shatter(){const t=now();for(let i=0;i<14;i++){const f=1800+Math.random()*5200;tn(t+Math.random()*.16,f,f*.97,.25+Math.random()*.4,.08,'triangle');}nz(t,7000,2000,.25,.4);},
 bell(v=1){const t=now();[110,220.6,277,330,441,587,880].forEach((f,i)=>tn(t,f,f*.998,4-i*.42,.34*v/(1+i*.75)));nz(t,800,300,.08,.3);},
 rewind(){const t=now();nz(t,300,5200,.95,.38,3);tn(t,120,900,.95,.13,'sawtooth');},
 betray(){const t=now();[55,58.3,82.4,87.3].forEach(f=>tn(t,f,f*.99,3.4,.24,'sawtooth'));},
 roar(){const t=now();if(!C)return;for(const d of[0,.013,.031])tn(t+d,64+d*300,38,1.9,.4,'sawtooth');nz(t,260,120,1.9,.9,1.6);nz(t+.1,900,300,1.5,.35,2.4);tn(t,42,24,2.2,.9);},
 whisper(){const t=now();for(let i=0;i<9;i++)nz(t+i*.13+Math.random()*.06,1800+Math.random()*2600,900+Math.random()*2000,.09+Math.random()*.1,.10,5);},
 rumble(){const t=now();nz(t,180,40,3.6,1.1,.5,'lowpass');tn(t,48,22,3.4,.9);for(let i=0;i<9;i++)nz(t+.3+i*.33*Math.random()*1.2,700,80,.6,.5,.6,'lowpass');},
 lull(){const t=now();[659,587,494,440,494,587,494].forEach((f,i)=>{tn(t+i*.42,f,f*.998,1.3,.11);tn(t+i*.42,f*2,f*1.995,.6,.03)});},
 heart(){const t=now();tn(t,62,34,.22,.8);tn(t+.22,55,30,.26,.6);},
 laugh(n=6,v=1){const t=now();if(!C)return;let T=t;for(let i=0;i<n;i++){const f=196-i*7+Math.random()*22,o=C.createOscillator(),g=C.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f*1.18,T);o.frequency.exponentialRampToValueAtTime(f*.8,T+.13);env(g,T,.012,.42*v*(1-i*.07),.13);for(const[q,k]of[[760,7],[1180,9],[2500,10]]){const b=C.createBiquadFilter();b.type='bandpass';b.frequency.value=q;b.Q.value=k;o.connect(b);b.connect(g);}g.connect(M);o.start(T);o.stop(T+.2);nz(T,1700,1200,.10,.12*v,1.2);T+=.155+.02*i;}},
 crumble(){const t=now();for(let i=0;i<5;i++){const f=1500+Math.random()*3800;tn(t+Math.random()*.3,f,f*.97,.2+Math.random()*.35,.05,'triangle');}nz(t,4200,1500,.12,.12);},
 snap(){const t=now();tn(t,190,34,.7,1);nz(t,2600,200,.25,.8,.6,'lowpass');nz(t,5200,3000,.06,.5,2);},
 seal(){const t=now();[880,1318,1760,2637].forEach((f,i)=>tn(t+i*.045,f,f*1.002,1.1-.15*i,.13));nz(t,2000,7000,.5,.12,3);},
 join(){const t=now();nz(t,300,5000,.5,.6,1);tn(t+.28,70,24,1.1,1.1);nz(t+.28,1800,90,.7,.8,.5,'lowpass');[220,330,440,660].forEach(f=>tn(t+.28,f,f*.995,1.4,.13,'triangle'));},
 dust(){const t=now();[523,659,784,1047,1319].forEach((f,i)=>tn(t+i*.16,f,f,1.8,.12));}};
export function music(n,active,dark=0){layers=n;if(!C||!active){nextBeat=0;return}const t=now(),step=60/(dark?126:96)/4;if(!nextBeat||nextBeat<t-.3)nextBeat=t+.05;while(nextBeat<t+.18){const b=beat%16,T=nextBeat;
 const taiko=(p,f=74)=>{tn(T,f*1.6,f*.62,.26,p);nz(T,500,120,.09,p*.35,.6,'lowpass')};
 if(b===0||b===10||b===3)taiko(b===3?.3:.6);if(n>1&&(b===4||b===12))taiko(.3,110);if(n>2&&b%2===0)nz(T,5200,6500,.03,.05+(b%4?0:.05),2);if(n>3&&(b===6||b===7||b===14))taiko(.26,140);
 const sc=dark?[73.4,77.8,87.3,110,116.5]:[146.8,155.6,196,220,233];
 if(b===0){tn(T,sc[0]/2,sc[0]/2,2.3,.16,'sawtooth');tn(T,sc[0]*.749,sc[0]*.749,2.3,.07,'sawtooth');}
 const mel=[0,-1,3,-1,2,-1,-1,4,3,-1,0,-1,1,-1,-1,2];if(n>1&&mel[b]>=0){const f=sc[mel[(b+(beat>>4)*3)%16]<0?0:mel[(b+(beat>>4)*3)%16]]*2;tn(T,f*1.01,f,.42,.12,'sawtooth');tn(T,f*2,f*2,.25,.06,'triangle');nz(T,f*4,f*2,.03,.08,3);}
 if(n>4&&b%4===0){const f=sc[(beat>>2)*3%5];tn(T,f*2,f*1.995,.5,.10,'triangle');tn(T,f*4,f*3.98,.18,.05,'triangle')}
 if(n>6&&b%8===2){const f=sc[(beat>>3)*2%5]*4;tn(T,f,f*1.003,.8,.05,'triangle')}if(n>8&&b%2)taiko(.13,180);if(b===0&&n>0)tn(T,sc[0]/2,sc[0]/2,1.6,.13,'sawtooth');
 beat++;nextBeat+=step;}}
export function mute(){on=!on;if(M)M.gain.value=on?.7:0;return on;}

let eb=0,en=0;export function evening(a){if(!C||!a){en=0;return}const t=now();if(!en||en<t-.4)en=t+.1;while(en<t+.3){const sc=[293.7,329.6,440,493.9,587.3,659.3],m=[0,-1,2,-1,3,-1,2,1,-1,-1,4,-1,3,2,-1,-1,1,-1,2,-1,5,-1,4,3,-1,-1,2,-1,1,0,-1,-1][eb%32],T=en;if(m>=0){tn(T,sc[m],sc[m]*.999,1.7,.10,'triangle');tn(T,sc[m]*2,sc[m]*1.998,.8,.035);nz(T,sc[m]*5,sc[m]*3,.03,.04,3);}if(eb%16===0){tn(T,146.8,146.6,3.4,.10);tn(T,220,219.8,3.2,.06);}if(eb%16===8){tn(T,123.5,123.3,3.4,.09);tn(T,185,184.8,3.2,.05);}eb++;en+=.33;}}
