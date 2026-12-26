// Read the Defense: first person. Boot, camera, choreography, interface and quality control.
import * as T from 'three/webgpu';
import {ExtendedSRGBColorSpace,ExtendedSRGBColorSpaceImpl} from 'three/addons/math/ColorSpaces.js';
import {texture,vec2,vec3,float,uv,uniform,normalMap,smoothstep,abs,equirectUV,normalWorldGeometry,mix as tmix,length,pmremTexture} from 'three/tsl';
import * as S from './sim.js';
import {clamp,mix,rnd} from './sim.js';
import {loadRig,R,POSE,newPose,copyPose,fingers,qax,qmul,qrot,qinv,add,sub as v3sub,mul,norm,len,lerp3,spring} from './rig.js';
import {makeAssets,Player,bakeStatic,YD,uWet,TONE} from './players.js';
import {U,WEATHER,makeField,makeTurf,makeBlades,makeStadium,makeRain,makeSplash,makeFog,makeContacts,makeSky,makeSnow,makeBreath,makeSun,makeConfetti,makeKick,makeProps,sunMask} from './world.js';
import {makePost,L} from './post.js';
import {World,PI,Ball,Prop,Cloth,KG} from './phys.js';
import {Gear,Tracks} from './gear.js';
import {makePeople,Crew} from './people.js';
import {Sideline,push,cheer} from './sideline.js';
import * as A from './audio.js';import * as X from './show.js';
const $=i=>document.getElementById(i),qs=new URLSearchParams(location.search);
const coarse=matchMedia('(pointer:coarse)').matches,small=Math.min(innerWidth,innerHeight)<560;
const TIERS=[
 {name:'Low',taa:false,ao:false,blur:0,bloom:true,dpr:1.25,scale:1,blades:7000,rad:3.6,shadow:1024,key2:false,shafts:0,rain:900,splash:120,clear:false,lodD:8,tex:1024,sharp:0,drops:false,folk:.62},
 {name:'Medium',taa:true,up:true,ao:false,blur:0,bloom:true,dpr:2,scale:.68,blades:22000,rad:4.8,shadow:1536,key2:false,shafts:6,rain:1700,splash:260,clear:true,lodD:11,tex:2048,sharp:.75,drops:true,folk:.88},
 {name:'High',taa:true,up:true,ao:true,blur:8,bloom:true,dpr:2,scale:.86,blades:62000,rad:7.5,shadow:2048,key2:true,shafts:10,rain:3200,splash:520,clear:true,lodD:18,tex:2048,sharp:.7,drops:true,folk:1}];
/* Phones draw without any memory of earlier frames: hardware edge smoothing instead, which their chips do almost for free. Nothing left over from one frame can flash in the next. */
if(coarse||qs.has('phone'))for(const t of TIERS)Object.assign(t,{taa:false,up:false,ao:false,blur:0,sharp:0,scale:t===TIERS[0]?1:t===TIERS[1]?.88:1,lodD:Math.min(t.lodD,11)});
let saved=null,season={wk:1,w:0,l:0};try{saved=localStorage.getItem('rtd-quality');const q=JSON.parse(localStorage.getItem('rtd-season')||'null');if(q&&q.wk>0)season=q}catch(e){}
const auto=qs.get('q')==null&&(saved==null||saved==='auto');
let tier=qs.get('q')!=null?+qs.get('q'):saved!=null&&saved!=='auto'?+saved:(coarse||small)?1:2;tier=clamp(tier|0,0,2);
let Q=TIERS[tier]
/* ---------- loading with real progress ---------- */
const FILES={rig:['player.json',1341],off:['p_off.webp',360],def:['p_def.webp',339],nor:['p_nor.webp',337],orm:['p_orm.webp',148],faces:['faces.webp',205],knit:['knit.webp',44],mask:['p_mask.webp',39],turf:['turf.webp',294],turfN:['turf_n.webp',661],noise:['noise.png',410],crowd:['crowd.webp',310],people:['staff3d.json',211],side3:['side3d.json',337],cheer:['cheer.json',636],side:['side.webp',199],ref:['ref.webp',80],coach:['coach.webp',150],ball:['ball.webp',41],ballN:['ball_n.webp',146],skDay:['s_day.webp',27],skGold:['s_gold.webp',10],skGold2:['s_gold2.webp',7],skGrey:['s_grey.webp',11],skStar:['s_star.webp',12],skStorm:['s_storm.webp',20]};
const total=Object.values(FILES).reduce((a,b)=>a+b[1],0);let got=0;const prog=(t,f)=>{$('ld').style.width=(f*100).toFixed(1)+'%';$('lt').textContent=t};
async function grab(k){const r=await fetch('a/'+FILES[k][0]);if(!r.ok)throw new Error('Could not load '+FILES[k][0]);const rd=r.body.getReader(),ch=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;got+=value.length/1000;prog('Loading the stadium',Math.min(1,got/total)*.7)}const o=new Uint8Array(n);let p=0;for(const c of ch){o.set(c,p);p+=c.length}if(!FILES[k][0].endsWith('.json'))return o.buffer;const J=JSON.parse(new TextDecoder().decode(o));if(!J.b64)return J;const bs=atob(J.b64),u=new Uint8Array(bs.length);for(let i=0;i<bs.length;i++)u[i]=bs.charCodeAt(i);return u.buffer}
async function img(buf,type,srgb,rep,maxS){const b=await createImageBitmap(new Blob([buf],{type}),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',...(maxS?{resizeWidth:maxS,resizeHeight:maxS,resizeQuality:'high'}:{})});const t=new T.Texture(b);t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=coarse?4:8;if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t}
let side,gear,tracks,props,towels,net,crew,kick,conf,sky,sun,snowfall,breath,envs={},pmrem,wx_=null,rims=[],renderer,scene,camera,post,field,stad,turf,blades,rain,splash,key,key2,contacts,assets,pl={},all=[],ball,bodyBall,ribbons,zones,tx={};
const W=S; // simulation namespace (live bindings)
let canHdr=false,wantHdr=false;
async function boot(){
  await Promise.race([Promise.all(['700 40px "Saira Condensed"','500 40px "Saira Condensed"','800 40px "Saira Condensed"'].map(f=>document.fonts.load(f,'SUMMIT 0123456789'))),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
  const b=Object.fromEntries(await Promise.all(Object.keys(FILES).map(async k=>[k,await grab(k)])));
  await loadRig(b.rig);const ts=Q.tex<2048?Q.tex:0;
  [tx.off,tx.def,tx.nor,tx.orm,tx.mask,tx.turf,tx.turfN,tx.noise,tx.crowd,tx.side,tx.ball,tx.ballN,tx.faces,tx.knit,tx.ref,tx.coach]=await Promise.all([img(b.off,'image/webp',1,0,ts),img(b.def,'image/webp',1,0,ts),img(b.nor,'image/webp',0,0,ts),img(b.orm,'image/webp',0,0),img(b.mask,'image/webp',0,0),img(b.turf,'image/webp',1,1),img(b.turfN,'image/webp',0,1),img(b.noise,'image/png',0,1),img(b.crowd,'image/webp',1,0),img(b.side,'image/webp',1,0),img(b.ball,'image/webp',1,0),img(b.ballN,'image/webp',0,0),img(b.faces,'image/webp',1,0),img(b.knit,'image/webp',0,1),img(b.ref,'image/webp',1,0),img(b.coach,'image/webp',1,0)]);
  for(const[k,f]of[['day','skDay'],['gold','skGold'],['gold2','skGold2'],['grey','skGrey'],['star','skStar'],['storm','skStorm']]){const t=await img(b[f],'image/webp',0,0);t.wrapS=T.RepeatWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter;(tx.sky||(tx.sky={}))[k]=t}
  prog('Turning on the lights',.74);
  canHdr=!qs.has('gl')&&!coarse&&!!navigator.gpu&&matchMedia('(dynamic-range: high)').matches;try{wantHdr=localStorage.getItem('rtd-hdr')==='1'}catch(e){}
  const hdr=!qs.has('gl')&&!coarse&&!!navigator.gpu&&(qs.has('hdr')||canHdr&&wantHdr)&&await (async()=>{try{return !!(await navigator.gpu.requestAdapter())}catch(e){return false}})();
  renderer=new T.WebGPURenderer({canvas:$('c'),antialias:false,forceWebGL:qs.has('gl')||coarse,powerPreference:'high-performance',...(hdr?{outputType:T.HalfFloatType}:{})});await renderer.init();
  if(hdr&&renderer.backend.isWebGPUBackend){T.ColorManagement.define({[ExtendedSRGBColorSpace]:ExtendedSRGBColorSpaceImpl});renderer.outputColorSpace=ExtendedSRGBColorSpace;L.peak.value=2.6}
  renderer.toneMapping=T.NoToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.onDeviceLost=()=>{$('err').hidden=false};
  scene=new T.Scene();camera=new T.PerspectiveCamera(50,1,.07,420);
  scene.fogNode=makeFog();
  sky=makeSky(tx.sky.storm);scene.backgroundNode=sky.node;
  field=makeField(tx);turf=makeTurf(tx,field,Q);scene.add(turf);
  stad=makeStadium(tx,Q);scene.add(stad.group);
  key=new T.DirectionalLight(new T.Color(1,.965,.91),3.3);key2=new T.DirectionalLight(new T.Color(.86,.93,1),1.8);
  // two far banks behind the defense rim everyone in light
  const rim=[new T.DirectionalLight(new T.Color(.82,.91,1),1.25),new T.DirectionalLight(new T.Color(1,.97,.92),.95)];
  for(const[l,p]of[[key,[30,29,3]],[key2,[-26,30,19]],[rim[0],[-24,21,-38]],[rim[1],[22,20,-40]]]){l.userData.p=p;scene.add(l,l.target)}rims=rim;
  key.colorNode=vec3(1,1,1).mul(uKey).mul(tmix(float(1),sunMask(),U.sunOn));setShadows();
  // image based lighting: the lit stadium and the HDRI sky, captured from the field
  pmrem=new T.PMREMGenerator(renderer);prog('Reading the sky',.80);await paint();sun=makeSun();scene.add(sun);
  assets=makeAssets(tx,Q);assets.lodD=Q.lodD;cast();{const P3=makePeople(b.people,tx,assets);crew=new Crew(P3,scene,tier?7:5);all.push(...crew.all);A.real(b.cheer);side=new Sideline(b.side3,tx,assets,TONE);stad.group.add(side.group);side.density(Q.folk);gear=new Gear(stad,scene,P3,side.people);tracks=new Tracks()}
  makeBall();
  contacts=makeContacts(all.length*2);kick=makeKick(Q.taa?720:300);scene.add(kick);{const P_=makeProps();stad.group.add(P_.group);props=P_.items.map(q=>new Prop(q.o,...q.h,q.m));props.push(...gear.props);towels=makeTowels();net=makeNet()}conf=makeConfetti(Q.taa?3200:1100);scene.add(contacts,conf);
  ribbons=new T.Group();zones=new T.Group();scene.add(ribbons,zones);
  weather();setWeather(pickWeather());
  S.on.ui=ui;S.on.event=event;
  S.start(season.wk);S.setMode('menu');place(true);resize();
  if(qs.has('hide'))for(const h of qs.get('hide').split(','))({players:()=>all.forEach(p=>[...p.lod,p.shadow,p.fp].forEach(o=>o&&o.layers.disableAll())),shadow:()=>{key.castShadow=key2.castShadow=false},stad:()=>stad.group.traverse(o=>o.layers.disableAll()),blades:()=>blades.layers.disableAll(),rain:()=>{rain.layers.disableAll();splash.layers.disableAll()},turf:()=>turf.layers.disableAll(),misc:()=>{ribbons.visible=false;contacts.layers.disableAll()},ball:()=>ball.traverse(o=>o.layers.disableAll())})[h]?.();
  prog('Warming up',.88);await paint();buildPost();
  frame0();cut();L.cut.value=0;await paint();prog('Ready',1);
  $('load').hidden=true;$('over').hidden=false;ui();nextUp();
  const hot=window.claude?.hot;if(hot){hot.snapshot?.(()=>S.mode==='menu'||S.mode==='over'||S.G.over?{}:{G:S.G});const go=d=>{if(d&&d.G&&d.G.q&&!d.G.over){S.start(d.G);begin(true)}};hot.ready?hot.ready(go):go(hot.data)}
  last=performance.now();renderer.setAnimationLoop(loop);window.__ready=true}
/* ---------- weather: one per game ---------- */
const uKey=uniform(new T.Color(1,1,1));let wantW=null;try{wantW=localStorage.getItem('rtd-weather')}catch(e){}if(qs.get('w'))wantW=qs.get('w');
function pickWeather(){if(wantW&&WEATHER[wantW])return wantW;let last=wx_;if(!last)try{last=localStorage.getItem('rtd-lastw')}catch(e){}const k=Object.keys(WEATHER).filter(q=>q!==last),t=k.reduce((a,q)=>a+WEATHER[q].w,0);let r=Math.random()*t;for(const q of k){r-=WEATHER[q].w;if(r<=0)return q}return k[0]}
function setWeather(k){if(!WEATHER[k])k='storm';const W=WEATHER[k],D=Math.PI/180;wx_=k;W.t=Math.round(rnd(W.temp[1],W.temp[0]));
  const C=(u,c)=>u.value.setRGB(...c);U.wet.value=uWet.value=W.wet;U.rain.value=W.rain;U.snow.value=W.snow;U.fog.value=W.haze;U.fogK.value=W.fogK;C(U.fogA,W.fogA);C(U.fogB,W.fogB);U.lamp.value=W.lamp;C(U.crowdLo,W.lo);C(U.crowdHi,W.hi);U.skyMul.value.setRGB(...W.mul.map(v=>v*W.peak));sky.tex.value=tx.sky[W.sky];
  const s=W.sun,az=s?s[0]:W.az??-60,el=s?s[1]:30;U.sun.value.set(Math.cos(az*D)*Math.cos(el*D),Math.sin(el*D),Math.sin(az*D)*Math.cos(el*D));U.sunOn.value=s?1:0;U.skyRot.value=(W.texAz-az)/360+1;
  if(s){key.userData.p=U.sun.value.toArray().map(v=>v*46);uKey.value.setRGB(...s[2].map(v=>v*s[3]));sun.visible=true;sun.userData.c.value.setRGB(...s[2]);sun.material.opacity=1}else{key.userData.p=[30,29,3];uKey.value.setRGB(W.key,W.key*.965,W.key*.91);sun.visible=false}
  key2.intensity=W.key2;key2.shadow.autoUpdate=W.key2>0;rims.forEach((l,i)=>{l.intensity=[1.25,.95][i]*W.rim});scene.environmentIntensity=W.env;
  U.kick.value.setRGB(...(W.snow?[.72,.76,.84]:W.rain?[.42,.47,.54]:W.sun?[.10,.17,.055]:[.045,.075,.028]));U.kickSoft.value=W.snow||W.rain?1:0;stad.glows.visible=W.lamp>0;stad.shafts.visible=W.lamp>0&&W.haze>.3;rain.visible=splash.visible=W.rain>0;snowfall.visible=W.snow>0;breath.visible=!!W.cold;{const mph=rnd(W.wind?.[1]??10,W.wind?.[0]??2),a=Math.random()*6.283;W.mph=Math.round(mph);windV[0]=Math.cos(a)*mph*.447;windV[1]=Math.sin(a)*mph*.447;U.wind.value=mph/11;U.wv.value.set(windV[0],windV[1]);BL.wind=windV;BL.wet=Math.max(W.wet,W.snow)}expBase=W.exp;S.setEnv(W);A.weather(W);
  if(!envs[k]){ // light the scene with a capture of this exact sky and stadium
    const hide=[...scene.children].filter(o=>o.visible&&o!==stad.group&&o!==turf&&!o.isLight);hide.forEach(o=>o.visible=false);const g=stad.glows.visible,h=stad.shafts.visible;stad.glows.visible=stad.shafts.visible=false;U.sz.value=stad.group.position.z;U.hot.value=3.8;envs[k]=pmrem.fromScene(scene,.012,.5,400,{position:new T.Vector3(0,3,-8)}).texture;U.hot.value=1;hide.forEach(o=>o.visible=true);stad.glows.visible=g;stad.shafts.visible=h}
  tracks?.clear();scene.environment=envs[k];try{localStorage.setItem('rtd-lastw',k)}catch(e){}ui()}
const uBall=uniform(0);let expBase=1,windV=[0,0];
const paint=()=>new Promise(r=>setTimeout(r,30));
function setShadows(){for(const l of[key,key2]){const on=l===key||Q.key2;l.castShadow=on;l.visible=true;if(on){const s=l.shadow;s.mapSize.set(Q.shadow,Q.shadow);const c=s.camera;c.left=-27;c.right=27;c.top=25;c.bottom=-25;c.near=5;c.far=95;c.layers.set(3);s.bias=-.0006;s.normalBias=.03;s.radius=2.2;c.updateProjectionMatrix()}}}
function weather(){for(const o of[blades,rain,splash,snowfall])if(o){scene.remove(o);o.geometry.dispose()}snowfall=makeSnow(Math.round(Q.rain*1.5));if(!breath){breath=makeBreath(all.length);scene.add(breath)}scene.add(snowfall);blades=makeBlades(tx,field,Q.blades,Q.rad);rain=makeRain(Q.rain);splash=makeSplash(Q.splash,9);scene.add(blades,rain,splash);if(wx_){const W=WEATHER[wx_];rain.visible=splash.visible=W.rain>0;snowfall.visible=W.snow>0}}
let cutK=0;function cut(k=1){cutK=k;post?.cut();L.blur.value=0;camera.userData.f=0;U.vp.value.identity();skipV=1}let skipV=0;
function buildPost(){post=makePost(renderer,scene,camera,Q,tx)}
function cast(){const mk=(t,r,n)=>{const p=new Player(assets,scene,t,r,n,all.length);p.no=n;all.push(p);return p};
  pl.qb=mk('off','QB',12);pl.rec=[mk('off','WR',11),mk('off','WR',3),mk('off','TE',87),mk('off','WR',14),mk('off','RB',28)];pl.ol=[74,66,52,63,79].map(n=>mk('off','OL',n));
  pl.def={C1:mk('def','CB',24),C2:mk('def','CB',21),S1:mk('def','S',32),S2:mk('def','S',20),N:mk('def','CB',26),M:mk('def','LB',54),W:mk('def','LB',51)};pl.dl=[97,93,99,91].map(n=>mk('def','DL',n))}
function makeBall(){const g=new T.SphereGeometry(1,Q.clear?40:26,Q.clear?30:20),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),r=Math.hypot(p.getX(i),p.getZ(i))||1,k=Math.pow(Math.max(0,1-y*y),.66)*.0855;p.setXYZ(i,p.getX(i)/r*k,y*.142,p.getZ(i)/r*k)}g.computeVertexNormals();
  const m=new T.MeshPhysicalNodeMaterial();const n=texture(tx.ballN).xyz.mul(2).sub(1);m.colorNode=texture(tx.ball).rgb.mul(.9);m.emissiveNode=texture(tx.ball).rgb.mul(uBall);m.normalNode=normalMap(vec3(n.xy.mul(.9),n.z).mul(.5).add(.5));m.roughnessNode=float(.40);m.clearcoatNode=float(.35);m.clearcoatRoughnessNode=float(.28);
  ball=new T.Group();const o=new T.Mesh(g,m);o.castShadow=true;o.layers.enable(3);o.receiveShadow=true;ball.add(o);const lm=new T.MeshStandardNodeMaterial({color:0xe9e6dc,roughness:.6});const la=new T.Mesh(new T.CapsuleGeometry(.0032,.095,3,6),lm);la.position.x=-.0865;ball.add(la);for(let i=0;i<8;i++){const c=new T.Mesh(new T.CapsuleGeometry(.0030,.026,3,6),lm);const y=-.044+i*.0126;c.position.set(-.0875*Math.pow(1-(y/.142)**2,.66),y,0);c.rotation.x=Math.PI/2;ball.add(c)}scene.add(ball)}
/* ---------- choreography ---------- */
const wx=x=>x*YD,wz=y=>-y*YD,toW=o=>[wx(o.x),0,wz(o.y)];
let V={t:0,snapT:0,thr:null,endT:0,ballV:null,ballP:[0,0,0],spin:0,hand:[0,1.5,0],rec:[],film:false,filmT:0,fell:0},yaw=0,pitch=-.03,tYaw=null,tPitch=null,bob=0,fpEye=new T.Vector3();
function place(){cut();const P=S.P;V.chase=0;V.kk=null;V.tvw=null;V.tvc=null;V.qy=0;V.doink=0;net.o.visible=false;for(const q of props)q.reset();gear.place(S.G.yl+S.G.togo-10,S.G.yl+S.G.togo,S.G.yl,S.G.down);{const c=stad.group.position.z=(S.G.yl-50)*YD;let b=1e9;for(const j of[-32,-11,11,32]){const z=c+j,d=Math.abs(z+3);if(d<b){b=d;V.tz=z}}}V.rp=null;V.rpd=0;V.hl=V.tc=V.ta=V.te=null;V.cs=null;crew.place();kick.userData.clear();V.pool=V.pool||[];V.pool.push(...V.rec);Object.assign(V,{thr:null,endT:0,ballV:null,rec:[],recT:0,acc:0,film:false,filmT:0,fi:0,conf:null,car:0,tuck:0,tuck_v:0,rn:{},loose:0});HIT.on=false;PH.clear();BL.on=false;V.bv=null;for(const p of all)p.trip=0;L.fade.value=L.dizzy.value=L.mud.value=0;0;slow=0;
  P.rec.forEach((r,i)=>pl.rec[i].place(wx(r.x),wz(r.y),Math.PI));P.def.forEach(d=>pl.def[d.id].place(wx(d.x),wz(d.y),0));P.dl.forEach((d,i)=>pl.dl[i].place(wx(d.x),wz(d.y),0));P.ol.forEach((o,i)=>pl.ol[i].place(wx(o.x),wz(o.y),Math.PI));pl.qb.place(wx(P.qb.x),wz(P.qb.y),Math.PI);
  U.yl.value=S.G.yl;stad.group.position.z=(S.G.yl-50)*YD;yaw=0;pitch=-.035;tYaw=tPitch=null;L.hit.value=0;ribbon();zones.clear();for(let i=0;i<3;i++)pose(1/30);board()}
function ribbon(){for(const c of ribbons.children)c.geometry.dispose();ribbons.clear();const m=ribbons.userData.m||(ribbons.userData.m=(()=>{const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3});ribbons.userData.a=uniform(.8);m.colorNode=vec3(1.5,1.6,1.7);m.opacityNode=smoothstep(.0,.25,uv().x).mul(smoothstep(1,.75,uv().x)).mul(ribbons.userData.a).mul(.55);return m})());
  for(const r of S.P.rec){const Pp=[],UV=[],I=[],pts=[];const end=r.stop?99:undefined;for(let t=0;t<4.2;t+=.12){const q=S.routeAt(r,t);if(q.y>26)break;pts.push([wx(q.x),wz(q.y)])}const n=pts.length;for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;const w=i>=n-3&&!r.stop?.12+(n-1-i)*.17:.12,nx=-dz/l*w,nz=dx/l*w;Pp.push(pts[i][0]+nx,.035,pts[i][1]+nz,pts[i][0]-nx,.035,pts[i][1]-nz);UV.push(0,i,1,i);if(i){const k=i*2;I.push(k-2,k-1,k,k-1,k+1,k)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(Pp,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setIndex(I);const o=new T.Mesh(g,m);o.frustumCulled=false;ribbons.add(o)}}
const zmC={};
function drawZones(){zones.clear();const c=S.COV[S.P.cov],zm=(col,a)=>{const key=col.join()+a;if(zmC[key])return zmC[key];const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,fog:false});const r=length(uv().sub(.5)).mul(2);m.colorNode=vec3(...col).mul(1.6);m.opacityNode=smoothstep(1,.97,r).mul(smoothstep(.93,.96,r).mul(.75).add(a));return zmC[key]=m},deep=zm([.30,.62,1],.20),under=zm([1,.74,.16],.17);
  for(const d of S.P.def){const z=d.job;if(!Array.isArray(z))continue;const o=new T.Mesh(new T.CircleGeometry(1,48),z[2]?deep:under);o.rotation.x=-Math.PI/2;o.scale.set((z[2]?8.2:5)*YD,(z[2]?5.2:3.2)*YD,1);o.position.set(wx(z[0]*S.P.sg),.05,wz(Math.min(z[1],110-S.P.yl-(z[2]?5.4:3.4))));o.renderOrder=2;zones.add(o)}
  if(S.P.hint!=null){const r=S.P.rec[S.P.hint],o=new T.Mesh(new T.CircleGeometry(1.5,40),zm([1,.22,.14],.35));o.rotation.x=-Math.PI/2;o.position.set(wx(r.x),.06,wz(r.y));zones.add(o)}}
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches?.3:1;
const yawOf=h=>Math.atan2(h.x,-h.y);
// throw: wrist path over time, relative to the body. Interpolated as a smooth curve.
const THROW=[[-.1,-.10,1.50,.47],[0,-.20,1.66,.24],[.06,-.37,1.93,-.03],[.125,-.18,2.10,.45],[.215,.01,1.80,.70],[.34,.18,1.34,.55],[.52,.08,1.12,.36],[.9,-.05,1.12,.34]];
function curve(K,t){let i=1;while(i<K.length-3&&t>K[i+1][0])i++;const a=K[i-1],b=K[i],c=K[i+1],d=K[i+2],h=c[0]-b[0],u=clamp((t-b[0])/h,0,1),u2=u*u,u3=u2*u;return[1,2,3].map(j=>{const m1=(c[j]-a[j])/(c[0]-a[0])*h,m2=(d[j]-b[j])/(d[0]-b[0])*h;return(2*u3-3*u2+1)*b[j]+(u3-2*u2+u)*m1+(-2*u3+3*u2)*c[j]+(u3-u2)*m2})}
/* ---------- contact physics ----------
   The rules only say who has the ball. Whether a man goes down, how, and where is worked out here from weight, speed, angle, grip and balance. */
const PH=new World(),BL=new Ball();PH.ball=BL;S.setPhys(true);
const DOWN=[PI.PEL,PI.CH,PI.NK,PI.HD,PI.LS,PI.RS,PI.LE,PI.RE,PI.LP,PI.RP,PI.LK,PI.RK].reduce((a,i)=>a|1<<i,0);
const grip_=()=>(WEATHER[wx_]?.grip??1)*.95;
function tackle(k){const c=plOf(k.on),t=plOf(k.by);if(!c||!t)return;const C=PH.add(c,1),D=PH.add(t,1),nx=C.x[0]-D.x[0],nz=C.x[2]-D.x[2],m=Math.hypot(nx,nz)||1,n=[nx/m,nz/m],vC=C.vel(),vD=D.vel(),close=(vD[0]-vC[0])*n[0]+(vD[1]-vC[1])*n[1],sD=Math.hypot(...vD),sC=Math.hypot(...vC),along=sC>1?(n[0]*vC[0]+n[1]*vC[1])/sC:0,true_=sD>.6?clamp((n[0]*vD[0]+n[1]*vD[1])/sD,0,1):.5;
  C.role='carry';D.role='wrap';C.mu=D.mu=grip_();D.dir=n;D.prey=C;C.hunt=(C.hunt||0)+1;
  // a tackle is a collision first and a hold second. How hard he can hold on depends on the man, the angle and how squarely he arrives
  const hp=(.30+(KG[t.role]-86)*.009+true_*.80+(k.first?0:.40)-(KG[c.role]-90)*.010+(k.on===S.P.qb&&!S.P.scr?.35:0))*rnd(1.40,.42)*(k.on.jk>0?.45:1),arm=k.first&&k.on!==S.P.qb&&S.mode!=='ret'&&Math.random()<.09+(1-true_)*.32+(k.on.jk>0?.24:0)+(c.role==='TE'||c.role==='RB'?.07:0),low=!arm&&(k.first||C.up>.5)&&Math.random()<(along>.35?.46:close>5?.36:.16),T_=PI;
  D.hang=.45;D.form=low?2:1;
  if(arm){ // out of position: one hand, no shoulder in it. A strong runner can pull through that
    D.bal=.25;for(const i of[T_.CH,T_.NK,T_.HD])D.push(i,n[0]*.9,-1.2,n[1]*.9);D.grips.push({i:Math.random()<.5?T_.LH:T_.RH,to:C,j:Math.random()<.5?T_.LP:T_.RP,l:.15,t:9,wait:.30,hp:rnd(.30,.10)})}
  else if(low){ // he leaves his feet, shoulder first, and takes the legs away
    D.bal=.05;for(const i of[T_.CH,T_.NK,T_.HD,T_.LS,T_.RS])D.push(i,n[0]*2.5,-2.5,n[1]*2.5);for(const i of[T_.PEL,T_.LP,T_.RP])D.push(i,n[0]*1.7,-.7,n[1]*1.7);
    D.grips.push({i:T_.LH,to:C,j:T_.LK,l:.12,t:9,wait:.45,hp:hp*1.1},{i:T_.RH,to:C,j:T_.RK,l:.12,t:9,wait:.45,hp},{i:T_.CH,to:C,j:T_.LP,l:.34,t:9,wait:.30,hp:hp*.9})}
  else{ // form tackle: chest to hip, arms through the back of the thighs, legs still driving
    for(const i of[T_.CH,T_.NK,T_.HD,T_.LS,T_.RS])D.push(i,n[0]*1.1,-1.6,n[1]*1.1);for(const i of[T_.PEL,T_.LP,T_.RP])D.push(i,n[0]*.5,-.7,n[1]*.5);
    D.grips.push({i:T_.LH,to:C,j:T_.LP,l:.17,t:9,wait:.40,hp:hp*1.05},{i:T_.RH,to:C,j:T_.RP,l:.17,t:9,wait:.40,hp});if(true_>.5)D.grips.push({i:T_.CH,to:C,j:T_.PEL,l:.33,t:9,wait:.26,hp:hp*1.25})}
  // the blow itself: what the tackler loses, the runner gets, at the height of the shoulder that lands it
  {const mD=KG[t.role],mC=KG[c.role],J=Math.max(0,close)*mD/(mD+mC)*(k.first?.62:.34)*clamp(true_+.25,.3,1)*(arm?.22:1);if(J>.2){C.blow(n[0],n[1],J*1.25,low?.62:.98,.05);D.blow(-n[0],-n[1],J*mC/mD*.55,low?.80:1.05,0)}}
  const v=Math.max(0,close);if(k.first||v>3){A.hit(74,clamp(.35+v*.10,.4,1.25),.2);A.hit(210,clamp(v*.06,.1,.6),.08,1100);if(c===me()&&!V.tv&&!V.tvw&&!HIT.on)hitStart({x:n[0],y:-n[1],v:clamp(v,2.5,10)},k.late?.85:1);else trauma=Math.max(trauma,clamp(v*.045,.08,.5))}
  V.th=(V.th||0)+1;k.v=v}
/* muscles need to know what the man is trying to do */
function intent(){const P=S.P,done=S.mode==='done',c=S.carrier();for(const r of PH.rags){if(!r.live||r.fell)continue;const a=r.ag;if(r.prey){const q=r.prey,dx=q.x[0]-r.x[0],dz=q.x[2]-r.x[2],m=Math.hypot(dx,dz)||1,v=q.vel(),s=done?.4:3.4;r.want=[v[0]*.8+dx/m*s,v[1]*.8+dz/m*s];if(q.fell){r.prey=null}}
    else if(a&&!done&&(a===c||a===P.car)){const k=Math.hypot(a.ix||0,a.iy||0),sp=6.6*(1+.25*Math.min(1,r.fight));if(a===P.qb&&S.mode==='live'&&!P.scr)r.want=k>.12?[a.ix*4.4,-a.iy*4.4]:[0,0];else if(a===P.ret)r.want=[(a.wx||0)*sp,6.0];else r.want=k>.12?[a.ix/Math.max(1,k)*sp,-a.iy/Math.max(1,k)*sp]:[0,-6]}
    else r.want=[0,0]}}
function physics(dt){const P=S.P,rg=PH.rags;if(!rg.length&&!BL.on)return;const near=(p,x,z,R_)=>Math.abs(x-p.x)<R_&&Math.abs(z-p.z)<R_,ag=agents(),who=new Map(ag.map(([a,p])=>[p,a]));PH.posts.length=0;
  for(const p of all)if(!p.rag&&(rg.some(r=>near(p,r.x[0],r.x[2],2.6))||BL.on&&near(p,BL.p[0],BL.p[2],2.2)))PH.posts.push({pl:p,x:p.x,z:p.z,r:.19,h:1.15,vx:p.vx||0,vz:p.vz||0,m:KG[p.role]||90,ix:0,iz:0,low:0});
  {const zo=stad.group.position.z,B=new Set(),C=[],add=(x,z)=>{const[b,c]=gear.solids(x,z,zo,2.2);for(const q of b)B.add(q);C.push(...c)};for(const r of rg)add(r.x[0],r.x[2]);if(BL.on)add(BL.p[0],BL.p[2]);const seen=new Set();for(const c of C){const k=c.x.toFixed(2)+c.z.toFixed(2);if(!seen.has(k)){seen.add(k);PH.posts.push(c)}}PH.fix={X:35.42,z0:zo-62.3,z1:zo+62.3,boxes:[...B]}}
  for(const r of rg){r.ag=who.get(r.pl);r.touch=0;r.imp=0}for(const p of PH.posts)if(!Number.isFinite(p.x+p.z+p.vx+p.vz)){S.fin(NaN,0,'post '+(p.pl?p.pl.role+(p.pl.isStaff?' staff':''):'thing'));p.x=p.z=1e4;p.vx=p.vz=0}intent();PH.step(dt);
  // if the arithmetic ever fails on a body, he is put back on his feet where he last was, instead of taking the picture with him
  for(const r of[...rg]){let q=0;for(let i=0;i<r.x.length;i++)q+=r.x[i];if(Number.isFinite(q)){r.gx=r.x[0];r.gz=r.x[2];continue}S.fin(q,0,'rag '+r.pl.role+' '+r.role+' t'+r.t.toFixed(2)+' '+S.mode);const p=r.pl,a=r.ag;PH.drop(r);p.place(r.gx??p.gx??0,r.gz??p.gz??0,0);if(a){a.x=p.x/YD;a.y=-p.z/YD;a.vx=a.vy=0;a.phys=false}}
  if(BL.on){if(BL.p.every(Number.isFinite)&&BL.v.every(Number.isFinite)&&BL.w.every(Number.isFinite)&&BL.q.every(Number.isFinite))BL.good=[...BL.p];else{S.fin(NaN,0,'ball');BL.p=[...(BL.good||[0,.2,0])];BL.v=[0,0,0];BL.w=[0,0,0];BL.q=[0,0,0,1]}}
  for(const r of rg)press(r);
  for(const r of rg){const a=r.ag;if(!a)continue;const v=r.vel();a.x=r.x[0]/YD;a.y=-r.x[2]/YD;a.vx=v[0]/YD;a.vy=-v[1]/YD}
  // anyone standing in the way takes his share of the collision, and can be cut down by it
  for(const p of PH.posts){const J=Math.hypot(p.ix,p.iz);if(J<4||!p.pl)continue;const a=who.get(p.pl),k=1/(p.m*YD);if(a){a.vx=(a.vx||0)+p.ix*k;a.vy=(a.vy||0)-p.iz*k}p.pl.jolt=[p.ix/p.m,-p.iz/p.m];p.pl.trip=(p.pl.trip||0)*Math.exp(-dt*5)+J+p.low*.8;if(p.pl.trip>150&&rg.length<9&&S.mode!=='pre'&&!p.pl.rise){p.pl.trip=0;const r=PH.add(p.pl,.35);r.mu=grip_();if(a)a.phys=true}}
  // nobody stands on a man who is down: they step around, or over
  for(const r of rg){if(r.live&&!r.fell)continue;for(const[a,p]of ag){if(p.rag||p.rise&&p.rise.d>.8)continue;const dx0=p.x-r.x[0],dz0=p.z-r.x[2];if(dx0*dx0+dz0*dz0>2.6)continue;let px=0,pz=0;for(const i of[PI.PEL,PI.CH,PI.HD,PI.LK,PI.RK,PI.LA,PI.RA]){const dx=p.x-r.x[i*3],dz=p.z-r.x[i*3+2],d=Math.hypot(dx,dz)||.01,R_=i===PI.PEL||i===PI.CH?.62:.44;if(d<R_){px+=dx/d*(R_-d);pz+=dz/d*(R_-d)}}const m=Math.hypot(px,pz);if(m>.001){const q=Math.min(m,2.6*dt)/m;a.x+=px*q/YD;a.y-=pz*q/YD}}}
  for(const r of rg)if(r.contact>2.0&&r.t-(r.lh||-9)>.16){r.lh=r.t;const d=camera.position.distanceTo(tmpV.set(r.x[0],r.x[1],r.x[2]));if(r!==me().rag||V.tv)A.hit(70,clamp(r.contact*.24/(1+d*.08),.05,.95),.2);r.thud=r.contact;kick.userData.emit(r.x[0],.05,r.x[2],(r.x[0]-r.o[0])*60,(r.x[2]-r.o[2])*60,Math.min(4.5,r.contact*.8),14,V.recT)}
  // is he down? did he get loose? did the ball come out?
  const c=S.carrier();if(c&&c.phys){const p=plOf(c),r=p.rag;if(!r){c.phys=false}else{
      if(!r.strip&&r.t>.07&&r.imp>0){r.strip=1;const qb=c===P.qb&&!P.scr,ch=(qb?.055:.012)+clamp((r.imp-90)/900,0,.10)+(P.dropW||0);if(Math.random()<ch&&(!P.late)){S.fumble(P.tk);return}}
      if(r.touch&DOWN&&r.t>.05){S.downed();return}
      if(r.on===0&&!r.fell&&r.bal>.38&&r.t>.30&&!rg.some(q=>q!==r&&q.grips.some(g=>g.to===r&&!g.off))){r.loose=(r.loose||0)+dt;if(r.loose>.10){const v=r.vel();p.unrag(.30,Math.atan2(v[0],v[1]));PH.drop(r);S.freed(v[0]/YD,-v[1]/YD)}}else r.loose=0}}
  // men who fell off the tackle, or never got a hold, get back into the play
  if(S.mode!=='done')for(const r of[...rg]){const a=r.ag,p=r.pl;if(!a||a===c||p===pl.qb&&S.mode!=='ret')continue;const free=!r.grips.some(g=>!g.off);if(!r.fell&&free&&r.t>.35){p.unrag(.32,p.yaw);PH.drop(r);a.phys=false;a.stun=.20;a.tried=true}else if(r.fell&&r.rest>.55&&free){up(p,a)}}}
function up(p,a){const r=p.rag;if(!r)return;p.unrag(1.25);PH.drop(r);if(a){a.phys=false;a.stun=1.3;a.vx=a.vy=0}}
/* bodies on the ground leave a mark the size of whatever is touching */
function press(r){const y0=S.P.yl;for(const[i,rx,ry]of[[PI.PEL,.20,.17],[PI.CH,.24,.18],[PI.LK,.10,.10],[PI.RK,.10,.10],[PI.LT,.07,.13],[PI.RT,.07,.13],[PI.LE,.07,.07],[PI.RE,.07,.07]]){const j=i*3;if(r.x[j+1]>r.r[i]+.02)continue;const vx=r.x[j]-r.o[j],vz=r.x[j+2]-r.o[j+2],v=Math.hypot(vx,vz)*120;if(v<.35&&i>1)continue;tracks.press(r.x[j]/YD,y0-r.x[j+2]/YD,rx,ry,Math.atan2(vx,-vz),clamp(.10+v*.10,.05,.7))}}
/* officials and coaches: run into one at speed and he goes over, and you feel it too */
function crowdControl(){const m=S.mode;if(m!=='run'&&m!=='ret'&&m!=='live'&&m!=='loose'&&m!=='air')return;for(const p of crew.all){if(p.rag||p.rise)continue;for(const q of all){if(q.isStaff||q.rag)continue;const dx=p.x-q.x,dz=p.z-q.z,D=Math.hypot(dx,dz);if(D>.60||D<.01)continue;const vx=(q.vx||0)-(p.vx||0),vz=(q.vz||0)-(p.vz||0),c=(vx*dx+vz*dz)/D;if(c<3.4)continue;const r=PH.add(p,.12),k=KG[q.role]/(KG[q.role]+86);r.mu=grip_();r.blow(dx/D,dz/D,c*k*1.25,1.15,.2);q.jolt=[-dx/D*c*.5,dz/D*c*.5];A.hit(82,clamp(c*.09,.2,.8),.16);U.hype.value=Math.max(U.hype.value,.7);break}}}
/* sideline things: whoever runs into one sends it flying */
function stepProps(dt){const zo=stad.group.position.z;for(const q of props){const p=q.mesh.position,x=p.x,z=p.z+zo;const lo=p.y<q.h[1]+.35;if(lo&&q.mesh.visible)for(const m of all){const dx=x-m.x,dz=z-m.z;if(dx*dx+dz*dz<.16&&!m.isStaff){const vx=m.rag?m.rag.vel()[0]:m.vx||0,vz=m.rag?m.rag.vel()[1]:m.vz||0,v=Math.hypot(vx,vz);if(v>.8&&(!q.on||q.still>.2)){q.kick(vx+dx*2,vz+dz*2,v);A.hit(240,clamp(v*.05,.05,.35),.07,900)}}}
    if(lo&&q.mesh.visible)for(const g of PH.rags){let hit=0;for(let i=0;i<PI.N&&!hit;i++){const j=i*3;if(g.x[j+1]<q.h[1]*2&&Math.abs(g.x[j]-x)<.26&&Math.abs(g.x[j+2]-z)<.26)hit=1}if(hit){const v=g.vel();if(Math.hypot(...v)>.5&&(!q.on||q.still>.2))q.kick(v[0],v[1],Math.hypot(...v))}}
    if(BL.on&&!q.on&&q.mesh.visible&&Math.abs(BL.p[0]-x)<.24&&Math.abs(BL.p[2]-z)<.24&&BL.p[1]<q.h[1]*2){q.kick(BL.v[0]*.45/q.m*2.2,BL.v[2]*.45/q.m*2.2,1.2);BL.v[0]*=-.35;BL.v[2]*=-.35}q.step(dt)}gear.step(dt,windV,V.t,goalZ());tracks.flush(dt);crowdControl()}
/* hand towels on the belt: strips of cloth that swing with the hips, the run and the wind */
function makeTowels(){const who=[pl.qb,pl.rec[0],pl.rec[1],pl.rec[3],pl.ol[2],pl.def.C1,pl.def.S1,pl.def.M,pl.dl[1]],NX=3,NY=6,n=who.length,P=new Float32Array(n*NX*NY*3),I=[],C=new Float32Array(n*NX*NY*3);who.forEach((p,k)=>{const b=k*NX*NY,c=p.team==='off'?[.82,.82,.80]:[.75,.80,.88];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){C.set(c,(b+j*NX+i)*3);if(i<NX-1&&j<NY-1){const a=b+j*NX+i;I.push(a,a+NX,a+1,a+1,a+NX,a+NX+1)}}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(P.length),3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',new T.BufferAttribute(C,3));g.setIndex(I);const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide,vertexColors:true,roughness:.9}),o=new T.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=true;scene.add(o);
  return{o,NX,NY,list:who.map((p,k)=>({p,k,s:k%2?1:-1,c:new Cloth(NX,NY,.105,.33,(i,j)=>j===0)}))}}
function stepTowels(dt){const T_=towels,pa=T_.o.geometry.attributes.position,ph=R.ix.Pelvis*16;for(const t of T_.list){const M=t.p.sk.next,at=(i)=>{const x=t.s*(.115+.035*i),y=.985,z=.135-.035*i;return[M[ph]*x+M[ph+4]*y+M[ph+8]*z+M[ph+12],M[ph+1]*x+M[ph+5]*y+M[ph+9]*z+M[ph+13],M[ph+2]*x+M[ph+6]*y+M[ph+10]*z+M[ph+14]]},c=t.c,a=at(1),k=(T_.NX+1)*3;if(!c.on||Math.hypot(c.x[3]-a[0],c.x[5]-a[2])>.9)c.set((i,j)=>{const p=at(i);p[1]-=j*c.dy;return p});
    c.step(dt,windV[0]*.9+Math.sin(V.t*3+t.k)*.5,windV[1]*.9,i=>at(i),.972);
    // the leg is under it: keep the cloth outside the thigh and off the ground
    const th=t.p.body.P(R.ix[(t.s>0?'L':'R')+' Thigh']),kn=t.p.body.P(R.ix[(t.s>0?'L':'R')+' Calf']);if(!V.rp&&!V.film)for(let q=T_.NX*3;q<c.x.length;q+=3){const X=c.x[q]-th[0],Y=c.x[q+1]-th[1],Z=c.x[q+2]-th[2],ux=kn[0]-th[0],uy=kn[1]-th[1],uz=kn[2]-th[2],u=clamp((X*ux+Y*uy+Z*uz)/(ux*ux+uy*uy+uz*uz),0,1),dx=X-ux*u,dy=Y-uy*u,dz=Z-uz*u,d=Math.hypot(dx,dy,dz)||1e-4,R_=.118;if(d<R_){const f=(R_-d)/d;c.x[q]+=dx*f;c.x[q+1]+=dy*f;c.x[q+2]+=dz*f}if(c.x[q+1]<.02)c.x[q+1]=.02}
    pa.array.set(c.x,t.k*T_.NX*T_.NY*3)}pa.needsUpdate=true;T_.o.geometry.computeVertexNormals()}
/* the net behind the uprights: hangs, sways, and catches the kick */
function makeNet(){const NX=25,NY=19,W=12.6,H=11.4,c=new Cloth(NX,NY,W,H,(i,j)=>j===0),I=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=j*NX+i;if(i<NX-1)I.push(a,a+1);if(j<NY-1)I.push(a,a+NX)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(NX*NY*3),3).setUsage(T.DynamicDrawUsage));g.setIndex(I);const o=new T.LineSegments(g,new T.LineBasicNodeMaterial({color:0xc4c8ce,transparent:true,opacity:.20}));o.frustumCulled=false;o.visible=false;scene.add(o);
  return{o,c,at:(i,j,z)=>[(i/(NX-1)-.5)*W,3.2+H-j*H/(NY-1),z],NX,NY}}
function stepNet(dt){if(!net.o.visible)return;const z=goalZ()-3.6,c=net.c;if(!c.on)c.set((i,j)=>net.at(i,j,z));if(BL.on&&Math.abs(BL.p[0])<7&&BL.p[1]>2.5&&BL.p[1]<14.8){const d=BL.p[2]-z;if(d<.25&&d>-2.6){let best=0;for(let q=0;q<c.x.length;q+=3){const D=Math.hypot(c.x[q]-BL.p[0],c.x[q+1]-BL.p[1]);if(D<1.3){const f=1-D/1.3;c.x[q+2]=Math.min(c.x[q+2],BL.p[2]*f+c.x[q+2]*(1-f))}}const e=Math.exp(-dt*7);BL.v[0]*=e;BL.v[2]*=Math.exp(-dt*11);BL.v[1]*=Math.exp(-dt*1.5);if(d<-1.2)BL.v[2]+=dt*16}}
  c.step(dt,windV[0]*.16,windV[1]*.16+Math.sin(V.t*1.7)*.25,(i,j)=>net.at(i,j,z),.99);net.o.geometry.attributes.position.array.set(c.x);net.o.geometry.attributes.position.needsUpdate=true}
const goalZ=()=>-(110-S.P.yl)*YD;
/* uprights and crossbar are solid */
function posts(b,h){for(const z of[goalZ()]){const dz=b.p[2]-z;if(Math.abs(dz)>.4)continue;const cap=(ax,ay,bx,by,r)=>{const ux=bx-ax,uy=by-ay,L2=ux*ux+uy*uy,u=clamp(((b.p[0]-ax)*ux+(b.p[1]-ay)*uy)/L2,0,1),dx=b.p[0]-ax-ux*u,dy=b.p[1]-ay-uy*u,D=Math.hypot(dx,dy,dz)||1e-4;if(D>r+.143)return;const n=[dx/D,dy/D,dz/D],rr=b.far([-n[0],-n[1],-n[2]]),dep=r-(D-Math.hypot(...rr));if(dep>0&&b.hit(rr,n,dep,.62,.3)>.8){V.doink=1;gear.doink(0,-n[0]*Math.hypot(...b.v));A.hit(880,.5,.35,2400)}};
    cap(-2.82,3.05,2.82,3.05,.075);cap(-2.82,3.05,-2.82,13.7,.055);cap(2.82,3.05,2.82,13.7,.055)}}
BL.walls=[posts,(b)=>{ // the wall around the field
  const X=35.4,p=b.p,zc=p[2]-stad.group.position.z;if(p[1]<1.9){if(Math.abs(p[0])>X)b.hit([Math.sign(p[0])*.1,0,0],[-Math.sign(p[0]),0,0],Math.abs(p[0])-X,.4,.4);if(Math.abs(zc)>62.2)b.hit([0,0,Math.sign(zc)*.1],[0,0,-Math.sign(zc)],Math.abs(zc)-62.2,.4,.4)}}];
/* the whistle has gone: hands come off, and one by one they get up */
function untangle(dt){if(V.endT<.35)return;for(const r of PH.rags)for(const g of r.grips)if(!g.off&&r.t>0&&V.endT>.5+(g.i%3)*.12)g.off=1;if(V.endT<1.35)return;const ag=new Map(agents().map(([a,p])=>[p,a]));for(const r of[...PH.rags]){if(r.pl===me()&&HIT.on)continue;r.wake=r.wake||1.35+Math.random()*1.3;if((r.rest>.8||r.live&&!r.fell)&&V.endT>r.wake&&PH.rags.every(q=>q===r||Math.hypot(q.x[0]-r.x[0],q.x[2]-r.x[2])>.5||q.x[1]<=r.x[1]+.05)){if(r.live&&!r.fell){r.pl.unrag(.35,r.pl.yaw);PH.drop(r);const a=ag.get(r.pl);if(a)a.phys=false}else up(r.pl,ag.get(r.pl))}}}
const agents=()=>{const P=S.P;return[...P.rec.map((r,i)=>[r,pl.rec[i]]),...P.def.map(d=>[d,pl.def[d.id]]),...P.dl.map((d,i)=>[d,pl.dl[i]]),...P.ol.map((d,i)=>[d,pl.ol[i]]),[P.qb,pl.qb]]},plOf=a=>{const f=agents().find(q=>q[0]===a);return f&&f[1]};
// before the snap everyone walks or jogs up from the huddle to his own spot
const brkT=()=>S.mode==='pre'&&S.P.brk?clamp(S.P.look/S.P.brk,0,1):1;
function walkUp(x,y,k,d){const u=brkT();if(u>=1)return null;const e=u*u*(3-2*u),a=k*1.15,hx=d?x+Math.sin(k*2.7)*2.4:Math.cos(a)*1.3,hy=d?y+1.6+Math.cos(k*1.9)*1.6:-9.6+Math.sin(a)*1.1,dx=hx-x,dy=hy-y,m=Math.hypot(dx,dy)||1,q=Math.min(1,(d?2.6:6.8)/m)*(1-e);let X=x+dx*q,Y=y+dy*q;const cy=S.P.qb.y,ex=X-S.P.qb.x,ey=Y-cy,E_=Math.hypot(ex,ey),R0=1.75;if(!d&&E_<R0&&!V.tv){const sg=Math.sign(x-S.P.qb.x||k-1.5)||1;X=S.P.qb.x+sg*Math.sqrt(Math.max(0,R0*R0-ey*ey))}return[wx(X),wz(Y),u<.86]}
function qYaw(dt){if(!V.tvw)return yaw;const P=S.P,b=P.ball;let t=Math.sin(V.t*.8)*.34;if(b)t=Math.atan2(-(b.to.x-P.qb.x),b.to.y-P.qb.y);else if(P.scr)t=0;return V.qy=mix(V.qy||0,t,1-Math.exp(-dt*(b?16:3)))}
function pose(dt){if(S.P.k)return kickPose(dt);const P=S.P,m=S.mode,live=m==='live'||m==='air'||m==='run'||m==='ret'||m==='loose',back=m==='ret'||m==='loose',done=m==='done',q=P.qb,qx=wx(q.x),qz=wz(q.y),qbw=[qx,1.65,qz],bp=V.ballP,hit=P.hit,td=P.kind==='td';V.t+=dt;
  if(done)V.endT+=dt;physics(dt);if(done)untangle(dt);const T0=P.ball?P.ball.T-P.ball.t:9,near=m==='air'&&T0<.6,down=done&&hit&&(P.kind==='catch'||P.kind==='sack'||P.kind==='rush'),hy=hit?yawOf(hit):0,cardown=down&&P.kind==='catch',late=P.late,idleSt=(i)=>V.endT>1.1?(i%3===0?'knees':'hips'):'ready';
  const sc=P.scr,sinceC=V.tc!=null?V.recT-V.tc:9,hopT=P.ball&&P.ball.touch?(m==='air'?T0:(P.car?sinceC:9)):9,hop=hopT<.31?1-(hopT/.31)**2:0,party=done&&V.endT>.8?(td?1:P.kind==='pick'||P.kind==='sack'||P.lost?-1:0):0;
  P.rec.forEach((r,i)=>{const p=pl.rec[i],x=wx(r.x),z=wz(r.y),a={x,z,stance:i===4?'rb':'wr',look:live&&P.t>.9?bp:[x+(qx-x)*.35,1.5,z-7]};
    if(live||done){a.stance='ready';const sp=p.sp_||0;if(sp<1.8)a.face=Math.atan2(qx-x,qz-z);
      if(P.ball&&P.ball.r===r){if(m==='run'||(done&&P.car===r))a.look=[x+p.vx,1.4,z+p.vz-1];else a.look=bp;if(near)a.hands={p:bp,w:clamp((.6-T0)/.32,0,1)};if(hop)a.hop=hop*.40}
      else if(done&&V.endT>.5)a.look=P.car?[wx(P.car.x),1,wz(P.car.y)]:bp;
      if(P.car===r&&(m==='run'||done)){a.carry=1;if(V.chase&&!V.tvw&&!p.rag&&!p.rise){const q0=clamp((V.cs?V.cs.n:0)/.30,0,1),mv_=clamp((p.sp_-1.5)/3,0,1);a.carry=0;a.after=(B,loc,arm)=>{const f=p.ph*6.283,b=Math.sin(f*2)*.014*mv_,rh=loc([-.19,1.60+b,.44]),lh=loc([mix(.10,.27,q0),mix(1.53,1.38,q0)+Math.sin(f)*.17*mv_,mix(.44,.36,q0)+Math.cos(f)*.16*mv_]);arm('Rarm',rh[0],rh[1],rh[2],-.75,1,-.75);arm('Larm',lh[0],lh[1],lh[2],.55,1)}}if(td&&V.endT>1.3){a.stance='stand'}}
      else if(done){a.stance=idleSt(i);if(party>0&&!p.rag)a.cheer=clamp((V.endT-1.0-i*.13)*3,0,1)}
      if(m==='run'&&r.blkd&&P.car!==r){const e=pl.def[r.blkd.id];if(!e.rag){a.grip={p:e.chest,w:1};a.stance='drive';a.hold=.35;a.face=Math.atan2(e.x-x,e.z-z)}}
      if(P.car===r&&td&&V.endT>1.4)a.cheer=clamp((V.endT-1.4)*2,0,1)}
    else{a.face=Math.PI;const w=walkUp(r.x,r.y,i,0);if(w){a.x=w[0];a.z=w[1];if(w[2]){a.stance='ready';a.face=undefined}}}if(back){a.stance='ready';a.face=undefined;a.look=bp;a.hands=a.grip=undefined}if(P.car===r&&p.rag)a.stance='ready';p.update(dt,a)});
  P.def.forEach((d,i)=>{const p=pl.def[d.id],x=wx(d.x),z=wz(d.y),sp=p.sp_||0,toQ=Math.atan2(qx-x,qz-z),a={x,z,stance:d.id[0]==='C'||d.id==='N'?'corner':'ready',look:live&&P.t>.2&&!sc?bp:qbw};
    if(!live)a.face=toQ;else if(d.job==='b'||sc)a.face=sp>2?undefined:toQ;else{V.rn=V.rn||{};const k=V.rn[d.id]=sp>5.2?1:sp<4.2?0:V.rn[d.id]||0;a.face=k||m==='run'?undefined:toQ;a.turn=7.5;if(near&&S.dist(d,P.ball.to)<2.2)a.hands={p:add(bp,[0,.10,0]),w:clamp((.5-T0)/.3,0,.9)};if(hop&&S.dist(d,P.ball.to)<1.7)a.hop=hop*.33}
    if(d.job==='b'&&live&&!d.beat&&d.eng){a.grip={p:pl.ol[d.blk].chest,w:1};a.stance='drive';a.hold=.4;a.face=toQ}
    if(live&&(d.job==='b'||sc)){const D=S.dist(d,q);if((d.beat||d.blk==null)&&D<3&&!d.eng){const w=clamp((3-D)/1.5,0,1);a.dip=w*.95;a.stance='drive';a.quick=12;a.hold=.40*w}if(D<2)a.grab={p:[qx,1.02,qz],w:clamp((2-D)/1,0,1)}}
    if(m==='run'&&P.car&&!d.held){const D=S.dist(d,P.car),cp=pl.rec[P.car.i];if(D<3.2){const w=clamp((3.2-D)/1.5,0,1);a.dip=w;a.stance='drive';a.quick=12;a.hold=.42*w;if(D<2.0)a.grab={p:[cp.x,.92,cp.z],w:clamp((2.0-D)/.7,0,1)}}}
    if(p.rag&&p.rag.live&&!p.rag.fell&&p.rag.role==='wrap'){a.dip=1;a.stance='drive';a.hold=.35;a.quick=16;a.grab=undefined}
    if(back){a.face=undefined;a.grip=undefined;a.hold=0;a.look=bp;if(P.ret===d)a.carry=1,a.look=[x,1.4,z+4]}
    if(done){if(P.pk===d&&P.kind==='pick'){a.carry=1;a.face=undefined}else{a.stance=idleSt(i+1);if(sp<1.5&&V.endT>.6)a.face=undefined,a.look=bp;if(party<0&&!p.rag)a.cheer=clamp((V.endT-.9-i*.12)*3,0,1)}}
    {const w=walkUp(d.x,d.y,i+3,1);if(w){a.x=w[0];a.z=w[1]}}p.update(dt,a)});
  P.dl.forEach((d,i)=>{const p=pl.dl[i],x=wx(d.x),z=wz(d.y),toQ=Math.atan2(qx-x,qz-z),a={x,z,stance:'dl',face:0,look:qbw};
    if(live){a.face=toQ;if(d.beat){const s=P.t-d.beat;a.stance='ready';if(s<.36)a.swim=1;else if((p.sp_||0)>2)a.face=undefined;const D=S.dist(d,q);if(D<2&&m!=='run')a.grab={p:[qx,1.25,qz],w:clamp((2-D)/1,0,1)}}else{a.stance='drive';a.quick=9;a.hold=d.eng?.42:.1;if(d.eng)a.grip={p:pl.ol[d.blk].chest,w:1}}}
    if(back||m==='run'&&P.rt>.4){a.face=undefined;a.stance='ready';a.hold=0;a.grip=a.grab=undefined;a.swim=0;a.look=bp}if(done){a.stance=idleSt(i);a.face=toQ}{const w=walkUp(d.x,d.y,i+11,1);if(w){a.x=w[0];a.z=w[1];if(w[2])a.stance='ready'}}if(!d.phys&&!p.rag&&(d.beat||m==='run')){const c=live&&m!=='run'?q:P.car,D=c?S.dist(d,c):9;if(D<3){const w=clamp((3-D)/1.5,0,1);a.dip=w*.95;a.stance='drive';a.quick=12;a.hold=.40*w}}if(p.rag&&p.rag.live&&!p.rag.fell&&p.rag.role==='wrap'){a.dip=1;a.stance='drive';a.hold=.35;a.quick=16;a.grab=undefined}p.update(dt,a)});
  P.ol.forEach((o,i)=>{const p=pl.ol[i],x=wx(o.x),z=wz(o.y),a={x,z,stance:i===2?'center':'ol',face:Math.PI,look:[x,1.2,z-4]};
    if(live||done){const d=P.dl.find(k=>k.blk===i)||P.def.find(k=>k.job==='b'&&k.blk===i);a.stance='set';a.quick=9;a.hold=.45;if(d){const dx=wx(d.x),dz=wz(d.y),dp=d.id?pl.def[d.id]:pl.dl[P.dl.indexOf(d)];a.look=[dx,1.4,dz];if(live)a.face=d.beat&&P.t-d.beat>.6?Math.atan2(dx-x,dz-z):Math.PI+clamp(Math.atan2(dx-x,dz-z)-Math.PI*(dx-x>=0?1:-1),-1.1,1.1);if(live&&d.eng&&!d.beat)a.grip={p:dp.chest,w:1}}else a.look=[x*.4,1.4,z-3];if(done){a.stance=idleSt(i+2);a.hold=0;a.look=qbw;if(party>0)a.cheer=clamp((V.endT-1.1-i*.11)*3,0,1),a.look=bp,a.face=undefined}if(back){a.stance='ready';a.hold=0;a.face=undefined;a.look=bp;a.grip=undefined}}else{const w=walkUp(o.x,o.y,i+5,0);if(w){a.x=w[0];a.z=w[1];if(w[2]){a.stance='ready';a.face=undefined}}}p.update(dt,a)});
  crew.update(dt,S,V.ballP,V.endT,V.chase?{x:camera.position.x/YD,y:-camera.position.z/YD}:null);
  // quarterback
  {const p=pl.qb,fp=!V.film&&!V.tvw,qy=qYaw(dt),a={x:qx,z:qz,stance:'qb',face:Math.PI+clamp(qy,-2.6,2.6),turn:14,look:[qx-Math.sin(qy)*9,1.7,qz-Math.cos(qy)*9]};if(sc&&!fp||back)a.face=undefined;
    if(P.slide&&done){a.fall=1;a.fallYaw=p.yaw+Math.PI;a.fallTime=.7}
    const tuck=spring(V,'tuck',sc||done&&(P.kind==='sack'||P.kind==='rush')?1:0,8,dt),thr=V.thr;
    a.after=(B,loc,arm)=>{const mvb=Math.sin(p.ph*12.566)*.012*Math.min(1,p.sp_/3),sway=Math.sin(V.t*2.1)*.005+mvb,run=clamp((p.sp_-2)/3,0,1);
      let ready=clamp((P.t-.28)*6,0,1);ready=ready*ready*(3-2*ready);if(m!=='live'&&m!=='done')ready=thr!=null?1:0;
      const hp=fp?[-.10,1.555+sway-run*.05,.47]:[-.11,1.36+sway,.36],pre=fp?[0,1.46+sway,.52]:[0,1.18+sway,.46],tk=[-.24,1.24+sway,.24];
      let c=lerp3(pre,hp,ready);c=lerp3(c,tk,tuck);const gap=mix(.115,.085,ready);let rh=[c[0]-gap,c[1]-.045*ready,c[2]-.07*ready],lh=[c[0]+gap,c[1]-.05*ready,c[2]-.045*ready];
      if(tuck>.02){lh=lerp3(lh,[.30,1.12+Math.sin(p.ph*6.283)*.10,.20+Math.cos(p.ph*6.283)*.18],tuck)}
      if(thr!=null){const w=clamp(1-(thr-.62)/.35,0,1);const e0=clamp(thr/.05,0,1),e1=clamp(thr/.2,0,1);rh=lerp3(rh,curve(THROW,thr),w*e0);lh=lerp3(lh,[.25,1.34-Math.min(.2,thr*.5),.24+.12*Math.max(0,.2-thr)],w*e1*e1*(3-2*e1));const tw=thr<.12?mix(0,-.32,clamp(thr/.07,0,1)):mix(-.32,.38,clamp((thr-.09)/.14,0,1))*clamp(1-(thr-.4)/.5,0,1);B.turn(R.ix.Spine2,qax([0,1,0],tw*(fp?.4:1)))}
      if(p.fallA<.3&&!p.rise){const f=1-p.fallA/.3,A1=loc(rh),A2=loc(lh);arm('Rarm',A1[0],A1[1],A1[2],-.6,f);arm('Larm',A2[0],A2[1],A2[2],.6,f)}
      V.hold=loc(c);V.handR=loc(rh)};
    p.update(dt,a)}
  for(const p of all)if(p.step){const[x,z,e,vx,vz]=p.step;p.step=null;if(V.recT>0)tracks.press(x/YD,S.P.yl-z/YD,.075,.15,p.yaw||0,clamp(e*.16,.15,.8));const D=Math.hypot(x-camera.position.x,z-camera.position.z);if(D<34&&V.recT>0)kick.userData.emit(x,.02,z,vx,vz,Math.min(4.2,e*.62),D<14?4:2,V.recT);if(p===me()&&!V.rp)A.foot(clamp(e*.035,0,.16));else if(V.chase&&P.car&&p===pl.rec[P.car.i])A.foot(.20)}
  moveBall(dt);stepProps(dt);
  const d=V.o3||(V.o3=new T.Object3D());let k=0;for(const p of all)for(const f of p.feet){const h=Math.max(0,f[1]-.1),s=clamp(.62-h*.9,0,.62);d.position.set(f[0],.014,f[2]);d.scale.set(s,1,s*1.25);d.rotation.set(0,p.yaw,0);d.updateMatrix();contacts.setMatrixAt(k++,d.matrix)}contacts.instanceMatrix.needsUpdate=true}
const qA=new T.Quaternion(),qB=new T.Quaternion(),vY=new T.Vector3(0,1,0),vD=new T.Vector3();
const armBall=pp=>{const B=pp.body,h=B.P(R.ix['R Hand']),s1=B.P(R.ix.Spine1),e=B.P(R.ix['R Forearm']);return[lerp3(add(h,[0,.02,0]),s1,.18),norm(v3sub(e,h))]};
function moveBall(dt){const P=S.P,m=S.mode,done=m==='done';let p,dir=null,spin=.6;V.spin+=dt*34;if(V.thr!=null)V.thr+=dt;if(m==='loose'||done&&P.kind==='fum'&&BL.on){ball.position.set(...BL.p);S.lb.x=BL.p[0]/YD;S.lb.y=-BL.p[2]/YD;S.lb.h=BL.p[1];S.lb.vx=BL.v[0]/YD;S.lb.vy=-BL.v[2]/YD;S.lb.v=Math.hypot(...BL.v)}const held=m==='live'||(done&&(P.kind==='sack'||P.kind==='rush'||(P.kind==='td'&&!P.car)));
  if(m==='pre'||m==='menu'||m==='over'){p=[-.02,.095,wz(-.6)-.62];dir=[0,.05,1];if(m==='pre'&&brkT()<.8)dir=[0,.05,1]}
  else if(held&&P.t<.34){const k=clamp(P.t/.34,0,1),a=[0,.12,wz(-.6)-.5],b=V.hold||[0,1.4,wz(-5)];p=lerp3(a,b,k);p[1]+=Math.sin(k*Math.PI)*.10;dir=norm(v3sub(b,a));spin=V.spin*.6}
  else if(held){const a=(V.tvw?V.qy:yaw)*.9+.9,hd=[Math.cos(a)*.8,.42,Math.sin(a)*-.5];p=V.hold||[0,1.4,0];dir=hd;const tu=V.tuck||0;if(tu>.02||pl.qb.fallA>.02||pl.qb.rise){const[b1,d1]=armBall(pl.qb),w=pl.qb.rise?1:Math.max(tu,clamp(pl.qb.fallA*4,0,1));p=lerp3(p,b1,w);dir=norm(lerp3(hd,d1,w))}}
  else if(m==='air'||(done&&P.ball&&!P.car&&P.kind!=='pick')){const b=P.ball,k=clamp(b.t/b.T,0,1);
    if(m==='air'){const q0=V.thr<.12&&!b.pop;if(q0){p=add(V.handR,[.03,.06,-.05]);V.rel=[...p];V.relT=b.t;dir=norm(lerp3([.35,.45,-.6],[.05,.25,-1],clamp(V.thr/.12,0,1)))}
      else{const T_=Math.max(.05,b.T-V.relT),t_=clamp(b.t-V.relT,0,T_),u=t_/T_,r0=V.rel,to=[wx(b.to.x),b.hz||1.42,wz(b.to.y)],vy0=(to[1]-r0[1])/T_+4.905*T_;p=[mix(r0[0],to[0],u),r0[1]+vy0*t_-4.905*t_*t_,mix(r0[2],to[2],u)];const v=[(to[0]-r0[0])/T_,vy0-9.81*t_,(to[2]-r0[2])/T_];V.bv=v;
        if(b.pop){const an=t_*11;dir=[Math.cos(an)*V.popA[0],Math.sin(an),Math.cos(an)*V.popA[1]];spin=t_*5}else{dir=norm(v);spin=V.spin;const w=Math.sin(V.spin*.5)*.03;dir=norm([dir[0]+w,dir[1]+Math.cos(V.spin*.5)*.03,dir[2]])}}
      V.ballV=mul(v3sub(p,V.ballP),1/Math.max(dt,.001))}
    else{if(!BL.on){ // the pass is dead but the ball is not: it keeps the speed it had, or loses most of it to a hand or a chest
        const v=V.bv||V.ballV||[0,0,-3],k=P.miss&&!P.dive?1:.28,q=ball.quaternion,sp=P.miss&&!P.dive?46:9;vD.set(0,1,0).applyQuaternion(q);BL.launch(V.ballP,[v[0]*k+rnd(1.4,-1.4)*(1-k),v[1]*k+(k<1?rnd(1.6,.2):0),v[2]*k],[q.x,q.y,q.z,q.w],[vD.x*sp+rnd(4,-4),vD.y*sp+rnd(4,-4),vD.z*sp+rnd(4,-4)])}p=BL.p}}
  else if(BL.on)p=BL.p;
  else if(done&&P.kind==='fum'&&P.fum.rec){const w=plOf(P.fum.rec);[p,dir]=armBall(w);V.car=(V.car||0)+dt;p=lerp3(V.ballP,p,clamp(V.car/.25,0,1))}
  else{const who=m==='ret'||P.kind==='pick'&&P.pk?plOf(P.ret||P.pk):P.car?pl.rec[P.car.i]:null;if(who){[p,dir]=armBall(who);V.car=(V.car||0)+dt;const w=clamp(V.car/.28,0,1);p=lerp3(V.ballP,p,w>=1?1:1-Math.pow(1-w,2))}else p=V.ballP}
  if(BL.on&&(m==='live'||m==='air'||m==='run'||m==='pre'))BL.on=false;V.ballP=[...p];ball.position.set(p[0],p[1],p[2]);{const far=(m==='air'||m==='run')&&!V.film?clamp(camera.position.distanceTo(ball.position)/22,0,1):0;ball.scale.setScalar(1+far*.7);uBall.value=far*.3}
  if(BL.on){ball.quaternion.set(...BL.q);if(BL.lastHit){const d=camera.position.distanceTo(ball.position);A.hit(190,clamp(BL.lastHit*.05/(1+d*.05),.02,.35),.07);BL.lastHit=0}}else if(dir){vD.set(dir[0],dir[1],dir[2]);qA.setFromUnitVectors(vY,vD);qB.setFromAxisAngle(vY,spin);qA.multiply(qB);if(m==='air'&&V.thr>.12)ball.quaternion.copy(qA);else ball.quaternion.slerp(qA,1-Math.exp(-dt*22))}}
/* ---------- kicks ----------
   Nothing here is scripted once the foot meets the ball: it is launched with a speed, an angle and a spin, and gravity, drag, wind, the posts and the net do the rest. */
const LEG=[[-.5,-.12,.10,0],[-.30,-.14,.18,-.20],[-.15,-.19,.52,-.56],[-.05,-.24,.20,-.20],[0,-.28,.10,.20],[.10,-.18,.62,.80],[.24,-.02,1.16,.84],[.48,-.05,.62,.60],[.72,-.10,.12,.30],[1,-.12,.10,0]];
const go=(a,x,y,sp,dt,acc=9)=>{const dx=x-a.x,dy=y-a.y,m=Math.hypot(dx,dy)||1,v=Math.min(sp,m*3.5);let ax=dx/m*v-(a.vx||0),ay=dy/m*v-(a.vy||0);const q=Math.hypot(ax,ay),l=acc*dt;if(q>l){ax*=l/q;ay*=l/q}a.vx=(a.vx||0)+ax;a.vy=(a.vy||0)+ay;a.x+=a.vx*dt;a.y+=a.vy*dt};
function kickSet(k){const P=S.P,fg=k.type==='fg',D=P.def.reduce((o,d)=>(o[d.id]=d,o),{}),set=(a,x,y)=>Object.assign(a,{x,y,x0:x,y0:y,vx:0,vy:0,phys:false,eng:false,stun:0,jk:0});PH.clear();BL.on=false;V.chase=0;V.film=false;
  P.ol.forEach((o,i)=>set(o,(i-2)*(fg?.98:1.5),-.6));const[a,b,c,d,kk]=P.rec;
  if(fg){set(a,-3.9,-1.2);set(d,3.9,-1.2);set(b,-2.95,-.7);set(c,2.95,-.7);set(P.qb,.66,-6.95);set(kk,-1.75,-9.9);P.dl.forEach((q,i)=>set(q,[-2.3,-.75,.75,2.3][i],.75));set(D.C1,-5.0,.8);set(D.C2,5.0,.8);set(D.N,-3.7,.75);set(D.S1,3.7,.75);set(D.M,-1.5,3.4);set(D.W,1.5,3.4);set(D.S2,0,Math.min(18,108-P.yl))}
  else{set(a,-19,-.4);set(d,19,-.4);set(b,-4.7,-.8);set(c,4.7,-.8);set(P.qb,1.9,-6.4);set(kk,0,-13);P.dl.forEach((q,i)=>set(q,[-3.6,-1.2,1.2,3.6][i],.8));set(D.C1,-18.6,1.8);set(D.C2,18.6,1.8);set(D.N,-6.4,1);set(D.S1,6.4,1);set(D.M,-2,4.6);set(D.W,2,4.6);set(D.S2,rnd(4,-4),Math.min(43,95-P.yl))}
  P.qb.jk=0;for(const[q,p]of agents())p.place(wx(q.x),wz(q.y),P.def.includes(q)||P.dl.includes(q)?0:Math.PI);if(fg)pl.qb.place(wx(P.qb.x),wz(P.qb.y),-Math.PI/2);
  V.kk={fg,C:fg?1.22:2.0,s:fg?-7:-13,t:null};net.o.visible=fg;net.c.on=0;V.tvw=null;V.tvc=null;V.endT=0;V.recT=0;V.t+=0;V.doink=0;V.lastG=null;kick.userData.clear();cut();if(fg)tip('fg','Tap when the marker is in the middle. Aim into the wind.')}
function kickPose(dt){const P=S.P,k=P.k,K=V.kk,done=S.mode==='done',fg=K.fg,C=K.C;V.t+=dt;if(done)V.endT+=dt;if(K.t!=null)K.t+=dt;const t=K.t??-1,u=t-C,sx=0,sz=wz(K.s),off=[...P.ol,...P.rec,P.qb],D=P.def.reduce((o,d)=>(o[d.id]=d,o),{}),kr=P.rec[4],kp=pl.rec[4],b=V.ballP;V.recT+=dt;
  // the ball on its way from the centre to the holder or the punter
  let p,dir=[0,1,0];const c0=[0,.10,wz(-.6)-.62];if(!BL.on&&K.hitT==null){
    if(fg){const spot=[sx,.147,sz];if(t<0){p=c0;dir=[0,.05,1]}else if(t<.42){const q=t/.42;p=lerp3(c0,[sx+.05,.42,sz-.12],q);p[1]+=Math.sin(q*Math.PI)*.18;dir=[Math.sin(t*30)*.2,Math.cos(t*30)*.2,1]}else{const q=clamp((t-.42)/.2,0,1),e=q*q*(3-2*q);p=lerp3([sx+.05,.42,sz-.12],spot,e);dir=lerp3([0,.1,1],[.02,1,.10],e)}
      if(u>=0){const a=k.aim*7*Math.PI/180+rnd(.012,-.012),e=(39+rnd(1.6,-1.6))*Math.PI/180,v=30.4+rnd(.5,-.5);kickOff(spot,[v*Math.cos(e)*Math.sin(a),v*Math.sin(e),-v*Math.cos(e)*Math.cos(a)],[0,0,0,1],[rnd(17,13),0,rnd(1.2,-1.2)]);p=BL.p}}
    else{const hx=wx(kr.x)-.10,hz=wz(kr.y)-.42;if(t<0){p=c0;dir=[0,.05,1]}else if(t<.70){const q=t/.70;p=lerp3(c0,[0,1.16,sz-.42],q);p[1]+=Math.sin(q*Math.PI)*.42;dir=[Math.sin(t*34)*.12,Math.cos(t*34)*.12,1]}else if(u<-.26){p=[hx,1.14,hz];dir=[.1,.15,-1]}else{const q=u+.26;p=[hx+.02,1.14-4.9*q*q*1.25,hz-.10*q/.26];dir=[.12,-.10,-1]}
      if(u>=0){const a=rnd(9,-9)*Math.PI/180,e=rnd(55,49)*Math.PI/180,v=rnd(28.4,25.8)*Math.sqrt(clamp((91-P.yl)/43,.45,1)),V0=[v*Math.cos(e)*Math.sin(a),v*Math.sin(e),-v*Math.cos(e)*Math.cos(a)],n=norm(V0);qA.setFromUnitVectors(vY,vD.set(...n));kickOff([p[0],Math.max(.5,p[1]),p[2]],V0,[qA.x,qA.y,qA.z,qA.w],n.map(q=>q*46))
        const g=new Ball();g.launch(BL.p,BL.v,BL.q,BL.w);g.wind=BL.wind;let n_=0;while(n_++<1400&&!(g.p[1]<1.35&&g.v[1]<0))g.step(1/120);K.land={x:g.p[0]/YD,y:-g.p[2]/YD,t:n_/120};K.fc=Math.abs(K.land.x)<25&&P.yl+K.land.y<93&&Math.random()<.62;p=BL.p}}}
  // people. The line holds, then everyone covers the kick
  const cover=!fg&&u>.12&&!done,rush=t>.06;for(const o of P.ol)if(cover)go(o,mix(o.x0,K.land.x,.55)+(o.x0)*.5,K.land.y-5,6.3,dt,6);else go(o,o.x0,o.y0-(rush&&!done?.45:0),2.5,dt);
  for(const q of[P.rec[0],P.rec[3]])if(!fg&&t>.1&&!done)K.land&&BL.hits>0?go(q,BL.p[0]/YD,-BL.p[2]/YD,7.6,dt,14):go(q,K.land?K.land.x+Math.sign(q.x0)*1.3:q.x0*.9,K.land?K.land.y-1.6:30,7.6,dt,8);else go(q,q.x0,q.y0-(rush?.4:0),2.5,dt);
  for(const q of[P.rec[1],P.rec[2]])if(cover)go(q,K.land.x+q.x0*1.2,K.land.y-4,6.6,dt,7);else go(q,q.x0,q.y0-(rush&&!done?.4:0),2.5,dt);
  P.dl.forEach((q,i)=>go(q,q.x0*.97,rush&&!done?(cover?q.y+2:u<0?-.05-(i%2)*.18:.2):q.y,cover?3:2.1,dt));
  for(const id of['C1','C2','N','S1','M','W']){const q=D[id],e=id[0]==='C'||id==='N'||id==='S1',s=Math.sign(q.x0)||1;if(fg)go(q,rush&&u<.15?(e?q.x0-s*Math.min(2.2,Math.max(0,t)*1.6):q.x0):q.x,rush&&u<.15?(e?.7-Math.max(0,t)*2.0:1.6):q.y,e?4.4:3,dt,10);else if(t>.1&&!done){const m=id[0]==='C'?P.rec[id==='C1'?0:3]:null;m?go(q,m.x-Math.sign(m.x0)*.8,m.y+.9,7.4,dt,9):go(q,K.land?mix(q.x,K.land.x,.5):q.x0,K.land?K.land.y-8:q.y0,5.6,dt,6)}}
  if(!fg&&K.land&&!K.got)go(D.S2,K.land.x,K.land.y+(K.fc?.35:2.4),7.2,dt,10);
  if(fg)go(P.qb,P.qb.x0,P.qb.y0,2,dt);else go(P.qb,cover?K.land.x*.3:P.qb.x0,cover?K.land.y-10:P.qb.y0,cover?6:2,dt,6);
  {const q=clamp((t-.36)/(C-.36),0,1);if(fg){if(u<0){const e=q*q*.62+q*.38;kr.x=mix(-1.75,-.33,e);kr.y=mix(-9.9,-7.22,e)}else{kr.y+=2.1*Math.exp(-u*4.2)*dt*2;kr.x+=.25*Math.exp(-u*4)*dt}}else if(t>.85){if(u<0){const e=clamp((t-.85)/(C-.85),0,1);kr.y=-13+e*e*2.5;kr.x=-.05*e}else kr.y+=2.6*Math.exp(-u*3)*dt}}
  if(K.vis!==0)physics(dt);const bp=BL.on?BL.p:p||b;
  for(const[a,o]of agents()){const D_=P.def.includes(a)||P.dl.includes(a),sp=Math.hypot(a.vx||0,a.vy||0),A_={x:wx(a.x),z:wz(a.y),look:bp,stance:'ready',face:sp>2.6?undefined:D_?0:Math.PI};
    if(P.ol.includes(a)||fg&&a!==kr&&a!==P.qb&&!D_){if(t<0)A_.stance=a===P.ol[2]?'center':'ol',A_.look=[A_.x,1,A_.z-4];else if(!cover&&!done){A_.stance='set';A_.quick=10;A_.hold=.6}}
    if(P.dl.includes(a)||fg&&D_&&a!==D.S2&&a!==D.M&&a!==D.W){if(t<0){A_.stance='dl';A_.look=[A_.x,1,A_.z+4]}else if(!cover&&!done){A_.stance='drive';A_.quick=10;A_.hold=P.dl.includes(a)?.5:.1;if(fg&&u>-.10&&u<.34){A_.hop=Math.max(0,.42*(1-((u-.12)/.22)**2));A_.hands={p:[A_.x,2.5,A_.z+.35],w:1};A_.hold=0}}}
    if(a===P.qb&&fg){A_.face=u<.35?-Math.PI/2:undefined;if(u<.35){A_.stance='dl';A_.quick=12;A_.look=[bp[0],.3,bp[2]];if(t>=0&&u<0&&p)A_.after=(B,loc,arm)=>{const w=clamp(t*6,0,1);arm('Larm',p[0]+.09,p[1]+(t>.6?.12:0),p[2]+.05,.3,w);arm('Rarm',p[0]+.07,p[1]+.02,p[2]-.10,-.3,w)}}else A_.stance='stand'}
    if(a===kr){if(fg)A_.face=t<.36||u>-.18?Math.PI:Math.atan2(1.4,-2.7);else A_.face=Math.PI;A_.turn=12;A_.look=u<.10?[bp[0],Math.min(.4,bp[1]),bp[2]]:bp;if(!fg&&t>.15&&u<-.2&&p)A_.hands={p:t<.70?lerp3(p,[0,1.16,sz-.42],.5):p,w:clamp((t-.3)*4,0,1)};if(t<.36&&fg)A_.stance='stand';if(u>-.36&&u<1)A_.after=(B,loc,arm)=>{const w=clamp((u+.36)*9,0,1)*clamp((1-u)/.3,0,1),h=fg?1:1.12,q=curve(LEG,u),f=loc([q[0],q[1]*(u>0?h:1),q[2]]);arm('Rleg',f[0],f[1],f[2],-.15,w,.25,1);const e=loc([.66,1.42,.22]),g=loc([-.46,1.10,-.40]);arm('Larm',e[0],e[1],e[2],.8,w*.85);arm('Rarm',g[0],g[1],g[2],-.8,w*.7)}}
    if(a===D.S2&&!fg){const near=K.land&&u>K.land.t-.7;if(near&&K.fc&&!K.got&&BL.on)A_.hands={p:BL.p,w:clamp((u-K.land.t+.7)/.4,0,1)};if(K.got)A_.carry=1;if(sp<1.5)A_.face=0}
    if(done){if(sp<1.5)A_.stance=['hips','stand','knees'][(a.x0|0)&1?0:1];if(fg&&P.made&&!D_&&V.endT>.5)A_.cheer=clamp((V.endT-.5-(Math.abs(a.x0)*.06))*3,0,1)}
    o.update(dt,A_)}
  crew.update(dt,S,V.ballP,V.endT,null);
  // where the ball is, and what it means
  if(BL.on){p=BL.p;if(!done&&K.hitT!=null){const y=-p[2]/YD;K.age=(K.age||0)+dt;
      if(fg){const g=goalZ(),q0=K.pz??p[2];if(q0>g&&p[2]<=g){const x=p[0],good=Math.abs(x)<2.82&&p[1]>3.05;K.res={good,why:good?'':Math.abs(x)<2.82?'Short':x<0?'Wide left':'Wide right'};K.rt=K.age}K.pz=p[2];if(!K.res&&(p[1]<.4&&K.age>1||K.age>7)){K.res={good:false,why:V.doink?'Off the post':'Short'};K.rt=K.age}if(K.res&&K.age>K.rt+.10)S.kicked(K.res)}
      else{const L=K.land,near=Math.hypot(D.S2.x-p[0]/YD,D.S2.y-y);if(K.fc&&p[1]<1.45&&BL.v[1]<0&&near<1.5){K.got=1;BL.on=false;A.hit(180,.4,.07);S.kicked({y:P.yl+y})}else{const oob=Math.abs(p[0])>26.67*YD&&p[1]<1.2,ez=P.yl+y>=100&&p[1]<1.2,m=off.some(a=>Math.hypot(a.x-p[0]/YD,a.y-y)<.9),v=Math.hypot(...BL.v);if(oob||ez||K.age>11||p[1]<.4&&(v<.5||v<7&&m))S.kicked({y:ez?100:P.yl+y})}}}
    if(BL.lastHit){A.hit(190,clamp(BL.lastHit*.05/(1+camera.position.distanceTo(ball.position)*.04),.02,.35),.07);BL.lastHit=0}ball.quaternion.set(...BL.q)}
  else if(K.got){[p,dir]=armBall(pl.def.S2);vD.set(...dir);ball.quaternion.setFromUnitVectors(vY,vD)}else if(p){vD.set(...norm(dir));qA.setFromUnitVectors(vY,vD);ball.quaternion.slerp(qA,1-Math.exp(-dt*26))}
  p=p||b;V.ballP=[...p];ball.position.set(...p);{const f=clamp(camera.position.distanceTo(ball.position)/40,0,1);ball.scale.setScalar(1+f*1.1);uBall.value=f*.6}
  for(const o of all)if(o.step){const[x,z,e,vx,vz]=o.step;o.step=null;kick.userData.emit(x,.02,z,vx,vz,Math.min(4.2,e*.62),2,V.recT)}stepProps(dt)}
function kickOff(p,v,q,w){V.kk.hitT=V.t;BL.wind=[windV[0]*.6,windV[1]*.6];BL.wet=Math.max(U.wet.value,U.snow.value);BL.launch(p,v,q,w);A.hit(96,1.25,.13);A.hit(330,.6,.06,1800);kick.userData.emit(p[0],.03,p[2],0,-3,3.4,16,V.recT)}
/* behind the kicker, then up with the ball */
function kickCam(dt,port){const K=V.kk,zs=wz(K.s),g=goalZ(),n=!K.cam,C=K.cam||(K.cam={}),fly=K.hitT!=null&&V.t-K.hitT>.10,b=V.ballP,sp=(k,v,r)=>{if(n)C[k]=v;return spring(C,k,v,r,dt)},far=Math.abs(g-zs),hw=clamp((zs-b[2])/far,0,1),ty=fly?mix(b[1]*.86,5.2,.15+hw*.55):port?3.0:2.7,tz=fly?mix(b[2],g,hw*.6):zs-16,tx=fly?mix(b[0],0,.25+hw*.2):0;
  camera.position.set(1.25,2.55,zs+(port?9.2:8.0));tmpV.set(sp('x',tx,5),sp('y',ty,fly?7:3),sp('z',tz,fly?7:5));camera.lookAt(tmpV);setFov(clamp(sp('f',fly?clamp(2*Math.atan((port?14:9.5)/(far+8))*180/Math.PI,12,port?52:32):port?52:32,fly?1.5:3),8,60));trauma=Math.max(0,trauma-dt);camera.userData.f=0;L.helmet.value=0;L.foc.value=camera.position.distanceTo(ball.position);L.blur.value=.35;yaw=0}
/* ---------- their possession ----------
   Played out by the rules engine from their own numbers, and shown on the field strip while the camera looks down on the bowl. */
function them(){const G=S.G,half=G.half,th0=G.them;G.half=false;const D=S.theirDrive();V.cpu={D,t:0,t0:D.t0,th0,q:D.q,end:.7+Math.max(1,D.path.length-1)*.42,done:false};S.setMode('cpu');clearHit();V.film=false;V.rp=null;V.kk=null;V.chase=0;V.tvw=null;PH.clear();BL.on=false;net.o.visible=false;zones.clear();contacts.visible=true;
  const P=S.P;P.k=null;P.car=P.ret=null;P.ball=null;P.rec.forEach(q=>{q.x=q.pts[0][0];q.y=q.pts[0][1]});P.def.forEach(q=>{q.x=q.ax;q.y=q.ay});P.dl.forEach(q=>{q.x=q.sx;q.y=1});P.ol.forEach(q=>{q.x=q.sx;q.y=-.6});P.qb.x=0;P.qb.y=-5;for(const[a,p]of agents()){a.phys=false;a.vx=a.vy=0;p.place(wx(a.x),wz(a.y),P.def.includes(a)||P.dl.includes(a)?0:Math.PI)}
  cut();A.level(1.05,.8);U.hype.value=.6;big(half?'Halftime':'');X.stopMusic(.3);if(half){X.pa(['q2'],.5);X.music('hymn',{delay:3.4})}else{X.pa([X.opp(G.opp)+'_ball',X.isAway()?'':'loud'],.3);if(!X.isAway())X.music('third',{delay:.3,g:.8})}board();ui()}
function stepDrive(dt){const C=V.cpu;C.t+=dt;const i=Math.min(C.D.path.length-1,Math.floor(Math.max(0,C.t-.7)/.42));if(i!==C.i){C.i=i;strip()}if(!C.done&&C.t>=C.end){C.done=true;const r=C.D.res,bad=r==='td'||r==='fg';if(X.isAway())bad?A.storm(.8):A.level(.2,.3);else if(bad){A.level(.15,.2);A.voice('aww');A.boo(.3)}else{A.burst(.8);A.level(1,.2)}X.pa([bad?X.opp(S.G.opp)+(r==='td'?X.isAway()?'_TD':'_td':'_fg'):X.isAway()?'':r==='time'||r==='quarter'?'':'stop'],.6);U.hype.value=bad?.1:.95;board();ui()}}
/* ---------- film room ---------- */
const M12=[0,1,2,4,5,6,8,9,10,12,13,14];
function record(){const n=V.rec.length,f=n>350?V.rec.shift():V.pool.pop()||{m:all.map(()=>new Float32Array(R.n*12)),b:new Float32Array(7),c:all.map(()=>[0,0,0]),v:0};if(n>350)V.fi=0;all.forEach((p,i)=>{const o=f.m[i],s=p.sk.next;for(let b=0,q=0,e=0;b<R.n;b++,e+=16)for(let z=0;z<12;z++)o[q++]=s[e+M12[z]];f.c[i][0]=p.chest[0];f.c[i][1]=p.chest[2];f.c[i][2]=p.chest[1]});ball.position.toArray(f.b,0);ball.quaternion.toArray(f.b,3);f.t=V.recT;V.rec.push(f)}
// film and replays both show the play between captured frames, so slow motion stays fluid
function showAt(t){const F=V.rec,n=F.length;let i=V.fi||0;if(i>n-2||F[i].t>t)i=0;while(i<n-2&&F[i+1].t<=t)i++;V.fi=i;const a=F[i],b=F[i+1],k=clamp((t-a.t)/Math.max(1e-4,b.t-a.t),0,1);U.now.value=t;
  all.forEach((p,j)=>{const A=a.m[j],B=b.m[j],o=p.sk.next;for(let b_=0,q=0,e=0;b_<R.n;b_++,e+=16)for(let z=0;z<12;z++,q++)o[e+M12[z]]=A[q]+(B[q]-A[q])*k;const x=mix(a.c[j][0],b.c[j][0],k),z=mix(a.c[j][1],b.c[j][1],k),y=mix(a.c[j][2],b.c[j][2],k);p.rc=[x,y,z];for(const q of[p.lod[0],p.lod[1],p.shadow,p.fp])if(q)q.boundingSphere.center.set(x,1,z);p.x=x;p.z=z});
  ball.position.set(mix(a.b[0],b.b[0],k),mix(a.b[1],b.b[1],k),mix(a.b[2],b.b[2],k));qA.fromArray(a.b,3);qB.fromArray(b.b,3);ball.quaternion.copy(qA).slerp(qB,k);ball.scale.setScalar(1);uBall.value=0;contacts.visible=false}
function playFilm(dt){const F=V.rec,n=F.length;if(n<2)return;if(!V.filmT)V.filmT=F[0].t;V.filmT+=dt*.74;const end=F[n-1].t;if(V.filmT>end+1.1){V.filmT=F[0].t+1e-3;V.fi=0}showAt(Math.min(V.filmT,end-1e-4))}
/* ---------- replay ----------
   The big moments are shown again from close by, slowest at the moment itself. The camera spot is chosen by trying a ring of places and keeping the one with the clearest view. */
function worthy(){const P=S.P,k=P.kind;return V.rec.length>12&&!P.slide&&!P.k&&(V.hl!=null||k==='fum'||k==='td'||k==='pick'||P.dive||((k==='sack'||k==='rush')&&P.hit)||(k==='catch'&&(P.gain>=15||P.hit&&Math.random()<.35)))}
function startReplay(){const P=S.P,F=V.rec,k=P.kind,q=k==='sack'||k==='rush',who=q||(k==='td'&&!P.car)?pl.qb:k==='pick'&&P.pk?pl.def[P.pk.id]:k==='fum'?plOf(P.fum.c):pl.rec[(P.car||P.ball?.r||{i:0}).i],an=V.hl??((k==='pick'||P.dive||(k==='td'&&P.yac<7))?V.ta??V.te:V.te),fi=all.indexOf(who),t0=Math.max(F[0].t,an-(q?.95:1.05)),t1=Math.min(F[F.length-1].t-.02,an+(k==='td'&&V.hl==null?1.5:1.2));if(!(t1-t0>.5))return false;
  const fr=F.filter(f=>f.t>=t0&&f.t<=t1&&f.t>an-.6&&f.t<an+.8).filter((f,i)=>i%3===0),port=camera.aspect<1;let best=null,bc=1e9;const tr=F.find(f=>f.t>=an)||F[F.length-1],hd=Math.atan2(tr.c[fi][0]-(F.find(f=>f.t>=an-.4)||F[0]).c[fi][0],tr.c[fi][1]-(F.find(f=>f.t>=an-.4)||F[0]).c[fi][1]);
  for(let a=0;a<14;a++)for(const d of[3.7,5.0]){const ang=a/14*6.2832+Math.random()*.2;let c=Math.random()*1.1+(d>4?.9:0)-Math.cos(ang-hd)*1.3;for(const f of fr){const o=f.c[fi],cx=o[0]+Math.sin(ang)*d,cz=o[1]+Math.cos(ang)*d;if(Math.abs(cx)>33)c+=3;for(let j=0;j<all.length;j++){if(j===fi)continue;const p=f.c[j],dx=p[0]-cx,dz=p[1]-cz,u=clamp((dx*(o[0]-cx)+dz*(o[1]-cz))/(d*d),0,1),e=Math.hypot(dx-(o[0]-cx)*u,dz-(o[1]-cz)*u);if(u<.82&&e<.62)c+=u<.4?2.2:1.1;if(Math.hypot(dx,dz)<1.0)c+=4}}if(c<bc){bc=c;best={ang,d}}}
  const o=tr.c[fi];V.rp={t:t0,t0,t1,an,fi,ang:best.ang,d:best.d*(port?1.12:1),h:rnd(1.35,.5),spin:(Math.random()<.5?-1:1)*rnd(.55,.3),f:null};V.fi=0;cut();return true}
function clearHit(){HIT.on=false;L.fade.value=L.dizzy.value=L.mud.value=L.hit.value=0;0}
function stepReplay(dt){const q=V.rp,g=Math.exp(-(((q.t-q.an)/.36)**2));q.t+=dt*mix(.82,.23,g);if(q.t>=q.t1){endReplay();return}showAt(q.t)}
function endReplay(){V.rp=null;V.fi=0;toFilm()}
function toFilm(){V.film=true;V.filmT=0;V.fi=0;clearHit();cut();big('');drawZones();ui()}
/* ---------- events ---------- */
function event(e,k){
  if(e==='huddle'){place();const G=S.G;if(!V.mu)X.setAway(G.wk%2===0);if(G.ot){G.ot=false;big('Overtime');X.pa(['ot'],.4)}else if(V.q&&G.q!==V.q&&G.q<5){big(S.ord(G.q)+' quarter');if(G.q===2)X.pa(['q1'],.4);if(G.q===4){X.pa(['q3'],2.6);X.one('train',.9,{pos:[90,8,-40],far:true});if(!X.isAway())A.burst(.8)}}V.q=G.q;if(!V.mu)radio();if(G.down===4)tip('kick','Fourth down: go for it, or kick.');else if(G.att>2)tip('eyes','Defenders follow your eyes. Look one way, throw the other.');if(!V.mu){A.calm();A.level(X.isAway()?.42:.12,1.2)}U.hype.value=.18;for(let i=0;i<9;i++)A.smack(rnd(.16,.05),rnd(2100,1200),rnd(.6,-.6),.12+rnd(.03));call(pl.ol[2],['lets'],.4,.15)}
  if(e==='audible'){X.one('q_kill',.8);X.coachStop();ribbon();ui();A.hit(300,.12,.05)}
  if(e==='snap'){X.paStop();X.coachStop();X.stopMusic(.2);X.cadStop();V.op=0;if(!X.one('q_go',1))A.hut();X.one('lace',.5,{at:0});kick.userData.clear();V.pool.push(...V.rec);V.rec=[];V.acc=0;V.recT=0;A.hit(140,.5,.12);A.level(X.isAway()?(S.G.down>=3?1.35:.95):.5,.5);U.hype.value=.45;for(let i=0;i<5;i++){const[v,q]=ear(pl.ol[i],.6);A.smack(v*.9,rnd(1300,600),q,.27+rnd(.09),.07);A.say(one(['ugh','oof']),v*rnd(.9,.5),q,0,.27+rnd(.12))}setTimeout(()=>A.hit(70,.8,.2),260)}
  if(e==='throw'){V.thr=0;if(S.dist(S.P.qb,S.P.ball.to)>25)A.voice('ooh');A.hit(420,.12,.09,2600);X.one('whoosh',.55);tYaw=null;{const d=S.P.def.map(q=>pl.def[q.id]);for(let i=0;i<3;i++)call(one(d),['ball'],.8,.22+i*.16+rnd(.08))}}
  if(e==='catch'){V.tc=V.ta=V.recT;V.cs=null;S.P.qb.ix=S.P.qb.iy=0;if(!V.tv){V.chase=1;cut();slow=.55}tip('run','Steer with the stick. Juke when a tackler gets close.');ui();A.smack(.55,1100,0,0,.06);A.smack(.3,2400,0,.01);A.hit(200,.3,.06);A.roar(.95,.2);A.burst(.55);U.hype.value=.9}
  if(e==='scramble'){A.roar(.8,.3);U.hype.value=.7;tYaw=null}
  if(e==='juke'){A.hit(310,.22,.10,1500);if(k.got){slow=Math.max(slow,.20);A.roar(1,.12);U.hype.value=Math.max(U.hype.value,.95);V.hl=V.recT}}
  if(e==='tackle'){tackle(k);{if(k.first&&plOf(k.on)===me()&&!V.tv){A.dull();X.one('helmet',.6)}const t=k.by&&plOf(k.by),c=k.on&&plOf(k.on),mine=c===me()&&!V.tv;if(t){const[v,q]=ear(t,1);A.smack(v*(k.first?1:.5),rnd(1500,800),q,0,.08);A.say('ugh',v*.8,q)}if(c)A.say('oof',mine?.85:ear(c,.8)[0],mine?0:ear(c)[1],mine?105:0,.04)}if(k.first)ui()}
  if(e==='fight'){const g=plOf(k)?.rag;if(g){g.fight=Math.min(1.6,g.fight+.55);A.hit(120,.25,.08)}}
  if(e==='broke'){A.hit(105,.8,.16);trauma=Math.max(trauma,.25);slow=Math.max(slow,.12);A.roar(1.1,.1);A.burst(.7);U.hype.value=1;V.hl=V.recT;ui()}
  if(e==='slip'){const p=plOf(k);if(p&&!p.rag&&!p.rise&&!V.k){const g=PH.add(p,.16),v=g.vel(),s=Math.hypot(...v)||1;g.mu=grip_()*.4;for(const i of[PI.LA,PI.LT,PI.RA,PI.RT,PI.LK,PI.RK])g.push(i,v[0]/s*1.9,.5,v[1]/s*1.9);k.phys=true;kick.userData.emit(p.x,.03,p.z,v[0],v[1],2.6,12,V.recT);A.hit(260,.12,.12,700)}}
  if(e==='lost'){const p=plOf(k);if(p){p.jolt=[(Math.random()-.5)*5,-3];kick.userData.emit(p.x,.03,p.z,p.vx||0,p.vz||0,2.8,14,V.recT)}}
  if(e==='bat'){A.hit(230,.5,.07);A.roar(.7,.1)}
  if(e==='pads'){const d=camera.position.distanceTo(tmpV.set(wx(k.x),1.2,wz(k.y)));A.hit(150,clamp(k.v*.05/(1+d*.10),.02,.5),.07,1250)}
  if(e==='pancake'){const p=plOf(k.who),b=plOf(k.by);if(p&&!p.rag){const g=PH.add(p,.5),dx=p.x-b.x,dz=p.z-b.z,m=Math.hypot(dx,dz)||1;g.mu=grip_();k.who.phys=true;for(const i of[PI.CH,PI.NK,PI.LS,PI.RS,PI.HD])g.push(i,dx/m*3.0,.3,dz/m*3.0);for(const i of[PI.PEL,PI.LP,PI.RP])g.push(i,dx/m*1.6,0,dz/m*1.6);A.hit(90,.5,.14)}}
  if(e==='fumble'){const v=k.c?plOf(k.c).rag?.vel():null,q=ball.quaternion;V.ta=V.te=V.recT;V.hl=V.recT;BL.wind=windV;BL.wet=U.wet.value;BL.launch([V.ballP[0],Math.max(.35,V.ballP[1]),V.ballP[2]],[(v?v[0]:0)*.6+rnd(2.4,-2.4),rnd(3.2,.8),(v?v[1]:0)*.6+rnd(2.4,-2.4)],[q.x,q.y,q.z,q.w],[rnd(12,-12),rnd(8,-8),rnd(12,-12)]);big('Fumble');A.roar(1.1,.1);A.voice('ooh');V.chase=0;U.hype.value=1}
  if(e==='recover'){const p=plOf(k);if(p&&!p.rag){const g=PH.add(p,.05),dx=BL.p[0]-p.x,dz=BL.p[2]-p.z,m=Math.hypot(dx,dz)||1;g.role='carry';k.phys=true;for(const i of[PI.CH,PI.NK,PI.HD,PI.LS,PI.RS])g.push(i,dx/m*1.5,-2.2,dz/m*1.5)}BL.on=false;V.car=0}
  if(e==='pick'){V.ta=V.recT;V.car=0;tYaw=null;if(X.isAway())A.storm(.7);else{A.roar(.35,.2);A.voice('aww');A.boo(.35)}A.hit(200,.5,.07);big('Intercepted')}
  if(e==='kick'){kickSet(k);X.coachStop();X.stopMusic();if(k.type==='punt')X.pa(['punt'],.1)}if(e==='strike'){V.kk.t=0;A.hut();A.hit(140,.5,.12)}
  if(e==='kicked'){V.endT=0;V.te=V.recT;const P=S.P;for(const[a]of agents())a.vx=a.vy=0;if(P.k.type==='fg'){if(P.made){A.erupt(.8);A.horn();U.hype.value=1.15;U.flash.value=1;setTimeout(()=>U.flash.value=0,3000);V.conf=0;U.confAt.value.set(0,0,wz(100)*.82);joy();big("It's good")}else{A.roar(.15,.3);if(!X.isAway())A.voice('aww');big(V.doink?'Off the post':k.why||'No good')}}else A.roar(.3,.3);if(P.k.type==='fg'){X.pa([P.made?(X.isAway()?'fgy':'fgy'):'fgn'],P.made?2.4:1);if(P.made&&!X.isAway())X.music('fan1',{delay:1.2})}setTimeout(A.whistle,300);board()}
  if(e==='pop'){V.rel=[...V.ballP];V.relT=0;const a=Math.random()*6.28;V.popA=[Math.cos(a),Math.sin(a)];A.hit(260,.4,.07);A.voice('ooh')}
  if(e==='lay'){const p=pl.rec[k.i],b=S.P.ball;if(!p.rag){const g=PH.add(p),dx=wx(b.to.x)-p.x,dz=wz(b.to.y)-p.z,m=Math.hypot(dx,dz)||1;g.role='dive';g.t=.12;g.blow(dx/m,dz/m,2.6,1.25,.75);g.blow(dx/m,dz/m,1.5,.7,.5)}}
  if(e==='knock'){k.by.phys=true;S.P.qb.phys=true;tackle({by:k.by,on:S.P.qb,first:true,late:true})}
  if(e==='end'){V.endT=0;const P=S.P;V.te=V.recT;if(V.ta==null&&P.ball)V.ta=V.recT;
    if(P.dive&&P.ball){const p=pl.rec[P.ball.r.i],b=P.ball;if(!p.rag){const g=PH.add(p),dx=wx(b.to.x)-p.x,dz=wz(b.to.y)-p.z,m=Math.hypot(dx,dz)||1;g.role='dive';g.blow(dx/m,dz/m,2.9,1.15,.55);g.blow(dx/m,dz/m,1.4,.6,.2)}}
    V.wasK=k;V.wasG=P.gain;announce(k);if(!X.isAway())A.voice(k==='pick'||k==='sack'?'aww':'');if(k==='sack'){if(X.isAway())A.burst2(.8);else if(Math.random()<.4)A.boo(.22)}if(k==='catch'&&P.gain>=12)call(one(pl.rec),['yeah'],.8,.9)
    if(k==='catch'){A.hit(75,1,.22);trauma=Math.max(trauma,.12);setTimeout(A.whistle,450);A.roar(P.lvUp?.9:.5,.4)}
    // a ball knocked away: both men were going up for it at full speed, so they collide like it
    if((k==='inc'||k==='tip')&&P.ball&&P.pk&&!P.dive&&!P.tipped&&Math.random()<.6){const c=pl.rec[P.ball.r.i],d=pl.def[P.pk.id];if(c&&d&&!c.rag&&!d.rag&&Math.hypot(c.x-d.x,c.z-d.z)<1.5){const C=PH.add(c,.35),D=PH.add(d,Math.random()<.5?.3:.9);C.mu=D.mu=grip_();P.ball.r.phys=P.pk.phys=true;const nx=c.x-d.x,nz=c.z-d.z,m=Math.hypot(nx,nz)||1;for(const i of[PI.CH,PI.NK,PI.LS,PI.RS])C.push(i,nx/m*2.2,.2,nz/m*2.2),D.push(i,nx/m*.8,0,nz/m*.8);D.grips.push({i:PI.LH,to:C,j:PI.CH,l:.3,t:.5,wait:.2,hp:.4});A.hit(95,.6,.14)}}
    if(k==='rush'){A.roar(P.lvUp?.95:.5,.3);setTimeout(A.whistle,600)}
    if(k==='td'){A.erupt(1);A.horn();joy();U.hype.value=1.15;U.flash.value=1;setTimeout(()=>U.flash.value=0,4000);V.conf=0;const f=P.car||P.qb;U.confAt.value.set(0,0,wz(f.y)*.82);big('Touchdown');setTimeout(()=>A.hit(80,.5,.3,500),200)}else if(P.lvUp)big('First down')
    if(k==='sack'){for(let i=0;i<4;i++)call(one(pl.dl),['yeah','lets'],.9,.5+i*.3);A.roar(.12,.3);setTimeout(A.whistle,700)}
    if(k==='pick'||k==='tip'||k==='inc'){A.hit(180,.4,.07);A.roar(.12,.25);U.hype.value=.1}if(k==='pick'||k==='fum')setTimeout(A.whistle,300);
    board()}}
function board(){const G=S.G,{ctx:g,tex}=stad.board,td=S.mode==='done'&&S.P.kind==='td',F=(w,s)=>g.font=`${w} ${s}px "Saira Condensed","Arial Narrow",Arial,sans-serif`,t=(s,x,y,z,c,a='center')=>{F(500,z);g.fillStyle=c;g.textAlign=a;g.fillText(s,x,y)},op=G.opp.toUpperCase();g.fillStyle='#070a12';g.fillRect(0,0,1024,640);g.textBaseline='middle';
  g.fillStyle='#4d0f1c';g.fillRect(0,0,506,300);g.fillStyle='#b9560f';g.fillRect(518,0,506,300);t('SUMMIT',253,62,78,'#fff');t(op,771,62,op.length>8?62:78,'#fff');t(G.us,253,196,190,'#fff');t(themShown(),771,196,190,'#fff');
  t(td?'TOUCHDOWN':G.poss==='them'?op+' BALL':S.ord(G.down)+' & '+(G.yl+G.togo>=100?'GOAL':G.togo),512,408,td?170:150,'#ffe9c4');g.fillStyle='#1a2233';g.fillRect(0,510,1024,130);t(qName(G.q)+'  '+S.clockText(G.t),44,578,86,'#9fc6e6','left');t(S.spotName(G.yl).toUpperCase(),980,578,72,'#9fc6e6','right');tex.needsUpdate=true}
const qName=q=>q>4?'OT':'Q'+q,themShown=()=>S.mode==='cpu'&&V.cpu&&!V.cpu.done?V.cpu.th0:S.G.them;
/* ---------- camera ---------- */
const filmFrom=new T.Vector3(),tmpV=new T.Vector3();
function cameraStep(dt){const P=S.P,m=S.mode,asp=camera.aspect,port=asp<1;U.cam.value.copy(camera.position);
  if(m==='menu'||m==='over'){const t=V.t*.05;camera.position.set(-6.5+Math.sin(t)*2.5,1.25,3.1+Math.cos(t)*.8);camera.lookAt(port?-1.2:1.0,port?.9:1.35,-1.5);setFov(port?56:38);L.foc.value=camera.position.distanceTo(tmpV.set(pl.ol[1].x,1.2,pl.ol[1].z));L.helmet.value=0;L.blur.value=.2;return}
  if(V.rp){const q=V.rp,p=all[q.fi].rc,b=ball.position,u=(q.t-q.t0)/(q.t1-q.t0),ty=Math.max(.45,p[1]*.86),k=q.f?1-Math.exp(-dt*7):1;q.f=q.f||[p[0],ty,p[2]];q.f[0]+=(p[0]-q.f[0])*k;q.f[1]+=(ty-q.f[1])*k;q.f[2]+=(p[2]-q.f[2])*k;const a=q.ang+q.spin*(u-.5),d=q.d*(1.06-.20*u);camera.position.set(q.f[0]+Math.sin(a)*d,Math.max(.35,q.h),q.f[2]+Math.cos(a)*d);camera.lookAt(q.f[0],q.f[1]+(port?.1:.05),q.f[2]);setFov(port?50:34);camera.userData.f=0;L.foc.value=camera.position.distanceTo(tmpV.set(p[0],p[1],p[2]));L.helmet.value=0;L.blur.value=.45;return}
  if(V.film){const f=P.car||(P.scr||P.kind==='sack'?{x:P.qb.x,y:Math.max(4,P.qb.y)}:null)||P.ball?.to||{x:0,y:8},d=port?31:23,h=port?22:14.5;const cy=clamp(f.y,6,28)*.5;camera.position.set(wx(f.x)*.18,h,wz(-9)+d*.45);camera.lookAt(wx(f.x)*.28,0,wz(cy+4));setFov(port?62:50);camera.userData.f=0;L.helmet.value=0;L.blur.value=.25;return}
  if(m==='cpu'){const t=V.cpu.t*.045-.55,z=stad.group.position.z;camera.position.set(Math.sin(t)*34,43,z+Math.cos(t)*60);camera.lookAt(0,-6,z-12);setFov(port?66:50);camera.userData.f=0;L.helmet.value=0;L.blur.value=.2;return}
  if(V.kk&&V.kk.fg){kickCam(dt,port);return}
  {const tw=tvWant();if(tw!==V.tvw){const f=V.tvw==null;V.tvw=tw;V.tvc=null;cut(f?1:.6);if(tw)clearHit();else{yaw=0;pitch=-.035;tYaw=tPitch=null}}if(tw){tvCam(dt,port);return}}
  if(V.chase&&P.car&&(m==='run'||m==='done'||m==='loose')){runCam(dt,port);return}
  L.helmet.value=1;const qp=pl.qb,hx=wx(P.qb.x),hz=wz(P.qb.y),sp=qp.sp_||0,amp=Math.min(1,sp/4.5)*RM,ph=qp.ph*6.283;
  // the head rides the stride: two dips per cycle, a little sway side to side
  let y=1.93+Math.cos(ph*2)*.026*amp-amp*.03+Math.sin(V.t*1.5)*.005,x=hx+Math.cos(yaw)*Math.sin(ph)*.020*amp,zz=hz-.02-Math.sin(yaw)*Math.sin(ph)*.020*amp,roll=Math.sin(ph)*.0055*amp;
  const lvx=(P.qb.vx||0)*Math.cos(yaw)+(P.qb.vy||0)*Math.sin(yaw);roll+=-spring(V,'ln',lvx,7,dt)*.0062*RM;
  if(!HIT.on&&((m==='air'&&P.ball)||m==='run'||(m==='done'&&P.kind!=='sack'&&P.kind!=='rush'&&(P.car||P.ball)))){const f=P.car||(P.kind==='pick'?P.pk:null),bt=P.ball&&m==='air'?clamp(1-P.ball.t/P.ball.T,0,1)*.6:0,t=f?[wx(f.x),1.3,wz(f.y)]:P.ball?lerp3(V.ballP,[wx(P.ball.to.x),1.4,wz(P.ball.to.y)],bt):V.ballP;tYaw=Math.atan2(-(t[0]-x),-(t[2]-hz));tPitch=clamp(Math.atan2(t[1]-y,Math.hypot(t[0]-x,t[2]-hz)),-.4,.3);if(m==='air'&&V.thr<.1){tYaw=tPitch=null}}
  if(tYaw!=null){const w=m==='live'||m==='pre'?11:m==='air'?9.5:7.5;CY.y=yaw;CY.p=pitch;yaw=spring(CY,'y',tYaw,w,dt);pitch=spring(CY,'p',tPitch??-.035,w,dt);if((m==='live'||m==='pre')&&Math.abs(tYaw-yaw)<.006)tYaw=null}else CY.y_v=CY.p_v=0;
  if(V.thr!=null&&V.thr<.5){const k=Math.sin(clamp(V.thr/.5,0,1)*Math.PI);roll+=.02*k*RM;y-=.022*k;zz-=.05*k*Math.cos(yaw);x-=.05*k*Math.sin(yaw)}
  if(P.slide&&m==='done'){const e=clamp(V.endT/.6,0,1),s=e*e*(3-2*e);y-=1.15*s;roll+=.05*s}
  trauma=Math.max(0,trauma-dt*1.25);
  if(HIT.on)hitCamera(dt,y);else{const s=trauma*trauma*RM,n=V.t;camera.position.set(x+wob(n,1)*.03*s,y+wob(n,2)*.03*s,zz);eQ.set(pitch+wob(n,3)*.05*s,yaw+wob(n,4)*.04*s,roll+wob(n,5)*.05*s,'YXZ');camera.quaternion.setFromEuler(eQ)}
  const look=m==='air'||m==='run'||m==='done';let vf;const tgt=HIT.on||P.kind==='sack'||P.kind==='rush'?null:P.car||P.ball?.to,td=tgt?Math.hypot(wx(tgt.x)-x,wz(tgt.y)-zz):6,hf=clamp(Math.atan(12/td)*180/Math.PI,21,40);if(port)vf=look&&tgt?clamp(hf*2.3,44,66):72;else vf=2*Math.atan(Math.tan((look&&tgt?hf:43)*Math.PI/180)/asp)*180/Math.PI;if(!camera.userData.f){camera.userData.f=vf;camera.userData.f_v=0}setFov(clamp(spring(camera.userData,'f',clamp(vf,11,76),5.5,dt),10,80));
  L.blur.value=mix(L.blur.value,HIT.on&&HIT.t<1.2?1.1:m==='live'||m==='pre'?.28:.8,Math.min(1,dt*8))}
/* ---------- broadcast cameras ----------
   Sideways phone: the main camera, high on the sideline. Upright phone: the cable camera behind the offense. An operator follows the play, so the picture always lags a little. */
function tvWant(){const m=S.mode,P=S.P;return V.tv||(m==='pre'&&started&&P.look<(P.brk||0)-.25&&!P.ask)||m==='ret'||(m==='loose'&&P.fum.t>.5)||(m==='done'&&(!!P.ret||P.kind==='fum'))||!!P.k}
function tvCam(dt,port){const P=S.P,m=S.mode,done=m==='done',c=P.car&&m!=='air'?P.car:m==='ret'||P.ret?P.ret:null,K=V.kk,n=!V.tvc,C=V.tvc||(V.tvc={});let fx=0,fy=1.5,w=31,up=0,fl=0,fk=.52;const bx=ball.position.x/YD,by=-ball.position.z/YD;
  if(K){fx=bx;fy=by;w=26+ball.position.y*1.05;up=ball.position.y*.62}else if(m==='loose'||done&&P.kind==='fum'){fx=bx;fy=by;w=19}else if(c){fx=c.x;fy=c.y+(done?0:(c.vy||0)*.42);w=done?16:c.phys?19:25;fl=done?2.6:4.6;fk=.78}
  else if(done&&P.ball){fx=P.ball.to.x;fy=P.ball.to.y;w=21}else if(m==='air'){fx=bx;fy=by+1;w=28}else if(m==='live'){const far=clamp(Math.max(...P.rec.map(r=>r.y)),6,24);fx=P.qb.x*.5;fy=mix(P.qb.y,far,.52);w=P.scr?26:clamp((far-P.qb.y)*YD+10,31,43)}else if(done&&P.hit){fx=P.qb.x;fy=P.qb.y;w=17}
  fy=Math.min(fy,112-P.yl);const go=(k,v,r)=>{if(n)C[k]=v;return spring(C,k,v,r,dt)};
  if(port){const X=go('x',wx(fx)*(c||m==='air'?1:.62),fl||(m==='air'?4.4:3.4)),Z=go('z',wz(fy),fl||(m==='air'?3.4:3.0)),h=go('h',done?8.5:12,1.6),b=go('b',done?13:20,1.6),zz=Math.max(Z+b,m==='live'?wz(P.qb.y)+13:-1e9);yaw=0;camera.position.set(X*.86,h,zz);camera.lookAt(X,.6+go('u',up,2.6),zz-(done?14:26));setFov(done?52:64)}
  else{const X=go('x',wx(fx)*fk,fl?3.6:3.2),Z=go('z',wz(fy),fl||(m==='air'?3.3:3.0)),W=go('w',w,m==='pre'?1.2:1.9);camera.position.set(56.5,19.2,V.tz);tmpV.set(X,1.1+go('u',up,2.6),Z);const D=camera.position.distanceTo(tmpV);camera.lookAt(tmpV);yaw=Math.atan2(camera.position.x-X,V.tz-Z);setFov(clamp(2*Math.atan(W/2/D/camera.aspect)*180/Math.PI,8,46))}
  trauma=Math.max(0,trauma-dt*1.6);camera.rotateX(wob(V.t*.4,1)*.0009*trauma);camera.userData.f=0;L.helmet.value=0;L.foc.value=camera.position.distanceTo(ball.position);L.blur.value=.35}
/* After the catch you are the receiver. You see the ball into your hands, the head snaps upfield, and from then on the view rides his stride.
   When somebody hits him, the same physics that throws his body around throws the view around. */
function runCam(dt,port){const P=S.P,c=P.car,p=pl.rec[c.i],m=S.mode,done=m==='done',sp=p.sp_||0,amp=clamp(sp/6.5,0,1)*RM,ph=p.ph*6.283;L.helmet.value=1;
  if(!V.cs){const tq=Math.atan2(-(pl.qb.x-p.x),-(pl.qb.z-p.z));V.cs={y:clamp(tq,-1.15,1.15),p:-.34,n:0,lk:0,rs:0};yaw=V.cs.y;pitch=V.cs.p;camera.userData.f=0}const C=V.cs;C.n+=dt;
  if(HIT.on&&p.rag){hitCamera(dt,0);C.y=yaw;setFov(port?78:58);L.blur.value=mix(L.blur.value,HIT.t<1.2?1.1:.5,Math.min(1,dt*8));return}
  if(HIT.on&&!p.rag){clearHit();const f=camera.getWorldDirection(fwdV);C.y=Math.atan2(-f.x,-f.z);C.y_v=0;C.p=Math.asin(clamp(f.y,-1,1));C.p_v=0;C.rs=camera.position.y;C.rt=1}
  const h=Math.atan2(-(c.vx||0),Math.max(2.2,c.vy||0)),td=P.kind==='td';C.lk*=drag?1:Math.exp(-dt*2.2);
  const wy=C.n<.10?C.y:done?(td?C.y+Math.sin(V.endT*.8)*.35*Math.min(1,V.endT):C.y):clamp(h,-1.05,1.05)*.85+C.lk;spring(C,'y',wy,C.n<.6?9.5:5.2,dt);spring(C,'p',done?(td?.10:-.06):-.045-(c.stum>0?.16:0),C.n<.5?7:5,dt);yaw=C.y;pitch=C.p;
  C.rt=Math.max(0,(C.rt||0)-dt*2.6);const hd=1.845*p.body.k,fx=-Math.sin(yaw),fz=-Math.cos(yaw);let y=hd+(p.body.B_hop||0)+Math.cos(ph*2)*.040*amp-amp*.05+Math.sin(V.t*1.5)*.005;if(C.rt>0)y=mix(y,Math.min(y,C.rs),C.rt);
  const sw=Math.sin(ph)*.030*amp,lvx=(c.vx||0)*Math.cos(yaw)+(c.vy||0)*Math.sin(yaw),roll=Math.sin(ph)*.013*amp-spring(C,'ln',lvx,8,dt)*.017*RM;trauma=Math.max(0,trauma-dt*1.25);const s=trauma*trauma*RM,n=V.t,fw=.05;
  camera.position.set(p.x+fx*fw+Math.cos(yaw)*sw+wob(n,1)*.04*s,y+wob(n,2)*.04*s,p.z+fz*fw-Math.sin(yaw)*sw);eQ.set(pitch+Math.sin(ph*2+.6)*.010*amp+wob(n,3)*.055*s,yaw+wob(n,4)*.045*s,roll+wob(n,5)*.055*s,'YXZ');camera.quaternion.setFromEuler(eQ);
  const vf=(port?78:57)+amp*4;if(!camera.userData.f){camera.userData.f=vf;camera.userData.f_v=0}setFov(spring(camera.userData,'f',vf,4,dt));L.foc.value=9;L.blur.value=mix(L.blur.value,.75,Math.min(1,dt*6))}
/* the old view from behind his shoulder, kept for the broadcast side of things */
function chaseCam(dt,port){const P=S.P,c=P.car,p=pl.rec[c.i],done=S.mode==='done',g=p.rag,x=g?g.x[0]:p.x,z=g?g.x[2]:p.z,y=g?Math.max(.35,g.x[1]):.95;if(!V.cs)V.cs={y:0,x,z,h:y,d:port?4.6:3.9,k:2.7,n:0};const C=V.cs;C.n+=dt;
  if(!done){const h=Math.atan2(-(c.vx||0),Math.max(2.4,c.vy||0));spring(C,'y',clamp(h,-.8,.8)*.62,3.0,dt)}else spring(C,'y',C.y+(P.kind==='td'?.16:.10),1.6,dt);
  spring(C,'x',x,done?7:15,dt);spring(C,'z',z,done?7:15,dt);spring(C,'h',y,8,dt);spring(C,'d',done?(port?4.4:3.7):(port?4.6:3.9),2.2,dt);spring(C,'k',done?(P.kind==='td'?2.0:1.45):2.7,2.4,dt);
  yaw=C.y;pitch=-.05;const sx=-Math.sin(C.y),sz=-Math.cos(C.y),bob_=done?0:Math.sin(p.ph*12.566)*.018,s=trauma*trauma*RM,n=V.t;trauma=Math.max(0,trauma-dt*1.25);const side=port?.18:.55;
  camera.position.set(clamp(C.x-sx*C.d-sz*side,-34,34)+wob(n,1)*.05*s,C.k+bob_+wob(n,2)*.05*s,C.z-sz*C.d+sx*side);const ah=done?.1:4.6;tmpV.set(C.x+sx*ah,done?Math.max(.5,C.h):1.0,C.z+sz*ah);camera.lookAt(tmpV);camera.rotateZ(wob(n,3)*.03*s);
  setFov(port?60:done?43:48);camera.userData.f=0;L.helmet.value=0;L.foc.value=camera.position.distanceTo(axV.set(x,1.1,z));L.blur.value=mix(L.blur.value,.55,Math.min(1,dt*6))}
/* ---------- getting hit ---------- */
const me=()=>V.chase&&S.P.car?pl.rec[S.P.car.i]:pl.qb;
const HIT={on:false},CY={y:0,p:0,y_v:0,p_v:0},eQ=new T.Euler(),axV=new T.Vector3(),tQ=new T.Quaternion(),vQ=new T.Quaternion();let trauma=0;
const wob=(t,s)=>Math.sin(t*11.3+s*1.7)*.6+Math.sin(t*17.9+s*4.1)*.4;
function hitStart(h,k){if(HIT.on)return;const dx=h.x,dz=-h.y,f=-dx*Math.sin(yaw)-dz*Math.cos(yaw),r=dx*Math.cos(yaw)-dz*Math.sin(yaw),p=clamp(h.v/6,.5,1.3)*k;
  Object.assign(HIT,{on:true,t:0,dx,dz,f,r,p,th:.03,om:1.0+p*1.15,fx:camera.position.x,fz:camera.position.z,sl:h.v*.26*k,g:0,wp:0,wpv:f*8.5*p,wr:0,wrv:r*8*p+rnd(1.2,-1.2),wy:0,wyv:-r*4*p+rnd(1.6,-1.6),y0:camera.position.y,ro:0,rs:rnd(1,-1),q0:null,lt:-9,tg:0});
  trauma=1;slow=.16;A.hit(120,.75,.11,1500);A.hit(190,.5,.07,2600);L.dizzy.value=.55;tYaw=null;try{navigator.vibrate?.([50,30,90])}catch(e){}}
function hitCamera(dt,y){const H=HIT,g=me().rag;H.t+=dt;if(!g){HIT.on=false;return}
  const X=g.x,U=g.frame(PI.CH),b=PI.HD*3,mx=mM.set(U[0],U[3],U[6],0,U[1],U[4],U[7],0,U[2],U[5],U[8],0,0,0,0,1);tQ.setFromRotationMatrix(mx);
  if(!H.q0){H.q0=tQ.clone().invert();H.v0=camera.quaternion.clone();H.q=camera.quaternion.clone();H.p=camera.position.clone();H.off=camera.position.clone().sub(axV.set(X[b],X[b+1],X[b+2]))}
  // the view turns exactly as much as the chest does, through a neck that lags a little
  vQ.copy(tQ).multiply(H.q0).multiply(H.v0);H.q.slerp(vQ,1-Math.exp(-dt*(H.t<.12?22:H.g?4.5:11)));
  const e=clamp(H.t/.25,0,1),k0=1-e;axV.set(X[b]+H.off.x*k0,X[b+1]+H.off.y*k0-.05*e,X[b+2]+H.off.z*k0);H.p.lerp(axV,1-Math.exp(-dt*(H.g?11:28)));
  // every time the body meets the turf, you feel it
  if(g.contact>(H.g?3:1.5)&&H.t-(H.lt||-9)>(H.g?.7:.2)){H.lt=H.t;const c=clamp(g.contact/5,0,1.1);trauma=Math.min(.8,trauma+c*(H.g?.1:.45));{const j=H.g?.15:.45;H.wpv+=5*c*j*(H.f<0?1:-1);H.wrv+=rnd(5,-5)*c*j;H.wyv+=rnd(2,-2)*c*j}A.hit(85,.22+.3*c,.13,500);if(!H.g&&c>.3){H.g=1;H.tg=H.t;L.fade.value=.10+.16*c;L.dizzy.value=.45;L.mud.value=clamp(.35+H.f*.55+c*.35,.12,1);L.hit.value=.5;try{navigator.vibrate?.(140)}catch(_){}}}
  const spr=(k,v,s,d)=>{const n=4,h=dt/n;for(let i=0;i<n;i++){H[v]+=(-s*H[k]-d*H[v])*h;H[k]+=H[v]*h}};spr('wp','wpv',60,12);spr('wr','wrv',50,11);spr('wy','wyv',50,11);
  const lie=H.g?clamp((H.t-H.tg-.35)/1.2,0,1):0,ls=lie*lie*(3-2*lie);fwdV.set(0,0,-1).applyQuaternion(H.q);const nk=(fwdV.y>.55?-.42*(fwdV.y-.55)/.45:fwdV.y<-.35?.95*(-fwdV.y-.35)/.65:0)*ls,s=trauma*trauma*RM,n=V.t,br=Math.sin(H.t*3.4)*.010*ls,k=mix(1,RM,.6)*.55;
  camera.position.set(H.p.x+wob(n,1)*.045*s,Math.max(.17,H.p.y)+br+wob(n,2)*.035*s,H.p.z+wob(n,3)*.045*s);eQ.set(H.wp*k+nk+wob(n,4)*.075*s,H.wy*k+wob(n,5)*.05*s,H.wr*k+wob(n,6)*.08*s,'YXZ');vQ.setFromEuler(eQ);camera.quaternion.copy(H.q).multiply(vQ);
  L.fade.value=Math.max(0,L.fade.value-dt*(L.fade.value>.35?4.2:1.4));L.hit.value=Math.max(0,L.hit.value-dt*.5);L.dizzy.value=Math.max(0,L.dizzy.value-dt*.42)}
const mM=new T.Matrix4();
const lampV=new T.Vector3(),fwdV=new T.Vector3();
function adapt(dt){camera.getWorldDirection(fwdV);U.fwd.value.set(fwdV.x,fwdV.z);if(Q.key2){key2.shadow.autoUpdate=false;if(V.sk=!V.sk)key2.shadow.needsUpdate=true}let g=0;const z=stad.group.position.z;for(const b of stad.banks){lampV.copy(b);lampV.z+=z;lampV.sub(camera.position).normalize();g=Math.max(g,Math.pow(clamp((lampV.dot(fwdV)-.72)/.28,0,1),2))}if(U.sunOn.value){fwdV.normalize();g=Math.max(g*.2,Math.pow(clamp((U.sun.value.dot(fwdV)-.70)/.30,0,1),2))}L.exp.value=mix(L.exp.value,expBase*(1.16-.36*g),1-Math.exp(-dt*(g>.4?2.6:1.3)));assets.lodD=Q.lodD*clamp(46/camera.fov,1,3);L.drops.value=V.film||V.rp||V.tvw||V.kk||S.mode==='cpu'?0:WEATHER[wx_].drops;U.sz.value=z;if(sun.visible)sun.position.copy(camera.position).addScaledVector(U.sun.value,390);
  if(breath.visible){const P_=breath.userData.p,F_=breath.userData.f;all.forEach((p,i)=>{if(p===me()&&!V.film&&!V.rp&&!V.tvw){P_.setXYZW(i,camera.position.x-Math.sin(yaw)*.32,camera.position.y-.22,camera.position.z-Math.cos(yaw)*.32,p.idle);F_.setXYZW(i,-Math.sin(yaw)*.8,-.1,-Math.cos(yaw)*.8,.30);return}const b=p.body,h=R.ix.Head,q=qmul(b.Q(h),[R.ibq[h*4],R.ibq[h*4+1],R.ibq[h*4+2],R.ibq[h*4+3]]),f=qrot(q,[0,0,1]),c=b.P(h);P_.setXYZW(i,c[0]+f[0]*.17,c[1]+.035,c[2]+f[2]*.17,p.idle);F_.setXYZW(i,f[0],f[1]*.5,f[2],.24+p.tw*.05)});P_.needsUpdate=F_.needsUpdate=true}}
const vpM=new T.Matrix4();
function track(){camera.updateMatrixWorld();U.pvp.value.copy(U.vp.value);U.vp.value.copy(vpM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));if(skipV){skipV=0;U.pvp.value.copy(U.vp.value)}}
function setFov(f){if(Math.abs(camera.fov-f)>.01){camera.fov=f;camera.updateProjectionMatrix()}}
function lights(){const P=S.P,f=V.rp&&V.rp.f?-V.rp.f[2]/YD+1.5:P.car&&(S.mode==='run'||S.mode==='done')?P.car.y:P.ret?P.ret.y:P.k&&V.kk?(V.kk.fg?-4:-ball.position.z/YD):P.scr?P.qb.y+4:10,z=Math.round(wz(clamp(f,V.rp?-12:10,96)-1.5)*2)/2;for(const l of[key,key2,...rims]){const p=l.userData.p;l.position.set(p[0],p[1],p[2]+z);l.target.position.set(0,0,z);l.target.updateMatrixWorld()}}
/* ---------- loop ---------- */
let last=0,acc=0,ft=16,ftN=0,dprK=1,slow=0,fast=0,settle=0,dtS=1/60,debt=0;
function tick(dt){const m=S.mode;if(slow>0){slow-=dt;dt*=.42}
  if(m==='live'||m==='run')drive();if(S.P)S.P.gaze=m==='live'&&!V.tv?clamp(-Math.tan(clamp(yaw,-1.3,1.3)),-2.6,2.6):null;if(m!=='menu'&&m!=='over'&&!paused&&!(m==='pre'&&!started))S.step(dt);
  if(S.mode==='cpu')stepDrive(dt);
  if(S.mode==='done'&&!S.P.k&&!V.film&&!V.rp&&V.endT>(S.P.kind==='sack'||S.P.kind==='rush'?3.0:S.P.kind==='td'?4.2:S.P.hit?2.9:2.1)&&(!HIT.on||HIT.t>2.4)&&V.rec.length>4){if(!V.rpd&&(V.rpd=1)&&worthy()&&startReplay()){clearHit();big('');ui()}else toFilm()}
  sidelines(dt);voices(dt);
  if(V.rp)stepReplay(dt);else if(V.film)playFilm(dt);else{U.now.value=V.recT;contacts.visible=true;pose(dt);const mm=S.mode;if(mm!=='pre'&&mm!=='menu'&&mm!=='over'&&mm!=='cpu'){V.recT+=dt;V.acc+=dt;if(!S.P.k&&(V.acc>=(mm==='done'&&V.endT<.9?1/62:1/31)||!V.rec.length)){V.acc=0;record()}}}if(tier)stepTowels(dt);stepNet(dt);
  cameraStep(dt);lights();adapt(dt);L.cut.value=0;U.conf.value=V.conf!=null?(V.conf+=dt):-1;if(V.conf>11)V.conf=null;conf.visible=V.conf!=null&&!V.film&&!V.rp;{const w=S.mode==='menu'||S.mode==='over'?.9:V.rp?1:V.film?0:0;L.dof.value=V.rp?1:mix(L.dof.value,w,Math.min(1,dt*7));if(!w&&L.dof.value<.02)L.dof.value=0}showAim();meterUi();U.td.value=mix(U.td.value,S.mode==='done'&&S.P.kind==='td'?1:0,Math.min(1,dt*6));
  const fp=S.mode!=='menu'&&S.mode!=='over'&&S.mode!=='cpu'&&!V.film&&!V.rp&&!V.tvw&&!V.kk,mine=me();for(const p of all){p.show(camera.position,fp&&p===mine);if(fp&&p!==mine&&!p.rag){const dx=p.x-camera.position.x,dz=p.z-camera.position.z;if(dx*dx+dz*dz<(HIT.on?.14:.36))for(const o of p.lod)o.visible=false}}if(fp&&S.P.slide&&mine===pl.qb)pl.qb.fp.visible=false;
  const ra=ribbons.userData.a;if(ra){const mm=S.mode;ra.value=mix(ra.value,mm==='pre'&&(!V.tvw||V.tv)&&S.P.look>S.P.brk-.4?.85:V.film?.5:0,Math.min(1,dt*(mm==='live'?2.2:6)))}
  ribbons.visible=S.mode!=='menu'&&S.mode!=='over'&&S.mode!=='cpu'&&!V.rp&&!V.chase&&!S.P.k;U.hype.value=mix(U.hype.value,S.mode==='pre'?.2:U.hype.value,Math.min(1,dt*.5))}
/* The sideline is alive: people back away from a play that comes at them, and each bench gets up for its own team */
function sidelines(dt){const P=S.P,m=S.mode,zo=stad.group.position.z,K=V.sl||(V.sl={k:0,a:0,b:0}),q=push.value;let b=null,far=0;if(P&&m!=='pre'&&m!=='menu'&&m!=='over'&&m!=='cpu'&&!P.k)for(const o of[P.car,P.ret,m==='live'||P.kind==='sack'||P.kind==='rush'?P.qb:null,P.tk,m==='loose'?S.lb:null]){if(!o)continue;const p=o===S.lb?null:plOf(o),x=S.fin(p?p.x:wx(o.x),0,'sideline'),z=S.fin((p?p.z:wz(o.y))-zo,0,'sideline'),e=Math.max(Math.abs(x)-22.2,Math.abs(z)-53.5);if(e>far){far=e;b=[x,z]}}
  if(b){q.x=mix(q.x,b[0],K.k<.05?1:Math.min(1,dt*9));q.y=mix(q.y,b[1],K.k<.05?1:Math.min(1,dt*9))}K.k=mix(K.k,b?clamp(far/1.8,0,1):0,Math.min(1,dt*(b?7:1.6)));q.z=K.k;
  const d=m==='done'&&P,go=m==='run'&&P.car&&P.car.y>12?.55:0,A_=d&&(P.kind==='td'||P.kind==='kick'&&P.made)?1:d&&P.lvUp?.55:go,B_=d&&(P.kind==='pick'||P.kind==='sack'||P.lost)?.95:m==='ret'?.8:0;K.a=mix(K.a,A_,Math.min(1,dt*(A_?3:.8)));K.b=mix(K.b,B_,Math.min(1,dt*(B_?3:.8)));cheer.value.set(K.a,K.b)}
/* what you hear from the men around you: how near, and on which side */
function ear(p,k=1){const e=camera.matrixWorld.elements,dx=p.x-camera.position.x,dz=p.z-camera.position.z,d=Math.hypot(dx,dz)||1;return[k*clamp(2.6/(1.6+d*.55),0,1),(dx*e[0]+dz*e[2])/d*.8]}
const one=a=>a[Math.random()*a.length|0],SH_={mike:'mike',watch:'pre',here:'pre',hey:'pre',ball:'ball',go:'go',yeah:'nice',lets:'lets'},call=(p,w,k=.5,at=0)=>{if(p){const w0=one(w);if(X.has('d1_mike')){X.shout(SH_[w0]||'lets',p,Math.min(1.1,k*1.25),at);return}const[v,q]=ear(p,k);A.say(one(w),v,q,p.vo||(p.vo=135+Math.random()*95),at)}};
const joy=()=>{for(let i=0;i<5;i++)call(one([...pl.rec,...pl.ol]),['yeah','lets'],.5,.9+i*.5+rnd(.3));for(let i=0;i<8;i++)A.smack(rnd(.3,.12),rnd(1900,900),rnd(.6,-.6),.7+rnd(2.2))};
function voices(dt){X.listen(camera.matrixWorld.elements);talkUp(dt);const m=S.mode,P=S.P,K=V.vo||(V.vo={a:1,b:0,s:0,i:0,w:0});if(!P||P.k||V.film||V.rp||m==='menu'||m==='over'||m==='cpu')return;const D=P.def.map(d=>pl.def[d.id]),fp=!V.tv&&!V.tvw;
  // before the snap the defense sorts itself out loud, and your line answers
  if(m==='pre'&&P.look>.9&&(K.a-=dt)<0){K.a=rnd(1.7,.5);Math.random()<.72?call(one(D),['mike','watch','here','hey'],.62):call(pl.ol[2],['mike','here'],.5)}
  // in the trenches
  if((m==='live'||m==='air')&&(K.a-=dt)<0){K.a=rnd(.42,.14);const[v,q]=ear(one([...pl.ol,...pl.dl]),.42);A.say(one(['ugh','oof']),v*rnd(1,.4),q);if(Math.random()<.6)A.smack(v*.45,rnd(1700,700),q)}
  if(m==='run'&&(K.a-=dt)<0){K.a=rnd(1.0,.4);Math.random()<.55?call(one(pl.rec),['go','go','here'],.55):call(one(D),['hey','watch'],.5)}
  if(!fp)return;const mv_=m==='live'||m==='run'||m==='air',u=me(),sp=mv_?u.sp_||0:0;K.w=mix(K.w,clamp(clamp(sp/6,0,1)+(P.heat>.6?.3:0)+(HIT.on?.5:0),0,1),Math.min(1,dt*.5));
  if((K.b-=dt)<0){K.i^=1;K.b=mix(1.7,.46,K.w);A.breath(.018+K.w*.085,K.i)}
  // cleats closing in behind you
  if(m==='run'&&(K.s-=dt)<0){K.s=.105;let b=null,bd=9;for(const p of D){const d=Math.hypot(p.x-u.x,p.z-u.z);if(d<bd&&!p.rag){bd=d;b=p}}if(b&&b.sp_>3)A.foot(.42*clamp(1.3-bd/7,0,1))}}
/* the run of a play as it is heard: band out, cadence, receivers calling for it */
function talkUp(dt){const m=S.mode,P=S.P,G=S.G;if(!P||!G||V.film||V.rp)return;
  if(m==='pre'&&!P.k){if(P.look>P.brk-.5&&!P.xm){P.xm=1;X.stopMusic(.8);if(X.isAway())A.level(G.down>=3?1.45:.85,.9);else A.level(.10,.6)}if(P.look>P.brk+1.1&&!P.xc){P.xc=1;X.cadence(X.isAway()&&G.down>=3)}
    if(P.look>P.brk-1.0&&!P.xb){P.xb=1;X.one(X.pick(['q_brk','q_brk2']),.6);for(let i=0;i<8;i++)A.smack(rnd(.3,.12),rnd(2000,1300),rnd(.6,-.6),1.15+rnd(.03))}}
  if(m==='live'&&P.t>1.25&&!P.scr&&(V.op=(V.op||0)-dt)<0){let b=null,s=3.4;for(const r of P.rec){const d=S.near(r)[0];if(r.y>1&&d>s){s=d;b=r}}if(b){V.op=1.9;X.shout('open',plOf(b),1.5)}else V.op=.25}}
/* what the announcer reads after the whistle */
function announce(k){const G=S.G,P=S.P,n=P.ball?plOf(P.ball.r):null,N=n?.no,aw=X.isAway(),o=X.opp(G.opp),L=[],next=P.lost?null:P.lvUp?(aw?'fda':X.pick(['fd1','fd2','fd3'])):X.dn(G);
  if(k==='td')L.push(aw?'tda':P.car&&N?'td'+N:'tdq',P.xp?'xp':'');
  else if(k==='catch')L.push(N?'pc'+N:'',X.gain(P.gain),next);else if(k==='rush')L.push('run',X.gain(P.gain),next);else if(k==='sack')L.push('sack',X.gain(P.gain),next);
  else if(k==='inc'||k==='away')L.push(k==='inc'&&N?'in'+N:'inc',next);else if(k==='tip')L.push('tip',next);else if(k==='pick')L.push('int',o+'_ball');else if(k==='fum')L.push('fum',P.lost?o+'_ball':next);
  if(P.lost&&G.down>4||P.lost&&['catch','rush','sack','inc','away','tip'].includes(k))L.push('downs',o+'_ball');
  if(S.late()&&V.two!==G.q){V.two=G.q;L.push('two')}X.pa(L,k==='td'?4.2:P.lvUp?1.5:1.1);
  if(aw){if(k==='td')X.stopMusic();return}
  if(k==='td')X.music('hymn',{delay:2.6,g:1.15});else if(P.lvUp){X.music(X.pick(['fan1','fan2']),{delay:.5});A.burst(.6)}else if(!P.lost&&Math.random()<.55)X.music(X.pick(['cad1','cad2','jam1','jam2']),{delay:2.2,g:.8})}
/* the coach gets fifteen seconds in your ear */
function radio(){const G=S.G,P=S.P,w=V.wasK,red=G.yl>=80,L=[X.pick(['a1','a2','a3','a4','a2','a4']),'p'+G.lastPlay];if(w==='sack'||w==='pick'||w==='inc')Math.random()<.5&&L.unshift('b9');else if(w==='catch'&&P&&V.wasG>=15)L.unshift('b10');
  L.push(G.down===4?'b8':S.late()&&G.us<=G.them?'b11':red?'b7':G.down===3?'b4':X.pick(['b1','b2','b3','b5','b6','b12','','','']));X.coach(L,V.ent?6.4:.35);V.ent=0}
function frame0(){tick(1/60);S.P.hint=0;S.P.cov='c2';drawZones();const ob=[];scene.traverse(o=>{if(o.isMesh||o.isSprite){ob.push([o,o.frustumCulled,o.visible]);o.frustumCulled=false;o.visible=true}});ribbons.visible=true;camera.updateMatrixWorld();post.pp.render();for(const[o,f,v]of ob){o.frustumCulled=f;o.visible=v}zones.clear();S.P.hint=null}
let oops=0;
function loop(now){const raw=now-last;last=now;if(window.__freeze)return;
  // even out frame times: animate by the average pace and pay back any drift gradually
  const rw=Math.min(.05,raw/1000||.016);dtS=Math.abs(rw-dtS)>.02?rw:mix(dtS,rw,.12);debt=clamp(debt+rw-dtS,-.03,.03);const pay=debt*.08;debt-=pay;const dt=Math.max(.002,dtS+pay);
  flushSize();try{if(paused){adapt(dt);lights()}else tick(dt);markers();track();oops=0}catch(e){console.error(e);if(++oops>20&&S.G&&S.mode!=='menu'&&S.mode!=='over'){oops=0;V.film=false;V.rp=null;PH.clear();BL.on=false;clearHit();S.newPlay()}}
  post.pp.render();
  govern(raw)}
/* Quality governor. A phone in low power mode, or a page that has not been touched yet, is held to 30 frames a second no matter how light the picture is.
   So when frames are slow, test: drop the resolution for a moment. If that does not help, the limit is not ours, and full quality comes back. */
const Gv={n:0,sum:0,cap:0,mode:'watch',base:0,wait:0};
const calm=()=>S.mode==='menu'||S.mode==='over'||S.mode==='cpu';
function govern(raw){if(saved!=null&&saved!=='auto'||raw>250||document.visibilityState!=='visible'||paused)return;if(settle<100){settle++;Gv.n=Gv.sum=0;return}Gv.n++;Gv.sum+=raw;if(Gv.n<45)return;const f=Gv.sum/Gv.n;Gv.n=Gv.sum=0;ft=f;
  // only between plays: a change of resolution in the middle of the action is worse than a slow frame
  if(!calm()){if(Gv.mode==='test'){Gv.mode='watch';dprK=Gv.keep;applyScale()}return}
  const set=k=>{dprK=k;applyScale()};
  if(Gv.mode==='test'){Gv.mode='watch';if(f>Gv.base*.86){Gv.cap=Math.min(f,Gv.base);set(Gv.keep);Gv.wait=30*Gv.n_*Gv.n_;return}set(clamp(Gv.keep*.86,.55,1));if(dprK<=.6&&tier>0&&f>19&&!Gv.dropped){Gv.dropped=1;setTier(tier-1)}return}
  if(Gv.wait>0){Gv.wait--;if(Gv.cap&&f<Gv.cap*.7)Gv.cap=0;return}
  const lim=Gv.cap?Gv.cap*1.22:19.5;if(f>lim){Gv.mode='test';Gv.n_=(Gv.n_||0)+1;Gv.base=f;Gv.keep=dprK;set(.62)}else if(dprK<1&&f<(Gv.cap?Gv.cap*1.05:17.2))set(Math.min(1,dprK*1.06))}
let pendScale=false,pendSize=false;
function applyScale(){pendScale=true}
function flushSize(){if(pendSize){pendSize=false;pendScale=false;resize();return}if(!pendScale)return;pendScale=false;post.sp.setResolutionScale(Q.scale*dprK);if(Q.taa)post.cut()}
let lastSz='';
function resize(){const hs=getComputedStyle($('hud'));padL=parseFloat(hs.paddingLeft)||16;padR=parseFloat(hs.paddingRight)||16;const w=innerWidth,h=innerHeight,pr=Math.max(.6,Math.min(devicePixelRatio||1,Q.dpr));if(w<2||h<2)return;const sz=[w,h,pr].join();if(sz!==lastSz){lastSz=sz;renderer.setPixelRatio(pr);renderer.setSize(w,h,false);camera.userData.f=0}L.px.value.set(1/(w*pr),1/(h*pr));camera.aspect=w/h;camera.updateProjectionMatrix();L.asp.value=w/h}
/* Anything slow happens behind a sign that says so. It is painted first, and its animation runs outside the page's own work, so it keeps moving while the game is busy */
let busyN=0;function busy(text,work){const e=$('busy'),n=++busyN;$('bt').textContent=text;e.hidden=false;const was=performance.now();requestAnimationFrame(()=>setTimeout(()=>{try{work()}finally{let k=0;const f=()=>{if(++k<4)return requestAnimationFrame(f);setTimeout(()=>{if(n===busyN)e.hidden=true;last=performance.now();settle=0},Math.max(0,450-(performance.now()-was)))};requestAnimationFrame(f)}},40))}
function setTier(t){tier=t;Q=TIERS[t];dprK=1;settle=0;weather();setShadows();assets.lodD=Q.lodD;stad.shafts.children.forEach((o,i)=>o.visible=i<Q.shafts);side.density(Q.folk);Gv.mode='watch';Gv.wait=2;buildPost();resize();ui()}
/* ---------- interface ---------- */
let started=false,paused=false,played=false;const chips=[...document.querySelectorAll('.chip')];
const order=()=>[...S.P.rec].sort((a,b)=>a.pts[0][0]-b.pts[0][0]);
const scr=(x,y,z)=>{tmpV.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);const behind=tmpV.z>-.1;tmpV.applyMatrix4(camera.projectionMatrix);return{x:(tmpV.x*.5+.5)*innerWidth,y:(-tmpV.y*.5+.5)*innerHeight,behind}};
let scrR=[],padL=16,padR=16;
function markers(){const m=S.mode,show=(m==='pre'&&(V.tv||!V.tvw)&&S.P.look>S.P.brk-.3||m==='live'&&!S.P.qb.phys)&&!V.film&&!S.P.scr;const o=order();camera.updateMatrixWorld();scrR=[];chips.forEach((c,i)=>{if(!show){c.hidden=true;return}const r=o[i],b=pl.rec[r.i].body.P(R.ix.Head),s=scr(b[0],b[1]+.52,b[2]),W_=innerWidth,H_=innerHeight,off=s.behind||s.x<14||s.x>W_-14;c.hidden=false;c.classList.toggle('off',off);c.classList.toggle('aim',!!aim&&aim.r===r);let x=s.x,y=s.y;
    if(off){const a=Math.atan2(-(b[0]-camera.position.x),-(b[2]-camera.position.z))-yaw,left=Math.atan2(Math.sin(a),Math.cos(a))>0;x=left?padL+22:W_-padR-22;y=H_*(H_<460?.375:.36)+(left?i:4-i)*(H_<460?46:52);c.dataset.d=left?'l':'r'}else{delete c.dataset.d;scrR.push({r,x:s.x,y:s.y,b:scr(b[0],.9,b[2])})}c.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;c.r=r})}
const lookAt=r=>{const p=pl.rec[r.i];tYaw=Math.atan2(-(p.x-camera.position.x),-(p.z-camera.position.z));tPitch=-.05};
chips.forEach(c=>{c.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();if(V.tv){if(S.mode==='live')startThrow(e,c.r)}else if(c.classList.contains('off')||S.mode==='pre')lookAt(c.r);else startThrow(e,c.r)})});
let drag=null,aim=null;const cv=$('c');
function startThrow(e,r){aim={r,t:performance.now(),id:e.pointerId,x:e.clientX,y:e.clientY,ox:0,oy:0};$('pow').hidden=false}
// hold on a receiver and drag to put the ball somewhere other than right at him: away from the defender, deeper, or back to the sideline
function moveAim(e){const h=performance.now()-aim.t,dx=e.clientX-aim.x,dy=aim.y-e.clientY,m=Math.hypot(dx,dy);if(!aim.on){if(h<170){return m<16}aim.on=true}const k=S.REACH/58,l=Math.max(1,m/58),fx=dx*k/l,fy=dy*k/l,c=Math.cos(yaw),n=Math.sin(yaw);const dead=m<9?0:1;aim.ox=(fx*c-fy*n)*dead;aim.oy=(fx*n+fy*c)*dead;return true}
function meterUi(){if(S.mode==='kick'&&S.P.k.hit==null)$('mn').style.transform=`translateX(${(S.meter(S.P.k.t)*130).toFixed(1)}px)`}
function showAim(){const on=!!aim&&S.mode==='live'&&performance.now()-aim.t>170,e=$('spot');e.style.display=on?'':'none';if(!on)return;const l=S.lead(aim.r,!(aim.ox||aim.oy)),x=wx(clamp(l.x+aim.ox,-25.2,25.2)),z=wz(Math.min(l.y+aim.oy,109-S.P.yl)),r0=.95;camera.updateMatrixWorld();const c=scr(x,.05,z),a=scr(x+Math.cos(yaw)*r0,.05,z-Math.sin(yaw)*r0),b=scr(x-Math.sin(yaw)*r0,.05,z-Math.cos(yaw)*r0),p=pl.rec[aim.r.i],f=scr(p.x,.05,p.z);if(c.behind){e.style.display='none';return}
  const rx=Math.max(15,Math.hypot(a.x-c.x,a.y-c.y)),ry=clamp(Math.abs(b.y-c.y),4.5,rx),q=n=>n.toFixed(1);e.innerHTML=`<path d="M${q(f.x)} ${q(f.y)}L${q(c.x)} ${q(c.y)}" stroke="#ffd23c" stroke-width="1.6" stroke-dasharray="4 5" fill="none"/><ellipse cx="${q(c.x)}" cy="${q(c.y)}" rx="${q(rx)}" ry="${q(ry)}" fill="#ffd23c" fill-opacity=".22" stroke="#ffd23c" stroke-width="2"/><circle cx="${q(c.x)}" cy="${q(c.y)}" r="1.8" fill="#ffd23c"/>`}
function nearest(x,y){let b=null,m=58;for(const s of scrR){const dx=x-clamp(x,Math.min(s.x,s.b.x)-8,Math.max(s.x,s.b.x)+8),dy=y-clamp(y,s.y-14,s.b.y+22),d=Math.hypot(dx,dy);if(d<m){m=d;b=s.r}}return b}
cv.addEventListener('pointerdown',e=>{if(paused)return;if(S.mode==='kick'){S.strike();return}if(S.mode==='cpu'){if(V.cpu.t>.6)advance();return}if(S.mode==='done'){if(V.rp){endReplay();return}if(V.film&&performance.now()-S.P.at>1800)advance();return}const r=S.mode==='live'?nearest(e.clientX,e.clientY):null;drag={x:e.clientX,y:e.clientY,yaw,pitch,id:e.pointerId,m:0,at:performance.now()};if(r)startThrow(e,r);try{cv.setPointerCapture(e.pointerId)}catch(_){}});
addEventListener('pointermove',e=>{if(aim&&aim.id===e.pointerId&&moveAim(e))return;if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.m=Math.max(drag.m,Math.hypot(dx,dy));if(drag.m>16){if(aim){aim=null;$('pow').hidden=true}if(V.tvw)return;const k=camera.fov*Math.PI/180/innerHeight*1.35;tYaw=null;if(V.chase&&V.cs){V.cs.lk=clamp(dx*k,-1.9,1.9);return}yaw=clamp(drag.yaw+dx*k,-2.4,2.4);pitch=clamp(drag.pitch+dy*k*.8,-.75,.5)}});
addEventListener('pointerup',e=>{if(aim&&aim.id===e.pointerId){const h=performance.now()-aim.t,pl_=Math.hypot(aim.ox,aim.oy)>.3;S.throwTo(aim.r,h>240&&!pl_,aim.ox,aim.oy);aim=null;$('pow').hidden=true}if(drag&&drag.id===e.pointerId){const D=drag,dx=e.clientX-D.x;drag=null;if(S.mode==='run'&&performance.now()-D.at<320&&!paused){if(Math.abs(dx)>34)S.juke(Math.sign(dx));else if(D.m<14)S.juke(stickX())}}});
addEventListener('pointercancel',()=>{drag=aim=null;$('pow').hidden=true});
// movement: left thumb on the stick, or WASD. Relative to where you are looking.
const mv={x:0,y:0,id:null},keys={};
function drive(){const q=S.runner()||S.P?.qb;if(!q)return;let x=mv.x,y=mv.y;if(!x&&!y){x=(keys.d?1:0)-(keys.a?1:0);y=(keys.w?1:0)-(keys.s?1:0)}const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}const yw=V.chase?(V.cs&&V.cs.n>.5?yaw*.6:0):yaw,c=Math.cos(yw),n=Math.sin(yw);q.ix=x*c-y*n;q.iy=x*n+y*c}
{const k=$('stick'),n=$('knob'),R0=44,set=e=>{const b=k.getBoundingClientRect();let dx=(e.clientX-b.left-b.width/2)/R0,dy=(e.clientY-b.top-b.height/2)/R0;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}const d=Math.min(1,l),g=d<.14?0:(d-.14)/.86/(d||1);mv.x=dx*g*(l>1?1:1);mv.y=-dy*g;n.style.transform=`translate(${(dx*R0*.8).toFixed(1)}px,${(dy*R0*.8).toFixed(1)}px)`},off=()=>{mv.x=mv.y=0;mv.id=null;n.style.transform=''};
 k.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();mv.id=e.pointerId;try{k.setPointerCapture(e.pointerId)}catch(_){}set(e)});k.addEventListener('pointermove',e=>{if(e.pointerId===mv.id)set(e)});for(const t of['pointerup','pointercancel','lostpointercapture'])k.addEventListener(t,e=>{if(e.pointerId===mv.id)off()});V.stickOff=off}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='escape'&&started){settings(!paused);return}if(paused)return;if('wasd'.includes(k)&&k.length===1)keys[k]=1;if(e.repeat)return;const D=/^Digit([1-5])$/.exec(e.code||'');if(D&&S.mode==='live')S.throwTo(order()[D[1]-1],e.shiftKey);if(e.key==='ArrowLeft'||e.key==='ArrowRight'){tYaw=clamp((tYaw??yaw)+(e.key==='ArrowLeft'?.42:-.42),-2.2,2.2);tPitch=-.04}if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();primary()}});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
function advance(){const m=S.mode;if(m==='cpu'&&!V.cpu.done){V.cpu.t=V.cpu.end;stepDrive(0);return}if(m!=='done'&&m!=='cpu')return;for(let i=0;i<3;i++){const G=S.G;if(G.over)return over();if(G.poss==='them')return them();S.newPlay();if(S.mode==='pre')return}}
function primary(){const m=S.mode;if(m==='pre')S.snap();else if(m==='kick')S.strike();else if(m==='cpu')advance();else if(m==='live')S.P.qb.phys?S.juke():S.throwAway();else if(m==='run')S.juke(stickX());else if(m==='done'){if(V.rp)endReplay();else if(V.film||V.endT>1)advance()}}
/* Buttons act the moment a finger lands. A phone only sends "click" for the first finger down, so anything waiting for a click is dead while the other thumb holds the stick. */
const press_=(id,fn)=>{const b=$(id),up=()=>b.classList.remove('dn');b.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();e.stopPropagation();if(b.disabled)return;b.classList.add('dn');fn()});for(const t of['pointerup','pointercancel','pointerleave'])b.addEventListener(t,up);b.addEventListener('click',e=>{if(e.detail===0&&!b.disabled)fn()});b.addEventListener('contextmenu',e=>e.preventDefault())};
const stickX=()=>mv.x||(keys.d?1:0)-(keys.a?1:0);
press_('main',primary);press_('aud',()=>S.mode==='live'?S.juke(stickX()):S.audible());press_('kck',()=>S.kick(kickType()));
const kickType=()=>S.fgDist()<=60?'fg':'punt',canKick=()=>{const G=S.G;return S.mode==='pre'&&(G.down===4||S.late()&&G.t<25&&S.fgDist()<=60)};
const setView=on=>{V.tv=on===undefined?!V.tv:!!on;try{localStorage.setItem('rtd-view',V.tv?'tv':'')}catch(e){}V.tvw=null;if(S.mode!=='menu'&&S.mode!=='over'&&S.P){if(V.tv)V.chase=0;else if(S.mode==='run'){V.chase=1;V.cs=null}cut()}optUi()};try{V.tv=localStorage.getItem('rtd-view')==='tv'}catch(e){}
// short how-to lines, each shown the first couple of times it matters
let tips={};try{tips=JSON.parse(localStorage.getItem('rtd-tips')||'{}')}catch(e){}let tipT=0;function tip(k,t){if((tips[k]||0)>=2)return;tips[k]=(tips[k]||0)+1;try{localStorage.setItem('rtd-tips',JSON.stringify(tips))}catch(e){}$('tip').textContent=t;$('tip').hidden=false;clearTimeout(tipT);tipT=setTimeout(()=>$('tip').hidden=true,3400)}
function begin(keep){A.audioOn();started=true;if(played)setWeather(pickWeather());played=true;V.q=0;if(!keep)S.start(season.wk);else S.newPlay();ui()}
/* the walk out: concrete, cleats, a crowd you can only feel, then open air. A tap skips it */
let walkN=0;function walkOut(){A.audioOn();const aw=season.wk%2===0;X.setAway(aw);if(!X.has('step')){busy('Taking the field',()=>{V.ent=1;begin();entrance(aw)});return}const id=++walkN,e=$('busy');$('bt').textContent='In the tunnel';e.hidden=false;A.tunnel(true);A.level(aw?1.3:1.5,.4);let i=0;const st=setInterval(()=>{X.one('step',rnd(.75,.45),{rate:rnd(1.12,.9)});if(++i>13)clearInterval(st)},235);setTimeout(()=>call(pl.ol[2],['lets'],1.1),700);
  const go=()=>{if(id!==walkN)return;walkN++;clearInterval(st);removeEventListener('pointerdown',go);busy('Taking the field',()=>{V.ent=1;begin();entrance(aw)})};setTimeout(()=>addEventListener('pointerdown',go),350);setTimeout(go,3300)}
function entrance(aw){A.tunnel(false);if(aw){A.boo(.75);A.level(1.2,.2);X.pa([X.opp(S.G.opp)+'_hi','his'],.6)}else{A.storm(.75);X.music('hymn',{delay:.4});X.pa(['hi1','hi2'],1.6)}setTimeout(()=>{if(S.mode==='pre')A.level(aw?.8:.5,1.5)},5200)}
$('play').onclick=()=>window.__freeze?begin():walkOut();
/* settings: the same panel from the menu and in the middle of a game. The game holds still while it is open, and every choice shows at once behind it */
let sound=true,tough=1,show_=true;try{show_=localStorage.getItem('rtd-show')!==''}catch(e){}X.enable(show_);try{const t=localStorage.getItem('rtd-tough');if(t!=null)tough=clamp(+t|0,0,2)}catch(e){}S.setTough(tough);const SETS={
  gw:{o:()=>[['','Random'],...Object.keys(WEATHER).map(k=>[k,WEATHER[k].name.replace(' night','')])],v:()=>wantW&&WEATHER[wantW]?wantW:'',set:k=>{wantW=k||null;try{localStorage.setItem('rtd-weather',k)}catch(e){}busy('Changing the weather',()=>{setWeather(pickWeather());played=false;cut();ui()})}},
  gq:{o:()=>[['auto','Auto'],...TIERS.map((t,i)=>[String(i),t.name])],v:()=>String(saved??'auto'),set:k=>{saved=k;try{localStorage.setItem('rtd-quality',k)}catch(e){}const t=k==='auto'?((coarse||small)?1:2):+k;busy('Changing graphics',()=>{setTier(t);optUi();$('sw').textContent=TIERS[tier].name+' graphics on'})}},
  gd:{o:()=>S.tough.map((n,i)=>[String(i),n]),v:()=>String(tough),set:k=>{tough=+k;S.setTough(tough);try{localStorage.setItem('rtd-tough',k)}catch(e){}}},
  gv:{o:()=>[['','First person'],['tv','TV camera']],v:()=>V.tv?'tv':'',set:k=>setView(k==='tv')},
  gh:{o:()=>[['1','On'],['','Off']],v:()=>wantHdr?'1':'',set:k=>{wantHdr=!!k;try{localStorage.setItem('rtd-hdr',k)}catch(e){}$('sw').textContent='HDR changes next time you open the game'}},
  gp:{o:()=>[['1','On'],['','Off']],v:()=>show_?'1':'',set:k=>{show_=!!k;try{localStorage.setItem('rtd-show',k)}catch(e){}X.enable(show_)}},
  gs:{o:()=>[['1','On'],['','Off']],v:()=>sound?'1':'',set:k=>{sound=!!k;A.audioOn();A.mute(!sound)}}};
for(const id in SETS){const D=SETS[id];$(id).innerHTML=D.o().map(([k,n])=>`<button role="radio" data-k="${k}">${n}</button>`).join('');$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b){D.set(b.dataset.k);optUi()}})}
function optUi(){for(const id in SETS){const v=SETS[id].v();for(const b of $(id).children)b.setAttribute('aria-checked',String(b.dataset.k===v))}}
const settings=on=>{paused=on;$('set').hidden=!on;$('oh').hidden=!canHdr;$('sw').textContent=(renderer?.backend?.isWebGPUBackend?'WebGPU':'WebGL')+', '+TIERS[tier].name+', '+Math.round(1/dtS)+' fps';V.stickOff?.();drag=aim=null;$('pow').hidden=true;optUi();$('sr').textContent=S.mode==='menu'||S.mode==='over'?'Done':'Resume';if(on)$('sr').focus({preventScroll:true});last=performance.now();settle=0};
press_('cog',()=>settings(true));$('mset').onclick=()=>settings(true);$('sr').onclick=()=>settings(false);optUi();
$('copy').onclick=()=>{const G=S.G,s=`Read the Defense, week ${G.wk}: Summit ${G.us}, ${G.opp} ${G.them}. ${G.cmp}/${G.att}, ${G.yds} yards, ${G.td} TD, rating ${S.rating(G).toFixed(0)}.`;try{navigator.clipboard.writeText(s).then(()=>$('copy').textContent='Copied',()=>$('copy').textContent='Copy blocked')}catch(e){$('copy').textContent='Copy blocked'}};
const WKS=10,rec_=()=>season.w+' and '+season.l;
function nextUp(){$('best').textContent=`Week ${season.wk} of ${WKS}, ${season.wk%2?'home against':'on the road at'} ${S.OPP[(season.wk-1)%S.OPP.length]}. `+(season.w+season.l?'You are '+rec_()+'.':'')}
function over(){S.setMode('over');cut();const G=S.G,win=G.us>G.them,last=season.wk>=WKS;season[win?'w':'l']++;$('ot').textContent=(win?'You win, ':'You lose, ')+Math.max(G.us,G.them)+' to '+Math.min(G.us,G.them);$('intro').hidden=true;$('stats').hidden=false;$('stats').innerHTML=[[G.cmp+'/'+G.att,'Passing'],[G.yds,'Yards'],[G.td+' / '+G.int,'TD / INT'],[S.rating(G).toFixed(0),'Rating']].map(a=>`<div><b>${a[0]}</b>${a[1]}</div>`).join('');
  if(last){$('best').textContent=`The season is over. You finished ${rec_()}.`;season={wk:1,w:0,l:0};$('play').textContent='New season'}else{season.wk++;nextUp();$('play').textContent='Next week'}try{localStorage.setItem('rtd-season',JSON.stringify(season))}catch(e){}
  $('copy').hidden=false;$('copy').textContent='Copy score';V.film=false;V.rp=null;V.kk=null;V.chase=0;V.tvw=null;net.o.visible=false;contacts.visible=true;zones.clear();L.hit.value=0;clearHit();X.paStop();X.coachStop();X.pa([win?(X.isAway()?'lose':'win'):(X.isAway()?'':'lose')],1.6);if(win&&!X.isAway()){A.storm(.9);X.music('hymn',{delay:1.2})}else A.roar(win?1.2:.2,.3);PH.clear();BL.on=false;for(const p of all)p.fall=0;V.mu=1;S.start(season.wk);V.mu=0;S.setMode('over');place();S.setG(G);board();$('hud').hidden=true;ui()}
function art(){const P=S.P,o=order(),X=x=>60+x*2.05,Y=y=>84-y*2.55,ln=[5,10,15,20,25,30].map(y=>`<path d="M0 ${Y(y)}H120" stroke="#fff" stroke-opacity="${y%10?.10:.22}" stroke-width=".7"/>`).join('');$('art').innerHTML=ln+`<path d="M0 ${Y(0)}H120" stroke="#8fd0ff" stroke-width="1"/>`+(S.G.togo<30?`<path d="M0 ${Y(S.G.togo)}H120" stroke="#ffd23c" stroke-width="1"/>`:'')+o.map((r,i)=>{const q=[];for(let t=0;t<4;t+=.1){const p=S.routeAt(r,t);if(p.y>30)break;q.push(X(p.x).toFixed(1)+' '+Y(p.y).toFixed(1))}return`<path d="M${q.join('L')}" fill="none" stroke="#fff" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" marker-end="url(#${r.stop?'dt':'ar'})"/>`}).join('')+o.map((r,i)=>`<circle cx="${X(r.pts[0][0])}" cy="${Y(r.pts[0][1])}" r="5" fill="#b81c28"/><text x="${X(r.pts[0][0])}" y="${Y(r.pts[0][1])+2.6}" text-anchor="middle">${i+1}</text>`).join('');$('pn').textContent=P.name}
// after a hit, let the fall play out before any words
function veil(){const m=S.mode,c=m==='cpu',w=c||m==='done'&&(V.film||V.rp||V.endT>(S.P.k?1.0:HIT.on?1.5:.25));$('msg').hidden=!w||!!V.rp||!c&&(!S.P.msg||(S.P.kind==='td'&&!V.film));if(m==='done')$('bar').hidden=!w}
const wxText=()=>{const w=WEATHER[wx_];return w?w.name+', '+w.t+'\u00b0F':''},wxShort=()=>{const w=WEATHER[wx_];return w?(w.mph?'Wind '+w.mph+' mph':'No wind'):''};
// the little field: where the drive started, where the ball is, and the line to gain
function strip(){if(!$('strip'))return;const G=S.G,X=y=>16+y*1.4;if(S.mode==='cpu'){const p=V.cpu.D.path,a=X(100-p[0]),b=X(100-p[V.cpu.i||0]);let t='';for(let i=10;i<100;i+=10)t+=`<path d="M${X(i)} ${i===50?3:5.5}V${i===50?14:11.5}" stroke="#fff" stroke-opacity="${i===50?.5:.26}"/>`;$('strip').innerHTML=`<rect x="0" y="3" width="14" height="11" rx="2" fill="#a3202a"/><rect x="158" y="3" width="14" height="11" rx="2" fill="#27477a"/>${t}<path d="M${a} 8.5H${b}" stroke="#8fb4f0" stroke-width="2.4" stroke-linecap="round"/><circle cx="${b}" cy="8.5" r="4" fill="#8fb4f0"/>`;return}const y0=Math.min(G.drv.y0??G.yl,G.yl),fd=Math.min(100,G.yl+G.togo);let t='';for(let i=10;i<100;i+=10)t+=`<path d="M${X(i)} ${i===50?3:5.5}V${i===50?14:11.5}" stroke="#fff" stroke-opacity="${i===50?.5:.26}"/>`;
  $('strip').innerHTML=`<rect x="0" y="3" width="14" height="11" rx="2" fill="#fff" fill-opacity=".14"/><rect x="158" y="3" width="14" height="11" rx="2" fill="#27477a"/>${t}<path d="M${X(y0)} 8.5H${X(G.yl)}" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M${X(fd)} 1.5V15.5" stroke="#ffd23c" stroke-width="2"/><circle cx="${X(G.yl)}" cy="8.5" r="4" fill="#fff"/>`}
function ui(){const m=S.mode;document.body.classList.toggle('live',m==='live'||m==='run');$('rpl').hidden=!V.rp;const menu=m==='menu'||m==='over',G=S.G;$('over').hidden=!menu||!$('load').hidden;$('wxl').textContent=wxText();for(const i of['hud','bar'])$(i).hidden=menu;$('card').hidden=m!=='pre';veil();{const st=m==='live'||m==='air'||m==='run';$('stick').hidden=!st;if(!st)V.stickOff?.()}if(menu||!G){$('mtr').hidden=true;return}
  const cpu=m==='cpu',C=V.cpu,op=G.opp;$('sU').textContent=G.us;$('sT').textContent=themShown();$('sN').textContent=op;$('rU').textContent=season.w+'-'+season.l;$('rT').textContent=Math.max(0,G.wk-1-(G.wk*7%4))+'-'+Math.min(G.wk-1,G.wk*7%4);$('pU').className=G.poss==='them'?'':'on';$('pT').className=G.poss==='them'?'on':'';clockUi();$('dn').textContent=cpu?op+' ball':S.ord(G.down)+' & '+(G.yl+G.togo>=100?'goal':G.togo);$('pos').textContent=cpu?'':S.spotName(G.yl).replace('Opponent',op.slice(0,3).toUpperCase());
  $('lv').textContent='Week '+G.wk;$('wxs').textContent=wxShort();const wa=Math.atan2(windV[0],-windV[1])*180/Math.PI-(V.tv&&innerWidth>innerHeight?-90:0);$('wa').style.transform=`rotate(${wa.toFixed(0)}deg)`;$('wa').style.display=(WEATHER[wx_]?.mph||0)<1?'none':'';
  $('bar').hidden=m==='air'||m==='ret'||m==='loose'||(m==='kick'&&(!S.P.k||S.P.k.hit!=null||S.P.k.type==='punt'));veil();const a=$('aud'),jk=m==='live'&&S.P.scr&&!S.P.qb.phys,cr=S.carrier(),fight=!!(cr&&cr.phys&&(m==='run'||m==='live'));a.hidden=m!=='pre'&&!jk;a.disabled=!jk&&!G.aud;a.textContent=jk?'Juke':G.aud?'Audible':'Audible used';
  $('kck').hidden=!canKick();$('kck').textContent=kickType()==='fg'?S.fgDist()+' yd kick':'Punt';$('mtr').hidden=!(m==='kick'&&S.P.k.type==='fg'&&S.P.k.hit==null);
  $('main').textContent=m==='pre'?(canKick()&&G.down===4?'Go for it':'Snap'):m==='kick'?'Kick':m==='live'?(fight?'Fight':S.P.scr?'Slide':'Throw it away'):m==='run'?(fight?'Fight':'Juke'):cpu?(!C.done?'Skip':G.over?'Final score':G.poss==='them'?'Continue':'Your ball'):V.rp?'Skip replay':G.over?'Final score':G.poss==='them'?op+' ball':'Next play';$('main').className=(m==='live'&&!fight)||V.rp||cpu&&!C.done?'':'go';
  if(m==='pre')art();if(cpu){const D=C.D,y=D.path[D.path.length-1]-D.path[0],T={td:op+' touchdown',fg:op+' field goal',miss:op+' misses a field goal',punt:op+' punts',int:'Intercepted. Your ball',fum:'Fumble. Your ball',downs:'Stopped on fourth down',time:'Time runs out',quarter:'End of the '+S.ord(Math.min(4,D.q))+' quarter'};$('mt').textContent=C.done?T[D.res]:op+' has the ball';$('mf').innerHTML=C.done?[D.n+(D.n===1?' play':' plays'),y+(Math.abs(y)===1?' yard':' yards'),S.clockText(D.used)].map(x=>`<span>${x}</span>`).join(''):'<span>From their '+(D.path[0]>50?'opponent '+(100-D.path[0]):'own '+D.path[0])+'</span>';$('mf').hidden=false;$('mp').hidden=$('key').hidden=true}
  if(m==='done'){const P=S.P,cv=S.COV[P.cov];$('mt').textContent=P.msg[0];$('mf').innerHTML=(P.k?[]:[cv.n,P.disg&&'disguised as '+P.disg,P.rel?(P.why&&P.miss?'Thrown '+P.why:`Ball out in ${P.rel.toFixed(1)} s`):P.kind==='sack'?`${P.t.toFixed(1)} s in the pocket`:'',P.yac>0?P.yac+(P.yac===1?' yard':' yards')+' after the catch':'',P.broke?P.broke+(P.broke===1?' tackle':' tackles')+' broken':'',P.kind==='td'?(P.xp?'Extra point good':'Extra point missed'):'']).filter(Boolean).map(x=>`<span>${x}</span>`).join('');$('mp').textContent=P.msg[1];$('mp').hidden=$('mf').hidden=$('key').hidden=!V.film;$('kh').hidden=P.hint==null}}
let clk='';function clockUi(){const G=S.G;if(!G)return;const cp=S.mode==='cpu'&&!V.cpu.done,q=qName(cp?V.cpu.q:G.q),t=S.clockText(cp?V.cpu.t0-V.cpu.D.used*clamp((V.cpu.t-.7)/(V.cpu.end-.7),0,1):G.t),p=S.mode==='pre'&&S.P?.wait?String(Math.max(0,Math.ceil(S.P.wait-S.P.look))):'',k=q+t+p;if(k!==clk){clk=k;$('qt').textContent=q;$('clk').textContent=t;$('pc').textContent=p}}
// one thin line under the score: the play clock before the snap, then how long the pocket has left
setInterval(()=>{const m=S.mode;if(m==='done')veil();if(m!=='menu'&&m!=='over')clockUi();$('main').classList.toggle('cd',m==='run'&&S.jukeWait()>0);if(m==='kick'&&S.P.k&&S.P.k.hit==null&&S.P.k.type==='fg'){const q=Math.atan(2.82/((S.P.k.d)*YD))*180/Math.PI/7;$('mz').style.width=(q*100).toFixed(1)+'%'}let k=-1,c='#fff';if(m==='pre'&&S.P?.wait)k=1-S.P.look/S.P.wait;if(m==='live'&&!S.P.scr){k=1-S.P.heat;c=k>.6?'#fff':k>.32?'#ffc24d':'#ff5a42'}const b=$('tb');b.style.transform=`scaleX(${clamp(k,0,1).toFixed(3)})`;b.style.background=c;
  if(aim){const h=performance.now()-aim.t>240;$('pow').textContent=aim.ox||aim.oy?'Placed throw':h?'Touch pass, or drag to place it':'Hold for touch, drag to place it'}},60);
/* a short banner for the moments worth one */
let bigT=0;function big(t){const e=$('big');clearTimeout(bigT);e.hidden=true;if(!t)return;void e.offsetWidth;e.textContent=t;e.hidden=false;bigT=setTimeout(()=>e.hidden=true,2700)}
addEventListener('resize',()=>{if(renderer&&post)pendSize=true});document.addEventListener('visibilitychange',()=>{last=performance.now();settle=0});
window.__dbg={get post(){return post},get scene(){return scene},T,flushSize,settings,get cam(){return camera},scale:k=>{dprK=k;applyScale()},setTier:t=>setTier(t),get side(){return side},push,cheer,get gear(){return gear},get tracks(){return tracks},get props(){return props},get net(){return net},get props(){return props},get towels(){return towels},advance,them,over,setView,get season(){return season},get crew(){return crew},get kick(){return kick},startReplay,toFilm,endReplay,get aim(){return aim},set aim(v){aim=v},showAt,get seats(){return stad.seats},BL,tackle,get wind(){return windV},S,PH,cut,ui,setWeather,WEATHER,get wx(){return wx_},Gv,get tier(){return tier},get dprK(){return dprK},get R(){return R},U,L,pl,all,get V(){return V},HIT,get yaw(){return yaw},mv,keys,get cam(){return camera},get r(){return renderer},get stad(){return stad},tick,render:()=>{renderer._nodes?.nodeFrame?.update();markers();track();post.pp.render()},setYaw:(y,p)=>{yaw=y;pitch=p??pitch;tYaw=null},begin,get scene(){return scene},get key(){return key},get key2(){return key2}};
boot().then(()=>setTimeout(X.load,window.__freeze?0:400)).catch(e=>{window.__fail=1;console.error(e);$('lt').textContent='Something went wrong while loading. Reload to try again.';$('le').textContent=String(e.message||e)});
