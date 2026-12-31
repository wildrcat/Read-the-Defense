// The third stadium: a steep river-country bowl. A concrete horseshoe closed at the north by a wall of arches, a two level south end, tall upper decks down
// both sides with ramps at their ends, and a stack of club levels and suites across the south between two corner boards. 102,321 seats.
// Traced from two aerial photographs and one from the seats: each camera was solved from the yard lines, and every edge was read off against the plan.
import * as T from 'three/webgpu';
import {texture,uv,vec2,vec3,float,mix,smoothstep,fract,floor,abs,step,max,rand,fwidth,hash,instanceIndex,normalWorldGeometry,positionLocal} from 'three/tsl';
import {plan,flip,pt,kit} from './plan.js';
const XE=36.3,XW=-33.4;
// front of the seats, back of the seats. From the south end of the east stand, north round the closed end, and back down the west
const BOWL=plan([[XE,42.5,84.3,41.5],[XE,20,84.3,20],[XE,-20,84.3,-20],[XE,-40,84.2,-48],[35.4,-51.5,83.3,-68],[32.6,-58.4,74.8,-83],[26.7,-62.4,61,-96],[15,-65,36,-108.8],[0,-66,0,-113.5],[-13,-65,-36,-108.8],[-24,-62,-61,-95.6],[-30.6,-56.6,-74.8,-82],[XW,-48,-83.2,-67],[XW,-38,-84.2,-48],[XW,-20,-84.2,-20],[XW,20,-84.2,20],[XW,50.5,-84.2,51.6]],48,{A:8.4,ref:[0,-66],k:0}),
 LOW=plan([[XE,43.2,60.5,44.4],[36.2,49.5,60,52],[33.4,55.4,56.7,61],[28.6,58.6,51.4,69.4],[23,59.3,43.3,77.5],[13,59.4,30,84.4],[0,59.4,0,86],[-12,59.4,-29,84.4],[-21,59.2,-43,77.8],[-26.4,58.2,-50.6,70],[-31,55.6,-56,61.5],[XW,51.2,-58.3,52.2]],25.6,{A:8.0,ref:[0,59.4],k:1}),
 UPS=plan([[60.5,44.4,84.3,42.4],[60,52,84.8,58],[56.7,61,81,76],[51.4,69.4,72.8,90],[43.3,77.5,58.4,98],[30,84.4,40,106],[14,86,18,111.8],[0,86,0,113],[-14,86,-18,111.8],[-29,84.4,-39,106],[-43,77.8,-58,98],[-50.6,70,-72,90.6],[-56,61.5,-80,77],[-58,56,-83.6,64],[-58.3,52.2,-84.2,52.6]],27,{A:9.0,ref:[0,86],k:2}),
 // upper decks. They follow the bowl round at the south, and are cut back at an angle on the north
 EF=[[84.4,-60.6,114.6,-74.5],[85,-44,116.6,-53],[85.6,-20,117.6,-24],[85.7,0,117.8,0],[85.4,22,117.8,24],[85,42,116.6,47],[83.8,56,111.8,66],[79.7,70.5,105.5,83.5],[74.6,81.4,98.6,99.2]],
 WF=[[-89.6,-59.6,-113.6,-73],[-91.6,-44,-115.2,-51.5],[-92.4,-20,-115.8,-22],[-92.4,0,-115.8,0],[-91.8,26,-114.6,29],[-89.4,50,-111.4,62],[-84,67,-104.6,78.5],[-76,83.6,-95.6,98.6]],
 EU=plan(EF,32.2,{A:9.4,ref:[85.7,0],k:3}),WU=plan(WF,23.4,{A:9.4,ref:[-92.4,0],k:3}),
 // the club levels tucked under them
 EC=plan(EF.map(([a,b,c,d])=>{const l=Math.hypot(c-a,d-b);return[a,b,a+(c-a)/l*8,b+(d-b)/l*8]}),8,{A:9.4,ref:[85.7,0],k:4}),
 WC=plan([[-85.2,-60.6,-91.4,-62],[-85.6,-44,-92.4,-46],[-85.8,0,-92.4,0],[-85.8,30,-92.4,30.6],[-85.4,52,-91.6,55],[-81.6,69,-87.4,72.6],[-74.2,83.4,-79.4,88]],6.6,{A:9.4,ref:[-85.8,0],k:4}),
 // the south stack
 SF=[[73.6,86,89,101],[62,96,75,113],[49,102,59,121.6],[34,107.6,41,129],[17,111.6,20,133.6],[0,112.6,0,134.6],[-17,111.6,-20,133.6],[-34,107.4,-41,128.8],[-48.6,101.8,-58.6,121.4],[-61,96,-74,113],[-72.8,87,-88,102]],
 SP=plan(SF,22,{A:9.2,ref:[0,112.6],k:4}),ST=SP.cut(-5.35,5.35);
export const RING=s=>[...BOWL(s),...LOW(s).reverse(),BOWL(s)[0]].map(p=>({...p}));
export const sAt=p=>p.s;
// visitors sit low in the south east corner, everyone else wears what they like of purple, gold and white
export const PATTERN=[()=>0,n=>n<=-3?1:0,()=>0,()=>0,()=>0];
const by=r=>{const d=.7+r*.735;return 1.45+.2*d+.0059*d*d},low=()=>.02,sh=(a,k=.04)=>r=>r>a?.10+(r-a)*k:.03;
export const DECKS=[
 {id:'bowl',path:s=>[BOWL(s)],d:.7,h:1.45,y:by,rows:64,dp:.735,rise:.35,A:8.4,seat:.4222,ld:sh(56,.03)},
 {id:'low',path:s=>[LOW(s)],d:.7,h:1.45,rows:32,dp:.755,rise:.228,A:8.0,seat:.4222,ld:low},
 {id:'ups',path:s=>[UPS(s)],d:.5,h:10.3,rows:34,dp:.77,rise:.408,A:9,seat:.4222,ld:sh(26,.05)},
 {id:'ec1',path:s=>[EC(s)],d:.5,h:25.7,rows:3,dp:.85,rise:.30,A:9.4,seat:.4222,ld:()=>.40},
 {id:'ec2',path:s=>[EC(s)],d:.5,h:29.5,rows:4,dp:.85,rise:.36,A:9.4,seat:.4222,ld:r=>.18+r*.07},
 {id:'wc1',path:s=>[WC(s)],d:.5,h:25.7,rows:3,dp:.85,rise:.30,A:9.4,seat:.4222,ld:()=>.40},
 {id:'wc2',path:s=>[WC(s)],d:.5,h:29.6,rows:4,dp:.85,rise:.36,A:9.4,seat:.4222,ld:r=>.18+r*.07},
 {id:'wc3',path:s=>[WC(s)],d:2.6,h:33.3,rows:3,dp:.85,rise:.36,A:9.4,seat:.4222,ld:r=>.16+r*.08},
 {id:'s1',path:s=>[SP(s)],d:1.0,h:25.6,rows:3,dp:.85,rise:.30,A:9.2,seat:.4222,ld:()=>.42},
 {id:'s2',path:s=>[SP(s)],d:.5,h:29.7,rows:3,dp:.85,rise:.34,A:9.2,seat:.4222,ld:()=>.30},
 {id:'s3',path:s=>[SP(s)],d:2.3,h:33.4,rows:8,dp:.85,rise:.36,A:9.2,seat:.4222,ld:r=>r>4?.14+(r-4)*.05:.04},
 {id:'s4',path:s=>[ST(s)],d:9.6,h:39.4,rows:8,dp:.80,rise:.46,A:9.2,seat:.4222,ld:r=>r>3?.12+(r-3)*.06:.04},
 {id:'s5',path:s=>[ST(s)],d:15.6,h:46.3,rows:6,dp:.82,rise:.50,A:9.2,seat:.4222,ld:low},
 {id:'eu0',path:s=>[EU(s)],d:.3,h:33.0,rows:4,dp:.9,rise:.30,A:9.4,seat:.4222,ld:low},
 {id:'eu',path:s=>[EU(s)],d:4.6,h:36.0,rows:33,dp:.835,rise:.58,A:9.4,seat:.4222,ld:low},
 {id:'wu0',path:s=>[WU(s)],d:.3,h:36.7,rows:4,dp:.85,rise:.32,A:9.4,seat:.4222,ld:low},
 {id:'wu',path:s=>[WU(s)],d:4.2,h:39.1,rows:24,dp:.80,rise:.685,A:9.4,seat:.4222,ld:low}];
/* the home emblem: a shield with a star over moving water */
export function emblem(g,x,y,r,a,b){g.save();g.translate(x,y);const sh=k=>{g.beginPath();g.moveTo(-r*.78*k,-r*.86*k);g.quadraticCurveTo(0,-r*1.06*k,r*.78*k,-r*.86*k);g.lineTo(r*.78*k,r*.05*k);g.quadraticCurveTo(r*.72*k,r*.66*k,0,r*k);g.quadraticCurveTo(-r*.72*k,r*.66*k,-r*.78*k,r*.05*k);g.closePath();g.fill()};
  g.fillStyle=b;sh(1);g.fillStyle=a;sh(.90);g.fillStyle=b;sh(.76);g.fillStyle=a;g.beginPath();for(let i=0;i<10;i++){const t=i/10*6.2832-Math.PI/2,q=(i%2?.17:.42)*r;g[i?'lineTo':'moveTo'](Math.cos(t)*q,-r*.30+Math.sin(t)*q)}g.closePath();g.fill();
  g.strokeStyle=a;g.lineWidth=r*.085;g.lineCap='round';for(const[h,w]of[[.22,.46],[.43,.38],[.63,.20]]){g.beginPath();for(let i=0;i<=24;i++){const u=-1+i/12;g[i?'lineTo':'moveTo'](u*w*r,(h+.035*Math.sin(u*7))*r)}g.stroke()}g.restore()}
const GOLD='#fdc52b',PURP='#46166b';
export function build(c){const{add,sweep,led,dark,q,tx,U,VN,conc,canvas,scan,amb,vb}=c,K=Object.fromEntries(DECKS.map(k=>[k.id,k])),k_=kit(c),{box,bbox,sheet,end,shell,suites,print,plane,many,unit,mouths,ground,trees}=k_;
  const core=(()=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,n=texture(tx.noise,vec2(u,v).div(8)).r,f=fract(v.sub(2).div(6)),b=fract(u.div(5.2)),o=step(.20,f).mul(step(f,.80)).mul(step(.08,b)).mul(step(b,.92));m.colorNode=mix(vec3(.34,.315,.27).mul(n.mul(.4).add(.78)),vec3(.030,.028,.027),o);m.roughnessNode=float(.95);m.emissiveNode=vec3(.95,.66,.38).mul(o).mul(step(.35,rand(floor(vec2(u.div(5.2),v.sub(2).div(6)))))).mul(smoothstep(.2,.8,f)).mul(U.lamp).mul(mix(float(.22),float(.03),U.sunOn));return amb(m)})();
  const cream=conc([.50,.45,.37]),pale=conc([.56,.53,.47]),grey=conc([.36,.345,.32]),soff=conc([.075,.070,.066]),purp=conc(VN.paint,{r:.55}),gold=conc([.80,.48,.035],{r:.5}),rail=conc([.045,.047,.052],{r:.5}),steel=conc([.36,.37,.39],{r:.4,e:1}),roof=conc([.055,.058,.062]),tile=conc([.36,.085,.040]),dk=conc([.026,.026,.030],{r:.6}),sg=suites();
  const purple2=conc([.030,.012,.060],{r:.6}),B=BOWL(3.4),L_=LOW(3.4),Up=UPS(3.4),E=EU(4),W=WU(4),Ec=EC(4),Wc=WC(4),Sp=SP(4),St=ST(4);
  // ---- the bowl: walk round the top, then the outside wall. Arches under the rim, small square windows in fours below them, a joint between every bay
  const rim=by(64),wallM=(()=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,n=texture(tx.noise,vec2(u,v).div(8)).r,streak=texture(tx.noise,vec2(u.div(1.6),v.div(24))).g,bay=6.1,b=abs(fract(u.div(bay)).sub(.5)).mul(bay),
      dy=v.sub(19.7),arch=step(b,1.95).mul(step(16.4,v)).mul(step(v,float(19.7).add(float(3.80).sub(b.mul(b)).max(0).sqrt()))),ring=step(b,2.25).mul(step(16.0,v)).mul(step(v,float(19.7).add(float(5.06).sub(b.mul(b)).max(0).sqrt()))),
      wx=abs(fract(b.div(1.18)).sub(.5)).mul(1.18),wy=abs(fract(v.sub(3.1).div(2.9)).sub(.5)).mul(2.9),win=step(wx,.39).mul(step(wy,.62)).mul(step(b,2.36)).mul(step(3.1,v)).mul(step(v,14.7)),joint=step(2.95,b),band=max(step(abs(v.sub(15.5)),.18),step(abs(v.sub(23.4)),.16)),grime=smoothstep(.45,.8,streak).mul(smoothstep(25.5,18,v).oneMinus().mul(.6).add(.18));
    const base=vec3(.57,.475,.35).mul(n.mul(.34).add(.80)).mul(grime.mul(-.42).add(1));let col=mix(base,base.mul(1.12),max(ring,band));col=mix(col,base.mul(.62),joint);col=mix(col,vec3(.030,.030,.034),win);col=mix(col,vec3(.040,.036,.034).mul(smoothstep(16.4,20,v).mul(.6).add(.5)),arch);
    m.colorNode=col;const hole=max(win,arch);m.roughnessNode=mix(float(.84),float(.3),win);if(q.clear){const g=scan(tx.conc,2.6,1.2);m.colorNode=col.mul(mix(g.tone.mul(.7).add(.3),float(1),hole));m.normalNode=g.normal}
    m.emissiveNode=vec3(.95,.66,.36).mul(arch.mul(.55).add(win.mul(step(.55,rand(floor(vec2(u.div(1.18),v.div(2.9)))))).mul(.35))).mul(U.lamp).mul(mix(float(1),float(.12),U.sunOn));return amb(m)})();
  add(sweep(B,[[48.0,rim],[48.0,rim+1.15],[48.3,rim+1.15],[49.1,rim+1.15]]),cream);add(sweep(B,[[49.1,0],[49.1,rim+1.15]]),wallM);
  // the way round at the foot of the north seats: black rail in front, gold boards at the corners
  add(sweep(Up,[[27,24.2],[27,25.3]]),cream);add(sweep(Up,[[27.8,0],[27.8,25.3]]),cream);
  // ---- south end: the upper level starts behind a low wall hung with gold boards
  const bd=print(2048,64,(g,w,h)=>{g.fillStyle='#d9a526';g.fillRect(0,0,w,h);g.font='500 40px "Saira Condensed",Arial';g.textBaseline='middle';g.textAlign='center';const P=[[PURP,'#fff'],['#f3f1ea',PURP],['#d9a526',PURP],[PURP,GOLD]];['BAYOU','PURPLE AND GOLD','SATURDAY NIGHT','GEAUX LOUD','EST. 1893','THE VALLEY'].forEach((t,i)=>{const x=(i+.5)*w/6,p=P[i%4];g.fillStyle=p[0];g.fillRect(x-w/16,6,w/8,h-12);g.fillStyle=p[1];g.fillText(t.replace('GEAUX','GET').replace('EST. 1893','BIG RIVER'),x,h/2+3)})},{glow:.5});
  {const uvx=pr=>{const g=sweep(Up,pr),a=g.attributes.uv;let mx=0;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)/46,a.getY(i)/1.3);return g};bd.colorNode;add(uvx([[.1,9.75],[.1,11.05]]),bd);add(sweep(Up,[[.1,8.0],[.1,9.75]]),dk);add(sweep(Up,[[.1,11.05],[.35,11.05]]),gold)}
  // where the side stands meet the south end, one dark wall runs all the way up
  for(const[a,m,b]of[[[XE,42.9],[60.5,43.4],[84.3,41.9]],[[XW,50.9],[-58.3,51.4],[-84.2,52.1]]]){const P=[];for(let i=0;i<=16;i++){const t=i/16,q=t<.5?[a[0]+(m[0]-a[0])*t*2,a[1]+(m[1]-a[1])*t*2]:[m[0]+(b[0]-m[0])*(t-.5)*2,m[1]+(b[1]-m[1])*(t-.5)*2],d=48*t,hB=1.45+.2*d+.0059*d*d,hS=t<.5?1.45+d*.30:10.3+(d-24)*.58;P.push([q[0],q[1],Math.max(hB,hS)+1.0,0])}sheet(P,rail)}
  // mouths of the concourse tunnels, three deep up the sides, two deep in the south
  {const L=[];for(let n=Math.ceil(BOWL.s0);n<BOWL.s1-1;n++){const o=((n%2)+2)%2;L.push([n,o?11:25]);if(!o)L.push([n,46]);else L.push([n,39])}mouths(BOWL,K.bowl,L.filter(([n,r])=>!(n>=0&&n<=2&&r<34)),dk,grey);const S1=[],S2=[];for(let n=Math.ceil(LOW.s0);n<LOW.s1-1;n+=2)S1.push([n,14]);for(let n=Math.ceil(UPS.s0);n<UPS.s1-1;n++)S2.push([n,((n%2)+2)%2?9:21]);mouths(LOW,K.low,S1,dk,grey);mouths(UPS,K.ups,S2,dk,grey)}
  /* ---- what keeps the crowd off the field: a black iron fence standing just in front of the seats all the way round, with solid gold panels on the four corners */
  {const ring=RING(1.5),iron=new T.MeshBasicNodeMaterial({side:T.DoubleSide,transparent:true,depthWrite:false}),u=uv().x,v=uv().y,far=smoothstep(.04,.16,fwidth(u)),pk=smoothstep(.024,.014,abs(fract(u.div(.125)).sub(.5)).mul(.125)),post=step(abs(fract(u.div(2.4)).sub(.5)).mul(2.4),.045),rl=max(step(abs(v.sub(1.42)),.035),step(abs(v.sub(.16)),.03));
    iron.colorNode=vec3(.012,.012,.014).mul(U.crowdHi.add(.3));iron.opacityNode=max(max(rl,post),mix(pk,float(.34),far));const h=add(sweep(ring,[[-1.15,0],[-1.15,1.46]]),iron);h.name='fence';h.renderOrder=1;
    const pad=(()=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),a=uv().x,b=uv().y,sl=step(.10,fract(a.div(.30))),ps=step(abs(fract(a.div(2.4)).sub(.5)).mul(2.4),.06);m.colorNode=mix(mix(vec3(.30,.155,.008),vec3(.80,.44,.016),sl),vec3(.02,.02,.022),ps).mul(step(1.36,b).mul(.25).add(.95));m.roughnessNode=float(.6);return amb(m)})();
    for(const[f,a,b]of[[BOWL,[34.6,-53.4],[17,-64.5]],[BOWL,[-15,-64.6],[-32.2,-53]],[LOW,[35.4,51.2],[19,59.4]],[LOW,[-17,59.3],[-32.6,53.4]]]){let p=f.sOf(...a)/12.4,q_=f.sOf(...b)/12.4;if(p>q_)[p,q_]=[q_,p];add(sweep(f.cut(p,q_)(1.2),[[-1.0,0],[-1.0,1.5],[-1.12,1.5],[-1.12,0]]),pad)}}
  // ---- under the upper decks: a dark band with the section numbers, club rows in the shade, ribbon boards on the lip, suites behind
  const rl=['#f7d25a','#5a2a91'],rt=[VN.NAME+' FOOTBALL','GET LOUD','PURPLE AND GOLD','DEFENSE','SATURDAY NIGHT'],rib=led(rt,rl,96,1.4),ribW=led(rt,rl,-96,1.4),num=print(4096,64,(g,w,h)=>{g.fillStyle='#17101f';g.fillRect(0,0,w,h);g.fillStyle='#f4f1ea';g.font='600 46px "Saira Condensed",Arial';g.textBaseline='middle';for(let i=0;i<14;i++)g.fillText(String(100+i%7),60+i*w/14,h/2+3)},{glow:.3});
  const nb=(p,d,h0,h1)=>{const g=sweep(p,[[d,h0],[d,h1]]),a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)/150*(p===Wc?-1:1),a.getY(i)/(h1-h0));add(g,num)};
  const lips=(p,x)=>{nb(p,.1,24.2,26.0);add(sweep(p,[[.1,26.0],[.4,26.0]]),pale)};
  for(const p of[Ec,Wc]){lips(p);add(sweep(p,[[.1,28.0],[.1,29.45]]),p===Wc?ribW:rib);add(sweep(p,[[.1,29.45],[.1,30.2],[.3,30.2]]),pale);add(sweep(p,[[.1,28.0],[6.4,28.0]]),soff);add(sweep(p,[[3.4,26],[3.4,28.0]]),dk)}
  add(sweep(Ec,[[4.2,30.6],[4.2,33.4]]),sg);add(sweep(Ec,[[.2,31.7],[8,33.2]]),soff);
  add(sweep(Wc,[[2.2,32.2],[2.2,33.3]]),pale);add(sweep(Wc,[[2.2,33.3],[2.2,34.1],[2.4,34.1]]),steel);add(sweep(Wc,[[2.2,32.2],[6.4,32.2]]),soff);add(sweep(Wc,[[5.4,34.2],[5.4,37]]),sg);add(sweep(Wc,[[3.9,31],[3.9,32.2]]),dk);
  // ---- the two upper decks
  const[ed,eh]=end(K.eu),[wd,wh]=end(K.wu);
  for(const[p,k0,k1,e]of[[E,K.eu0,K.eu,[ed,eh]],[W,K.wu0,K.wu,[wd,wh]]]){const w=shell(p,{...k0,rows:1},e,{lip:pale,par:pale,under:soff,un:e[1]-3.0,lh:1.15,ph:.95,back:cream,drop:4.2,ends:0}),d1=k0.d+k0.rows*k0.dp,h1=k0.h+k0.rows*k0.rise;
    w([[d1-.1,h1],[k1.d-.25,h1]],grey);w([[k1.d-.25,h1],[k1.d-.25,k1.h+.8],[k1.d-.05,k1.h+.8]],pale);
    // closing walls at both ends, following the rake
    for(const t of[p[0],p[p.length-1]]){const P=[];for(let i=0;i<=10;i++){const d=-.1+(e[0]+1.1)*i/10,h=d<k1.d?h1:k1.h+(d-k1.d)/k1.dp*k1.rise;P.push([...pt(t,d),h+1.15,Math.min(k0.h-1.15+(e[1]-3-k0.h+1.15)*i/10,h-1.5)])}sheet(P,cream)}}
  // portals: two pale walls and a deck between them at the head of every stair from below
  for(const[P,k1,k0]of[[EU,K.eu,K.eu0],[WU,K.wu,K.wu0]]){const A=[],D=[];for(let n=Math.ceil(P.s0)+1;n<P.s1-1;n++){const p=P.at((n+.5)*12.4),ry=Math.atan2(p.fx,p.fz),h=k0.h+k0.rows*k0.rise,tx_=p.fz,tz_=-p.fx;for(const s of[-1,1]){const[x,z]=pt(p,k1.d+1.3);A.push([x+tx_*s*1.75,h+1.75,z+tz_*s*1.75,ry,.3,3.6,3.4])}const[x,z]=pt(p,k1.d-.02);D.push([x,h+1.15,z,ry,3.2,2.3,.35]);const[bx,bz]=pt(p,k1.d+2.9);A.push([bx,h+2.5,bz,ry,3.6,2.4,.3])}many(unit,pale,A);many(unit,dk,D)}
  /* the frame that carries them: bents every ten metres, three floors of concourse, and ramps stacked at both ends */
  {const A=[],F=[],G=[];for(const[P,D,e,k0]of[[EU,32.2,[ed,eh],33],[WU,23.4,[wd,wh],36.5]]){const n=Math.floor(P.tot/10.4),R=P(P.tot/n);R.forEach((p,i)=>{const ry=Math.atan2(p.fx,p.fz),d2=D-2.2,h2=e[1]-4.2,[x,z]=pt(p,d2),dm=D*.45,hm=k0-1+(h2-k0)*.42,[a,b]=pt(p,dm);A.push([x,h2/2,z,ry,1.3,h2,2.0],[a,hm/2,b,ry,1.3,hm,1.8]);
      const[u,v]=pt(p,6),L=Math.hypot(d2-2,h2-k0+1.5),o=box(1.1,1.5,L,(u+x)/2-(u+x)/2+pt(p,(d2+2)/2)[0],(h2+k0-1.5)/2,pt(p,(d2+2)/2)[1],grey,ry);o.rotation.order='YXZ';o.rotation.x=-Math.atan2(h2-k0+1.5,d2-2)});
      const Q=P(6);for(const y of[7,13,19,25.4,31])add(sweep(Q,[[D*.42,y+1.1],[D*.42,y],[D-1.6,y],[D-1.6,y+1.1]]),grey);add(sweep(Q,[[D*.50,0],[D*.50,k0+(e[1]-k0)*.42-2.4]]),core);for(const t of[Q[0],Q[Q.length-1]]){const L=[];for(let i=0;i<=6;i++){const d=6+(D-8)*i/6;L.push([...pt(t,d),k0-1.5+(e[1]-1.6-k0)*d/D,0])}sheet(L,core)}
      // ramps: five flights of pale parapets between heavy columns
      for(const[t,s]of[[Q[0],-1],[Q[Q.length-1],1]]){const ry=Math.atan2(t.fx,t.fz),tx_=t.fz*(t.x>0?-1:1)*-s*(t.x>0?1:1),dir=[Q[1].x-Q[0].x,Q[1].z-Q[0].z],l=Math.hypot(...dir),e2=s<0?[-dir[0]/l,-dir[1]/l]:(()=>{const a=Q[Q.length-2],b=Q[Q.length-1],m=Math.hypot(b.x-a.x,b.z-a.z);return[(b.x-a.x)/m,(b.z-a.z)/m]})();
        const mid=pt(t,D*.62),cx=mid[0]+e2[0]*5.5,cz=mid[1]+e2[1]*5.5;for(let y=0;y<7;y++){const h=3+y*4.6;if(h>k0-1)break;for(const sd of[0,1]){const o=bbox(D*.66,1.25,.35,mid[0]+e2[0]*(1+sd*9.4),h+(sd?1:0),mid[1]+e2[1]*(1+sd*9.4),pale,ry+Math.PI/2);o.rotation.order='YXZ';o.rotation.z=(sd?-1:1)*.075}box(D*.64,.35,9.2,cx,h-.3,cz,soff,ry+Math.PI/2)}
        for(const g of[-.33,0,.33])for(const sd of[0,1]){const u=[Math.sin(ry)*D*.62*g,Math.cos(ry)*D*.62*g];A.push([mid[0]+e2[0]*(.6+sd*10)+u[0],(k0+1)/2,mid[1]+e2[1]*(.6+sd*10)+u[1],ry,1.0,k0+1,1.5])}}}
    many(unit,cream,A)}
  // ---- the south stack: two club levels in the shade, an open terrace, a second one above it and a last one on top, with ribbons between
  {nb(Sp,.1,24.6,26.4);const rb2=led(['PURPLE AND GOLD',VN.NAME+' FOOTBALL','LOUDER','THIS IS OUR HOUSE'],['#f7d25a','#5a2a91'],80,1.9);
    add(sweep(Sp,[[4,25.6],[4,28]]),dk);add(sweep(Sp,[[.1,27.6],[7,27.6]]),soff);add(sweep(Sp,[[.1,27.6],[.1,29.5]]),rb2);add(sweep(Sp,[[.1,29.5],[.1,30.4],[.3,30.4]]),grey);
    add(sweep(Sp,[[3.4,30.6],[3.4,32.6]]),dk);add(sweep(Sp,[[1.9,32.5],[8,32.5]]),soff);add(sweep(Sp,[[1.9,32.5],[1.9,34.0],[2.1,34.0]]),grey);
    const[d3,h3]=end(K.s3);add(sweep(Sp,[[d3+.4,h3],[d3+.4,h3+3.0]]),sg);
    const[d4,h4]=end(K.s4),[d5,h5]=end(K.s5);add(sweep(St,[[9.3,38.6],[9.3,40.0],[9.5,40.0]]),grey);add(sweep(St,[[9.3,38.6],[13,38.6]]),soff);add(sweep(St,[[d4+.3,h4],[d4+.3,46]]),sg);add(sweep(St,[[15.2,44.2],[15.2,46.2]]),rb2);add(sweep(St,[[15.2,46.2],[15.2,47.1],[15.4,47.1]]),grey);add(sweep(St,[[15.2,44.2],[21,44.2]]),soff);
    add(sweep(St,[[d5+.4,h5],[d5+.4,h5+1.2],[d5+.8,h5+1.2],[d5+.8,38]]),cream);
    // blades of concrete between the club boxes
    const A=[];for(let n=-8;n<=8;n++){const p=SP.at(n*12.4*.98+6.2);for(const[d,h,l,y]of[[4.6,34.6,5.4,2.2],[1.9,30.8,2.4,1.1]]){const[x,z]=pt(p,d+.4);A.push([x,h+.5,z,Math.atan2(p.fx,p.fz),.22,y,l])}}for(let n=-5;n<=5;n++){const p=SP.at(n*12.4+6.2),[x,z]=pt(p,12.6);A.push([x,41.4,z,Math.atan2(p.fx,p.fz),.25,2.0,6])}many(unit,pale,A);
    // outside: a plain modern wall with tall windows
    const back=(()=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,b=abs(fract(u.div(9)).sub(.5)).mul(9),n=texture(tx.noise,vec2(u,v).div(9)).r,w=step(b,2.9).mul(step(.12,fract(v.div(5.6)))).mul(step(fract(v.div(5.6)),.80)).mul(step(6,v)).mul(step(v,36));m.colorNode=mix(vec3(.50,.45,.37).mul(n.mul(.35).add(.8)),vec3(.035,.042,.052),w);m.roughnessNode=mix(float(.85),float(.25),w);m.emissiveNode=vec3(.9,.65,.38).mul(w).mul(step(.4,rand(floor(vec2(u.div(9),v.div(5.6)))))).mul(U.lamp).mul(mix(float(.4),float(.05),U.sunOn));return amb(m)})();
    add(sweep(Sp,[[22,0],[22,39.5]]),back);add(sweep(Sp,[[d3+.4,h3+3.0],[22,39.5]]),grey);
    // plant rooms, and four gabled signs along the top
    for(const[x,w,h]of[[41,13,4.2],[57,12,3.2]]){const p=SP.at(-x/9.2*12.4*.97),[a,b]=pt(p,26);box(w,h+16,7,a,h5-8+h/2,b,cream,Math.atan2(p.fx,p.fz))}
    const sgn=print(512,160,(g,w,h)=>{g.fillStyle=PURP;g.fillRect(0,0,w,h);g.fillStyle='#2b0d45';g.fillRect(0,h-20,w,20);emblem(g,82,h/2-6,58,GOLD,'#46166b');g.fillStyle=GOLD;g.font='700 84px "Saira Condensed",Arial';g.textBaseline='middle';g.textAlign='center';g.letterSpacing='8px';g.fillText(VN.NAME,w/2+52,h/2)},{glow:.45});
    for(const x of[17,-3,-23,-43]){const p=SP.at(-x/9.2*12.4*.96),[a,b]=pt(p,d5+1.4),ry=Math.atan2(p.fx,p.fz);box(12.4,3.8,1.6,a,h5+3.0,b,purple2,ry);const f=pt(p,d5+.52);plane(12,3.4,f[0],h5+3.0,f[1],sgn,ry+Math.PI);const g=box(12.8,.5,2,a,h5+5.05,b,purp,ry)}}
  // ---- corner boards, each on a concrete pier between the upper deck and the south stack
  const ad=print(1024,170,(g,w,h)=>{g.fillStyle='#0c0a12';g.fillRect(0,0,w,h);const L=[['#5a2a91','#fff','RIVER ROAD'],['#f3f1ea',PURP,'GULF COAST'],['#0d5fa8','#fff','DELTA AIR'],['#d9a526',PURP,'CYPRESS']];L.forEach(([a,b,t],i)=>{const x=14+i*252;g.fillStyle=a;g.fillRect(x,14,240,h-28);g.fillStyle=b;g.font='600 44px "Saira Condensed",Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(t.replace('DELTA AIR','BIG EASY AIR'),x+120,h/2+3)})},{glow:.8});
  for(const s of[1,-1]){const x=s>0?69.5:-69,z=103.6,ry=Math.atan2(-x*.62,-z-12);const n=[Math.sin(ry),Math.cos(ry)];const P=(w,h,o,y,m,d=1.4)=>box(w,h,d,x-n[0]*o,y,z-n[1]*o,m,ry);P(23.6,19.6,1.6,49.2,dk,1.6);P(11,56,5.2,28,cream,5);P(25,3,3.4,58.2,rail,2.4);plane(21.6,3.5,x-n[0]*.7,41.9,z-n[1]*.7,ad,ry);const t=plane(9,1.7,x-n[0]*2.1,60.0,z-n[1]*2.1,print(512,96,(g,w,h)=>{g.fillStyle='#1b0d28';g.fillRect(0,0,w,h);g.fillStyle=GOLD;g.font='700 78px "Saira Condensed",Arial';g.textAlign='center';g.textBaseline='middle';g.letterSpacing='12px';g.fillText(VN.NAME,w/2,h/2+4)},{glow:.9}),ry)}
  // ---- the north board: a long gabled wall standing on the rim, purple outside with gold letters
  {const z=-113.4,W2=19.2,y0=26.0,y1=34.4,y2=37.2,sh=(mz,m,fl)=>{const g=new T.BufferGeometry(),P=[[-W2,y0],[W2,y0],[W2,y1],[0,y2],[-W2,y1]];g.setAttribute('position',new T.Float32BufferAttribute(P.flatMap(([x,y])=>[x,y,mz]),3));g.setAttribute('uv',new T.Float32BufferAttribute(P.flatMap(([x,y])=>[fl?.5-x/W2/2:.5+x/W2/2,(y-y0)/(y2-y0)]),2));g.setIndex(fl?[0,2,1,0,3,2,0,4,3]:[0,1,2,0,2,3,0,3,4]);g.computeVertexNormals();return add(g,m)};
    sh(z-1.5,print(2048,600,(g,w,h)=>{g.fillStyle=PURP;g.fillRect(0,0,w,h);g.fillStyle=GOLD;g.textAlign='center';g.textBaseline='middle';g.letterSpacing='26px';g.font='800 330px "Saira Condensed",Arial';g.fillText(VN.NAME,w/2+13,h*.50);g.letterSpacing='14px';g.font='600 84px "Saira Condensed",Arial';g.fillText('STADIUM',w/2+7,h*.86)},{glow:.55}),1);sh(z,print(2048,600,(g,w,h)=>{g.fillStyle=PURP;g.fillRect(0,0,w,h);g.fillStyle=GOLD;g.textAlign='center';g.textBaseline='middle';g.letterSpacing='10px';g.font='600 78px "Saira Condensed",Arial';g.fillText('WELCOME TO THE BAYOU',w/2,84);for(const x of[190,w-190]){emblem(g,x,350,120,GOLD,PURP)}},{glow:.55}),0);
    for(const s of[-1,1]){const L=Math.hypot(W2,y2-y1),o=box(L+.6,.5,2.4,s*W2/2,(y1+y2)/2+.2,z-.75,pale);o.rotation.z=-s*Math.atan2(y2-y1,W2);box(.4,y1-y0,1.6,s*W2,(y0+y1)/2,z-.75,purple2);box(1,3.5,1,s*13,25.4,z-1,rail)}}
  // low lobbies outside the north wall with dark flat roofs, and the gate between them
  {const lob=(a,b)=>{const p=BOWL.cut(a,b)(4);add(sweep(p,[[49,5.9],[58.5,5.6],[58.5,4.7]]),roof);add(sweep(p,[[58.4,4.7],[58.4,5.7]]),pale);add(sweep(p,[[57.6,0],[57.6,4.7]]),sg);for(const e of[p[0],p[p.length-1]])sheet([[...pt(e,49),5.8],[...pt(e,58.5),5.6]],cream);const C=[];p.forEach((e,i)=>{if(i%2)return;const[x,z]=pt(e,58.2);C.push([x,2.4,z,Math.atan2(e.fx,e.fz),.8,4.8,.8])});many(unit,cream,C)};lob(-7.6,-1.2);lob(1.4,8.2);for(const x of[-3.6,3.6]){box(5,5,4,x,2.5,-118,conc([.13,.045,.03]));box(5.6,.6,4.6,x,5.2,-118,roof);box(1.2,6,1.2,x-3.1,3,-119.4,cream);box(1.2,6,1.2,x+3.1,3,-119.4,cream)}bbox(4.2,12,4.2,37,12,-114,cream)}
  // ---- round about: live oaks close in on the north, tile roofed halls to the east, lots to the west, practice fields
  if(!q.inside){ground([.062,.095,.032],72,{plaza:128,lot:.60});const sp=[];for(let i=0;i<34;i++){const a=-Math.PI/2+(i-16.5)*.062,r=136+((i*37)%17)*1.6;sp.push([Math.cos(a)*r*1.02,Math.sin(a)*r,5.5+((i*13)%7)*.45])}trees(q.taa?560:290,sp,(x,z)=>Math.abs(x)<134&&z>-126&&z<150||x<-120&&x>-250&&z>-110&&z<120||x>150&&x<232&&z>-110&&z<120);
    for(let i=0;i<9;i++){const x=158+(i%3)*30,z=-88+Math.floor(i/3)*76;bbox(16,15,54,x,7.5,z,conc([.33,.24,.17]));const o=add(new T.CylinderGeometry(.01,10.6,5,4,1),tile);o.scale.set(1,1,2.6);o.rotation.y=0;o.geometry.rotateY(Math.PI/4);o.position.set(x,17.4,z)}
    {const lot=conc([.13,.13,.135]);const o=add(new T.PlaneGeometry(124,226),lot);o.rotation.x=-Math.PI/2;o.position.set(-186,-.12,5);const C=[];for(let i=0;i<900;i++){const r=i%20,k=Math.floor(i/20);if(k_.rn()<.10)continue;C.push([-243+Math.floor(r/2)*12.4+(r%2)*5.2,.7,-100+k*4.7,0,4.4,1.45,1.85])}
      const cm=new T.MeshStandardNodeMaterial(),h=hash(instanceIndex);cm.colorNode=mix(mix(vec3(.55,.55,.55),vec3(.06,.065,.075),step(.42,h)),mix(vec3(.30,.025,.025),vec3(.03,.07,.20),step(.90,h)),step(.80,h)).mul(mix(float(.35),float(1),step(.5,normalWorldGeometry.y.add(step(positionLocal.y,.2)))));cm.roughnessNode=float(.35);amb(cm);many(unit,cm,C,1)}
    {const gm=new T.MeshStandardNodeMaterial(),u=uv(),w5=step(abs(fract(u.y.mul(12)).sub(.5)),.035);gm.colorNode=mix(vec3(.050,.110,.030),vec3(.6,.62,.6),w5.mul(step(.06,u.x)).mul(step(u.x,.94)));gm.roughnessNode=float(.95);amb(gm);for(const[x,z,w,d]of[[-90,205,52,100],[-30,205,50,100],[-190,-170,60,100]]){const o=add(new T.PlaneGeometry(w,d),gm);o.rotation.x=-Math.PI/2;o.position.set(x,-.1,z)}}
    for(const[x,z,w,h,d]of[[40,196,46,17,36],[104,190,30,14,46],[168,170,40,12,30],[150,-168,44,15,24],[-108,-176,50,13,28]]){bbox(w,h,d,x,h/2,z,conc([.36,.27,.19]));box(w+1.4,1,d+1.4,x,h+.4,z,tile)}}
  return{ed,eh,wd,wh}}
export const OPT={five:true,ais:[.105,.10,.095],emRot:Math.PI/2,emK:17,em:[[.045,.012,.115],[.80,.47,.02]],seat:[[.17,.165,.155],[.17,.165,.155]],fanSun:.76,paintK:.8,seatHi:[[.21,.20,.185],[.21,.20,.185]],
 fans:[[[.46,[1.0,.52,.012]],[.31,[.19,.040,.46]],[.13,[.88,.87,.84]]],[[.52,[.93,.33,.03]],[.24,[.88,.87,.84]]]],
 ez:{size:372,ls:120,out:26,n:[[.80,.47,.012],[.050,.013,.125],[.78,.78,.76]],s:[[.050,.013,.125],[.80,.47,.012],[.78,.78,.76]]},border:{w:.55,c:[.050,.013,.125]},
 apron:{e:32.6,w:30.4,n:-49,s:49,c:[.060,.050,.085]},
 band:{x:[-60,60],z:[-100,-66],y:20,at:[-17,14,-80],s:[18.6,43.4],join:31,rows:29.4,row0:13.6,sou:27.5,coat:[.85,.50,.03],sash:[.13,.035,.30],sw:.85,hat:[.82,.81,.78],plume:[.13,.035,.30]},
 towel:[[.90,.52,.03],[.80,.80,.78]],flags:[[.10,.025,.24],[.86,.50,.03]],post:0xf4f4f0,postH:12.6,twoPost:true,pads:[.055,.014,.14],ribbon:['#46166b','#fdc52b'],conf:[[.13,.03,.32],[.95,.62,.05],[.95,.95,.93]],
 wallH:1.95,wallMat:({wall,x,y,n})=>{const g=step(48,abs(x.sub(0)));wall.colorNode=mix(vec3(.045,.014,.105),vec3(.80,.47,.015),step(1.68,y)).mul(n.mul(.35).add(.8));wall.roughnessNode=float(.6)},
 lights:[...[31.7,-2.8,-24,-52].map(z=>({x:-116.6,y:69.5,z,w:4.6,h:9.6,base:56,aim:[0,0,z*.4]})),...[33,-1,-24,-47].map(z=>({x:118.6,y:68.5,z,w:4.6,h:9.6,base:55,aim:[0,0,z*.4]}))],glow:[44,36],
 boards:()=>[[21.6,13.4,69.5-.0,50.6,103.6,0,-12,-1],[21.6,13.4,-69,50.6,103.6,0,-12,-1],[24.4,8.0,0,30.6,-113.2,0,20,-1]].map(([w,h,x,y,z,a,b,l])=>x?[w,h,x-Math.sign(x)*.4,y,z-.5,x*.38,-12,l]:[w,h,x,y,z,a,b,l]),
 flagAt:i=>{const f=[];for(let k=0;k<7;k++){const p=BOWL.at((k-3)*12.4*2.9+18),[x,z]=pt(p,48.6);if(Math.abs(x)>21)f.push([x,25.6,z])}for(let k=0;k<9;k++){const p=EU.at((k-4)*12.4*1.5),[x,z]=pt(p,i.ed+.8);f.push([x,i.eh+1,z])}return f},
 shade:[['x',116,56,74],['x',84,25.4,200],['z',113,25.4,200],['z',130,49,50]],sunAz:128,fly:{r:232,y:[128,168],at:[14,-2],fov:[42,62]}};
