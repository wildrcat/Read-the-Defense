// The second stadium: a brick horseshoe on the plains. One long lower rake with cut corners, a tall upper deck and press box on the west,
// a club tier and upper deck on the east, a two level south end under a dark metal canopy with a 170 by 50 foot board, and an open north end.
// Axes: north is downfield at the start of a game (-z), east is +x, the home bench is on the west (-x).
import * as T from 'three/webgpu';
import {texture,uv,vec2,vec3,float,mix,smoothstep,positionWorld,positionLocal,fract,floor,abs,mod,step,max,min,select,rand,hash,instanceIndex,normalWorld} from 'three/tsl';
const HX=35.5,HZ=62.4,C=4.2;
const V8=[[HX,-(HZ-C)],[HX,HZ-C],[HX-C,HZ],[-(HX-C),HZ],[-HX,HZ-C],[-HX,-(HZ-C)],[-(HX-C),-HZ],[HX-C,-HZ]],r2=Math.SQRT1_2,
  EN=[[1,0],[r2,r2],[0,1],[-r2,r2],[-1,0],[-r2,-r2],[0,-1],[r2,-r2]]; // outward normal of the edge that starts at each corner
const miter=i=>{const a=EN[(i+7)%8],b=EN[i],k=1+a[0]*b[0]+a[1]*b[1];return[(a[0]+b[0])/k,(a[1]+b[1])/k]};
// a run of edges. Offsets use the mitred corner vector so every tier keeps its crisp cut corners, shading uses the flat face
const run=(from,n,step)=>{const o=[];for(let e=0;e<n;e++){const i=(from+e)%8,j=(i+1)%8,A=V8[i],B=V8[j],m=miter(i),k=miter(j),f=EN[i],L=Math.hypot(B[0]-A[0],B[1]-A[1])*(e%2||n===1?1:1),c=Math.max(2,Math.round(Math.max(L,14)/step));for(let q=0;q<=c;q++){const t=q/c;o.push({x:A[0]+(B[0]-A[0])*t,z:A[1]+(B[1]-A[1])*t,nx:m[0]+(k[0]-m[0])*t,nz:m[1]+(k[1]-m[1])*t,fx:f[0],fz:f[1]})}}return o};
const line=(side,half,step)=>{const nx=side,n=Math.max(2,Math.round(half*2/step)),o=[];for(let i=0;i<=n;i++){const t=i/n*2-1;o.push({x:nx*HX,z:t*nx*half,nx,nz:0,fx:nx,fz:0,t,ax:'z',sg:nx})}return o};
export const RING=s=>run(0,8,s),NORTH=s=>run(5,3,s),SOUTH=s=>run(1,3,s),EAST=s=>run(0,1,s),WEST=s=>run(4,1,s);
// rows and lengths are set so the benches add up to the official 80,126
export const PDECKS=[
 {id:'ew',path:s=>[EAST(s),WEST(s)],d:.7,h:1.95,rows:64,dp:.735,rise:.272,ld:r=>r>54?.26+(r-54)*.02:.02},
 {id:'n',path:s=>[NORTH(s)],d:.7,h:1.95,rows:64,dp:.735,rise:.272,ld:()=>.02},
 {id:'s1',path:s=>[SOUTH(s)],d:.7,h:1.95,rows:26,dp:.80,rise:.30,ld:r=>r>22?.2:.02},
 {id:'s2',path:s=>[SOUTH(s)],d:21.6,h:13.1,rows:22,dp:.84,rise:.44,ld:r=>r>12?.14+(r-12)*.045:.04},
 {id:'w',path:s=>[line(-1,52.056,s)],d:41.5,h:22.4,rows:43,dp:.80,rise:.50,slant:.03,ld:r=>.02+r*.002},
 {id:'ec',path:s=>[line(1,55,s)],d:41,h:21.7,rows:12,dp:.84,rise:.40,ld:r=>r>6?.28+(r-6)*.05:.08},
 {id:'eu',path:s=>[line(1,55,s)],d:48.5,h:31.2,rows:25,dp:.80,rise:.54,slant:.03,ld:r=>.02+r*.002}];
/* the sun over the plains: the home emblem, drawn once and used on the field, the pylons and the back of the board */
export function emblem(g,x,y,r,a,b){g.save();g.translate(x,y);const sun=(k)=>{g.beginPath();for(let i=0;i<32;i++){const t=i/32*6.2832,q=(i%2?.68:1)*k;g[i?'lineTo':'moveTo'](Math.cos(t)*q,Math.sin(t)*q)}g.closePath();g.fill()};g.fillStyle=b;sun(r*1.09);g.beginPath();g.arc(0,0,r*.80,0,7);g.fill();g.fillStyle=a;sun(r);g.fillStyle=b;g.beginPath();g.arc(0,0,r*.60,0,7);g.fill();g.fillStyle=a;g.beginPath();g.arc(0,0,r*.52,0,7);g.fill();g.fillStyle=b;for(const[h,w]of[[.05,.50],[.21,.46],[.36,.36]])g.fillRect(-r*w,r*h,r*w*2,r*.075);g.restore()}
export function buildPrairie(c){const{S,add,sweep,at,conc,led,glass,dark,cnc,canvas,D,q,tx,U,VN}=c,K=Object.fromEntries(D.map(k=>[k.id,k])),end=k=>[k.d+k.rows*k.dp,k.h+k.rows*k.rise];
  const cream=conc([.47,.42,.33]),creamD=conc([.27,.24,.19]),soff=conc([.13,.125,.115]),metal=conc([.085,.095,.115],{r:.42,e:1}),steel=conc([.34,.35,.37],{r:.4,e:1}),crim=conc(VN.paint,{r:.55});
  // brick with pale stone courses, and tall window bays where o.win asks for them
  const brick=(o={})=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,n=texture(tx.noise,vec2(u,v).div(7)).r,f=texture(tx.noise,vec2(u,v.mul(3)).div(1.9)).g,B=vec3(.235,.066,.036).mul(n.mul(.5).add(.72)).mul(f.mul(.35).add(.82)),st=vec3(.47,.42,.33).mul(n.mul(.3).add(.82));
    const bays=abs(fract(u.div(6.2)).sub(.5)).mul(6.2),fl=fract(v.div(5.2)),win=step(bays,1.75).mul(step(.20,fl)).mul(step(fl,.80)).mul(step(o.from??1.5,v)).mul(step(v,o.to??0)),arch=o.arch?step(bays,2.0).mul(step(v,float(5.2).add(float(4).sub(bays.mul(bays)).max(0).sqrt()))):float(0),ar2=o.arch?step(bays,2.5).mul(step(v,float(5.4).add(float(6.25).sub(bays.mul(bays)).max(0).sqrt()))):float(0),
      band=max(step(abs(fract(v.div(5.2)).sub(.94)),.045).mul(o.band??1),step(v,1.1));
    m.colorNode=mix(mix(mix(B,st,max(band,ar2)),vec3(.030,.036,.045),win),vec3(.02,.02,.022),arch);m.emissiveNode=vec3(.9,.62,.36).mul(max(win.mul(step(.45,rand(floor(vec2(u.div(6.2),v.div(5.2)))))).mul(.35),arch.mul(.30))).mul(U.lamp);m.roughnessNode=mix(float(.86),float(.15),win);return c.amb(m)};
  const bk=brick(),bkA=brick({arch:1,from:9,to:19}),bkW=brick({from:6,to:60}),box=(w,h,d,x,y,z,m,ry=0)=>{const o=add(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.y=ry;return o};
  // boxes keep real metre texture coordinates so the brick is one size everywhere
  const bbox=(w,h,d,x,y,z,m)=>{const g=new T.BoxGeometry(w,h,d),a=g.attributes.uv,N=g.attributes.normal;for(let i=0;i<a.count;i++){const s=Math.abs(N.getX(i))>.5?d:w,t=Math.abs(N.getY(i))>.5?d:h;a.setXY(i,a.getX(i)*s,a.getY(i)*t)}const o=add(g,m);o.position.set(x,y,z);return o};
  const E=RING(4),nP=NORTH(4),sP=SOUTH(4),wl=K.w.path(6)[0],el=K.ec.path(6)[0],[bd,bh]=end(K.ew),[wd,wh]=end(K.w),[cd,ch]=end(K.ec),[ud,uh]=end(K.eu),[ad,ah]=end(K.s1),[sd,sh]=end(K.s2);
  // ---- lower bowl: parapet, walk along the top, and the brick outside
  add(sweep(nP,[[bd+.5,bh],[bd+.5,bh+1.2],[bd+.9,bh+1.2],[bd+.9,bh+.1],[bd+4.6,bh+.1],[bd+4.6,bh+1.3],[bd+5,bh+1.3]]),cream);add(sweep(nP,[[bd+5,0],[bd+5,bh+1.3]]),bkA);
  for(const p of[EAST(4),WEST(4)])add(sweep(p,[[bd+.5,bh],[bd+.5,bh+3.6]]),cnc);
  // stepped walls where the long side stands stop and the lower south end begins
  for(const i of[1,4]){const m=miter(i),A=V8[i],P=[],Uu=[],I=[],n=14;for(let k=0;k<=n;k++){const d=.7+(bd-.7)*k/n,h=1.95+(d-.7)/.735*.272+.9,lo=d<ad?1.95+(d-.7)/.8*.30-.3:d<sd?(d<21.6?ah-.3:13.1+(d-21.6)/.84*.44-3.6):0;P.push(A[0]+m[0]*d,h,A[1]+m[1]*d,A[0]+m[0]*d,Math.min(h,lo),A[1]+m[1]*d);Uu.push(d,h,d,lo);if(k){const b=k*2;I.push(b-2,b-1,b,b,b-1,b+1)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uu,2));g.setIndex(I);g.computeVertexNormals();add(g,cream)}
  // ---- west: upper deck, ribbon on its lip, press box along the top with a crimson pylon at each end
  const rib=led([VN.NAME,'MAKE SOME NOISE','EVERY DOWN','DEFENSE'],['#f2f4f8',VN.css],96,1.35);
  const deck=(p,k,e,lip,un)=>{const w=(pr,m)=>add(sweep(p,pr,k.slant||0,k.d),m);w([[k.d-.4,k.h-1.3],[k.d-.4,k.h+.05]],lip);w([[k.d-.4,k.h+.05],[k.d-.4,k.h+.85]],cream);w([[k.d-.4,k.h-1.3],[e[0]+.6,un]],soff);
    for(const pt of[p[0],p[p.length-1]]){const a=at(pt,k.d-.4,k.slant||0,k.d),b=at(pt,e[0]+1,k.slant||0,k.d),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([a.x,k.h+.85,a.z,b.x,e[1]+1.3,b.z,a.x,k.h-1.3,a.z,b.x,un-1,b.z],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,3,26,9,0,0,26,0],2));g.setIndex([0,2,1,1,2,3]);g.computeVertexNormals();add(g,cream)}return w};
  {const w=deck(wl,K.w,[wd,wh],rib,wh-3.2);w([[wd+.6,wh+.1],[wd+.6,wh+1.4],[wd+1.1,wh+1.4],[wd+1.1,wh-9]],creamD);
    // three floors of glass between pale stone bands
    const px=-(HX+wd+2.2);bbox(8.4,14.4,70,px,wh+6.6,0,cream);for(let i=0;i<3;i++){for(const s of[1,-1]){const g=add(new T.PlaneGeometry(68,2.6),glass);g.position.set(px+s*4.26,wh+3.5+i*4.1,0);g.rotation.y=s*Math.PI/2}box(8.9,.7,70.6,px,wh+5.4+i*4.1,0,creamD)}
    for(let i=0;i<=17;i++)box(.35,12.6,.4,px+4.36,wh+7,-34+i*4,cream);box(9.6,.6,71.4,px,wh+14,0,metal);
    const pt=canvas(256,640,(g,W,H)=>{g.fillStyle=VN.css;g.fillRect(0,0,W,H);emblem(g,W/2,H*.40,92,'#f6f1e4',VN.css)}),pm=new T.MeshStandardNodeMaterial();pm.colorNode=texture(pt).rgb;pm.emissiveNode=texture(pt).rgb.mul(U.lamp).mul(.55);pm.roughnessNode=float(.6);for(const s of[-1,1]){box(8.8,18.6,7.4,px,wh+8.8,s*38.8,crim);for(const f of[1,-1]){const o=add(new T.PlaneGeometry(7.2,18),pm);o.position.set(px+f*4.46,wh+8.8,s*38.8);o.rotation.y=f*Math.PI/2}}
    // legs, ramps and stair towers behind
    for(let i=0;i<10;i++)box(1.4,wh-5,1.4,-(HX+wd-3),(wh-5)/2,-54+i*12,creamD);for(const z of[-52,-20,20,52]){bbox(10,wh+2,11,-(HX+wd+6),wh/2+1,z,bkW);box(10.6,1.1,11.6,-(HX+wd+6),wh+2.3,z,cream)}}
  // ---- east: suites, twelve rows of club seats, more suites, the upper deck, flags on top, and the four brick towers outside
  {const w=deck(el,K.ec,[cd,ch],led([VN.NAME+' FOOTBALL','LOUD AND PROUD','EARN IT'],['#f2f4f8',VN.css],96,1.35),K.ec.h-1.6);w([[cd+.5,ch],[cd+.5,ch+4]],glass);
    const v=deck(el,K.eu,[ud,uh],cream,uh-3.2);v([[ud+.6,uh+.1],[ud+.6,uh+1.4],[ud+1.1,uh+1.4],[ud+1.1,uh-7]],creamD);add(sweep(el,[[bd+.7,bh-2],[bd+.7,K.eu.h-2]]),cnc);
    for(let i=0;i<10;i++)box(1.2,uh-4,1.2,HX+ud-2,(uh-4)/2,-52+i*11.6,creamD);const x=HX+ud+5.5;for(const z of[-47,-16,16,47]){bbox(11.5,uh+1.5,13.5,x,(uh+1.5)/2,z,bkW);for(const s of[-1,1])box(3.4,5.4,3.4,x+4.6,uh+3.2,z+s*5.6,cream);box(12.2,1.2,14.2,x,uh+1.9,z,cream);box(12,1,14,x,12.5,z,cream)}
    for(const y of[14,22,30,37])box(9,.8,96,x-1.5,y,0,creamD);bbox(9,11,108,x-1,5.5,0,bkA)}
  // ---- south: loge glass behind the lower rows, the balcony, an open concourse, and the canopy that wraps the corners
  add(sweep(sP,[[ad+.4,ah],[ad+.4,ah+2.7]]),glass);add(sweep(sP,[[K.s2.d-.5,11.6],[K.s2.d-.5,12.9]]),led([VN.NAME,'THIRD DOWN','GET LOUD'],['#f2f4f8',VN.css],80,1.3));add(sweep(sP,[[K.s2.d-.5,12.9],[K.s2.d-.5,13.9]]),cream);add(sweep(sP,[[K.s2.d-.5,11.6],[ad+.4,ah+2.6]]),soff);
  add(sweep(sP,[[sd+.4,sh],[sd+.4,sh+1.1],[sd+8,sh+1.1]]),cream);add(sweep(sP,[[sd+8,sh],[sd+8,sh+6]]),cnc);
  add(sweep(sP,[[sd-5.6,sh+7.0],[sd+20,sh+8.6]]),soff);add(sweep(sP,[[sd-5.6,sh+7.0],[sd-5.6,sh+8.3],[sd+20,sh+10.6],[sd+20.4,sh+8.6]]),metal);
  {const P=[];for(const p of SOUTH(9)){const a=at(p,sd+.2);P.push(a)}for(const a of P)box(.5,7.2,.5,a.x,sh+3.8,a.z,steel);}
  add(sweep(sP,[[sd+19,0],[sd+19,sh+8.8]]),bkA);
  for(const s of[-1,1]){bbox(13,sh+12,13,s*31,(sh+12)/2,HZ+sd+23,bkW);box(14,1.2,14,s*31,sh+12.4,HZ+sd+23,cream)}
  // the back of the big board, seen from the plaza
  {const bt=canvas(1024,320,(g,W,H)=>{g.fillStyle='#d9ccb0';g.fillRect(0,0,W,H);g.fillStyle='#3b3f47';for(let i=0;i<3;i++)g.fillRect(250+i*180,70,164,190);emblem(g,120,170,84,VN.css,'#f6f1e4');emblem(g,904,170,84,VN.css,'#f6f1e4');g.fillStyle=VN.css;g.font='600 44px "Saira Condensed",Arial';g.textAlign='center';g.fillText(VN.NAME+' STADIUM',W/2,48)}),m=new T.MeshStandardNodeMaterial();m.colorNode=texture(bt).rgb;m.roughnessNode=float(.8);const o=add(new T.PlaneGeometry(53,16.6),m);o.position.set(0,sh+17.6,HZ+sd+6.2);
    for(let i=0;i<7;i++)box(1.1,10,1.1,-24+i*8,sh+6,HZ+sd+4.6,steel);box(53.4,.9,3.2,0,sh+26.1,HZ+sd+4.4,cream)}
  // ---- the town around it: lawns and lots, streets of trees, campus brick
  {const g=new T.RingGeometry(66,415,64,3);g.rotateX(-Math.PI/2);const m=new T.MeshStandardNodeMaterial(),p=positionWorld,n=texture(tx.noise,p.xz.div(160)).r,n2=texture(tx.noise,p.xz.div(31)).g,lot=step(.56,n),gx=max(step(abs(fract(p.x.div(118)).sub(.5)).mul(118),4.5),step(abs(fract(p.z.div(134)).sub(.5)).mul(134),4.5));m.colorNode=mix(mix(vec3(.060,.095,.030),vec3(.21,.205,.19),lot),vec3(.12,.12,.125),gx).mul(n2.mul(.5).add(.72));m.roughnessNode=float(.95);c.amb(m);const o=add(g,m);o.position.y=-.25;
    let sd_=7;const rn=()=>(sd_=(sd_*16807)%2147483647)/2147483647,N=q.taa?620:300,tg=new T.IcosahedronGeometry(1,1),tm=new T.MeshStandardNodeMaterial();{const a=tg.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=1+.16*Math.sin(x*7+y*5)+.12*Math.sin(z*9-y*4);a.setXYZ(i,x*k,y*k*.92,z*k)}tg.computeVertexNormals()}tm.colorNode=mix(vec3(.030,.056,.018),vec3(.075,.115,.032),hash(instanceIndex)).mul(normalWorld.y.mul(.35).add(.75));tm.roughnessNode=float(.95);c.amb(tm);
    const im=new T.InstancedMesh(tg,tm,N),o3=new T.Object3D();for(let i=0;i<N;i++){let r,a,x,z;do{a=rn()*6.283;r=138+Math.pow(rn(),.75)*262;x=Math.cos(a)*r;z=Math.sin(a)*r}while(Math.abs(x)<128&&Math.abs(z)<146);const s=4+rn()*4.5+(r>300?2:0);o3.position.set(x,s*.85,z);o3.scale.set(s,s*(.9+rn()*.35),s);o3.rotation.y=rn()*6;o3.updateMatrix();im.setMatrixAt(i,o3.matrix)}im.frustumCulled=false;add_(S,im);
    const rf=conc([.33,.25,.17]);for(let i=0;i<26;i++){const a=i/26*6.283+rn()*.2,r=205+rn()*150,w=22+rn()*34,d=16+rn()*20,h=9+rn()*11,x=Math.cos(a)*r,z=Math.sin(a)*r;bbox(w,h,d,x,h/2,z,bkW);box(w+1,.8,d+1,x,h+.3,z,rf)}}
  return{sh,sd,bh,bd,uh,ud}}
const add_=(S,o)=>S.add(o);
