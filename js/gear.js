// Everything around the game that is a real object: the chain crew, coolers, benches, camera carts, goalposts that shake, streamers in the wind, and a field that remembers every step.
import * as T from 'three/webgpu';
import {uniform,uv,texture,vec2,vec3,float,fract,floor,length,smoothstep,mix,fwidth,max} from 'three/tsl';
import {R,POSE,newPose,copyPose} from './rig.js';
import {YD,bakeStatic,uWet} from './players.js';
import {Prop,Cloth} from './phys.js';
import {TRACK} from './world.js';
import {sq,VN} from './venue.js';
import {shove} from './sideline.js';
const none=[0,0];
const PCW={bayou:[[64.62,.88,12.3,.10,1],[59.02,.95,14.6,.02,1]],highland:[[59.72,1.02,14.6,.07,1],[59.72,1.02,14.6,.07,1]],flatiron:[[62.3,1.15,21,.30,1.1],[61,.56,14.6,0,.78]],frontier:[[66.36,1.0,14.6,.117,1],[66.36,1.0,14.6,.117,1]],brazos:[[60.02,1.02,14.6,0,1],[62.2,1.02,14.6,0,1]]},PCL=e=>PCW[VN.id]?.[e>0?1:0]||[62.4,1.02,14.6,0,1];
/* rain leaves a film on rails, benches, helmets and cases */const std=(c,r=.55)=>{const m=new T.MeshStandardNodeMaterial({color:c});m.roughnessNode=float(r).mul(float(1).sub(uWet.mul(.42))).max(.08);return m};
export class Gear{
  constructor(stad,scene,P3,folk){this.S=stad.group;this.goals=stad.goals;this.boxes=[];this.cyl=[];this.props=[];this.acc=0;
    // what is bolted down, in metres on the stadium's own axes: benches, camera carts, goalpost bases
    for(const s of[-1,1]){for(let i=-2;i<3;i++)this.boxes.push({x:s*sq(32.3),z:i*8.6,hx:.30,hz:3.6,h:.95});for(const z of[-18,20])this.boxes.push({x:s*(sq(30.2)>29?30.2:27.9),z,hx:.75,hz:1.2,h:.72})}
    for(const e of[-1,1])this.cyl.push({x:0,z:e*(60*YD+1.9),r:.27,h:2,m:9999});
    // people who stand on the sideline are as solid as anyone else
    this.cyl.push(...folk);
    this.clocks();this.chains(P3);this.coolers();this.streamers(scene);this.sway=[{a:0,v:0},{a:0,v:0}]}
  /* the play clocks, bolted to the wall behind each end zone, low and flat like the real ones. Every wall is in its own place, so each was measured: distance, height of the middle, how far out, and which way the wall turns */
  clocks(){const c=document.createElement('canvas');c.width=56;c.height=28;this.pcC=c;const t=this.pcT=new T.CanvasTexture(c);t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;const m=new T.MeshBasicNodeMaterial();
    // rows of white bulbs. Up close each one is its own round light with dark board around it, and the ones that are off still show. Too far off to tell apart, they run together into a solid number
    {const G=vec2(56,28),q=uv().mul(G),w=max(fwidth(q.x),fwidth(q.y)),far=smoothstep(.30,.75,w),on=smoothstep(.35,.65,texture(t,mix(floor(q).add(.5).div(G),uv(),far)).r),d=length(fract(q).sub(.5)),soft=w.mul(.7).add(.03),bulb=smoothstep(float(.40).add(soft),float(.40).sub(soft),d),hot=smoothstep(.40,.0,d).mul(.45).add(.75);
      m.colorNode=mix(vec3(.030,.031,.034).mul(bulb).add(.004),vec3(1.0,1.0,1.02).mul(1.55).mul(hot).mul(bulb).add(vec3(.035)),on).mul(far.oneMinus()).add(mix(vec3(.006),vec3(1.12,1.12,1.14),on).mul(far))}
    const k=std(0x43464b,.5),face=new T.PlaneGeometry(2.2,1.1),box=new T.BoxGeometry(2.36,1.26,.16);
    for(const e of[-1,1])for(const s of[-1,1]){const[z,y,x,turn,sc]=PCL(e),g=new T.Group(),f=new T.Mesh(face,m),b=new T.Mesh(box,k);f.position.z=.09;g.add(f,b);g.position.set(s*x,y,e*(z-.09));g.rotation.y=(e>0?Math.PI:0)-s*e*-turn;g.scale.setScalar(sc);g.userData.pc=1;this.S.add(g)}this.playClock('')}
  playClock(p){const g=this.pcC.getContext('2d'),B=[[1,1,1,0,1,1,1],[0,0,1,0,0,1,0],[1,0,1,1,1,0,1],[1,0,1,1,0,1,1],[0,1,1,1,0,1,0],[1,1,0,1,0,1,1],[1,1,0,1,1,1,1],[1,0,1,0,0,1,0],[1,1,1,1,1,1,1],[1,1,1,1,0,1,1]];g.fillStyle='#000';g.fillRect(0,0,56,28);g.fillStyle='#fff';
    // two numbers, 15 bulbs wide and 22 high, strokes three bulbs thick
    if(p!=='')p.padStart(2,'0').split('').forEach((c,i)=>{const x=11+i*19,y=3,s=B[+c],R=(a,b,w,h)=>g.fillRect(x+a,y+b,w,h);if(c==='1'){R(6,0,4,22);R(3,3,3,3);return}if(s[0])R(1,0,13,3);if(s[3])R(1,9.5|0,13,4);if(s[6])R(1,19,13,3);if(s[1])R(0,1,3,11);if(s[2])R(12,1,3,11);if(s[4])R(0,11,3,10);if(s[5])R(12,11,3,s[6]?10:11)});this.pcT.needsUpdate=true}
  /* two sticks ten yards apart with a real chain between them, and the down marker */
  chains(P3){const pole=std(0xd8d8d2,.4),org=std(0xff5a10),blk=std(0x101216),mk=(top)=>{const g=new T.Group(),p=new T.Mesh(new T.CylinderGeometry(.022,.022,2.2,8),pole);g.add(p);if(top){const d=new T.Mesh(new T.CylinderGeometry(.19,.19,.03,20),org);d.rotation.z=Math.PI/2;d.position.y=1.0;g.add(d)}else{const d=new T.Mesh(new T.BoxGeometry(.05,.40,.36),blk);d.position.y=1.02;g.add(d);
      // which down it is, on a card that is flipped after every play
      const c=document.createElement('canvas');c.width=c.height=128;this.dnC=c;const t=this.dnT=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const m=new T.MeshStandardNodeMaterial({map:t,roughness:.6});for(const s of[-1,1]){const f=new T.Mesh(new T.PlaneGeometry(.32,.36),m);f.position.set(s*.027,1.02,0);f.rotation.y=s*Math.PI/2;g.add(f)}}
    {const a=new T.Mesh(new T.CylinderGeometry(.05,.05,1.15,12),org);a.position.y=-.12;g.add(a)}g.traverse(o=>{o.castShadow=true;o.layers.enable(3)});this.S.add(g);return g};
    this.sticks=[mk(1),mk(1),mk(0)].map(g=>{g.position.set(-26.9,1.1,0);const q=new Prop(g,.05,1.1,.05,2.6);q.tall=1;this.props.push(q);return q});
    const p=newPose();copyPose(p,POSE.stand);const o=new T.InstancedMesh(bakeStatic({},p,'REF',P3.lods[1]),P3.coach,3);o.userData={tint:new T.Color(.72,.25,.02)};o.frustumCulled=false;o.receiveShadow=true;this.S.add(o);this.men=o;this.menC=[0,1,2].map(()=>{const c={x:-27.4,z:0,r:.21,h:1.5,m:88};this.cyl.push(c);return c});
    this.rope=new Cloth(26,1,9.144+.30,0,i=>i===0||i===25);this.rope.floor=.02;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(26*2*3),3).setUsage(T.DynamicDrawUsage));const I=[];for(let i=0;i<25;i++)I.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3);g.setIndex(I);g.setAttribute('normal',new T.BufferAttribute(new Float32Array(26*2*3).map((_,i)=>i%3===1?1:0),3));const m=new T.MeshStandardNodeMaterial({color:0xd9dbe0,roughness:.35,metalness:.6,side:T.DoubleSide});this.chain=new T.Mesh(g,m);this.chain.frustumCulled=false;this.S.add(this.chain)}
  coolers(){const org=std(0xff6a13,.45),wht=std(0xf2f2ee,.5);for(const s of[-1,1])for(const z of[-12.6,-4.2,4.4,13]){const g=new T.Group(),b=new T.Mesh(new T.CylinderGeometry(.17,.155,.42,18),org),l=new T.Mesh(new T.CylinderGeometry(.18,.18,.07,18),wht);l.position.y=.235;g.add(b,l);g.traverse(o=>{o.castShadow=true;o.layers.enable(3)});g.position.set(s*sq(31.15),.245,z);this.S.add(g);const q=new Prop(g,.15,.245,.15,11);this.props.push(q)}}
  /* a strip of ribbon on each upright: the only honest wind gauge on the field */
  streamers(scene){const NX=2,NY=9,n=2,P=new Float32Array(n*NX*NY*3),I=[];for(let k=0;k<n;k++)for(let j=0;j<NY-1;j++){const a=k*NX*NY+j*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3).setUsage(T.DynamicDrawUsage));g.setIndex(I);const o=new T.Mesh(g,new T.MeshBasicNodeMaterial({color:0xff5a10,side:T.DoubleSide}));o.frustumCulled=false;scene.add(o);this.str={o,NX,NY,c:[-1,1].map(s=>({s,c:new Cloth(NX,NY,.10,1.15,(i,j)=>j===0)}))}}
  /* set for the next down. from: where this set of downs began, to: the line to gain, ball: where it is now. All in yards from our goal line */
  place(from,to,ball,down,sd=-1){if(this.dn!==down){this.dn=down;const g=this.dnC.getContext('2d');g.fillStyle='#e9500a';g.fillRect(0,0,128,128);g.fillStyle='#fff';g.font='500 118px "Saira Condensed","Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(down||1,64,70);this.dnT.needsUpdate=true}const z=y=>(50-y)*YD,g=to>=100,s=this.sticks,at=[g?null:z(from),g?null:z(to),z(ball)],d=new T.Object3D();for(let i=0;i<3;i++){const q=s[i];q.mesh.visible=at[i]!=null;q.home.set(sd*(26.9-(i===2?.45:0)),1.1,at[i]??0);q.hq.identity()}this.chain.visible=!g;for(const q of this.props)q.reset();
    for(let i=0;i<3;i++){const zz=at[i]??z(ball)+(i?2.4:-2.6);d.position.set(sd*(27.42-(i===2?.42:0)),0,zz+(i===2?.12:-.10));d.rotation.y=-sd*Math.PI/2+(i-1)*.18;d.updateMatrix();this.men.setMatrixAt(i,d.matrix);this.menC[i].x=d.position.x;this.menC[i].z=d.position.z}this.men.instanceMatrix.needsUpdate=true;this.men.instanceMatrix.setUsage?.(T.DynamicDrawUsage);this.rope.on=0;this.sway.forEach(q=>q.a=q.v=0)}
  /* solid things close to a point, in world space */
  solids(x,z,zo,R_){const B=[],C=[];for(const b of this.boxes)if(Math.abs(b.x-x)<R_+b.hx&&Math.abs(b.z+zo-z)<R_+b.hz)B.push({x:b.x,z:b.z+zo,hx:b.hx,hz:b.hz,h:b.h});for(const c of this.cyl)if(!c.off&&Math.abs(c.x-x)<R_&&Math.abs(c.z+zo-z)<R_){const o=c.soft?shove(c.x,c.z):none;C.push({pl:null,x:c.x+o[0],z:c.z+zo+o[1],r:c.r,h:c.h,vx:0,vz:0,m:c.m,ix:0,iz:0,low:0})}return[B,C]}
  doink(end,vx){const q=this.sway[end];q.v+=clampV(vx*.010,.16)}
  step(dt,wind,t,goalZ,near){
    // the steel rings: a stiff, lightly damped spring
    this.sway.forEach((q,i)=>{const n=Math.max(1,Math.ceil(dt/.006)),h=dt/n;for(let k=0;k<n;k++){q.v+=(-q.a*1150-q.v*2.2+wind[0]*.012*Math.sin(t*2.1+i))*h;q.a+=q.v*h}this.goals[i].rotation.z=q.a});
    // chain: hangs from the sticks wherever they are now
    if(this.chain.visible){const e=q=>{const p=new T.Vector3(.02,-.92,0).applyQuaternion(q.mesh.quaternion).add(q.mesh.position);return[p.x,Math.max(.03,p.y),p.z]},a=e(this.sticks[0]),b=e(this.sticks[1]),r=this.rope,at=i=>i===0?a:b;if(!r.on){r.set((i)=>{const u=i/25;return[a[0]+(b[0]-a[0])*u,.03,a[2]+(b[2]-a[2])*u]});this.rs=90}if(this.rs>0||this.sticks[0].on||this.sticks[1].on){this.rs--;if(this.sticks[0].on||this.sticks[1].on)this.rs=60;r.step(dt,0,0,i=>at(i),.93);const P=this.chain.geometry.attributes.position;for(let i=0;i<26;i++)for(let k=0;k<2;k++){P.array[(i*2+k)*3]=r.x[i*3]+(k?.017:-.017);P.array[(i*2+k)*3+1]=r.x[i*3+1]+(k?.012:0);P.array[(i*2+k)*3+2]=r.x[i*3+2]}P.needsUpdate=true}}
    // streamers
    {const Q=this.str,A=Q.o.geometry.attributes.position,a=this.sway[0].a;Q.c.forEach((q,k)=>{const at=i=>[q.s*2.82-13.6*a+(i-.5)*.10,13.62,goalZ],c=q.c;if(!c.on||Math.abs(c.x[2]-goalZ)>1)c.set((i,j)=>{const p=at(i);return[p[0]+j*.02,p[1]-j*c.dy,p[2]]});const g=1+.45*Math.sin(t*2.7+k)+.25*Math.sin(t*6.1+k*2);c.step(dt,wind[0]*3.1*g+Math.sin(t*9+k)*1.6,wind[1]*3.1*g+Math.cos(t*8+k)*1.2,i=>at(i),.965);A.array.set(c.x,k*Q.NX*Q.NY*3)});A.needsUpdate=true}}
}
const clampV=(v,m)=>Math.max(-m,Math.min(m,v));
/* ---------------- the field remembers ----------------
   A map of the whole field, about 12 cm to a cell. Cleats and bodies press into it: footprints and slide marks in snow, mud when it is wet, scuffs when it is dry. */
export class Tracks{
  constructor(){this.W=TRACK.W;this.H=TRACK.H;this.d=new Uint8Array(this.W*this.H);const t=TRACK.tex;t.image={data:this.d,width:this.W,height:this.H};t.needsUpdate=true;this.t=t;this.dirty=false;this.tm=0}
  clear(){this.d.fill(0);this.t.needsUpdate=true}
  // x, y in yards on the field (y from our goal line), r in yards
  press(x,y,rx,ry,ang,v){const W=this.W,H=this.H,cx=(x/60+.5)*W,cy=(y+12)/124*H,sx=rx/60*W,sy=ry/124*H,m=Math.max(sx,sy)+1,c=Math.cos(ang),s=Math.sin(ang);if(cx<m||cy<m||cx>W-m||cy>H-m)return;for(let j=Math.floor(cy-m);j<=cy+m;j++)for(let i=Math.floor(cx-m);i<=cx+m;i++){const dx=i-cx,dy=j-cy,a=(dx*c+dy*s)/sx,b=(-dx*s+dy*c)/sy,e=a*a+b*b;if(e>1.6)continue;const k=(j*W+i),q=Math.min(1,1.6-e)*v;if(this.d[k]<255)this.d[k]=Math.min(255,Math.max(this.d[k],q*170)+q*38)}this.dirty=true}
  flush(dt){this.tm+=dt;if(this.dirty&&this.tm>.16){this.tm=0;this.dirty=false;this.t.needsUpdate=true}}
}
