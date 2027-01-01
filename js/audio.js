// Stadium sound, synthesised: crowd bed, rain, hits, throw and catch.
let C=null,crowd,out,muted=false;
/* The tape: every sound of a play is written down with its time as it happens, so a replay can make the same sounds again at any speed */
export const tape={on:false,t:0,log:[],x:null,start(){this.log=[]},add(k,a){if(this.on&&this.log.length<900)this.log.push([+this.t.toFixed(3),k,a])},
  // everything between two moments of the recording. Slow motion lowers and stretches it
  bg:null,play(L,a,b,r=1,mu=false){if(!C||!L)return;const s=Math.max(.35,Math.min(1,r)),k=.62+.38*s;for(const[t,n,q]of L)if(t>a&&t<=b){if(n==='hit')hit(q[0],q[1],q[2],q[3],q[4],k);else if(n==='smack')smack(q[0],q[1],q[2],(q[3]||0)/s,q[4]||.045,k);else if(n==='say')say(q[0],q[1],q[2],(q[3]||120)*k,(q[4]||0)/s);else if(n==='foot')foot(q[0],k);else if(n==='clip')clip(q[0],q[1],(q[2]||1)*(.8+.2*s),true);else if(n==='level')level(q[0],q[1]);else if(n==='boom')boom(...q);else if(n==='crackle')crackle(...q);else if(n==='whistle')whistle();else if(n==='hut')hut(q[0]);else if(n==='mu'||n==='so'){if(mu)this.bg?.start(n,q,0)}else if(n==='mu0'){if(mu)this.bg?.cut(q[0])}else if(n==='pa'){if(mu)this.bg?.pa(q)}else if(n==='x')this.x?.(q[0],{...q[1],rate:(q[1].rate||1)*k})}},
  // how loud the stands were at that moment
  at(L,t,mu=false){let v=.45,M=null;for(const[u,n,q]of L||[]){if(u>t)break;if(n==='level')v=q[0];else if(n==='mu'||n==='so')M=[n,q,t-u];else if(n==='mu0')M=null}level(v,.15);if(mu)M?this.bg?.start(...M):this.bg?.cut(.15)}};
/* everything you hear, as a track that can go into a video */
export const film=()=>{if(!C||!C.createMediaStreamDestination)return null;const d=C.createMediaStreamDestination();out.master.connect(d);return{track:d.stream.getAudioTracks()[0],stop(){try{out.master.disconnect(d)}catch(e){}}}};
const noise=(s,br)=>{const b=C.createBuffer(2,C.sampleRate*s,C.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=br?(l+.03*w)/1.03:w;d[i]=br?l*3.2:w}}return b};
let N,B,rn,wd,wK={rain:1};
export function weather(w){wK=w;if(!C)return;rn.G.gain.setTargetAtTime(w.rain?.016:0,C.currentTime,.4);wd.G.gain.setTargetAtTime(w.snow?.55:w.cold?.25:.06,C.currentTime,.6)}
const loop=(buf,type,f,q,g)=>{const s=C.createBufferSource();s.buffer=buf;s.loop=true;const F=C.createBiquadFilter();F.type=type;F.frequency.value=f;F.Q.value=q;const G=C.createGain();G.gain.value=g;s.connect(F).connect(G).connect(out);s.start(0,Math.random()*2);return{F,G}};
export function audioOn(){try{if(!C){C=new(window.AudioContext||window.webkitAudioContext)();out=C.createDynamicsCompressor();const m=C.createGain();m.gain.value=.9;const lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=19000;const lim=C.createDynamicsCompressor();lim.threshold.value=-4;lim.knee.value=2;lim.ratio.value=20;lim.attack.value=.002;lim.release.value=.12;out.connect(lp).connect(m).connect(lim).connect(C.destination);out.master=m;crowdBus=C.createGain();crowdLP=C.createBiquadFilter();crowdLP.type='lowpass';crowdLP.frequency.value=19000;crowdBus.connect(crowdLP).connect(m);out.lp=lp;N=noise(3);B=noise(4,true);
crowd=[loop(N,'bandpass',900,.4,.010)];rn=loop(N,'highpass',5200,.3,.012);wd=loop(B,'lowpass',240,.4,0);rum=loop(B,'bandpass',150,.5,0);rum.G.disconnect();rum.G.connect(crowdBus);
  weather(wK);decode()}
  if(C.state==='suspended')C.resume()}catch(e){}}
export const mute=v=>{muted=v;if(C)out.master.gain.setTargetAtTime(v?0:.9,C.currentTime,.05)};
/* The crowd is made of voices. Hundreds of short, separate shouts and syllables, each with its own pitch, vowel and place in the stands, are mixed once into two loops:
   the chatter of a full stadium, and the same people on their feet screaming. The game only fades between them. */
let talk,busy,yell,wave,rum,swell=0;
/* three real recordings: people waiting, people into it, everybody screaming. Louder is not the same people turned up, it moves from one to the next */
const lift=v=>{const k=Math.max(0,Math.min(1,(v-.3)/.6));return k*k*(3-2*k)},low=v=>(.22+Math.min(1,Math.max(0,v))*.42)*1.1;
function bed(q,k){const L=roarLoop(q);L.G.disconnect();L.G.connect(crowdBus);if(k==='lively')busy=L;else talk=L;L.G.gain.setTargetAtTime(low(swell)*Math.sqrt(k==='lively'?lift(swell):1-lift(swell)),C.currentTime,.3)}
// visitors get the whole of it: forty yards of people yelling at one huddle
// their crowd never really sits down while you have the ball: third down is louder, but first down is loud
const yl=v=>v<.2?0:away_?Math.min(1.95,.95*Math.pow(v,1.15)):Math.min(1.7,.55*Math.pow(v,1.6));
/* 0 hushed, .5 interested, 1 loud, 2 the whole place comes apart */
let crowdBus,crowdLP,away_=false;export const setAway=v=>{away_=v};export const bus=()=>({C,out,master:out?.master});
export const duck=v=>{if(C)crowdBus.gain.setTargetAtTime(v,C.currentTime,.18)};
// for a moment the stands go dull. No ringing
export const dull=()=>{if(!C)return;const f=crowdLP.frequency,n=C.currentTime;f.cancelScheduledValues(n);f.setTargetAtTime(620,n,.02);f.setTargetAtTime(19000,n+.42,.30)};
// coming out of the tunnel: concrete all around you, then open air
export const tunnel=on=>{if(!C)return;const n=C.currentTime;crowdLP.frequency.cancelScheduledValues(n);crowdLP.frequency.setTargetAtTime(on?330:19000,n,on?.01:.16)};
/* on the road the same play means the opposite thing to the people watching */
export function roar(v,t=.6){level(away_?(v>=.65?.55:v<=.4?1.2:v):v,t)}
export function level(v,t=.6){tape.add('level',[v,t]);swell=v;if(!C)return;const n=C.currentTime;crowd[0].G.gain.setTargetAtTime(.010+v*.035,n,t);talk?.G.gain.setTargetAtTime(low(v)*Math.sqrt(1-lift(v)),n,t);busy?.G.gain.setTargetAtTime(low(v)*Math.sqrt(lift(v)),n,t);rum?.G.gain.setTargetAtTime(away_&&v>.7?Math.min(.5,(v-.7)*.45):0,n,t);yell?.G.gain.cancelScheduledValues(n);yell?.G.gain.setTargetAtTime(yl(v),n,v>.7?Math.min(t,.25):t*1.6)}
export const _test=()=>talk;
/* real recordings of dry hits, layered into pads, collisions, bodies on turf and steps in grass. Never the same one twice in a row */
const was_={},SET={pad:6,smash:5,turf:5,grass:8};let rT=[];
function dry(k,g,pan=0,at=0,rate=1,far=0){const n=SET[k];if(!RB[k+n])return false;if(!(g>.01))return true;const now=C.currentTime;if(k!=='grass'){rT=rT.filter(t=>t>now-.12);if(rT.length>6)return true;rT.push(now)}const i=was_[k]=((was_[k]??0)+1+(Math.random()*(n-1)|0))%n,s=C.createBufferSource(),G=C.createGain();s.buffer=RB[k+(i+1)];s.playbackRate.value=rate*(.93+Math.random()*.14);G.gain.value=Math.min(1.2,g);s.connect(G).connect(side_(pan)).connect(out);s.start(now+Math.max(0,at));return true}
export function hit(f=90,g=.9,d=.16,hp=0,kind='',r=1){tape.add('hit',[f,g,d,hp,kind]);if(!C||!Number.isFinite(f+g+d+hp))return;
  const k=kind||(f<=126&&g>=.2&&d>=.08&&d<=.24?f<80?'turf':g>.58?'smash':'pad':'');if(k&&k!=='ball'&&dry(k,g*{pad:1.15,smash:.95,turf:.9}[k],0,0,r))return;f*=r;d/=r;hp*=r;const n=C.currentTime,o=C.createOscillator(),G=C.createGain();o.frequency.setValueAtTime(f*1.8,n);o.frequency.exponentialRampToValueAtTime(f*.5,n+d);G.gain.setValueAtTime(g,n);G.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(G).connect(out);o.start();o.stop(n+d);
  const s=C.createBufferSource(),F=C.createBiquadFilter(),H=C.createGain();s.buffer=N;F.type='bandpass';F.frequency.value=hp||f*14;H.gain.setValueAtTime(g*.45,n);H.gain.exponentialRampToValueAtTime(.001,n+d*.7);s.connect(F).connect(H).connect(out);s.start(n,Math.random()*2,d)}
/* a shot from the roof, heard from the field: late by the distance, a low round buh. 1 to 5 are the round ones, 6 to 10 the short tight ones. Which kind comes next is a coin flip, so there is no pattern to hear,
   never four of a kind in a row and never the same recording twice running */
let mk_=[],ml_=0;function mortar(){let k=Math.random()<.5?0:1;if(mk_.length>2&&mk_.every(q=>q===mk_[0]))k=1-mk_[0];mk_=[...mk_.slice(-2),k];let i;do i=1+k*5+(Math.random()*5|0);while(i===ml_);return ml_=i}
export function boom(big=0,far=.3,pan=0,at3=null){tape.add('boom',[big,far,pan,at3]);if(!C||muted)return;const t0=C.currentTime+far;for(let j=0;j<(big?2:1);j++){const q=PK['mortar'+mortar()];if(!q)return;const at=t0+j*(.045+Math.random()*.06),g=(big?.70:at3?.62:.50)*(.8+Math.random()*.35),r=.93+Math.random()*.13,p=big?(j?.45:-.45):pan;
  C.decodeAudioData(q.slice(0),b=>{const s=C.createBufferSource(),G=C.createGain();s.buffer=b;s.playbackRate.value=r;G.gain.value=g;/* where it stands around you, in front or behind too */let to=null;if(at3){to=C.createPanner();to.panningModel='HRTF';to.distanceModel='inverse';to.refDistance=110;to.rolloffFactor=.55;const w=[at3[0],at3[1],at3[2]];if(to.positionX){to.positionX.value=w[0];to.positionY.value=w[1];to.positionZ.value=w[2]}else to.setPosition(...w)}s.connect(G).connect(to||side_(p*.8)).connect(out);s.start(Math.max(at,C.currentTime))},()=>{})}}
/* the shells breaking up high: a couple of dozen tiny ticks, far under the crowd */
export function crackle(far=.35,pan=0){tape.add('crackle',[far,pan]);if(!C)return;const n=C.currentTime+far,F=C.createBiquadFilter(),P=C.createStereoPanner?C.createStereoPanner():C.createGain();F.type='bandpass';F.frequency.value=2300;F.Q.value=.8;if(P.pan)P.pan.value=Math.max(-.8,Math.min(.8,pan));F.connect(P).connect(out);
  for(let i=0;i<22;i++){const a=n+Math.pow(Math.random(),.8)*1.1,s=C.createBufferSource(),G=C.createGain(),g=.045*(1-(a-n)/1.5)*(.4+Math.random()*.6);s.buffer=N;G.gain.setValueAtTime(g,a);G.gain.exponentialRampToValueAtTime(.0006,a+.035);s.connect(G).connect(F);s.start(a,Math.random()*1.8,.04)}}
export function whistle(){tape.add('whistle',[]);if(!C)return;const n=C.currentTime;for(const f of[2350,2490]){const o=C.createOscillator(),G=C.createGain(),v=C.createOscillator(),vg=C.createGain();o.type='triangle';o.frequency.value=f;v.frequency.value=38;vg.gain.value=70;v.connect(vg).connect(o.frequency);G.gain.setValueAtTime(0,n);G.gain.linearRampToValueAtTime(.05,n+.02);G.gain.setValueAtTime(.05,n+.38);G.gain.linearRampToValueAtTime(0,n+.45);o.connect(G).connect(out);o.start();v.start();o.stop(n+.5);v.stop(n+.5)}}

/* the crowd as one voice: a rising 'ooh' on a deep ball, a groan on a mistake */
export function voice(kind){if(kind==='ooh')clip('ooh',.5);else if(kind==='aww')clip('ooh',.6,.8)}
/* the quarterback's cadence: two short shouts before the ball moves */
export function hut(at=0){tape.add('hut',[at]);if(!C||muted)return;const n=C.currentTime+at,o=C.createOscillator(),G=C.createGain(),A=C.createBiquadFilter(),B_=C.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(168,n);o.frequency.exponentialRampToValueAtTime(118,n+.17);A.type=B_.type='bandpass';A.frequency.value=690;A.Q.value=4;B_.frequency.value=1180;B_.Q.value=6;G.gain.setValueAtTime(0,n);G.gain.linearRampToValueAtTime(.55,n+.018);G.gain.setValueAtTime(.5,n+.10);G.gain.exponentialRampToValueAtTime(.001,n+.18);o.connect(A).connect(G);o.connect(B_).connect(G);G.connect(out);o.start(n);o.stop(n+.2);
  const s=C.createBufferSource(),F=C.createBiquadFilter(),H=C.createGain();s.buffer=N;F.type='highpass';F.frequency.value=2600;H.gain.setValueAtTime(0,n);H.gain.setValueAtTime(.05,n+.165);H.gain.exponentialRampToValueAtTime(.001,n+.21);s.connect(F).connect(H).connect(out);s.start(n,1,.25)}
/* cleats in turf, heavier when you are the one running */
export function foot(v,r=1){tape.add('foot',[v]);if(!C||v<.02||dry('grass',v*.8,0,0,r))return;const n=C.currentTime,s=C.createBufferSource(),F=C.createBiquadFilter(),H=C.createGain();s.buffer=B;F.type='lowpass';F.frequency.value=330+Math.random()*160;H.gain.setValueAtTime(v,n);H.gain.exponentialRampToValueAtTime(.001,n+.085);s.connect(F).connect(H).connect(out);s.start(n,Math.random()*3,.1)}

/* A real crowd, recorded, going off. Several takes are stacked so it sounds like a full stadium. It skips the compressor, so it is truly louder than everything else */
let raw=null,now_=null;const RB={};
/* the reactions stay packed. Only the next one of each kind is unpacked, a different one every time */
const SHOT={td:3,big:5,ooh:4,near:4,jeer:3},PK={},on_={},gone={};function next(k){let i=1+Math.random()*SHOT[k]|0;if(i===on_[k])i=1+i%SHOT[k];on_[k]=i;const q=PK[k+i];if(q)C.decodeAudioData(q.slice(0),b=>{RB[k]=b},()=>{})}
/* somebody in the front rows for a second or two: a clap, a shout */
let nearT=0;function near(){if(!C||C.state!=='running'||muted||!RB.near||!(swell>.15)||document.hidden||crowdLP.frequency.value<900||Math.random()>.10+Math.min(1,swell)*.32)return;const b=RB.near,t=C.currentTime,d=1.2+Math.random()*2.2,s=C.createBufferSource(),G=C.createGain(),g=.05+.10*Math.min(1.2,swell);s.buffer=b;s.playbackRate.value=.94+Math.random()*.12;G.gain.setValueAtTime(0,t);G.gain.linearRampToValueAtTime(g,t+.15);G.gain.setValueAtTime(g,t+d-.5);G.gain.linearRampToValueAtTime(0,t+d);s.connect(G).connect(side_(Math.random()*1.7-.85)).connect(crowdBus);s.start(t,Math.random()*Math.max(.01,b.duration-d-.2),d+.1);if(Math.random()<.12)next('near')}
const decode=()=>{if(raw&&C){const J=raw;raw=null;for(const k in J)if(/^(td|big|ooh|near|jeer|mortar)\d|^boo$/.test(k)){PK[k]=J[k];delete J[k]}for(const k in SHOT)next(k);clearInterval(nearT);nearT=setInterval(near,850);for(const k in J)C.decodeAudioData(J[k],q=>{RB[k]=q;if(k==='roar'){yell=roarLoop(q);yell.G.disconnect();wave=C.createGain();yell.G.connect(wave).connect(crowdBus);for(const[f,g]of[[.11,.09],[.29,.07]]){const o=C.createOscillator(),q=C.createGain();o.frequency.value=f;q.gain.value=g;o.connect(q).connect(wave.gain);o.start()}yell.G.gain.setTargetAtTime(yl(swell),C.currentTime,.3)}if(k==='murmur'||k==='lively')bed(q,k);if(k==='murmur'||k==='lively'||k==='roar')RB[k]=true},()=>{})}};
export function real(j){try{raw={};for(const k in j){const t=atob(j[k]),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);raw[k]=u.buffer}decode()}catch(e){console.error('crowd sound',e)}}
export const ready=()=>!!(RB.td&&RB.big&&RB.ooh&&yell&&talk);
/* the same stadium on its feet, for as long as the game wants it: the end is folded into the start so it never clicks */
function roarLoop(q){const sr=q.sampleRate,o=sr*.1|0,T=sr*1.4|0,n=q.length-o*2-T,b=C.createBuffer(2,n,sr);let e=0;for(let c=0;c<2;c++){const x=q.getChannelData(Math.min(c,q.numberOfChannels-1)),y=b.getChannelData(c);for(let i=0;i<n;i++){const k=i/T;y[i]=i<T?x[o+i]*Math.sin(k*1.5708)+x[o+i+n]*Math.cos(k*1.5708):x[o+i];e+=y[i]*y[i]}}e=Math.sqrt(e/n/2)||1;for(let c=0;c<2;c++){const y=b.getChannelData(c);for(let i=0;i<n;i++)y[i]*=.16/e}
  return loop(b,'highpass',90,.5,0)}
const clip=(k,g,rate=1,again)=>{tape.add('clip',[k,g,rate]);if(!C||!RB[k])return null;const s=C.createBufferSource(),G=C.createGain();s.buffer=again&&gone[k]||RB[k];if(!again){gone[k]=RB[k];if(SHOT[k])next(k)}s.playbackRate.value=rate;G.gain.value=g;s.connect(G).connect(crowdBus);s.start(C.currentTime);return G};
const hush=(t=.2)=>{if(now_&&C)now_.gain.setTargetAtTime(0,C.currentTime,t);now_=null};
export function erupt(v=1){if(!C)return;if(away_){level(.30,.15);clip('ooh',.55,.8);now_=clip('big',.10);return}storm(v)}
export function storm(v=1){if(!C)return;level(1.1+v,.08);hush();now_=clip('td',.25+v*.95);yell?.G.gain.setTargetAtTime(yl(.95),C.currentTime+11,3)}
/* a big play: the place jumps, then settles */
export const burst2=v=>{hush();now_=clip('big',v)};
let last_=-9;export function burst(v=.6){if(!C||away_||C.currentTime-last_<2.5)return;last_=C.currentTime;hush();now_=clip('big',v,.96+Math.random()*.08)}
// their defense got off the field: the loudest a road game gets
export const stand=(v=1)=>{if(!C)return;popT=C.currentTime;level(1.5+.3*v,.08);burst2(.65+.35*v);setTimeout(()=>{if(swell>1.3)level(1.05,1.2)},2600)};
export const calm=()=>hush(.9);
/* only for the visitors, and only when they run out: his wish. Nowhere else */
export function boo(v=1){if(!C)return;hush(.3);const go=()=>{now_=clip('boo',v);RB.boo=gone.boo=null};if(PK.boo)C.decodeAudioData(PK.boo.slice(0),b=>{RB.boo=b;go()},()=>{});setTimeout(()=>clip('jeer',v*.8),2600)}
/* the horn */
export function horn(){if(!C||muted)return;const n=C.currentTime+.25;for(const f of[233,294,349]){const o=C.createOscillator(),F=C.createBiquadFilter(),G=C.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f*.94,n);o.frequency.linearRampToValueAtTime(f,n+.09);F.type='lowpass';F.frequency.value=2100;G.gain.setValueAtTime(0,n);G.gain.linearRampToValueAtTime(.085,n+.05);G.gain.setValueAtTime(.085,n+1.7);G.gain.linearRampToValueAtTime(0,n+2.0);o.connect(F).connect(G).connect(out.master);o.start(n);o.stop(n+2.05)}}
const side_=(q)=>{const p=C.createStereoPanner?C.createStereoPanner():C.createGain();if(p.pan)p.pan.value=Math.max(-.85,Math.min(.85,q||0));return p};
/* men's voices. Each word is a path through vowel shapes, with its own pitch and rasp. v: how near, pan: which side */
const WORDS={ball:[[0,480,900],[.10,640,980],[.24,430,820]],go:[[0,420,1100],[.10,480,880],[.26,340,760]],hey:[[0,560,1750],[.12,480,1950],[.22,360,2150]],watch:[[0,340,760],[.09,720,1120],[.20,520,1650]],here:[[0,380,2050],[.12,420,1800],[.26,500,1450]],yeah:[[0,420,1900],[.12,720,1450],[.34,660,1250]],lets:[[0,540,1700],[.10,520,1500],[.18,420,950],[.40,440,850]],mike:[[0,700,1150],[.14,420,1950],[.20,340,1900]],oof:[[0,430,860],[.09,520,950],[.2,360,780]],ugh:[[0,560,1150],[.08,600,1200],[.24,430,1000]]};
export function say(w,v=1,pan=0,f0=0,at=0){tape.add('say',[w,v,pan,f0,at]);const P=WORDS[w];if(!C||muted||!(v>=.015)||!P)return;const n=C.currentTime+Math.max(0,at),st=.88+Math.random()*.3,d=(P[P.length-1][0]+.07)*st,g0=w==='oof'||w==='ugh',f=f0||(g0?88+Math.random()*34:150+Math.random()*75),o=C.createOscillator(),o2=C.createOscillator(),ns=C.createBufferSource(),ng=C.createGain(),G=C.createGain(),src=C.createGain();
  o.type=o2.type='sawtooth';for(const[q,k]of[[o,1],[o2,1.013]]){q.frequency.setValueAtTime(f*k*(g0?1.25:.9),n);q.frequency.linearRampToValueAtTime(f*k*(g0?1:1.14),n+d*.3);q.frequency.linearRampToValueAtTime(f*k*.74,n+d)}ns.buffer=N;ng.gain.value=g0?.5:.16;src.gain.value=.5;o.connect(src);o2.connect(src);ns.connect(ng).connect(src);
  for(const[i,q]of[[1,5],[2,8]]){const F=C.createBiquadFilter();F.type='bandpass';F.Q.value=q;F.frequency.setValueAtTime(P[0][i],n);for(const s of P)F.frequency.linearRampToValueAtTime(s[i],n+s[0]*st+.005);src.connect(F).connect(G)}
  const D=C.createBiquadFilter(),dg=C.createGain();D.type='bandpass';D.frequency.value=2600;D.Q.value=4;dg.gain.value=.35;src.connect(D).connect(dg).connect(G);
  const a=v*(g0?1.5:1.1);G.gain.setValueAtTime(0,n);G.gain.linearRampToValueAtTime(a,n+.022);G.gain.setValueAtTime(a*.9,n+d*.6);G.gain.exponentialRampToValueAtTime(.001,n+d);G.connect(side_(pan)).connect(out);o.start(n);o2.start(n);ns.start(n,Math.random()*2);for(const x of[o,o2,ns])x.stop(n+d+.02)}
/* breath inside your own helmet */
export function breath(v,inn){if(!C||muted||!(v>=.01))return;const n=C.currentTime,d=inn?.34:.42,s=C.createBufferSource(),F=C.createBiquadFilter(),G=C.createGain();s.buffer=N;F.type='bandpass';F.frequency.setValueAtTime(inn?1500:900,n);F.frequency.linearRampToValueAtTime(inn?2300:560,n+d);F.Q.value=1.1;G.gain.setValueAtTime(0,n);G.gain.linearRampToValueAtTime(v,n+d*.4);G.gain.linearRampToValueAtTime(0,n+d);s.connect(F).connect(G).connect(out);s.start(n,Math.random()*2);s.stop(n+d+.02)}
/* sharp sounds: hands on a ball, a helmet, hands clapped together */
export function smack(v,f=1500,pan=0,at=0,d=.045,r=1){tape.add('smack',[v,f,pan,at,d]);if(!C||muted||!(v>=.01)||d>=.07&&dry('pad',v*.8,pan,at,r))return;f*=r;d/=r;const n=C.currentTime+Math.max(0,at),s=C.createBufferSource(),F=C.createBiquadFilter(),G=C.createGain();s.buffer=N;F.type='bandpass';F.frequency.value=f;F.Q.value=1.3;G.gain.setValueAtTime(v*2.2,n);G.gain.exponentialRampToValueAtTime(.001,n+d);s.connect(F).connect(G).connect(side_(pan)).connect(out);s.start(n,Math.random()*2);s.stop(n+d+.02)}

/* a short, sharp pop from the stands: up fast, gone in a second or two. Louder for bigger moments */
let popT=-9;export function pop(v=.6){if(!C||C.currentTime-popT<1.1)return;popT=C.currentTime;roar(clampV(.55+v*.8),.05);if(!away_&&v>.45){const t=last_;last_=-9;burst(v*.95);if(last_===-9)last_=t}setTimeout(()=>level(.42+v*.25,.9),750)}
const clampV=x=>Math.min(1.3,x);
