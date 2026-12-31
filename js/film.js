// The film room. Every pass and run of your drive is written down as it happens: where all 22 men and the ball were, fifteen times a second.
// Later the same men walk through it again while you look down from high behind the offense, see how much room every receiver had, and where the ball should have gone.
import * as T from 'three/webgpu';
import {uv,vec3,float,smoothstep,uniform} from 'three/tsl';
import {clamp,mix} from './sim.js';
const YD=.9144,hyp=Math.hypot,PI=Math.PI,ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* agents come in this order: five receivers, seven defenders, four linemen, five blockers, the quarterback */
const REC=[0,1,2,3,4],DEF=[5,6,7,8,9,10,11],QB=21,N=22;
export class Film{
  constructor(scene){this.L=[];this.cur=null;this.g=new T.Group();this.g.visible=false;scene.add(this.g);this.a=uniform(.7);this.m=[[1.5,1.55,1.6],[1.9,1.35,.30]].map(c=>{const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3});m.colorNode=vec3(...c);m.opacityNode=smoothstep(0,.3,uv().x).mul(smoothstep(1,.7,uv().x)).mul(this.a);return m})}
  /* ---- writing it down ---- */
  open(o){this.cur={...o,f:[],end:null}}
  add(t,A,b,zo){const c=this.cur;if(!c||c.f.length&&t-c.f[c.f.length-1].t<.062||c.f.length>190)return;const q=new Float32Array(N*4+3);A.forEach(([,p],i)=>{if(i>=N)return;q[i*4]=p.x;q[i*4+1]=p.z;q[i*4+2]=p.yaw||0;q[i*4+3]=p.rag&&p.rag.fell||p.fallA>.5?1:0});q[88]=b[0];q[89]=b[1];q[90]=b[2];c.f.push({t,q})}
  close(o){const c=this.cur;if(!c||c.done)return;c.done=1;Object.assign(c,o);this.L.push(c);if(this.L.length>16)this.L.shift()}
  /* the plays of one drive that can be shown */
  drive(d){return this.L.filter(c=>c.drv===d&&c.f.length>8)}
  /* ---- reading it ---- */
  room(q,i){let m=99;for(const d of DEF)m=Math.min(m,hyp(q[i*4]-q[d*4],q[i*4+1]-q[d*4+1]));return m/YD}
  read(c){if(c.r)return c.r;const r=c.r={},F=c.f,till=c.rel??c.tEnd??F[F.length-1].t;if(c.pass)for(const f of F){if(f.t<1.2||f.t>till)continue;for(const i of REC){const y=-f.q[i*4+1]/YD,x=f.q[i*4]/YD,m=this.room(f.q,i);if(y<1||Math.abs(x)>26.4||y>60)continue;const s=Math.min(m,7)+Math.min(y,20)*.06;if(!r.best||s>r.best.s)r.best={i,t:f.t,m,s}}}
    const at=c.rel!=null?F.reduce((a,f)=>Math.abs(f.t-c.rel)<Math.abs(a.t-c.rel)?f:a):null;if(at&&c.to!=null)r.to={i:c.to,m:this.room(at.q,c.to)};
    const no=i=>'Number '+c.no[i],y=v=>{const n=Math.round(v);return n<1?'no room':n+(n===1?' yard':' yards')+' of room'},b=r.best,o=r.to;
    r.say=!c.pass?c.why||'':b&&b.m>=2.5&&(!o||b.i!==o.i&&b.m>=o.m+1.5)?no(b.i)+' had '+y(b.m)+' at '+b.t.toFixed(1)+' seconds.'+(o?' You threw to number '+c.no[o.i]+', who had '+y(o.m)+'.':c.kind==='sack'?' The ball never came out.':''):o?(o.m<1.5?'Nobody was open. ':'Right man. ')+no(o.i)+' had '+y(o.m)+'.':c.kind==='sack'?'Nobody got open in time.':c.why||'';
    r.mark=c.rel!=null&&b&&o&&b.i!==o.i&&b.m>=o.m+1.5?b.i:o?o.i:b?.i;r.stop=b&&r.mark===b.i&&(!o||b.i!==o.i)?Math.min(b.t,till):till;return r}
  /* ---- showing it ---- */
  start(L,k,men,zo){this.P=L;this.k=k;this.men=men;this.zo=zo;const c=this.c=L[k],F=c.f;this.r=this.read(c);this.t=F[0].t-.5;this.t0=F[0].t;this.t1=F[F.length-1].t;this.on=true;this.hold=0;this.held=false;this.fi=0;this.snap=true;this.lines()}
  lines(){for(const m of this.g.children)m.geometry.dispose();this.g.clear();const F=this.c.f,end=this.c.rel??Math.min(this.t1,2.4);if(this.c.pass)for(const i of REC){const P=[],U=[],I=[];let px=null;const pts=[];for(const f of F){if(f.t>end+.5)break;const x=f.q[i*4],z=f.q[i*4+1];if(px&&hyp(x-px[0],z-px[1])<.35)continue;px=[x,z];pts.push(px)}if(pts.length<3)continue;pts.forEach((p,j)=>{const a=pts[Math.max(0,j-1)],b=pts[Math.min(pts.length-1,j+1)],l=hyp(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*.13,nz=(b[0]-a[0])/l*.13;P.push(p[0]+nx,.04,p[1]+nz,p[0]-nx,.04,p[1]-nz);U.push(0,0,1,0);if(j){const e=j*2;I.push(e-2,e,e-1,e-1,e,e+1)}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);const m=new T.Mesh(g,this.m[i===this.r.mark?1:0]);m.frustumCulled=false;m.renderOrder=2;this.g.add(m)}this.g.visible=true}
  stop(){this.g.visible=false;this.c=null}
  at(t){const F=this.c.f,n=F.length;let i=this.fi;if(i>n-2||F[i].t>t)i=0;while(i<n-2&&F[i+1].t<=t)i++;this.fi=i;const a=F[i],b=F[i+1],k=clamp((t-a.t)/Math.max(1e-4,b.t-a.t),0,1);return[a.q,b.q,k]}
  /* returns the ball: where it is and which way it points */
  step(dt){let ds=0;if(this.on){if(this.hold>0){this.hold-=dt}else{ds=dt*.62;this.t+=ds;if(!this.held&&this.r.stop!=null&&this.t>=this.r.stop){this.held=true;this.hold=1.7}if(this.t>this.t1+1.0){this.t=this.t0-.5;this.held=false;this.snap=true}}}
    const t=clamp(this.t,this.t0,this.t1-1e-3),[A,B,k]=this.at(t),c=this.c,pre=t<=0,bx=mix(A[88],B[88],k),by=mix(A[89],B[89],k),bz=mix(A[90],B[90],k);
    this.men.forEach((p,i)=>{const o=i*4,x=mix(A[o],B[o],k),z=mix(A[o+1],B[o+1],k),yw=A[o+2]+ang(B[o+2]-A[o+2])*k,down=A[o+3]>.5;if(this.snap||p.rag)p.place(x,z,yw);const line=i>=12&&i<QB,off=i<5||i>=16,a={x,z,face:yw,turn:14,look:[bx,Math.max(.6,by),bz],stance:pre?i<5?i===4?'rb':'wr':i<12?'ready':i<16?'dl':i===QB?'qb':i===18?'center':'ol':line&&t<3?off?'set':'drive':i===QB&&t<(c.rel??c.tEnd??9)?'qb':'ready'};if(down){a.fall=1;a.fallYaw=yw;a.fallTime=.5}else if(p.fallT>0)p.place(x,z,yw);if(ds>0||this.snap)p.update(Math.max(ds,1e-3),a)});this.snap=false;
    const d=[B[88]-A[88],B[89]-A[89],B[90]-A[90]];return{p:[bx,by,bz],d:hyp(...d)>.25?d:[0,.4,-1],t,q:[A,B,k]}}
  seek(u){this.t=mix(this.t0,this.t1,u);this.snap=true;this.held=true;this.hold=0}
  /* how much room each receiver has right now, in yards. Nothing before the routes have started or once somebody has the ball */
  tags(){const c=this.c;if(!c?.pass||this.t<.5||this.t>(c.rel!=null?c.rel+.15:c.tEnd??99))return[];const[A,,]=this.at(clamp(this.t,this.t0,this.t1-1e-3));return REC.map(i=>({i,no:c.no[i],m:this.room(A,i),x:this.men[i].x,z:this.men[i].z,on:i===this.r.mark}))}
}
