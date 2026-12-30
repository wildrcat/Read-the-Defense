// Everything you hear that is a performance: the stadium announcer, the coach in your helmet, the band, and the men on the field using words.
// Each sound comes from a real place. Clips stay compressed and are unpacked the moment they are needed, so they cost a phone almost nothing.
import {VN} from './venue.js';
import * as A from './audio.js';
import {OPP} from './sim.js';
const J={},cache=new Map();let B=null,on=true,away=false;
export const enable=v=>{on=v;if(!v){paStop();stopMusic(.2);coachStop()}};
export const has=n=>!!J[n];
export async function load(){for(const f of['show_a.json','show_b.json','show_c.json',...(VN.show?[VN.show]:[])])try{Object.assign(J,await(await fetch('a/'+f)).json())}catch(e){console.warn('sound pack',f,e)}}
/* sounds only a road game needs are fetched the first time there is one */
const got=new Map();export const need=f=>{if(!got.has(f))got.set(f,fetch('a/'+f).then(r=>r.json()).then(j=>Object.assign(J,j)).catch(e=>{got.delete(f);console.warn('sound pack',f,e)}));return got.get(f)};
async function buf(n){const C=A.bus().C;if(!C||!J[n])return null;let p=cache.get(n);if(p){cache.delete(n);cache.set(n,p);return p}const t=atob(J[n]),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);p=C.decodeAudioData(u.buffer).catch(()=>null);cache.set(n,p);if(cache.size>36)cache.delete(cache.keys().next().value);return p}
const node=(C,k,v,to)=>{const n=C['create'+k]();for(const q in v)n[q]&&typeof n[q]==='object'&&'value'in n[q]?n[q].value=v[q]:n[q]=v[q];if(to)n.connect(to);return n};
const pan3=(C,[x,y,z],to,far)=>{const p=C.createPanner();p.panningModel=far?'HRTF':'equalpower';p.distanceModel='inverse';p.refDistance=far?1:3.2;p.rolloffFactor=far?0:1.05;if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z);p.connect(to);return p};
function buses(){const{C,out,master}=A.bus();if(!C)return null;if(B)return B;
  // the bowl: a slap off the far stand, then a long loose tail
  const sr=C.sampleRate,n=sr*2.1|0,ir=C.createBuffer(2,n,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<n;i++){const t=i/sr;l+=.34*(Math.random()*2-1-l);d[i]=t<.04?0:l*Math.exp(-t*2.9)}for(const[t,g]of[[.13,3],[.29,1.7],[.45,.9]])d[(t+c*.011)*sr|0]+=g}
  const verb=node(C,'Convolver',{buffer:ir}),wet=node(C,'Gain',{gain:.55},master);verb.connect(wet);
  const pa=C.createGain(),hp=node(C,'BiquadFilter',{type:'highpass',frequency:230}),pk=node(C,'BiquadFilter',{type:'peaking',frequency:2100,Q:.8,gain:5}),lp=node(C,'BiquadFilter',{type:'lowpass',frequency:5200});pa.connect(hp).connect(pk).connect(lp);lp.connect(verb);
  // the speakers hang at both ends of the bowl
  for(const[z,g]of[[-108,.62],[20,.34]]){const G=node(C,'Gain',{gain:g});lp.connect(G);G.connect(pan3(C,[0,26,z],master,true))}
  const mu=C.createGain(),md=node(C,'Gain',{gain:1.45});mu.connect(md);md.connect(pan3(C,[44,14,-96],master,true));const ms=node(C,'Gain',{gain:.5},master);mu.connect(ms);
  // the helmet radio: narrow, crunchy, right inside your ear
  const co=C.createGain(),h2=node(C,'BiquadFilter',{type:'highpass',frequency:520,Q:.9}),l2=node(C,'BiquadFilter',{type:'lowpass',frequency:2900,Q:.9}),ws=C.createWaveShaper(),cv=new Float32Array(257);for(let i=0;i<257;i++){const x=i/128-1;cv[i]=Math.tanh(x*4.2)*.8}ws.curve=cv;const cg=node(C,'Gain',{gain:.62},master);co.connect(h2).connect(ws).connect(l2).connect(cg);
  return B={C,out,master,pa,mu,md,co,verb}}
// where your head is, and which way it points
export function listen(e){const C=A.bus().C;if(!C)return;const L=C.listener,f=[-e[8],-e[9],-e[10]];if(!f.every(Number.isFinite)||!Number.isFinite(e[12]))return;if(L.positionX){const t=C.currentTime,s=(p,v)=>p.setTargetAtTime(v,t,.02);s(L.positionX,e[12]);s(L.positionY,e[13]);s(L.positionZ,e[14]);s(L.forwardX,f[0]);s(L.forwardY,f[1]);s(L.forwardZ,f[2]);s(L.upX,e[4]);s(L.upY,e[5]);s(L.upZ,e[6])}else{L.setPosition(e[12],e[13],e[14]);L.setOrientation(...f,e[4],e[5],e[6])}}
/* one clip */
async function clip(n,{to,g=1,rate=1,at=0,pos=null,far=false}={}){if(!to)A.tape.add('x',[n,{g,rate,pos,far}]);const b=await buf(n),S=buses();if(!b||!S)return null;const s=node(S.C,'BufferSource',{buffer:b,playbackRate:rate}),G=node(S.C,'Gain',{gain:g});s.connect(G);G.connect(pos?pan3(S.C,pos,to||S.out,far):to||S.out);const t=Math.max(S.C.currentTime,at);s.start(t);return{s,G,end:t+b.duration/rate}}
A.tape.x=(n,o)=>{if(on)clip(n,o)};
const kill=(h,t=.12)=>{if(!h)return;const C=A.bus().C;try{h.G.gain.setTargetAtTime(0,C.currentTime,t/3);h.s.stop(C.currentTime+t*2)}catch(e){}};
/* announcer: a queue of lines. A newer event replaces whatever has not been said yet */
let paId=0,paNow=null;export let paBusy=false;
export function paStop(){paId++;kill(paNow,.25);paNow=null;paBusy=false;A.duck(1);if(B)B.md.gain.setTargetAtTime(1.45,B.C.currentTime,.3)}
export async function pa(list,delay=0){if(!on)return;list=list.filter(n=>n&&J[n]);if(!list.length)return;paStop();const id=paId;await wait(delay);if(id!==paId||!on)return;const S=buses();if(!S)return;paBusy=true;A.duck(.55);S.md.gain.setTargetAtTime(.55,S.C.currentTime,.15);
  for(const n of list){const h=await clip(n,{to:S.pa,g:1.35});if(!h)continue;if(id!==paId){kill(h);return}paNow=h;await wait(h.end-S.C.currentTime+.10);if(id!==paId)return}
  paBusy=false;A.duck(1);S.md.gain.setTargetAtTime(1.45,S.C.currentTime,.5)}
const wait=s=>new Promise(r=>setTimeout(r,Math.max(0,s*1000)));
/* band */
let mus=null,muId=0;export async function music(n,{g=1,delay=0,at=0}={}){if(!on||!J[n])return;stopMusic(.4);const id=muId;await wait(delay);if(id!==muId||!on)return;const S=buses();if(!S)return;const h=await clip(n,{to:S.mu,g});if(id!==muId){kill(h);return}mus=h}
export function stopMusic(t=.5){muId++;hype.stop(t);kill(mus,t);mus=null}
export const playing=()=>!!mus&&A.bus().C&&mus.end>A.bus().C.currentTime;
/* coach */
let coId=0,coNow=null;export function coachStop(){coId++;kill(coNow,.05);coNow=null}
export async function coach(list,delay=0){if(!on)return;coachStop();const id=coId;await wait(delay);if(id!==coId)return;const S=buses();if(!S||!J.radio_on)return;await clip('radio_on',{to:S.master,g:.5});await wait(.12);
  for(const n of list){if(!J[n])continue;const h=await clip(n,{to:S.co,g:1});if(!h)continue;if(id!==coId){kill(h);return}coNow=h;await wait(h.end-S.C.currentTime+.05);if(id!==coId)return}
  clip('radio_off',{to:S.master,g:.5})}
/* men on the field, in words, from where they stand */
const near_={};export async function shout(kind,p,g=1,at=0){if(!on)return false;if(Math.random()>.2)return true;/* players talk a fifth as often as they are asked to */const C=A.bus().C;if(!C||!p)return false;const v='d'+(1+((p.vn??(p.vn=Math.random()*3|0))%3)),n=v+'_'+kind;if(!J[n])return false;const t=C.currentTime+at;if(t-(near_[n]||-9)<1.6)return true;near_[n]=t;clip(n,{pos:[p.x,1.7,p.z],g:g*1.7,rate:p.vr||(p.vr=.94+Math.random()*.14),at:t});return true}
let cad=null;export async function cadence(quiet){cadStop();const n='q_cad'+(1+(Math.random()*3|0));if(on)cad=await clip(n,{g:quiet?.45:.85})}
export const cadStop=()=>{kill(cad,.04);cad=null};
export const one=(n,g=1,o={})=>{if(on&&J[n])return clip(n,{g,...o})};
/* home or road */
export const setAway=v=>{away=v;A.setAway(v)};export const isAway=()=>away;
export const opp=n=>'o'+OPP.indexOf(n);
export const pick=a=>a[Math.random()*a.length|0];
// down and distance, the way it is read out
export const dn=G=>G.down<2?null:'d'+G.down+'_'+(G.yl+G.togo>=100?'g':Math.min(25,Math.max(1,Math.round(G.togo))));
export const gain=y=>y>0?(y>60?'big':'g'+y):y<0?'l'+Math.min(20,-y):'nog';

/* Coming out of the huddle on the road. The song winds up while the play is being picked, muffled, as if through the wall of the stadium, and the loud part lands as the huddle breaks. It is cut dead when everybody is set.
   Until he adds a song, the home side's drumline does it. A player can also use a song file of his own: only the few seconds around the loud part are kept, on his own phone, and nothing is ever sent anywhere */
const DB=()=>new Promise((y,n)=>{const q=indexedDB.open('rtd-song',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>y(q.result);q.onerror=()=>n(q.error)});
const store=async(m,f)=>{const d=await DB();try{return await new Promise((y,n)=>{const t=d.transaction('s',m),q=f(t.objectStore('s'));t.oncomplete=()=>y(q.result);t.onerror=t.onabort=()=>n(t.error)})}finally{d.close()}};
const LEAD=7,TAIL=16;let own=null,file=null;
/* where a song hits hardest: the loudest, punchiest stretch that comes straight after a quieter one, landed on the hit itself */
function findDrop(q){const sr=q.sampleRate,h=sr/50|0,x=q.getChannelData(0),y=q.numberOfChannels>1?q.getChannelData(1):x,n=x.length/h|0,E=new Float32Array(n),H=new Float32Array(n);let p=0;for(let i=0;i<n;i++){let e=0,d=0;for(let k=i*h;k<(i+1)*h;k+=2){const v=(x[k]+y[k])*.5,w=v-p;p=v;e+=v*v;d+=w*w}E[i]=e;H[i]=d}
  const pc=a=>[...a].sort((u,v)=>u-v)[n*.95|0]||1,pe=pc(E),ph=pc(H),C_=new Float32Array(n+1);for(let i=0;i<n;i++){E[i]=E[i]/pe+H[i]/ph;C_[i+1]=C_[i]+E[i]}
  let best=0,bs=-1;for(let i=150;i<n-300;i++){const a=(C_[i+300]-C_[i])/300,b=(C_[i]-C_[i-125])/125,on=Math.max(E[i],E[i+1],E[i+2])/((C_[i]-C_[i-6])/6+.05),s=a*Math.min(2.6,Math.max(.7,Math.sqrt((a+.05)/(b+.05))))*Math.pow(Math.min(3,Math.max(.5,on)),.35);if(s>bs){bs=s;best=i}}
  if(bs<0)return 0;const a=Math.max(0,best*h-(sr*.05|0)),z=Math.min(x.length,best*h+(sr*.15|0));let m=0;for(let i=a;i<z;i++)m=Math.max(m,Math.abs(x[i]));for(let i=a;i<z;i++)if(Math.abs(x[i])>m*.5)return Math.max(0,i/sr-.004);return best*h/sr}
const cutSong=async(b,at)=>{const C=A.bus().C;const q=await new Promise((y,n)=>{const p=C.decodeAudioData(b.slice(0),y,n);p?.catch?.(n)}),sr=q.sampleRate,d=Math.max(0,Math.min(at??findDrop(q),q.duration-2)),a=Math.max(0,d-LEAD),n=Math.max(1,Math.floor((Math.min(q.duration,d+TAIL)-a)*sr)),ch=Math.min(2,q.numberOfChannels),o=[];let pk=0,e=0;for(let c=0;c<ch;c++){const x=q.getChannelData(c).slice(a*sr|0,(a*sr|0)+n);for(const v of x){pk=Math.max(pk,Math.abs(v));e+=v*v}o.push(x)}
  return{sr,ch:o,lead:d-a,at:d,len:q.duration,g:Math.min(1/(pk||1),.30/(Math.sqrt(e/n/ch)||1))}};
export const song={get on(){return!!own&&own.use},get has(){return!!own},get name(){return own?own.name:''},get at(){return own?own.at:0},
  async load(){try{const v=await store('readonly',s=>s.get('song'));if(v&&!own)own=v}catch(e){}},
  async pick(f){A.audioOn();file=await f.arrayBuffer();own={...await cutSong(file),name:f.name.replace(/\.[a-z0-9]+$/i,'').slice(0,40),use:true};own.buf=null;await keep()},
  async move(d){if(!own)return;A.audioOn();if(!file)try{file=await store('readonly',s=>s.get('file'))}catch(e){}if(!file)return;const at=Math.max(0,Math.min(own.len-2,own.at+d)),o=own;own={...await cutSong(file,at),name:o.name,use:o.use};await keep()},
  async use(v){if(!own)return;own.use=v;await keep()},
  test(){A.audioOn();stopMusic(.05);hype.drop(true)}};
const keep=async()=>{const o={...own};delete o.buf;try{await store('readwrite',s=>{if(file)s.put(file,'file');return s.put(o,'song')});return true}catch(e){return false}};
let hy=null,hid=0;const MP3=.0;
async function hypeTrack(){const C=A.bus().C;if(!C)return null;if(song.on){if(!own.buf){const b=C.createBuffer(own.ch.length,own.ch[0].length,own.sr);own.ch.forEach((x,i)=>b.copyToChannel(x,i));own.buf=b}return{b:own.buf,d:own.lead,g:own.g}}const b=await buf('third');return b&&{b,d:0,g:.8}}
export const SONGS=[['band','Drumline']];
export const hype={kind:'band',
  get on(){return!!hy},
  async start(from,open){const id=++hid,k=await hypeTrack(),S=buses();if(!k||!S||id!==hid||!on||!open&&k.d<.5)return;hype.stop(.05,true);const s=node(S.C,'BufferSource',{buffer:k.b}),F=node(S.C,'BiquadFilter',{type:'lowpass',frequency:open?18000:520}),G=node(S.C,'Gain',{gain:open?k.g*1.5:k.g*.75});s.connect(F).connect(G).connect(S.mu);if(!open&&k.d>.5){s.loop=true;s.loopStart=0;s.loopEnd=k.d}s.start(S.C.currentTime+.01,open?k.d:0);hy={s,G,F,open}},
  build(){return hype.start(0,false)},drop(t){return hype.start(0,true,t)},
  stop(t=.06,own_){if(!own_)hid++;const h=hy;hy=null;if(h)kill(h,t)}};
