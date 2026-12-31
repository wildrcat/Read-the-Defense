// The second stadium: a brick horseshoe on the plains. One long lower rake with cut corners, a tall upper deck and press box on the west,
// a club tier and upper deck on the east, a two level south end under a dark metal canopy with a 170 by 50 foot board, and an open north end.
// Axes: north is downfield at the start of a game (-z), east is +x, the home bench is on the west (-x).
import * as T from 'three/webgpu';
import {texture,uv,vec2,vec3,float,mix,smoothstep,positionWorld,positionLocal,fract,floor,abs,mod,step,max,min,select,rand,hash,instanceIndex,normalWorld,normalWorldGeometry,cameraPosition,dot,normalize} from 'three/tsl';
import {HX} from './venue.js';
const HZ=62.4,C=4.2;
const V8=[[HX,-(HZ-C)],[HX,HZ-C],[HX-C,HZ],[-(HX-C),HZ],[-HX,HZ-C],[-HX,-(HZ-C)],[-(HX-C),-HZ],[HX-C,-HZ]],r2=Math.SQRT1_2,
  EN=[[1,0],[r2,r2],[0,1],[-r2,r2],[-1,0],[-r2,-r2],[0,-1],[r2,-r2]]; // outward normal of the edge that starts at each corner
const miter=i=>{const a=EN[(i+7)%8],b=EN[i],k=1+a[0]*b[0]+a[1]*b[1];return[(a[0]+b[0])/k,(a[1]+b[1])/k]};
/* Plan taken from overhead imagery, scaled off the yard lines: 13.1 m sections on the long sides with stairs that run straight up from the field,
   cut corners, side stands that end square at the south, and a south end that wraps round to meet them.
   Every point carries the direction its rows run (tx,tz), where a stairway falls (t0) and how far apart they are (A), so stairs and colours stay square to the seats */
const TAN=[[0,1],[-r2,r2],[-1,0],[-r2,-r2],[0,-1],[r2,-r2],[1,0],[r2,r2]],SE=60.5;
const edge=(a,b,ma,mb,e,step,o)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1])+16,c=Math.max(3,Math.round(L/step)),r=[];for(let q=0;q<=c;q++){const t=q/c;r.push({x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,nx:ma[0]+(mb[0]-ma[0])*t,nz:ma[1]+(mb[1]-ma[1])*t,fx:EN[e][0],fz:EN[e][1],tx:o.tx??TAN[e][0],tz:o.tz??TAN[e][1],t0:o.t0??0,A:o.A??13.1,k:o.k})}return r};
const full=(e,step,o)=>edge(V8[e],V8[(e+1)%8],miter(e),miter((e+1)%8),e,step,o),Z={tx:0,tz:1},X_={tx:1,tz:0};
// the long sides. East stairs fall at 1.7 m past midfield, west at -1.8
export const EAST=s=>edge(V8[0],[HX,SE],miter(0),[1,0],0,s,{...Z,t0:1.7,A:13.1,k:0}),WEST=s=>edge([-HX,SE],V8[5],[-1,0],miter(5),4,s,{...Z,t0:-1.8,A:13.05,k:1});
const cor=(e,k)=>({t0:(()=>{const A=V8[e],B=V8[(e+1)%8],t=TAN[e];return((A[0]+B[0])/2)*t[0]+((A[1]+B[1])/2)*t[1]+6.55})(),k});
export const NORTH=s=>[...full(5,s,cor(5,3)),...full(6,s,{...X_,t0:6.55,k:2}),...full(7,s,cor(7,3))];
const S3=(s,k)=>[...full(1,s,cor(1,3)),...full(2,s,{...X_,t0:6.55,k}),...full(3,s,cor(3,3))];
// from the square end of the east stand, round the corner, across and back up to the west stand
export const SOUTH=(s,k=4)=>[...edge([HX,SE],V8[1],[1,0],miter(1),0,s,{...Z,t0:1.7,k:3}),...S3(s,k),...edge(V8[4],[-HX,SE],miter(4),[-1,0],4,s,{...Z,t0:-1.8,k:3})];
// the boxes and the roof over them start clear of the ends of the upper decks: 66.2 m on the east, 62.3 on the west
const ZE=66.2,ZW=62.3,SOUTHT=(s,k=4)=>[...edge([HX,ZE],V8[1],[1,0],miter(1),0,s,{...Z,t0:1.7,k:3}),...S3(s,k),...edge(V8[4],[-HX,ZW],miter(4),[-1,0],4,s,{...Z,t0:-1.8,k:3})];
// the same run in pieces: the straight middle with its two short sides, and the two corners, where the seats stop for an open deck
const SIDES=s=>[edge([HX,SE],V8[1],[1,0],miter(1),0,s,{...Z,t0:1.7,k:3}),full(2,s,{...X_,t0:6.55,k:4}),edge(V8[4],[-HX,SE],miter(4),[-1,0],4,s,{...Z,t0:-1.8,k:3})],CORN=s=>[full(1,s,cor(1,3)),full(3,s,cor(3,3))];
export const RING=s=>{const o=[];for(let e=0;e<8;e++)o.push(...full(e,s,{k:3}));return o};
const line=(side,zc,half,step,A,t0,k=5)=>{const n=Math.max(2,Math.round(half*2/step)),o=[];for(let i=0;i<=n;i++)o.push({x:side*HX,z:zc+(i/n*2-1)*half,nx:side,nz:0,fx:side,fz:0,tx:0,tz:1,t0,A,k});return o};
export const sAt=(p,q)=>((q.x*p.tx+q.z*p.tz-p.t0)/p.A+.5)*12.4;
/* seat colour and crowd colour by section, read off the same pictures. Rows: east, west, north, corners, south, upper decks. 1 is crimson, counted from section -8 */
export const PATTERN=[
 [[-6,0],[-5,0],[-4,0],[-3,1],[-2,0],[-1,1],[0,0],[1,1],[2,0],[3,1],[4,0],[5,1]],
 [[-6,0],[-5,0],[-4,0],[-3,1],[-2,0],[-1,1],[0,1],[1,1],[2,0],[3,1],[4,0],[5,1]],
 [[-4,0],[-3,0],[-2,0],[-1,1],[0,0],[1,1],[2,0],[3,0],[4,0]],
 null,
 [[-3,0],[-2,1],[-1,0],[0,1],[1,0],[2,1],[3,0]],
 null,
 null];
/* Heights come from two photographs. The camera behind each was solved from the yard lines and the goalposts, then every edge was read off against the plan;
   the results agree with the published 154 feet for the east side and 168 for the press box, counted from the street, which lies five metres above the grass */
const LO={dp:.7231,rise:.2455,rows:67,skip:r=>r===26},W0=LO.rows*LO.dp;
export const DECKS=[
 {id:'ew',path:s=>[EAST(s),WEST(s)],d:.7,h:1.95,...LO,ld:r=>r>57?.24+(r-57)*.02:.02},
 {id:'n',path:s=>[NORTH(s)],d:.7,h:1.95,...LO,skip:r=>r===26||r===27,ld:()=>.02},
 {id:'s0',path:s=>[S3(s,4)],d:.7,h:1.95,rows:10,dp:.82,rise:.26,ld:()=>.02},
 {id:'s0c',path:CORN,d:8.9,h:4.55,rows:5,dp:.92,rise:.27,ld:()=>.02},
 {id:'s1',path:SIDES,d:9.3,h:5.0,rows:12,dp:.80,rise:.31,ld:()=>.02},
 {id:'s2',path:s=>[SOUTH(s,5)],d:20.4,h:8.64,rows:24,dp:.72,rise:.2444,skip:r=>r===9||r===10,ld:r=>r>14?.08+(r-14)*.03:.03},
 // sixty open boxes in two rows under the roof
 {id:'l1',lo:.45,path:s=>[SOUTHT(s,5)],d:38.35,h:14.85,rows:1,dp:2.5,rise:0,ld:()=>.30},
 {id:'l2',lo:.45,path:s=>[SOUTHT(s,5)],d:41.65,h:15.85,rows:1,dp:2.5,rise:0,ld:()=>.42},
 // people out on the open corner decks, not counted as seats
 {id:'c1',lo:1e-6,path:CORN,d:14.6,h:6.22,rows:1,dp:1,rise:0,ld:()=>.12},
 {id:'c2',lo:1e-6,path:CORN,d:16.6,h:6.22,rows:1,dp:1,rise:0,ld:()=>.42},
 {id:'c3',lo:1e-6,path:CORN,d:18.4,h:6.22,rows:1,dp:1,rise:0,ld:()=>.30},
 {id:'w',path:s=>[line(-1,2.5,58.792,s,13.05,-1.8)],d:39.3,h:21.3,rows:43,dp:.784,rise:.50,ld:r=>.02+r*.002},
 {id:'ec',path:s=>[line(1,1.2,63.6,s,11,1.7)],d:45.3,h:22.9,rows:12,dp:.735,rise:.415,ld:r=>r>7?.20+(r-7)*.05:.05},
 {id:'e1',path:s=>[line(1,1.2,63.9,s,13.7,1.7,6)],d:54.2,h:35.2,rows:5,dp:.90,rise:.44,ld:()=>.02},
 {id:'eu',path:s=>[line(1,1.2,63.9,s,13.7,1.7,6)],d:58.9,h:38.9,rows:20,dp:.785,rise:.61,ld:r=>.02+r*.002}];
/* the sun over the plains: the home emblem, drawn once and used on the field, the pylons and the back of the board */
export function emblem(g,x,y,r,a,b){g.save();g.translate(x,y);const sun=(k)=>{g.beginPath();for(let i=0;i<32;i++){const t=i/32*6.2832,q=(i%2?.68:1)*k;g[i?'lineTo':'moveTo'](Math.cos(t)*q,Math.sin(t)*q)}g.closePath();g.fill()};g.fillStyle=b;sun(r*1.09);g.beginPath();g.arc(0,0,r*.80,0,7);g.fill();g.fillStyle=a;sun(r);g.fillStyle=b;g.beginPath();g.arc(0,0,r*.60,0,7);g.fill();g.fillStyle=a;g.beginPath();g.arc(0,0,r*.52,0,7);g.fill();g.fillStyle=b;for(const[h,w]of[[.05,.50],[.21,.46],[.36,.36]])g.fillRect(-r*w,r*h,r*w*2,r*.075);g.restore()}
export function build(c){const{scan,glassy,S,add,sweep,at,conc,led,glass,dark,cnc,canvas,D,q,tx,U,VN}=c,K=Object.fromEntries(D.map(k=>[k.id,k])),end=k=>[k.d+k.rows*k.dp,k.h+k.rows*k.rise];
  const cream=conc([.47,.42,.33]),creamD=conc([.27,.24,.19]),soff=conc([.050,.050,.052]),metal=conc([.040,.045,.055],{r:.5,e:1}),steel=conc([.34,.35,.37],{r:.4,e:1}),crim=conc(VN.paint,{r:.55});
  // brick with pale stone courses, and tall window bays where o.win asks for them
  const brick=(o={})=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,n=texture(tx.noise,vec2(u,v).div(7)).r,f=texture(tx.noise,vec2(u,v.mul(3)).div(1.9)).g,B=vec3(.235,.066,.036).mul(n.mul(.5).add(.72)).mul(f.mul(.35).add(.82)),st=vec3(.47,.42,.33).mul(n.mul(.3).add(.82));
    const bays=abs(fract(u.div(6.2)).sub(.5)).mul(6.2),fl=fract(v.div(5.2)),win=step(bays,1.75).mul(step(.20,fl)).mul(step(fl,.80)).mul(step(o.from??1.5,v)).mul(step(v,o.to??0)),arch=o.arch?step(bays,2.0).mul(step(v,float(5.2).add(float(4).sub(bays.mul(bays)).max(0).sqrt()))):float(0),ar2=o.arch?step(bays,2.5).mul(step(v,float(5.4).add(float(6.25).sub(bays.mul(bays)).max(0).sqrt()))):float(0),
      band=max(step(abs(fract(v.div(5.2)).sub(.94)),.045).mul(o.band??1),step(v,1.1));
    m.colorNode=mix(mix(mix(B,st,max(band,ar2)),vec3(.030,.036,.045),win),vec3(.02,.02,.022),arch);m.emissiveNode=vec3(.9,.62,.36).mul(max(win.mul(step(.45,rand(floor(vec2(u.div(6.2),v.div(5.2)))))).mul(.35),arch.mul(.30))).mul(U.lamp).mul(mix(float(1),float(.4),U.sunOn));m.roughnessNode=mix(float(.86),float(.15),win);if(q.clear){const g=scan(tx.brick,2.3,1.2),soft=max(max(band,ar2),max(win,arch)),hole=max(win,arch);m.colorNode=m.colorNode.mul(mix(g.tone.mul(.85).add(.15),float(1),soft));m.normalNode=g.normal;m.roughnessNode=mix(float(.84),float(.16),win);c.amb(m);m.emissiveNode=m.emissiveNode.add(glassy(.10).mul(win).mul(arch.oneMinus()));return m}return c.amb(m)};
  const bk=brick(),bkA=brick({arch:1,from:9,to:19}),bkW=brick({from:6,to:60}),box=(w,h,d,x,y,z,m,ry=0)=>{const o=add(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.y=ry;return o};
  // boxes keep real metre texture coordinates so the brick is one size everywhere
  const bbox=(w,h,d,x,y,z,m)=>{const g=new T.BoxGeometry(w,h,d),a=g.attributes.uv,N=g.attributes.normal;for(let i=0;i<a.count;i++){const s=Math.abs(N.getX(i))>.5?d:w,t=Math.abs(N.getY(i))>.5?d:h;a.setXY(i,a.getX(i)*s,a.getY(i)*t)}const o=add(g,m);o.position.set(x,y,z);return o};
  const nP=NORTH(4),sP=SOUTHT(4),wl=K.w.path(6)[0],el=K.ec.path(6)[0],[bd,bh]=end(K.ew),[wd,wh]=end(K.w),[cd,ch]=end(K.ec),[ud,uh]=end(K.eu),[ad,ah]=end(K.s1),[sd,sh]=end(K.s2),rake=d=>1.95+(d-.7)/LO.dp*LO.rise;
  // ---- lower bowl: parapet, walk along the top, and the brick outside
  add(sweep(nP,[[bd+.5,bh],[bd+.5,bh+1.2],[bd+.9,bh+1.2],[bd+.9,bh+.1],[bd+4.6,bh+.1],[bd+4.6,bh+1.3],[bd+5,bh+1.3]]),cream);add(sweep(nP,[[bd+5,0],[bd+5,bh+1.3]]),bkA);
  add(sweep(wl,[[bd+.5,bh],[bd+.5,bh+3.4]]),dark);for(const p of[EAST(4),WEST(4)])add(sweep(p,[[bd+.5,bh],[bd+.5,bh+1.1]]),cream);
  // where the long side stands meet the south end the seats carry straight on at the same height, as in the photographs
  const slab=(L,z,m)=>{const P=[],Uu=[],I=[];L.forEach(([x,h],k)=>{P.push(x,h,z,x,0,z);Uu.push(Math.abs(x),h,Math.abs(x),0);if(k){const b=k*2;I.push(b-2,b-1,b,b,b-1,b+1)}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uu,2));g.setIndex(I);g.computeVertexNormals();add(g,m)};
  for(const sx of[1,-1]){
    // brick block that fills the end of the stand under the upper deck, and the end wall of the boxes and the roof
    const zE=sx>0?ZE:ZW,top=sx>0?21.35:19.95;bbox(22.6,top,zE-SE,sx*(HX+49.8),top/2,(SE+zE)/2,bk);
    slab([[38,16.0],[40,16.0],[40.05,21.6],[51,23.1],[61.4,23.5]].map(([d,h])=>[sx*(HX+d),h]),zE+.02,bk);
  }
  {const z=-(HZ+bd+2.6);bbox(17,bh+11.5,6,0,(bh+11.5)/2,z,bkA);box(18,1,7,0,bh+11.9,z,cream);for(const s of[-1,1])bbox(3.4,bh+13,7,s*8.8,(bh+13)/2,z,bkW),box(3.9,.9,7.6,s*8.8,bh+13.3,z,cream)}
  for(const e of[-1,1])for(const s of[-1,1]){const q=Math.SQRT1_2,cx=s*(HX-C/2),cz=e*(HZ-C/2),at2=(d,t)=>[cx+s*q*d+s*q*t,cz+e*(q*d-q*t)],ry=-e*s*Math.PI/4,bx=(w,h,l,d,t,y,m,tl=0)=>{const a=at2(d,t),o=box(w,h,l,a[0],y,a[1],m,-ry);o.rotation.order='YXZ';o.rotation.x=-e*tl};
    bx(3.9,.2,9.6,5.1,0,.25,soff);for(const t of[-2.05,2.05]){for(let k=0;k<8;k++){const d=.9+k*1.2,h=rake(d+.6)+1.05;bx(.38,h,1.22,d+.35,t,h/2,cream)}bx(.5,.16,9.9,5.1,t,rake(5.1)+1.12,cream,Math.atan(LO.rise/LO.dp))}
    {const h=rake(9.9)+1.1;bx(4.5,h-2.5,.4,9.9,0,2.5+(h-2.5)/2,cream);bx(4.1,2.5,.15,10.05,0,1.25,dark);bx(1.7,2.2,.1,9.9,0,1.15,crim)}bx(3.8,.9,.08,.45,0,.75,steel)
    if(e>0){bx(5.2,.28,6.4,4.6,0,4.15,crim,Math.atan(.30));const t=canvas(256,256,(g,W,H)=>{g.fillStyle=VN.css;g.fillRect(0,0,W,H);emblem(g,W/2,H/2,88,'#f6f1e4',VN.css)}),m=new T.MeshStandardNodeMaterial({side:T.DoubleSide});m.colorNode=texture(t).rgb.mul(.62);m.roughnessNode=float(.55);c.amb(m);const a=at2(4.6,0),g=new T.PlaneGeometry(4.4,4.4);g.rotateX(-Math.PI/2);const o=add(g,m);o.position.set(a[0],4.33,a[1]);o.rotation.order='YXZ';o.rotation.y=-ry;o.rotation.x=-Math.atan(.30)}}
  // cars on the garage roof
  {const N=170,q=new T.Object3D(),cm=conc([.32,.33,.35],{r:.35}),im=new T.InstancedMesh(new T.BoxGeometry(1.8,1.35,4.4),cm,N);for(let i=0;i<N;i++){const rw=Math.floor(i/43),k=i%43;q.position.set(-(HX+101)+[-12.5,-4.5,2.5,11][rw],11.95,-55+k*3.25);q.rotation.y=Math.PI/2;q.scale.setScalar((i*7919%11)<2?.001:1);q.updateMatrix();im.setMatrixAt(i,q.matrix)}im.frustumCulled=false;add_(S,im)}
  // ways in from the concourse: dark openings beside the stairs, a third of the way up the long sides and at the foot of the upper decks
  {const open=(sx,d,z,h,w=4.2,t=2.2)=>{box(w,1.5,t,sx*(HX+d),h+.15,z,dark);box(.3,1.1,t+.5,sx*(HX+d+w/2),h+1.0,z,cream)};for(let k=-5;k<=4;k++){open(1,21.6,1.7+13.1*k+1.9,rake(21.6));open(-1,21.6,-1.8+13.05*k+1.9,rake(21.6))}
    for(let k=-4;k<=4;k++){open(-1,48,-1.8+13.05*k+(k<0?0:1.9),21.3+(48-39.3)/.784*.5,3.6,2.2)}}
  // ---- west: upper deck, ribbon on its lip, press box along the top with a crimson pylon at each end
  const rib=led([VN.NAME,'MAKE SOME NOISE','EVERY DOWN','DEFENSE'],['#f2f4f8',VN.css],-96,1.35);
  const deck=(p,k,e,lip,un)=>{const w=(pr,m)=>add(sweep(p,pr,k.slant||0,k.d),m);w([[k.d-.4,k.h-1.3],[k.d-.4,k.h+.05]],lip);w([[k.d-.4,k.h+.05],[k.d-.4,k.h+.85]],cream);w([[k.d-.4,k.h-1.3],[e[0]+.6,un]],soff);
    for(const pt of[p[0],p[p.length-1]]){const a=at(pt,k.d-.4,k.slant||0,k.d),b=at(pt,e[0]+1,k.slant||0,k.d),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([a.x,k.h+.85,a.z,b.x,e[1]+1.3,b.z,a.x,k.h-1.3,a.z,b.x,un-1,b.z],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,3,26,9,0,0,26,0],2));g.setIndex([0,2,1,1,2,3]);g.computeVertexNormals();add(g,cream)}return w};
  {const w=deck(wl,K.w,[wd,wh],rib,wh-3.2),zc=-2.4;w([[wd+.6,wh+.1],[wd+.6,wh+1.2],[wd+1.1,wh+1.2],[wd+1.1,wh-9]],creamD);
    /* the press box, floor by floor: pale base, a balcony with a blue green glass rail, the long working row of dark windows, a second row broken by pale shutters,
       an open deck in the middle of the top floor, and the roof with its plant room */
    const y0=39,y1=54.2,W_=46.6,fx=-(HX+66.6),ck=[],M_=44,face=(em)=>canvas(2048,Math.round(2048*(y1-y0)/W_),(g,W,H)=>{const m=W/W_,Y=v=>H-v*m;let sd=7;const rn=()=>(sd=sd*48271%2147483647)/2147483647,R=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x*m,Y(y+h),w*m,h*m)};
      const pane=(x,y,w,h,k)=>{if(em){const l=k==='s'?.05:rn()<.72?.35+rn()*.65:.06;R(`rgb(${255*l|0},${205*l|0},${140*l|0})`,x,y,w,h);return}if(k==='s'){R('#b9b6ab',x,y,w,h);R('#a3a196',x,y+h*.48,w,.05);return}const t=rn();R(k==='t'?`rgb(${70+t*18|0},${112+t*20|0},${118+t*20|0})`:`rgb(${26+t*12|0},${32+t*13|0},${38+t*14|0})`,x,y,w,h);R(k==='t'?'#8fb4b8':'#4a555e',x,y+h*(.62+t*.2),w,h*.07);R('#12161a',x,y+h*.34,w,.05)};
      if(em){g.fillStyle='#000';g.fillRect(0,0,W,H)}else{R('#cdbfa6',0,0,W_,20);R('#3a3a38',0,3.0,W_,.75);R('#bfb197',0,3.72,W_,.16);R('#b4a68c',0,6.3,W_,.10);R('#b4a68c',0,7.7,W_,.10);R('#b4a68c',0,10.2,W_,.10);R('#b4a68c',0,11.4,W_,.10);R('#a89b82',0,13.35,W_,.16);R('#e2d6bf',0,14.9,W_,.3)}
      const n=30,w=W_/n;for(let i=0;i<n;i++)pane(i*w+.13,3.95,w-.26,2.25,'d');
      for(let i=0;i<n;i++)pane(i*w+(i%4===0?.30:.11),7.92,w-(i%4===3?.41:i%4===0?.41:.22),2.2,i>=8&&i<12||i===19||i>=28?'s':'d');
      if(!em)R('#1b1c1c',0,11.55,W_,1.8);for(let i=0;i<n;i++)if(i<4||i>=23)pane(i*w+.08,11.62,w-.16,1.66,i<4||i<26?'t':'d');if(!em){for(let i=5;i<23;i+=3)R('#8d8271',i*w,11.55,.22,1.8);R('#6f675a',4*w,11.55,19*w,.14)}
      if(!em){g.textAlign='center';g.textBaseline='middle';g.fillStyle=VN.css;const T_=(t,y,h,sp)=>{g.font=`600 ${h*m}px "Saira Condensed",Arial`;g.letterSpacing=sp+'px';g.fillText(t,W/2,Y(y))};T_(VN.NAME+' STADIUM',14.2,.95,14);T_('HOME OF THE '+VN.NAME,10.82,.80,10);T_('EVERY DOWN. EVERY YARD. EVERY SATURDAY.',7.05,.78,8)}});
    {const m=new T.MeshStandardNodeMaterial(),a=texture(face(false)),e=texture(face(true));m.colorNode=a.rgb.mul(.62);m.roughnessNode=mix(float(.75),float(.12),step(a.r,.10));m.emissiveNode=e.rgb.mul(e.rgb).mul(U.lamp.mul(U.lamp)).mul(mix(float(.9),float(.35),U.sunOn));c.amb(m);m.emissiveNode=m.emissiveNode.add(glassy(.13).mul(step(a.r,.16)));const o=add(new T.PlaneGeometry(W_,y1-y0),m);o.position.set(fx+.02,(y0+y1)/2,zc);o.rotation.y=Math.PI/2}
    box(9.6,y1-y0,W_,fx-4.82,(y0+y1)/2,zc,cream);for(const[y,d]of[[6.45,.55],[7.6,.55],[10.35,.45],[11.3,.45]])box(d,.14,W_,fx+d/2,y0+y,zc,cream);box(1.5,.5,W_+.4,fx+.45,y1-.05,zc,cream);box(1.0,.4,W_,fx+.5,y0+13.5,zc,creamD);
    // the balcony in front: pale floor, glass rail in long panels
    box(1.9,1.0,W_,fx+.95,y0+.5,zc,cream);{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),p_=fract(uv().x.mul(30)),q_=floor(uv().x.mul(30));m.colorNode=mix(vec3(.30,.31,.30),mix(vec3(.075,.165,.175),vec3(.12,.22,.235),rand(vec2(q_,3))),step(.045,p_).mul(step(p_,.955)).mul(step(.05,uv().y)).mul(step(uv().y,.94)));m.roughnessNode=float(.14);c.amb(m);m.emissiveNode=m.emissiveNode.add(glassy(.12));const o=add(new T.PlaneGeometry(W_,1.75),m);o.position.set(fx+1.88,y0+1.86,zc);o.rotation.y=Math.PI/2}
    // plant room, antennas and cameras on the roof
    box(5,2.3,9,fx-4,y1+1.15,zc+3,steel);box(5.4,.3,9.4,fx-4,y1+2.4,zc+3,cream);for(let i=0;i<16;i++)if(i<6||i>8)box(.5,.7+(i%3)*.25,.5,fx-1.4,y1+.5,zc-21+i*2.7,dark);
    const pt=canvas(256,860,(g,W,H)=>{g.fillStyle=VN.css;g.fillRect(0,0,W,H);emblem(g,W/2,H*.47,96,'#f6f1e4',VN.css);g.strokeStyle='#f6f1e4';g.lineWidth=16;for(const[a,b,c_,d]of[[W*.80,20,W*.62,150],[W*.38,H-150,W*.20,H-20]]){g.beginPath();g.moveTo(a,b);g.lineTo(c_,d);g.stroke()}}),pm=new T.MeshStandardNodeMaterial();pm.colorNode=texture(pt).rgb;pm.colorNode=texture(pt).rgb.mul(.55);pm.emissiveNode=texture(pt).rgb.mul(U.lamp).mul(.5);pm.roughnessNode=float(.6);c.amb(pm);
    for(const s of[-1,1]){const z=zc+s*(W_/2+2.8);box(10.4,17.2,5.6,fx-4.4,39.2+8.6,z,cream);const o=add(new T.PlaneGeometry(4.5,14.4),pm);o.position.set(fx+.83,48.6,z);o.rotation.y=Math.PI/2;const b=add(new T.PlaneGeometry(4.5,14.4),pm);b.position.set(fx-9.63,48.6,z);b.rotation.y=-Math.PI/2;box(.1,1.9,1.5,fx+.84,40.3,z-s*.6,dark)}
    // legs, ramps and stair towers behind
    for(let i=0;i<10;i++)box(1.4,wh-5,1.4,-(HX+wd-3),(wh-5)/2,-52+i*12,creamD);for(const z of[-50,-22,20,55]){bbox(10,wh+2,11,-(HX+wd+6),wh/2+1,z,bkW);box(10.6,1.1,11.6,-(HX+wd+6),wh+2.3,z,cream)}}
  /* ---- east, bottom to top: glass suites over the back of the bowl, twelve rows of club seats, two floors of suites with a solid band between them,
     then the upper deck: five rows, a walk with pale portals, twenty steep rows, a rail with flags, 52 metres up */
  {const cf=K.ec,uf=K.e1,suite=conc([.120,.132,.155],{r:.5}),sg=(()=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,b=fract(u.div(4.7)),k=rand(vec2(floor(u.div(4.7)),floor(positionLocal.y.div(3)))),fr=step(.03,b).mul(step(.02,fract(u.div(1.567)))),p=mix(vec3(.012,.015,.019),vec3(.030,.036,.043),k);m.colorNode=mix(vec3(.10,.105,.11),p,fr);m.emissiveNode=vec3(.9,.64,.36).mul(fr).mul(k.mul(.5).add(.12)).mul(U.lamp).mul(.8);m.roughnessNode=float(.32);c.amb(m);m.emissiveNode=m.emissiveNode.add(glassy(.11).mul(fr));return m})();const w=deck(el,cf,[cd,ch],led([VN.NAME+' FOOTBALL','LOUD AND PROUD','EARN IT'],['#f2f4f8',VN.css],96,1.35),cf.h-1.5);
    add(sweep(el,[[bd+.5,bh],[bd+.5,cf.h-1.3]]),sg);w([[cd+.4,ch],[cd+.4,30.5]],sg);w([[cd-.6,30.5],[cd-.6,32.5]],suite);w([[cd-.6,30.5],[cd+.5,30.5]],soff);w([[cd-.6,32.5],[cd+.5,32.5]],cream);w([[cd+.4,32.5],[cd+.4,uf.h-1.2]],sg);
    const v=deck(el,uf,[ud,uh],led([VN.NAME,'MAKE SOME NOISE'],['#f2f4f8',VN.css],96,1.35),uh-4.5),e1d=uf.d+uf.rows*uf.dp,e1h=uf.h+uf.rows*uf.rise;v([[e1d-.1,e1h],[K.eu.d-.25,e1h],[K.eu.d-.25,K.eu.h+.30]],creamD);v([[ud+.6,uh+.1],[ud+.6,uh+1.25],[ud+1.0,uh+1.25],[ud+1.0,uh-7]],creamD);
    // the portals people come up through, standing proud of the upper rows
    for(let k=-4;k<=4;k++){const z=1.7+13.7*k+2.1,h=e1h;if(Math.abs(z-1.2)>62)continue;for(const e of[-1,1])box(2.6,3.4,.34,HX+K.eu.d+.9,h+1.6,z+e*1.75,cream);box(2.8,.36,3.9,HX+K.eu.d+.95,h+3.3,z,cream);box(.2,3.0,3.3,HX+K.eu.d+.5,h+1.5,z,dark)}
    // frame underneath: raking concrete bents every fourteen metres
    for(let i=0;i<10;i++){const z=-61.6+i*13.95;box(1.3,40,1.3,HX+64,20,z,creamD);box(1.3,46,1.3,HX+ud-1,23,z,creamD);const L=Math.hypot(ud-54,uh-4-33.5),o=box(L,1.5,.9,HX+(54+ud)/2,(33+uh-4.5)/2,z,creamD);o.rotation.z=Math.atan2(uh-4.5-33,ud-54)}
    // outside: four stair and lift towers, brick bays of glass between them, open ramps behind
    const x=HX+ud+5.2,tH=45.5;for(const z of[-58,-21.7,26.4,61]){bbox(11.5,tH,13.5,x,tH/2,z,bkW);for(const s of[-1,1])box(3.4,4.6,3.4,x+4.4,tH+1.8,z+s*5.4,cream);box(12.2,1.2,14.2,x,tH+.3,z,cream);box(12,1,14,x,12.5,z,cream);box(12,.8,14,x,33,z,cream)}
    for(const[z,w,h]of[[-39.8,22.8,31],[2.4,34.6,39],[43.7,21,31]]){bbox(8,h,w,x-1,h/2,z,bkW);box(8.8,1.1,w,x-1,h+.4,z,cream);const n=Math.round(w/5);for(let i=0;i<=n;i++)box(.7,h-13,.7,x+3.3,13+(h-13)/2,z-w/2+w*i/n,cream)}
    for(const y of[14,22,30,38])box(9,.8,118,x-1.5,y,1.5,creamD);bbox(9,11,126,x-1,5.5,1.5,bkA)}
  // ---- south: low tiers with open concrete decks in the corners, then the premium level under the roof
  const pave=conc([.215,.205,.18]),dkb=conc([.030,.024,.020],{r:.5}),wood=(()=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),v=uv().y,u=uv().x,sl=smoothstep(.10,.16,abs(fract(v.div(.24)).sub(.5)).mul(2).oneMinus()),n=texture(tx.noise,vec2(u.div(2.3),v.mul(3))).r;m.colorNode=mix(vec3(.020,.016,.013),vec3(.074,.033,.017).mul(n.mul(.7).add(.6)),sl);m.roughnessNode=float(.62);return c.amb(m)})();
  const sgn=new T.MeshBasicNodeMaterial();sgn.colorNode=vec3(.95,.72,.42).mul(U.lamp.mul(.9).add(.35));const mid=SIDES(4),cn=CORN(4),fr=K.s2.d-.4,wl2=(p,m,lo)=>{add(sweep(p,[[fr,lo],[fr,K.s2.h+.85]]),m);add(sweep(p,[[fr-.02,K.s2.h+.85],[fr+.2,K.s2.h+.85]]),cream)};
  for(const p of mid){add(sweep(p,[[ad,ah],[fr,ah]]),pave);wl2(p,pave,ah)}
  for(const p of cn){add(sweep(p,[[13.6,6.2],[fr,6.2]]),pave);wl2(p,bk,6.2);add(sweep(p,[[13.75,5.6],[13.75,7.2]]),bk);
    add(sweep(p,[[13.7,7.2],[13.7,7.3],[13.95,7.3]]),cream);{const n=p.length,a=p[Math.floor(n/2)];for(const t of[-10,-3.4,3.4,10]){const q=at(a,fr-.25),X=q.x+a.tx*t,Z=q.z+a.tz*t,ry=Math.atan2(a.fx,a.fz);box(4.6,2.6,.5,X,7.5,Z,dark,ry);box(5.0,.35,1.1,X,8.95,Z,crim,ry);box(4.6,1.05,.9,X,6.75,Z,cream,ry);const f=at(a,fr-.75);box(3.6,.45,.06,f.x+a.tx*t+0,8.5,f.z+a.tz*t,sgn,ry)}}
    // low brick walls down both edges of the deck, where the seats begin again
    for(const e of[p[0],p[p.length-1]]){const P=[],Uu=[],I=[];for(let k=0;k<=6;k++){const d=9.2+(fr-9.2)*k/6,q=at(e,d),h=5+Math.min(ad-9.3,d-9.3)/.8*.31+.95;P.push(q.x,h,q.z,q.x,4.2,q.z);Uu.push(d,h,d,4.2);if(k){const b=k*2;I.push(b-2,b-1,b,b,b-1,b+1)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uu,2));g.setIndex(I);g.computeVertexNormals();add(g,bk)}}
  // two rows of open boxes: slatted wood fronts with a dark ledge, a divider every three metres, then the walk, brick piers and the glass of the suites
  const rfh=20.8,L1=K.l1,L2=K.l2;for(const l of[L1,L2]){add(sweep(sP,[[l.d-.32,l.h-1.15],[l.d-.32,l.h+.92]]),wood);add(sweep(sP,[[l.d-.42,l.h+.92],[l.d+.02,l.h+.95],[l.d+.02,l.h+.87]]),dkb);add(sweep(sP,[[l.d-.3,l.h-.06],[l.d+3,l.h-.06]]),pave)}
  add(sweep(sP,[[L2.d+2.9,L2.h-.06],[51,L2.h-.06]]),pave);add(sweep(sP,[[L2.d+2.9,L2.h-.06],[L2.d+2.9,L2.h+.95]]),wood);{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,b=fract(u.div(6.4)),k=rand(floor(vec2(u.div(6.4),1))),fr=step(.03,b).mul(step(.03,fract(u.div(1.6)))).mul(step(.06,fract(v.div(5.4)))),tv=step(.40,b).mul(step(b,.56)).mul(step(.60,fract(v.div(5.4)))).mul(step(fract(v.div(5.4)),.76));m.colorNode=mix(vec3(.035,.030,.027),vec3(.010,.012,.015),fr);m.emissiveNode=vec3(.85,.56,.30).mul(fr).mul(k.mul(.55).add(.25)).mul(U.lamp.mul(.75).add(.055)).mul(mix(float(1),float(.10),U.sunOn)).add(vec3(.10,.22,.30).mul(tv).mul(.5));m.roughnessNode=float(.45);m.envMapIntensity=.12;add(sweep(sP,[[51,L2.h],[51,rfh+.6]]),m)}
  {const ps=SOUTHT(3),N=ps.length*2,im=new T.InstancedMesh(new T.BoxGeometry(.13,1.5,2.75),dkb,N),o=new T.Object3D(),cp=SOUTHT(9),pm=new T.InstancedMesh(new T.BoxGeometry(1.5,rfh-L2.h+.8,1.1),conc([.20,.062,.036]),cp.length);
    ps.forEach((p,i)=>[L1,L2].forEach((l,j)=>{const a=at(p,l.d+1.15);o.position.set(a.x,l.h+.66,a.z);o.rotation.y=Math.atan2(p.nx,p.nz);o.updateMatrix();im.setMatrixAt(i*2+j,o.matrix)}));cp.forEach((p,i)=>{const a=at(p,46.6);o.position.set(a.x,(L2.h+rfh)/2,a.z);o.rotation.y=Math.atan2(p.fx,p.fz);o.updateMatrix();pm.setMatrixAt(i,o.matrix)});for(const q_ of[im,pm]){q_.frustumCulled=false;S.add(q_)}}
  add(sweep(sP,[[40,rfh],[61.4,rfh+1.7]]),soff);add(sweep(sP,[[40,rfh],[40,rfh+.8]]),dkb);add(sweep(sP,[[40,rfh+.8],[51,rfh+2.3],[62,rfh+2.7],[62.3,rfh+1.6]]),conc([.125,.13,.145],{r:.5,e:1}));
  add(sweep(sP,[[60.6,0],[60.6,rfh+1.6]]),bkA);
  // three tunnels through the upper seats, just above the walkway and below the boxes: a crimson canopy over each mouth, and a lit concourse at the far end
  {const lamp=new T.MeshBasicNodeMaterial();{const u=uv();lamp.colorNode=vec3(.17,.125,.08).mul(smoothstep(1.05,.2,u.y).mul(.55).add(.25)).mul(smoothstep(.0,.12,u.x)).mul(smoothstep(1,.88,u.x))}
  for(const x of[-14.3,0,14.3]){const f=11.35,z0=HZ+25.2;box(6.1,.4,13,x,f-.2,z0+6.5,pave);box(6.0,.3,9.2,x,f+2.95,z0+8.3,soff);box(6.0,.06,9.2,x,f+.02,z0+8.4,soff);box(7.1,.26,4.6,x,f+3.2,HZ+30.9,crim);box(7.1,.55,.2,x,f+2.95,HZ+28.6,crim);
    for(const s_ of[-1,1]){box(.3,1.9,3.6,x+s_*3.1,f+.35,z0+1.8,pave);box(.3,3.4,9.6,x+s_*3.1,f+1.35,z0+8.4,soff);box(.34,3.4,.3,x+s_*3.1,f+1.35,z0+3.6,pave)}
    const o=add(new T.PlaneGeometry(5.9,2.9),lamp);o.position.set(x,f+1.45,z0+12.9);o.rotation.y=Math.PI}}
  // the football building behind it: two brick wings and a glass roofed hall
  for(const s of[-1,1]){bbox(16,17,28,s*24.5,8.5,HZ+76,bkW);box(16.6,.8,28.6,s*24.5,17.2,HZ+76,creamD)}bbox(30,13,22,0,6.5,HZ+73,bkA);box(28,.6,18,0,13.4,HZ+73,steel);
  const bz=52.5; // how far behind the south wall the board stands
  // the back of the big board, seen from the plaza
  {const bt=canvas(1024,320,(g,W,H)=>{g.fillStyle='#d9ccb0';g.fillRect(0,0,W,H);g.fillStyle='#3b3f47';for(let i=0;i<3;i++)g.fillRect(250+i*180,70,164,190);emblem(g,120,170,84,VN.css,'#f6f1e4');emblem(g,904,170,84,VN.css,'#f6f1e4');g.fillStyle=VN.css;g.font='600 44px "Saira Condensed",Arial';g.textAlign='center';g.fillText(VN.NAME+' STADIUM',W/2,48)}),m=new T.MeshStandardNodeMaterial();m.colorNode=texture(bt).rgb;m.roughnessNode=float(.8);const o=add(new T.PlaneGeometry(53,16.6),m);o.position.set(0,rfh+11.4,HZ+bz+1.5);
    for(const x of[-21,-7.5,7.5,21])bbox(5.2,4.4,2.6,x,rfh+2.6,HZ+bz+.2,bk);
    // pale cap with its blocks along the top, open dark steel at both ends
    box(62.4,1.3,3.4,0,rfh+20.1,HZ+bz,cream);box(14,2.6,3,0,rfh+21.8,HZ+bz+.2,cream);for(const x of[-5.4,0,5.4])box(3.6,1.2,3.4,x,rfh+23.5,HZ+bz+.2,cream);for(const s of[-1,1]){box(4.4,2.2,3.2,s*24.5,rfh+21.6,HZ+bz+.2,cream);
      box(4.2,15.4,.5,s*28.6,rfh+11.4,HZ+bz+1,dkb);for(const e of[-2.1,2.1])box(.35,16.4,.5,s*28.6+e,rfh+11.6,HZ+bz-1.1,steel);for(let i=0;i<5;i++)box(4.6,.3,.45,s*28.6,rfh+4.4+i*3.7,HZ+bz-1.1,steel)}}
  // ---- the town around it: lawns and lots, streets of trees, campus brick
  {const g=new T.RingGeometry(66,415,64,3);g.rotateX(-Math.PI/2);const m=new T.MeshStandardNodeMaterial(),p=positionWorld,n=texture(tx.noise,p.xz.div(160)).r,n2=texture(tx.noise,p.xz.div(31)).g,lot=step(.56,n),gx=max(step(abs(fract(p.x.div(118)).sub(.5)).mul(118),4.5),step(abs(fract(p.z.div(134)).sub(.5)).mul(134),4.5));m.colorNode=mix(mix(vec3(.060,.095,.030),vec3(.21,.205,.19),lot),vec3(.12,.12,.125),gx).mul(n2.mul(.5).add(.72));m.roughnessNode=float(.95);c.amb(m);const o=add(g,m);o.position.y=-.25;
    let sd_=7;const rn=()=>(sd_=(sd_*16807)%2147483647)/2147483647,N=q.taa?620:300,tg=new T.IcosahedronGeometry(1,q.ao?3:2),tm=new T.MeshStandardNodeMaterial({side:T.DoubleSide});{const a=tg.attributes.position,b=tg.attributes.normal;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=1+.15*Math.sin(x*4+y*3)+.12*Math.sin(z*5-y*4+1)+.09*Math.sin(x*9-z*7);a.setXYZ(i,x*k,y*k*.92,z*k);b.setXYZ(i,x,y,z)}}
    // clumps of leaves: light where they face the sky, dark in the gaps, ragged round the edge
    {const p=positionWorld,n=texture(tx.noise,p.xy.add(p.z.mul(.7)).div(5.3)).r,n2=texture(tx.noise,p.zy.add(p.x.mul(.6)).div(1.7)).g,lf=n.mul(.45).add(n2.mul(.55)),up=normalWorldGeometry.y.mul(.5).add(.5),edge=abs(dot(normalize(cameraPosition.sub(p)),normalWorldGeometry));tm.colorNode=mix(vec3(.040,.066,.020),vec3(.105,.135,.036),hash(instanceIndex)).mul(smoothstep(.25,.72,lf).mul(1.15).add(.22)).mul(up.mul(.75).add(.35));tm.maskNode=lf.greaterThan(smoothstep(.75,.0,edge).mul(.70));tm.normalNode=null}tm.roughnessNode=float(.95);c.amb(tm);
    const im=new T.InstancedMesh(tg,tm,N),o3=new T.Object3D();for(let i=0;i<N;i++){let r,a,x,z;do{a=rn()*6.283;r=138+Math.pow(rn(),.75)*262;x=Math.cos(a)*r;z=Math.sin(a)*r}while(Math.abs(x)<128&&z>-134&&z<215||x<-106&&x>-156&&z>-66&&z<95);const s=4+rn()*4.5+(r>300?2:0);o3.position.set(x,s*.85,z);o3.scale.set(s,s*(.9+rn()*.35),s);o3.rotation.y=rn()*6;o3.updateMatrix();im.setMatrixAt(i,o3.matrix)}im.frustumCulled=false;add_(S,im);
    // parking structure on the west, practice fields to the south, as they sit in the overhead pictures
    for(let i=0;i<4;i++){box(31,1.3,143,-(HX+101),1.6+i*3,14,creamD);if(i<3)box(30,1.7,142,-(HX+101),3.1+i*3,14,dark)}{const gm=new T.MeshStandardNodeMaterial(),q=uv(),w5=step(abs(fract(q.y.mul(12)).sub(.5)),.035);gm.colorNode=mix(vec3(.050,.110,.030),vec3(.6,.62,.6),w5.mul(step(.06,q.x)).mul(step(q.x,.94)));gm.roughnessNode=float(.95);c.amb(gm);for(const[x,z,w,d]of[[-133,158,52,100],[-82,166,50,86],[74,160,34,70]]){const o=add(new T.PlaneGeometry(w,d),gm);o.rotation.x=-Math.PI/2;o.position.set(x,-.1,z)}}
    const rf=conc([.33,.25,.17]);for(let i=0;i<26;i++){const a=i/26*6.283+rn()*.2,r=205+rn()*150,w=22+rn()*34,d=16+rn()*20,h=9+rn()*11,x=Math.cos(a)*r,z=Math.sin(a)*r;if(z>90&&Math.abs(x)<175||x<-100&&z>-85&&z<115)continue;bbox(w,h,d,x,h/2,z,bkW);box(w+1,.8,d+1,x,h+.3,z,rf)}}
  return{sh,sd,bh,bd,uh,ud,rfh,bz}}
const add_=(S,o)=>S.add(o);

/* everything the renderer needs to know that is particular to this ground */
export const OPT={seat:[[.135,.135,.1395],[.09,.0081,.0108]],seatHi:[[.44,.44,.45],[.24,.020,.026]],
 // how the crowd dresses in the two kinds of section: [share, colour] in order, the rest wear their own clothes
 fans:[[[.84,[.88,.87,.82]]],[[.84,[.74,.030,.036]]]],ez:{size:372,ls:92,stroke:1},
 band:{at:[43,6,-44],x:[20,48],z:[-50.7,-37.6],y:9.5,rows:15.4,sou:13.5,coat:[.36,.013,.017],sash:[.74,.73,.68],sw:.42,hat:[.36,.012,.016],plume:[.74,.73,.68]},
 wall:'brick',cityTrees:1,flags:[[.60,.035,.05],[.80,.80,.78]],pads:null,post:0xf2b705,ribbon:['#c4141f','#fff'],conf:[[.72,.035,.05],[.95,.95,.93],[.95,.70,.22]],
 holes:({max,step,abs,p,ax})=>{const ca=ax.sub(HX-2.1),cb=abs(p.z).sub(HZ-2.1),pit=(step(.2,ca.add(cb).mul(.7071))).mul(step(ca.add(cb).mul(.7071),9.7)).mul(step(abs(ca.sub(cb).mul(.7071)),1.9));return max(pit,step(87.7,p.z).mul(step(p.z,95.7)).mul(step(15.75,p.y).oneMinus()).mul(step(10.25,p.y)).mul(max(step(ax,2.98),step(abs(ax.sub(14.3)),2.98))))},
 clear:({max,step,abs,p,ax})=>max(step(94.4,p.z.add(6.4)).mul(step(p.z,95)).mul(max(step(ax,3.3),step(abs(ax.sub(14.3)),3.3))),step(ax.sub(HX-2.1).add(abs(p.z).sub(HZ-2.1)).mul(.7071),9.9).mul(step(abs(ax.sub(HX-2.1).sub(abs(p.z).sub(HZ-2.1)).mul(.7071)),2.3))),
 wallGap:({abs,p})=>abs(abs(p.x).sub(HX).sub(abs(p.z).sub(HZ))).mul(.7071).greaterThan(1.85),
 lights:[-1,1].flatMap(sx=>[-1,1].map(sz=>({x:sx*(HX+(sz<0?47:52)),y:60,z:sz*(HZ+(sz<0?47:49)),w:9,h:10.6,pole:59}))),
 boards:i=>[[51.8,15.24,0,i.rfh+11.4,HZ+i.bz-1.4,0,-20],[13.4,7.6,0,i.bh+6.4,-(HZ+i.bd-1.1),0,20]],
 flagAt:i=>{const f=[];for(let k=0;k<10;k++)f.push([HX+i.ud+.9,i.uh+1.2,-62.4+k*14.2]);for(let k=0;k<9;k++)f.push([-22+k*5.5,i.rfh+20.3,HZ+i.bz]);return f},
 // what cuts off a low sun: [axis, how far out, how high, half width]
 shade:[['x',104,48,64],['x',79,18.4,200],['z',111,18.6,200]],fly:{r:206,y:[112,150],at:[12,-4],fov:[42,62]}};
