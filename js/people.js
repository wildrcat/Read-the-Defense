// Officials and coaches. Same skeleton and motion as the players, different clothes: seven officials who move with the play and signal it, and coaches on both sidelines.
import * as T from 'three/webgpu';
import {texture,uniform,vec3,mix as tmix,smoothstep,positionGeometry,normalView,float,clamp as tclamp} from 'three/tsl';
import {spring} from './rig.js';
import {Player,uWet,YD} from './players.js';
import {clamp,mix} from './sim.js';
export function makePeople(buf,tx,base){
  const hl=new Uint32Array(buf,0,1)[0],h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),o=4+hl;
  const lods=h.lods.map(l=>({nv:l.nv,ni:l.ni,parts:[['all',0,l.ni]],P:new Float32Array(buf,o+l.P[0],l.P[1]),N:new Int8Array(buf,o+l.N[0],l.N[1]),U:new Float32Array(buf,o+l.U[0],l.U[1]),J:new Uint8Array(buf,o+l.J[0],l.J[1]),W:new Uint8Array(buf,o+l.W[0],l.W[1]),I:new Uint16Array(buf,o+l.I[0],l.I[1])}));
  for(const l of lods)l.U2=new Float32Array(l.nv*2);
  const geo=lods.map(l=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(l.P,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(l.N),4,true));g.setAttribute('uv',new T.BufferAttribute(l.U,2));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Uint16Array(l.J),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(l.W),4,true));g.setIndex(new T.BufferAttribute(new Uint16Array(l.I),1));g.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.5);return g});
  const mat=map=>{const m=new T.MeshStandardNodeMaterial(),t=texture(map),tint=uniform(new T.Color(1,1,1)).onObjectUpdate(({object},self)=>{if(object.userData.tint)self.value.copy(object.userData.tint)}),shirt=smoothstep(.45,.85,t.a),soak=smoothstep(.9,1.5,positionGeometry.y).mul(.14).add(.16).mul(uWet);
    m.colorNode=t.rgb.mul(tmix(vec3(1),tint,shirt)).mul(float(1).sub(soak));m.roughnessNode=float(.82).sub(uWet.mul(.22));m.envMapIntensity=1.05;return m};
  const ref=mat(tx.ref),coach=mat(tx.coach);
  return{lods,A:{geo:[geo[0],geo[1],geo[1]],bare:[geo[0],geo[1]],mats:{ref,coach},shadowMat:base.shadowMat,get lodD(){return base.lodD}},ref,coach}}
export const RED=new T.Color(.095,.008,.016),NAVY=new T.Color(.50,.11,.010);
/* where each official starts, in yards from the ball, and how he covers the play */
const CREW=[
 {n:'referee',x:7.5,y:-13.5},{n:'umpire',x:-7,y:-11},{n:'down judge',x:27.6,y:0,side:1},{n:'line judge',x:-27.6,y:0,side:-1},{n:'field judge',x:-27.4,y:21,side:-1,deep:1},{n:'side judge',x:27.4,y:21,side:1,deep:1},{n:'back judge',x:3,y:27,deep:1}];
export class Crew{
  constructor(P,scene,n){this.all=[];this.refs=[];this.hc=[];const mk=(k,i)=>{const p=new Player(P.A,scene,k,'REF',10+i,30+i);p.isStaff=true;this.all.push(p);return p};
    CREW.slice(0,n).forEach((c,i)=>{const p=mk('ref',i);this.refs.push({p,c,x:c.x,y:c.y,vx:0,vy:0,sig:0})});
    for(const[s,t]of[[-1,RED],[1,NAVY]]){const p=mk('coach',10+s);p.lod[0].userData.tint=t;this.hc.push({p,s,x:s*28.6,y:-3,vx:0,vy:0,ph:Math.random()*9})}}
  place(){for(const r of this.refs){r.x=r.c.x;r.y=r.c.y;r.vx=r.vy=0;r.sig=0;r.p.place(r.x*YD,-r.y*YD,Math.atan2(-r.x,r.y))}for(const h of this.hc){h.x=h.s*28.6;h.y=-3+(Math.random()-.5)*5;h.p.place(h.x*YD,-h.y*YD,-h.s*Math.PI/2)}}
  /* P: the play, G: the game, ball: world position of the ball */
  update(dt,S,ball,endT,cam){const P=S.P,m=S.mode,done=m==='done',live=m==='live'||m==='air'||m==='run'||m==='ret'||m==='loose',fgk=P.k&&P.k.type==='fg',f=done||m==='run'?(P.car||(P.kind==='pick'&&P.pk)||(P.kind==='sack'||P.kind==='rush'?P.qb:null)||P.ball?.to||P.qb):P.scr?P.qb:m==='air'?P.ball.to:m==='ret'?P.ret:m==='loose'?S.lb:null,EL=109.6-P.yl;
    const deep=Math.max(...P.rec.map(r=>r.y)),good=P.kind==='catch'||P.kind==='td'||P.kind==='rush';let k=0;const near=done?[...this.refs].sort((a,b)=>Math.hypot(a.x-f.x,a.y-f.y)-Math.hypot(b.x-f.x,b.y-f.y)):[];
    for(const r of this.refs){if(r.p.rag||r.p.rise){if(r.p.rag){r.x=r.p.rag.x[0]/YD;r.y=-r.p.rag.x[2]/YD;r.vx=r.vy=0}r.p.update(dt,{x:r.x*YD,z:-r.y*YD,stance:'stand',look:ball});continue}const c=r.c;let tx=c.x,ty=c.y,sp=5;
      if(live){if(c.deep){ty=Math.max(c.y,deep+(c.side?2:6));if(f)ty=Math.max(ty,f.y+(c.side?-1:5));sp=7.6}else if(c.side){ty=f?clamp(f.y-3,0,40):clamp(P.t*2-2,0,5);sp=6.8}else{const q=P.qb;tx=q.x+c.x;ty=Math.min(c.y,q.y-4.5);if(f&&f.y>2){ty=mix(ty,f.y-12,.6)}sp=5.4}}
      if(done){const i=near.indexOf(r),dx=f.x-r.x,dy=f.y-r.y,D=Math.hypot(dx,dy)||1,ring=i<2?3.1:i<4?6:12;if(D>ring){tx=f.x-dx/D*ring;ty=f.y-dy/D*ring}else{tx=r.x;ty=r.y}sp=i<2?6.2:4}
      if(fgk&&c.deep&&c.side){tx=c.side*3.6;ty=EL}
      ty=Math.min(ty,EL);const lim=c.side?27.4:25;tx=clamp(tx,-Math.max(27.6,lim),Math.max(27.6,lim));
      const dx=tx-r.x,dy=ty-r.y,D=Math.hypot(dx,dy),v=Math.min(sp,D*2.6),ax=(D>.05?dx/D*v:0)-r.vx,ay=(D>.05?dy/D*v:0)-r.vy,a=Math.hypot(ax,ay),l=9*dt,q=a>l?l/a:1;r.vx+=ax*q;r.vy+=ay*q;r.x+=r.vx*dt;r.y+=r.vy*dt;
      // officials get out of the way: they step off the path of anyone running at them
      for(const o of[P.car,P.scr||done?P.qb:null,P.tk,cam,...(m==='run'?P.def:[])]){if(!o)continue;const ex=r.x-o.x,ey=r.y-o.y,e=Math.hypot(ex,ey)||1,R0=o===cam?3.6:o===P.car||o===P.qb?2.5:1.5;if(e<R0){const p=(R0-e)*Math.min(1,dt*7),sx=c.side&&Math.abs(o.x)>19?c.side:Math.sign(ex)||1;r.x+=(ex/e*.4+sx*.6)*p;r.y+=ey/e*.4*p;r.vx+=sx*p*3}}r.x=clamp(r.x,-30.5,30.5);
      const x=r.x*YD,z=-r.y*YD,s=Math.hypot(r.vx,r.vy),A={x,z,stance:m==='pre'&&!c.side&&c.deep?'knees':s<.4&&m==='pre'&&c.deep?'knees':'stand',look:done?[f.x*YD,1,-f.y*YD]:live?ball:[0,1,0],face:s>3.2?undefined:Math.atan2((done?f.x*YD:ball[0])-x,(done?-f.y*YD:ball[2])-z),turn:6};
      // signals
      let want=0;if(done&&endT>.45){const i=near.indexOf(r);if(P.kind==='td'&&i<4||fgk&&P.made&&c.deep&&c.side)want=1;else if(fgk&&!P.made&&c.deep&&c.side&&endT<2.6)want=2;else if((P.kind==='inc'||P.kind==='tip'||P.kind==='away')&&i<3&&endT<2.6)want=2;else if(good&&P.lvUp&&P.kind!=='td'&&i===0)want=3;else if((P.kind==='sack'||P.kind==='catch'||P.kind==='rush')&&i===1&&endT<2.2)want=4}
      const g=r.S||(r.S={}),w1=spring(g,'a',want===1?1:0,7,dt),w2=spring(g,'b',want===2?1:0,8,dt),w3=spring(g,'c',want===3?1:0,7,dt),w4=spring(g,'d',want===4?1:0,7,dt),t=r.p.t;
      if(w1+w2+w3+w4>.01)A.after=(B,loc,arm)=>{const H=B.k,put=(l,v,gx,w,py)=>{const q=loc([v[0],v[1]*H,v[2]]);arm(l,q[0],q[1],q[2],gx,w,py)};if(w1>.01){put('Larm',[.20,2.08,.03],1,w1,0);put('Rarm',[-.20,2.08,.03],-1,w1,0)}if(w2>.01){const s=Math.sin(t*7.5);put('Larm',[.16+.34*s,1.17,.42-.1*Math.abs(s)],.7,w2);put('Rarm',[-.16-.34*s,1.13,.42-.1*Math.abs(s)],-.7,w2)}
        if(w3>.01){const yw=Math.PI-r.p.yaw,vx=Math.sin(yw),vz=Math.cos(yw);put('Rarm',[-.22+vx*.55,1.46,.05+vz*.55],-.3,w3,-.6)}if(w4>.01)put('Rarm',[-.17,2.05,.10],-1,w4,0)};
      r.p.update(dt,A)}
    for(const h of this.hc){if(h.p.rag||h.p.rise){if(h.p.rag){h.x=h.p.rag.x[0]/YD;h.y=-h.p.rag.x[2]/YD;h.vy=0}h.p.update(dt,{x:h.x*YD,z:-h.y*YD,stance:'stand',look:ball});continue}h.x+=(h.s*28.6-h.x)*Math.min(1,dt*1.2);h.ph+=dt;const by=f?clamp(f.y,-12,45):-2+Math.sin(h.ph*.21)*4,D=by-h.y,sp=live||done?5.2:1.3,v=clamp(D*1.2,-sp,sp)*(Math.abs(D)<.5?.0:1),a=clamp(v-h.vy,-5*dt,5*dt);h.vy+=a;h.y+=h.vy*dt;const x=h.x*YD,z=-h.y*YD,s=Math.abs(h.vy),win=done&&endT>.7&&(h.s<0?P.kind==='td'||P.lvUp:P.kind==='pick'||P.kind==='sack');
      const g=h.S||(h.S={}),cl=spring(g,'c',win?1:0,6,dt),pt=spring(g,'p',!win&&live&&h.s<0?1:0,3,dt),t=h.p.t;h.p.update(dt,{x,z,stance:win||live?'stand':'hips',look:live||done?ball:[0,1.2,z],face:s>1.6?undefined:Math.atan2(-h.s,done||live?(ball[2]-z)*.06:0),turn:5,after:cl>.01||pt>.01?(B,loc,arm)=>{const c=Math.abs(Math.sin(t*9)),put=(l,v,gx,w)=>{const q=loc(v);arm(l,q[0],q[1],q[2],gx,w)};if(cl>.01){put('Larm',[.05+.10*c,1.22,.42],.8,cl);put('Rarm',[-.05-.10*c,1.20,.42],-.8,cl)}else{put('Rarm',[-.10,1.52,.17],-.8,pt)}}:undefined})}}
}
