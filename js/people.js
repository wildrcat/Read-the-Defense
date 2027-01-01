// Officials and coaches. Same skeleton and motion as the players, different clothes: seven officials who move with the play and signal it, and coaches on both sidelines.
import * as T from 'three/webgpu';
import {texture,uniform,vec3,mix as tmix,smoothstep,positionGeometry,normalView,float,clamp as tclamp} from 'three/tsl';
import {spring} from './rig.js';
import {Player,uWet,YD,fuzz} from './players.js';
import {clamp,mix} from './sim.js';
export function makePeople(buf,tx,base){
  const hl=new Uint32Array(buf,0,1)[0],h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),o=4+hl;
  const lods=h.lods.map(l=>({nv:l.nv,ni:l.ni,parts:[['all',0,l.ni]],P:new Float32Array(buf,o+l.P[0],l.P[1]),N:new Int8Array(buf,o+l.N[0],l.N[1]),U:new Float32Array(buf,o+l.U[0],l.U[1]),J:new Uint8Array(buf,o+l.J[0],l.J[1]),W:new Uint8Array(buf,o+l.W[0],l.W[1]),I:new Uint16Array(buf,o+l.I[0],l.I[1])}));
  for(const l of lods)l.U2=new Float32Array(l.nv*2);
  const geo=lods.map(l=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(l.P,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(l.N),4,true));g.setAttribute('uv',new T.BufferAttribute(l.U,2));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Uint16Array(l.J),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(l.W),4,true));g.setIndex(new T.BufferAttribute(new Uint16Array(l.I),1));g.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.5);return g});
  const mat=map=>{const m=new T.MeshStandardNodeMaterial(),t=texture(map),tint=uniform(new T.Color(1,1,1)).onObjectUpdate(({object},self)=>{if(object.userData.tint)self.value.copy(object.userData.tint)}),shirt=smoothstep(.45,.85,t.a),soak=smoothstep(.9,1.5,positionGeometry.y).mul(.14).add(.16).mul(uWet);
    m.colorNode=t.rgb.mul(tmix(vec3(1),tint,shirt)).mul(float(1).sub(soak));m.roughnessNode=float(.82).sub(uWet.mul(.22));if(base.rich)m.colorNode=fuzz(m.colorNode,shirt);m.envMapIntensity=1.05;return m};
  const ref=mat(tx.ref),coach=mat(tx.coach);
  return{lods,A:{geo:[geo[0],geo[1],geo[1]],bare:[geo[0],geo[1]],mats:{ref,coach},shadowMat:base.shadowMat,get lodD(){return base.lodD}},ref,coach}}
export const RED=new T.Color(.095,.008,.016),NAVY=new T.Color(.50,.11,.010);
/* where each official starts, in yards from the ball, and how he covers the play */
const FLAG={false:5,off:6,hold:7,pass:8,rough:10};
const CREW=[
 {n:'referee',x:7.5,y:-13.5},{n:'umpire',x:-7,y:-11},{n:'down judge',x:27.6,y:0,side:1},{n:'line judge',x:-27.6,y:0,side:-1},{n:'field judge',x:-27.4,y:21,side:-1,deep:1},{n:'side judge',x:27.4,y:21,side:1,deep:1},{n:'back judge',x:3,y:27,deep:1}];
export class Crew{
  constructor(P,scene,n){this.all=[];this.refs=[];this.hc=[];const mk=(k,i)=>{const p=new Player(P.A,scene,k,'REF',10+i,30+i);p.isStaff=true;this.all.push(p);return p};
    CREW.slice(0,n).forEach((c,i)=>{const p=mk('ref',i);this.refs.push({p,c,x:c.x,y:c.y,vx:0,vy:0,sig:0})});
    for(const[s,t]of[[-1,RED],[1,NAVY]]){const p=mk('coach',10+s);p.lod[0].userData.tint=t;this.hc.push({p,s,x:s*28.6,y:-3,vx:0,vy:0,ph:Math.random()*9})}}
  place(){for(const r of this.refs){r.dz=null;r.x=r.c.x;r.y=r.c.y;r.vx=r.vy=0;r.sig=0;r.p.place(r.x*YD,-r.y*YD,Math.atan2(-r.x,r.y))}for(const h of this.hc){h.x=h.s*28.6;h.y=-3+(Math.random()-.5)*5;h.p.place(h.x*YD,-h.y*YD,-h.s*Math.PI/2)}}
  /* arms. 1 score, 2 no good, 3 first down, 4 here, then the fouls: 5 false start, 6 offside, 7 holding, 8 interference, 9 timeout, 10 roughing */
  signal(r,A,want,dt){const g=r.S||(r.S={}),w1=spring(g,'a',want===1?1:0,7,dt),w2=spring(g,'b',want===2?1:0,8,dt),w3=spring(g,'c',want===3?1:0,7,dt),w4=spring(g,'d',want===4?1:0,7,dt),t=r.p.t;
      if(w1+w2+w3+w4>.01)A.after=(B,loc,arm)=>{const H=B.k,put=(l,v,gx,w,py)=>{const q=loc([v[0],v[1]*H,v[2]]);arm(l,q[0],q[1],q[2],gx,w,py)};if(w1>.01){put('Larm',[.20,2.08,.03],1,w1,0);put('Rarm',[-.20,2.08,.03],-1,w1,0)}if(w2>.01){const s=Math.sin(t*7.5);put('Larm',[.16+.34*s,1.17,.42-.1*Math.abs(s)],.7,w2);put('Rarm',[-.16-.34*s,1.13,.42-.1*Math.abs(s)],-.7,w2)}
        if(w3>.01){const yw=(this.fwd??Math.PI)-r.p.yaw,vx=Math.sin(yw),vz=Math.cos(yw);put('Rarm',[-.22+vx*.55,1.46,.05+vz*.55],-.3,w3,-.6)}if(w4>.01)put('Rarm',[-.17,2.05,.10],-1,w4,0)};
    for(const n of[5,6,7,8,9,10]){const w=spring(g,'s'+n,want===n?1:0,7,dt);if(w<.01)continue;const f=A.after;A.after=(B,loc,arm)=>{f?.(B,loc,arm);const H=B.k,put=(l,x,y,z,gx,py)=>{const q=loc([x,y*H,z]);arm(l,q[0],q[1],q[2],gx,w,py)};
      if(n===5){/* forearms turning round each other */const a=t*9;put('Larm',.04,1.24+Math.sin(a)*.09,.34+Math.cos(a)*.09,.8);put('Rarm',-.04,1.24-Math.sin(a)*.09,.34-Math.cos(a)*.09,-.8)}
      else if(n===6){/* hands on the hips */put('Larm',.23,1.02,.04,1);put('Rarm',-.23,1.02,.04,-1)}
      else if(n===7){/* a fist, and the other hand round that wrist */put('Larm',.06,1.42,.36,.7);put('Rarm',.05,1.20,.35,-.8)}
      else if(n===8){/* both palms pushed away from him */const u=.5+.5*Math.sin(t*6);put('Larm',.16,1.36,.28+u*.30,.6);put('Rarm',-.16,1.36,.28+u*.30,-.6)}
      else if(n===9){/* crossed over his head, again and again */const u=Math.sin(t*7)*.34;put('Larm',.02+u,1.98,.12,.8,0);put('Rarm',-.02-u,1.98,.12,-.8,0)}
      else{/* one wrist struck above the head */const u=Math.max(0,Math.sin(t*6))*.16;put('Larm',.05,1.95,.14,.7,0);put('Rarm',-.05,2.02+u,.14,-.7,0)}}}}
  /* the other side has the ball and goes the other way: the same seven, turned round. z: the ball, in stadium metres */
  theirs(dt,c,zo,ball,snap){this.fwd=0;const live=c.ph==='live',over=c.ph==='over';if(this.timeT>0)this.timeT-=dt;this.refs.forEach((r,i)=>{const k=r.c,bz=ball[2]-zo,far=over||live?bz:c.z;let x=k.x*YD,z=(k.deep?Math.max(c.z+k.y*YD,live||over?bz+3:-99):k.side?live||over?mix(c.z,bz,.9):c.z:Math.min(c.z+k.y*YD,live||over?bz-6:99));z=clamp(z,-55,55.5);if(c.kick==='fg'&&k.deep&&k.side){x=k.side*3.4;z=55.4}
      if(snap||r.dz==null){r.dz=z;r.dx=x;r.dv=[0,0];r.p.place(x,z+zo,Math.atan2(-x,c.z-z))}const dx=x-r.dx,dz=z-r.dz,D=Math.hypot(dx,dz),v=Math.min(6.4,D*2),ax=(D>.05?dx/D*v:0)-r.dv[0],az=(D>.05?dz/D*v:0)-r.dv[1],q=Math.hypot(ax,az),m=q>9*dt?9*dt/q:1;r.dv[0]+=ax*m;r.dv[1]+=az*m;r.dx+=r.dv[0]*dt;r.dz+=r.dv[1]*dt;
      const A={x:r.dx,z:r.dz+zo,stance:!live&&!over&&k.deep?'knees':'stand',look:ball,face:Math.hypot(...r.dv)>3?undefined:Math.atan2(ball[0]-r.dx,ball[2]-zo-r.dz),turn:6},s=over&&c.e>.4&&c.e<2.6?c.sig:0;this.signal(r,A,s===1&&(c.kick?k.deep&&k.side:i<4)||s===2&&(c.kick?k.deep&&k.side:i<3)||s===3&&i===0||s===4&&i===2?s:0,dt);r.p.update(dt,A)})}
  /* P: the play, G: the game, ball: world position of the ball */
  update(dt,S,ball,endT,cam){this.fwd=Math.PI;if(this.timeT>0)this.timeT-=dt;const P=S.P,m=S.mode,done=m==='done',live=m==='live'||m==='air'||m==='run'||m==='ret'||m==='loose',fgk=P.k&&P.k.type==='fg',f=done||m==='run'?(P.car||(P.kind==='pick'&&P.pk)||(P.kind==='sack'||P.kind==='rush'?P.qb:null)||P.ball?.to||P.qb):P.scr?P.qb:m==='air'?P.ball.to:m==='ret'?P.ret:m==='loose'?S.lb:null,EL=109.6-P.yl;
    const deep=Math.max(...P.rec.map(r=>r.y)),good=P.kind==='catch'||P.kind==='td'||P.kind==='rush';let k=0;const near=done?[...this.refs].sort((a,b)=>Math.hypot(a.x-f.x,a.y-f.y)-Math.hypot(b.x-f.x,b.y-f.y)):[];
    for(const r of this.refs){if(r.p.rag||r.p.rise){if(r.p.rag){r.x=r.p.rag.x[0]/YD;r.y=-r.p.rag.x[2]/YD;r.vx=r.vy=0}r.p.update(dt,{x:r.x*YD,z:-r.y*YD,stance:'stand',look:ball});continue}const c=r.c;let tx=c.x,ty=c.y,sp=5;
      if(live){if(c.deep){ty=Math.max(c.y,deep+(c.side?2:6));if(f)ty=Math.max(ty,f.y+(c.side?-1:5));sp=7.6}else if(c.side){ty=f?clamp(f.y-3,0,40):clamp(P.t*2-2,0,5);sp=6.8}else{const q=P.qb;tx=q.x+c.x;ty=Math.min(c.y,q.y-4.5);if(f&&f.y>2){ty=mix(ty,f.y-12,.6)}sp=5.4}}
      if(done){const i=near.indexOf(r),dx=f.x-r.x,dy=f.y-r.y,D=Math.hypot(dx,dy)||1,ring=i<2?3.1:i<4?6:12;if(D>ring){tx=f.x-dx/D*ring;ty=f.y-dy/D*ring}else{tx=r.x;ty=r.y}sp=i<2?6.2:4}
      if(fgk&&c.deep&&c.side){tx=c.side*3.6;ty=EL}/* the referee walks out in front of you to give the call */if(done&&P.kind==='flag'&&r===this.refs[0]){tx=P.qb.x+1.5;ty=P.qb.y+3.0;sp=7.6;r.cl=Math.hypot(tx-r.x,ty-r.y)<1.6?(r.cl||0)+dt:0}else r.cl=0;
      ty=Math.min(ty,EL);const lim=c.side?27.4:25;tx=clamp(tx,-Math.max(27.6,lim),Math.max(27.6,lim));
      const dx=tx-r.x,dy=ty-r.y,D=Math.hypot(dx,dy),v=Math.min(sp,D*2.6),ax=(D>.05?dx/D*v:0)-r.vx,ay=(D>.05?dy/D*v:0)-r.vy,a=Math.hypot(ax,ay),l=9*dt,q=a>l?l/a:1;r.vx+=ax*q;r.vy+=ay*q;r.x+=r.vx*dt;r.y+=r.vy*dt;
      // officials get out of the way: they step off the path of anyone running at them
      for(const o of[P.car,P.scr||done?P.qb:null,P.tk,cam,...(m==='run'?P.def:[])]){if(!o)continue;const ex=r.x-o.x,ey=r.y-o.y,e=Math.hypot(ex,ey)||1,R0=o===cam?3.6:o===P.car||o===P.qb?2.5:1.5;if(e<R0){const p=(R0-e)*Math.min(1,dt*7),sx=c.side&&Math.abs(o.x)>19?c.side:Math.sign(ex)||1;r.x+=(ex/e*.4+sx*.6)*p;r.y+=ey/e*.4*p;r.vx+=sx*p*3}}r.x=clamp(r.x,-30.5,30.5);
      const x=r.x*YD,z=-r.y*YD,s=Math.hypot(r.vx,r.vy),A={x,z,stance:m==='pre'&&!c.side&&c.deep?'knees':s<.4&&m==='pre'&&c.deep?'knees':'stand',look:done?[f.x*YD,1,-f.y*YD]:live?ball:[0,1,0],face:s>3.2?undefined:Math.atan2((done?f.x*YD:ball[0])-x,(done?-f.y*YD:ball[2])-z),turn:6};
      // signals
      let want=0;if(done&&endT>.45){const i=near.indexOf(r);if(P.kind==='td'&&i<4||fgk&&P.made&&c.deep&&c.side)want=1;else if(fgk&&!P.made&&c.deep&&c.side&&endT<2.6)want=2;else if((P.kind==='inc'||P.kind==='tip'||P.kind==='away')&&i<3&&endT<2.6)want=2;else if(good&&P.lvUp&&P.kind!=='td'&&i===0)want=3;else if((P.kind==='sack'||P.kind==='catch'||P.kind==='rush')&&i===1&&endT<2.2)want=4}
      if(P.kind==='flag'&&done)want=0;if(this.timeT>0&&r===this.refs[0])want=9;if(done&&P.kind==='flag'&&P.foul&&r===this.refs[0]&&r.cl>.1&&r.cl<3){want=FLAG[P.foul.k]||0;A.face=Math.atan2(P.qb.x-r.x,r.y-P.qb.y)}
      this.signal(r,A,want,dt);
      r.p.update(dt,A)}
    for(const h of this.hc){if(h.p.rag||h.p.rise){if(h.p.rag){h.x=h.p.rag.x[0]/YD;h.y=-h.p.rag.x[2]/YD;h.vy=0}h.p.update(dt,{x:h.x*YD,z:-h.y*YD,stance:'stand',look:ball});continue}h.x+=(h.s*28.6-h.x)*Math.min(1,dt*1.2);h.ph+=dt;const by=f?clamp(f.y,-12,45):-2+Math.sin(h.ph*.21)*4,D=by-h.y,sp=live||done?5.2:1.3,v=clamp(D*1.2,-sp,sp)*(Math.abs(D)<.5?.0:1),a=clamp(v-h.vy,-5*dt,5*dt);h.vy+=a;h.y+=h.vy*dt;const x=h.x*YD,z=-h.y*YD,s=Math.abs(h.vy),win=done&&endT>.7&&(h.s<0?P.kind==='td'||P.lvUp:P.kind==='pick'||P.kind==='sack');
      const g=h.S||(h.S={}),cl=spring(g,'c',win?1:0,6,dt),pt=spring(g,'p',!win&&live&&h.s<0?1:0,3,dt),t=h.p.t;h.p.update(dt,{x,z,stance:win||live?'stand':'hips',look:live||done?ball:[0,1.2,z],face:s>1.6?undefined:Math.atan2(-h.s,done||live?(ball[2]-z)*.06:0),turn:5,after:cl>.01||pt>.01?(B,loc,arm)=>{const c=Math.abs(Math.sin(t*9)),put=(l,v,gx,w)=>{const q=loc(v);arm(l,q[0],q[1],q[2],gx,w)};if(cl>.01){put('Larm',[.05+.10*c,1.22,.42],.8,cl);put('Rarm',[-.05-.10*c,1.20,.42],-.8,cl)}else{put('Rarm',[-.10,1.52,.17],-.8,pt)}}:undefined})}}
}
