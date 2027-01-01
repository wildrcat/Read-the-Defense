// Ragdoll physics. Each falling player becomes 18 weighted points joined by bones, simulated 120 times a second:
// gravity, momentum from the run, impact impulses, joint limits, wet turf friction, body against body, and hands that hold on.
// A body in contact is not limp. Its muscles track the running animation, its legs hold it up and push with whatever grip the turf gives, and it has a balance that is worn away by
// tilt, by weight hanging on it and by arms around its legs. When the balance is gone it falls. Nothing about who goes down, or when, is decided in advance.
import {R,qmul,qinv,qnl} from './rig.js';
import {clamp,mix} from './sim.js';
const PT=['Pelvis','Spine2','Neck','Head','L UpperArm','L Forearm','L Hand','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','L Toe0','R Thigh','R Calf','R Foot','R Toe0'];
const PEL=0,CH=1,NK=2,HD=3,LS=4,LE=5,LH=6,RS=7,RE=8,RH=9,LP=10,LK=11,LA=12,LT=13,RP=14,RK=15,RA=16,RT=17,N=18;
const RAD=[.150,.165,.11,.155,.115,.062,.05,.115,.062,.05,.115,.078,.058,.035,.115,.078,.058,.035],MASS=[15,20,5,6,6,3,1.6,6,3,1.6,9,6,3,1,9,6,3,1];
const STEP=1/120,ITER=7;
const SEG=[PEL,CH,CH,HD,LS,RS,LP,RP,LS,LE,LE,LH,RS,RE,RE,RH,LP,LK,LK,LA,LA,LT,RP,RK,RK,RA,RA,RT];
let IDX=null,BONES=null,RESTF=null;
function init(){IDX=PT.map(n=>R.ix[n]);
  // pairs: [a,b,stiffness,mode] mode 0 rigid, 1 at least, 2 at most
  const p=[];const rigid=(...s)=>{for(let i=0;i<s.length;i++)for(let j=i+1;j<s.length;j++)p.push([s[i],s[j],1,0])};
  rigid(PEL,LP,RP);rigid(CH,NK,LS,RS);p.push([PEL,CH,1,0],[NK,HD,1,0],[CH,HD,.5,1],[LS,HD,.35,1],[RS,HD,.35,1],
   [LP,CH,.9,0],[RP,CH,.9,0],[PEL,LS,.75,0],[PEL,RS,.75,0],[LP,RS,.45,0],[RP,LS,.45,0],[PEL,NK,.7,0],
   [LS,LE,1,0],[LE,LH,1,0],[RS,RE,1,0],[RE,RH,1,0],[LP,LK,1,0],[LK,LA,1,0],[RP,RK,1,0],[RK,RA,1,0],[LA,LT,1,0],[RA,RT,1,0],[LK,LT,.5,1],[RK,RT,.5,1]);BONES=p}
const v3=(a,i)=>[a[i*3],a[i*3+1],a[i*3+2]];
export const NP=N;
export function readPts(B,out){if(!IDX)init();for(let i=0;i<N;i++){const j=IDX[i]*3;out[i*3]=B.p[j];out[i*3+1]=B.p[j+1];out[i*3+2]=B.p[j+2]}const h=IDX[HD]*4,w=qmul([B.q[h],B.q[h+1],B.q[h+2],B.q[h+3]],[R.ibq[h],R.ibq[h+1],R.ibq[h+2],R.ibq[h+3]]),u=.115*B.k;out[9]+=2*(w[0]*w[1]-w[2]*w[3])*u;out[10]+=(1-2*(w[0]*w[0]+w[2]*w[2]))*u;out[11]+=2*(w[1]*w[2]+w[0]*w[3])*u}
// limb targets, in metres on the body's own axes (left, up, forward). Arms and head hang from the chest, legs from the pelvis.
const LIMB=[HD,LE,LH,RE,RH,LK,LA,LT,RK,RA,RT];
const SHAPE={
  // ball tucked high and tight on the right, left arm out to break the fall, knees drawn up a little
  carry:[[0,.345,.085],[.31,.02,.13],[.27,-.08,.36],[-.27,-.06,.05],[-.12,.02,.24],[.12,-.36,.20],[.13,-.74,.03],[.14,-.80,.16],[-.12,-.40,.09],[-.13,-.76,-.12],[-.14,-.82,.01]],
  // laid out flat with both hands stretched for the ball
  dive:[[0,.35,.06],[.21,.20,.20],[.09,.36,.44],[-.21,.20,.20],[-.09,.36,.44],[.11,-.43,-.04],[.12,-.78,-.20],[.13,-.88,-.14],[-.12,-.42,.03],[-.12,-.80,-.08],[-.13,-.90,-.02]],
  // arms wrapped around the man, head up, legs driving
  wrap:[[0,.345,.10],[.27,.04,.20],[.12,-.02,.42],[-.27,.04,.20],[-.12,-.06,.42],[.12,-.40,.08],[.13,-.76,-.12],[.14,-.82,.01],[-.13,-.36,.19],[-.14,-.75,.05],[-.15,-.80,.18]]};
export const KG={OL:142,DL:136,LB:109,TE:114,RB:99,QB:101,S:93,CB:87,WR:90,REF:86};
export class Rag{
  constructor(player){if(!IDX)init();this.pl=player;const B=player.body,k=B.k;this.k=k;this.x=new Float32Array(N*3);this.o=new Float32Array(N*3);this.w=new Float32Array(N);this.r=new Float32Array(N);this.t=0;this.acc=0;this.grips=[];this.hitV=0;this.contact=0;this.g=1.7;
    readPts(B,this.x);this.M=KG[player.role]||92;const mass=this.M/105.2;for(let i=0;i<N;i++){this.w[i]=1/(MASS[i]*mass);this.r[i]=RAD[i]*k*(player.body.girth||1)}
    // rest lengths from the skeleton itself
    const g_=player.body.g.rp,rp=PT.map((n,i)=>{const e=IDX[i]*3,q=[g_[e],g_[e+1],g_[e+2]];if(i===HD)q[1]+=.115;return q});this.c=BONES.map(([a,b,s,m])=>{const L=Math.hypot(rp[a][0]-rp[b][0],rp[a][1]-rp[b][1],rp[a][2]-rp[b][2])*k;return{a,b,s,m,l:m===1?L*(b===HD?.86:.80):L}});
    // hips and shoulder girdle are solid blocks: remember their shape on the body's axes
    const fr=(a,b,u0,u1)=>{let l=[0,1,2].map(z=>rp[a][z]-rp[b][z]),u=[0,1,2].map(z=>rp[u1][z]-rp[u0][z]);const nm=v=>{const m=Math.hypot(...v)||1;return v.map(q=>q/m)};u=nm(u);const d=l[0]*u[0]+l[1]*u[1]+l[2]*u[2];l=nm(l.map((v,z)=>v-u[z]*d));return[...l,...u,l[1]*u[2]-l[2]*u[1],l[2]*u[0]-l[0]*u[2],l[0]*u[1]-l[1]*u[0]]};
    this.blk=[[PEL,[PEL,LP,RP],fr(LP,RP,PEL,CH)],[CH,[CH,NK,LS,RS],fr(LS,RS,PEL,NK)]].map(([w,ids,f])=>{let M=0,c=[0,0,0];for(const i of ids){const m=1/this.w[i];M+=m;for(let z=0;z<3;z++)c[z]+=rp[i][z]*m}c=c.map(v=>v/M);return{w,ids,M,off:ids.map(i=>{const d=[0,1,2].map(z=>(rp[i][z]-c[z])*k);return[0,3,6].map(a=>d[0]*f[a]+d[1]*f[a+1]+d[2]*f[a+2])})}});
    this.lim=[[LS,LH,.42,.975],[RS,RH,.42,.975],[LP,LA,.52,.985],[RP,RA,.52,.985],[CH,LK,.44,9],[CH,RK,.44,9],[LK,RK,.17,.66],[LA,RA,.14,.98],[HD,PEL,.56,9]].map(([a,b,lo,hi])=>{const j=a===LS?LE:a===RS?RE:a===LP&&b===LA?LK:a===RP&&b===RA?RK:-1;const L=j<0?1:(Math.hypot(...[0,1,2].map(z=>rp[a][z]-rp[j][z]))+Math.hypot(...[0,1,2].map(z=>rp[j][z]-rp[b][z])));return[a,b,lo*L*k,hi*L*k]});
    // carry over the speed the animation had
    const pr=player.prevPts,dt=player.prevDt||1/60;for(let i=0;i<N*3;i++){const v=pr?clamp((this.x[i]-pr[i])/dt,-9,9):0;this.o[i]=this.x[i]-v*STEP}
    // muscle memory: the pose at contact, held in the body's own space, easing into the shape a trained player falls in
    this.live=0;this.up=0;this.bal=0;this.want=[0,0];this.mu=.95;this.touch=0;this.down=false;this.fight=0;this.an=null;this.av=null;this.load=0;this.tied=0;this.sink=0;
    this.role='carry';const F=this.frame(PEL),C=this.frame(CH);this.loc=new Float32Array(N*3);this.tg=new Float32Array(N*3);this.tp=new Float32Array(N*3);this.tn=0;
    for(let i=NK;i<N;i++){if(i===LP||i===RP||i===LS||i===RS||i===NK)continue;const leg=i>=LP,f=leg?F:C,b=(leg?PEL:CH)*3,j=i*3,a=this.x[j]-this.x[b],c=this.x[j+1]-this.x[b+1],d=this.x[j+2]-this.x[b+2];this.loc[j]=a*f[0]+c*f[1]+d*f[2];this.loc[j+1]=a*f[3]+c*f[4]+d*f[5];this.loc[j+2]=a*f[6]+c*f[7]+d*f[8]}}
  // stand and fight: the legs still belong to the player
  stay(b=1){this.live=1;this.bal=b;this.up=Math.min(1,b*2.2)}
  // where the running animation would have every joint, relative to the pelvis, and how fast each is moving
  pose(p,dt){const n=N*3;if(!this.an){this.an=new Float32Array(n);this.av=new Float32Array(n);for(let i=0;i<n;i++)this.an[i]=p[i]-p[i%3];this.hT=p[1];return}
    for(let i=0;i<n;i++){const q=p[i]-p[i%3];this.av[i]=clamp((q-this.an[i])/Math.max(dt,.004)*STEP,-.09,.09);this.an[i]=q}this.hT=p[1]}
  vel(){const x=this.x,o=this.o;return[((x[0]-o[0])*.5+(x[3]-o[3])*.5)/STEP,((x[2]-o[2])*.5+(x[5]-o[5])*.5)/STEP]}
  push(i,x,y,z){const o=this.o,j=i*3;o[j]-=x*STEP;o[j+1]-=y*STEP;o[j+2]-=z*STEP}
  // a blow spreads through the body from the height it lands at
  blow(dx,dz,v,h,up=0){for(let i=0;i<N;i++){const y=this.x[i*3+1],f=Math.exp(-Math.pow((y-h)/.38,2)),leg=i>=LK&&i!==RP?.35:1;this.push(i,dx*v*f*leg,up*f,dz*v*f*leg)}}
  frame(w){ // orthonormal body axes: left, up, forward
    const x=this.x,a=w===PEL?LP:LS,b=w===PEL?RP:RS,u0=w===PEL?PEL:PEL,u1=w===PEL?CH:NK;let lx=x[a*3]-x[b*3],ly=x[a*3+1]-x[b*3+1],lz=x[a*3+2]-x[b*3+2],ux=x[u1*3]-x[u0*3],uy=x[u1*3+1]-x[u0*3+1],uz=x[u1*3+2]-x[u0*3+2];let m=1/(Math.hypot(ux,uy,uz)||1);ux*=m;uy*=m;uz*=m;const d=lx*ux+ly*uy+lz*uz;lx-=ux*d;ly-=uy*d;lz-=uz*d;m=1/(Math.hypot(lx,ly,lz)||1);lx*=m;ly*=m;lz*=m;return[lx,ly,lz,ux,uy,uz,ly*uz-lz*uy,lz*ux-lx*uz,lx*uy-ly*ux]}
  sub(all){const x=this.x,o=this.o,h2=STEP*STEP,t=this.t,U=this.live&&this.an?this.up:0;
    for(let i=0;i<N;i++){const j=i*3;for(let z=0;z<3;z++){const v=(x[j+z]-o[j+z])*.9985;o[j+z]=x[j+z];x[j+z]+=v}x[j+1]-=9.81*h2*(U<.05&&i>=LK&&i!==RP&&x[j+1]>.75?2.1:1)}
    if(U>0)this.legs(U,h2);
    // Active muscles. Every limb is driven toward its place on the trunk and its motion is damped against the trunk's own motion, so arms and legs stay under control
    // instead of flapping. Strong through the hit, easier once he is down, never limp.
    // once he is on the turf the muscles let go, and arms and legs come to rest on the ground
    this.lo=(!this.live||this.fell)&&x[1]<.50&&x[4]<.64?(this.lo||0)+STEP:Math.max(0,(this.lo||0)-STEP*2);const lax=clamp((this.lo-.10)/.30,0,1);
    const F=this.frame(PEL),C=this.frame(CH),down=clamp((t-.55)/.7,0,1),K=mix(.062,.030,down)*(1-U)*(1-.94*lax),Dp=mix(.34,.24,down)*(1-U)*(1-.55*lax),w0=clamp(t/.30,0,1)*.72,S_=SHAPE[this.role]||SHAPE.carry,tg=this.tg,tp=this.tp,first=!this.tn,R0=[0,0,0],R1=[0,0,0];this.tn=1;
    for(let q=0;q<LIMB.length;q++){const i=LIMB[q],j=i*3,leg=i>=LP,f=leg?F:C,b=(leg?PEL:CH)*3,s=S_[q],k=this.k,l=mix(this.loc[j],s[0]*k,w0),u=mix(this.loc[j+1],s[1]*k,w0),v=mix(this.loc[j+2],s[2]*k,w0),hd=i===HD?3.2:leg?1:.85;
      for(let z=0;z<3;z++){const n=x[b+z]+f[z]*l+f[3+z]*u+f[6+z]*v;tp[j+z]=first?n:tg[j+z];tg[j+z]=n;const vt=clamp(n-tp[j+z],-.11,.11),vv=x[j+z]-o[j+z],nv=vv+(vt-vv)*Math.min(.8,Dp*(i===HD?1.8:1)),px=(n-x[j+z])*Math.min(.3,K*hd);o[j+z]=x[j+z]-nv;x[j+z]+=px;(leg?R0:R1)[z]+=(nv-vv+px)/this.w[i]}}
    for(const g of this.blk){const R_=g.w===PEL?R0:R1;for(const i of g.ids)for(let z=0;z<3;z++)x[i*3+z]-=clamp(R_[z]/g.M,-.02,.02)}
  }
  legs(U,h2){const x=this.x,o=this.o,A=this.an,V=this.av,M=this.M;
    // the ground pushes back through the legs, up to what the legs can press
    const vy=(x[1]-o[1])/STEP,e=this.hT-this.sink-x[1],sup=clamp(9.81*(1+this.load)+e*170-vy*21,0,9.81*1.75)*U*h2;
    // and forward or sideways, up to what the cleats can grip
    const v=this.vel();let ax=(this.want[0]-v[0])*7,az=(this.want[1]-v[1])*7;const a=Math.hypot(ax,az),lim=this.mu*9.81*.82*U;if(a>lim){ax*=lim/a;az*=lim/a}ax*=h2;az*=h2;
    for(let i=0;i<N;i++){const j=i*3,ft=i===LA||i===LT||i===RA||i===RT?.15:i===LK||i===RK?.6:1;x[j]+=ax*ft;x[j+1]+=sup*ft;x[j+2]+=az*ft}
    // a man hanging on you is weight on your chest and hips; the same weight comes off his own legs
    if(this.load>0){const d=this.load*9.81*h2;for(const i of[PEL,CH,NK,LS,RS,LP,RP,HD])x[i*3+1]-=d}
    // muscles hold the running form around the pelvis
    for(let i=1;i<N;i++){const j=i*3,tr=i<=NK||i===LS||i===RS||i===LP||i===RP,leg=i>=LK&&i!==RP,k=(tr?.050:leg?.15:i===HD?.13:this.reach&&this.reach[i]?0:.07)*U,d=(tr?.20:leg?.42:.30)*U;
      for(let z=0;z<3;z++){const vt=(x[z]-o[z])+V[j+z],vv=x[j+z]-o[j+z];o[j+z]=x[j+z]-(vv+(vt-vv)*d);x[j+z]+=(x[z]+A[j+z]-x[j+z])*k}}}
  // balance: how long he can stay on his feet
  poise(){const x=this.x,A=this.an;if(!this.live||!A)return;if(this.fell){this.up=Math.max(0,this.up-STEP*6.5);return}
    const ux=x[3]-x[0],uy=x[4]-x[1],uz=x[5]-x[2],L=Math.hypot(ux,uy,uz)||1,l=Math.hypot(A[3],A[4],A[5])||1,co=clamp((ux*A[3]+uy*A[4]+uz*A[5])/(L*l),-1,1),th=Math.acos(co),sag=this.hT-this.sink-x[1],v=this.vel(),sp=Math.hypot(v[0],v[1]);this.tilt=th;if(!this.vl)this.vl=[v[0],v[1]];const kl=STEP/.32;this.vl[0]+=(v[0]-this.vl[0])*kl;this.vl[1]+=(v[1]-this.vl[1])*kl;
    // a sudden change of speed takes the feet out of the picture, worst of all when it sends you backwards
    const dx=v[0]-this.vl[0],dz=v[1]-this.vl[1],dv=Math.hypot(dx,dz),f=this.frame(PEL),bk=dv>.1?clamp(-(dx*f[6]+dz*f[8])/dv,0,1):0;
    let q=0;if(th>.36)q+=(th-.36)*7;if(sag>.09)q+=(sag-.09)*11;q+=this.tied*1.25*(1+sp*.10);if(uy/L<.45)q+=3;if(dv>1.35)q+=(dv-1.35)*(2.0+bk*1.5);q+=this.load*1.9;q*=1-.45*Math.min(1,this.fight);if(th<.30&&sag<.07&&!this.tied&&this.load<.05&&dv<1)q-=.9;
    this.bal=clamp(this.bal-q*STEP,0,1);this.fight=Math.max(0,this.fight-STEP*1.6);this.up=Math.min(1,this.bal*2.4);if(this.bal<=0)this.fell=1}
  /* A man wearing pads, with two hundred pounds on him, does not whirl like a top. How fast the whole body turns, round the upright line and round its own spine, is held to what real tackles show */
  steady(){const x=this.x,o=this.o,w=this.w,dn=this.live&&!this.fell?0:1;for(let k=0;k<2;k++){let M=0,cx=0,cy=0,cz=0,vx=0,vy=0,vz=0;for(let i=0;i<N;i++){const j=i*3,m=1/w[i];M+=m;cx+=x[j]*m;cy+=x[j+1]*m;cz+=x[j+2]*m;vx+=(x[j]-o[j])*m;vy+=(x[j+1]-o[j+1])*m;vz+=(x[j+2]-o[j+2])*m}cx/=M;cy/=M;cz/=M;vx/=M;vy/=M;vz/=M;
      let ux=0,uy=1,uz=0;if(k){ux=x[6]-x[0];uy=x[7]-x[1];uz=x[8]-x[2];const m=1/(Math.hypot(ux,uy,uz)||1);ux*=m;uy*=m;uz*=m}let L=0,I=0;for(let i=0;i<N;i++){const j=i*3,m=1/w[i],a=x[j]-cx,b=x[j+1]-cy,c=x[j+2]-cz,d=x[j]-o[j]-vx,e=x[j+1]-o[j+1]-vy,f=x[j+2]-o[j+2]-vz,q=a*ux+b*uy+c*uz;L+=m*((b*f-c*e)*ux+(c*d-a*f)*uy+(a*e-b*d)*uz);I+=m*(a*a+b*b+c*c-q*q)}
      const W=L/(I||1),lim=(k?(dn?1.9:2.6):(dn?1.7:2.8))*STEP,ex=Math.abs(W)-lim;if(ex<=0)continue;const D=Math.sign(W)*ex*.30;for(let i=0;i<N;i++){const j=i*3,a=x[j]-cx,b=x[j+1]-cy,c=x[j+2]-cz;o[j]+=(uy*c-uz*b)*D;o[j+1]+=(uz*a-ux*c)*D;o[j+2]+=(ux*b-uy*a)*D}}}
  // how far from standing he is right now: 0 on his feet, 1 on the grass
  lean(){const x=this.x,L=Math.hypot(x[3]-x[0],x[4]-x[1],x[5]-x[2])||1;return clamp(Math.max(1-(x[4]-x[1])/L,1-x[1]/(.92*this.k)),0,1)}
  calm(){const x=this.x,o=this.o,p=PEL*3,c=CH*3,mp=.55,mc=.45;let r=[0,1,2].map(z=>(x[c+z]-o[c+z])-(x[p+z]-o[p+z]));const m=Math.hypot(...r),lim=2.3*STEP;if(m>lim){const k=1-lim/m;for(let z=0;z<3;z++){const d=r[z]*k;for(const i of[CH,NK,LS,RS,HD])o[i*3+z]+=d*mp;for(const i of[PEL,LP,RP])o[i*3+z]-=d*mc}}
    for(const i of[PEL,CH,NK,LS,RS,LP,RP]){const j=i*3+1,v=x[j]-o[j];if(v>1.1*STEP)o[j]=x[j]-1.1*STEP}
    const L=Math.hypot(x[c]-x[p],x[c+1]-x[p+1],x[c+2]-x[p+2])||1,dn=x[p+1]-x[c+1]-L*.34;if(dn>0){const q=dn*.16;for(const i of[CH,NK,LS,RS,HD]){x[i*3+1]+=q*.5;o[i*3+1]+=q*.46}for(const i of[PEL,LP,RP,LK,RK,LA,RA]){x[i*3+1]-=q*.8;o[i*3+1]-=q*.72}}}
  solve(){const x=this.x,w=this.w;
    const con=(a,b,l,s,mode)=>{const i=a*3,j=b*3,dx=x[j]-x[i],dy=x[j+1]-x[i+1],dz=x[j+2]-x[i+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-5;if(mode===1&&d>=l||mode===2&&d<=l)return;const k=(d-l)/d*s/(w[a]+w[b]),p=k*w[a],q=k*w[b];x[i]+=dx*p;x[i+1]+=dy*p;x[i+2]+=dz*p;x[j]-=dx*q;x[j+1]-=dy*q;x[j+2]-=dz*q};
    for(const g of this.blk){const f=this.frame(g.w);let cx=0,cy=0,cz=0;for(const i of g.ids){const m=1/w[i]/g.M,j=i*3;cx+=x[j]*m;cy+=x[j+1]*m;cz+=x[j+2]*m}
      for(let q=0;q<g.ids.length;q++){const j=g.ids[q]*3,O=g.off[q];x[j]+=(cx+f[0]*O[0]+f[3]*O[1]+f[6]*O[2]-x[j])*.55;x[j+1]+=(cy+f[1]*O[0]+f[4]*O[1]+f[7]*O[2]-x[j+1])*.55;x[j+2]+=(cz+f[2]*O[0]+f[5]*O[1]+f[8]*O[2]-x[j+2])*.55}}
    for(const c of this.c)con(c.a,c.b,c.l,c.s,c.m);for(const[a,b,lo,hi]of this.lim){con(a,b,lo,.7,1);if(hi<5)con(a,b,hi,.9,2)}
    // knees only fold forward, elbows only fold back
    const F=this.frame(PEL),C=this.frame(CH),hinge=(a,m,b,f,sg,k)=>{const i=a*3,j=m*3,n=b*3,e=((x[j]-(x[i]+x[n])*.5)*f[6]+(x[j+1]-(x[i+1]+x[n+1])*.5)*f[7]+(x[j+2]-(x[i+2]+x[n+2])*.5)*f[8])*sg;if(e<.012){const p=(.012-e)*k*sg;x[j]+=f[6]*p;x[j+1]+=f[7]*p;x[j+2]+=f[8]*p}};
    hinge(LP,LK,LA,F,1,.5);hinge(RP,RK,RA,F,1,.5);hinge(LS,LE,LH,C,-1,.25);hinge(RS,RE,RH,C,-1,.25);
    const o=this.o,stop=(p,b,f,a,lo,hi)=>{const i=p*3,j=b*3,e=(x[i]-x[j])*f[a]+(x[i+1]-x[j+1])*f[a+1]+(x[i+2]-x[j+2])*f[a+2],d=e<lo?lo-e:e>hi?hi-e:0;if(!d)return;const m=d*.55;for(let z=0;z<3;z++){x[i+z]+=f[a+z]*m;o[i+z]+=f[a+z]*m*.85}},k=this.k;
    // hips: not far behind the body, not into the splits. Shoulders: elbows never fold behind the back. Neck: the helmet stays over the shoulders.
    stop(LK,LP,F,6,-.17*k,.44*k);stop(RK,RP,F,6,-.17*k,.44*k);stop(LK,LP,F,0,-.13*k,.26*k);stop(RK,RP,F,0,-.26*k,.13*k);stop(LE,LS,C,6,-.15*k,.32*k);stop(RE,RS,C,6,-.15*k,.32*k);stop(LH,LS,C,6,-.16*k,.62*k);stop(RH,RS,C,6,-.16*k,.62*k);stop(HD,NK,C,6,-.05*k,.17*k);stop(HD,NK,C,0,-.10*k,.10*k)}
  ground(){const x=this.x,o=this.o,r=this.r;for(let i=0;i<N;i++){const j=i*3;if(x[j+1]<r[i]){this.touch|=1<<i;const vy=(x[j+1]-o[j+1])/STEP;if(vy<-1.2&&i<=CH+2){this.contact=Math.max(this.contact,-vy*(i===HD?1.1:1))}
      x[j+1]=r[i];o[j+1]=x[j+1]+Math.max(-.012,vy*STEP*(i<=HD?.16:.08)); // a dull bounce
      const f=i>=LA&&i!==RP&&i!==RK?.10:.055;o[j]=mix(o[j],x[j],f);o[j+2]=mix(o[j+2],x[j+2],f)}}}
  /* hands. A grip waits until the hand really gets there, holds as hard as the tackler can, and tears when the pull is too much for too long. */
  hold(first){for(const g of this.grips){if(g.off)continue;const a=this.x,b=g.to.x,i=g.i*3,j=g.j*3,dx=b[j]-a[i],dy=b[j+1]-a[i+1],dz=b[j+2]-a[i+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-5;
      if(g.wait){if(first){g.wait-=STEP;if(d<.40)g.wait=0;else{if(g.wait<=0){g.off=1;continue}const k=.075;a[i]+=dx*k;a[i+1]+=dy*k;a[i+2]+=dz*k}}if(g.wait)continue}
      if(this.t>g.t){g.off=1;continue}
      if(g.hp!=null){if(first){const rx=(b[j]-g.to.o[j])-(a[i]-this.o[i]),ry=(b[j+1]-g.to.o[j+1])-(a[i+1]-this.o[i+1]),rz=(b[j+2]-g.to.o[j+2])-(a[i+2]-this.o[i+2]);g.hp-=STEP*(Math.max(0,d-g.l)*15+Math.hypot(rx,ry,rz)/STEP*.20+g.to.fight*1.5+(this.fell&&!g.to.fell?.35:0))}if(g.hp<=0||d>g.l+.55){g.off=1;g.torn=1;continue}}else if(d>.95){g.off=1;continue}
      if(d<=g.l)continue;const wa=this.w[g.i],wb=g.to.w[g.j],k=(d-g.l)/d*.55/(wa+wb),p=k*wa,q=k*wb;a[i]+=dx*p;a[i+1]+=dy*p;a[i+2]+=dz*p;b[j]-=dx*q;b[j+1]-=dy*q;b[j+2]-=dz*q}}
  held(){return this.on||0}
  center(){return v3(this.x,PEL)}
  speed(){let s=0;for(const i of[PEL,CH,LK,RK]){const j=i*3;s=Math.max(s,Math.hypot(this.x[j]-this.o[j],this.x[j+1]-this.o[j+1],this.x[j+2]-this.o[j+2]))}return s/STEP}
  /* hand the result back to the skeleton */
  write(B){const x=this.x,Lf=this.frame(PEL),Uf=this.frame(CH),q0=basis(Lf),q1=basis(Uf);B.fromRag(x,q0,q1,PT,IDX,Uf,Lf)}
}
const basis=f=>{ // axes to quaternion
  const a=f[0],b=f[1],c=f[2],d=f[3],e=f[4],g=f[5],h=f[6],i=f[7],j=f[8],t=a+e+j;let s;if(t>0){s=.5/Math.sqrt(t+1);return[(g-i)*s,(h-c)*s,(b-d)*s,.25/s]}if(a>e&&a>j){s=2*Math.sqrt(1+a-e-j);return[.25*s,(d+b)/s,(h+c)/s,(g-i)/s]}if(e>j){s=2*Math.sqrt(1+e-a-j);return[(d+b)/s,.25*s,(i+g)/s,(h-c)/s]}s=2*Math.sqrt(1+j-a-e);return[(h+c)/s,(i+g)/s,.25*s,(b-d)/s]};
export class World{
  constructor(){this.rags=[];this.acc=0;this.posts=[];this.ball=null}
  clear(){for(const r of this.rags)if(r.pl.rag===r)r.pl.rag=null;this.rags.length=0;this.acc=0;this.posts.length=0}
  add(player,live){let r=this.rags.find(q=>q.pl===player);if(!r){r=new Rag(player);this.rags.push(r);player.rag=r;if(live)r.stay(live)}return r}
  drop(r){const i=this.rags.indexOf(r);if(i>=0)this.rags.splice(i,1);for(const q of this.rags)for(const g of q.grips)if(g.to===r)g.off=1}
  /* posts: standing players the bodies can run into, as upright capsules {x,z,r,h,m}. What they absorb comes back in post.ix, iz */
  step(dt){this.acc=Math.min(this.acc+dt,.07);const Q=this.rags;for(const r of Q)r.contact=0;while(this.acc>=STEP){this.acc-=STEP;
      for(const r of Q){r.tied=0;r.on=0;r.reach=null;r.load=0}
      // once he has a hold, a tackler drops his hips and hangs his weight on the man
      for(const r of Q){let n=0,to=null;for(const g of r.grips)if(!g.off&&!g.wait){n++;to=g.to}if(n&&r.live&&!to.fell){r.hang=Math.min(1,(r.hang||0)+STEP*1.9);r.sink=r.fell?0:r.hang*.34;const w=Math.min(1,n*.55)*r.hang*(r.fell?.34:.50)*r.M*(1-.40*Math.min(1,to.fight));to.load+=w/to.M}else{r.hang=0;r.sink*=.97}}
      for(const r of Q)for(const g of r.grips)if(!g.off){(r.reach||(r.reach={}))[g.i]=1;r.reach[g.i-1]=1;if(!g.wait){g.to.on++;if(g.j>=LP)g.to.tied++}}
      for(const r of Q){r.t+=STEP;r.sub();r.calm();r.steady();r.poise()}
      for(let n=0;n<ITER;n++){for(const r of Q){r.hold(n===0);r.solve()}if(n%2===0){for(let i=0;i<Q.length;i++)for(let j=i+1;j<Q.length;j++)this.pair(Q[i],Q[j],n===0);this.stand(n===0);this.fixed()}for(const r of Q)r.ground()}
      if(this.ball)this.ball.step(STEP,this);
      // a real body cannot be flung: cap runaway speed, and let still bodies sleep
      for(const r of Q){const lv=r.live&&!r.fell;if(!lv&&r.t>.8&&r.lo>.85&&r.x[1]<.48&&r.x[4]<.60)r.rest=Math.min(1,(r.rest||0)+STEP*1.5);const lie=r.rest?1-.86*r.rest*r.rest*(3-2*r.rest):1;if(r.fell&&!r.ft)r.ft=r.t;const tf=r.live?(r.fell?r.t-r.ft:0):r.t;for(let i=0;i<N;i++){const j=i*3,vx=r.x[j]-r.o[j],vy=r.x[j+1]-r.o[j+1],vz=r.x[j+2]-r.o[j+2],s=Math.sqrt(vx*vx+vy*vy+vz*vz),m=(tf<.6?10.5:tf<1.1?7:3)*STEP;if(s>m){const k=m/s;r.o[j]=r.x[j]-vx*k;r.o[j+1]=r.x[j+1]-vy*k;r.o[j+2]=r.x[j+2]-vz*k}else if(lie<1){r.x[j]=r.o[j]+vx*lie;r.x[j+1]=r.o[j+1]+vy*lie;r.x[j+2]=r.o[j+2]+vz*lie}}}}
    }
  /* Body against body. Every limb is a solid rod from joint to joint, not a row of balls, so nothing slips through between a hip and a knee.
     The push is shared out along both rods by where they touch, and by weight */
  pair(a,b,first){const A=a.x,B=b.x,Oa=a.o,Ob=b.o;if(Math.hypot(A[0]-B[0],A[1]-B[1],A[2]-B[2])>2.3)return;
    for(let s=0;s<SEG.length;s+=2){const i0=SEG[s],i1=SEG[s+1],p=i0*3,q=i1*3,ra=Math.max(a.r[i0],a.r[i1]),x0=Math.min(A[p],A[q])-ra,x1=Math.max(A[p],A[q])+ra,y0=Math.min(A[p+1],A[q+1])-ra,y1=Math.max(A[p+1],A[q+1])+ra,z0=Math.min(A[p+2],A[q+2])-ra,z1=Math.max(A[p+2],A[q+2])+ra;
      for(let t=0;t<SEG.length;t+=2){const j0=SEG[t],j1=SEG[t+1],m=j0*3,n=j1*3,rb=Math.max(b.r[j0],b.r[j1]);
        if(Math.min(B[m],B[n])-rb>x1||Math.max(B[m],B[n])+rb<x0||Math.min(B[m+2],B[n+2])-rb>z1||Math.max(B[m+2],B[n+2])+rb<z0||Math.min(B[m+1],B[n+1])-rb>y1||Math.max(B[m+1],B[n+1])+rb<y0)continue;
        const ux=A[q]-A[p],uy=A[q+1]-A[p+1],uz=A[q+2]-A[p+2],vx=B[n]-B[m],vy=B[n+1]-B[m+1],vz=B[n+2]-B[m+2],wx=A[p]-B[m],wy=A[p+1]-B[m+1],wz=A[p+2]-B[m+2],aa=ux*ux+uy*uy+uz*uz,ee=vx*vx+vy*vy+vz*vz,f=vx*wx+vy*wy+vz*wz,c=ux*wx+uy*wy+uz*wz,bb=ux*vx+uy*vy+uz*vz,den=aa*ee-bb*bb;
        let g=den>1e-9?clamp((bb*f-c*ee)/den,0,1):.5,h=(bb*g+f)/ee;if(h<0){h=0;g=clamp(-c/aa,0,1)}else if(h>1){h=1;g=clamp((bb-c)/aa,0,1)}
        const dx=B[m]+vx*h-A[p]-ux*g,dy=B[m+1]+vy*h-A[p+1]-uy*g,dz=B[m+2]+vz*h-A[p+2]-uz*g,rr=(mix(a.r[i0],a.r[i1],g)+mix(b.r[j0],b.r[j1],h))*.96,d2=dx*dx+dy*dy+dz*dz;if(d2>=rr*rr||d2<1e-8)continue;
        const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,nz=dz/d,g1=1-g,h1=1-h,w0=a.w[i0]*g1,w1=a.w[i1]*g,w2=b.w[j0]*h1,w3=b.w[j1]*h,K=w0*g1+w1*g+w2*h1+w3*h;
        if(first){ // momentum passes between them where they touch, almost without bounce, and cloth and pads drag on each other
          const rx=(B[m]-Ob[m])*h1+(B[n]-Ob[n])*h-(A[p]-Oa[p])*g1-(A[q]-Oa[q])*g,ry=(B[m+1]-Ob[m+1])*h1+(B[n+1]-Ob[n+1])*h-(A[p+1]-Oa[p+1])*g1-(A[q+1]-Oa[q+1])*g,rz=(B[m+2]-Ob[m+2])*h1+(B[n+2]-Ob[n+2])*h-(A[p+2]-Oa[p+2])*g1-(A[q+2]-Oa[q+2])*g,vn=rx*nx+ry*ny+rz*nz;let jx=0,jy=0,jz=0;
          if(vn<0){const J=-vn*1.03/K;jx=nx*J;jy=ny*J;jz=nz*J;const p_=J/STEP;if(p_>14){a.imp=Math.max(a.imp||0,p_);b.imp=Math.max(b.imp||0,p_)}}
          const fr=.10/K;jx-=(rx-vn*nx)*fr;jy-=(ry-vn*ny)*fr;jz-=(rz-vn*nz)*fr;
          Oa[p]+=jx*w0;Oa[p+1]+=jy*w0;Oa[p+2]+=jz*w0;Oa[q]+=jx*w1;Oa[q+1]+=jy*w1;Oa[q+2]+=jz*w1;Ob[m]-=jx*w2;Ob[m+1]-=jy*w2;Ob[m+2]-=jz*w2;Ob[n]-=jx*w3;Ob[n+1]-=jy*w3;Ob[n+2]-=jz*w3}
        const L=Math.min(rr-d,.05)*.72/K,e=.90,X=nx*L,Y=ny*L,Z=nz*L;
        A[p]-=X*w0;A[p+1]-=Y*w0;A[p+2]-=Z*w0;A[q]-=X*w1;A[q+1]-=Y*w1;A[q+2]-=Z*w1;B[m]+=X*w2;B[m+1]+=Y*w2;B[m+2]+=Z*w2;B[n]+=X*w3;B[n+1]+=Y*w3;B[n+2]+=Z*w3;
        Oa[p]-=X*w0*e;Oa[p+1]-=Y*w0*e;Oa[p+2]-=Z*w0*e;Oa[q]-=X*w1*e;Oa[q+1]-=Y*w1*e;Oa[q+2]-=Z*w1*e;Ob[m]+=X*w2*e;Ob[m+1]+=Y*w2*e;Ob[m+2]+=Z*w2*e;Ob[n]+=X*w3*e;Ob[n+1]+=Y*w3*e;Ob[n+2]+=Z*w3*e}}}
  /* bolted-down things and the field wall: nothing goes through them */
  fixed(){const F=this.fix;if(!F)return;for(const r of this.rags){const x=r.x,o=r.o,far=Math.abs(x[0])>24||x[2]<F.z0+4||x[2]>F.z1-4;if(!far&&!F.boxes.length)continue;for(let i=0;i<N;i++){const j=i*3,q=r.r[i],push=(z,d)=>{x[j+z]+=d;const v=x[j+z]-o[j+z];if(v*d<0)o[j+z]=x[j+z]+v*.12;for(const k of[0,1,2])if(k!==z)o[j+k]=mix(o[j+k],x[j+k],.10);if(Math.abs(d)>.012)r.contact=Math.max(r.contact,Math.min(4,Math.abs(v)/STEP))};
      if(x[j+1]<1.9){if(x[j]>F.X-q)push(0,F.X-q-x[j]);else if(x[j]<q-F.X)push(0,q-F.X-x[j]);if(x[j+2]<F.z0+q)push(2,F.z0+q-x[j+2]);else if(x[j+2]>F.z1-q)push(2,F.z1-q-x[j+2])}
      for(const b of F.boxes){const dx=x[j]-b.x,dz=x[j+2]-b.z,ex=b.hx+q-Math.abs(dx),ez=b.hz+q-Math.abs(dz),ey=b.h+q-x[j+1];if(ex<=0||ez<=0||ey<=0)continue;if(ey<ex&&ey<ez)push(1,ey);else if(ex<ez)push(0,Math.sign(dx)*ex);else push(2,Math.sign(dz)*ez)}}}}
  stand(first){for(const p of this.posts)for(const r of this.rags){if(r.pl===p.pl)continue;const x=r.x,o=r.o;for(let i=0;i<N;i++){const j=i*3;if(x[j+1]>p.h)continue;const dx=x[j]-p.x,dz=x[j+2]-p.z,rr=p.r+r.r[i],d=Math.sqrt(dx*dx+dz*dz);if(d>=rr||d<1e-4)continue;const k=(rr-d)/d*((r.live&&!r.fell?r.t:r.t-(r.ft||0))>.8?.14:.34);x[j]+=dx*k;x[j+2]+=dz*k;o[j]+=dx*k*.9;o[j+2]+=dz*k*.9;
      if(first){const nx=dx/d,nz=dz/d,vn=((x[j]-o[j])/STEP-p.vx)*nx+((x[j+2]-o[j+2])/STEP-p.vz)*nz;if(vn<0){const wa=r.w[i],wb=1/(p.m||95),J=-vn/(wa+wb)*.6;o[j]-=nx*J*wa*STEP;o[j+2]-=nz*J*wa*STEP;p.ix-=nx*J;p.iz-=nz*J;if(x[j+1]<.62)p.low+=J}}}}}
}
/* ---------------- the ball ----------------
   A real football: 415 grams, 28 by 17 centimetres, spinning in the air and bouncing off whichever end meets the ground. */
const BA=.142,BB=.0855,BM=.415,IL=.00194,IT=.00321;
export class Ball{
  constructor(){this.p=[0,1,0];this.v=[0,0,0];this.q=[0,0,0,1];this.w=[0,0,0];this.on=false;this.wind=[0,0];this.wet=0;this.hits=0;this.walls=[]}
  launch(p,v,q,w){this.p=[...p];this.v=[...v];if(q)this.q=[...q];this.w=w?[...w]:[0,0,0];this.on=true;this.hits=0;this.age=0;this.quiet=0;this.net=null}
  local(d){const q=this.q,x=-q[0],y=-q[1],z=-q[2],w=q[3],tx=2*(y*d[2]-z*d[1]),ty=2*(z*d[0]-x*d[2]),tz=2*(x*d[1]-y*d[0]);return[d[0]+w*tx+y*tz-z*ty,d[1]+w*ty+z*tx-x*tz,d[2]+w*tz+x*ty-y*tx]}
  world(d){const q=this.q,x=q[0],y=q[1],z=q[2],w=q[3],tx=2*(y*d[2]-z*d[1]),ty=2*(z*d[0]-x*d[2]),tz=2*(x*d[1]-y*d[0]);return[d[0]+w*tx+y*tz-z*ty,d[1]+w*ty+z*tx-x*tz,d[2]+w*tz+x*ty-y*tx]}
  // surface point furthest along direction d
  far(d){const l=this.local(d),k=1/Math.sqrt(BB*BB*l[0]*l[0]+BA*BA*l[1]*l[1]+BB*BB*l[2]*l[2]);return this.world([BB*BB*l[0]*k,BA*BA*l[1]*k,BB*BB*l[2]*k])}
  iInv(t){const l=this.local(t);return this.world([l[0]/IT,l[1]/IL,l[2]/IT])}
  // one contact: r from the centre to the touching point, n out of the surface, depth, bounce, grip, speed of the thing it hit
  hit(r,n,dep,e,mu,vs=[0,0,0]){const v=this.v,w=this.w,p=this.p;for(let z=0;z<3;z++)p[z]+=n[z]*dep;const cx=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],wr=cx(w,r),u=[v[0]+wr[0]-vs[0],v[1]+wr[1]-vs[1],v[2]+wr[2]-vs[2]],vn=dt3(u,n);if(vn>=0)return 0;
    const rn=cx(r,n),K=1/BM+dt3(cx(this.iInv(rn),r),n),J=-(1+(vn<-.7?e:0))*vn/K,app=(d,j)=>{for(let z=0;z<3;z++)v[z]+=d[z]*j/BM;const t=this.iInv(cx(r,d));for(let z=0;z<3;z++)w[z]+=t[z]*j};app(n,J);
    let tx=[u[0]-n[0]*vn,u[1]-n[1]*vn,u[2]-n[2]*vn];const s=Math.hypot(...tx);if(s>.01){tx=tx.map(q=>-q/s);const rt=cx(r,tx),Kt=1/BM+dt3(cx(this.iInv(rt),r),tx);app(tx,Math.min(mu*J,s/Kt))}return -vn}
  step(h,W){if(!this.on)return;this.age+=h;const v=this.v,p=this.p,w=this.w,wx=v[0]-this.wind[0],wz=v[2]-this.wind[1],s=Math.hypot(wx,v[1],wz),ax=this.world([0,1,0]),al=s>1?Math.abs((wx*ax[0]+v[1]*ax[1]+wz*ax[2])/s):1,cd=.5*1.2*.0232*mix(.60,.15,al*al)/BM*s;
    v[0]-=wx*cd*h;v[1]-=(v[1]*cd+9.81)*h;v[2]-=wz*cd*h;for(let z=0;z<3;z++)p[z]+=v[z]*h;
    const q=this.q,a=w[0]*h*.5,b=w[1]*h*.5,c=w[2]*h*.5,x=q[0],y=q[1],z=q[2],W_=q[3];q[0]+=a*W_+b*z-c*y;q[1]+=b*W_+c*x-a*z;q[2]+=c*W_+a*y-b*x;q[3]+=-a*x-b*y-c*z;const l=1/Math.hypot(...q);for(let i=0;i<4;i++)q[i]*=l;
    const r=this.far([0,-1,0]),d=-(p[1]+r[1]);if(d>0){const k=this.hit(r,[0,1,0],d,this.wet>.5?.48:.60,this.wet>.5?.38:.58);if(k>1.2){this.hits++;this.lastHit=k}const f=Math.exp(-h*(this.age>.4?1.5:.4));v[0]*=f;v[2]*=f;w[0]*=f;w[1]*=Math.exp(-h*2.4);w[2]*=f;if(Math.hypot(...v)<.25&&Math.hypot(...w)<1.4)this.quiet+=h}
    // bodies: standing players as capsules, fallen ones joint by joint
    if(W&&this.age>.12){for(const c_ of W.posts){if(p[1]>1.9)continue;const dx=p[0]-c_.x,dz=p[2]-c_.z,D=Math.hypot(dx,dz)||1e-4,R_=c_.r+.02;if(D<R_+BA){const n=[dx/D,0,dz/D],rr=this.far([-n[0],0,-n[2]]),dep=R_-(D-Math.hypot(rr[0],rr[2]));if(dep>0)this.hit(rr,n,dep,.32,.4,[c_.vx,0,c_.vz])}}
      for(const g of W.rags){if(Math.abs(g.x[0]-p[0])>1.3||Math.abs(g.x[2]-p[2])>1.3)continue;for(let i=0;i<N;i++){const j=i*3,dx=p[0]-g.x[j],dy=p[1]-g.x[j+1],dz=p[2]-g.x[j+2],D=Math.hypot(dx,dy,dz)||1e-4;if(D>g.r[i]+BA)continue;const n=[dx/D,dy/D,dz/D],rr=this.far([-n[0],-n[1],-n[2]]),dep=g.r[i]-(D-Math.hypot(...rr));if(dep>0)this.hit(rr,n,dep,.25,.4,[(g.x[j]-g.o[j])/STEP,(g.x[j+1]-g.o[j+1])/STEP,(g.x[j+2]-g.o[j+2])/STEP])}}}
    if(W&&W.fix)for(const b of W.fix.boxes){const dx=p[0]-b.x,dz=p[2]-b.z,R_=.11,ex=b.hx+R_-Math.abs(dx),ez=b.hz+R_-Math.abs(dz),ey=b.h+R_-p[1];if(ex<=0||ez<=0||ey<=0)continue;const n=ey<ex&&ey<ez?[0,1,0]:ex<ez?[Math.sign(dx),0,0]:[0,0,Math.sign(dz)];this.hit(this.far(n.map(q=>-q)),n,Math.min(ex,ey,ez)*.6,.5,.4)}
    for(const o of this.walls)o(this,h)}
}
/* ---------------- loose things on the sideline ----------------
   Pylons, yard markers and cones: boxes that sit still until something runs into them, then tumble and come to rest. */
export class Prop{
  constructor(mesh,hx,hy,hz,m){this.mesh=mesh;this.h=[hx,hy,hz];this.m=m;this.home=mesh.position.clone();this.hq=mesh.quaternion.clone();this.I=[(hy*hy+hz*hz)*m/3,(hx*hx+hz*hz)*m/3,(hx*hx+hy*hy)*m/3];this.reset()}
  reset(){this.on=false;this.v=[0,0,0];this.w=[0,0,0];this.mesh.position.copy(this.home);this.mesh.quaternion.copy(this.hq)}
  kick(vx,vz,s){this.on=true;this.still=0;this.v=[vx*.8,1.0+s*.22,vz*.8];this.w=[vz*2.6,(Math.random()-.5)*7,-vx*2.6]}
  step(dt,zo){if(!this.on)return;const p=this.mesh.position,q=this.mesh.quaternion,v=this.v,w=this.w,n=Math.max(1,Math.ceil(dt/.0084)),h=dt/n;let mv=0;for(let k=0;k<n;k++){v[1]-=9.81*h;p.x+=v[0]*h;p.y+=v[1]*h;p.z+=v[2]*h;const a=w[0]*h*.5,b=w[1]*h*.5,c=w[2]*h*.5,x=q.x,y=q.y,z=q.z,W=q.w;q.set(x+a*W+b*z-c*y,y+b*W+c*x-a*z,z+c*W+a*y-b*x,W-a*x-b*y-c*z).normalize();
      for(let i=0;i<8;i++){const lx=(i&1?1:-1)*this.h[0],ly=(i&2?1:-1)*this.h[1],lz=(i&4?1:-1)*this.h[2],tx=2*(q.y*lz-q.z*ly),ty=2*(q.z*lx-q.x*lz),tz=2*(q.x*ly-q.y*lx),r=[lx+q.w*tx+q.y*tz-q.z*ty,ly+q.w*ty+q.z*tx-q.x*tz,lz+q.w*tz+q.x*ty-q.y*tx],d=-(p.y+r[1]);if(d<=0)continue;p.y+=d*.4;const ux=v[0]+w[1]*r[2]-w[2]*r[1],uy=v[1]+w[2]*r[0]-w[0]*r[2],uz=v[2]+w[0]*r[1]-w[1]*r[0];if(uy>=0)continue;const I=(this.I[0]+this.I[1]+this.I[2])/3,K=1/this.m+(r[0]*r[0]+r[2]*r[2])/I,J=-(1+(uy<-.8?.32:0))*uy/K,s=Math.hypot(ux,uz),fj=Math.min(.55*J,s*.5/(1/this.m+r[1]*r[1]/I)),jx=s>.01?-ux/s*fj:0,jz=s>.01?-uz/s*fj:0;v[0]+=jx/this.m;v[1]+=J/this.m;v[2]+=jz/this.m;w[0]+=(r[1]*jz-r[2]*J)/I;w[1]+=(r[2]*jx-r[0]*jz)/I;w[2]+=(r[0]*J-r[1]*jx)/I}
      const f=Math.exp(-h*.7);w[0]*=f;w[1]*=f;w[2]*=f}mv=Math.hypot(...v)+Math.hypot(...w)*.15;if(mv<.12){this.still+=dt;if(this.still>.4)this.on=false}else this.still=0}
}
/* ---------------- cloth ----------------
   Points and threads: towels on the hip, and the net behind the uprights. */
export class Cloth{
  constructor(nx,ny,w,h,pin){this.nx=nx;this.ny=ny;this.dx=w/(nx-1);this.dy=h/(ny-1);this.x=new Float32Array(nx*ny*3);this.o=new Float32Array(nx*ny*3);this.pin=pin;this.acc=0;this.on=0}
  set(f){for(let j=0;j<this.ny;j++)for(let i=0;i<this.nx;i++){const p=f(i,j),k=(j*this.nx+i)*3;for(let z=0;z<3;z++)this.x[k+z]=this.o[k+z]=p[z]}this.on=1}
  step(dt,wx,wz,f,drag=.985){this.acc=Math.min(this.acc+dt,.05);const h=1/90,x=this.x,o=this.o,nx=this.nx,ny=this.ny;while(this.acc>=h){this.acc-=h;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=(j*nx+i)*3;if(this.pin(i,j)){const p=f(i,j);for(let z=0;z<3;z++){o[k+z]=x[k+z];x[k+z]=p[z]}continue}for(let z=0;z<3;z++){const v=(x[k+z]-o[k+z])*drag;o[k+z]=x[k+z];x[k+z]+=v}x[k]+=wx*h*h;x[k+1]-=9.81*h*h;x[k+2]+=wz*h*h}
      const con=(a,b,l)=>{const dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-5,ia=a/3,ib=b/3,pa=this.pin(ia%nx,ia/nx|0),pb=this.pin(ib%nx,ib/nx|0);if(pa&&pb)return;const k=(d-l)/d*(pa||pb?1:.5);if(!pa){x[a]+=dx*k;x[a+1]+=dy*k;x[a+2]+=dz*k}if(!pb){x[b]-=dx*k;x[b+1]-=dy*k;x[b+2]-=dz*k}};
      for(let n=0;n<4;n++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=(j*nx+i)*3;if(i<nx-1)con(k,k+3,this.dx);if(j<ny-1)con(k,k+nx*3,this.dy)}if(this.floor!=null)for(let k=1;k<x.length;k+=3)if(x[k]<this.floor){x[k]=this.floor;o[k-1]+=(x[k-1]-o[k-1])*.5;o[k+1]+=(x[k+1]-o[k+1])*.5}}}
}
export const PI={PEL,CH,NK,HD,LS,LE,LH,RS,RE,RH,LP,LK,LA,LT,RP,RK,RA,RT,N};
