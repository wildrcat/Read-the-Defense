// Everything you hear that is a performance: the stadium announcer, the coach in your helmet, the band, and the men on the field using words.
// Each sound comes from a real place. Clips stay compressed and are unpacked the moment they are needed, so they cost a phone almost nothing.
import {VN,US} from './venue.js';
import * as A from './audio.js';
import {OPP} from './sim.js';
/* Who reads the game in each building. Three buildings have no announcer of their own yet: one of the others stands in and only says lines without a team name */
const HOST=VN.host||VN.id,PA={summit:'summit',highland:'highland',prairie:'prairie',flatiron:'flatiron',bayou:'summit',brazos:'highland',frontier:'summit'}[HOST]||'summit',NAMED=PA===HOST;
const J={},cache=new Map();let B=null,on=true,away=false;
export const enable=v=>{on=v;if(!v){paStop();stopMusic(.2);coachStop()}};
export const has=n=>!!J[n];
export async function load(){for(const f of['show_a.json','v_field.json','v_'+PA+'.json',...(VN.show?[VN.show]:[])])try{Object.assign(J,await(await fetch('a/'+f)).json())}catch(e){console.warn('sound pack',f,e)}}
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
  // the band is heard from its own section of the stand, with a little of it coming back off the bowl. Your own songs come over the stadium speakers
  const mu=C.createGain(),md=node(C,'Gain',{gain:1.9}),mp=pan3(C,[0,10,-60],master,true);mp.refDistance=70;mp.rolloffFactor=.55;mu.connect(md);md.connect(mp);md.connect(node(C,'Gain',{gain:.10},master));md.connect(node(C,'Gain',{gain:.16},verb));
  const sp=C.createGain(),sm=node(C,'Gain',{gain:1.0});sp.connect(sm);sm.connect(pan3(C,[44,14,-96],master,true));sp.connect(node(C,'Gain',{gain:.30},master));sp.connect(node(C,'Gain',{gain:.62},verb));
  // the far stand answers, then the near one, duller each time around
  {const d1=node(C,'Delay',{delayTime:.23}),d2=node(C,'Delay',{delayTime:.37}),f=node(C,'BiquadFilter',{type:'lowpass',frequency:2300}),h=node(C,'BiquadFilter',{type:'highpass',frequency:170}),fb=node(C,'Gain',{gain:.40});sp.connect(h).connect(f).connect(d1);d1.connect(d2);d2.connect(fb).connect(f);d1.connect(node(C,'Gain',{gain:.42},pan3(C,[-70,16,40],master,true)));d2.connect(node(C,'Gain',{gain:.34},pan3(C,[70,16,-60],master,true)))}
  // the helmet radio: narrow, crunchy, right inside your ear
  const co=C.createGain(),h2=node(C,'BiquadFilter',{type:'highpass',frequency:520,Q:.9}),l2=node(C,'BiquadFilter',{type:'lowpass',frequency:2900,Q:.9}),ws=C.createWaveShaper(),cv=new Float32Array(257);for(let i=0;i<257;i++){const x=i/128-1;cv[i]=Math.tanh(x*4.2)*.8}ws.curve=cv;const cg=node(C,'Gain',{gain:.62},master);co.connect(h2).connect(ws).connect(l2).connect(cg);
  return B={C,out,master,pa,mu,md,mp,sp,sm,co,verb}}
// where your head is, and which way it points
export function listen(e,b){const C=A.bus().C;if(!C)return;if(b&&B){const p=B.mp;if(p.positionX){if(B.bz!==b[2]||B.bx!==b[0]){p.positionX.value=B.bx=b[0];p.positionY.value=b[1];p.positionZ.value=B.bz=b[2]}}else p.setPosition(...b)}const L=C.listener,f=[-e[8],-e[9],-e[10]];if(!f.every(Number.isFinite)||!Number.isFinite(e[12]))return;if(L.positionX){const t=C.currentTime,s=(p,v)=>p.setTargetAtTime(v,t,.02);s(L.positionX,e[12]);s(L.positionY,e[13]);s(L.positionZ,e[14]);s(L.forwardX,f[0]);s(L.forwardY,f[1]);s(L.forwardZ,f[2]);s(L.upX,e[4]);s(L.upY,e[5]);s(L.upZ,e[6])}else{L.setPosition(e[12],e[13],e[14]);L.setOrientation(...f,e[4],e[5],e[6])}}
/* one clip */
async function clip(n,{to,g=1,rate=1,at=0,pos=null,far=false}={}){if(!to)A.tape.add('x',[n,{g,rate,pos,far}]);const b=await buf(n),S=buses();if(!b||!S)return null;const s=node(S.C,'BufferSource',{buffer:b,playbackRate:rate}),G=node(S.C,'Gain',{gain:g});s.connect(G);G.connect(pos?pan3(S.C,pos,to||S.out,far):to||S.out);const t=Math.max(S.C.currentTime,at);s.start(t);return{s,G,end:t+b.duration/rate}}
A.tape.x=(n,o)=>{if(on)clip(n,o)};
const kill=(h,t=.12)=>{if(!h)return;const C=A.bus().C;try{h.G.gain.setTargetAtTime(0,C.currentTime,t/3);h.s.stop(C.currentTime+t*2)}catch(e){}};
/* announcer: a queue of lines. A newer event replaces whatever has not been said yet */
let paId=0,paNow=null;export let paBusy=false;
// band and songs step back while the announcer talks
const level=(k,t)=>{if(B)for(const[g,v]of[[B.md,1.9],[B.sm,1.0]])g.gain.setTargetAtTime(v*k,B.C.currentTime,t)};
export function paStop(){paId++;kill(paNow,.25);paNow=null;paBusy=false;A.duck(1);if(B)level(1,.3)}
/* the call the game asks for, and the recordings that say it here. Home or road, whose building it is, and whether this voice knows the names */
const TWO=/^(pc\d+|in\d+|inc|nog|rb)$/,PLAIN={fd1:'n_fd',fd2:'n_fd',fd3:'fda',tdq:'n_td',tda:'n_td',hi1:'n_hi',hi2:'n_hi2',win:'n_win',stop:'n_stop',punt:'',h_ball:'n_stop',h_fg:'fgy'};
export function lines(n){if(!n)return[];if(n==='rb1'||n==='rb2')n='rb';if(n==='scr')n='run';const o=/^o(-?\d+)_(\w+)$/.exec(n),mine=(US.road||HOST)==='summit';
  if(o){/* the other team. Without a number it is the team that lives here */if(o[2]==='hi')n='hi1';else if(+o[1]<0)n=away?{TD:'tda',td:'tda',fg:'h_fg',ball:'h_ball'}[o[2]]||'':{TD:'vt',td:'vt',fg:'vf',ball:'vb'}[o[2]]||'';else n='o'+o[1]+'_'+(o[2]==='td'?'TD':o[2]);if(o[2]==='hi'&&+o[1]>=0)return[]}
  else if(away)n=/^td(\d+|[aqr])$/.test(n)?mine?'oS_td':'vt':/^fd[a123]$/.test(n)?mine?'fdS':'fda':{punt:mine?'puntS':'vp',his:mine?'his':'hisv',stop:'',win:'lose'}[n]??n;
  else if(US.road)n=/^td(\d+|[aqr])$/.test(n)?'vt':{fd1:'fda',fd2:'fda',fd3:'fda',punt:'vp',win:'lose',stop:'vb',hi2:'hi3'}[n]??n;
  if(!NAMED||VN.host&&n==='hi1'){const t=/^td(\d+)$/.exec(n);if(t)return['n_td','n_'+t[1]].filter(k=>J[k]);n=n in PLAIN?PLAIN[n]:n}
  if(TWO.test(n)&&J[n+'b']&&Math.random()<.45)n+='b';return J[n]?[n]:[]}
export async function pa(list,delay=0,keep=0){if(!on)return;list=list.flatMap(lines);if(!list.length)return;paStop();const id=paId;await wait(delay);if(id!==paId||!on)return;const S=buses();if(!S)return;paBusy=true;A.duck(.55);level(keep||(hy?.66:.379),.15);
  for(const n of list){const h=await clip(n,{to:S.pa,g:1.35});if(!h)continue;if(id!==paId){kill(h);return}paNow=h;A.tape.add('pa',[n,1.35]);await wait(h.end-S.C.currentTime+.10);if(id!==paId)return}
  paBusy=false;A.duck(1);level(1,.5)}
const wait=s=>new Promise(r=>setTimeout(r,Math.max(0,s*1000)));
/* band */
/* one piece, or a list of them: the next one starts when the last one is done, until somebody stops the band */
let mus=null,muId=0;export async function music(n,{g=1,delay=0,then}={}){let Q=[n].flat().filter(k=>J[k]);if(then&&songFor(then))Q=Q.slice(0,1);else then=null;if(!on||!Q.length)return;stopMusic(.4);const id=muId;await wait(delay);const S=buses();if(!S)return;
  for(const k of Q){if(id!==muId||!on)return;const h=await clip(k,{to:S.mu,g});if(!h)continue;if(id!==muId){kill(h);return}mus=h;A.tape.add('mu',[k,g]);await wait(h.end-S.C.currentTime-.25)}if(then&&id===muId&&on)track(0,then)}
/* what a home band plays at a team trying to hear its own quarterback. Every building has its third down piece, the others come round without repeating until all have been heard */
const SIG={summit:'mars',prairie:'dies',highland:'toc',bayou:'verdi',brazos:'rise',flatiron:'king',frontier:'valk'}[VN.id]||'dies',TUNES=['dies','mars','king','toc','fate','valk','rise','verdi','creep','stomp','push','jam1','jam2'].filter(k=>k!==SIG),DR=['cad1','cad2','cad3','cad4','cad5'];
const deck=A_=>{let D=[],l='';return()=>{if(!D.length){D=[...A_].sort(()=>Math.random()-.5);if(D[D.length-1]===l)D.reverse()}return l=D.pop()}},tune_=deck(TUNES),drum_=deck(DR);
export const band=(down,o={})=>music(down>=4?['siren',SIG,drum_()]:down===3?[SIG,'cad3',tune_()]:Math.random()<.6?[tune_(),drum_(),tune_()]:[drum_(),tune_(),drum_()],{g:down>=3?1.15:1,...o});
export const bandPack=()=>need('show_d.json');
/* your own band: short and bright when play stops, drums when your defense walks out */
const own_=deck(['fan1','fan2']);export const cheerUp=(o={})=>music([own_(),drum_()],{g:1,...o});export const march=(o={})=>music(drum_(),{g:.9,...o});
/* before the game and on the menus: the same band, warming up far away */
export const lobby=()=>music([...TUNES,SIG,...DR].filter(k=>k!=='verdi').sort(()=>Math.random()-.5),{g:.30});
export function stopMusic(t=.5){if(mus||hy)A.tape.add('mu0',[t]);muId++;hype.stop(t);kill(mus,t);mus=null}
export const playing=()=>!!mus&&A.bus().C&&mus.end>A.bus().C.currentTime;
/* coach */
let coId=0,coNow=null;export function coachStop(){coId++;kill(coNow,.05);coNow=null}
export async function coach(list,delay=0){if(!on)return;coachStop();const id=coId;await wait(delay);if(id!==coId)return;const S=buses();if(!S||!J.radio_on)return;await clip('radio_on',{to:S.master,g:.5});await wait(.12);
  for(const n of list){if(!J[n])continue;const h=await clip(n,{to:S.co,g:1});if(!h)continue;if(id!==coId){kill(h);return}coNow=h;await wait(h.end-S.C.currentTime+.05);if(id!==coId)return}
  clip('radio_off',{to:S.master,g:.5})}
/* men on the field, in words, from where they stand */
const near_={};
/* Offense talks in the voice of the man wearing that number, defense in one of four */
const OFF={ball:'get',go:'lets',here:'open'},DEF={ball:'get',go:'run',open:'here'};let dv=0;
export async function shout(kind,p,g=1,at=0){if(!on)return false;if(Math.random()>1/3)return true;/* players talk a third as often as they are asked to */const C=A.bus().C;if(!C||!p)return false;
  const v=p.df?'x_'+(p.xv??(p.xv=dv++%4)):'t_'+p.no,k=(p.df?DEF:OFF)[kind]||kind,o=[0,1].map(i=>v+'_'+k+i).filter(n=>J[n]);if(!o.length)return true;const t=C.currentTime+at;if(t-(near_[v]||-9)<2.4)return true;near_[v]=t;clip(pick(o),{pos:[p.x,1.7,p.z],g:g*1.7,at:t});return true}
export const one=(n,g=1,o={})=>{if(on&&J[n])return clip(n,{g,...o})};
/* somebody in the front rows has something to say to you. On the road it isn't nice. Rare, and never two at once */
/* one certain man, one certain line */
export const man=(p,k,g=1)=>{const n='t_'+p.no+'_'+k+'0';if(on&&J[n])clip(n,{pos:[p.x,.6,p.z],g:g*1.7})};
let fanT=-9;export function fan(kind,at=1.5,odds=.4){const C=A.bus().C;if(!on||!C||Math.random()>odds||C.currentTime-fanT<14)return;const o=Object.keys(J).filter(n=>n.startsWith((away?'f_':'o_')+kind)&&n!==fan.was);if(!o.length)return;fanT=C.currentTime;const n=fan.was=pick(o),x=Math.random()<.5?-1:1;clip(n,{pos:[x*30,3,(Math.random()-.5)*30],far:true,g:.62,at:C.currentTime+at})}
/* home or road */
export const setAway=v=>{away=v;if(v)bandPack();A.setAway(v)};export const isAway=()=>away;
export const opp=n=>'o'+OPP.indexOf(n);
export const pick=a=>a[Math.random()*a.length|0];
// down and distance, the way it is read out
export const dn=G=>G.down<2?null:'d'+G.down+'_'+(G.yl+G.togo>=100?'g':Math.min(25,Math.max(1,Math.round(G.togo))));
export const gain=y=>y>0?(y>40?'big':'g'+y):y<0?'l'+Math.min(15,-y):'nog';

/* Coming out of the huddle on the road. The song winds up while the play is being picked, muffled, as if through the wall of the stadium, and the loud part lands as the huddle breaks. It is cut dead when everybody is set.
   Until he adds a song, the home side's drumline does it. A player can also use a song file of his own: only the few seconds around the loud part are kept, on his own phone, and nothing is ever sent anywhere */
const DB=()=>new Promise((y,n)=>{const q=indexedDB.open('rtd-song',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>y(q.result);q.onerror=()=>n(q.error)});
const store=async(m,f)=>{const d=await DB();try{return await new Promise((y,n)=>{const t=d.transaction('s',m),q=f(t.objectStore('s'));t.oncomplete=()=>y(q.result);t.onerror=t.onabort=()=>n(t.error)})}finally{d.close()}};
const LEAD=7,TAIL=24,MOST=40;let L=[],use_=false,ed=0,nx=0; // his songs, whether they are on, the one shown in Settings, the one the stadium plays next
/* where a song hits hardest: the loudest, punchiest stretch that comes straight after a quieter one, landed on the hit itself */
function findDrop(q,near){const sr=q.sampleRate,h=sr/50|0,x=q.getChannelData(0),y=q.numberOfChannels>1?q.getChannelData(1):x,n=x.length/h|0,E=new Float32Array(n),H=new Float32Array(n);let p=0;for(let i=0;i<n;i++){let e=0,d=0;for(let k=i*h;k<(i+1)*h;k+=2){const v=(x[k]+y[k])*.5,w=v-p;p=v;e+=v*v;d+=w*w}E[i]=e;H[i]=d}
  const pc=a=>[...a].sort((u,v)=>u-v)[n*.95|0]||1,pe=pc(E),ph=pc(H),C_=new Float32Array(n+1);for(let i=0;i<n;i++){E[i]=E[i]/pe+H[i]/ph;C_[i+1]=C_[i]+E[i]}
  const lo=near==null?150:Math.max(0,(near-2.5)*50|0),hi=near==null?n-300:Math.min(n-300,(near+2.5)*50|0);let best=0,bs=-1;for(let i=lo;i<hi;i++){const a=(C_[i+300]-C_[i])/300,b=(C_[i]-C_[Math.max(0,i-125)])/125,on=Math.max(E[i],E[i+1],E[i+2])/((C_[i]-C_[Math.max(0,i-6)])/6+.05),s=a*Math.min(2.6,Math.max(.7,Math.sqrt((a+.05)/(b+.05))))*Math.pow(Math.min(3,Math.max(.5,on)),.35);if(s>bs){bs=s;best=i}}
  if(bs<0)return 0;const a=Math.max(0,best*h-(sr*.05|0)),z=Math.min(x.length,best*h+(sr*.15|0));let m=0;for(let i=a;i<z;i++)m=Math.max(m,Math.abs(x[i]));for(let i=a;i<z;i++)if(Math.abs(x[i])>m*.5)return Math.max(0,i/sr-.004);return best*h/sr}
const cutSong=async(b,at,near)=>{const C=A.bus().C;const q=await new Promise((y,n)=>{const p=C.decodeAudioData(b.slice(0),y,n);p?.catch?.(n)}),sr=q.sampleRate,d=Math.max(0,Math.min(at??findDrop(q,(near=typeof near==='function'?near(q.duration):near)!=null&&near<q.duration-10?near:null),q.duration-2)),a=Math.max(0,d-LEAD),n=Math.max(1,Math.floor((Math.min(q.duration,d+TAIL)-a)*sr)),ch=Math.min(2,q.numberOfChannels),o=[];let pk=0,e=0;for(let c=0;c<ch;c++){const x=q.getChannelData(c).slice(a*sr|0,(a*sr|0)+n);for(const v of x){pk=Math.max(pk,Math.abs(v));e+=v*v}o.push(x)}
  return{sr,ch:o,lead:d-a,at:d,len:q.duration,g:Math.min(1/(pk||1),.30/(Math.sqrt(e/n/ch)||1))}};
/* A list, so a game doesn't sound like one song over and over. Each keeps its few seconds and its file under its own name; the list itself is small */
const put=(k,v)=>store('readwrite',s=>s.put(v,k)),fetch_=k=>store('readonly',s=>s.get(k)),drop_=k=>store('readwrite',s=>s.delete(k));
const list_=()=>put('list',{v:2,use:use_,L:L.map(({id,name,at,when})=>({id,name,at,when}))});
const pack=c=>({...c,ch:c.ch.map(x=>Int16Array.from(x,v=>Math.max(-1,Math.min(1,v))*32767))});
const setCut=async(o,c)=>{const p=pack(c);o.at=c.at;o.cut=p;o.buf=null;await put('s'+o.id,p)};
export const song={get on(){return use_&&L.length>0},get has(){return L.length>0},get picked(){return use_&&L.length>0},get n(){return L.length},get i(){return ed},get name(){return L[ed]?.name||''},get at(){return L[ed]?.at||0},get when(){return L[ed]?.when||'any'},async setWhen(v){const o=L[ed];if(!o)return;o.when=v;try{await list_()}catch(e){}},
  async load(){try{const v=await fetch_('list');if(v){if(!L.length){/* web players were tried and taken out: only his own files count */L=v.L.filter(o=>!o.sc&&!o.yt);for(const o of L)if(!o.when||!v.v&&o.when===known(o.name)?.[1])o.when='any';use_=v.use&&L.length>0;if(L.length!==v.L.length||!v.v)list_().catch(()=>{});nx=Math.random()*L.length|0}return}
    // one song saved by an older version
    const o=await fetch_('song'),f=await fetch_('file');if(o&&!L.length){const e={id:Date.now().toString(36),name:o.name,at:o.at};await setCut(e,{sr:o.sr,ch:o.ch,lead:o.lead,at:o.at,len:o.len,g:o.g});if(f)await put('f'+e.id,f);L=[e];use_=!!o.use;await list_();await drop_('song');await drop_('file')}}catch(e){}},
  async pick(files){A.audioOn();let bad=0,ok=0;for(const f of files){if(L.length>=MOST)break;try{const b=await f.arrayBuffer(),K=known(f.name);let c=await cutSong(b,undefined,K&&K.length===3?K[2]:null);if(K&&K.length>3&&Math.abs(c.len-K[2])<2.5)c=await cutSong(b,K[3]);const e={id:Date.now().toString(36)+(Math.random()*1e4|0),name:f.name.replace(/\.[a-z0-9]+$/i,'').replace(/_+/g,' ').slice(0,40),at:c.at,when:'any'};try{await setCut(e,c);await put('f'+e.id,b)}catch(x){}L.push(e);ed=nx=L.length-1;ok++}catch(e){console.warn('song',e);bad++}}if(ok){use_=true;try{await list_()}catch(e){}}return{ok,bad}},
  async move(d){const o=L[ed];if(!o)return;A.audioOn();const f=await fetch_('f'+o.id).catch(()=>null),c=o.cut||await fetch_('s'+o.id);if(!f)return;await setCut(o,await cutSong(f,Math.max(0,Math.min(c.len-2,o.at+d))));await list_()},
  next(){if(L.length)ed=(ed+1)%L.length},
  async remove(){const o=L[ed];if(!o)return;stopMusic(.05);L.splice(ed,1);ed=Math.min(ed,Math.max(0,L.length-1));nx=L.length?nx%L.length:0;if(!L.length)use_=false;try{await drop_('s'+o.id);await drop_('f'+o.id);await list_()}catch(e){}},
  async use(v){use_=!!v;try{await list_()}catch(e){}},
  test(){if(!L.length)return hype.drop();A.audioOn();stopMusic(.05);nx=ed;hype.drop()}};
async function ready_(o){const C=A.bus().C;if(!C||!o)return null;if(!o.buf){const p=o.cut||await fetch_('s'+o.id).catch(()=>null);if(!p)return null;const b=C.createBuffer(p.ch.length,p.ch[0].length,p.sr);p.ch.forEach((x,i)=>{const y=b.getChannelData(i);for(let k=0;k<x.length;k++)y[k]=x[k]/32767});o.buf=b;o.k={d:p.lead,g:p.g};o.cut=null;for(const q of L)if(q!==o&&q!==L[(L.indexOf(o)+1)%L.length])q.buf=null}return{b:o.buf,id:o.id,...o.k}}
/* the stadium plays the next song from its loud part. False if there are none, so the band can take the moment */
export function track(delay=0,w,o){if(!on||!song.on||w&&!forRole(w))return false;stopMusic(.3);const id=muId;wait(delay).then(()=>{if(id===muId)hype.drop(w,o)});return true}
/* when a song plays. Known songs are put in their place, and at their loudest moment, by name; everything can be changed in Settings */
export const WHEN=[['any','All the right times'],['run','Only the run out'],['third','Only third down'],['q4','Only the 4th quarter'],['big','Only big plays']];
const KNOWN=[[/\bpower\b/,'run',102.4,25.2],[/\bbamba\b/,'third',185.9,33.5],[/\bfe ?i?n\b/,'big',209.6,29.85],[/\bdreams and nightmares\b/,'q4',234.5,163.2],/* the moment, and about where the good part is: from timed lyrics, the most replayed part of the official video, or a published breakdown. The exact spot is found by listening within two and a half seconds of it */[/\bsicko mode\b/,'third',61],[/\bturn down for what\b/,'third',18],[/\bsandstorm\b/,'third',30],[/\bfaneto\b/,'third',24],[/\btv off\b/,'third',124],[/\bknuck if you buck\b/,'third',0],[/\b(kernkraft|zombie nation)\b/,'third',138],[/\bbangarang\b/,'third',26],[/\bblack skinhead\b/,'run',4],[/\bx gon give it to ya\b/,'run',27],[/\bwe ready\b/,'run',8],[/\bbring em out\b/,'run',8],[/\ball i do is win\b/,'big',6],[/\bnot like us\b/,'big',74],[/\banimals\b/,'big',n=>n>240?113:67],[/\bhumble\b/,'big',7],[/\bante up\b/,'big',60],[/\btsunami\b/,'big',58],[/\bjump around\b/,'q4',56],[/\bswag surfin\b/,'q4',30],[/\bomen\b/,'q4',53],[/\blevels\b/,'any',23]],known=n=>KNOWN.find(k=>k[0].test(String(n).toLowerCase().replace(/!/g,'').replace(/[^a-z0-9]+/g,' ')));
/* a song set to "All the right times" plays at every one of them. It is played most at the moment it is known for, and joins the rotation for the rest; a song set to one moment stays there. The one heard least comes next, never the same one twice running */
const turn={};let last_=null;const best=o=>o.best||(o.best=known(o.name)?.[1]||'any'),heard=o=>o.n_??(o.n_=Math.random()*.9);
const forRole=w=>{if(!w)return L[nx%L.length];const F=L.filter(o=>!o.when||o.when==='any');let A;if(w==='mid'){A=F.filter(o=>best(o)!=='run');if(!A.length)A=F}else{const P=L.filter(o=>o.when===w||F.includes(o)&&best(o)===w),R=F.filter(o=>!P.includes(o)&&(best(o)!=='run'||F.length<2));A=P.length&&(w==='run'||w==='q4'||(turn[w]||0)%3!==2||!R.length)?P:R.length?R:F}
  if(A.length>1)A=A.filter(o=>o.id!==last_);return A.length?A.reduce((a,b)=>heard(b)<heard(a)?b:a):null};
export const songFor=w=>song.on&&!!forRole(w);
let hy=null,hid=0;const MP3=.0;
async function hypeTrack(open,w){const C=A.bus().C;if(!C)return null;if(song.on){const o=forRole(w),k=await ready_(o);if(k){if(open){o.n_=heard(o)+1;last_=o.id;if(w)turn[w]=(turn[w]||0)+1;else if(L.length>1)nx=(nx+1)%L.length}return k}}if(w&&w!=='big')return null;const b=await buf('third');return b&&{b,d:0,g:.8}}
/* a saved play brings its music back: the same piece, from the same second, and the announcer over it. It runs at normal speed even when the picture is slowed down */
let bgH=null,bgN=0;const bgEnd=(h,t)=>{if(!h)return;const n=A.bus().C.currentTime,g=h.G.gain,v=g.value;try{g.cancelScheduledValues(n);g.setValueAtTime(v,n);g.linearRampToValueAtTime(.0001,n+t);h.s.stop(n+t+.05)}catch(e){}};
A.tape.bg={get on(){return!!bgH},
  async start(kind,q,off=0){if(!on)return;const id=++bgN;bgEnd(bgH,.2);bgH=null;const S=buses();if(!S)return;let b,g,to,fade=.15;if(kind==='mu'){if(!J[q[0]])await bandPack();b=await buf(q[0]);g=q[1];to=S.mu}else{const o=q[0]?L.find(x=>x.id===q[0]):null;if(q[0]&&!o)return;b=q[0]?(await ready_(o))?.b:await buf('third');if(off<.3)fade=1.5;off+=q[1];g=q[2];to=S.sp}
    if(!b||id!==bgN||off>b.duration-.2)return;const C=S.C,t=C.currentTime+.01,s=node(C,'BufferSource',{buffer:b}),G=node(C,'Gain',{gain:0});s.connect(G).connect(to);G.gain.setValueAtTime(.0001,t);G.gain.linearRampToValueAtTime(g,t+fade);s.start(t,off);bgH={s,G}},
  cut(t=.3){bgN++;bgEnd(bgH,Math.max(.12,Math.min(1.5,t)));bgH=null},
  async pa(q){const S=buses();if(on&&S)clip(q[0],{to:S.pa,g:q[1]})}};
export const SONGS=[['band','Drumline']];
export const hype={kind:'band',
  get on(){return!!hy},
  /* it fades in over the last moment before the loud part, so the hit itself lands at full volume, and fades away by itself at the end. pre: how long before the hit it starts. dull: starts muffled and opens up as the hit comes */
  async start(from,open,w,{pre=1.7,dull=false}={}){const id=++hid,k=await hypeTrack(open,w),S=buses();if(!k||!S||id!==hid||!on||!open&&k.d<.5)return;hype.stop(.25,true);const C=S.C,t=C.currentTime+.01,at=open?Math.max(0,k.d-pre):0,up=open?k.d-at:0,v=open?k.g*1.5:k.g*.75,s=node(C,'BufferSource',{buffer:k.b}),F=node(C,'BiquadFilter',{type:'lowpass',frequency:open?18000:520}),G=node(C,'Gain',{gain:0});
    s.connect(F).connect(G).connect(S.sp);G.gain.setValueAtTime(.0001,t);G.gain.linearRampToValueAtTime(v,t+Math.max(.06,open?Math.min(up,1.6):1.2));if(dull&&up>1){F.frequency.setValueAtTime(900,t);F.frequency.exponentialRampToValueAtTime(18000,t+up)}
    if(!open&&k.d>.5){s.loop=true;s.loopStart=0;s.loopEnd=k.d}else{const e=t+k.b.duration-at;if(e-t>up+6){G.gain.setValueAtTime(v,e-3.2);G.gain.linearRampToValueAtTime(.0001,e-.02)}}
    s.start(t,at);if(open)A.tape.add('so',[k.id||'',at,v]);hy={s,G,F,open};s.onended=()=>{if(hy?.s===s)hy=null}},
  build(w){return hype.start(0,false,w)},drop(w,o){return hype.start(0,true,w,o)},
  stop(t=.06,own_){if(!own_)hid++;const h=hy;hy=null;if(!h)return;const C=A.bus().C,n=C.currentTime,T=own_?t:Math.max(t,1.5),g=h.G.gain,v=g.value;try{g.cancelScheduledValues(n);g.setValueAtTime(v,n);g.linearRampToValueAtTime(.0001,n+T);h.s.stop(n+T+.05)}catch(e){}}};
