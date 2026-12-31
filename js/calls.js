// The men on both sidelines who send in the call: one in a bright shirt who signals, one with a board of four pictures, and one who holds up a sheet behind them so nobody in the stands can steal it.
import * as T from 'three/webgpu';
import {uniform,uv,texture,vec2,vec3,float,sin,time,positionLocal,attribute,mix,smoothstep} from 'three/tsl';
import {POSE,newPose,copyPose} from './rig.js';
import {Player,bakeStatic,YD} from './players.js';
import {sq} from './venue.js';
const PI=Math.PI,SHIRT=[new T.Color(.80,.60,.02),new T.Color(.06,.42,.10)],GREY=new T.Color(.10,.10,.11);
/* sixteen boards. Plain shapes and fruit colors, drawn here, so they look the same on every phone */
function boards(){const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),C=['#f4c417','#1d56b8','#d8281e','#1e8a3c','#f3f1ea','#f07818','#7a2fa0','#14181c','#58c4e8'];let n=0;
  const S=[(r)=>{g.arc(0,0,r,0,7)},(r)=>{g.rect(-r*.85,-r*.85,r*1.7,r*1.7)},(r)=>{g.moveTo(0,-r);g.lineTo(r,r*.8);g.lineTo(-r,r*.8)},(r)=>{for(let i=0;i<10;i++){const a=i*PI/5-PI/2,q=i%2?r*.42:r;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}},(r)=>{g.moveTo(-r*.2,-r);g.lineTo(r*.7,-r);g.lineTo(r*.1,-r*.15);g.lineTo(r*.65,-r*.15);g.lineTo(-r*.55,r);g.lineTo(-r*.1,r*.1);g.lineTo(-r*.7,r*.1)},(r)=>{g.arc(0,0,r,.6,5.2);g.arc(r*.42,0,r*.72,5.0,.8,true)},(r)=>{g.rect(-r,-r*.32,r*2,r*.64);g.rect(-r*.32,-r,r*.64,r*2)},(r)=>{g.moveTo(0,r);g.bezierCurveTo(-r*1.6,-r*.2,-r*.7,-r*1.3,0,-r*.4);g.bezierCurveTo(r*.7,-r*1.3,r*1.6,-r*.2,0,r)}];
  for(let k=0;k<16;k++)for(let j=0;j<4;j++){const x=(k%4)*256+(j&1)*128,y=(k>>2)*256+(j>>1)*128,b=(k*3+j*2+(j>>1))%9;g.fillStyle=C[b];g.fillRect(x,y,128,128);g.save();g.translate(x+64,y+64);g.beginPath();S[(k*5+j*3+n)%8](42);g.closePath();g.fillStyle=C[(b+4+k%3)%9]===C[b]?'#fff':C[(b+4+k%3)%9];g.fill();g.restore();g.strokeStyle='#0c0d10';g.lineWidth=6;g.strokeRect(x,y,128,128);n++}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
/* what his hands do. Left hand, right hand, in metres in front of him */
const MOVES=[[[.10,1.72,.12],[-.10,1.72,.12]],[[.55,1.45,.12],[-.55,1.45,.12]],[[.08,1.30,.22],[-.30,2.0,.08]],[[.30,2.0,.08],[-.08,1.30,.22]],[[.22,1.05,.30],[-.22,1.25,.40]],[[-.12,1.35,.24],[.12,1.35,.24]],[[.12,1.02,.24],[-.45,1.5,.35]],[[.35,1.75,.15],[-.35,1.75,.15]]];
export class Calls{
  constructor(group,scene,P3,folk,gear,n){this.folk=folk;this.sides=[];this.all=[];const mk=(pose)=>{const p=newPose();copyPose(p,POSE[pose]);return bakeStatic({},p,'REF',P3.lods[1])},dish=mk('s_dish'),up=mk('s_up'),tex=boards();
    const bm=new T.MeshStandardNodeMaterial({roughness:.7,side:T.DoubleSide});{const k=attribute('cell','float').add(.5).floor(),q=vec2(k.mod(4).floor().add(uv().x).div(4),k.div(4).floor().add(uv().y.oneMinus()).div(4));bm.colorNode=texture(tex,vec2(q.x,q.y.oneMinus())).rgb}
    const tm=new T.MeshStandardNodeMaterial({roughness:.95,side:T.DoubleSide});{const p=positionLocal,e=float(.5).sub(uv().y.sub(.5)),w=sin(p.x.mul(4.2).add(time.mul(1.9))).mul(.05).add(sin(p.y.mul(5).sub(time.mul(1.5)).add(p.x.mul(2))).mul(.035)).mul(e);tm.positionNode=vec3(p.x,p.y,p.z.add(w));tm.colorNode=vec3(.022,.023,.027).mul(sin(p.x.mul(4.2).add(time.mul(1.9))).mul(.3).add(1))}
    const mesh=(g,m)=>{const o=new T.Mesh(g,m);o.receiveShadow=true;group.add(o);(this.ms||(this.ms=[])).push([o,o.layers.mask]);return o};
    for(const s of[-1,1]){const men=[];for(let i=0;i<n;i++){const p=new Player(P3.A,scene,'coach','REF',12+i,60+i+(s>0?4:0));p.isStaff=true;p.lod[0].userData.tint=SHIRT[i];this.all.push(p);men.push({p,ph:Math.random()*9,k:0,t:0,L:[.2,1,.2],R:[-.2,1,.2],w:0})}
      const st=[dish,up].map(g=>{const o=mesh(g,P3.coach);o.userData={tint:GREY};return o}),bg=new T.PlaneGeometry(.92,.92);bg.setAttribute('cell',new T.BufferAttribute(new Float32Array(4),1));const bd=mesh(bg,bm),tp=mesh(new T.PlaneGeometry(2.5,1.5,14,8),tm),c=[0,1,2].map(()=>{const q={x:s*sq(28),z:0,r:.21,h:1.5,m:88};gear.cyl.push(q);return q});this.sides.push({s,men,st,bd,tp,c,x:0,z:0})}}
  /* near the ball, inside the team area, and where nobody is standing already. Metres on the stadium's own axes */
  place(zb,zo){for(const q of this.sides){const s=q.s,x=s*sq(27.95),free=(a,b,r)=>{let k=0;for(const f of this.folk)if(!f.off){const d=Math.hypot(f.x-a,f.z-b);if(d<r)k+=r-d}return k};let best=0,bc=1e9;const w=Math.max(-19,Math.min(19,zb+(s<0?6.5:2)));for(let i=-14;i<=14;i++){const z=w+i*.6;if(Math.abs(z)>21)continue;if(s<0&&Math.abs(z-zb)<3.6)continue;const c=Math.abs(i)*.12+3*(free(x,z,.9)+free(x,z+1.25,.8)+free(x,z-1.2,.8)+free(x+s*.85,z,.7));if(c<bc){bc=c;best=z}}q.x=x;q.z=best;
      const yw=-s*PI/2,put=(o,a,b,y=0)=>{o.position.set(a,y,b);o.rotation.y=yw};put(q.st[0],x,best+1.25);put(q.bd,x-s*.47,best+1.25,1.36);put(q.st[1],x+s*.95,best);put(q.tp,x+s*.80,best,1.32);
      {const a=q.bd.geometry.attributes.cell;a.array.fill(Math.random()*16|0);a.needsUpdate=true}
      q.c[0].x=x;q.c[0].z=best;q.c[1].x=x;q.c[1].z=best+1.25;q.c[2].x=x+s*.95;q.c[2].z=best;q.men.forEach((m,i)=>{m.p.place(x,best-i*1.2+zo,yw)})}}
  /* out of the way while you sit on the bench */
  vis(v){if(this.v_===v)return;this.v_=v;for(const[o,m]of this.ms||[])o.layers.mask=v?m:0}
  update(dt,S,ball,zo){const pre=S.mode==='pre',live=S.mode==='live'||S.mode==='air'||S.mode==='run'||S.mode==='ret';for(const q of this.sides)q.men.forEach((m,i)=>{const p=m.p;if(p.rag||p.rise){p.update(dt,{x:q.x,z:q.z-i*1.2+zo,stance:'stand',look:ball});return}
      if((m.t-=dt)<0){m.t=.42+Math.random()*.5;let k=Math.random()*MOVES.length|0;if(k===m.k)k=(k+3)%MOVES.length;m.k=k}m.w+=((pre?1:0)-m.w)*(1-Math.exp(-dt*5));const e=1-Math.exp(-dt*11),M=MOVES[m.k];for(let j=0;j<3;j++){m.L[j]+=(M[0][j]-m.L[j])*e;m.R[j]+=(M[1][j]-m.R[j])*e}
      p.update(dt,{x:q.x,z:q.z-i*1.2+zo,stance:pre?'stand':'hips',look:live||S.mode==='done'?ball:[0,1.3,-5],face:Math.atan2(-q.s,.18*(q.s<0?1:-1)),turn:5,after:m.w>.02?(B,loc,arm)=>{const h=B.k;for(const[l,v,g]of[['Larm',m.L,.7],['Rarm',m.R,-.7]]){const a=loc([v[0],v[1]*h,v[2]]);arm(l,a[0],a[1],a[2],g,m.w,v[1]>1.6?-.2:-1)}}:undefined})})}
}
