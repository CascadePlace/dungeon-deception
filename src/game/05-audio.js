/* ---------- audio ---------- */
let AC=null,MG=null,NB=null;
function initAudio(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();MG=AC.createGain();MG.gain.value=.55;MG.connect(AC.destination);const n=AC.sampleRate*2;NB=AC.createBuffer(1,n,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
 const o1=AC.createOscillator(),o2=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o1.type=o2.type='sawtooth';o1.frequency.value=55;o2.frequency.value=55.6;f.type='lowpass';f.frequency.value=160;g.gain.value=.045;o1.connect(f);o2.connect(f);f.connect(g);g.connect(MG);o1.start();o2.start()}catch(e){AC=null}}
function tone(f,dur,type,vol,slide,delay){if(!AC)return;const t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol||.2),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(MG);o.start(t);o.stop(t+dur+.05)}
function noise(dur,vol,freq,q,type,sweep,delay){if(!AC)return;const t=AC.currentTime+(delay||0),s=AC.createBufferSource();s.buffer=NB;s.loop=true;const f=AC.createBiquadFilter();f.type=type||'lowpass';f.frequency.setValueAtTime(freq||1000,t);if(sweep)f.frequency.exponentialRampToValueAtTime(sweep,t+dur);f.Q.value=q||1;const g=AC.createGain();g.gain.setValueAtTime(Math.max(.0002,vol||.2),t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(MG);s.start(t,Math.random());s.stop(t+dur+.05)}
const SFX={
 drip:v=>tone(1300+Math.random()*700,.16,'sine',.1*v,520),
 swing:()=>noise(.22,.22,500,1.2,'bandpass',2800),
 hit:()=>{noise(.14,.45,1100,1,'lowpass',180);tone(150,.14,'square',.1,60)},
 hurt:()=>{tone(230,.28,'sawtooth',.14,90);noise(.16,.22,800)},
 growl:big=>{tone(big?68:130,.7,'sawtooth',.11,big?48:88);tone(big?71:137,.7,'square',.05,big?46:84)},
 lever:()=>{noise(.16,.35,420);tone(95,.22,'square',.12,55,.07)},
 grind:()=>{noise(2.2,.38,240,.7,'lowpass',90);tone(48,2,'sawtooth',.06,40)},
 coin:()=>{tone(1320,.1,'square',.05);tone(1760,.2,'square',.05,0,.07)},
 pick:()=>tone(520,.14,'triangle',.16,800),
 level:()=>[523,659,784,1046].forEach((f,i)=>tone(f,.4,'triangle',.15,0,i*.11)),
 solve:()=>[392,523,659,784].forEach((f,i)=>tone(f,.55,'sine',.13,0,i*.14)),
 fail:()=>tone(200,.45,'sawtooth',.12,80),
 rune:i=>tone([330,392,440,523,587,659][i%6],.38,'triangle',.18),
 slam:()=>{noise(.7,.6,320,1,'lowpass',50);tone(55,.6,'sine',.4,28)},
 parry:()=>{tone(1900,.28,'square',.07,900);noise(.12,.3,4000,2,'highpass')},
 portal:()=>{tone(220,1.4,'sine',.16,880);tone(330,1.4,'sine',.1,1320,.1)},
 die:()=>tone(170,1.4,'sawtooth',.15,38),
 step:()=>noise(.05,.05,420),
 jump:()=>noise(.12,.08,900,1,'lowpass',300),
 crackle:v=>noise(.04,.07*v,2600,1,'highpass'),
 hexCast:()=>{tone(160,1.1,'sine',.12,520);tone(240,1.1,'triangle',.05,780,.06);noise(1,.07,1600,4,'bandpass',3800)},
 hexTrap:()=>{tone(85,.7,'sawtooth',.15,42);noise(.5,.32,700,1,'lowpass',110);tone(700,.6,'sine',.08,350,.04)},
 hexBreak:()=>{noise(.3,.18,3000,1,'highpass');tone(900,.25,'triangle',.06,1600)},
 throwK:()=>noise(.2,.2,1600,2,'bandpass',4200),
 thunk:()=>{noise(.08,.35,500,1,'lowpass',120);tone(190,.1,'square',.06,90)},
 whoosh:()=>{noise(.5,.3,700,.8,'lowpass',2600);tone(90,.4,'sawtooth',.05,60)},
 sizzle:()=>noise(.25,.12,3200,1.5,'highpass',5000),
 gulp:()=>{tone(330,.12,'sine',.12,180);tone(310,.12,'sine',.1,170,.17);tone(295,.12,'sine',.08,160,.34)}
};

