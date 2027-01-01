// Skeleton, motion capture playback, inverse kinematics and pose blending. Model space: metres, y up, facing +z, left side is +x.
import {clamp,mix} from './sim.js';
const V=(x=0,y=0,z=0)=>[x,y,z];
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
export const qinv=a=>[-a[0],-a[1],-a[2],a[3]],qrot=(q,v)=>{const[x,y,z,w]=q,ix=w*v[0]+y*v[2]-z*v[1],iy=w*v[1]+z*v[0]-x*v[2],iz=w*v[2]+x*v[1]-y*v[0],iw=-x*v[0]-y*v[1]-z*v[2];return[ix*w-iw*x-iy*z+iz*y,iy*w-iw*y-iz*x+ix*z,iz*w-iw*z-ix*y+iy*x]};
export const qax=(ax,a)=>{const s=Math.sin(a/2),n=norm(ax);return[n[0]*s,n[1]*s,n[2]*s,Math.cos(a/2)]};
export const qnl=(a,b,t)=>{const d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=d<0?-t:t,u=1-t;const r=[a[0]*u+b[0]*s,a[1]*u+b[1]*s,a[2]*u+b[2]*s,a[3]*u+b[3]*s],l=Math.hypot(...r);return[r[0]/l,r[1]/l,r[2]/l,r[3]/l]};
export let R=null; // the loaded rig. Quaternions and positions live in flat arrays so the animation loop allocates almost nothing.
const mulF=(o,k,a,i,b,j)=>{const ax=a[i],ay=a[i+1],az=a[i+2],aw=a[i+3],bx=b[j],by=b[j+1],bz=b[j+2],bw=b[j+3];o[k]=aw*bx+ax*bw+ay*bz-az*by;o[k+1]=aw*by-ax*bz+ay*bw+az*bx;o[k+2]=aw*bz+ax*by-ay*bx+az*bw;o[k+3]=aw*bw-ax*bx-ay*by-az*bz};
const imulF=(o,k,a,i,b,j)=>{const ax=-a[i],ay=-a[i+1],az=-a[i+2],aw=a[i+3],bx=b[j],by=b[j+1],bz=b[j+2],bw=b[j+3];o[k]=aw*bx+ax*bw+ay*bz-az*by;o[k+1]=aw*by-ax*bz+ay*bw+az*bx;o[k+2]=aw*bz+ax*by-ay*bx+az*bw;o[k+3]=aw*bw-ax*bx-ay*by-az*bz};
const nlF=(o,k,a,i,b,j,t)=>{const s=a[i]*b[j]+a[i+1]*b[j+1]+a[i+2]*b[j+2]+a[i+3]*b[j+3]<0?-t:t,u=1-t,x=a[i]*u+b[j]*s,y=a[i+1]*u+b[j+1]*s,z=a[i+2]*u+b[j+2]*s,w=a[i+3]*u+b[j+3]*s,l=1/Math.sqrt(x*x+y*y+z*z+w*w);o[k]=x*l;o[k+1]=y*l;o[k+2]=z*l;o[k+3]=w*l};
// orientation whose y axis is d and whose x axis leans toward n
const frameF=(o,dx,dy,dz,nx,ny,nz)=>{let l=1/Math.sqrt(dx*dx+dy*dy+dz*dz);dx*=l;dy*=l;dz*=l;const k=nx*dx+ny*dy+nz*dz;nx-=dx*k;ny-=dy*k;nz-=dz*k;l=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=l;ny*=l;nz*=l;const zx=ny*dz-nz*dy,zy=nz*dx-nx*dz,zz=nx*dy-ny*dx,t=nx+dy+zz;let s;
  if(t>0){s=.5/Math.sqrt(t+1);o[0]=(dz-zy)*s;o[1]=(zx-nz)*s;o[2]=(ny-dx)*s;o[3]=.25/s}
  else if(nx>dy&&nx>zz){s=2*Math.sqrt(1+nx-dy-zz);o[0]=.25*s;o[1]=(dx+ny)/s;o[2]=(zx+nz)/s;o[3]=(dz-zy)/s}
  else if(dy>zz){s=2*Math.sqrt(1+dy-nx-zz);o[0]=(dx+ny)/s;o[1]=.25*s;o[2]=(zy+dz)/s;o[3]=(zx-nz)/s}
  else{s=2*Math.sqrt(1+zz-nx-dy);o[0]=(zx+nz)/s;o[1]=(zy+dz)/s;o[2]=.25*s;o[3]=(ny-dx)/s}};
// shortest rotation from a to b
const arcF=(o,ax,ay,az,bx,by,bz)=>{const la=1/Math.sqrt(ax*ax+ay*ay+az*az),lb=1/Math.sqrt(bx*bx+by*by+bz*bz);ax*=la;ay*=la;az*=la;bx*=lb;by*=lb;bz*=lb;const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,w=1+ax*bx+ay*by+az*bz,l=1/Math.sqrt(x*x+y*y+z*z+w*w);o[0]=x*l;o[1]=y*l;o[2]=z*l;o[3]=w*l};
const t4=new Float32Array(4),u4=new Float32Array(4),v4=new Float32Array(4);
/* Six real bodies share one set of triangles, seams and paint: receiver, corner, back, linebacker, D-line, O-line. A man is a mixture of them, skeleton included, so nobody is a stretched copy of somebody else.
   w: how much of each (they add up to one). Gives the points and normals for every level of detail, where his joints are, and how tall he stands */
export const BUILDS=['wr','slim','back','big','dline','oline'];
const normals=(l,P)=>{if(!l.weld){const m=new Map();l.weld=new Int32Array(l.nv);for(let i=0;i<l.nv;i++){const k=Math.round(l.P[i*3]*4e4)+','+Math.round(l.P[i*3+1]*4e4)+','+Math.round(l.P[i*3+2]*4e4);if(!m.has(k))m.set(k,i);l.weld[i]=m.get(k)}}
  const N=new Float32Array(l.nv*3),I=l.I,w=l.weld;for(let t=0;t<I.length;t+=3){const a=w[I[t]]*3,b=w[I[t+1]]*3,c=w[I[t+2]]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const e of[a,b,c]){N[e]+=x;N[e+1]+=y;N[e+2]+=z}}
  for(let i=0;i<l.nv;i++){const a=w[i]*3,e=i*3;if(a!==e){N[e]=N[a];N[e+1]=N[a+1];N[e+2]=N[a+2]}}for(let i=0;i<l.nv*3;i+=3){const m=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=m;N[i+1]/=m;N[i+2]/=m}return N};
export function shape(w){const on=R.builds.map((b,i)=>[b,w[i+1]||0]).filter(q=>q[1]),rp=Float32Array.from(R.rp);let k=R.k0*(w[0]||0);for(const[b,f]of on){k+=b.k*f;for(let i=0;i<rp.length;i++)rp[i]+=b.R[i]*f}
  return{...skel(rp),k,lods:R.lods.map((l,j)=>{const P=Float32Array.from(l.P),D=new Float32Array(l.nv*3),N=new Int8Array(l.nv*4);for(const[b,f]of on){const q=b.Q[j],n=b.N[j]||(b.N[j]=(()=>{const V=Float32Array.from(l.P);for(let i=0;i<V.length;i++)V[i]+=q[i]*.0004;const a=normals(l,V),b0=l.N0||(l.N0=normals(l,l.P));for(let i=0;i<a.length;i++)a[i]-=b0[i];return a})());for(let i=0;i<P.length;i++){P[i]+=q[i]*.0004*f;D[i]+=n[i]*f}}
    for(let i=0;i<l.nv;i++){const x=l.N[i*4]/127+D[i*3],y=l.N[i*4+1]/127+D[i*3+1],z=l.N[i*4+2]/127+D[i*3+2],m=127/(Math.hypot(x,y,z)||1);N[i*4]=x*m;N[i*4+1]=y*m;N[i*4+2]=z*m}if(w.face&&j<2){const h=l.parts.find(p=>p[0]==='head'),V=l.hv||(l.hv=[...new Set(l.I.subarray(h[1],h[1]+h[2]))]);const[jaw,chin,nz,nw,cheek,brow]=w.face,t=R.tip,g=(v,a)=>Math.exp(-v*v/(a*a));for(const i of V){const x=P[i*3],y=P[i*3+1]-t[1],z=P[i*3+2]-t[2],fr=clamp((z+.10)/.07,0,1),ax=Math.abs(x);P[i*3]=x*(1+fr*(jaw*.085*g(y+.062,.030)+cheek*.055*g(y-.004,.024)*clamp((ax-.02)/.03,0,1)+nw*.20*g(y+.004,.016)*g(ax,.022)));P[i*3+1]+=-chin*.0055*fr*g(y+.075,.028);P[i*3+2]+=fr*(nz*.0055*g(y+.002,.020)*g(ax,.013)+brow*.0036*g(y-.047,.012)*g(ax,.05)+chin*.004*g(y+.072,.018)*g(ax,.024))}}
    return{P,N}})}}
/* offsets from joint to joint and limb lengths, for one man's skeleton */
function skel(rp){const n=R.n,off=new Float32Array(n*3),q=R.restQ,p=i=>[rp[i*3],rp[i*3+1],rp[i*3+2]],len_={};for(let i=0;i<n;i++){const a=R.par[i];off.set(a<0?p(i):qrot(qinv(q(a)),sub(p(i),p(a))),i*3)}
  for(const S of['L','R'])for(const[k,a,b,c]of[['arm','UpperArm','Forearm','Hand'],['leg','Thigh','Calf','Foot']]){const A=p(R.ix[`${S} ${a}`]),B=p(R.ix[`${S} ${b}`]),C=p(R.ix[`${S} ${c}`]);len_[S+k]=[len(sub(B,A)),len(sub(C,B))]}return{rp,off,len:len_}}
/* hip heights in the poses were written for shorter legs */
const hipY=y=>R.hip[1]+(y-R.hip[0])*R.hip[2];
export async function loadRig(buf,far){
  const hl=new Uint32Array(buf,0,1)[0],h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),o=4+hl;
  const f32=([a,n])=>new Float32Array(buf,o+a,n),i16=([a,n])=>new Int16Array(buf,o+a,n),u8=([a,n])=>new Uint8Array(buf,o+a,n),i8=([a,n])=>new Int8Array(buf,o+a,n),u16=([a,n])=>new Uint16Array(buf,o+a,n);
  const n=h.bones.length,ix=Object.fromEntries(h.bones.map((b,i)=>[b,i]));
  R={n,ix,par:Int16Array.from(h.parent),main:h.main.map(b=>ix[b]),rq:f32(h.restQ),rp:f32(h.restP),off:new Float32Array(n*3),lq:new Float32Array(n*4),ibq:new Float32Array(n*4),ax:new Float32Array(n*3),lods:h.lods.map(l=>({...l,P:f32(l.P),N:i8(l.N),U:f32(l.U),U2:f32(l.U2),J:u8(l.J),W:u8(l.W),I:u16(l.I)})),clips:{},names:h.bones};
  {const l=R.lods[0],q=l.parts.find(p=>p[0]==='head');let b=-9;for(let i=q[1];i<q[1]+q[2];i++){const v=l.I[i]*3;if(l.P[v+2]>b){b=l.P[v+2];R.tip=[l.P[v],l.P[v+1],b]}}}
  R.hip=h.hip;R.k0=h.k;R.builds=h.builds.map(b=>({n:b.n,k:b.k,R:f32(b.R),Q:b.Q.map(i16),N:[]}));
  // a third as many triangles over the same points, for men a long way off
  if(far){const s=atob(far.idx),u=new Uint8Array(s.length);for(let i=0;i<u.length;i++)u[i]=s.charCodeAt(i);R.far={parts:far.parts,I:new Uint16Array(u.buffer)}}
  const q=i=>[...R.rq.subarray(i*4,i*4+4)],p=i=>[...R.rp.subarray(i*3,i*3+3)];R.restQ=q;R.restP=p;
  for(let i=0;i<n;i++){const a=R.par[i];R.off.set(a<0?p(i):qrot(qinv(q(a)),sub(p(i),p(a))),i*3);R.lq.set(a<0?q(i):qmul(qinv(q(a)),q(i)),i*4);R.ibq.set(qinv(q(i)),i*4);R.ax.set(norm(qrot(q(i),[1,0,0])),i*3)}R.base=skel(R.rp);
  
  R.desc=Array.from({length:n},(_,i)=>{const d=[];for(let j=i+1;j<n;j++){let a=R.par[j];while(a>=0){if(a===i){d.push(j);break}a=R.par[a]}}return Int16Array.from(d)});
  // limb constants: rest frame inverse times rest rotation, so a solved direction maps straight to a bone rotation
  R.limb={};for(const S of['L','R'])for(const[k,a,b,c]of[['arm','UpperArm','Forearm','Hand'],['leg','Thigh','Calf','Foot']]){const A=ix[`${S} ${a}`],B=ix[`${S} ${b}`],C=ix[`${S} ${c}`],p0=k==='leg'?[0,0,1]:[0,-.25,-1],con=(i,j)=>{const r0=sub(p(j),p(i)),n0=cross(r0,p0),f=new Float32Array(4);frameF(f,...r0,...n0);return Float32Array.from(qmul(qinv([...f]),q(i)))};R.limb[S+k]={A,B,C,l1:len(sub(p(B),p(A))),l2:len(sub(p(C),p(B))),ca:con(A,B),cb:con(B,C)}}
  for(const k in h.clips){const c=h.clips[k],s=i16(c.q),f=new Float32Array(s.length);for(let i=0;i<s.length;i++)f[i]=s[i]/32767;R.clips[k]={...c,q:f,r:f32(c.r)}}
  R.finger=h.bones.map(b=>/Finger/.test(b)?{side:b[0]==='L'?1:-1,f:+b[8],j:+(b[9]||0)}:null);R.fing=h.bones.map((b,i)=>i).filter(i=>R.finger[i]);
  buildPoses();return R}
/* Pose: local quaternions per bone plus root position */
export const newPose=()=>({q:Float32Array.from(R.lq),r:[0,R.rp[1],0]});
export const copyPose=(a,b)=>{a.q.set(b.q);a.r[0]=b.r[0];a.r[1]=b.r[1];a.r[2]=b.r[2]};
export function sample(pose,name,phase,w=1){ // phase 0..1; w below 1 blends over what is already there. Cubic in time, so 30 fps capture plays back smoothly at any rate.
  const c=R.clips[name],n=c.n,f=c.loop?(((phase%1)+1)%1)*n:clamp(phase,0,1)*(n-1),i1=Math.floor(f)%n,wrap=i=>c.loop?(i+n)%n:clamp(i,0,n-1),i0=wrap(i1-1),i2=wrap(i1+1),i3=wrap(i1+2),t=f-Math.floor(f),m=R.main,k=m.length,Q=c.q;
  const a0=-.5*t+t*t-.5*t*t*t,a1=1-2.5*t*t+1.5*t*t*t,a2=.5*t+2*t*t-1.5*t*t*t,a3=-.5*t*t+.5*t*t*t;
  for(let j=0;j<k;j++){const e=(i1*k+j)*4,A=(i0*k+j)*4,B=(i2*k+j)*4,D=(i3*k+j)*4,d=m[j]*4;const s0=Q[e]*Q[A]+Q[e+1]*Q[A+1]+Q[e+2]*Q[A+2]+Q[e+3]*Q[A+3]<0?-a0:a0,s2=Q[e]*Q[B]+Q[e+1]*Q[B+1]+Q[e+2]*Q[B+2]+Q[e+3]*Q[B+3]<0?-a2:a2,s3=Q[e]*Q[D]+Q[e+1]*Q[D+1]+Q[e+2]*Q[D+2]+Q[e+3]*Q[D+3]<0?-a3:a3;
    let l=0;for(let z=0;z<4;z++){const v=Q[A+z]*s0+Q[e+z]*a1+Q[B+z]*s2+Q[D+z]*s3;v4[z]=v;l+=v*v}l=1/Math.sqrt(l);v4[0]*=l;v4[1]*=l;v4[2]*=l;v4[3]*=l;
    if(w>=1)pose.q.set(v4,d);else nlF(pose.q,d,pose.q,d,v4,0,w)}
  for(let z=0;z<3;z++){const v=c.r[i0*3+z]*a0+c.r[i1*3+z]*a1+c.r[i2*3+z]*a2+c.r[i3*3+z]*a3;pose.r[z]=w>=1?v:mix(pose.r[z],v,w)}}
export function blend(o,a,b,t){if(t<=0){if(o!==a)copyPose(o,a);return}if(t>=1){if(o!==b)copyPose(o,b);return}for(let i=0,k=0;i<R.n;i++,k+=4)nlF(o.q,k,a.q,k,b.q,k,t);for(let z=0;z<3;z++)o.r[z]=mix(a.r[z],b.r[z],t)}
export function fingers(pose,curlL,curlR,spread=0){for(const i of R.fing){const g=R.finger[i],c=g.side>0?curlL:curlR,th=g.f===0;pose.q.set(qmul([...R.lq.subarray(i*4,i*4+4)],qmul(qax([0,1,0],th?(g.j===0?-.22*g.side:0):(spread*(g.f-2.5)*.16+(g.f-2.5)*-.030)*(g.j?0:1)*g.side),qax([0,0,1],th?c*(g.j===0?.30:.60):c*[0,.72,.92,1.06,1.20][g.f]*(g.j===0?.70:g.j===1?1.15:.80)+(g.j===1?.10:.04)))),i*4)}}
/* critically damped spring: smooth start, smooth stop, no overshoot */
export const spring=(o,k,target,w,dt)=>{const kv=k+'_v',x=(o[k]||0)-target,v=o[kv]||0,e=Math.exp(-w*dt),j=(v+w*x)*dt;o[k]=target+(x+j)*e;o[kv]=(v-w*j)*e;return o[k]};
/* World transforms for one body */
export class Body{
  constructor(g=R.base){this.g=g;this.q=Float32Array.from(R.rq);this.p=Float32Array.from(g.rp);this.pose=newPose();this.root={p:[0,0,0],q:[0,0,0,1]};this.k=1;this.thick=null}
  P(i){const p=this.p,k=i*3;return[p[k],p[k+1],p[k+2]]}
  Q(i){const q=this.q,k=i*4;return[q[k],q[k+1],q[k+2],q[k+3]]}
  one(i){const a=R.par[i],k=this.k,q=this.q,p=this.p;mulF(q,i*4,q,a*4,this.pose.q,i*4);const e=a*4,o=i*3,x=q[e],y=q[e+1],z=q[e+2],w=q[e+3],O=this.g.off,vx=O[o]*k,vy=O[o+1]*k,vz=O[o+2]*k,tx=2*(y*vz-z*vy),ty=2*(z*vx-x*vz),tz=2*(x*vy-y*vx),u=a*3;p[o]=p[u]+vx+w*tx+y*tz-z*ty;p[o+1]=p[u+1]+vy+w*ty+z*tx-x*tz;p[o+2]=p[u+2]+vz+w*tz+x*ty-y*tx}
  fk(){const r=this.root,P=this.pose,k=this.k;mulF(this.q,0,r.q,0,P.q,0);const v=qrot(r.q,[P.r[0]*k,P.r[1]*k,P.r[2]*k]);this.p[0]=r.p[0]+v[0];this.p[1]=r.p[1]+v[1];this.p[2]=r.p[2]+v[2];for(let i=1;i<R.n;i++)this.one(i)}
  sub(i){const d=R.desc[i];for(let j=0;j<d.length;j++)this.one(d[j])}
  bake(i){const p=R.par[i];if(p<0)imulF(this.pose.q,0,this.root.q,0,this.q,0);else imulF(this.pose.q,i*4,this.q,p*4,this.q,i*4)}
  setQ(i,q){this.q.set(q,i*4);this.bake(i);this.sub(i)}
  turn(i,q){mulF(t4,0,q,0,this.q,i*4);this.q.set(t4,i*4);this.bake(i);this.sub(i)}
  ik(limb,tx,ty,tz,px,py,pz,w=1){ // two bone solve in world space toward t with the joint bending toward p
    if(w<=0)return;const L=R.limb[limb],p=this.p,q=this.q,k=this.k,a=L.A*3,b=L.B*3,c=L.C*3,Z_=this.g.len[limb],l1=Z_[0]*k,l2=Z_[1]*k;if(w<1){tx=mix(p[c],tx,w);ty=mix(p[c+1],ty,w);tz=mix(p[c+2],tz,w)}
    const sx=p[a],sy=p[a+1],sz=p[a+2];let dx=tx-sx,dy=ty-sy,dz=tz-sz,D=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-4;dx/=D;dy/=D;dz/=D;D=clamp(D,Math.abs(l1-l2)+.03,(l1+l2)*.996);
    const pd=px*dx+py*dy+pz*dz;px-=dx*pd;py-=dy*pd;pz-=dz*pd;const pl=1/(Math.sqrt(px*px+py*py+pz*pz)||1);px*=pl;py*=pl;pz*=pl;
    const x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x)),ex=sx+dx*x+px*h,ey=sy+dy*x+py*h,ez=sz+dz*x+pz*h,nx=dy*pz-dz*py,ny=dz*px-dx*pz,nz=dx*py-dy*px;
    frameF(t4,ex-sx,ey-sy,ez-sz,nx,ny,nz);mulF(u4,0,t4,0,L.ca,0);if(w<1)nlF(u4,0,q,L.A*4,u4,0,w);q.set(u4,L.A*4);this.bake(L.A);
    frameF(t4,sx+dx*D-ex,sy+dy*D-ey,sz+dz*D-ez,nx,ny,nz);mulF(u4,0,t4,0,L.cb,0);const lq=w<1;if(lq){v4.set(q.subarray(L.B*4,L.B*4+4));nlF(u4,0,v4,0,u4,0,w)}
    this.one(L.B);q.set(u4,L.B*4);this.bake(L.B);this.sub(L.B)}
  // nudge a solved leg so its foot lands on t, keeping the knee's own bend plane. A zero offset changes nothing, so it never pops.
  nudge(limb,tx,ty,tz,hx,hz,bias=1){const L=R.limb[limb],p=this.p,q=this.q,k=this.k,a=L.A*3,b=L.B*3,c=L.C*3,Z_=this.g.len[limb],l1=Z_[0]*k,l2=Z_[1]*k,sx=p[a],sy=p[a+1],sz=p[a+2],ux=p[b]-sx,uy=p[b+1]-sy,uz=p[b+2]-sz,wx=p[c]-p[b],wy=p[c+1]-p[b+1],wz=p[c+2]-p[b+2];
    let dx=tx-sx,dy=ty-sy,dz=tz-sz,D=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-4;dx/=D;dy/=D;dz/=D;const D0=Math.hypot(p[c]-sx,p[c+1]-sy,p[c+2]-sz);D=clamp(D,Math.abs(l1-l2)+.03,Math.max(D0,(l1+l2)*.992));
    const bi=.16*bias;let px=ux+hx*bi,py=uy,pz=uz+hz*bi;const pd=px*dx+py*dy+pz*dz;px-=dx*pd;py-=dy*pd;pz-=dz*pd;const pl=1/(Math.sqrt(px*px+py*py+pz*pz)||1);px*=pl;py*=pl;pz*=pl;
    const x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x)),ex=dx*x+px*h,ey=dy*x+py*h,ez=dz*x+pz*h;
    arcF(t4,ux,uy,uz,ex,ey,ez);mulF(u4,0,t4,0,q,L.A*4);const lx=q[L.B*4],ly=q[L.B*4+1],lz=q[L.B*4+2],lw=q[L.B*4+3];q.set(u4,L.A*4);this.bake(L.A);v4[0]=lx;v4[1]=ly;v4[2]=lz;v4[3]=lw;
    arcF(t4,wx,wy,wz,dx*D-ex,dy*D-ey,dz*D-ez);mulF(u4,0,t4,0,v4,0);this.one(L.B);q.set(u4,L.B*4);this.bake(L.B);this.sub(L.B)}
  /* rebuild every bone from simulated joints: trunk from two body frames, limbs solved to their end points */
  fromRag(x,qp,qc,PT,IDX,U,D){const I=R.ix,n=R.n,q=this.q,P=this.pose,set=(b,Q)=>{const r=qmul(Q,R.restQ(b));q[b*4]=r[0];q[b*4+1]=r[1];q[b*4+2]=r[2];q[b*4+3]=r[3]};
    const a=I.Pelvis,own=this.own||(this.own=new Uint8Array(n));own.fill(0);const S=[[a,qp],[I.Spine,qnl(qp,qc,.25)],[I.Spine1,qnl(qp,qc,.6)],[I.Spine2,qc]];
    // head turns with the line from neck to crown, facing what the chest faces
    const hx=x[9]-x[6],hy=x[10]-x[7],hz=x[11]-x[8],f=new Float32Array(4),g=new Float32Array(4);frameF(f,hx,hy,hz,U[0],U[1],U[2]);frameF(g,0,1,0,1,0,0);const qh=qmul([f[0],f[1],f[2],f[3]],qinv([g[0],g[1],g[2],g[3]]));S.push([I.Neck,qnl(qc,qh,.5)],[I.Head,qh]);
    for(const[b,Q]of S){set(b,Q);own[b]=1}
    // the pelvis bone sits on its own point, everything else hangs from its parent
    this.root.p[0]=this.root.p[1]=this.root.p[2]=0;this.root.q=[0,0,0,1];const p=this.p;p[0]=x[0];p[1]=x[1];p[2]=x[2];const t=this.pose.q;
    for(let i=1;i<n;i++){const e=R.par[i];if(own[i]){const s0=q[i*4],s1=q[i*4+1],s2=q[i*4+2],s3=q[i*4+3];this.one(i);q[i*4]=s0;q[i*4+1]=s1;q[i*4+2]=s2;q[i*4+3]=s3}else this.one(i)}
    for(let i=0;i<n;i++)if(own[i])this.bake(i);
    const lim=(L,s,m,e,fx,fy,fz,sg)=>{const A=s*3,M=m*3,E=e*3;let px=x[M]-(x[A]+x[E])*.5,py=x[M+1]-(x[A+1]+x[E+1])*.5,pz=x[M+2]-(x[A+2]+x[E+2])*.5;const l=Math.hypot(px,py,pz),k=clamp(1-l/.10,0,1)*.10*sg;px+=fx*k;py+=fy*k;pz+=fz*k;this.ik(L,x[E],x[E+1],x[E+2],px,py,pz)};
    lim('Larm',4,5,6,U[6],U[7],U[8],-1);lim('Rarm',7,8,9,U[6],U[7],U[8],-1);lim('Lleg',10,11,12,D[6],D[7],D[8],1);lim('Rleg',14,15,16,D[6],D[7],D[8],1);
    for(const[F,T,e,m]of[['L Foot','L Toe0',12,13],['R Foot','R Toe0',16,17]]){const b=I[F],r0=sub(R.restP(I[T]),R.restP(b)),d=[x[m*3]-x[e*3],x[m*3+1]-x[e*3+1],x[m*3+2]-x[e*3+2]];if(Math.hypot(...d)<.02)continue;frameF(f,d[0],d[1],d[2],D[0],D[1],D[2]);frameF(g,r0[0],r0[1],r0[2],1,0,0);this.setQ(b,qmul(qmul([f[0],f[1],f[2],f[3]],qinv([g[0],g[1],g[2],g[3]])),R.restQ(b)))}
    P.r[0]=x[0]/this.k;P.r[1]=x[1]/this.k;P.r[2]=x[2]/this.k}
  matrices(out){const th=this.thick,k=this.k,q=this.q,p=this.p,rp=this.g.rp,A=R.ax;for(let i=0;i<R.n;i++){mulF(t4,0,q,i*4,R.ibq,i*4);const x=t4[0],y=t4[1],z=t4[2],w=t4[3],g=th?th[i]:1,e=i*16,o=i*3;
      let m0=1-2*(y*y+z*z),m1=2*(x*y+z*w),m2=2*(x*z-y*w),m3=2*(x*y-z*w),m4=1-2*(x*x+z*z),m5=2*(y*z+x*w),m6=2*(x*z+y*w),m7=2*(y*z-x*w),m8=1-2*(x*x+y*y);
      if(g!==1){const ax=A[o],ay=A[o+1],az=A[o+2],vx=m0*ax+m3*ay+m6*az,vy=m1*ax+m4*ay+m7*az,vz=m2*ax+m5*ay+m8*az,h=1-g;m0=m0*g+vx*ax*h;m1=m1*g+vy*ax*h;m2=m2*g+vz*ax*h;m3=m3*g+vx*ay*h;m4=m4*g+vy*ay*h;m5=m5*g+vz*ay*h;m6=m6*g+vx*az*h;m7=m7*g+vy*az*h;m8=m8*g+vz*az*h}
      m0*=k;m1*=k;m2*=k;m3*=k;m4*=k;m5*=k;m6*=k;m7*=k;m8*=k;const rx=rp[o],ry=rp[o+1],rz=rp[o+2];
      out[e]=m0;out[e+1]=m1;out[e+2]=m2;out[e+3]=0;out[e+4]=m3;out[e+5]=m4;out[e+6]=m5;out[e+7]=0;out[e+8]=m6;out[e+9]=m7;out[e+10]=m8;out[e+11]=0;out[e+12]=p[o]-m0*rx-m3*ry-m6*rz;out[e+13]=p[o+1]-m1*rx-m4*ry-m7*rz;out[e+14]=p[o+2]-m2*rx-m5*ry-m8*rz;out[e+15]=1}}
}
/* Authored stances, solved once with IK */
export const POSE={};
export function author(name,s){const b=new Body();b.pose=newPose();sample(b.pose,'idle',0);b.pose.r=[0,hipY(s.h),s.z||0];b.fk();
  const X=[1,0,0],I=R.ix,t=(n,a,ax=X)=>b.turn(I[n],qax(ax,a));
  t('Pelvis',s.lean*.55);t('Spine1',s.lean*.25);t('Spine2',s.lean*.2);if(s.twist)t('Spine2',s.twist,[0,1,0]);
  t('Neck',-(s.head??s.lean)*.45);t('Head',-(s.head??s.lean)*.5);
  for(const S of['L','R']){const g=S==='L'?1:-1,f=s['f'+S]||[g*.2,0,0];b.ik(S+'leg',f[0],R.hip[1]+(f[3]||0),f[2],g*(s.knee??.35),0,1);
    const i=I[`${S} Foot`],yaw=g*(s.toe??.22);b.setQ(i,qmul(qmul(qax([0,1,0],yaw),qax(X,(f[3]||0)*4)),R.restQ(i)));
    const h=s['h'+S];if(h){const e=s.el||[.7,-.6,-.5];b.ik(S+'arm',...h,g*e[0],e[1],e[2])}}
  fingers(b.pose,s.curl??.35,s.curl??.35);POSE[name]=b.pose}
function buildPoses(){
  author('stand',{h:.89,lean:.05,fL:[.17,0,.03],fR:[-.17,0,-.05],hL:[.27,.86,.12],hR:[-.27,.86,.10]});
  author('ready',{h:.77,lean:.55,head:.62,fL:[.25,0,.06],fR:[-.25,0,-.08],hL:[.27,.70,.42],hR:[-.27,.68,.40]});
  author('corner',{h:.79,lean:.48,head:.55,fL:[.17,0,.16],fR:[-.18,0,-.14],hL:[.24,.72,.40],hR:[-.24,.74,.34]});
  author('wr',{h:.83,lean:.5,head:.6,fL:[.10,0,.26],fR:[-.11,0,-.34,.05],hL:[.2,.80,.34],hR:[-.22,.78,.30]});
  author('ol',{h:.66,lean:1.0,head:1.1,fL:[.30,0,.12],fR:[-.31,0,-.12,.02],hL:[.27,.52,.38],hR:[-.10,.10,.74],knee:.5});
  author('center',{h:.62,lean:1.22,head:1.25,fL:[.33,0,.06],fR:[-.33,0,-.02],hL:[.25,.46,.42],hR:[-.02,.16,.62],knee:.6});
  author('dl',{h:.68,lean:1.2,head:1.25,fL:[.21,0,.10],fR:[-.23,0,-.38,.07],hL:[.24,.52,.5],hR:[-.12,.08,.92],knee:.3});
  author('set',{h:.74,lean:.34,head:.36,fL:[.34,0,.12],fR:[-.35,0,-.10],hL:[.17,1.24,.52],hR:[-.17,1.22,.52],el:[.5,-1,-.1],curl:.1,knee:.5});
  author('drive',{h:.75,lean:.62,head:.62,fL:[.22,0,.22],fR:[-.24,0,-.42,.07],hL:[.20,1.20,.72],hR:[-.20,1.18,.72],el:[.6,-1,-.1],curl:.12});
  author('rb',{h:.80,lean:.5,head:.55,fL:[.21,0,.03],fR:[-.21,0,-.03],hL:[.17,.62,.26],hR:[-.17,.62,.26]});
  // the passer: side on, feet apart down the field; then the stride; then finished, front leg planted and weight over it
  author('qbs',{h:.83,lean:.07,head:.05,fL:[.27,0,.05],fR:[-.27,0,-.05],hL:[-.02,1.19,.31],hR:[-.19,1.19,.24],el:[.55,-1,-.3],curl:.4,knee:.3});
  author('qbt',{h:.80,lean:.05,head:.05,fL:[.50,0,.10],fR:[-.30,0,-.04,.05],hL:[.4,1.4,.25],hR:[-.35,1.6,-.1],curl:.4,knee:.3});
  author('qbf',{h:.82,lean:.24,head:.2,fL:[.13,0,.36],fR:[-.15,0,-.40,.10],hL:[.25,1.1,.15],hR:[.1,1.1,.4],curl:.3});
  author('qb',{h:.86,lean:.10,head:.1,fL:[.18,0,.12],fR:[-.2,0,-.12],hL:[.07,1.22,.33],hR:[-.10,1.24,.30],el:[.6,-1,-.2],curl:.4});
  author('prone',{h:.9,lean:.1,head:-.35,fL:[.16,0,-.1],fR:[-.16,0,-.22],hL:[.34,1.72,.22],hR:[-.30,1.66,.28],el:[1,0,.2]});
  author('hips',{h:.875,lean:.10,head:.02,fL:[.19,0,.05],fR:[-.18,0,-.06],hL:[.23,1.02,.04],hR:[-.23,1.02,.04],el:[1,-.1,-.7],curl:.5});
  // standing around in the huddle: weight on one leg, hands wherever they end up
  author('hz1',{h:.875,lean:.10,head:-.06,twist:.10,fL:[.13,0,.02],fR:[-.24,0,.13],hL:[.27,.86,.07],hR:[-.28,.87,.14],toe:.34,knee:.25});
  author('hz2',{h:.865,lean:.14,head:-.04,twist:-.06,fL:[.22,0,.15],fR:[-.13,0,-.04],hL:[.11,1.36,.21],hR:[-.11,1.35,.21],el:[.9,-1,.1],curl:.8,toe:.30});
  author('hz3',{h:.87,lean:.12,head:-.02,twist:.13,fL:[.25,0,.08],fR:[-.12,0,-.03],hL:[.23,1.02,.05],hR:[-.28,.85,.12],el:[1,-.2,-.6],curl:.5,toe:.36});
  author('hz4',{h:.80,lean:.52,head:.22,twist:-.05,fL:[.21,0,.10],fR:[-.20,0,-.08],hL:[.19,.74,.28],hR:[-.20,.72,.24],el:[.8,0,-.4],curl:.4});
  author('hz5',{h:.872,lean:.08,head:-.05,twist:-.14,fL:[.12,0,-.02],fR:[-.26,0,.10],hL:[.27,.87,.09],hR:[-.23,1.02,.03],el:[1,-.2,-.6],curl:.5,toe:.32});
  author('hz6',{h:.862,lean:.20,head:-.03,fL:[.17,0,.10],fR:[-.18,0,-.05],hL:[.06,1.00,.25],hR:[-.06,1.01,.27],el:[.9,-.8,0],curl:.6,toe:.26});
  author('knees',{h:.70,lean:.85,head:.5,fL:[.24,0,.04],fR:[-.24,0,-.04],hL:[.21,.56,.30],hR:[-.21,.56,.30],el:[.8,.1,-.3],curl:.4});
  author('swim',{h:.80,lean:.55,head:.5,fL:[.2,0,.3],fR:[-.22,0,-.3,.05],hL:[.34,1.0,.45],hR:[-.10,1.95,.42],el:[.8,0,-.2],curl:.3});
  author('ball',{h:.9,lean:.2,fL:[.17,0,0],fR:[-.17,0,0],hL:[.27,1.0,.2],hR:[-.2,1.05,.24]});
}
