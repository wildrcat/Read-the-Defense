// The team runs out. You stand in the tunnel with your men around you, tap, and run through the arch onto the field with them.
// The tunnel stands on the grass in the corner of your own end zone, the way the inflatable ones do, so it fits every stadium without cutting the stands open.
// It borrows the players who are about to play: no extra people, no extra lights, and four draws for the tunnel and its smoke.
import * as T from 'three/webgpu';
import {uv,uniform,texture,float,vec2,vec3,vec4,mix as tmix,smoothstep,fract,abs,sin,step as tstep,attribute,time} from 'three/tsl';
import {VN,US} from './venue.js';import {clamp,mix,rnd} from './sim.js';import {spring} from './rig.js';
/* metres, in the stadium's own space: downfield is -z, the goal line is at 45.7 and the end line at 54.9 */
export const X0=-9.6,MOUTH=46.4,BACK=60.2,START=58.0,HW=3.0,HT=3.5,STOP=-2;
const PI=Math.PI,go_=uniform(0),lin=c=>{const k=new T.Color(c),h={};k.getHSL(h);k.setHSL(h.h,h.s,clamp(h.l,.30,.62));return k};
function sign_(txt,col){const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,128);g.font='400 104px "Barlow Semi Condensed",sans-serif';g.textBaseline='middle';g.fillStyle='#fff';let x=20;const w=g.measureText(txt).width+90,n=Math.max(1,Math.round(1024/w));for(let i=0;i<n;i++)g.fillText(txt,(i+.5)*1024/n-(w-90)/2,68);const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.anisotropy=4;return t}
export function makeTunnel(home){
  const g=new T.Group(),L=BACK-MOUTH,A=26,P=[],U=[],N=[],I=[],e=home?.62:.34,at=u=>{const a=PI*u,c=Math.cos(a),s=Math.sin(a);return[Math.sign(c)*Math.abs(c)**e*HW,Math.abs(s)**e*HT]};
  for(let j=0;j<=1;j++)for(let i=0;i<=A;i++){const[x,y]=at(i/A),l=Math.hypot(x/HW,(y-1.2)/HT)||1;P.push(x,y,j?BACK:MOUTH);U.push(i/A,j*L);N.push(-x/HW/l,-(y-1.2)/HT/l,0)}
  for(let i=0;i<A;i++)I.push(i,i+A+1,i+1,i+1,i+A+1,i+A+2);
  // the wall behind you, so nobody sees the stands from inside
  {const b=P.length/3;for(const[x,y]of[[-HW,0],[HW,0],[HW,HT],[-HW,HT]]){P.push(x,y,BACK);U.push(.5,L);N.push(0,0,-1)}I.push(b,b+1,b+2,b,b+2,b+3)}
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('uv',new T.Float32BufferAttribute(U,2));q.setAttribute('normal',new T.Float32BufferAttribute(N,3));q.setIndex(I);
  const c0=home?lin(US.css):US.road?lin(VN.css):new T.Color(.16,.30,.52),c1=home&&US.css2&&US.css2!==US.css?lin(US.css2):new T.Color(.85,.87,.90),C=vec3(c0.r,c0.g,c0.b),D=vec3(c1.r,c1.g,c1.b),u=uv().x,v=uv().y,m=new T.MeshBasicNodeMaterial({side:T.DoubleSide,fog:false}),near=smoothstep(float(L),0,v);
  if(home){ // steel ribs with a line of light in each, and a pulse that keeps running toward the field
    const f=fract(v.div(1.72)),rib=smoothstep(.10,.07,abs(f.sub(.5))),lit=smoothstep(.026,.012,abs(f.sub(.5))),run=smoothstep(.55,1,sin(v.mul(.72).add(time.mul(5.2)))),edge=smoothstep(.012,.004,abs(abs(u.sub(.5)).sub(.33)));
    m.colorNode=vec3(.010,.011,.014).add(C.mul(.05).mul(near.add(.4))).add(vec3(.03).mul(rib)).add(tmix(C,D,.18).mul(lit).mul(run.mul(2.6).add(.55))).add(D.mul(edge).mul(run.mul(1.3).add(.35)))}
  else{ // a visitors' tunnel: bare concrete, a painted band, and a few cold lamps
    const w=vec2(u.mul(13),v),j=smoothstep(.04,.0,abs(fract(v.div(2.4)).sub(.5)).mul(2.4)),n=sin(w.x.mul(3.1).add(sin(w.y.mul(2.3)).mul(1.7))).mul(sin(w.y.mul(1.7).add(w.x))).mul(.12).add(.88),lamp=smoothstep(.030,.022,abs(u.sub(.5))).mul(tstep(.30,fract(v.div(3.4)))).mul(tstep(fract(v.div(3.4)),.66)),sp=smoothstep(.34,.0,abs(u.sub(.5))).mul(.5).add(.5),band=smoothstep(.005,.002,abs(abs(u.sub(.5)).sub(.415)).sub(.014));
    m.colorNode=vec3(.125,.122,.115).mul(n).mul(sp).mul(j.mul(-.45).add(1)).mul(near.mul(.55).add(.5)).mul(band.oneMinus()).add(C.mul(.30).mul(band)).add(vec3(1.5,1.62,1.75).mul(lamp))}
  const wall=new T.Mesh(q,m);wall.frustumCulled=false;wall.castShadow=true;g.add(wall);
  // the floor: dark matting at home, concrete on the road, brighter toward the mouth
  {const f=new T.PlaneGeometry(HW*2,L);f.rotateX(-PI/2);f.translate(0,.03,(MOUTH+BACK)/2);const k=new T.MeshBasicNodeMaterial({fog:false}),y=uv().y,b=smoothstep(.35,1,y.oneMinus().oneMinus());k.colorNode=(home?vec3(.016,.017,.019).add(C.mul(.03)):vec3(.075,.073,.069)).mul(b.mul(1.1).add(.6));g.add(new T.Mesh(f,k))}
  // the name down both walls, running with you
  {const t=sign_(home?US.NAME:US.road?VN.NAME:'VISITORS'),h=.62,w=L-1.2,P2=[],U2=[],I2=[];for(const s of[-1,1]){const b=P2.length/3,x=s*(HW-(home?.31:.10)),z0=MOUTH+.6,z1=BACK-.6;for(const[z,y,a]of[[z1,1.62,0],[z0,1.62,1],[z0,1.62+h,1],[z1,1.62+h,0]]){P2.push(x,y,z);U2.push((s<0?a:1-a)*w/(h*8),y>1.7?1:0)}I2.push(b,b+1,b+2,b,b+2,b+3)}const k=new T.BufferGeometry();k.setAttribute('position',new T.Float32BufferAttribute(P2,3));k.setAttribute('uv',new T.Float32BufferAttribute(U2,2));k.setIndex(I2);
    const mt=new T.MeshBasicNodeMaterial({side:T.DoubleSide,fog:false,transparent:true,depthWrite:false}),s=texture(t,uv()).r;mt.colorNode=home?tmix(D,vec3(1),.5).mul(1.5):C.mul(.5).add(.02);mt.opacityNode=s.mul(home?.95:.8);g.add(new T.Mesh(k,mt))}
  // the front of the arch: a thick ring, so it reads as something real when it goes over your head
  {const P3=[],I3=[],B=.34;for(let i=0;i<=A;i++){const[x,y]=at(i/A),l=Math.hypot(x,y)||1;for(const[k,z]of[[0,0],[B,0],[B,.9]])P3.push(x+x/l*k,Math.max(0,y+y/l*k),MOUTH-.02+z)}for(let i=0;i<A;i++)for(const k of[0,1]){const a=i*3+k;I3.push(a,a+3,a+1,a+1,a+3,a+4)}const k=new T.BufferGeometry();k.setAttribute('position',new T.Float32BufferAttribute(P3,3));k.setIndex(I3);k.computeVertexNormals();const mm=new T.MeshStandardNodeMaterial({side:T.DoubleSide,roughness:.6});mm.color.copy(home?c0.clone().multiplyScalar(.7):new T.Color(.22,.215,.2));g.add(new T.Mesh(k,mm))}
  // smoke at the mouth, home only. A dozen soft puffs in one draw that clear out of the way as you reach them
  let puff=null;if(home){const n=12,k=new T.InstancedBufferGeometry();k.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));k.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));k.setIndex([0,1,2,0,2,3]);const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T.DynamicDrawUsage);k.setAttribute('puff',a);k.instanceCount=n;const mt=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false}),p=attribute('puff','vec4'),r=uv().sub(.5).length().mul(2),wob=sin(uv().x.mul(9).add(p.x.mul(3)).add(time)).mul(sin(uv().y.mul(8).add(p.z))).mul(.12);
    mt.positionNode=vec3(attribute('position','vec3').xy.mul(1.55),0).add(p.xyz);mt.colorNode=vec3(.50,.51,.53);mt.opacityNode=smoothstep(1,.1,r.add(wob)).mul(p.w);const o=new T.Mesh(k,mt);o.frustumCulled=false;g.add(o);puff={a,s:Array.from({length:n},(_,i)=>({x:rnd(2.6,-2.6)+(i%2?.6:-.6),y:rnd(1.5,.35),z:MOUTH+rnd(.8,-3.2),d:rnd(.5,.2),k:rnd(.30,.16)}))}}
  g.position.x=X0;g.userData={home,puff};return g}
/* where each man stands and where he is going. [lane, metres ahead of you, how far out he fans, top speed] */
const LANE=[[-.95,2.3],[.95,2.9],[-1.9,3.6],[1.9,1.9],[-.75,4.6],[.85,5.2],[-1.85,6.0],[1.8,6.5],[-.7,7.1],[.8,7.8],[-1.9,8.5],[1.75,.3],[-1.75,.9],[1.85,9.0],[-.8,9.6],[.75,10.1],[1.8,4.2]];
export function start(men,yaw){const o=[...men];for(let i=o.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[o[i],o[j]]=[o[j],o[i]]}
  return{t:0,go:-1,z:START,x:X0,v:0,ph:0,out:0,yaw:0,pitch:0,ly:0,men:o.slice(0,LANE.length).map((p,i)=>({p,x:X0+LANE[i][0]+rnd(.1,-.1),z:START-LANE[i][1],v:0,lx:LANE[i][0]*rnd(4.6,2.6),top:7.0+LANE[i][1]*.06+rnd(.5,-.35),w:.05+Math.max(0,10-LANE[i][1])*.055+rnd(.12),b:rnd(6.28),f:rnd(2.5,1.9),up:i%4===1}))}}
/* one step. zo: where the stadium stands. Gives back what the camera needs */
export function step(R,dt,zo){R.t+=dt;const g=R.go>=0?(R.go+=dt):-1,top=6.7,E=STOP;
  // a jog that becomes a run, and he eases off before the middle of the field
  {const left=R.z-E,want=g<.35?0:left<9?Math.max(1.2,top*Math.sqrt(Math.max(.02,left/9))):top;R.v+=clamp(want-R.v,-5*dt,(g<1.5?3.4:4.6)*dt);R.z-=R.v*dt;const u=clamp((MOUTH-2-R.z)/26,0,1);R.x=mix(X0,-2.2,u*u*(3-2*u));if(!R.out&&R.z<MOUTH+.4)R.out=1}
  for(const m of R.men){const p=m.p;let stance='ready',look=null,after,wait=g<m.w,face=PI;
    // waiting: feet on the ground. He stands his own way, shuffles up a step now and then, looks at the man beside him, and a few of them clap
    if(wait){if(m.sx==null){m.sx=m.x;m.sz=m.z;m.nt=rnd(2.6,.3);m.lt=rnd(2,.2);m.la=0;m.st=Math.random()<.5?'hips':'stand';m.tx=m.x;m.tz=m.z;m.cl=m.b>4.4}
      if((m.nt-=dt)<0){m.nt=rnd(7.5,3.5);m.tx=m.sx+rnd(.16,-.16);m.tz=m.sz+rnd(.10,-.34);if(Math.random()<.4)m.st=Math.random()<.5?'hips':'stand'}
      if((m.lt-=dt)<0){m.lt=rnd(2.8,1.1);m.la=Math.random()<.45?0:rnd(1.05,.5)*(m.x>X0?-1:1)}
      const dx=m.tx-m.x,dz=m.tz-m.z,D=Math.hypot(dx,dz),v=D>.03?Math.min(.95,D*5):0;m.sv=(m.sv||0)+clamp(v-(m.sv||0),-4*dt,3*dt);if(D>1e-3){const q=Math.min(D,m.sv*dt);m.x+=dx/D*q;m.z+=dz/D*q}
      stance=m.st;const a=PI+m.la;look=[m.x+Math.sin(a)*6,1.62,m.z+zo+Math.cos(a)*6];face=PI+m.la*.22;
      if(m.cl){const c=Math.sin(R.t*m.f*4.4+m.b),w=clamp(Math.sin(R.t*.55+m.b)*4,0,1),o=.035+.13*Math.max(0,c);if(w>.01)after=(B,loc,arm)=>{const l=loc([o,1.24,.36]),r=loc([-o,1.22,.36]);arm('Larm',l[0],l[1],l[2],.8,w);arm('Rarm',r[0],r[1],r[2],-.8,w)}}
      if(g>=0){stance='ready';look=null;after=undefined}}
    else{const lim=m.z<E-4?Math.max(.5,m.top+(m.z-(E-4))*.45):m.top;m.v+=clamp(lim-m.v,-4*dt,5*dt)}
    m.z-=m.v*dt;const k=clamp((MOUTH-1-m.z)/24,0,1),tx=mix(X0+(m.x0??(m.x0=m.x-X0)),mix(X0,-2.2,k)+(m.x0)+m.lx,k*k*(3-2*k));m.x+=clamp(tx-m.x,-2.6*dt,2.6*dt);
    // nobody runs into you, and you run into nobody
    {const dx=m.x-R.x,dz=m.z-R.z,D=Math.hypot(dx,dz);if(D<1.15&&dz<.6)m.x+=(Math.sign(dx)||1)*(1.15-D)*dt*5}
    for(const q of R.men){if(q===m)continue;const dx=m.x-q.x,dz=m.z-q.z,D=Math.hypot(dx,dz);if(D<.92&&D>1e-3){const f=(.92-D)*dt*3;m.x+=dx/D*f;m.z+=dz/D*f*.5}}
    if(m.z>MOUTH-.6)m.x=clamp(m.x,X0-HW+.62,X0+HW-.62);
    const out=m.z<MOUTH-4,ch=out&&m.up&&g>0?clamp((MOUTH-4-m.z)/4,0,1)*clamp((g<9?1:0),0,1):0;
    p.update(dt,{x:m.x,z:m.z+zo,stance,face:m.v<1?face:undefined,after,turn:m.v<1?3.5:undefined,cheer:ch*.9,look:look||[m.x*.6,1.6+(out?.6:0),m.z+zo-12]})}
  const P=R.tun?.userData.puff;if(P){P.s.forEach((q,i)=>{const t=R.t+i,age=g>0?g:0,d=q.z-R.z,near=clamp((Math.abs(d)-.7)/2.2,0,1);P.a.setXYZW(i,q.x+Math.sin(t*.5+i)*.25,q.y+Math.sin(t*.4+i*2)*.12+age*.05,q.z-age*.12+Math.sin(t*.3+i)*.2,q.k*near*clamp(1-age/7,0,1)*(d<.5?1:0))});P.a.needsUpdate=true}
  return R.z<=E+1.4||g>13.5}
