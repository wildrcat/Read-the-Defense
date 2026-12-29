/* The other side's possession, drawn on the grass while you watch from above. A run is a line along the turf, a pass is an arc through the air, a miss drops away, and each one starts where the last one ended.
   Nothing here is simulated. It only draws the plays the drive engine already worked out */
import * as T from 'three/webgpu';
const YD=.9144,Z=p=>(p-50)*YD,V=(x,y,z)=>new T.Vector3(x,y,z),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),rnd=(a,b=0)=>b+Math.random()*(a-b),INK={run:0xffffff,pass:0x9fc6ff,bad:0xff6a55,kick:0xffd23c};
export class Drive{
  constructor(parent){this.g=new T.Group();this.g.visible=false;parent.add(this.g);this.m={};for(const k in INK)for(const o of[0,1]){const m=new T.MeshBasicNodeMaterial({color:INK[k],transparent:true,opacity:o?.34:.96,depthWrite:false,fog:false});m.color.multiplyScalar(o?.8:1.25);this.m[k+o]=m}
    this.head=new T.Mesh(new T.SphereGeometry(.42,12,8),this.m.run0);const flat=(w,d,m)=>{const q=new T.Mesh(new T.PlaneGeometry(w,d),m);q.rotation.x=-Math.PI/2;q.position.y=.05;q.renderOrder=3;return q};this.los=flat(48.6,.34,this.m.pass1);this.fd=flat(48.6,.42,this.m.kick0);this.g.add(this.head,this.los,this.fd);
    // one of everything, so it is ready before it is needed
    this.warm=Object.values(this.m).map(m=>{const q=new T.Mesh(new T.BoxGeometry(.01,.01,.01),m);this.g.add(q);return q});this.tubes=[];this.at=V(0,0,0)}
  start(D){this.clear();let x=rnd(3,-3);this.L=D.plays.map((p,j)=>{const a=V(x,.18,Z(p.a)),k=p.k,air=k==='pass'||k==='inc'||k==='int',b=V(clamp(x+(air?rnd(19,4)*(Math.random()<.5?-1:1):k==='sack'?rnd(3,-3):rnd(7,-7)),-23,23),.18,Z(clamp(p.b,-6,106)));let c;
      if(k==='fg'||k==='miss'){a.z=Z(p.a-7);b.set(k==='fg'?rnd(1.6,-1.6):4.6*(Math.random()<.5?-1:1),7.5,Z(110));c=new T.QuadraticBezierCurve3(a,V((a.x+b.x)/2,22,(a.z+b.z)/2),b)}
      else if(k==='punt'){a.z=Z(p.a-13);b.x=rnd(12,-12);c=new T.QuadraticBezierCurve3(a,V((a.x+b.x)/2,34,(a.z+b.z)/2),b)}
      else if(air){a.z=Z(p.a-6);const d=a.distanceTo(b);if(k==='inc')b.z=a.z+rnd(22,9);c=new T.QuadraticBezierCurve3(a,V((a.x+b.x)/2,3+d*.42,(a.z+b.z)/2),b)}
      else{a.z=Z(p.a)-(k==='sack'?0:3.5);c=new T.CatmullRomCurve3([a,V(a.x+(b.x-a.x)*.55+rnd(1.5,-1.5),.18,a.z+(b.z-a.z)*.35),b])}
      if(!['inc','fg','miss','punt','int'].includes(k))x=clamp(b.x,-6.2,6.2);const ink=k==='run'?'run':k==='pass'?'pass':k==='fg'||k==='punt'?'kick':'bad';
      return{p,c,ink,end:b}});this.i=-1;this.g.visible=true;this.at.set(0,0,Z(D.plays[0]?.a??50));this.step(0,0)}
  tube(q){const n=26,s=6,g=new T.TubeGeometry(q.c,n,q.p.k==='run'||q.p.k==='sack'?.26:.19,s,false),m=new T.Mesh(g,this.m[q.ink+0]);m.renderOrder=4;m.frustumCulled=false;m.userData={n:n*s*6,ink:q.ink};g.setDrawRange(0,0);this.g.add(m);this.tubes.push(m);return m}
  /* play i, u of the way through it */
  step(i,u){const q=this.L[i];if(!q)return;if(i!==this.i){for(const t of this.tubes){t.material=this.m[t.userData.ink+1];t.geometry.setDrawRange(0,t.userData.n)}for(let j=this.i+1;j<i;j++){const t=this.tube(this.L[j]);t.geometry.setDrawRange(0,t.userData.n);t.material=this.m[this.L[j].ink+1]}this.i=i;this.now=this.tube(q);const p=q.p,k=['fg','miss','punt'].includes(p.k);this.los.position.z=Z(p.a);this.los.visible=true;this.fd.visible=!k&&p.a+p.g<100;this.fd.position.z=Z(p.a+p.g);this.head.material=this.m[q.ink+0]}
    const e=1-Math.pow(1-clamp(u,0,1),2),t=this.now;t.geometry.setDrawRange(0,Math.round(e*26)*36);q.c.getPoint(e,this.head.position);this.head.position.y+=.12;this.head.visible=u<1.02}
  /* where the camera should be looking */
  follow(dt,snap){const q=this.L?.[this.i];if(!q)return this.at;const z=clamp((this.head.position.z*.5+q.end.z*.5),-46,46),k=snap?1:1-Math.exp(-dt*2.4);this.at.z+=(z-this.at.z)*k;this.at.x+=(this.head.position.x*.25-this.at.x)*k;return this.at}
  clear(){for(const t of this.tubes){this.g.remove(t);t.geometry.dispose()}this.tubes.length=0;this.g.visible=false;this.L=null;this.now=null;this.i=-1}
}
export const said=(p,op)=>{const n=p.b-p.a,y=Math.abs(n)+(Math.abs(n)===1?' yard':' yards');return p.k==='run'?p.b>=100?'Run, touchdown':n>0?'Run for '+y:n?'Run, loses '+y:'Run, no gain':p.k==='pass'?p.b>=100?'Pass, touchdown':n>0?'Pass for '+y:'Pass, no gain':p.k==='inc'?'Incomplete':p.k==='sack'?'Sacked, loses '+y:p.k==='int'?'Intercepted':p.k==='fum'?'Fumble':p.k==='fg'?(117-p.a)+' yard field goal, good':p.k==='miss'?(117-p.a)+' yard field goal, missed':p.k==='punt'?'Punt, '+y:'Knee'};
