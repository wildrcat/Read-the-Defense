// The second stadium: a brick horseshoe on the plains. One long lower rake with cut corners, a tall upper deck and press box on the west,
// a club tier and upper deck on the east, a two level south end under a dark metal canopy with a 170 by 50 foot board, and an open north end.
// Axes: north is downfield at the start of a game (-z), east is +x, the home bench is on the west (-x).
import * as T from 'three/webgpu';
import {texture,uv,vec2,vec3,float,mix,smoothstep,positionWorld,positionLocal,fract,floor,abs,mod,step,max,min,select,rand,hash,instanceIndex,normalWorld} from 'three/tsl';
const HX=35.5,HZ=62.4,C=4.2;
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
// the same run in pieces: the straight middle with its two short sides, and the two corners, where the seats stop for an open deck
const SIDES=s=>[edge([HX,SE],V8[1],[1,0],miter(1),0,s,{...Z,t0:1.7,k:3}),full(2,s,{...X_,t0:6.55,k:4}),edge(V8[4],[-HX,SE],miter(4),[-1,0],4,s,{...Z,t0:-1.8,k:3})],CORN=s=>[full(1,s,cor(1,3)),full(3,s,cor(3,3))];
export const RING=s=>{const o=[];for(let e=0;e<8;e++)o.push(...full(e,s,{k:3}));return o};
const line=(side,zc,half,step,A,t0)=>{const n=Math.max(2,Math.round(half*2/step)),o=[];for(let i=0;i<=n;i++)o.push({x:side*HX,z:zc+(i/n*2-1)*half,nx:side,nz:0,fx:side,fz:0,tx:0,tz:1,t0,A,k:5});return o};
export const sAt=(p,q)=>((q.x*p.tx+q.z*p.tz-p.t0)/p.A+.5)*12.4;
/* seat colour and crowd colour by section, read off the same pictures. Rows: east, west, north, corners, south, upper decks. 1 is crimson, counted from section -8 */
export const PATTERN=[
 [[-6,0],[-5,0],[-4,0],[-3,1],[-2,0],[-1,1],[0,0],[1,1],[2,0],[3,1],[4,0],[5,1]],
 [[-6,0],[-5,0],[-4,0],[-3,1],[-2,0],[-1,1],[0,1],[1,1],[2,0],[3,1],[4,0],[5,1]],
 [[-4,0],[-3,0],[-2,0],[-1,1],[0,0],[1,1],[2,0],[3,0],[4,0]],
 null,
 [[-3,0],[-2,1],[-1,0],[0,1],[1,0],[2,1],[3,0]],
 null];
const LO={dp:.757,rise:.272,rows:64,skip:r=>r===25},W0=LO.rows*LO.dp;
export const PDECKS=[
 {id:'ew',path:s=>[EAST(s),WEST(s)],d:.7,h:1.95,...LO,ld:r=>r>53?.24+(r-53)*.02:.02},
 {id:'n',path:s=>[NORTH(s)],d:.7,h:1.95,...LO,ld:()=>.02},
 {id:'s0',path:s=>[S3(s,4)],d:.7,h:1.95,rows:10,dp:.82,rise:.26,ld:()=>.02},
 {id:'s1',path:SIDES,d:9.3,h:5.0,rows:12,dp:.80,rise:.31,ld:()=>.02},
 {id:'s2',path:s=>[SOUTH(s,5)],d:20.4,h:10.2,rows:24,dp:.72,rise:.37,skip:r=>r===9,ld:r=>r>14?.08+(r-14)*.03:.03},
 // sixty open boxes in two rows under the roof
 {id:'l1',lo:.45,path:s=>[SOUTH(s,5)],d:38.35,h:19.27,rows:1,dp:2.5,rise:0,ld:()=>.30},
 {id:'l2',lo:.45,path:s=>[SOUTH(s,5)],d:41.65,h:20.27,rows:1,dp:2.5,rise:0,ld:()=>.42},
 {id:'w',path:s=>[line(-1,2.5,59.78,s,13.05,-1.8)],d:39.3,h:22.0,rows:43,dp:.784,rise:.50,ld:r=>.02+r*.002},
 {id:'ec',path:s=>[line(1,1.7,63.4,s,11,1.7)],d:45.3,h:21.7,rows:12,dp:.735,rise:.40,ld:r=>r>6?.26+(r-6)*.05:.08},
 {id:'e1',path:s=>[line(1,1.7,63.4,s,13.7,1.7)],d:54.2,h:30.8,rows:5,dp:.91,rise:.30,ld:()=>.02},
 {id:'eu',path:s=>[line(1,1.7,63.4,s,13.7,1.7)],d:58.8,h:32.4,rows:20,dp:.785,rise:.54,ld:r=>.02+r*.002}];
/* the sun over the plains: the home emblem, drawn once and used on the field, the pylons and the back of the board */
export function emblem(g,x,y,r,a,b){g.save();g.translate(x,y);const sun=(k)=>{g.beginPath();for(let i=0;i<32;i++){const t=i/32*6.2832,q=(i%2?.68:1)*k;g[i?'lineTo':'moveTo'](Math.cos(t)*q,Math.sin(t)*q)}g.closePath();g.fill()};g.fillStyle=b;sun(r*1.09);g.beginPath();g.arc(0,0,r*.80,0,7);g.fill();g.fillStyle=a;sun(r);g.fillStyle=b;g.beginPath();g.arc(0,0,r*.60,0,7);g.fill();g.fillStyle=a;g.beginPath();g.arc(0,0,r*.52,0,7);g.fill();g.fillStyle=b;for(const[h,w]of[[.05,.50],[.21,.46],[.36,.36]])g.fillRect(-r*w,r*h,r*w*2,r*.075);g.restore()}
export function buildPrairie(c){const{S,add,sweep,at,conc,led,glass,dark,cnc,canvas,D,q,tx,U,VN}=c,K=Object.fromEntries(D.map(k=>[k.id,k])),end=k=>[k.d+k.rows*k.dp,k.h+k.rows*k.rise];
  const cream=conc([.47,.42,.33]),creamD=conc([.27,.24,.19]),soff=conc([.050,.050,.052]),metal=conc([.040,.045,.055],{r:.5,e:1}),steel=conc([.34,.35,.37],{r:.4,e:1}),crim=conc(VN.paint,{r:.55});
  // brick with pale stone courses, and tall window bays where o.win asks for them
  const brick=(o={})=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,n=texture(tx.noise,vec2(u,v).div(7)).r,f=texture(tx.noise,vec2(u,v.mul(3)).div(1.9)).g,B=vec3(.235,.066,.036).mul(n.mul(.5).add(.72)).mul(f.mul(.35).add(.82)),st=vec3(.47,.42,.33).mul(n.mul(.3).add(.82));
    const bays=abs(fract(u.div(6.2)).sub(.5)).mul(6.2),fl=fract(v.div(5.2)),win=step(bays,1.75).mul(step(.20,fl)).mul(step(fl,.80)).mul(step(o.from??1.5,v)).mul(step(v,o.to??0)),arch=o.arch?step(bays,2.0).mul(step(v,float(5.2).add(float(4).sub(bays.mul(bays)).max(0).sqrt()))):float(0),ar2=o.arch?step(bays,2.5).mul(step(v,float(5.4).add(float(6.25).sub(bays.mul(bays)).max(0).sqrt()))):float(0),
      band=max(step(abs(fract(v.div(5.2)).sub(.94)),.045).mul(o.band??1),step(v,1.1));
    m.colorNode=mix(mix(mix(B,st,max(band,ar2)),vec3(.030,.036,.045),win),vec3(.02,.02,.022),arch);m.emissiveNode=vec3(.9,.62,.36).mul(max(win.mul(step(.45,rand(floor(vec2(u.div(6.2),v.div(5.2)))))).mul(.35),arch.mul(.30))).mul(U.lamp);m.roughnessNode=mix(float(.86),float(.15),win);return c.amb(m)};
  const bk=brick(),bkA=brick({arch:1,from:9,to:19}),bkW=brick({from:6,to:60}),box=(w,h,d,x,y,z,m,ry=0)=>{const o=add(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.y=ry;return o};
  // boxes keep real metre texture coordinates so the brick is one size everywhere
  const bbox=(w,h,d,x,y,z,m)=>{const g=new T.BoxGeometry(w,h,d),a=g.attributes.uv,N=g.attributes.normal;for(let i=0;i<a.count;i++){const s=Math.abs(N.getX(i))>.5?d:w,t=Math.abs(N.getY(i))>.5?d:h;a.setXY(i,a.getX(i)*s,a.getY(i)*t)}const o=add(g,m);o.position.set(x,y,z);return o};
  const nP=NORTH(4),sP=SOUTH(4),wl=K.w.path(6)[0],el=K.ec.path(6)[0],[bd,bh]=end(K.ew),[wd,wh]=end(K.w),[cd,ch]=end(K.ec),[ud,uh]=end(K.eu),[ad,ah]=end(K.s1),[sd,sh]=end(K.s2),rake=d=>1.95+(d-.7)/LO.dp*LO.rise;
  // ---- lower bowl: parapet, walk along the top, and the brick outside
  add(sweep(nP,[[bd+.5,bh],[bd+.5,bh+1.2],[bd+.9,bh+1.2],[bd+.9,bh+.1],[bd+4.6,bh+.1],[bd+4.6,bh+1.3],[bd+5,bh+1.3]]),cream);add(sweep(nP,[[bd+5,0],[bd+5,bh+1.3]]),bkA);
  for(const p of[EAST(4),WEST(4)])add(sweep(p,[[bd+.5,bh],[bd+.5,bh+3.6]]),cnc);
  // square end walls where the long side stands stop and the lower south end begins, a crimson tunnel mouth at the foot of each
  for(const sx of[1,-1]){const P=[],Uu=[],I=[],n=20,lo=d=>d<8.9?0:d<18.9?5+(d-9.3)/.8*.31-.5:d<40?10.2+(d-20.4)/.82*.37-.8:0;for(let k=0;k<=n;k++){const d=.7+(bd-.7)*k/n,h=rake(d)+.95;P.push(sx*(HX+d),h,SE+.05,sx*(HX+d),Math.min(h,lo(d)),SE+.05);Uu.push(d,h,d,lo(d));if(k){const b=k*2;I.push(b-2,b-1,b,b,b-1,b+1)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uu,2));g.setIndex(I);g.computeVertexNormals();add(g,cream);
    box(6.2,3.4,1.2,sx*(HX+5),2.1,SE+1.6,crim,sx*.5);box(3.6,2.6,1.3,sx*(HX+4.9),1.3,SE+1.55,dark,sx*.5)}
  {const z=-(HZ+bd+2.6);bbox(17,bh+11.5,6,0,(bh+11.5)/2,z,bkA);box(18,1,7,0,bh+11.9,z,cream);for(const s of[-1,1])bbox(3.4,bh+13,7,s*8.8,(bh+13)/2,z,bkW),box(3.9,.9,7.6,s*8.8,bh+13.3,z,cream)}
  for(const s of[-1,1]){const q=Math.SQRT1_2,cx=s*(HX-C/2),cz=-(HZ-C/2),at2=(d,t)=>[cx+s*q*d+s*q*t,cz-q*d+q*t],ry=s*Math.PI/4,bx=(w,h,l,d,t,y,m,tl=0)=>{const a=at2(d,t),o=box(w,h,l,a[0],y,a[1],m,-ry);o.rotation.order='YXZ';o.rotation.x=tl};
    const tl=Math.atan(LO.rise/LO.dp),L=9.2/Math.cos(tl),md=5.2,rm=rake(md);bx(3.7,.35,L,md,0,rm+1.5,dark,tl);bx(3.7,rake(.7)+1.0,.3,.5,0,(rake(.7)+1.0)/2,dark);for(const t of[-2.05,2.05])bx(.4,2.6,L,md,t,rm+.62,cream,tl);bx(4.5,2.4,.4,9.9,0,rake(9.9)+.5,cream)}
  // cars on the garage roof
  {const N=170,q=new T.Object3D(),cm=conc([.32,.33,.35],{r:.35}),im=new T.InstancedMesh(new T.BoxGeometry(1.8,1.35,4.4),cm,N);for(let i=0;i<N;i++){const rw=Math.floor(i/43),k=i%43;q.position.set(-(HX+101)+[-12.5,-4.5,2.5,11][rw],11.95,-55+k*3.25);q.rotation.y=Math.PI/2;q.scale.setScalar((i*7919%11)<2?.001:1);q.updateMatrix();im.setMatrixAt(i,q.matrix)}im.frustumCulled=false;add_(S,im)}
  // ways in from the concourse: dark openings beside the stairs, a third of the way up the long sides and at the foot of the upper decks
  {const open=(sx,d,z,h,w=4.2,t=2.2)=>{box(w,1.5,t,sx*(HX+d),h+.15,z,dark);box(.3,1.1,t+.5,sx*(HX+d+w/2),h+1.0,z,cream)};for(let k=-5;k<=4;k++){open(1,21.6,1.7+13.1*k+1.9,rake(21.6));open(-1,21.6,-1.8+13.05*k+1.9,rake(21.6))}
    for(let k=-4;k<=4;k++){open(1,60.2,1.7+13.7*k+1.9,33.2,3.4,2.4);open(-1,48,-1.8+13.05*k+(k<0?0:1.9),22+(48-39.3)/.784*.5,3.6,2.2)}}
  // ---- west: upper deck, ribbon on its lip, press box along the top with a crimson pylon at each end
  const rib=led([VN.NAME,'MAKE SOME NOISE','EVERY DOWN','DEFENSE'],['#f2f4f8',VN.css],96,1.35);
  const deck=(p,k,e,lip,un)=>{const w=(pr,m)=>add(sweep(p,pr,k.slant||0,k.d),m);w([[k.d-.4,k.h-1.3],[k.d-.4,k.h+.05]],lip);w([[k.d-.4,k.h+.05],[k.d-.4,k.h+.85]],cream);w([[k.d-.4,k.h-1.3],[e[0]+.6,un]],soff);
    for(const pt of[p[0],p[p.length-1]]){const a=at(pt,k.d-.4,k.slant||0,k.d),b=at(pt,e[0]+1,k.slant||0,k.d),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([a.x,k.h+.85,a.z,b.x,e[1]+1.3,b.z,a.x,k.h-1.3,a.z,b.x,un-1,b.z],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,3,26,9,0,0,26,0],2));g.setIndex([0,2,1,1,2,3]);g.computeVertexNormals();add(g,cream)}return w};
  {const w=deck(wl,K.w,[wd,wh],rib,wh-3.2),zc=-2.4;w([[wd+.6,wh+.1],[wd+.6,wh+1.4],[wd+1.1,wh+1.4],[wd+1.1,wh-9]],creamD);
    // three floors of glass between pale stone bands
    const px=-(HX+wd+1.4);bbox(7.4,14.4,47,px,wh+6.6,zc,cream);for(let i=0;i<3;i++){for(const s of[1,-1]){const g=add(new T.PlaneGeometry(45.4,2.6),glass);g.position.set(px+s*3.76,wh+3.5+i*4.1,zc);g.rotation.y=s*Math.PI/2}box(7.9,.7,47.6,px,wh+5.4+i*4.1,zc,creamD)}
    for(let i=0;i<=12;i++)box(.35,12.6,.35,px+3.86,wh+7,zc-22.8+i*3.8,cream);box(8.6,.6,48.4,px,wh+14,zc,metal);
    const pt=canvas(256,640,(g,W,H)=>{g.fillStyle=VN.css;g.fillRect(0,0,W,H);emblem(g,W/2,H*.40,92,'#f6f1e4',VN.css)}),pm=new T.MeshStandardNodeMaterial();pm.colorNode=texture(pt).rgb;pm.emissiveNode=texture(pt).rgb.mul(U.lamp).mul(.55);pm.roughnessNode=float(.6);for(const s of[-1,1]){box(8.0,18.6,7.0,px,wh+8.8,zc+s*27,crim);for(const f of[1,-1]){const o=add(new T.PlaneGeometry(6.8,18),pm);o.position.set(px+f*4.06,wh+8.8,zc+s*27);o.rotation.y=f*Math.PI/2}}
    // legs, ramps and stair towers behind
    for(let i=0;i<10;i++)box(1.4,wh-5,1.4,-(HX+wd-3),(wh-5)/2,-52+i*12,creamD);for(const z of[-50,-22,20,55]){bbox(10,wh+2,11,-(HX+wd+6),wh/2+1,z,bkW);box(10.6,1.1,11.6,-(HX+wd+6),wh+2.3,z,cream)}}
  // ---- east: suites, twelve rows of club seats, more suites, the upper deck, flags on top, and the four brick towers outside
  {const w=deck(el,K.ec,[cd,ch],led([VN.NAME+' FOOTBALL','LOUD AND PROUD','EARN IT'],['#f2f4f8',VN.css],96,1.35),K.ec.h-1.6);w([[cd+.5,ch],[cd+.5,ch+3.6]],glass);
    const v=deck(el,{...K.e1},[ud,uh],led([VN.NAME,'MAKE SOME NOISE'],['#f2f4f8',VN.css],96,1.35),uh-3.2);v([[ud+.6,uh+.1],[ud+.6,uh+1.4],[ud+1.1,uh+1.4],[ud+1.1,uh-7]],creamD);add(sweep(el,[[bd+.7,bh-2],[bd+.7,K.e1.h-2]]),cnc);
    for(let i=0;i<10;i++)box(1.2,uh-4,1.2,HX+ud-2,(uh-4)/2,-55+i*12.6,creamD);const x=HX+ud+5;for(const z of[-54,-21.7,26.4,59]){bbox(11.5,uh+1.5,13.5,x,(uh+1.5)/2,z,bkW);for(const s of[-1,1])box(3.4,5.4,3.4,x+4.6,uh+3.2,z+s*5.6,cream);box(12.2,1.2,14.2,x,uh+1.9,z,cream);box(12,1,14,x,12.5,z,cream)}
    for(const[z,w,h]of[[-37.8,19,uh-13],[2.4,35,uh-6],[42.7,19,uh-13]]){bbox(8,h,w,x-1,h/2,z,bkW);box(8.8,1.1,w,x-1,h+.4,z,cream);const n=Math.round(w/5);for(let i=0;i<=n;i++)box(.7,h-13,.7,x+3.3,13+(h-13)/2,z-w/2+w*i/n,cream)}
    for(const y of[14,22,30,37])box(9,.8,112,x-1.5,y,2.5,creamD);bbox(9,11,120,x-1,5.5,2.5,bkA)}
  // ---- south: low tiers with open concrete decks in the corners, then the premium level under the roof
  const pave=conc([.215,.205,.18]),dkb=conc([.030,.024,.020],{r:.5}),wood=(()=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),v=uv().y,u=uv().x,sl=smoothstep(.10,.16,abs(fract(v.div(.24)).sub(.5)).mul(2).oneMinus()),n=texture(tx.noise,vec2(u.div(2.3),v.mul(3))).r;m.colorNode=mix(vec3(.020,.016,.013),vec3(.074,.033,.017).mul(n.mul(.7).add(.6)),sl);m.roughnessNode=float(.62);return c.amb(m)})();
  const mid=SIDES(4),cn=CORN(4),fr=K.s2.d-.4,wl2=(p,m,lo)=>{add(sweep(p,[[fr,lo],[fr,K.s2.h+.85]]),m);add(sweep(p,[[fr-.02,K.s2.h+.85],[fr+.2,K.s2.h+.85]]),cream)};
  for(const p of mid){add(sweep(p,[[ad,ah],[fr,ah]]),pave);wl2(p,pave,ah)}
  for(const p of cn){add(sweep(p,[[8.9,5.05],[fr,5.05]]),pave);wl2(p,bk,5.05);add(sweep(p,[[8.95,4.2],[8.95,6.1]]),bk);
    // low brick walls down both edges of the deck, where the seats begin again
    for(const e of[p[0],p[p.length-1]]){const P=[],Uu=[],I=[];for(let k=0;k<=6;k++){const d=9.2+(fr-9.2)*k/6,q=at(e,d),h=5+Math.min(ad-9.3,d-9.3)/.8*.31+.95;P.push(q.x,h,q.z,q.x,4.9,q.z);Uu.push(d,h,d,4.9);if(k){const b=k*2;I.push(b-2,b-1,b,b,b-1,b+1)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uu,2));g.setIndex(I);g.computeVertexNormals();add(g,bk)}}
  // two rows of open boxes: slatted wood fronts with a dark ledge, a divider every three metres, then the walk, brick piers and the glass of the suites
  const rfh=24.4,L1=K.l1,L2=K.l2;for(const l of[L1,L2]){add(sweep(sP,[[l.d-.32,l.h-1.15],[l.d-.32,l.h+.92]]),wood);add(sweep(sP,[[l.d-.42,l.h+.92],[l.d+.02,l.h+.95],[l.d+.02,l.h+.87]]),dkb);add(sweep(sP,[[l.d-.3,l.h-.06],[l.d+3,l.h-.06]]),pave)}
  add(sweep(sP,[[L2.d+2.9,L2.h-.06],[51,L2.h-.06]]),pave);add(sweep(sP,[[L2.d+2.9,L2.h-.06],[L2.d+2.9,L2.h+.95]]),wood);add(sweep(sP,[[51,L2.h],[51,rfh+.6]]),glass);
  {const ps=SOUTH(3),N=ps.length*2,im=new T.InstancedMesh(new T.BoxGeometry(.13,1.5,2.75),dkb,N),o=new T.Object3D(),cp=SOUTH(9),pm=new T.InstancedMesh(new T.BoxGeometry(1.5,rfh-L2.h+.8,1.1),conc([.20,.062,.036]),cp.length);
    ps.forEach((p,i)=>[L1,L2].forEach((l,j)=>{const a=at(p,l.d+1.15);o.position.set(a.x,l.h+.66,a.z);o.rotation.y=Math.atan2(p.nx,p.nz);o.updateMatrix();im.setMatrixAt(i*2+j,o.matrix)}));cp.forEach((p,i)=>{const a=at(p,46.6);o.position.set(a.x,(L2.h+rfh)/2,a.z);o.rotation.y=Math.atan2(p.fx,p.fz);o.updateMatrix();pm.setMatrixAt(i,o.matrix)});for(const q_ of[im,pm]){q_.frustumCulled=false;S.add(q_)}}
  add(sweep(sP,[[40,rfh],[61.4,rfh+1.7]]),soff);add(sweep(sP,[[40,rfh],[40,rfh+.8]]),dkb);add(sweep(sP,[[40,rfh+.8],[51,rfh+2.3],[62,rfh+2.7],[62.3,rfh+1.6]]),conc([.125,.13,.145],{r:.5,e:1}));
  add(sweep(sP,[[60.6,0],[60.6,rfh+1.6]]),bkA);
  // three tunnels through the upper seats, just above the walkway and below the boxes: a crimson canopy over each mouth, and a lit concourse at the far end
  {const lamp=new T.MeshBasicNodeMaterial();{const u=uv();lamp.colorNode=vec3(.17,.125,.08).mul(smoothstep(1.05,.2,u.y).mul(.55).add(.25)).mul(smoothstep(.0,.12,u.x)).mul(smoothstep(1,.88,u.x))}
  for(const x of[-14.3,0,14.3]){const f=14.1,z0=HZ+25.2;box(6.1,.4,13,x,f-.2,z0+6.5,pave);box(6.0,.3,9.2,x,f+2.95,z0+8.3,soff);box(6.0,.06,9.2,x,f+.02,z0+8.4,soff);box(7.1,.26,4.6,x,f+3.2,HZ+30.9,crim);box(7.1,.55,.2,x,f+2.95,HZ+28.6,crim);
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
    let sd_=7;const rn=()=>(sd_=(sd_*16807)%2147483647)/2147483647,N=q.taa?620:300,tg=new T.IcosahedronGeometry(1,1),tm=new T.MeshStandardNodeMaterial();{const a=tg.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=1+.16*Math.sin(x*7+y*5)+.12*Math.sin(z*9-y*4);a.setXYZ(i,x*k,y*k*.92,z*k)}tg.computeVertexNormals()}tm.colorNode=mix(vec3(.030,.056,.018),vec3(.075,.115,.032),hash(instanceIndex)).mul(normalWorld.y.mul(.35).add(.75));tm.roughnessNode=float(.95);c.amb(tm);
    const im=new T.InstancedMesh(tg,tm,N),o3=new T.Object3D();for(let i=0;i<N;i++){let r,a,x,z;do{a=rn()*6.283;r=138+Math.pow(rn(),.75)*262;x=Math.cos(a)*r;z=Math.sin(a)*r}while(Math.abs(x)<132&&z>-134&&z<215||x<-110&&x>-160&&z>-66&&z<95);const s=4+rn()*4.5+(r>300?2:0);o3.position.set(x,s*.85,z);o3.scale.set(s,s*(.9+rn()*.35),s);o3.rotation.y=rn()*6;o3.updateMatrix();im.setMatrixAt(i,o3.matrix)}im.frustumCulled=false;add_(S,im);
    // parking structure on the west, practice fields to the south, as they sit in the overhead pictures
    for(let i=0;i<4;i++){box(31,1.3,143,-(HX+101),1.6+i*3,14,creamD);if(i<3)box(30,1.7,142,-(HX+101),3.1+i*3,14,dark)}{const gm=new T.MeshStandardNodeMaterial(),q=uv(),w5=step(abs(fract(q.y.mul(12)).sub(.5)),.035);gm.colorNode=mix(vec3(.050,.110,.030),vec3(.6,.62,.6),w5.mul(step(.06,q.x)).mul(step(q.x,.94)));gm.roughnessNode=float(.95);c.amb(gm);for(const[x,z,w,d]of[[-133,158,52,100],[-82,166,50,86],[74,160,34,70]]){const o=add(new T.PlaneGeometry(w,d),gm);o.rotation.x=-Math.PI/2;o.position.set(x,-.1,z)}}
    const rf=conc([.33,.25,.17]);for(let i=0;i<26;i++){const a=i/26*6.283+rn()*.2,r=205+rn()*150,w=22+rn()*34,d=16+rn()*20,h=9+rn()*11,x=Math.cos(a)*r,z=Math.sin(a)*r;if(z>90&&Math.abs(x)<175||x<-100&&z>-85&&z<115)continue;bbox(w,h,d,x,h/2,z,bkW);box(w+1,.8,d+1,x,h+.3,z,rf)}}
  return{sh,sd,bh,bd,uh,ud,rfh,bz}}
const add_=(S,o)=>S.add(o);
