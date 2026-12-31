// The sixth stadium: burnt orange and white in the Texas hill country. A long bench seat bowl open at the south, one very tall upper deck leaning over the west side,
// a lower one that starts on the east and curves round the north with a band of orange club seats beneath it, and across the south a hundred metre curved screen between two brick towers.
// Traced from three aerial photographs: each camera was solved from the yard numbers and the corners of the field to under a pixel, and the decks triangulated between them. 100,119 seats.
import * as T from 'three/webgpu';
import {texture,uv,vec2,vec3,float,mix,smoothstep,fract,floor,abs,step,max,min,rand,hash,instanceIndex,positionLocal} from 'three/tsl';
import {plan,pt,kit} from './plan.js';
const LO=[[36.4,58,78,61],[36.4,30,79,32],[36.4,0,79.5,0],[36.4,-34,79,-36],[36.4,-50,76.5,-59],[35.2,-57,68,-78],[31,-59.6,51,-93.5],[18,-60,28,-100.5],[0,-60,0,-102],[-18,-60,-27,-100.5],[-31,-59.6,-49,-94.5],[-35.2,-57,-68,-80],[-36.4,-50,-77,-60],[-36.4,-34,-79,-36],[-36.4,0,-79,0],[-36.4,30,-79,32],[-36.4,58,-78,61]];
const PL=plan(LO,42.5,{A:10.6,ref:[0,-60],ph:.5}),SN=(x,z)=>PL.sOf(x,z)/12.4;
// the upper deck on the east and round the north; the club band under it; the great west deck
const UP=plan([[84,76,100,79],[84.5,40,101,41],[84.5,0,101.5,0],[84,-36,101,-38],[82,-58,99,-70],[77,-80,91.5,-96],[66,-98,76.5,-114],[48,-110,55.5,-126.5],[25,-115.5,28.5,-132.5],[0,-117,0,-134.5],[-25,-116,-29,-133],[-45,-112,-53,-128.5],[-62,-104,-74,-119.5],[-72,-96,-87,-110]],17,{A:9.4,ref:[0,-117]});
const CL=plan([[64,-84,72,-88],[52,-95,60,-103],[29,-102.5,33,-113.5],[0,-103.5,0,-115],[-28,-102.5,-32,-113.5],[-51,-96.5,-58,-106],[-70,-82.5,-79,-90],[-77,-70,-86,-76]],11.4,{A:8.6,ref:[0,-103.5]});
const WU=plan([[-68.8,71,-104,81],[-74.2,41,-110.5,46.5],[-77,10,-113.5,11],[-76.4,-19,-113.5,-22],[-73.4,-46,-110,-53],[-68,-73,-104,-83]],36.2,{A:15.6,ref:[-77,-1]});
// the south end: a stand on the field, a second one behind it, and a wedge at each corner
const both=q=>[...q.map(([a,b,c,d])=>[-a,b,-c,d]).reverse(),...q.slice(q[0][0]===0?1:0)];
const S1=plan(both([[0,65.6,0,79.6],[14,65.4,15,79.2],[33.6,64.3,38.4,76.2]]),14,{A:11.4,ref:[0,65.6],ph:.5});
const S2=plan(both([[0,82.2,0,91.8],[20,81.2,21.5,90.6],[35,78.4,39,87.4]]),9.6,{A:11.4,ref:[0,82.2],ph:.5});
const sw_=q=>q.map(([a,b,c,d])=>[-a,b,-c,d]),SQ=[[35.4,64,59,66.5],[36.6,70,57.5,77.5],[40.6,76.6,53.5,88.4]];
const SE=plan(SQ,22,{A:9.6,ref:[38.6,68]}),SW=plan(sw_(SQ),22,{A:9.6,ref:[-38.6,68]});
const of=(f,k=0)=>s=>[f(s).map(p=>({...p,k}))];
export const RING=s=>{const a=PL(s),b=[];for(let i=0;i<=16;i++)b.push({x:-36.4+72.8*i/16,z:62.2,nx:0,nz:1,fx:0,fz:1,s:0,k:0});return[...a,{...a[a.length-1],z:62.2},...b,{...a[0],z:62.2},{...a[0]}]};export const sAt=p=>p.s;
export const PATTERN=[()=>0,()=>1];
const low=()=>.02,sh=(a,k=.035)=>r=>r>a?.08+(r-a)*k:.03;
export const DECKS=[
 {id:'l',path:of(PL),d:.7,h:2.0,rows:55,dp:.75,rise:.292,A:10.6,seat:.3515,ld:sh(46,.045)},
 {id:'c',path:of(CL,1),d:.5,h:20.4,rows:12,dp:.86,rise:.46,A:8.6,seat:.52,ld:sh(6)},
 {id:'u',path:of(UP),d:.5,h:26.6,rows:22,dp:.76,rise:.408,A:9.4,seat:.3515,ld:low},
 {id:'w',path:of(WU),d:.5,h:28.2,rows:48,dp:.75,rise:.590,A:15.6,seat:.3515,ld:low},
 {id:'s1',path:of(S1,1),d:.4,h:2.2,rows:18,dp:.77,rise:.345,A:11.4,seat:.3515,ld:low},
 {id:'s2',path:of(S2,1),d:.5,h:10.3,rows:9,dp:.98,rise:.42,A:11.4,seat:.5,ld:sh(6)},
 {id:'se',path:of(SE),d:.8,h:2.2,rows:28,dp:.75,rise:.385,A:9.6,seat:.3515,ld:low},{id:'sw',path:of(SW),d:.8,h:2.2,rows:28,dp:.75,rise:.385,A:9.6,seat:.3640,ld:low}];
// where the big screen stands, west to east, and the terraces under it
const BD=plan(both([[0,94.6,0,98.6],[24.6,93.4,25.2,97.4],[36,90.4,37.4,94.2]]),4,{A:10,ref:[0,94.6]});
DECKS.push({id:'t',lo:1e-6,path:of(S2),d:9.4,h:14.3,rows:2,dp:1.1,rise:0,A:11.4,ld:()=>.25});
// the open terraces of the pavilions on either side of the screen, and the patios in the corners
const line=(x0,x1,z,dir)=>s=>[Array.from({length:7},(_,i)=>{const x=x0+(x1-x0)*i/6;return{x,z,nx:0,nz:1,fx:0,fz:1,s:(i/6*.8+.1)*12.4-6.2,k:0}})];
for(const sx of[1,-1]){for(const y of[14.9,20.1,25.3,30.5,35.7])DECKS.push({id:'v'+sx+y,lo:1e-6,path:line(sx*37.5,sx*47.5,80.6),d:.4,h:y,rows:2,dp:1.1,rise:0,A:12.5,ld:()=>.3});DECKS.push({id:'q'+sx,lo:1e-6,path:line(sx*56,sx*74,68),d:.5,h:14.1,rows:3,dp:2.6,rise:0,A:22,ld:()=>.04})}
/* the home emblem: a live oak on its patch of ground */
export function emblem(g,x,y,r,a,b){g.save();g.translate(x,y);const tree=(k,c)=>{g.fillStyle=c;const C=(u,v,q)=>{g.beginPath();g.arc(u*r,v*r,(q+k)*r,0,7);g.fill()};for(const[u,v,q]of[[-.62,-.12,.27],[-.34,-.36,.33],[.04,-.46,.36],[.40,-.34,.32],[.66,-.10,.26],[0,-.14,.34],[-.30,-.08,.26],[.32,-.06,.26]])C(u,v,q);
    g.beginPath();g.moveTo((-.12-k)*r,-.1*r);g.quadraticCurveTo((-.10-k)*r,.42*r,(-.40-k)*r,(.66+k)*r);g.lineTo((.40+k)*r,(.66+k)*r);g.quadraticCurveTo((.10+k)*r,.42*r,(.12+k)*r,-.1*r);g.closePath();g.fill()};
  tree(.075,b);tree(0,a);g.strokeStyle=b;g.lineCap='round';g.lineWidth=.045*r;for(const[x0,y0,x1,y1,x2,y2]of[[-.05,.12,-.10,-.10,-.42,-.20],[.05,.12,.12,-.12,.44,-.20],[0,.05,.0,-.2,.05,-.50]]){g.beginPath();g.moveTo(x0*r,y0*r);g.quadraticCurveTo(x1*r,y1*r,x2*r,y2*r);g.stroke()}g.restore()}
const BO='#bf5700';
export function build(c){const{add,sweep,led,q,tx,U,VN,conc,canvas,amb,glassy}=c,K=Object.fromEntries(DECKS.map(k=>[k.id,k])),k_=kit(c),{box,bbox,sheet,end,shell,suites,print,plane,many,unit,mouths,ground,trees}=k_;
  const pale=conc([.56,.54,.49]),grey=conc([.36,.355,.34]),steel=conc([.50,.51,.52],{r:.5}),soff=conc([.075,.072,.068]),dk=conc([.022,.022,.024],{r:.6}),burnt=conc([.40,.082,.010],{r:.6}),white=conc([.66,.65,.62]),flat=conc([.13,.13,.13]),roofM=conc([.055,.060,.066],{r:.7}),sg=suites(4.6,.7),tile=conc([.30,.085,.045]);
  // the tan brick everything outside is made of: storeys of dark openings between brick piers, with pale bands at each floor
  const skin=(bay,fl,open=1)=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,n=texture(tx.noise,vec2(u,v).div(8)).r,b=abs(fract(u.div(bay)).sub(.5)).mul(bay),f=v.div(fl),o=step(b,bay*.5-1.0).mul(step(.20,fract(f))).mul(step(fract(f),.84)).mul(open),mu=step(.05,fract(u.div(1.6))).mul(step(.06,fract(f.mul(3)))),bd=step(.90,fract(f)),co=step(.5,fract(v.div(.62))),k=rand(floor(vec2(u.div(bay),f)));
    m.colorNode=mix(mix(vec3(.43,.235,.098).mul(n.mul(.45).add(.76)).mul(co.mul(.07).add(.96)),vec3(.52,.47,.38),bd),mix(vec3(.05,.05,.052),vec3(.030,.040,.048),mu),o);m.roughnessNode=mix(float(.86),float(.35),o);amb(m);m.emissiveNode=m.emissiveNode.add(vec3(.92,.62,.32).mul(o).mul(k.mul(.5).add(.12)).mul(U.lamp).mul(mix(float(.40),float(.06),U.sunOn)));return m};
  const brick=skin(6.4,6.2),brickT=skin(4.4,5.2),brickS=skin(5,7,0);
  const glR=(()=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide,transparent:true,depthWrite:false});m.colorNode=vec3(.34,.40,.43);m.opacityNode=float(.32);m.roughnessNode=float(.2);return amb(m)})();
  const buffC=conc([.42,.38,.31]);
  const L=PL(3.6),Up=UP(3.6),Cl=CL(3),W=WU(3.6),[ld,lh]=end(K.l),[ud,uh]=end(K.u),[wd,wh]=end(K.w),[cd,ch]=end(K.c);
  // the ways in: a pale concrete box set down into the benches with a dark opening toward the field
  const ways=(f,k,l,w,dep)=>{mouths(f,k,l,buffC,pale,w,dep);many(unit,dk,l.map(([n,r])=>{const p=f.at((n+.5)*12.4+1.9/f.A*12.4),[x,z]=pt(p,k.d+r*k.dp-.03);return[x,k.h+r*k.rise+.22,z,Math.atan2(p.fx,p.fz),w-.5,1.5,.1]}))};
  /* ---- the lower bowl: a white rail along the top, two lines of openings, a dark walk behind */
  add(sweep(L,[[ld+.5,lh],[ld+.5,lh+1.1],[ld+.8,lh+1.1],[ld+.8,lh-2]]),pale);add(sweep(L,[[ld+.8,lh-.3],[ld+5.5,lh-.3]]),grey);add(sweep(L,[[ld+3.8,0],[ld+3.8,lh+4]]),dk);
  {const A=[],B=[];for(let n=Math.ceil(PL.s0);n<PL.s1-1;n++){A.push([n,19]);B.push([n,38])}ways(PL,K.l,A,2.4,3);ways(PL,K.l,B,2.4,3)}
  // ---- the club: white wall, twelve rows of orange seats, white wall again with glass behind
  add(sweep(Cl,[[0,16.6],[0,20.9],[.3,20.9]]),white);add(sweep(Cl,[[cd+.4,ch-.2],[cd+.4,ch+1.2]]),white);add(sweep(Cl,[[cd+1.8,ch],[cd+1.8,ch+3]]),sg);
  // ---- the east and north deck
  {const w=shell(Up,K.u,[ud,uh],{lip:led([VN.NAME+' FOOTBALL','BURNT ORANGE','ON THIRD DOWN GET LOUD','THE HILL COUNTRY'],['#fff1e0',BO],-96,1.3),par:white,under:soff,un:uh-3.4,back:pale,bh:1.3,drop:3.2});
   const C=[];for(let n=Math.ceil(UP.s0);n<UP.s1;n++){const p=UP.at(n*12.4),ry=Math.atan2(p.fx,p.fz);for(const[d,h]of[[1.6,25.4],[ud-1.5,uh-3.6]]){const[x,z]=pt(p,d);C.push([x,h/2,z,ry,.9,h,.9])}}many(unit,pale,C);
   add(sweep(Up,[[ud+.4,0],[ud+.4,19]]),dk);add(sweep(Up,[[2,18.4],[ud+3,18.4]]),grey);add(sweep(Up,[[ud-2,19],[ud-2,uh-3]]),suites(5.2,.8));const A=[];for(let n=Math.ceil(UP.s0);n<UP.s1-1;n++)A.push([n,2]);ways(UP,K.u,A,2.3,2.4)}
  /* ---- the west deck: forty two rows, very steep, standing on raking piers with a long open truss of lights behind */
  {shell(W,K.w,[wd,wh],{lip:led([VN.NAME+' FOOTBALL','BURNT ORANGE','DEFENSE','LOUDER'],['#fff1e0',BO],96,1.6),par:white,under:soff,un:wh-5,back:pale,bh:1.3,drop:5,lh:1.6});
   const A=[],C=[],R=[];for(let n=Math.ceil(WU.s0);n<WU.s1-1;n++)A.push([n,16]);ways(WU,K.w,A,2.4,3);
   for(let n=Math.ceil(WU.s0*2);n<=WU.s1*2;n++){const p=WU.at(n*6.2),ry=Math.atan2(p.fx,p.fz),a=pt(p,8),b=pt(p,wd-1);C.push([a[0],15,a[1],ry,1.1,30,2.4]);C.push([b[0],25.5,b[1],ry,1.1,51,2.2]);const m=pt(p,(8+wd-1)/2),l=Math.hypot(wd-9,20);R.push([m[0],36.5,m[1],ry,.8,1.6,l,0,-Math.atan2(20,wd-9)])}many(unit,pale,C);many(unit,pale,R);
   for(const y of[8.5,16,24,32,40])add(sweep(W,[[14+Math.max(0,(y-28)*1.25),y],[wd-.6,y],[wd-.6,y+1.15]]),grey);add(sweep(W,[[12,16.2],[12,27.6]]),sg);add(sweep(W,[[14,0],[14,16]]),brick);
   // the light truss
   const B=[],bar=(x,y,z,x2,y2,z2,w)=>{const dx=x2-x,dy=y2-y,dz=z2-z,l=Math.hypot(dx,dy,dz);B.push([(x+x2)/2,(y+y2)/2,(z+z2)/2,Math.atan2(dx,dz),w,w,l,0,-Math.asin(dy/l)])},n=30,P=i=>{const z=80-160*i/n;return[-(117.5+4*(1-Math.pow(z/80,2))),z]};
   for(let i=0;i<n;i++){const[a,z]=P(i),[b,z2]=P(i+1),y=60.6;for(const[ox,oy]of[[0,0],[-3,0],[0,2.6],[-3,2.6]])bar(a+ox,y+oy,z,b+ox,y+oy,z2,.24);bar(a,y,z,b,y+2.6,z2,.16);bar(a-3,y+2.6,z,b-3,y,z2,.16);bar(a,y,z,a-3,y+2.6,z,.16);if(i%3===0){bar(a-1.5,0,z,a-1.5,y,z,.9);bar(a+7,52,z,a-1.4,59,z,.35)}}many(unit,steel,B)}
  /* ---- the south end, from photographs taken on the field: orange seats either side of a dark tunnel, a burnt orange balcony that dips in the middle and sweeps up at the ends like a pair of horns,
     a second stand of boxes, a glass club with a long white fascia, and the screen */
  {const p1=S1(2.4),p2=S2(2.4),b=BD(2.4),[a1,h1]=end(K.s1),[a2,h2]=end(K.s2),rust=conc([.225,.066,.022],{r:.6}),glz=suites(3.1,.85);
   box(140,.3,60,0,.05,92,grey);add(sweep(p1,[[a1+.4,h1-.2],[a1+3.4,h1-.2]]),grey);
   // the balcony front, one ribbon whose top edge rises and falls
   {const f=p2.map(p=>{const[x,z]=pt(p,-.25),u=Math.min(1,Math.abs(x)/34);return[x,z,10.9+1.5*Math.pow(u,1.6)-.7*Math.exp(-u*u*18),8.2+1.0*Math.pow(u,2)]});sheet(f,burnt);add(sweep(p2,[[-.25,8.6],[2.6,8.4]]),soff);add(sweep(p2,[[2.6,0],[2.6,8.6]]),glz)}
   {const m=canvas(1024,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#fff';g.font='600 40px "Saira Condensed",Arial';g.textAlign='center';g.textBaseline='middle';g.letterSpacing='12px';g.fillText(VN.NAME+' FOOTBALL',w/2,h/2+2)})}
   // the club above the boxes: glass, then the white fascia, then a dark recess with lights in it
   add(sweep(p2,[[a2+.4,h2-.2],[a2+3.0,h2-.2]]),grey);add(sweep(b,[[-.2,13.6],[-.2,17.6]]),glz);add(sweep(b,[[-1.6,17.5],[2,17.6]]),soff);add(sweep(b,[[-1.6,17.5],[-1.6,20.5],[.6,20.5]]),white);add(sweep(b,[[.5,20.4],[.5,22.4]]),sg);
   // the screen house: black all over, name along the top, a tall panel at each side
   add(sweep(b,[[0,22.1],[0,40.2],[4,40.2],[4,0]]),dk);add(sweep(b,[[-.1,40.1],[-.1,40.6],[4.2,40.6]]),steel);
   {const t=print(2048,104,(g,w,h)=>{g.fillStyle='#17181b';g.fillRect(0,0,w,h);g.fillStyle='#e9e7e2';g.font='600 66px "Saira Condensed",Arial';g.textAlign='center';g.textBaseline='middle';g.letterSpacing='16px';g.fillText(VN.NAME,w*.33,h/2+4);g.fillText('STADIUM',w*.67,h/2+4);emblem(g,w/2,h/2,42,BO,'#fff')},{glow:.7});plane(48.8,2.5,0,38.2,93.05,t,Math.PI)}
   for(const sx of[1,-1]){const t=print(512,900,(g,w,h)=>{const G=g.createLinearGradient(0,0,0,h);G.addColorStop(0,'#c65c04');G.addColorStop(1,'#5a2700');g.fillStyle=G;g.fillRect(0,0,w,h);emblem(g,w/2,h*.36,170,'#fff','#8a3e00');g.fillStyle='#fff';g.textAlign='center';g.font='600 92px "Saira Condensed",Arial';g.fillText(sx>0?'LOUD':'PROUD',w/2,h*.74);g.font='400 50px "Saira Condensed",Arial';g.fillText('HILL COUNTRY',w/2,h*.84)},{glow:1.1});plane(8.2,14.4,sx*30.8,29.2,91.75,t,Math.PI+sx*.26)}
   // the way out for the teams, under the middle of the seats
   box(9.4,3.5,5.6,0,1.75,68.0,dk);box(10.4,.5,6,0,3.7,67.9,pale);for(const sx of[1,-1])box(.5,3.5,6,sx*4.95,1.75,67.9,pale);
   /* the pavilions: five open floors edged in white, glass at the back, held in a rust coloured frame whose outer leg leans */
   const post=(x,y,z,x2,y2,z2,w,d,m)=>{const L=Math.hypot(x2-x,y2-y),o=box(w,L,d,(x+x2)/2,(y+y2)/2,(z+z2)/2,m,0,-Math.atan2(x2-x,y2-y));return o};
   for(const sx of[1,-1]){const z0=80.4,dep=26,xi=36.8,xo=48.6,xc=sx*(xi+xo)/2,w=xo-xi;
    for(const y of[14.9,20.1,25.3,30.5,35.7]){box(w,.35,dep,xc,y-.2,z0+dep/2,white);box(w,1.5,.4,xc,y-.55,z0+.1,white);box(w,.9,.06,xc,y+.65,z0+.12,glR);box(w,.07,.09,xc,y+1.12,z0+.12,steel);box(w-.4,4.7,.3,xc,y+2.4,z0+4.6,glz);box(.4,1.5,dep,sx*xi,y-.55,z0+dep/2,white);box(.4,1.5,dep,sx*xo,y-.55,z0+dep/2,white)}
    box(w+.6,1.3,dep+.6,xc,40.5,z0+dep/2,white);box(w-1,25.8,dep-5,xc,27.2,z0+dep/2+2.4,glz);for(const x of[xi+.3,xo-.3])for(const z of[z0+.7,z0+9,z0+17])box(.55,26,.55,sx*x,27.2,z,white);
    // the frame
    post(sx*(xo+.9),13,z0-.4,sx*(xo+3.4),42.0,z0-.4,1.7,2.2,rust);box(w+5.2,1.5,2.2,sx*(xi+xo+3.4)/2,41.5,z0-.4,rust);box(1.4,28,1.9,sx*(xi-.4),28.2,z0-.4,rust);box(1.6,1.5,dep,sx*(xo+3.2),41.5,z0+dep/2,rust);
    // the solid base under it
    box(w+4,14.6,dep-3,xc+sx*1.4,7.3,z0+dep/2+3,pale);
    // brick tower with a round glass top and a wide pale brim
    const T_=(rt,rb,h,y,sg_,m)=>{const g=new T.CylinderGeometry(rt,rb,h,sg_,1,true),a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*rt*6.28,a.getY(i)*h);const o=add(g,m);o.position.set(sx*61,y,108.5);return o};T_(7.4,7.4,28,14,8,brickS);T_(6.9,6.9,8,32,28,brickT);T_(6.6,6.6,4,38,28,glz);for(const[R,t,y]of[[7.8,.9,28],[7.3,.8,36],[8.8,.9,40.4]]){const o=add(new T.CylinderGeometry(R,R*.93,t,32),pale);o.position.set(sx*61,y,108.5)}
    /* the corner: pale concrete walls stepping down from an open patio to the end of the side stand, dark red rails, a small shaded bar */
    const cW=conc([.47,.455,.42]);box(24,14,12,sx*65,7,74,cW);box(24,.15,12,sx*65,14.05,74,grey);box(9,9.4,3.4,sx*68.5,4.7,64.6,cW);box(8,5.4,3.0,sx*56,2.7,63.2,cW);
    const RL=[];const rail=(x,z,x2,z2,y)=>{const L=Math.hypot(x2-x,z2-z),ry=Math.atan2(x2-x,z2-z);for(const k of[.45,.8,1.15])RL.push([sx*(x+x2)/2,y+k,(z+z2)/2,sx*ry,.05,.05,L]);const n=Math.round(L/1.6);for(let i=0;i<=n;i++)RL.push([sx*(x+(x2-x)*i/n),y+.6,z+(z2-z)*i/n,0,.05,1.2,.05])};rail(53,68.1,77,68.1,14.1);rail(53,68.1,53,80,14.1);rail(64,63,73,63,9.4);rail(52,61.8,60,61.8,5.4);many(unit,rust,RL);
    box(8,.3,5,sx*68,17.6,76,white);for(const x of[64.4,71.6])for(const z of[74,78])box(.3,3.5,.3,sx*x,15.8,z,burnt);box(5.5,1.1,.7,sx*68,14.6,74.6,white)}
   // the wedges of benches in the corners stop at plain pale walls
   for(const[f,k]of[[SE,K.se],[SW,K.sw]]){const p=f(3),[a,h]=end(k);add(sweep(p,[[a+.4,h-.2],[a+.4,h+1.0],[a+.7,h+1.0],[a+.7,0]]),pale);for(const t of[p[0],p[p.length-1]]){const S=[];for(let i=0;i<=6;i++){const d=.2+(a+.4)*i/6;S.push([...pt(t,d),k.h+d*(k.rise/k.dp)+.55,0])}sheet(S,pale)}}
   for(const[q_,a,h,sl]of[[p1,a1,2.2,.448],[p2,a2,10.3,.43]])for(const t of[q_[0],q_[q_.length-1]]){const S=[];for(let i=0;i<=6;i++){const d=(a+.4)*i/6;S.push([...pt(t,d),h+d*sl+.6,h>5?h-2:0])}sheet(S,pale)}
   // a low white tent and the practice field beyond
   if(!q.inside){const gm=conc([.045,.115,.035]);const o=add(new T.PlaneGeometry(46,88),gm);o.rotation.x=-Math.PI/2;o.position.set(30,-.08,168);box(26,6,40,-24,3,160,white)}}
  /* ---- the outside: arcades of tan brick, square stair towers, and round towers with flat grey roofs at the corners */
  if(!q.inside){const run=(P,h,m)=>sheet(P.map(([x,z])=>[x,z,h,0]),m),cop=(P,h)=>sheet(P.map(([x,z])=>[x,z,h+1.1,h-.2]),pale);
   const E_=[[107,98],[107.5,40],[108,-10],[107.5,-60],[106,-104]],N1=[[69,-143],[40,-146.5],[8,-147.5],[-28,-147.5],[-62,-146]];for(const P of[E_,N1]){run(P,24,brick);cop(P,24)}
   box(9,.4,196,103.5,24,-3,flat);box(130,.4,11,4,24,-141.6,flat);{const g=[[101,-111],[92,-124],[80,-134]];sheet(g.map(([x,z])=>[x,z,19,5]),sg)}
   for(let i=0;i<4;i++){bbox(10,30,8.4,107.5,15,-14-i*13.4,brickS);box(10.8,1,9.2,107.5,30.4,-14-i*13.4,roofM)}
   for(const[x,z]of[[10,-146],[-40,-147]]){bbox(15,30,13,x,15,z,brickT);box(16.4,1.2,14.4,x,30.6,z,white);box(14.6,.3,12.6,x,31.4,z,roofM)}
   for(const[x,z,r,h]of[[108,-110,7.6,33],[77,-141,7.6,33],[108.5,104,7.6,31],[-72,-143,7,33],[-98,-128,6.6,33]]){const g=new T.CylinderGeometry(r,r,h*.62,8,1,true),g2=new T.CylinderGeometry(r*.86,r*.86,h*.36,28,1,true);for(const[G,hh]of[[g,h*.62],[g2,h*.36]]){const a=G.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*r*6.28,a.getY(i)*hh)}const a=add(g,brickS),b=add(g2,brickT);a.position.set(x,h*.31,z);b.position.set(x,h*.80,z);const cy=(R,t,y,m)=>{const o=add(new T.CylinderGeometry(R,R,t,32),m);o.position.set(x,y,z)};cy(r*1.05,.9,h*.63,white);cy(r*1.08,1.0,h*.985,white);cy(r*1.03,.35,h+.15,roofM)}
   // light poles standing on the walk behind the east deck
   {const P=[];for(const z of[-52,-22,4,32])P.push([105.5,40,z,0,.9,50,.9]);many(unit,steel,P)}
   // ---- round about: live oaks, red roofed halls to the west, garages to the east, and the city to the south
   ground([.060,.088,.032],70,{plaza:122,lot:.66});const cl=(x,z)=>Math.abs(x)<128&&z>-160&&z<215||x>140&&x<235&&z>-120&&z<130;trees(q.taa?460:240,Array.from({length:26},(_,i)=>[119+((i*7)%5),-96+i*7.6,4+(i*13)%3]),cl);
   for(const[x,z,w,h,d]of[[-165,60,18,17,62],[-196,10,54,15,18],[-160,-30,18,16,46],[-190,110,44,14,18],[-150,-110,40,18,22]]){bbox(w,h,d,x,h/2,z,skin(4.2,4.2));const o=add(new T.CylinderGeometry(.01,1,1,4,1),tile);o.geometry.rotateY(Math.PI/4);o.scale.set(w*.74,4.6,d*.74);o.position.set(x,h+2.3,z)}
   for(const[x,z,w,h,d]of[[188,-60,70,14,92],[190,60,66,13,86]]){bbox(w,h,d,x,h/2,z,conc([.36,.30,.22]));box(w-2,.3,d-2,x,h+.1,z,flat)}
   {const gl=new T.MeshStandardNodeMaterial(),u=uv(),w_=step(.18,fract(u.x.div(3.1))).mul(step(.24,fract(u.y.div(3.7)))),k=rand(floor(vec2(u.x.div(3.1),u.y.div(3.7))));gl.colorNode=mix(vec3(.30,.29,.28),vec3(.055,.085,.115),w_);gl.roughnessNode=float(.4);amb(gl);gl.emissiveNode=gl.emissiveNode.add(vec3(.95,.72,.42).mul(w_).mul(step(.58,k)).mul(U.lamp).mul(mix(float(.55),float(.05),U.sunOn)));
    // the city is a mile and more away, so it stands low on the horizon: a cluster of small towers in the haze, hidden from the field by the stands
    const C=[];for(let i=0;i<46;i++){const a=(i*.618034)%1,x=-150+a*300,c=Math.exp(-Math.pow((x+30)/62,2)),h=5+((i*37)%11)*.7+c*((i*53)%17)*.95;C.push([x,h/2,400+((i*29)%7)*4,0,3.4+((i*13)%5)*.8,h,4])}const hz=new T.MeshBasicNodeMaterial(),w1=step(.45,fract(positionLocal.y.mul(14)));hz.colorNode=mix(U.fogB,vec3(.20,.215,.235).mul(U.crowdHi),w1.mul(.10).add(.42));many(unit,hz,C,1)}}
  return{ud,uh,wd,wh}}
export const OPT={ais:[.34,.082,.014],emK:14,emRot:0,em:[[.46,.085,.002],[.76,.76,.73]],seat:[[.30,.305,.31],[.40,.078,.010]],seatHi:[[.38,.385,.39],[.47,.095,.012]],fanSun:.80,paintK:.68,
 fans:[[[.78,[1.06,.285,.016]],[.13,[.92,.91,.88]]],[[.78,[1.06,.285,.016]],[.14,[.92,.91,.88]]]],
 ez:{size:372,ls:110,n:[[.44,.082,.003],[.78,.78,.75],[.78,.78,.75]],s:[[.44,.082,.003],[.78,.78,.75],[.78,.78,.75]]},border:{w:1.9,c:[.44,.082,.003],mid:[.76,.76,.73]},
 band:{at:[43,8,-68],x:[28,80],z:[-100,-50],y:16.4,s:[-55.8,-43.4],rows:39.4,sou:36.5,coat:[.80,.215,.012],sash:[.88,.87,.83],sw:.9,hat:[.88,.87,.83],plume:[.80,.22,.012]},
 towel:[[.88,.24,.015],[.90,.89,.86]],flags:[[.78,.20,.010],[.88,.87,.84]],post:0xf4f4f0,postH:12.4,pads:[.44,.082,.003],ribbon:[BO,'#fff'],conf:[[.85,.22,.01],[.95,.95,.93],[.90,.45,.10]],
 wallH:1.9,wallMat:({wall,x,y,n})=>{wall.colorNode=mix(vec3(.42,.080,.004),vec3(.70,.69,.66),step(1.55,y)).mul(n.mul(.35).add(.8));wall.roughnessNode=float(.6)},
 lights:[...[62,40,18,-4,-26,-48,-68].map(z=>({x:-(116.6+4*(1-Math.pow(z/80,2))),y:64.8,z,w:15,h:2.6,base:56,aim:[0,0,z*.3]})),...[-52,-22,4,32].map(z=>({x:104.7,y:66,z,w:7.4,h:6.4,base:56,aim:[0,0,z*.3]}))],glow:[40,34],
 boards:()=>[[48.8,13.4,0,29.5,92.6,0,29.5,-1]],
 flagAt:i=>{const f=[];for(let k=0;k<11;k++){const p=UP.at((-15+k*3)*12.4*.5),[x,z]=pt(p,i.ud+.8);f.push([x,i.uh+1.2,z])}return f},
 shade:[['x',113,57,82],['x',101,35,100],['z',134,35,90],['z',90,51,46]],sunAz:172,fly:{r:236,y:[128,168],at:[14,-2],fov:[42,62]}};
