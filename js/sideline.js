// Everyone who is not playing: both teams, coaches, medics, security, photographers, television crews and guests.
// Twelve scanned people and the players' own bodies, posed once, dressed differently and merged into a few large meshes so a phone can draw hundreds of them.
import {VN} from './venue.js';
import * as T from 'three/webgpu';
import {Fn,texture,uv,vec2,vec3,vec4,float,mix as tmix,smoothstep,positionGeometry,uniform,attribute,length,max,sin,clamp as tclamp,time,dot,step as tstep,varying} from 'three/tsl';
import {R,Body,POSE,author} from './rig.js';
import {YD,uWet} from './players.js';
let sd=11;const rn=(a=1,b=0)=>{sd=(sd*48271)%2147483647;return b+sd/2147483647*(a-b)},pick=a=>a[Math.floor(rn()*a.length)];
/* the point people move away from (x, z in stadium metres, strength), and how excited each bench is */
export const push=uniform(new T.Vector3(0,0,0)),cheer=uniform(new T.Vector2(0,0));
export const shove=(x,z)=>{const q=push.value;if(q.z<=0)return[0,0];const dx=x-q.x,dz=z-q.y,l=Math.max(.05,Math.hypot(dx,dz)),t=Math.min(1,Math.max(0,(2.6-l)/1.9)),k=t*t*(3-2*t)*q.z*.72;return[dx/l*k,dz/l*k]};
const move=()=>{const B=attribute('base','vec4'),p=positionGeometry,h=tclamp(p.y.div(1.7),0,1.1),r=B.xy.sub(push.xy),l=max(length(r),.05),k=smoothstep(2.6,.7,l).mul(push.z),o=r.div(l).mul(k).mul(h.mul(.75).add(.35)),ph=B.z.fract().mul(6.283),
  ex=tstep(.5,B.w).mul(tstep(B.w,1.5)).mul(cheer.x).add(tstep(1.5,B.w).mul(cheer.y)),j=max(0,sin(time.mul(B.z.fract().mul(1.5).add(6.4)).add(ph))).mul(ex).mul(.19),sw=sin(time.mul(B.z.fract().mul(.5).add(.55)).add(ph)).mul(h.mul(h)).mul(tstep(0,B.w));
  return vec3(p.x.add(o.x).add(sw.mul(.018)),p.y.add(j).add(h.mul(sin(time.mul(1.7).add(ph))).mul(.003)),p.z.add(o.y).add(sw.mul(.012)))};
function poses(){if(POSE.s_cam)return;const A=(n,s)=>author(n,s);
  A('s_cross',{h:.885,lean:.03,fL:[.16,0,.04],fR:[-.17,0,-.03],hL:[-.12,1.19,.23],hR:[.12,1.23,.25],el:[.9,-.8,.1],curl:.7});
  A('s_clip',{h:.885,lean:.10,head:.30,fL:[.15,0,.06],fR:[-.16,0,-.05],hL:[.07,1.10,.33],hR:[-.09,1.17,.30],el:[.8,-1,-.2],curl:.6});
  A('s_radio',{h:.885,lean:.05,fL:[.17,0,.06],fR:[-.15,0,-.06],hL:[.23,1.02,.04],hR:[-.115,1.60,.07],el:[1,-.7,.1],curl:.8});
  A('s_guard',{h:.89,lean:.0,head:0,fL:[.18,0,.0],fR:[-.18,0,.0],hL:[.035,.93,.20],hR:[-.035,.95,.21],el:[.9,-.4,-.3],curl:.6});
  A('s_clap',{h:.88,lean:.12,head:.05,fL:[.17,0,.10],fR:[-.17,0,-.08],hL:[.05,1.24,.36],hR:[-.05,1.22,.36],el:[.9,-.7,-.1],curl:.15});
  A('s_up',{h:.885,lean:-.02,head:-.1,fL:[.18,0,.05],fR:[-.18,0,-.05],hL:[.30,2.02,.08],hR:[-.30,2.05,.06],el:[1,.1,-.2],curl:.6});
  A('s_point',{h:.87,lean:.14,head:.05,fL:[.16,0,.20],fR:[-.18,0,-.16],hL:[.25,1.0,.06],hR:[-.24,1.50,.60],el:[.8,-.7,-.2],curl:.5});
  A('s_cam',{h:.86,lean:.13,head:.05,fL:[.16,0,.20],fR:[-.18,0,-.18],hL:[.055,1.50,.44],hR:[-.085,1.55,.17],el:[.7,-1.1,.0],curl:.8});
  A('s_kcam',{h:.50,lean:.16,head:.08,fL:[.17,0,.34],fR:[-.12,0,-.34,.10],hL:[.055,1.10,.46],hR:[-.085,1.15,.19],el:[.7,-1.1,.0],curl:.8,knee:.25});
  A('s_kneel',{h:.50,lean:.22,head:.15,fL:[.17,0,.34],fR:[-.12,0,-.34,.10],hL:[.18,.62,.36],hR:[-.20,.66,.18],curl:.5,knee:.25});
  A('s_tv',{h:.87,lean:.05,head:.0,fL:[.18,0,.18],fR:[-.18,0,-.14],hL:[.02,1.50,.34],hR:[-.21,1.52,.30],el:[.8,-1.1,.0],curl:.8});
  A('s_op',{h:.87,lean:.12,head:.08,fL:[.17,0,.14],fR:[-.18,0,-.14],hL:[.24,1.22,.40],hR:[-.24,1.22,.40],el:[.8,-.9,-.1],curl:.8});
  A('s_dish',{h:.87,lean:.10,head:.02,fL:[.18,0,.14],fR:[-.18,0,-.12],hL:[.16,1.22,.40],hR:[-.16,1.22,.40],el:[.8,-.9,-.1],curl:.8});
  A('s_sit',{h:.52,lean:.34,head:.20,fL:[.19,0,.42],fR:[-.18,0,.38],hL:[.21,.62,.32],hR:[-.21,.62,.30],curl:.4,knee:.25});
  A('s_sit2',{h:.52,lean:.80,head:.55,fL:[.21,0,.42],fR:[-.20,0,.40],hL:[.06,.62,.50],hR:[-.05,.60,.50],el:[.9,-.2,.1],curl:.6,knee:.3});
  A('s_sit3',{h:.52,lean:.02,head:-.05,fL:[.24,0,.50],fR:[-.18,0,.36],hL:[.30,.60,.10],hR:[-.07,1.10,.26],curl:.5,knee:.2})}
/* one posed body as plain arrays */
const cache=new Map();
function bake(l,key,pose,k,parts,fat=0){const id=key+pose+k+(parts||'')+fat;if(cache.has(id))return cache.get(id);const b=new Body();b.pose=POSE[pose];b.k=k;if(fat)b.thick=Object.keys(R.ix).map(n=>/Spine|Pelvis|Clav|Arm|arm|Thigh|Calf|Neck/.test(n)?1+fat:1);b.fk();const M=new Float32Array(R.n*16);b.matrices(M);const n=l.nv,P=new Float32Array(n*3),N=new Float32Array(n*3),hd=R.ix.Head;let top=-9,hx=0,hz=0,hn=0;
  for(let i=0;i<n;i++){let x=0,y=0,z=0,u=0,v=0,w=0,hw=0;const a=l.P[i*3],c=l.P[i*3+1],d=l.P[i*3+2],p=l.N[i*l.ns]/127,q=l.N[i*l.ns+1]/127,r=l.N[i*l.ns+2]/127;for(let j=0;j<4;j++){const W=l.W[i*4+j]/255;if(!W)continue;const B=l.J[i*4+j],e=B*16;if(B===hd)hw+=W;x+=W*(M[e]*a+M[e+4]*c+M[e+8]*d+M[e+12]);y+=W*(M[e+1]*a+M[e+5]*c+M[e+9]*d+M[e+13]);z+=W*(M[e+2]*a+M[e+6]*c+M[e+10]*d+M[e+14]);u+=W*(M[e]*p+M[e+4]*q+M[e+8]*r);v+=W*(M[e+1]*p+M[e+5]*q+M[e+9]*r);w+=W*(M[e+2]*p+M[e+6]*q+M[e+10]*r)}P[i*3]=x;P[i*3+1]=y;P[i*3+2]=z;N[i*3]=u;N[i*3+1]=v;N[i*3+2]=w;if(hw>.8){if(y>top)top=y;hx+=x;hz+=z;hn++}}
  let I=l.I;if(l.parts){const o=[];for(const[pn,s,c]of l.parts)if(!parts||parts.includes(pn))for(let i=s;i<s+c;i++)o.push(l.I[i]);I=o;}
  // only the vertices that are used
  const map=new Int32Array(n).fill(-1),use=[],J=new Uint16Array(I.length);for(let i=0;i<I.length;i++){const v=I[i];if(map[v]<0){map[v]=use.length;use.push(v)}J[i]=map[v]}
  const o={P,N,I:J,use,top,hx:hx/Math.max(1,hn),hz:hz/Math.max(1,hn),b};cache.set(id,o);return o}
/* growing arrays for one merged mesh */
class Buf{constructor(sz){this.v=[];this.i=[];this.n=0;this.sz=sz;this.marks=[0];this.who=[]}mark(p){this.marks.push(this.i.length);this.who[this.marks.length-1]=p}}
export class Sideline{
  constructor(buf,tx,assets,tones){poses();this.group=new T.Group();this.people=[];this.meshes=[];
    const hl=new Uint32Array(buf,0,1)[0],h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),o=4+hl;this.white=h.white;
    this.cast=h.cast.map(c=>({nv:c.nv,ni:c.ni,f:c.f,gain:1/Math.pow(c.g,2.2),ns:3,P:Float32Array.from(new Int16Array(buf.slice(o+c.P[0],o+c.P[0]+c.P[1]*2)),x=>x/12000),N:new Int8Array(buf,o+c.N[0],c.N[1]),U:new Uint16Array(buf.slice(o+c.U[0],o+c.U[0]+c.U[1]*2)),J:new Uint8Array(buf,o+c.J[0],c.J[1]),W:new Uint8Array(buf,o+c.W[0],c.W[1]),I:new Uint16Array(buf.slice(o+c.I[0],o+c.I[0]+c.I[1]*2))}));
    this.tones=tones;this.pl=this.playerLod();this.chunks=new Map();this.blob=[];this.place();
    assets.bench.off.positionNode=move();assets.bench.def.positionNode=move();const civ=this.civMat(tx.side);for(const[k,c]of this.chunks){if(c.a.n)this.build(c.a,civ,0);if(c.off.n)this.build(c.off,assets.bench.off,1);if(c.def.n)this.build(c.def,assets.bench.def,1)}this.blobs();this.chunks=null;cache.clear()}
  /* the far version of a player, with a light version of the face mask added back */
  playerLod(){const l=R.lods[2],m=R.lods[1],pt=m.parts.find(p=>p[0]==='mask'),cell=.017,key=new Map(),src=[],I=[];const id=v=>{const k=[0,1,2].map(a=>Math.round(m.P[v*3+a]/cell)).join();if(!key.has(k)){key.set(k,src.length);src.push(v)}return key.get(k)};for(let i=pt[1];i<pt[1]+pt[2];i+=3){const a=id(m.I[i]),b=id(m.I[i+1]),c=id(m.I[i+2]);if(a!==b&&b!==c&&a!==c)I.push(a,b,c)}
    const n0=l.nv,n=n0+src.length,cat=(k,s,C)=>{const o=new C(n*s);o.set(l[k].subarray(0,n0*s));src.forEach((v,i)=>{for(let j=0;j<s;j++)o[(n0+i)*s+j]=m[k][v*s+j]});return o},L={nv:n,ns:4,P:cat('P',3,Float32Array),N:cat('N',4,Int8Array),U:cat('U',2,Float32Array),U2:cat('U2',2,Float32Array),J:cat('J',4,Uint8Array),W:cat('W',4,Uint8Array),parts:[...l.parts,['mask',l.I.length,I.length]]};L.I=new Uint16Array(l.I.length+I.length);L.I.set(l.I);I.forEach((v,i)=>L.I[l.I.length+i]=v+n0);return L}
  civMat(map){const m=new T.MeshStandardNodeMaterial(),t=texture(map),k=attribute('tint','vec4'),g=attribute('base','vec4').z.floor().div(50),msk=smoothstep(.35,.85,t.a),lum=dot(t.rgb,vec3(.33,.34,.33));m.positionNode=move();const y=positionGeometry.y;m.colorNode=tmix(t.rgb,vec3(lum).mul(g).mul(k.rgb),msk.mul(k.a)).mul(float(1).sub(smoothstep(.8,1.5,y).mul(.14).add(.14).mul(uWet)));m.roughnessNode=float(.80).sub(uWet.mul(.24));m.envMapIntensity=1.05;return m}
  chunk(x,z){const k=Math.abs(z)>48?'e'+Math.sign(z):Math.sign(x)+','+Math.floor((z+48)/19.2);if(!this.chunks.has(k))this.chunks.set(k,{a:new Buf,off:new Buf,def:new Buf});return this.chunks.get(k)}
  /* put a person down. who: index into the cast. opt: tint, extras */
  person(who,pose,x,z,yaw,o={}){const l=this.cast[who],s=(l.f?.945:1)*rn(1.035,.965),B=bake(l,'c'+who,pose,s),c=this.chunk(x,z).a,cs=Math.cos(yaw),sn=Math.sin(yaw),ph=rn(.98)+Math.round(l.gain*50),kind=o.kind??0,t=o.tint||[0,0,0],a=o.tint?1:0,b0=c.n,base=[x,z,ph,kind];this.cur={c,x,z,cs,sn,base:[x,z,(ph%1)+50,kind]};
    for(const v of B.use){const X=B.P[v*3],Y=B.P[v*3+1],Z=B.P[v*3+2],U=B.N[v*3],V=B.N[v*3+1],W=B.N[v*3+2];c.v.push(x+X*cs+Z*sn,Y,z-X*sn+Z*cs,U*cs+W*sn,V,-U*sn+W*cs,0,l.U[v*2]/65535,l.U[v*2+1]/65535,t[0],t[1],t[2],a,...base);c.n++}for(const i of B.I)c.i.push(b0+i);
    const me_=this.solid(x,z,pose);this.shade(x,z,yaw,/s_k|sit/.test(pose)?.52:.36);const H=[B.hx,B.top,B.hz];
    if(o.cap)this.cap(H,o.cap);if(o.set)this.headset(H);if(o.badge){const p=B.b.P(R.ix.Spine2);this.box(.075,.105,.012,p[0]+.02,p[1]-.13,p[2]+.155,o.badge)}if(o.gear)o.gear(this,B);c.mark(me_);return B}
  solid(x,z,pose){const p={x,z,r:.21,h:/s_k/.test(pose)?1.1:/sit/.test(pose)?1.05:1.5,m:92,soft:!/sit/.test(pose)};this.people.push(p);return p}
  shade(x,z,yaw,r){this.blob.push([x,z,r])}
  player(team,pose,x,z,yaw,o={}){const l=this.pl,off=team==='off',parts=['jersey','pants','belt','legs','arms','head',...(o.bare?[]:['shell','mask'])],[k,fat]=pick([[.955,-.03],[.985,0],[1,.05],[1.03,.09],[1.045,.20],[1.05,0]]),B=bake(l,'p',pose,k,parts,fat),c=this.chunk(x,z)[team],cs=Math.cos(yaw),sn=Math.sin(yaw),b0=c.n,num=1+Math.floor(rn(98)),tn=Math.floor(rn(8)),tone=this.tones[tn],ph=rn(),kind=o.kind??(off?1:2);
    const put=(v,X,Y,Z,U,V,W)=>{c.v.push(x+X*cs+Z*sn,Y,z-X*sn+Z*cs,U*cs+W*sn,V,-U*sn+W*cs,0,l.U[v*2],l.U[v*2+1],l.U2[v*2],l.U2[v*2+1],l.P[v*3]/2.2,l.P[v*3+1]/2.2,l.P[v*3+2]/2.2,l.N[v*4+2]/127,num>9?Math.floor(num/10)/255:0,(num%10)/255,Math.floor(rn(24.9))/255,tn/255,tone[0]/2,tone[1]/2,tone[2]/2,num>9?1:0,x,z,ph,kind);c.n++};
    const nr=Math.floor(rn(24.9));for(const v of B.use){put(v,B.P[v*3],B.P[v*3+1],B.P[v*3+2],B.N[v*3],B.N[v*3+1],B.N[v*3+2]);c.v[c.v.length-10]=nr/255}for(const i of B.I)c.i.push(b0+i);
    // helmet carried by the face mask, or set down beside him
    if(o.bare&&o.hold!==false){const h=bake(l,'p','stand',1,['shell','mask']),q=o.hold||B.b.P(R.ix['R Hand']),b1=c.n,hy=1.70;for(const v of h.use){const X=h.P[v*3],Y=h.P[v*3+1]-hy,Z=h.P[v*3+2]-.02;put(v,q[0]+(o.hold?X:Z*.3+X*.95)-(o.hold?0:.06),Math.max(.12,q[1]-(o.hold?0:.14))+Y,q[2]+Z,h.N[v*3],h.N[v*3+1],h.N[v*3+2])}for(const i of h.I)c.i.push(b1+i)}
    const me_=this.solid(x,z,pose);this.shade(x,z,yaw,/s_k|sit/.test(pose)?.55:.40);c.mark(me_);return B}
  /* ---- props, in the holder's own space ---- */
  vert(p,n,col){const{c,x,z,cs,sn,base}=this.cur,w=this.white;c.v.push(x+p[0]*cs+p[2]*sn,p[1],z-p[0]*sn+p[2]*cs,n[0]*cs+n[2]*sn,n[1],-n[0]*sn+n[2]*cs,0,w[0],w[1],col[0],col[1],col[2],1,...base);c.n++}
  at(x,z,yaw,kind=-1){this.cur={c:this.chunk(x,z).a,x,z,cs:Math.cos(yaw),sn:Math.sin(yaw),base:[x,z,rn(.98)+50,kind]};return this}
  box(w,h,d,x,y,z,col,rx=0){const c=this.cur.c,cr=Math.cos(rx),sr=Math.sin(rx);for(const[a,b,s]of[[0,1,1],[0,1,-1],[1,2,1],[1,2,-1],[2,0,1],[2,0,-1]]){const k=3-a-b,H=[w/2,h/2,d/2],b0=c.n,n=[0,0,0];n[k]=s;const R_=q=>[q[0],q[1]*cr-q[2]*sr,q[1]*sr+q[2]*cr],nn=R_(n);for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[0,0,0];p[a]=u*H[a];p[b]=v*H[b];p[k]=s*H[k];const r=R_(p);this.vert([x+r[0],y+r[1],z+r[2]],nn,col)}s>0?c.i.push(b0,b0+1,b0+2,b0,b0+2,b0+3):c.i.push(b0,b0+2,b0+1,b0,b0+3,b0+2)}return this}
  /* a tube from a to b */
  tube(a,b,r0,r1,col,sg=9,cap=true){const c=this.cur.c,d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d),n=d.map(v=>v/L),u0=Math.abs(n[1])<.9?[0,1,0]:[1,0,0],u=[u0[1]*n[2]-u0[2]*n[1],u0[2]*n[0]-u0[0]*n[2],u0[0]*n[1]-u0[1]*n[0]],ul=Math.hypot(...u);for(let i=0;i<3;i++)u[i]/=ul;const v=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]],b0=c.n;
    for(let i=0;i<=sg;i++){const t=i/sg*6.28318,q=[0,1,2].map(k=>u[k]*Math.cos(t)+v[k]*Math.sin(t));this.vert([0,1,2].map(k=>a[k]+q[k]*r0),q,col);this.vert([0,1,2].map(k=>b[k]+q[k]*r1),q,col)}for(let i=0;i<sg;i++){const k=b0+i*2;c.i.push(k,k+2,k+1,k+1,k+2,k+3)}
    if(cap)for(const[p,r,s]of[[a,r0,-1],[b,r1,1]]){if(r<.012)continue;const e=c.n,nn=n.map(q=>q*s);this.vert(p,nn,col);for(let i=0;i<=sg;i++){const t=i/sg*6.28318;this.vert([0,1,2].map(k=>p[k]+(u[k]*Math.cos(t)+v[k]*Math.sin(t))*r),nn,col)}for(let i=0;i<sg;i++)s>0?c.i.push(e,e+1+i,e+2+i):c.i.push(e,e+2+i,e+1+i)}return this}
  cap(H,col){const c=this.cur.c,sg=12,rg=3,b0=c.n,rx=.093,rz=.112,y0=H[1]-.082,h=.098,cz=H[2]-.004;for(let j=0;j<=rg;j++){const a=j/rg*1.5708,k=Math.max(0,Math.cos(a))**.7;for(let i=0;i<=sg;i++){const t=i/sg*6.28318;this.vert([H[0]+Math.sin(t)*rx*k,y0+h*Math.sin(a)**.9,cz+Math.cos(t)*rz*k],[Math.sin(t)*Math.cos(a),Math.sin(a),Math.cos(t)*Math.cos(a)],col)}}for(let j=0;j<rg;j++)for(let i=0;i<sg;i++){const a=b0+j*(sg+1)+i,b=a+sg+1;c.i.push(a,a+1,b,a+1,b+1,b)}
    const e=c.n,m=6;for(let j=0;j<2;j++)for(let i=0;i<=m;i++){const t=(i/m*2-1)*1.05;this.vert([H[0]+Math.sin(t)*rx*1.01,y0+.012-j*.014,cz+Math.cos(t)*rz+j*.072*Math.cos(t*.95)],[0,1,.2],col)}for(let i=0;i<m;i++){const a=e+i,b=a+m+1;c.i.push(a,b,a+1,a+1,b,b+1,a,a+1,b,a+1,b+1,b)}}
  headset(H){const k=[.012,.012,.014],y=H[1]-.115;this.box(.022,.062,.058,H[0]+.088,y,H[2],k);this.box(.022,.062,.058,H[0]-.088,y,H[2],k);this.tube([H[0]+.086,y,H[2]],[H[0]+.05,H[1]+.012,H[2]],.006,.006,k,4,false);this.tube([H[0]-.086,y,H[2]],[H[0]-.05,H[1]+.012,H[2]],.006,.006,k,4,false);this.tube([H[0]-.05,H[1]+.012,H[2]],[H[0]+.05,H[1]+.012,H[2]],.006,.006,k,4,false);this.tube([H[0]+.09,y-.01,H[2]+.02],[H[0]+.035,y-.055,H[2]+.115],.005,.007,k,4)}
  still(y,pod){const k=[.013,.013,.015],w=rn()<.62?[.70,.69,.66]:k;this.box(.15,.112,.075,0,y,.215,k);this.box(.062,.042,.06,0,y+.07,.21,k);this.tube([0,y-.005,.25],[0,y-.005,.36],.040,.044,k,10,false);this.tube([0,y-.005,.36],[0,y-.005,.60],.050,.066,w,12,false);this.tube([0,y-.005,.60],[0,y-.005,.74],.074,.078,k,12);if(pod)this.tube([0,y-.07,.46],[.02,0,.50],.013,.010,k,5)}
  shoulder(){const k=[.018,.018,.021],g=[.07,.07,.075];this.box(.115,.185,.40,-.20,1.655,.03,k);this.box(.12,.05,.30,-.20,1.755,.05,g);this.tube([-.20,1.66,.22],[-.20,1.66,.44],.052,.062,k,11);this.box(.10,.06,.13,-.09,1.665,.19,k);this.tube([-.20,1.80,.02],[-.20,1.82,.34],.017,.017,g,6);this.box(.115,.13,.10,-.20,1.65,-.21,g)}
  tripod(x,z,yaw){this.at(x,z,yaw);const k=[.02,.02,.023],g=[.10,.10,.11];for(const a of[.3,2.4,4.5])this.tube([0,1.08,0],[Math.sin(a)*.42,0,Math.cos(a)*.42],.022,.016,g,6);this.tube([0,1.05,0],[0,1.25,0],.05,.05,k,8);this.box(.20,.25,.48,0,1.41,.04,k);this.box(.22,.17,.40,0,1.42,.44,g);this.tube([0,1.42,.62],[0,1.42,.74],.09,.10,k,12);this.box(.20,.13,.04,.0,1.60,-.17,k);for(const s of[-1,1])this.tube([s*.08,1.27,-.05],[s*.22,1.20,-.40],.010,.012,k,5);this.shade(x,z,0,.5)}
  dish(){const g=[.42,.43,.45],k=[.02,.02,.023];this.tube([0,1.24,.40],[0,1.24,.46],.04,.17,g,14,false);this.tube([0,1.24,.46],[0,1.24,.58],.17,.31,g,14,false);this.tube([0,1.24,.58],[0,1.24,.46],.31,.17,g,14,false);this.tube([0,1.24,.46],[0,1.24,.40],.17,.04,g,14,false);this.tube([0,1.24,.40],[0,1.24,.62],.014,.014,k,5)}
  /* ---- who stands where. Metres on the stadium's axes: x across, z along ---- */
  place(){const taken=[],free=(x,z,r)=>{for(const p of taken)if(Math.hypot(p[0]-x,p[1]-z)<r)return false;taken.push([x,z]);return true},
      spot=(x0,x1,z0,z1,r=.62)=>{for(let i=0;i<40;i++){const x=rn(x1,x0),z=rn(z1,z0);if(free(x,z,r))return[x,z]}return null},
      RED=VN.bench,NAVY=[.44,.095,.008],WHT=[.62,.62,.61],BLK=[.022,.022,.025],GRY=[.20,.20,.21],SKY=[.30,.29,.27],HI=[.50,.56,.03],ORG=[.58,.15,.015],GRN=[.085,.30,.045],BLU=[.03,.12,.42],KHK=[.34,.27,.17];
    for(const s of[-1,1])for(const z of[-18,20])for(let a=-1;a<=1;a+=.5)taken.push([s*30.2,z+a]);
    for(const s of[-1,1]){const home=s<0,tm=home?'off':'def',kd=home?1:2,C=home?[RED,WHT,BLK,RED]:[NAVY,WHT,SKY,NAVY],X=home?.75:0,fc=-s*Math.PI/2,face=(j=.5)=>fc+(rn()-.5)*2*j;
      const N=(n,f)=>{for(let i=0;i<n;i++)f(i)},P=(x0,x1,z0,z1,r)=>{const p=spot(x0+X*(x0<30?1:0),x1,z0,z1,r);return p&&[s*p[0],p[1]]};
      // the team: a row at the edge of the white, more behind, some on the bench
      N(34,i=>{const p=P(27.1,28.7,-22.8,22.8,.74);if(p)this.player(tm,pick(['stand','hips','hips','stand','s_cross','s_clap','knees']),p[0],p[1],face(.45))});
      N(20,i=>{const p=P(28.7,31.0,-22.5,22.5,.74);if(p)this.player(tm,pick(['stand','hips','s_cross','stand']),p[0],p[1],face(1.0),{bare:rn()<.75})});
      for(let i=-2;i<3;i++)for(const e of[-2.9,-1.95,-1.0,.05,1.0,2.0,2.95])if(rn()<.42){const z=i*8.6+e+rn(.2,-.2);this.player(tm,pick(['s_sit','s_sit2','s_sit3','s_sit']),s*31.98,z,face(.25),{bare:true,hold:rn()<.6?[rn(.36,.28),.13,.30]:false,kind:0})}
      // coaches and staff
      N(17,i=>{const p=P(26.9,29.9,-22,22,.70);if(p)this.person(pick([0,1,2,3,2,1]),pick(['s_clip','s_cross','s_radio','hips','s_clip','s_point','s_clap']),p[0],p[1],face(.5),{tint:pick(C),cap:rn()<.7?pick(C):null,set:rn()<.6,kind:kd,gear:(q,B)=>{if(rn()<.4)q.box(.22,.012,.30,0,1.13,.36,WHT,-.5)}})});
      N(13,i=>{const p=P(29.4,31.4,-24,24,.7);if(p)this.person(pick([0,1,2,3,4,5,6]),pick(['stand','hips','s_cross','s_clip','s_guard']),p[0],p[1],face(1.1),{tint:pick([...C,GRY]),cap:rn()<.35?pick(C):null,kind:kd})});
      N(9,i=>{const p=P(33.0,34.3,-24,24,.8);if(p)this.person(pick([0,1,2,5,9]),pick(['stand','s_cross','s_guard','s_clip']),p[0],p[1],face(1.6),{tint:pick([...C,GRY]),set:rn()<.3})});
      // medical team with a cart at each end of the bench area
      for(const e of[-1,1]){N(3,i=>{const p=P(28.4,30.6,e*25.2-1.4,e*25.2+1.4,.7);if(p)this.person(pick([6,1,0]),pick(['s_cross','s_guard','hips']),p[0],p[1],face(.5),{tint:pick([RED,BLU,BLU]),kind:0})});this.cart(s*32.9,e*27.2,fc+Math.PI/2)}
      // both ends: a wall of long lenses, then television, reporters and guests
      for(const e of[-1,1]){
        for(let i=0;i<11;i++){const z=e*(25.6+i*1.85+rn(.5,-.5)),x=27.0+X*.4+rn(.5);if(!free(s*x,z,.6))continue;this.person(pick([0,1,2,3,4,5]),'s_kcam',s*x,z,fc+e*s*-.30*rn(1.2,.2)+rn(.2,-.2),{tint:pick([GRN,BLK,ORG,BLK,GRN,GRY,NAVY]),cap:rn()<.35?pick([BLK,GRY]):null,gear:q=>q.still(1.20,false)})}
        N(9,i=>{const p=P(27.9,29.2,e<0?-46:25,e<0?-25:46,.75);if(p)this.person(pick([0,1,2,3,4,9]),'s_cam',p[0],p[1],fc+e*s*-.25+rn(.35,-.35),{tint:pick([GRN,BLK,ORG,BLK,GRY,NAVY]),cap:rn()<.3?BLK:null,gear:q=>q.still(1.60,rn()<.7)})});
        N(2,i=>{const p=P(27.6,29.4,e<0?-44:26,e<0?-26:44,1.1);if(p)this.person(pick([2,3]),'s_tv',p[0],p[1],fc+rn(.4,-.4),{tint:BLK,set:true,gear:q=>q.shoulder()})});
        {const z=e*rn(43,36),x=s*30.6;if(free(x,z,1.2)){this.tripod(x,z,fc);const bx=x+s*.62;this.person(2,'s_op',bx,z,fc,{tint:BLK,set:true})}}
        {const p=P(27.4,28.4,e<0?-42:27,e<0?-27:42,.9);if(p)this.person(pick([1,3]),'s_dish',p[0],p[1],fc+rn(.4,-.4),{tint:BLK,set:true,gear:q=>q.dish()})}
        N(22,i=>{const p=P(29.4,33.6,e<0?-52:25.5,e<0?-25.5:52,.72);if(p){const w=pick([1,3,4,5,7,7,9,10,11,10,2]);this.person(w,pick(['stand','s_cross','hips','s_clip','stand','s_guard','s_radio']),p[0],p[1],face(1.0),{tint:w<6&&rn()<.7?pick([WHT,GRY,BLU,KHK,SKY,BLK]):null,badge:rn()<.8?pick([WHT,ORG,HI]):null,kind:0})}});
        // security watches the stands, not the game
        for(let i=0;i<3;i++){const z=e*(9+i*17+rn(3,-3)),x=s*34.35;if(free(x,z,.7))this.person(i%2?8:pick([0,1]),pick(['s_guard','s_cross']),x,z,-fc+rn(.3,-.3),i%2?{}:{tint:HI,cap:BLK})}}
      // equipment behind the bench
      for(let i=0;i<9;i++){const z=-22+i*5.3+rn(1.2,-1.2),x=s*rn(33.9,33.3);if(!free(x,z,1.0))continue;this.at(x,z,rn(.2,-.2));if(i%3===2){this.box(.75,.05,1.8,0,.74,0,WHT);this.box(.74,.70,1.78,0,.37,0,home?RED:NAVY);for(let k=0;k<14;k++){const a=rn(.28,-.28),b=rn(.8,-.8);this.tube([a,.765,b],[a,.865,b],.030,.038,pick([GRN,WHT,ORG]),7)}}else{this.box(.62,.66,1.15,0,.37,0,BLK);for(const y of[.06,.69])for(const a of[-.31,.31])this.box(.03,.03,1.17,a,y,0,GRY);if(rn()<.6)this.box(.5,.42,.75,0,.92,rn(.15,-.15),pick([GRY,home?RED:NAVY]))}this.people.push({x,z,r:.5,h:.8,m:9999})}
      // two big fans at the bench ends
      for(const z of[-23.6,23.8]){const x=s*31.9;this.at(x,z,fc+(z>0?.5:-.5));this.tube([0,1.35,-.16],[0,1.35,.16],.52,.52,[.05,.05,.055],20,false);this.tube([0,1.35,.16],[0,1.35,-.16],.50,.50,[.05,.05,.055],20,false);for(let k=0;k<6;k++){const a=k*1.047;this.box(.10,.46,.015,Math.sin(a)*.24,1.35+Math.cos(a)*.24,0,GRY)}this.tube([0,1.35,-.1],[0,1.35,.1],.09,.09,BLK,8);this.tube([0,.84,0],[0,.05,0],.03,.03,GRY,6);this.box(.7,.05,.6,0,.05,0,BLK);this.people.push({x,z,r:.4,h:1.7,m:9999});this.shade(x,z,0,.6)}}
    // behind each end zone
    for(const e of[-1,1]){const f=e>0?Math.PI:0;for(let i=0;i<33;i++){const x=-25.6+i*1.6+rn(.45,-.45);if(Math.abs(x)<1.9)continue;const z=e*(i%3===1?rn(58.9,58.2):rn(57.7,56.9));if(!free(x,z,.72))continue;const st=i%3===1||rn()<.18;this.person(pick([0,1,2,3,4,5]),st?'s_cam':'s_kcam',x,z,f+Math.atan2(-x,60)*-e*.6+rn(.2,-.2),{tint:pick([GRN,BLK,ORG,GRY,GRN]),cap:rn()<.3?BLK:null,gear:q=>q.still(st?1.60:1.20,st)})}
      // the corners: shooters angled in at the pylon, and a hand-held crew on each side with a cable man
      for(const s of[-1,1]){for(let i=0;i<5;i++){const x=s*rn(31.2,27.4),z=e*rn(56.2,48.8);if(!free(x,z,.9))continue;const st=rn()<.5;this.person(pick([0,1,2,3,4,5]),st?'s_cam':'s_kcam',x,z,Math.atan2(s*20-x,e*44-z),{tint:pick([GRN,BLK,ORG,GRY]),cap:rn()<.3?BLK:null,gear:q=>q.still(st?1.60:1.20,st)})}
        const x=s*19.5,z=e*57.2;if(free(x,z,1)){this.person(3,'s_cam',x,z,Math.atan2(-x*.6,-e*20),{tint:BLK,cap:BLK,gear:q=>q.still(1.60,true)});this.person(pick([1,4,5]),'stand',x+s*.9,z+e*.9,f,{tint:BLK})}}
      for(let i=0;i<30;i++){const x=rn(26,-26),z=e*rn(61.3,59.5);if(Math.abs(x)<1.6||!free(x,z,.8))continue;const w=pick([1,3,4,5,7,9,10,11,2]);this.person(w,pick(['stand','s_cross','hips','s_guard','s_clip']),x,z,f+rn(.7,-.7),{tint:w<6&&rn()<.7?pick([WHT,GRY,BLU,KHK,BLK]):null,badge:rn()<.8?pick([WHT,ORG]):null})}
      for(let i=0;i<5;i++){const x=-20+i*10+rn(2,-2),z=e*61.7;if(free(x,z,.7))this.person(i%2?8:1,'s_guard',x,z,f+Math.PI,i%2?{}:{tint:HI,cap:BLK})}
      for(const x of[-15.5,-7,7,15.5]){const z=e*59.0;if(free(x,z,1.2)){this.tripod(x,z,f);this.person(3,'s_op',x,z+e*.62,f,{tint:BLK,set:true})}}}}
  /* the cart that comes out when somebody stays down */
  cart(x,z,yaw){this.at(x,z,yaw);const w=[.60,.60,.58],k=[.02,.02,.022],r=[.42,.012,.02];this.box(1.15,.18,2.5,0,.42,0,w);this.box(1.13,.30,.62,0,.62,.95,w);this.box(1.05,.10,.45,0,.72,.18,k);this.box(1.05,.42,.09,0,.98,-.05,k);this.box(.62,.10,1.15,0,.60,-.72,r);for(const a of[-.52,.52])for(const b of[-.10,.92])this.tube([a,.5,b],[a,1.82,b-.05],.018,.018,k,5,false);this.box(1.2,.06,1.35,0,1.85,.36,w);for(const a of[-.55,.55])for(const b of[-.8,.85])this.tube([a-.08,.22,b],[a+.08,.22,b],.22,.22,k,12);this.people.push({x,z,r:.95,h:1.2,m:9999});this.shade(x,z-.6,0,.85);this.shade(x,z+.6,0,.85)}
  build(b,mat,pl){const S=pl?[['position',3],['normal',4],['uv',2],['huv',2],['bp',4],['pn',4],['ps',4],['base',4]]:[['position',3],['normal',4],['uv',2],['tint',4],['base',4]],st=S.reduce((a,q)=>a+q[1],0),n=b.n;let bad=0;const g=new T.BufferGeometry();let o=0;
    // people are drawn in a mixed order, so that drawing fewer of them thins the crowd evenly
    const M=b.marks,ord=[];for(let i=1;i<M.length;i++)ord.push(i);if(M[M.length-1]<b.i.length){M.push(b.i.length);ord.unshift(M.length-1)}const I=n>65535?new Uint32Array(b.i.length):new Uint16Array(b.i.length);let w=0;const step=ord.length>7?[3,5,7,11].find(q=>ord.length%q):1;for(let i=0;i<ord.length;i++){const q=ord[i*step%ord.length];if(b.who[q])b.who[q].rank=(i+.6)/ord.length;for(let j=M[q-1];j<M[q];j++)I[w++]=b.i[j]}
    for(const[name,s]of S){const F=name==='position'||name==='base'||name==='uv'||name==='huv',k=name==='normal'?127:name==='bp'?32767:255,A=F?new Float32Array(n*s):name==='normal'?new Int8Array(n*s):name==='bp'?new Int16Array(n*s):new Uint8Array(n*s);for(let i=0;i<n;i++)for(let j=0;j<s;j++){let v=b.v[i*st+o+j];if(v!==v){v=0;bad++}A[i*s+j]=F?v:Math.round(Math.max(k===255?0:-1,Math.min(1,v))*k)}g.setAttribute(name,new T.BufferAttribute(A,s,!F));o+=s}
    g.setIndex(new T.BufferAttribute(I,1));g.computeBoundingSphere();g.boundingSphere.radius+=1.4;const m=new T.Mesh(g,mat);m.receiveShadow=true;this.group.add(m);this.meshes.push({g,n:I.length});b.v=b.i=null;if(bad)this.bad=(this.bad||0)+bad}
  blobs(){const P=[],U=[],I=[];this.blob.forEach(([x,z,r],i)=>{for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(x+u*r*1.5,.016,z+v*r*1.5);U.push(u,v)}const k=i*4;I.push(k,k+2,k+1,k,k+3,k+2)});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});m.colorNode=vec3(0,0,0);m.opacityNode=smoothstep(1,.08,length(uv())).mul(.58);const o=new T.Mesh(g,m);o.renderOrder=-1;this.group.add(o)}
  density(k){for(const p of this.people)p.off=p.rank>k;for(const m of this.meshes)m.g.setDrawRange(0,Math.ceil(m.n*k/3)*3)}
}
