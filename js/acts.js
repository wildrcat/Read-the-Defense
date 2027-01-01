// What a man does with his body because of the position he plays. js/players.js can run, stand and look at things;
// this lays the football on top: a pass set with feet that never cross, a punch, hands that fight, a rip or a swim to get past,
// a release off the line, hips that sink into a cut, pads that drop before contact, and what he does when the play is over.
// Nothing in here moves a man to another place or decides a play. It only decides how it looks.
import {R,qax,author,POSE} from './rig.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
const ease=(o,k,to,rate,dt)=>o[k]=(o[k]??0)+(to-(o[k]??0))*(1-Math.exp(-dt*rate)),Y=[0,1,0];
export function stances(){if(POSE.pass)return;
  author('pass',{h:.735,lean:.30,head:.24,fL:[.31,0,.09],fR:[-.31,0,-.09],hL:[.15,1.14,.36],hR:[-.15,1.12,.36],el:[.45,-1,-.25],curl:.15,knee:.5});
  author('base',{h:.70,lean:.66,head:.62,fL:[.27,0,.13],fR:[-.27,0,-.17],hL:[.16,1.04,.52],hR:[-.16,1.02,.52],el:[.55,-1,-.2],curl:.15,knee:.45});
  author('bull',{h:.71,lean:.74,head:.66,fL:[.23,0,.20],fR:[-.24,0,-.30,.05],hL:[.17,1.06,.58],hR:[-.17,1.04,.58],el:[.6,-1,-.1],curl:.2,knee:.4});
  author('track',{h:.755,lean:.46,head:.48,fL:[.24,0,.12],fR:[-.24,0,-.14,.02],hL:[.40,.92,.36],hR:[-.40,.90,.36],el:[.9,-.4,-.4],curl:.2,knee:.4});
  /* at the sideline: he falls out of bounds, the toes stay in */
  author('toe',{h:.80,lean:.92,head:.1,fL:[.10,.02,-.34,.10],fR:[-.10,.02,-.42,.10],hL:[.14,1.0,.42],hR:[-.14,1.0,.42],el:[.7,-.8,-.2],curl:.4,knee:.12});
  author('huddle',{h:.80,lean:.62,head:.30,fL:[.22,0,.05],fR:[-.22,0,-.03],hL:[.20,.62,.27],hR:[-.20,.62,.27],el:[.8,.1,-.3],curl:.4})}
/* hips down, feet where they are */
const LEG=['Lleg','Rleg'],keep_=[[0,0,0,0],[0,0,0,0]],pos_=[[0,0,0],[0,0,0]];
function squat(B,drop,yaw){if(drop<.004)return;const p=B.p,sy=Math.sin(yaw),cy=Math.cos(yaw);for(let i=0;i<2;i++){const c=R.limb[LEG[i]].C,k=c*3;pos_[i]=[p[k],p[k+1],p[k+2]];keep_[i]=B.Q(c)}B.pose.r[1]-=drop/B.k;B.fk();for(let i=0;i<2;i++){const s=i?-1:1,t=pos_[i];B.ik(LEG[i],t[0],t[1],t[2],sy+s*.22*cy,0,cy-s*.22*sy);B.setQ(R.limb[LEG[i]].C,keep_[i])}}
/* short steps under a man who has to stay square: one foot is always down, they never cross, and a planted foot does not slide */
function feet(w,B,p,k,o,dt){const S=p.S,yaw=S.yaw,cy=Math.cos(yaw),sy=Math.sin(yaw),sp=Math.hypot(S.vx,S.vz);let F=w.ft;const at=(i,lead)=>{const l=(i?-1:1)*o.w,f=(i?-1:1)*o.st;return[p.x+l*cy+f*sy+S.vx*lead,p.z-l*sy+f*cy+S.vz*lead]};
  if(!F||Math.hypot(F[0].x-p.x,F[0].z-p.z)>1.1||Math.hypot(F[1].x-p.x,F[1].z-p.z)>1.1||p.t-F.t>.3){F=w.ft=[0,1].map(i=>{const q=at(i,0);return{x:q[0],z:q[1],u:1,a:0,b:0}})}F.t=p.t;
  if(F[0].u>=1&&F[1].u>=1){let b=-1,m=o.live?.10:.17;for(let i=0;i<2;i++){const q=at(i,.05),e=Math.hypot(q[0]-F[i].x,q[1]-F[i].z)+(i===F.n?.03:0);if(e>m){m=e;b=i}}
    /* a lineman never stops moving his feet */if(b<0&&o.live&&(F.w=(F.w||0)+dt)>.20)b=F.n||0;if(b>=0){const f=F[b];f.u=0;f.a=f.x;f.b=f.z;f.T=clamp(.20-sp*.025,.12,.20);F.n=1-b;F.w=0}}
  for(let i=0;i<2;i++){const f=F[i];let up=0;if(f.u<1){f.u=Math.min(1,f.u+dt/f.T);const q=at(i,(1-f.u)*f.T+f.T*.55),s=f.u*f.u*(3-2*f.u);f.x=mix(f.a,q[0],s);f.z=mix(f.b,q[1],s);up=Math.sin(f.u*Math.PI)*(.035+Math.min(.05,sp*.02))}
    if(k>.01){const s=i?-1:1,c=R.limb[LEG[i]].C;B.ik(LEG[i],f.x,(.098+up)*B.k,f.z,sy+s*.42*cy,0,cy-s*.42*sy,k);if(k>.6){const t=yaw+s*.24,h=Math.sin(t/2),e=Math.cos(t/2),r=R.restQ(c);B.setQ(c,[e*r[0]+h*r[2],e*r[1]+h*r[3],e*r[2]-h*r[0],e*r[3]-h*r[1]])}}}
  return F[0].u<1?1:F[1].u<1?-1:0}
/* put something on top of what is already planned for this body */
const also=(a,f)=>{const g=a.after;a.after=g?(B,loc,arm)=>{g(B,loc,arm);f(B,loc,arm)}:f};
const step=(w,p)=>{if(w.now_!==p.t){w.dts=clamp(p.t-(w.now_??p.t-.014),.001,.09);w.now_=p.t}return w.dts};
/* arms to the chest of the man in front, from under his arms, elbows in */
function hands(B,arm,p,t,s,k,o={}){const yaw=p.S.yaw,cy=Math.cos(yaw),sy=Math.sin(yaw),c=t.p.chest,dx=c[0]-p.chest[0],dz=c[2]-p.chest[2],d=Math.hypot(dx,dz)||1,nx=dx/d,nz=dz/d,l=s*(o.w??.13),r=Math.min(d-.17,o.far??.56)-(o.pull||0);arm(s>0?'Larm':'Rarm',p.chest[0]+nx*r+l*cy,p.chest[1]+(c[1]-p.chest[1])*.5-.05+(o.up||0),p.chest[2]+nz*r-l*sy,s*.45,k,-1,-.15)}

/* ---------- the line ---------- */
/* blocker. t: his man, gap: metres between them, beat: seconds since his man got past him */
export function block(w,a,t,o){const p=w.p;a.stance=o.run?'base':'pass';a.quick=11;const sp=p.sp_||0,sq=clamp(1-(sp-2.6)/1.1,0,1);a.hold=o.lost?.15:mix(.35,1,sq);
  also(a,(B,loc,arm)=>{const dt=step(w,p),gap=t?Math.hypot(t.x-w.x,t.z-w.z):9,on=t&&gap<1.12&&!o.lost;ease(w,'ft_',o.lost?0:sq,12,dt);
    ease(w,'sq_',(on?o.run?.055:.05:.02)+(o.run?0:.02),10,dt);squat(B,w.sq_,p.S.yaw);const f=feet(w,B,p,w.ft_,{w:.30,st:on?.07:.11,live:true},dt);B.turn(R.ix.Spine2,qax(Y,f*.05));
    // the punch: loaded at his chest, out in a tenth of a second, then he resets one hand at a time
    ease(w,'pn',on?1:0,on?24:7,dt);if(on)w.hf=(w.hf||0)+dt;else w.hf=0;
    for(const s of[1,-1]){const c=((w.hf||0)*(.95+w.n*.07)+(s>0?0:.5)+w.n*.31)%1,re=w.hf>.45&&c<.24?Math.sin(c/.24*Math.PI):0,q=loc([s*.17,1.15*B.k+re*.02,.34]);if(w.pn<.98)arm(s>0?'Larm':'Rarm',q[0],q[1],q[2],s*.5,(o.lost?0:.85)*(1-w.pn),-1,-.2);if(w.pn>.02&&t)hands(B,arm,p,t,s,w.pn,{pull:re*.17,up:o.run?.02:.05+re*.04})}
    // beaten: he turns and pushes him past with the near hand
    ease(w,'ls',o.lost&&t&&gap<1.35&&o.beat<.8?1:0,14,dt);if(w.ls>.02&&t){const yw=p.S.yaw,l=(t.x-w.x)*Math.cos(yw)-(t.z-w.z)*Math.sin(yw),s=l>0?1:-1;hands(B,arm,p,t,s,w.ls,{w:.02,far:.62})}})}
/* what he goes with this time. The ends run around the corner, the inside men go through */
export const plan=(d,w)=>{const u=Math.random();return d.edge?(u<.34?'rip':u<.62?'chop':u<.78?'spin':'bull'):(u<.36?'bull':u<.62?'swim':u<.86?'rip':'spin')};
export function rushMan(w,a,t,o){const p=w.p,sp=p.sp_||0;if(w.mvP!==o.play){w.mvP=o.play;w.mv=plan(w.a,w);w.hf=0;w.sp0=null}const mv=w.mv,gap=t?Math.hypot(t.x-w.x,t.z-w.z):9,since=o.beat,past=since!=null&&since<.46,on=t&&gap<1.18&&since==null;
  a.stance=on||since==null&&gap<1.7?'bull':'track';a.quick=11;a.hold=on?clamp(1.15-sp*.3,.25,.9):.05;if(since==null&&!on&&sp>1.5)a.dip=.55;if(past)a.dip=.35;
  if(past&&mv==='spin'&&t){if(w.sp0==null){w.sp0=p.S.yaw;const l=(t.x-w.x)*Math.cos(p.S.yaw)-(t.z-w.z)*Math.sin(p.S.yaw);w.sd=l>0?-1:1}a.face=w.sp0+w.sd*Math.PI*2*sm(0,.44,since);a.turn=34}
  also(a,(B,loc,arm)=>{const dt=step(w,p),yw=p.S.yaw;ease(w,'ft_',on&&sp<2.2?1:0,11,dt);ease(w,'sq_',on?.06:past?.09:since==null?.05:.02,10,dt);squat(B,w.sq_,yw);feet(w,B,p,w.ft_,{w:.24,st:.17,live:true},dt);ease(w,'pn',on?1:0,16,dt);w.hf=on?(w.hf||0)+dt:0;
    if(w.pn>.02&&t){const two=mv==='bull';for(const s of[1,-1]){const c=(w.hf*(1.15+w.n%4*.1)+(s>0?0:.5))%1,hit=!two&&w.hf>.3&&c<.34?Math.sin(c/.34*Math.PI):0;/* chopping down at the hands that hold him */hands(B,arm,p,t,s,w.pn,{w:.15,up:(two?.05:-.02)+(c<.17?hit*.20:-hit*.16),pull:hit*.12})}if(!two)B.turn(R.ix.Spine2,qax(Y,Math.sin(w.hf*7.2+w.n)*.09*w.pn))}
    if(past&&t){const l=(t.x-w.x)*Math.cos(yw)-(t.z-w.z)*Math.sin(yw);if(w.nr==null)w.nr=l>0?1:-1;const s=w.nr,u=since/.46,k=sm(0,.12,u)*(1-sm(.82,1,u)),h=B.k,A=s>0?'Larm':'Rarm',O=s>0?'Rarm':'Larm',P=(x,y,z,l_,g)=>{const q=loc([x,y*h,z]);arm(l_,q[0],q[1],q[2],g,k)};
      if(mv==='rip'||mv==='chop'){/* from the hip, under his armpit and up */const e=sm(.1,.7,u);P(s*mix(.34,.02,e),mix(.74,1.72,e),mix(.10,.46,Math.sin(e*1.57)),A,s*.8);if(mv==='chop')P(s*.12,mix(1.25,.88,sm(0,.4,u)),.50,O,-s*.6);B.turn(R.ix.Spine2,qax(Y,-s*.40*k));B.turn(R.ix.Spine1,qax([Math.sin(yw),0,Math.cos(yw)],s*.16*k))}
      else if(mv==='swim'){/* over the top, the other hand knocks his shoulder away */const e=sm(.05,.75,u);P(s*mix(.30,-.06,e),mix(1.55,1.25,e)+Math.sin(e*Math.PI)*.62,mix(.05,.50,e),A,s*.9);P(s*.24,1.28,.46,O,-s*.5);B.turn(R.ix.Spine2,qax(Y,-s*.34*k))}
      else if(mv==='spin'){P(s*.20,1.12,.24,A,s*.8);P(-s*.20,1.12,.24,O,-s*.8)}
      else{P(.16,1.26,.60,'Larm',.6);P(-.16,1.24,.60,'Rarm',-.6)}}else w.nr=null})}

/* ---------- men in space ---------- */
/* hips sink when he brakes or cuts, and he comes out of a stance low */
export function athlete(w,a,o={}){const p=w.p,sp=p.sp_||0;if(o.start!=null&&o.start<1.15){a.dip=Math.max(a.dip||0,.95*(1-sm(.30,1.15,o.start)));if(o.start<.34){a.stance='wr';a.hold=.7*(1-sm(.06,.34,o.start))}}
  also(a,(B,loc,arm)=>{const dt=step(w,p),S=p.S,acc=Math.hypot(S.lx||0,S.lz||0),along=sp>.8?((S.lx||0)*S.vx+(S.lz||0)*S.vz)/sp:0;ease(w,'sq_',clamp((acc-3.6)*.016+Math.max(0,-along-2)*.012,0,.17)+(o.low||0),9,dt);squat(B,Math.min(.2,w.sq_),S.yaw+(S.hip||0)*.7);if(o.shuffle){ease(w,'ft_',sp<2.6?1:0,9,dt);if(w.ft_>.02)feet(w,B,p,w.ft_,{w:.21,st:.09,live:sp>.3},dt)}
    // into the cut: the shoulders go first
    if(sp>3&&acc>4){const side=(S.lx*Math.cos(S.yaw)-S.lz*Math.sin(S.yaw))/acc;B.turn(R.ix.Spine1,qax([Math.sin(S.yaw),0,Math.cos(S.yaw)],-side*clamp((acc-4)*.03,0,.22)))}})}
/* the first six tenths of a route, metres to the side. Same place at the end, whatever he did to get there */
export function release(kind,t){if(t>=.80)return 0;const e=1-sm(.52,.80,t);return kind===1?/* one hard jab */Math.sin(clamp(t/.52,0,1)*Math.PI)*.34*e:kind===2?/* two quick feet */Math.sin(clamp(t/.60,0,1)*Math.PI*2)*.20*e:kind===3?/* three, on the spot */Math.sin(clamp(t/.66,0,1)*Math.PI*3)*.13*e:0}
/* hands on each other at the line. s_: which hand swipes */
export function jam(w,a,t,k){also(a,(B,loc,arm)=>{const p=w.p,yw=p.S.yaw,l=(t.x-w.x)*Math.cos(yw)-(t.z-w.z)*Math.sin(yw),s=l>0?1:-1;hands(B,arm,p,t,s,k,{w:.06,far:.58});if(w.team==='def')hands(B,arm,p,t,-s,k*.7,{w:.10,far:.54})})}
/* the back in traffic: pads down, second arm over the ball, or that arm in somebody's face. thr: nearest tackler */
export function traffic(w,a,thr,bp,busy){const p=w.p,D=thr?Math.hypot(thr.x-w.x,thr.z-w.z):9;a.dip=Math.max(a.dip||0,sm(3.4,1.2,D)*.55+(busy?.25:0));also(a,(B,loc,arm)=>{const dt=step(w,p),yw=p.S.yaw,dx=thr?thr.x-w.x:0,dz=thr?thr.z-w.z:9,l=dx*Math.cos(yw)-dz*Math.sin(yw),f=dx*Math.sin(yw)+dz*Math.cos(yw),st=thr&&!busy&&D<1.9&&l>.18&&f>-.3,cov=busy||D<2.4&&!st;ease(w,'st_',st?1:0,15,dt);ease(w,'cv',cov?1:0,8,dt);
    if(w.cv>.02){const c=R.ix['R Hand']*3,q=B.p;arm('Larm',q[c]+.05*Math.cos(yw)+.05*Math.sin(yw),q[c+1]+.06,q[c+2]-.05*Math.sin(yw)+.05*Math.cos(yw),.7,w.cv*(1-w.st_))}
    if(w.st_>.02&&thr){const c=thr.p.chest;arm('Larm',c[0],c[1]+.10,c[2],.7,w.st_,-.4)}})}
/* a hand on the ball instead of two under it */
export function swat(w,a,bp,k,s){also(a,(B,loc,arm)=>{const p=w.p;B.turn(R.ix.Spine2,qax(Y,s*.3*k));arm(s>0?'Larm':'Rarm',bp[0],bp[1],bp[2],s*.5,k,-.3);const q=loc([-s*.40,1.05*B.k,.10]);arm(s>0?'Rarm':'Larm',q[0],q[1],q[2],-s*.8,k*.5)})}

/* ---------- when it is over ---------- */
/* g: what he does. t: seconds since he started. Arms only, so he can walk while he does it */
export function gesture(w,a,g,t,fwd=Math.PI){const T={first:1.7,no:1.7,flex:2.0,point:1.5,sky:2.2,clap:2.4,safe:1.4,five:.8,brk:.5,flag:2.2,open:2.0,ribs:3.0,head:2.2,rise:2.6,jump:99,pump:99}[g]||1.5,k=g==='brk'?sm(0,.08,t)*(1-sm(.30,.5,t)):sm(0,.22,t)*(1-sm(T-.35,T,t));if(k<=0)return false;if(g==='first')a.face=fwd;
  also(a,(B,loc,arm)=>{const h=B.k,P=(l,x,y,z,gx,py=-1)=>{const q=loc([x,y*h,z]);arm(l,q[0],q[1],q[2],gx,k,py)};
    if(g==='first'){/* arm up, then chopped forward */const e=sm(.25,.50,t);P('Rarm',-.16,mix(1.95,1.42,e),mix(.12,.66,e),-.5,-.3)}
    else if(g==='no'){const s=Math.sin(t*11);P('Larm',.20+s*.24,1.05,.40,.8);P('Rarm',-.20-s*.24,1.02,.42,-.8)}
    else if(g==='flex'){const e=sm(.2,.45,t),b=Math.sin(t*9)*.02;P('Larm',mix(.45,.40,e),mix(1.2,1.66,e)+b,mix(.35,.14,e),1.4,-.1);P('Rarm',-mix(.45,.40,e),mix(1.2,1.66,e)+b,mix(.35,.14,e),-1.4,-.1)}
    else if(g==='point'){P('Rarm',-.10,1.36,.68,-.4,-.4)}
    else if(g==='sky'){P('Rarm',-.14,2.12,.12,-.5,0);P('Larm',.14,2.12,.12,.5,0)}
    else if(g==='clap'){const c=Math.abs(Math.sin(t*8.6));P('Larm',.05+c*.14,1.22,.40,.7);P('Rarm',-.05-c*.14,1.20,.40,-.7)}
    else if(g==='brk'){const c=Math.abs(Math.cos(clamp(t/.34,0,1)*Math.PI))*.20;P('Larm',.04+c,1.25,.42,.7);P('Rarm',-.04-c,1.23,.42,-.7)}
    else if(g==='five'){P('Rarm',-.18,1.78,.42,-.5,-.4)}
    else if(g==='flag'){/* he throws a flag that is not there, at the official */const u=(t%.75)/.75,e=sm(0,.35,u)*(1-sm(.5,1,u));P('Rarm',-.16,mix(1.25,1.95,e),mix(.45,.20,e),-.5,-.3);P('Larm',.34,1.12,.34,.8)}
    else if(g==='open'){/* both palms out: I was open */P('Larm',.46,1.18,.34,.7);P('Rarm',-.46,1.16,.34,-.7)}
    else if(g==='ribs'){P('Larm',-.02,1.12,.22,.9);B.turn(R.ix.Spine1,qax([Math.cos(w.p.S.yaw),0,-Math.sin(w.p.S.yaw)],.16*k))}
    else if(g==='head'){P('Larm',.15,1.80,.10,1);P('Rarm',-.15,1.80,.10,-1)}
    else if(g==='jump'){/* both fists at the sky, in time with his jumps */const b=.5+.5*Math.sin(t*7.4+.6);P('Larm',.27,1.78+b*.34,.20-b*.06,1.1,-.2);P('Rarm',-.27,1.78+b*.34,.20-b*.06,-1.1,-.2)}
    else if(g==='pump'){/* one fist, punched upward */const b=Math.pow(.5+.5*Math.sin(t*6.6),.6);P('Rarm',-.24,1.36+b*.74,.36-b*.18,-.9,-.3)}
    else if(g==='rise'){/* louder: both hands lift the crowd */const u=.5+.5*Math.sin(t*6);P('Larm',.52,1.25+u*.45,.20,.8,-.2);P('Rarm',-.52,1.25+u*.45,.20,-.8,-.2)}
    else if(g==='safe'){P('Larm',.55,1.25,.16,.6);P('Rarm',-.55,1.23,.16,-.6)}});return true}
/* he points out what he sees before the snap */
export function pointAt(w,a,q,k){also(a,(B,loc,arm)=>{const c=w.p.chest,dx=q[0]-c[0],dz=q[2]-c[2],d=Math.hypot(dx,dz)||1,yw=w.p.S.yaw,l=dx*Math.cos(yw)-dz*Math.sin(yw),s=l>0?1:-1;arm(s>0?'Larm':'Rarm',c[0]+dx/d*.66,c[1]+.12,c[2]+dz/d*.66,s*.4,k,-.4)})}
/* both hands down to a man on the ground */
export function pointAt_(w,a,q){also(a,(B,loc,arm)=>{ease(w,'hp_',1,7,step(w,w.p));arm('Rarm',q[0],q[1],q[2],-.5,Math.min(1,w.hp_));const o=loc([.24,.80*B.k,.42]);arm('Larm',o[0],o[1],o[2],.6,.6)})}
export const hits={sm,clamp};
