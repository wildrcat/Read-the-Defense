// The fourth stadium: an orange and white bowl on the river. One long rake with a walk halfway up, an upper deck all the way round, a wall of suites standing on
// the back of it on each side, a grey metal roof round the closed north end, and a big board on steel legs over the south. 101,915 seats.
// Traced from four photographs: two cameras were solved from the yard numbers and the checkerboard, one of them to within a single pixel.
import * as T from 'three/webgpu';
import {texture,uv,vec2,vec3,float,mix,smoothstep,fract,floor,abs,step,max,min,rand,hash,instanceIndex} from 'three/tsl';
import {plan,pt,kit} from './plan.js';
// a quarter of the bowl: where the seats begin and where the top row ends, sixty metres behind. The other three quarters mirror it
const Q=[[0,60,0,122],[8,60,16,121],[18,59.4,33,117.5],[27,57,52,109.6],[32.6,53,68,97.5],[36.4,47,81,80.5],[37.5,40,91,62],[37.5,28,97,38],[37.5,12,97.5,14]];
const qd=(sx,sz,rev)=>{const a=Q.map(([a,b,c,d])=>[sx*a,sz*b,sx*c,sz*d]);return rev?a.reverse():a},N0=[0,-60,0,-124.5];
const pts=[...qd(1,-1),...qd(1,1,true),...qd(-1,1).slice(1),...qd(-1,-1,true)].map(([a,b,c,d])=>b<-52?[a,b,c,d-2.5*Math.max(0,(-b-52)/8)]:[a,b,c,d]);
const tot=plan(pts,60).tot,A=tot/36,PL=plan(pts,60,{A,ref:[0,60]});
const of=k=>s=>[PL(s).map(p=>({...p,k}))],SN=(x,z)=>PL.sOf(x,z)/12.4;
// the closed north end, from the end of one block of suites round to the other, and the open run round the south
const n1=SN(37.5,-35.5),n2=SN(-37.5,-35.5),part=(a,b,k)=>s=>[PL.cut(a,b)(s).map(p=>({...p,k}))],W0=PL.s0,W1=PL.s1;
export const RING=s=>PL(s);export const sAt=p=>p.s;
const odd=n=>((n%2)+2)%2;
// white and orange change places at every aisle and again at every level. Rows: front tier, back tier, upper deck, upper north, inside the suites
export const PATTERN=[n=>odd(n),n=>1-odd(n),n=>odd(n),n=>1-odd(n),()=>0];
const low=()=>.02,sh=a=>r=>r>a?.10+(r-a)*.035:.03;
const N_=[[W0,n1],[n2,W1]],S_=[[n1,n2]],parts=(L,k)=>s=>L.map(([a,b])=>part(a,b,k)(s)[0]);
const box3=(sx,x)=>s=>[Array.from({length:Math.round(95/s)+1},(_,i,)=>{const n=Math.round(95/s),z=-53+95*i/n;return{x:sx*x,z,nx:sx,nz:0,fx:sx,fz:0,s:z/9.5*12.4,k:4}})];
export const DECKS=[
 {id:'l0',path:of(0),d:.7,h:2.55,rows:28,dp:.70,rise:.2495,A,seat:.4320,ld:low},
 {id:'l1',path:of(1),d:21.6,h:10.3,rows:32,dp:.695,rise:.297,A,seat:.4320,ld:sh(18)},
 {id:'u',path:parts(S_,2),d:38.9,h:22.2,rows:29,dp:.71,rise:.620,A,seat:.4320,ld:low},
 {id:'n0',path:parts(N_,2),d:38.9,h:22.2,rows:11,dp:.73,rise:.55,A,seat:.4320,ld:low},
 {id:'n1',path:parts(N_,3),d:48.0,h:30.4,rows:16,dp:.75,rise:.66,A,seat:.4320,ld:r=>r>2?.10+(r-2)*.035:.05}];
for(const sx of[1,-1])for(const y of[38.0,43.1,47.8])DECKS.push({id:'b'+sx+y,lo:1e-6,path:box3(sx,sx>0?86.4:90),d:.6,h:y,rows:2,dp:1,rise:.45,A:9.5,ld:()=>.30});
/* the home emblem: three ridges with snow on them */
export function emblem(g,x,y,r,a,b){g.save();g.translate(x,y);const pk=(cx,h,w,c)=>{g.fillStyle=c;g.beginPath();g.moveTo((cx-w)*r,.62*r);g.lineTo(cx*r,(.62-h)*r);g.lineTo((cx+w)*r,.62*r);g.closePath();g.fill()},cap=(cx,h,w)=>{const t=.40,q=w*t,y0=.62-h,d=h*t;g.fillStyle=b;g.beginPath();g.moveTo(cx*r,y0*r);g.lineTo((cx+q)*r,(y0+d)*r);g.lineTo((cx+q*.45)*r,(y0+d*.72)*r);g.lineTo((cx+q*.05)*r,(y0+d*1.12)*r);g.lineTo((cx-q*.42)*r,(y0+d*.74)*r);g.lineTo((cx-q)*r,(y0+d)*r);g.closePath();g.fill()};
  pk(0,1.52,1.10,b);pk(-.56,.98,.52,b);pk(.56,.98,.52,b);pk(-.52,.86,.44,a);pk(.52,.86,.44,a);pk(0,1.34,.76,a);cap(0,1.34,.76);g.fillStyle=b;g.fillRect(-1.02*r,.62*r,2.04*r,.30*r);g.fillStyle=a;g.fillRect(-.94*r,.69*r,1.88*r,.16*r);g.restore()}
const ORG='#f5810f';
export function build(c){const{add,sweep,led,dark,q,tx,U,VN,conc,canvas,scan,amb,glassy}=c,K=Object.fromEntries(DECKS.map(k=>[k.id,k])),k_=kit(c),{box,bbox,sheet,end,suites,print,plane,many,unit,mouths,ground,trees}=k_;
  const cream=conc([.60,.52,.38]),creamL=conc([.66,.60,.47]),buff=conc([.52,.42,.27]),grey=conc([.34,.33,.31]),steel=conc([.60,.55,.44],{r:.6}),soff=conc([.085,.080,.072]),dk=conc([.028,.026,.026],{r:.6}),org=conc(VN.paint,{r:.55}),rail=conc([.05,.05,.052],{r:.5}),roofM=conc([.20,.21,.225],{r:.45,e:1}),flat=conc([.13,.135,.14]),sg=suites(4.4),tile=conc([.20,.075,.045]),brk=conc([.19,.065,.040]);
  const P=PL(3.6),Sp=PL.cut(n1,n2)(3.6),Np=[PL.cut(W0,n1)(3.6),PL.cut(n2,W1)(3.6)],[ud,uh]=end(K.u),[nd,nh]=end(K.n1),lipH=22.2;
  // ---- the walk halfway up the lower stand, with a pale rail in front of the back tier
  add(sweep(P,[[20.3,9.5],[21.4,9.5]]),grey);add(sweep(P,[[21.35,9.4],[21.35,10.75],[21.5,10.75]]),grey);
  // mouths of the tunnels, in the front of the back tier and higher up
  {const L=[];for(let n=-18;n<18;n++)L.push([n,11]);mouths(PL,K.l1,L,dk,buff,2.6,3.4);const F=[];for(let n=-17;n<18;n+=3)F.push([n,12]);mouths(PL,K.l0,F,dk,buff,2.6,3.2);
   const u=[];for(let n=-18;n<18;n++){if(n+.5>n1&&n+.5<n2)u.push([n,8])}mouths(PL,K.u,u,dk,creamL,2.8,2.6)}
  // ---- under the upper deck: back wall of the lower stand, soffit, a ribbon all the way round its edge
  add(sweep(P,[[44.1,19.6],[44.1,24.5]]),dk);add(sweep(P,[[38.4,20.4],[44.2,23.4]]),soff);
  add(sweep(P,[[38.4,20.35],[38.4,21.95]]),led([VN.NAME+' FOOTBALL','ORANGE AND WHITE','GET LOUD','THIRD DOWN','SMOKE ON THE RIVER'],['#fff3e2','#e8730c'],96,1.55));add(sweep(P,[[38.4,21.95],[38.4,22.95],[38.65,22.95]]),creamL);
  add(sweep(P,[[44.2,23.4],[ud+.6,uh-3.2]]),soff);
  // the rim of the open end
  add(sweep(Sp,[[ud+.6,uh],[ud+.6,uh+1.15],[ud+1,uh+1.15],[ud+1,uh-3.4]]),creamL);
  // the closed end: ten rows, a wall with the stairs in it, then fifteen more under the roof
  for(const p of Np){const[a,h]=end(K.n0);add(sweep(p,[[a-.1,h],[47.8,h]]),grey);add(sweep(p,[[47.8,h],[47.8,31.3],[48,31.3]]),creamL);add(sweep(p,[[nd+.5,nh],[nd+.5,nh+4.6]]),grey);add(sweep(p,[[nd+.9,nh+4.6],[nd+.9,20.6]]),dk);for(const y of[22,28,34,40])add(sweep(p,[[61.9,y],[61.9,y+1.1]]),y===40?steel:grey);
    // the roof: a long grey strip on raking steel
    add(sweep(p,[[49.6,45.0],[63.0,46.6]]),soff);add(sweep(p,[[49.6,45.0],[49.6,45.9],[63.4,47.6],[63.4,46.4]]),roofM)}
  {const Aa=[],St=[];for(let n=-18;n<18;n+=.5){if(n>n1-.3&&n<n2+.3)continue;const p=PL.at(n*12.4+6.2),ry=Math.atan2(p.fx,p.fz),[x,z]=pt(p,60.6);Aa.push([x,41.6,z,ry,.35,9.6,.5]);const[a,b]=pt(p,61.6);St.push([a,23,b,ry,.8,46,.9]);if(Number.isInteger(n)){const[u,v]=pt(p,47.75),h=28.2;St.push([u,h+1.5,v,ry,3.4,3.2,.5]);const[u2,v2]=pt(p,47.45);Aa.push([u2,h+1.35,v2,ry,2.4,2.3,.1])}}many(unit,dk,Aa.filter(a=>a[4]===2.4));many(unit,steel,[...Aa.filter(a=>a[4]!==2.4),...St])}
  /* ---- suites: four storeys of cream bands and open boxes on each side, standing on the back of the upper deck */
  const zc=-5.5,L0=96,faceB=print(2048,360,(g,W,H)=>{const m=H/16.2,Y=v=>H-v*m,R=(c,y,h,x=0,w=W)=>{g.fillStyle=c;g.fillRect(x,Y(y+h),w,h*m)};R('#dfcf9f',0,16.2);R('#cdb983',1.55,.12);for(const y of[2.0,7.1,11.8]){R('#12100f',y,3.05);R('#2e2822',y+2.55,.5);for(let i=0;i<64;i++)R('#d8c79a',y+2.6,.14,i*W/64,W/64-3);for(let i=0;i<=24;i++)R('#6b6251',y,3.05,i*W/24-3,6)}R('#b9a469',15.9,.3);R('#c0563a',5.2,.06);R('#c0563a',14.95,.06)},{glow:.10});
  for(const s of[1,-1]){const x0=s>0?85.8:89.4,ry=-s*Math.PI/2;// three real openings, so the people inside show
    const seg=(y,h)=>{const o=box(1.0,h,L0,s*(x0+.3),y+h/2,zc,cream);return o};for(const[y,h]of[[35.9,2.5],[41.4,1.95],[46.3,1.75],[50.7,1.6]])seg(y,h);
    for(const y of[38.4,43.35,48.05]){box(9,.25,L0,s*(x0+5),y-.55,zc,soff);box(.3,3.2,L0,s*(x0+5.2),y+1.2,zc,sg);const M=[];for(let i=0;i<=24;i++)M.push([s*(x0+1.4),y+1.2,zc-L0/2+i*L0/24,0,2.6,3.1,.14]);many(unit,grey,M)}
    box(17,16.4,1,s*(x0+8.5),44.1,zc-L0/2,cream);box(17,16.4,1,s*(x0+8.5),44.1,zc+L0/2,cream);box(17,.5,L0,s*(x0+8.5),35.7,zc,soff);box(17,.6,L0,s*(x0+8.5),52.3,zc,flat);
    // penthouse, and the outside: tall buff walls to the ground, a bow of glass
    bbox(9,4.4,62,s*(x0+11),54.6,zc-6,cream);bbox(6,3.0,18,s*(x0+12),54,zc+38,cream);
    bbox(9.4,52,L0-2,s*(x0+13),26,zc,buff);for(const y of[9,17,25,33,41,49])box(9.8,.7,L0-1.6,s*(x0+13),y,zc,creamL);
    if(s<0){const g=new T.CylinderGeometry(33,33,9,48,1,true,Math.PI*1.24,Math.PI*.52),m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),b=step(.42,fract(uv().y.mul(3)));m.colorNode=mix(vec3(.62,.61,.58),vec3(.05,.07,.085),b);m.roughnessNode=float(.4);amb(m);const o=add(g,m);o.scale.x=.52;o.position.set(-(x0+10),20,zc+4)}
    {const g=new T.CylinderGeometry(s>0?17:27,s>0?17:27,s>0?21:24,40,1,true,s>0?Math.PI*.22:Math.PI*1.22,Math.PI*.56),m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),v=uv().y.mul(s>0?7:8),b=step(.16,fract(v)),mu=step(.03,fract(uv().x.mul(20)));m.colorNode=mix(s>0?vec3(.42,.40,.35):vec3(.62,.61,.58),vec3(.035,.060,.085),b.mul(mu));m.roughnessNode=float(.2);amb(m);m.emissiveNode=m.emissiveNode.add(glassy(.14).mul(b).mul(mu)).add(vec3(.9,.66,.38).mul(b).mul(mu).mul(rand(floor(vec2(uv().x.mul(20),v)))).mul(U.lamp).mul(.25));const o=add(g,m);o.scale.x=.55;o.position.set(s*(x0+13.4),s>0?36:36,zc+(s>0?4:0));}
    // where the back rows of the deck run in under it
    const M=[];for(let i=0;i<12;i++)M.push([s*(x0+9),17.8,zc-L0/2+4+i*8,0,1.3,35.6,1.3]);many(unit,steel,M);box(.5,6,L0,s*(x0+7.5),35.5-2.6,zc,dk)}
  /* ---- the open steel frame that carries the rest: columns, cross bracing, and two walks with pale parapets */
  {const C=[],X=[],L=[];const n=Math.floor((n2-n1)*2);for(let i=0;i<=n;i++){const sN=n1+(n2-n1)*i/n,p=PL.at(sN*12.4),ry=Math.atan2(p.fx,p.fz);for(const[d,h]of[[60.2,uh-3],[52,uh-10]]){const[x,z]=pt(p,d);C.push([x,h/2,z,ry,.62,h,.62])}
      {const[x,z]=pt(p,56),l=Math.hypot(8.2,7);L.push([x,uh-7,z,ry,.35,.5,l])}
      if(i<n){const p2=PL.at((sN+(n2-n1)/n)*12.4),a=pt(p,60.2),b=pt(p2,60.2),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,w=Math.hypot(b[0]-a[0],b[1]-a[1]),r_=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);for(const y of[4.3,13,21.6])for(const s of[1,-1])if((i+(y>10?1:0))%2===0||y<5)X.push([mx,y,mz,r_,Math.hypot(w,7.6),.26,.26,s*Math.atan2(7.6,w)]);X.push([mx,29.5,mz,r_,w,.3,.3,0])}}
    many(unit,steel,C);many(unit,steel,X);for(const y of[8.6,17.4,25.6])add(sweep(Sp,[[60.4,y+1.15],[60.4,y],[49,y]]),grey),add(sweep(Sp,[[50,y],[50,y+3.4]]),dk);add(sweep(PL.cut(-9,9)(4),[[60.4,12.6],[60.4,13.8],[60.6,13.8],[60.6,12.6],[66,12.6],[66,13.9]]),cream);add(sweep(P,[[45,0],[45,20]]),brk)}
  // brick and arches round the closed end at street level
  for(const p of Np){const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,b=abs(fract(u.div(7.2)).sub(.5)).mul(7.2),n=texture(tx.noise,vec2(u,v).div(7)).r,op=step(b,2.3).mul(step(1,v)).mul(step(v,float(5.4).add(float(5.3).sub(b.mul(b)).max(0).sqrt()))),w=step(b,1.9).mul(step(10.6,v)).mul(step(v,15.8)),bd=step(abs(v.sub(9.4)),.3).add(step(abs(v.sub(17)),.35)).min(1);m.colorNode=mix(mix(vec3(.20,.068,.042).mul(n.mul(.5).add(.72)),vec3(.50,.45,.36),bd),vec3(.03,.032,.036),max(op,w));m.emissiveNode=vec3(.9,.62,.34).mul(max(op,w)).mul(U.lamp).mul(.22);m.roughnessNode=float(.85);amb(m);add(sweep(p,[[62.2,0],[62.2,19.5]]),m);add(sweep(p,[[62.2,19.5],[61,19.5],[61,20.6]]),creamL)}
  // ---- the board: forty one metres wide, on two great pipes
  {const z=124.6,bk=print(2048,660,(g,W,H)=>{g.fillStyle='#e9dfbf';g.fillRect(0,0,W,H);g.strokeStyle='#fbf7e8';for(let i=0;i<40;i++){const a=i/40*6.283;g.lineWidth=16;g.beginPath();g.moveTo(W/2,H/2);g.lineTo(W/2+Math.cos(a)*1400,H/2+Math.sin(a)*1400);g.stroke()}emblem(g,W/2,H*.44,190,ORG,'#fff');g.fillStyle=ORG;g.font='700 120px "Saira Condensed",Arial';g.textAlign='center';g.letterSpacing='22px';g.fillText(VN.NAME,W/2+11,H*.93)},{glow:.4});plane(42.4,14.2,0,51.8,z+1.7,bk,0);box(43,14.8,2.6,0,51.8,z+.2,dk);
    for(const s of[-1,1]){const cy=(r,h,x,y,zz,rz=0)=>{const o=add(new T.CylinderGeometry(r,r,h,14),steel);o.position.set(x,y,zz);o.rotation.z=rz;return o};cy(1.0,33,s*13,16.5,z+3);cy(.85,9.6,s*20,40,z+1);if(s>0){cy(.95,46,0,34.5,z+2,Math.PI/2);for(let i=0;i<6;i++)cy(.62,10,-6.5+i*2.6,40,z+1.4)}}
    const t=print(1024,120,(g,w,h)=>{g.fillStyle='#8e8d88';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='700 84px "Saira Condensed",Arial';g.textAlign='center';g.textBaseline='middle';g.letterSpacing='10px';g.fillText(VN.NAME+' STADIUM',w/2,h/2+4)},{glow:.6});plane(19,2.1,0,60.6,z-1.2,t,Math.PI)}
  /* ---- the way in at the two north corners: a low notch in the seats, walled in brick with a thin pale cap level with the rows beside it, rounded at the back */
  {const bm=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,n=texture(tx.noise,vec2(u,v).div(3.3)).r,by=v.div(.09),bx=fract(u.div(.26).add(floor(by).mul(.5))),mo=max(step(bx,.05),step(fract(by),.13));bm.colorNode=mix(vec3(.205,.075,.043).mul(n.mul(.55).add(.7)),vec3(.24,.19,.15),mo.mul(.35));if(q.clear){const g=scan(tx.brick,2.2,1.2,70);bm.colorNode=vec3(.215,.078,.045).mul(n.mul(.5).add(.72)).mul(g.tone.mul(.85).add(.15));bm.normalNode=g.normal}bm.roughnessNode=float(.85);amb(bm);
  for(const s of[1,-1]){const a=[s*36.6,-49.6],U_=[s*.905,.425],V_=[-.425*s,.905],w=2.7,L=6.4,at=(d,e)=>[a[0]+U_[0]*d+V_[0]*e,a[1]+U_[1]*d+V_[1]*e],top=d=>2.42+Math.max(0,d*.905-.9)*.356,l=[];
    for(let i=0;i<=7;i++){const d=i/7*L;l.push([...at(d,w),top(d)])}for(let i=1;i<9;i++){const t=i/9*Math.PI;l.push([...at(L+Math.sin(t)*1.35,w*Math.cos(t)),top(L+Math.sin(t)*1.35)])}for(let i=7;i>=0;i--){const d=i/7*L;l.push([...at(d,-w),top(d)])}
    sheet(l.map(([x,z,t])=>[x,z,t+.12,0]),bm);sheet(l.map(([x,z,t])=>[x,z,t+.32,t+.10]),creamL);const c=at(L/2-.4,0);box(w*2,.12,L+1.5,c[0],.07,c[1],conc([.20,.115,.080]),Math.atan2(U_[0],U_[1]));const g=at(L+1.15,0);box(2.6,2.3,.3,g[0],1.15,g[1],dk,Math.atan2(U_[0],U_[1]))}}
  // the tunnel in the middle of the north end and the dark one opposite
  {const zN=-59.9;box(5.2,2.6,.4,0,1.3,zN-.1,dk);box(5.6,.35,.5,0,2.75,zN+.05,org);for(const s of[-1,1])box(.16,1.1,2.6,s*2.75,.75,zN+1.2,org);box(4.4,2.3,.4,0,1.15,59.9,dk);box(5.2,.4,.5,0,2.55,59.9,creamL)}
  // ---- outside: the river to the south, brick halls and fall trees on the other three sides
  if(!q.inside){ground([.075,.090,.034],74,{plaza:118,lot:.62});const riv=new T.MeshStandardNodeMaterial();riv.colorNode=vec3(.045,.070,.066).mul(texture(tx.noise,uv().mul(vec2(9,3))).r.mul(.4).add(.8));riv.roughnessNode=float(.18);amb(riv);riv.emissiveNode=riv.emissiveNode.add(glassy(.05).mul(.5));const o=add(new T.PlaneGeometry(860,150),riv);o.rotation.x=-Math.PI/2;o.position.set(0,-.1,300);
    const cl=(x,z)=>Math.abs(x)<128&&z>-138&&z<158||z>220&&z<380||x<-118&&x>-205&&z>-60&&z<70;trees(q.taa?300:150,[],cl);trees(q.taa?150:80,[],cl,{a:[.17,.050,.012],b:[.21,.105,.016]});trees(q.taa?90:50,[],cl,{a:[.13,.022,.012],b:[.20,.13,.02]});
    for(const[x,z,w,h,d]of[[160,-70,26,20,60],[196,-10,30,17,52],[166,60,24,14,48],[-160,-80,40,18,26],[-60,-172,70,20,22],[30,-178,56,16,24],[110,-168,30,22,40],[-215,20,26,24,60],[-128,-150,24,30,24]]){bbox(w,h,d,x,h/2,z,brk);box(w+1.4,1.6,d+1.4,x,h+.5,z,tile);for(let y=4;y<h-2;y+=4.2)box(w+.12,1.6,d+.12,x,y,z,dk)}
    {const C=[];box(80,7,116,-161,3.5,5,cream);for(let i=0;i<220;i++){if(k_.rn()<.12)continue;C.push([-196+(i%5)*17.4+(i%2)*.4,7.7,-48+Math.floor(i/5)*2.5,0,4.4,1.45,1.8])}const cm=new T.MeshStandardNodeMaterial(),h=hash(instanceIndex);cm.colorNode=mix(mix(vec3(.55,.55,.55),vec3(.05,.055,.065),step(.40,h)),mix(vec3(.34,.022,.022),vec3(.03,.07,.20),step(.90,h)),step(.74,h));cm.roughnessNode=float(.35);amb(cm);many(unit,cm,C,1)}}
  return{ud,uh,nd,nh}}
const bn=Math.round(PL.sOf(33.2,52.4)/12.4),tg=(p,{abs,step,max,min,float})=>{const x=abs(p.x),z=p.z.negate(),dx=x.sub(36.6),dz=z.sub(49.6),al=dx.mul(.905).sub(dz.mul(.425)),ac=dx.mul(.425).add(dz.mul(.905));return step(-2,al).mul(step(al,7.5)).mul(step(abs(ac),2.8)).mul(step(p.y,9))};
export const OPT={ais:[.16,.155,.145],emK:12.5,emRot:Math.PI/2,em:[[.80,.205,.004],[.74,.74,.70]],seat:[[.17,.165,.155],[.17,.165,.155]],seatHi:[[.21,.20,.185],[.21,.20,.185]],fanSun:1.02,paintK:.95,
 fans:[[[.92,[1.22,1.21,1.20]]],[[.92,[1.42,.36,.008]]]],ez:{size:372,ls:60,check:5/3,blank:1,n:[[.80,.205,.004],[.76,.76,.73],[.7,.7,.7]],s:[[.80,.205,.004],[.76,.76,.73],[.7,.7,.7]]},
 patch:[[28.0,31.6,-23,23,[.78,.20,.006]],[28.9,32.4,-44,-26,[.78,.20,.006]],[28.9,32.4,26,42,[.78,.20,.006]],[33.0,60,-52,41,[.215,.125,.088]]],
 band:{at:[40,7,62],x:[10,60],z:[30,75],y:9.9,s:[(bn-.5)*12.4,(bn+.5)*12.4],rows:25.6,sou:22.5,coat:[.86,.21,.008],sash:[.85,.84,.80],sw:.9,hat:[.85,.84,.80],plume:[.90,.24,.01]},
 towel:[[.92,.24,.01],[.90,.89,.86]],flags:[[.88,.22,.008],[.86,.85,.82]],post:0xf4f4f0,postH:12.2,pads:[.78,.20,.006],ribbon:['#e8730c','#fff'],conf:[[.95,.25,.01],[.95,.95,.93],[.95,.55,.12]],
 wallH:2.35,wall:'brick',brick:[.215,.078,.045],piers:0,
 wallGap:({abs,p})=>{const x=abs(p.x).sub(36.6),z=p.z.negate().sub(49.6);return abs(x.mul(.425).add(z.mul(.905))).greaterThan(2.85).or(p.z.greaterThan(-20)).or(abs(p.x).lessThan(30))},
 holes:h=>tg(h.p,h),clear:h=>tg(h.p,h),
 lights:[1,-1].flatMap(s=>[[30,15],[6,13],[-9,13],[-38,17]].map(([z,w])=>({x:s*(s>0?90.5:94),y:59.6,z,w,h:3.6,base:52,aim:[0,0,z*.3]}))),glow:[52,34],
 boards:()=>[[41.4,13.3,0,51.8,123.2,0,-20,0]],
 flagAt:i=>{const f=[];for(let k=0;k<12;k++){const n=n1+(n2-n1)*(.24+.52*k/11),p=PL.at(n*12.4),[x,z]=pt(p,i.ud+.9);if(Math.abs(x)>23)f.push([x,i.uh+1,z])}return f},
 shade:[['x',88,52,48],['x',97,40,200],['z',122,40,200]],sunAz:104,fly:{r:236,y:[122,160],at:[14,-2],fov:[42,62]}};
