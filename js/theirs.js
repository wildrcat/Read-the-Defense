// The other side has the ball and you sit on your bench. The drive engine has already decided what every down brings; the 22 men on the field act it out with a real ball.
// They go the other way, toward +z. Everything in here is in the stadium's own metres (zo moves it to where the stadium stands right now).
import {clamp,mix,rnd} from './sim.js';
import {R} from './rig.js';
import * as ACT from './acts.js';
const YD=.9144,GOAL=50*YD,POSTS=60*YD,PI=Math.PI,G_=9.81,hyp=Math.hypot;
/* where they line up. x across, y behind (-) or past (+) the ball, both in yards. Their eleven wear the defense's bodies, our ten are your own men */
const FORM={
  play:{C1:[-18,-.9],C2:[18,-.9],S1:[1.8,-5.6],S2:[0,-4.6],N:[10.5,-1.6],M:[0,-.6],W:[4.6,-.8],D0:[-3,-.8],D1:[-1.5,-.7],D2:[1.5,-.7],D3:[3,-.8],R0:[-17.4,6],R1:[17.4,6],R2:[-4,4.6],R3:[10.2,5.4],R4:[2,13],O0:[-3.2,.9],O1:[-1.1,.9],O2:[1.1,.9],O3:[3.4,.9],O4:[1.5,4.4]},
  fg:{C1:[-5.6,-1.6],C2:[5.6,-1.6],S1:[-2.3,-9.9],S2:[-.28,-7.3],N:[4.4,-.8],M:[0,-.6],W:[-4.4,-.8],D0:[-2.9,-.7],D1:[-1.4,-.7],D2:[1.4,-.7],D3:[2.9,-.7],R0:[-5.6,.9],R1:[5.6,.9],R2:[-.8,4],R3:[4.3,.9],R4:[1.2,5],O0:[-2.8,.9],O1:[-1.0,.9],O2:[1.0,.9],O3:[2.8,.9],O4:[-4.2,.9]},
  punt:{C1:[-18,-.8],C2:[18,-.8],S1:[0,-13],S2:[1.6,-6],N:[4.6,-.8],M:[0,-.6],W:[-4.6,-.8],D0:[-3,-.7],D1:[-1.5,-.7],D2:[1.5,-.7],D3:[3,-.7],R0:[-17.4,3],R1:[17.4,3],R2:[-4.8,.9],R3:[4.8,.9],R4:[0,40],O0:[-2.8,.9],O1:[-1.0,.9],O2:[1.0,.9],O3:[2.8,.9],O4:[0,4.5]}};
const PAIR={O0:'D0',O1:'D1',O2:'D2',O3:'D3'},LINE=['D0','D1','M','D2','D3'];
/* which downs are worth watching: the last one always, then scores, big gains, sacks and third downs. Never more than five */
export function worth(L){const n=L.length;if(n<=4)return L.map((_,i)=>i);const s=L.map((p,i)=>[i,(i===n-1?99:0)+(i===0?3:0)+(p.b>=100?50:0)+Math.max(0,p.b-p.a)*.35+(p.k==='sack'?6:0)+(p.d>=3?5:0)+(p.k==='punt'?4:0)+(p.d>=3&&p.b-p.a>=p.g?4:0)+(p.k==='inc'?-2:0)]);return s.sort((a,b)=>b[1]-a[1]).slice(0,4).map(q=>q[0]).sort((a,b)=>a-b)}
export class Theirs{
  /* pl: the bodies, PH: the ragdolls, hold(p): where a runner carries the ball, ev(what,play): tells the game */
  constructor(o){Object.assign(this,o);this.men=[];const add=(k,p,us)=>{const w={k,p,us,n:p.no%9,team:us?'off':'def',x:0,z:0,vx:0,vz:0};w.a=w;this.men.push(w);this[k]=w},pl=o.pl;for(const k of['C1','C2','S1','S2','N','M','W'])add(k,pl.def[k],false);pl.dl.forEach((p,i)=>add('D'+i,p,false));pl.rec.forEach((p,i)=>add('R'+i,p,true));pl.ol.forEach((p,i)=>add('O'+i,p,true));this.b={p:[0,.15,0],v:[0,0,0],st:'dead',t:0,d:[0,0,1],s:0}}
  start(L,zo){this.L=L;this.zo=zo;this.see=worth(L);this.q=0;this.done=false;this.lay()}
  get i(){return this.see[this.q]}
  /* everybody in place for the down */
  lay(){const p=this.L[this.i],c=this.c={p,ph:'set',t:0,e:0,los:p.a,z:(p.a-50)*YD,kick:p.k==='fg'||p.k==='miss'?'fg':p.k==='punt'?'punt':null},go=p.b-p.a,F=FORM[c.kick||'play'];this.PH.clear();this.own=null;
    c.gain=go;c.s_=Math.random()<.5?-1:1;c.wait=rnd(1.5,1.0);c.r=p.k==='fg'?'fg':p.k==='miss'?'miss':p.k==='punt'?'punt':p.k==='int'?'int':p.k==='fum'?'fum':p.b>=100?'td':'play';
    if(c.kick==='fg')c.type='fg';else if(c.kick==='punt'){c.type='punt';c.tb=p.b>=95;c.to=[rnd(6,-6)*YD,((c.tb?102:p.b)-50)*YD]}
    else if(p.k==='sack'){c.type='sack';c.rus='O'+(Math.random()*4|0);c.tb_=rnd(1.7,1.1)}
    else if(p.k==='run'||p.k==='fum'){c.type='run';c.car='S1';c.x=go>8?c.s_*rnd(13,6):c.s_*rnd(2.6,.8)}
    else{c.type='pass';if(p.k==='inc')c.bad=Math.random()<.45?'wide':Math.random()<.6?'swat':'drop';const slot=c.r!=='int'&&Math.random()<.32;if(slot)c.s_=1;
      const dc=c.r==='int'?Math.max(3,go):c.r==='td'?go<=16?go+rnd(6,2.5):Math.max(9,go*rnd(.7,.45)):c.bad?Math.min(100-p.a+5,rnd(20,5)):Math.max(-1.5,go-Math.min(rnd(.55)*Math.max(0,go),9)),x=slot?rnd(9,1):c.s_*rnd(18,5);
      c.at=[x*YD,c.z+dc*YD];c.R=slot?'N':c.s_<0?'C1':'C2';c.cb=slot?'R3':c.s_<0?'R0':'R1';c.tt=(dc<4?1.0:1.55)+Math.min(1.5,Math.max(0,dc)*.036);c.tf=clamp(hyp(c.at[0],c.at[1]-c.z+6*YD)/18.5,.45,2.6);c.tc=c.tt+c.tf}
    for(const w of this.men){const f=F[w.k];w.x=f[0]*YD;w.z=Math.min(c.z+f[1]*YD,58.5*YD);if(c.kick==='punt'&&w.k==='R4')w.z=Math.min(c.to[1],GOAL-2);w.vx=w.vz=0;w.ft=null;w.p.place(w.x,w.z+this.zo,w.us?PI:0)}
    const b=this.b;b.st='dead';b.p=[0,.15,c.z];b.d=[0,.05,1];b.v=[0,0,0];this.ev('set',p)}
  /* the next one worth seeing */
  next(){if(this.q>=this.see.length-1){this.done=true;return false}this.q++;this.lay();return true}
  fly(to,t,spin=34){const b=this.b;this.own=null;b.st='air';b.t=0;b.spin=spin;b.v=[(to[0]-b.p[0])/t,(to[1]-b.p[1])/t+G_*t/2,(to[2]-b.p[2])/t]}
  loose(v){const b=this.b;this.own=null;b.st='loose';b.v=v;b.w=rnd(16,8)}
  give(w){this.own=w;w.got=0;this.b.st='held'}
  over(){const c=this.c;if(c.ph==='over')return;c.ph='over';c.e=0;c.sig=c.r==='td'||c.r==='fg'?1:c.bad||c.r==='miss'?2:c.gain>=c.p.g&&!c.kick&&c.r==='play'?3:c.kick?0:4;this.ev('dead',c.p)}
  /* two bodies meet, and physics has them from there */
  tackle(on,by){const c=this.c;c.hitBy=c.t;const s=hyp(by.vx-on.vx,by.vz-on.vz),dx=on.x-by.x,dz=on.z-by.z,d=hyp(dx,dz)||1,k=clamp(s*.42,1.2,3.6);if(!on.p.rag){const r=this.PH.add(on.p);r.mu=.95;r.blow(dx/d,dz/d,k,1.0,.1)}if(by&&!by.p.rag){const r=this.PH.add(by.p);r.mu=.95;r.blow(-dx/d,-dz/d,k*.35,1.1)}this.ev('hit',clamp(s*.12,.25,1))}
  stop_(w,end){const c=this.c;if(!c.hitBy){let t=null,d=99;for(const q of this.men){if(!q.us||q.p.rag)continue;const e=hyp(q.x-w.x,q.z-w.z);if(e<d){d=e;t=q}}if(d<1.15&&w.z>end-.7-w.vz*.08||c.t>(c.got||0)+7){if(t&&d<2.4)this.tackle(w,t);else c.hitBy=c.t}return}if(c.r!=='fum'&&c.t-c.hitBy>.55)this.over()}
  /* the ball and the moments that matter */
  act(){const c=this.c,b=this.b,p=c.t,snap=(x,y,z,t)=>{if(p>=t)return false;const u=p/t;b.st='snap';b.p=[mix(0,x,u),mix(.17,y,u)+Math.sin(u*PI)*.12,mix(c.z,z,u)];return true};
    if(c.type==='fg'){if(!c.hit){if(!snap(0,.17,c.z-7*YD,.46)){b.p=[0,.17,c.z-7*YD];b.d=[0,1,-.12]}if(p>1.5){c.hit=1;const good=c.r==='fg',d=POSTS-b.p[2],x=good?rnd(1.7,-1.7):c.s_*rnd(5.2,3.5);this.fly([x,rnd(8,5),POSTS],d/rnd(21.5,20),14);b.end=1;this.ev('boot')}}else if(b.p[2]>=POSTS||b.st!=='air')this.over();return}
    if(c.type==='punt'){const k=this.S1;if(!c.hit){if(p<.72)snap(k.x,1.1,k.z+.35,.72);else b.p=[k.x-.05,1.05-Math.max(0,p-1.55)*2,k.z+.42];if(p>1.78){c.hit=1;this.fly([c.to[0],1.3,c.to[1]],clamp(hyp(c.to[0]-b.p[0],c.to[1]-b.p[2])/11.5,3.1,4.6),28);this.ev('boot')}}
      else if(c.tb){if(b.st==='loose'&&b.t>.5)this.over()}else if(!c.got){const r=this.R4;if(b.p[1]<2.1&&b.v[1]<0&&hyp(r.x-b.p[0],r.z-b.p[2])<1.7){this.give(r);c.got=p;this.ev('catch')}else if(b.st==='loose')this.over()}else if(p-c.got>.7)this.over();return}
    const qb=this.S2;if(snap(qb.x,1.15,qb.z+.25,.36))return;if(!c.has){c.has=1;this.give(qb)}
    if(c.type==='sack'){const d=this[c.rus],e=hyp(d.x-qb.x,d.z-qb.z);if(!c.hitBy){if(e<1.15||p>6)this.tackle(qb,d)}else if(p-c.hitBy>.55)this.over();return}
    if(c.type==='pass'){const w=c.r==='int'?this[c.cb]:this[c.R];
      if(!c.thrown){if(p>=c.tt){c.thrown=1;this.own=null;b.p=[qb.x+.2,2.0,qb.z+.2];const T_=[c.at[0],1.45,c.at[1]];if(c.bad==='wide'){const u=rnd(4.5,2.6),a=rnd(1.1,-1.1);this.fly([T_[0]+Math.sin(a)*u,.10,T_[2]+Math.cos(a)*u],c.tf+.22)}else this.fly(T_,c.tf)}return}
      if(c.bad){if(c.bad==='wide'){if(b.st==='loose')this.over();return}if(!c.got){const q=this[c.bad==='swat'?c.cb:c.R];if(p>c.tc-.05){c.got=p;const v=b.v;this.loose([v[0]*.2+rnd(2.2,-2.2),rnd(2.6,.4),v[2]*.2+rnd(1.5,-1.5)]);q.p.jolt=[rnd(1,-1),rnd(1,-1)];this.ev('catch')}}else if(p-c.got>.55)this.over();return}
      if(!c.got){if(p>c.tc-.10&&hyp(w.x-b.p[0],w.z-b.p[2])<1.5&&b.p[1]<2.4||p>c.tc+.05){c.got=p;this.give(w);this.ev('catch')}return}
      if(c.r==='int'){if(p-c.got>1.1)this.over();return}if(c.r==='td'){if(w.z>GOAL+.4)this.over();return}this.stop_(w,c.z+c.gain*YD);return}
    const r=this.S1;if(!c.ho){if(p>.62&&hyp(r.x-qb.x,r.z-qb.z)<1.6||p>1.3){c.ho=1;this.give(r)}return}
    if(c.r==='td'){if(r.z>GOAL+.4)this.over();return}if(c.r!=='fum'||!c.hitBy){this.stop_(r,c.z+c.gain*YD);return}
    if(!c.out&&p-c.hitBy>.16){c.out=p;this.loose([rnd(2,-2),rnd(2.6,1.2),rnd(2.4,.6)])}
    if(c.out){const f=this.men.filter(q=>q.us&&!q.p.rag).sort((a,z)=>hyp(a.x-b.p[0],a.z-b.p[2])-hyp(z.x-b.p[0],z.z-b.p[2]))[0];c.ball=f;if(f&&(p-c.out>.4&&b.p[1]<.9&&hyp(f.x-b.p[0],f.z-b.p[2])<.85||p-c.out>4)){this.give(f);this.over()}}}
  /* where a man wants to be right now, and how fast: [x, z, metres a second, how hard he can cut] */
  goal(w){const c=this.c,k=w.k,F=FORM[c.kick||'play'][k],x=F[0]*YD,f=[x,Math.min(c.z+F[1]*YD,58.5*YD)],us=w.us,p=c.t,B=this.own,by=(o,dx,dz,s,a=16)=>[o.x+dx,o.z+dz,s,a];
    if(c.ph==='set'){if(c.kick==='punt'&&k==='R4')f[1]=w.z;return[f[0],f[1],1,6]}
    if(c.ph==='over'){if(w===B&&c.r==='td')return[w.x+w.vx,Math.min(w.z+1,GOAL+6),2.5,6];const s=w===B||!us&&c.r!=='td'?.3:.2;return[w.x+w.vx*s,w.z+w.vz*s,1.1,6]}
    const mate=PAIR[k]&&this[PAIR[k]],run=c.type==='run';
    if(c.type==='fg'){if(k==='S1')return p<.72?[f[0],f[1],1,8]:p<1.5?[-.36,c.z-7*YD-.34,5.6,24]:[-.1,c.z-6*YD,2,8];if(us&&F[1]<1)return[x*.86,c.z+.35,1.4,9];return[f[0],f[1],1,8]}
    if(c.type==='punt'){if(k==='S1')return p<1.0?[f[0],f[1],1,8]:[0,c.z-11.3*YD,2.6,10];if(k==='R4')return c.hit&&!c.tb?[c.to[0],c.to[1],c.got?.5:6.4,14]:[w.x,w.z,1,8];if(!us&&(p>2||k==='C1'||k==='C2')&&k!=='S2'){const to=c.hit?c.to:[x,c.z+20*YD];return[x*.55+to[0]*.45,Math.min(to[1]-(k[0]==='C'?2.4:7+Math.abs(x)*.3),GOAL+4),7.4,15]}if(us&&F[1]<1&&p<2)return[x*.8,c.z-(p>.8?.6:-.35)*YD,2.2,10];return us?[x*.8,c.z+Math.min(26,p*5)*YD,5.2,10]:[f[0],f[1],1,8]}
    if(c.type==='sack'){if(k==='S2')return[c.hitBy?w.x:Math.sin(p*1.7)*.5,c.z+(p<1?Math.min(-5,c.gain*.8):c.gain)*YD,p<1?4.6:2.6,12];if(k===c.rus&&p>c.tb_)return c.hitBy?[w.x,w.z,1,8]:by(this.S2,0,0,6.3,22)}
    if(k==='S2'){if(run)return[-c.s_*.5,c.z-5*YD,2,9];return[0,c.z-(p<1.6?7.2:6.4)*YD,4.4,14]}
    if(LINE.includes(k))return[x*(1+.05*p),c.z+(run?Math.min(1.6,p*.7):-Math.min(1.7,p*.55))*YD,1.5,9];
    if(mate)return p>2.9||run&&c.ho&&p>1.7?(B?by(B,0,-.4,run?5.4:3.4):by(mate,0,.8,1.4)):by(mate,k==='O0'?-.12:k==='O3'?.12:0,.88,2.2,12);
    if(c.type==='pass'){const o=this[c.R];
      if(k===c.R||k===c.cb&&c.r==='int'){if(c.got){if(k!==c.R||c.r==='int'||c.bad||c.hitBy)return c.r==='int'&&k===c.cb?[w.x*.9,w.z-3,5,12]:[w.x+w.vx*.25,w.z+w.vz*.25,2,8];if(c.r==='play'){const e=c.z+c.gain*YD;return[w.x+(w.x>0?.6:-.6)*(Math.abs(w.x)<21?1:-1),e+.9,clamp((e+1.6-w.z)*1.6,2.4,7.4),17]}return[w.x*.985,GOAL+4,8.3,16]}
        const lead=k===c.R&&c.r==='int'?1.5:0,left=Math.max(.08,c.tc-p),tx=p<.9&&k===c.R?x:c.at[0],tz=c.at[1]-lead,d=hyp(c.at[0]-w.x,tz-w.z);if(k===c.cb&&p<.7)return[f[0],f[1]+2,3,10];return[tx,tz,clamp(d/left,1.2,8.8),24]}
      if(us&&c.got&&B&&c.r==='play'){const d=hyp(w.x-B.x,w.z-B.z);if(k===c.cb||d<11)return by(B,0,.35,k===c.cb?7.6:6.8,18)}if(k===c.cb)return p<.6?[f[0],f[1]+2,3,10]:by(o,-c.s_*.7,c.got?-2.3:-1.25,8.4,18);
      if(us&&c.got&&B)return by(B,(x-B.x)*.12,-3-Math.abs(x)*.12,7.2,14);
      if(k==='R4')return p<c.tt?[x,c.z+17*YD,4,9]:[c.at[0]*.6,c.at[1]+(c.r==='td'?-3.5:c.r==='play'?4:1.5),7.2,14];
      if(k==='C1'||k==='C2')return[x*.92,c.z+Math.min(15,p*7)*YD,7,14];if(k==='R0'||k==='R1')return by(k==='R0'?this.C1:this.C2,k==='R0'?.9:-.9,.9,7.4,16);
      if(k==='N')return[x*(1-Math.min(.5,p*.16)),c.z+Math.min(9,p*5)*YD,6,13];if(k==='R3')return by(this.N,-.9,.8,6.6,15);if(k==='W')return[x+p*1.2,c.z+Math.min(6,p*3)*YD,5,12];if(k==='S1')return[x*1.4,c.z-5*YD,2,10];return[x*.8+c.at[0]*.15,c.z+6*YD,4,10]}
    if(c.type==='sack'){if(k==='C1'||k==='C2')return[x*.92,c.z+Math.min(15,p*7)*YD,7,14];if(k==='R0'||k==='R1')return by(k==='R0'?this.C1:this.C2,k==='R0'?.9:-.9,.9,7.4,16);if(k==='N')return[x*(1-Math.min(.5,p*.16)),c.z+Math.min(9,p*5)*YD,6,13];return[f[0],us?c.z+7*YD:f[1],4,10]}
    if(k==='S1'){if(!c.ho)return[c.s_*.3,c.z-4.7*YD,3.6,12];if(c.hitBy)return[w.x,w.z,1,8];const far=c.r==='td'?GOAL+5:c.z+(c.gain+1.5)*YD,tx=w.z<c.z+1?clamp(c.x,-3.4,3.4)*YD:c.x*YD;return[tx,w.z<c.z-.6&&Math.abs(tx-w.x)>1.2&&c.gain>0?c.z:far,c.r==='td'?8.2:clamp((far-w.z)*1.7,2.2,6.9),20]}
    if(c.out&&c.ball===w)return[this.b.p[0],this.b.p[2],6,20];
    if(us){const r=B||this.S1,td=c.r==='td';if(k==='O4'||k==='R2')return p<(c.gain<=0&&!td?.35:.8)?[x*.9,c.z+3.6*YD,2.4,10]:td?by(r,(k==='O4'?1:-1)*1.5,-1.9,7.4,14):by(r,0,.2,6.4,18);if(k==='R4')return td?by(r,-c.s_*2.2,-2.6,8,14):[r.x*.7,Math.max(c.z+5*YD,r.z+2.5),5.5,12];if(!td&&c.ho&&!c.hitBy&&r.z>c.z+(k==='R3'?0:3))return by(r,0,.5,6.6,16);return td&&p>2?by(r,(x-r.x)*.2,-4.5,7.2,14):[x*(1-.05*p),c.z+(5-Math.min(1.5,p*.4))*YD,4,10]}
    if(k==='C1'||k==='C2'||k==='N')return[x*.95,c.z+Math.min(12,p*4)*YD,5,12];return[x,c.z+Math.min(3,p)*YD,3,10]}
  /* how he holds himself */
  look(w,a){const c=this.c,k=w.k,us=w.us,p=c.t,b=this.b.p,front=us?PI:0,live=c.ph==='live',sp=hyp(w.vx,w.vz),zo=this.zo;a.look=[b[0],Math.max(.6,b[1]),b[2]+zo];
    if(!live&&c.ph==='set'){a.face=front;a.stance=us?k[0]==='O'&&k!=='O4'?'dl':k==='R0'||k==='R1'?'corner':'ready':k==='M'?'center':LINE.includes(k)||k==='W'||c.kick&&k!=='S1'&&k!=='S2'?'ol':k==='S2'?c.kick==='fg'?'s_kneel':'qb':k==='S1'?c.kick?'stand':'rb':'wr';if(c.kick==='punt'&&k==='R4')a.stance='ready';return}
    if(this.own===w&&(k!=='S2'||c.hitBy))a.carry=1;
    if(c.ph==='over'){const glad=us?c.r==='int'||c.r==='fum'||c.type==='sack'||c.bad||c.gain<=0:c.r==='td'||c.r==='fg';a.stance=glad?'stand':w.n%3?'hips':'knees';if(sp<1)a.face=Math.atan2(b[0]-w.x,b[2]-w.z);if(glad&&c.e>.35+w.n*.05&&w!==this.own)a.cheer=clamp((c.e-.35)*2.5,0,us&&c.type!=='sack'&&c.r==='play'?.0:1);if(us&&c.r==='play'&&(c.type==='sack'||c.bad)&&w.n%3===0)ACT.gesture(w,a,c.type==='sack'?'flex':'no',c.e-.3,front);return}
    const at=q=>({p:q.p,x:q.x,z:q.z+zo}),wo={...w,z:w.z+zo};Object.assign(w,{});
    if(c.kick){a.stance=LINE.includes(k)||k==='W'||k==='N'&&c.kick==='fg'?'set':k==='S2'&&c.kick==='fg'?'s_kneel':'ready';if(sp<2.2)a.face=front;a.hold=sp<1.5?.4:0;return}
    const eng=LINE.includes(k)||PAIR[k];if(eng&&sp<3.2&&!(c.type==='run'&&c.ho&&PAIR[k]&&p>1.7)&&p<2.9){const q=PAIR[k]?this[PAIR[k]]:k==='M'?null:this[{D0:'O0',D1:'O1',D2:'O2',D3:'O3'}[k]];a.face=front;w.zz=w.z;w.z+=zo;if(PAIR[k])ACT.rushMan(w,a,q&&at(q),{beat:null,play:c});else ACT.block(w,a,q&&at(q),{run:c.type==='run',lost:c.type==='sack'&&q&&q.k===c.rus&&p>c.tb_,beat:p-(c.tb_||0)});w.back=1;return}
    if(k==='S2'&&c.type!=='run'){a.face=c.thrown?.2:-1.1;a.stance='qbs';if(c.at&&!c.thrown&&p>c.tt-.5)a.look=[c.at[0],1.5,c.at[1]+zo];const u=c.tt!=null?p-c.tt:-9;(g=>{a.after=(B,loc,arm)=>{g?.(B,loc,arm);const h=B.k;if(u>-.30&&u<.45){const e=clamp((u+.30)/.18,0,1),f=clamp((u+.10)/.12,0,1),o=1-clamp((u-.2)/.25,0,1),q=loc([mix(mix(-.12,-.36,e),.02,f),mix(mix(1.2,1.86,e),1.75,f)*h,mix(mix(.28,-.12,e),.62,f)]);arm('Rarm',q[0],q[1],q[2],-.5,o,-.3)}else if(this.own===w)for(const s of[1,-1]){const q=loc([s*.075-.06,1.2*h,.30]);arm(s>0?'Larm':'Rarm',q[0],q[1],q[2],s*.6,1)}}})(a.after);return}
    a.stance='ready';if(sp<1.8)a.face=us||k==='S2'?Math.atan2(b[0]-w.x,b[2]-w.z):front;if(c.type==='pass'&&!c.got&&p>c.tt+.2&&c.tc-p<.40&&(k===c.R&&c.r!=='int'||k===c.cb&&(c.r==='int'||c.bad==='swat')))a.hands={p:[b[0],b[1],b[2]+zo],w:clamp((.40-(c.tc-p))/.2,0,1)};
    if(us&&this.own&&!c.hitBy&&this.own.k!=='S2'){const o=this.own,D=hyp(o.x-w.x,o.z-w.z);if(D<3){a.dip=clamp((3-D)/1.5,0,1);if(D<2)a.grab={p:[o.x,.95,o.z+zo],w:clamp((2-D)/.7,0,1)}}}}
  step(dt){if(!this.c||this.done)return;const c=this.c,b=this.b,zo=this.zo;c.t+=dt;
    if(c.ph==='set'){if(c.t>=c.wait){c.ph='live';c.t=0;this.ev('snap',c.p)}}else if(c.ph==='live'){this.act();if(c.ph==='live'&&c.t>13)this.over()}else c.e+=dt;
    if(b.st==='air'){b.t+=dt;b.v[1]-=G_*dt;for(let i=0;i<3;i++)b.p[i]+=b.v[i]*dt;b.d=[...b.v];b.s+=dt*b.spin;if(b.p[1]<.10){b.p[1]=.10;b.st='loose';b.t=0;b.v=[b.v[0]*.5+rnd(1,-1),Math.abs(b.v[1])*.4,b.v[2]*.5];b.w=rnd(16,8)}}
    else if(b.st==='loose'){b.t+=dt;b.v[1]-=G_*dt;for(let i=0;i<3;i++)b.p[i]+=b.v[i]*dt;if(b.p[1]<.10){b.p[1]=.10;if(b.v[1]<-.6){b.v[1]*=-.45;b.v[0]=b.v[0]*.75+rnd(.7,-.7);b.v[2]*=.75}else{b.v[1]=0;b.v[0]*=1-dt*3;b.v[2]*=1-dt*3}b.w*=.8}const h=(b.a=(b.a||0)+b.w*dt);b.d=[Math.cos(h*.7),Math.sin(h),Math.sin(h*.7)]}
    if(this.PH.rags.length){this.PH.posts.length=0;this.PH.fix={X:35.42,z0:zo-62.3,z1:zo+62.3,boxes:[]};this.PH.step(dt)}
    // legs
    for(const w of this.men){if(w.p.rag||w.p.rise)continue;const[gx,gz,s,ac]=this.goal(w),dx=gx-w.x,dz=gz-w.z,D=hyp(dx,dz),v=Math.min(s,D*3),ax=(D>.04?dx/D*v:0)-w.vx,az=(D>.04?dz/D*v:0)-w.vz,q=hyp(ax,az),l=ac*dt,m=q>l?l/q:1;w.vx+=ax*m;w.vz+=az*m;w.x+=w.vx*dt;w.z+=w.vz*dt}
    // nobody stands inside anybody else
    for(let i=0;i<this.men.length;i++)for(let j=i+1;j<this.men.length;j++){const a=this.men[i],q=this.men[j],dx=q.x-a.x,dz=q.z-a.z,d=hyp(dx,dz);if(d>.62||d<.001||a.p.rag&&q.p.rag)continue;const m=(.62-d)*.5,ux=dx/d*m,uz=dz/d*m;if(!a.p.rag){a.x-=ux;a.z-=uz}if(!q.p.rag){q.x+=ux;q.z+=uz}}
    for(const w of this.men){const a={x:w.x,z:w.z+zo,stance:'ready'};w.back=0;this.look(w,a);a.z=(w.back?w.zz:w.z)+zo;w.p.update(dt,a);if(w.back)w.z=w.zz;if(w.p.rag){w.x=w.p.x;w.z=w.p.z-zo;w.vx=w.vz=0}}
    if(b.st==='held'&&this.own){const w=this.own;w.got=(w.got||0)+dt;let p,d;if(w.k==='S2'&&!c.hitBy){const h=w.p.body.P(R.ix['R Hand']),g=w.p.body.P(R.ix['L Hand']);p=[(h[0]+g[0])/2,(h[1]+g[1])/2+.03,(h[2]+g[2])/2];d=[Math.sin(w.p.yaw+1.2),.5,Math.cos(w.p.yaw+1.2)]}else[p,d]=this.hold(w.p);p=[p[0],p[1],p[2]-zo];const u=clamp(w.got/.2,0,1);b.p=[0,1,2].map(i=>mix(b.p[i],p[i],u));b.d=d}
  }
}
