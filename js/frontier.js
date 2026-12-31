// The fifth stadium, a neutral site: a closed dome in Texas for the holiday bowl. Five levels of seats, two steel arches a quarter of a mile long carrying the roof,
// a screen fifty metres wide hung over midfield, and glass walls at both ends. Half the building wears each team's colour, and the two meet behind the goalposts.
// Traced from two photographs taken inside. Both cameras were solved from the yard numbers, and the edges of the decks matched in the two to under a metre;
// the arches, screen and doors are set to their published sizes. 80,000 seats.
import * as T from 'three/webgpu';
import {texture,uv,vec2,vec3,float,mix,smoothstep,fract,floor,abs,step,max,min,rand,positionLocal,positionWorld,cameraPosition,normalize,dot,pow,length} from 'three/tsl';
import {plan,pt,kit} from './plan.js';
import {VN as HM} from './venue.js';
/* blue and crimson, unless a school has brought its own colours to the title game */
const lin=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<.04?x/12.9:((x+.055)/1.055)**2.4),TI=HM.host?1:0,UC=TI?HM.css2:'#1c4fc4',GC=TI?HM.opp?.css||'#b9560f':'#9c1529',to=(h,a)=>{if(!TI)return a;const c=lin(h),k=Math.max(...a)*.82/Math.max(...c);return c.map(x=>x*k)},us=a=>to(UC,a),gu=a=>to(GC,a);
const ring=(F,B)=>{const q=F.map((f,i)=>[f[0],f[1],B[i][0],B[i][1]]),m=(sx,sz,r)=>{const a=q.map(([a,b,c,d])=>[sx*a,sz*b,sx*c,sz*d]);return r?a.reverse():a};return[...m(1,1),...m(1,-1,true).slice(1),...m(-1,-1).slice(1),...m(-1,1,true).slice(1)]};
const side=(F,B)=>{const q=F.map((f,i)=>[f[0],f[1],B[i][0],B[i][1]]);return[...q,...q.slice(0,-1).map(([a,b,c,d])=>[a,-b,c,-d]).reverse()]};
const loop=(F,B,D,n)=>{const p=ring(F,B),A=plan(p,D).tot/n;return plan(p,D,{A,ref:[0,-F[0][1]],ph:.5})}; // the seam between the colours falls on the middle of each end
const F1=[[0,-66.4],[16,-66],[28.7,-60.8],[36,-50],[39.8,-34],[42,0]],B1=[[0,-84],[18,-83],[35,-77.4],[47.5,-69],[55,-57],[59.6,-33],[61,0]].filter((_,i)=>i!==4),
 P1=loop(F1,[[0,-84.4],[18.4,-83.4],[37,-77],[50,-65.5],[58,-38],[60.6,0]],18.6,44),
 P2=loop([[0,-80.6],[18,-80],[34,-77.6],[47,-72.6],[54.6,-63],[59.4,-44],[61.4,-24],[62,0]],[[0,-96.6],[21,-95.8],[40.5,-92.6],[57.5,-84.6],[67.6,-72.4],[74,-49.5],[77,-27],[78,0]],16,44);
const arc=(F,B,D,A,k)=>[1,-1].map(s=>{const q=F.map((f,i)=>[s*f[0],f[1],s*B[i][0],B[i][1]]);return plan(q,D,{A,k:s>0?1:2,ref:q[q.length>>1].slice(0,2),ph:.5})});
const sym=a=>[...a,...a.slice(0,-1).map(([x,z])=>[x,-z]).reverse()];
const P3N=[-1,1].flatMap(e=>arc([[36.6,-79],[50,-70],[60,-57.6],[66.2,-41.4]].map(([x,z])=>[x,e*-z]),[[37,-93.4],[57.6,-82],[71,-66.6],[80.4,-45.6]].map(([x,z])=>[x,e*-z]),14.4,9.4)),
 P3S=arc(sym([[66.6,-40.4],[70,-21],[72,0]]),sym([[80.4,-44],[84.4,-23],[86.4,0]]),14.4,9.4),
 P4=arc(sym([[38.8,-97],[53.5,-87],[65.6,-65.5],[73,-37],[76,0]]),sym([[39.6,-124],[71,-110],[90,-80.5],[99,-44],[102,0]]),25.6,10.4);
export const RING=s=>P1(s).map(p=>({...p,x:p.x-p.nx*(1.6),z:p.z-p.nz*(1.4)}));export const sAt=p=>p.s;
// blue on the west, crimson on the east
export const PATTERN=[n=>n<=0?1:0,()=>1,()=>0];
const all=L=>s=>L.map(f=>f(s)),low=()=>.02,sh=(a,b=.05,k=.04)=>r=>r>a?b+(r-a)*k:.03;
export const DECKS=[
 {id:'a',path:s=>[P1(s)],d:.5,h:3.35,rows:23,dp:.79,rise:.222,A:P1.A,seat:.4422,ld:sh(16,.10,.05)},
 {id:'b',path:s=>[P2(s)],d:.5,h:10.3,rows:15,dp:.82,rise:.40,A:P2.A,seat:.4422,ld:sh(9,.10,.05)},
 {id:'cn',path:all(P3N),d:.5,h:19.2,rows:14,dp:.82,rise:.42,A:9.4,seat:.4422,ld:sh(9,.10,.05)},
 {id:'cs',path:all(P3S),d:.5,h:18.2,rows:16,dp:.82,rise:.43,A:9.4,seat:.4422,ld:sh(10,.10,.05)},
 {id:'fc',lo:1e-6,path:s=>[P1(s)],d:1.3,h:.02,rows:1,dp:1.2,rise:0,A:P1.A,seat:.62,ld:()=>.3},{id:'hof',lo:.6,path:s=>[P1(s)],d:20.0,h:8.95,rows:2,dp:1.1,rise:.18,A:P1.A,seat:.62,ld:()=>.26},{id:'s0',lo:.6,path:all(P4),d:6.5,h:24.95,rows:2,dp:1.1,rise:.18,A:10.4,seat:.62,ld:()=>.26},{id:'s1',lo:.6,path:all(P4),d:5.6,h:28.75,rows:2,dp:1.1,rise:.18,A:10.4,seat:.62,ld:()=>.26},{id:'s2',lo:.6,path:all(P4),d:3.8,h:32.75,rows:2,dp:1.1,rise:.18,A:10.4,seat:.62,ld:()=>.26},
 {id:'d0',path:all(P4),d:.5,h:36.7,rows:7,dp:.80,rise:.40,A:10.4,seat:.4422,ld:low},
 {id:'d1',path:all(P4),d:7.2,h:42.2,rows:22,dp:.80,rise:.52,A:10.4,seat:.4422,ld:low}];
/* the bowl's emblem: a wagon wheel */
export function emblem(g,x,y,r,a,b){g.save();g.translate(x,y);const C=(q,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,q*r,0,7);g.fill()};C(1,b);C(.93,a);C(.76,b);g.strokeStyle=a;g.lineWidth=r*.085;for(let i=0;i<8;i++){const t=i/8*Math.PI*2+Math.PI/8;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(t)*r*.82,Math.sin(t)*r*.82);g.stroke()}C(.27,a);C(.17,b);C(.08,a);g.restore()}
const R_=312,yA=z=>80.4-z*z/(2*R_); // underside of the arches: a circle of 1,025 feet radius with its crown 292 feet over the grass
export function build(c){const{add,sweep,led,dark,q,tx,U,VN,conc,canvas,scan,amb,glassy,vb}=c,K=Object.fromEntries(DECKS.map(k=>[k.id,k])),k_=kit(c),{box,bbox,sheet,end,suites,print,plane,many,unit,mouths}=k_;
  const pale=conc([.30,.30,.295]),grey=conc([.27,.275,.28]),soff=(()=>{const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide});m.colorNode=vec3(.030,.032,.037);return m})(),dk=conc([.020,.022,.028],{r:.6}),navy=conc([.012,.030,.105],{r:.5}),steel=conc([.52,.53,.53],{r:.5}),sg=suites(4.2,.13),white=new T.MeshBasicNodeMaterial({side:T.DoubleSide});white.colorNode=vec3(.62,.64,.68);
  const stm=(()=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),u=uv().x.div(4.6),v=uv().y,b=fract(u),id=floor(u),k=rand(vec2(id,3)),k2=rand(vec2(id,9)),part=step(.045,b).mul(step(b,.955)),tv=step(.36,b).mul(step(b,.66)).mul(step(.34,fract(v.div(3.2)))).mul(step(fract(v.div(3.2)),.62)).mul(step(.35,k2)),lamp=smoothstep(.55,1,fract(v.div(3.2)));m.colorNode=mix(vec3(.20,.20,.205),vec3(.055,.045,.036),part);m.roughnessNode=float(.8);amb(m);m.emissiveNode=m.emissiveNode.add(mix(vec3(.30,.19,.095).mul(k.mul(.55).add(.35)).mul(lamp.mul(.75).add(.35)),mix(vec3(.10,.22,.50),vec3(.46,.40,.32),k),tv).mul(part).mul(.62));return m})(),glR=(()=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide,transparent:true,depthWrite:false});m.colorNode=vec3(.30,.36,.40);m.opacityNode=float(.34);m.roughnessNode=float(.2);return amb(m)})();
  const lampW=(()=>{const m=new T.MeshBasicNodeMaterial();m.colorNode=vec3(1.7,1.75,1.8);return m})(),ribN=led(['WIN IT HERE','HOLIDAY BOWL','NEUTRAL GROUND'],['#eef2ff','#3b4a66'],56,1.2),ribS=ribN;
  const part_=conc([.11,.11,.115],{r:.7});
  // open boxes in a row: a lit back wall, a floor, a low front, and a pale partition between each pair
  const boxes=(P,f,d0,d1,y,h,front)=>{const p=f(3.4);add(sweep(p,[[d1,y-.2],[d1,y+h]]),stm);add(sweep(p,[[d0,y-.12],[d1,y+.45]]),grey);if(front)add(sweep(p,[[d0,y-.75],[d0,y+.72],[d0+.18,y+.72]]),front);const L=[],n0=Math.ceil(f.s0*2),n1=f.s1*2;for(let n=n0;n<n1;n++){const q_=f.at(n*6.2+3.1),[x,z]=pt(q_,(d0+d1)/2);L.push([x,y+h/2-.1,z,Math.atan2(q_.fx,q_.fz),.16,h+.2,d1-d0])}many(unit,part_,L)};
  const A=P1(3.4),B=P2(3.4),Cn=P3N.map(f=>f(3.4)),Cs=P3S.map(f=>f(3.4)),D=P4.map(f=>f(3.6)),e=Object.fromEntries(DECKS.map(k=>[k.id,end(k)]));
  /* ---- field level: a low padded wall, then the club standing in the open under the first deck, lit from inside */
  add(sweep(A,[[.2,0],[.2,1.15],[.45,1.15]]),navy);add(sweep(A,[[4.6,0],[4.6,3.1]]),stm);add(sweep(A,[[.2,2.5],[4.6,2.5]]),soff);add(sweep(A,[[.2,2.45],[.2,3.75]]),navy);add(sweep(A,[[.2,3.75],[.2,4.25],[.36,4.25]]),steel);
  {const L=[],N=44;for(let i=0;i<N;i++){const p=P1.at((i-N/2+1)*12.4),[x,z]=pt(p,1.0);L.push([x,1.3,z,Math.atan2(p.fx,p.fz),.5,2.5,.7])}many(unit,grey,L)}
  // back of the first deck, the sunken boxes behind it, and the second deck's edge
  const shell=(p,k,x,un,lip,rib)=>{add(sweep(p,[[.1,k.h-1.15],[.1,k.h+.05]]),lip);add(sweep(p,[[.1,k.h+.05],[.1,k.h+.95],[.25,k.h+.95]]),rib||pale);add(sweep(p,[[.1,k.h-1.15],[x+2.5,un]]),soff)};
  add(sweep(A,[[e.a[0]+.2,e.a[1]],[e.a[0]+.2,e.a[1]+1.15],[e.a[0]+.5,e.a[1]+1.15]]),pale);
  add(sweep(A,[[e.a[0]+.4,e.a[1]-.1],[e.a[0]+7,e.a[1]-.1],[e.a[0]+7,16]]),soff);shell(B,K.b,e.b[0],14.2,pale);add(sweep(B,[[e.b[0]+.2,e.b[1]],[e.b[0]+.2,e.b[1]+1.0],[e.b[0]+.5,e.b[1]+1.0]]),pale);
  // open fronted suites in the gap behind the second deck at each end
  boxes(A,P1,e.a[0]+.9,e.a[0]+5.6,8.9,2.6,pale);{const L=[];for(let n=-22;n<22;n++){const p=P1.at(n*12.4+6.2),[x,z]=pt(p,e.a[0]+.9);L.push([x,9.3,z,Math.atan2(p.fx,p.fz),1.1,3.2,1.3])}many(unit,grey,L)}
  // the club lounge behind the second deck, lit up behind its rail
  for(const f of P3S){const p=f(3.4);add(sweep(p,[[-4.4,15.2],[8,15.4]]),grey);add(sweep(p,[[2.4,15.2],[2.4,18]]),stm);add(sweep(p,[[-4.4,15.2],[-4.4,16.2]]),glR)}for(const f of P3N){const p=f(3.4);add(sweep(p,[[4.6,16.0],[4.6,19]]),stm)}
  {const mid=P2.sOf(0,80.6)/12.4;for(const a of[P2.cut(P2.s0+3.4,mid-3.4),P2.cut(mid+3.4,P2.s1-3.4)])add(sweep(a(3.4),[[e.b[0]+3.6,e.b[1]],[e.b[0]+3.6,24]]),sg);}
  for(const p of Cn){shell(p,K.cn,e.cn[0],23,pale);{const r_=6,d=K.cn.d+r_*.82,h=K.cn.h+r_*.42;add(sweep(p,[[d-.1,h-.3],[d-.1,h+.95],[d+.1,h+.95]]),pale)}add(sweep(p,[[e.cn[0]+.2,e.cn[1]],[e.cn[0]+.2,e.cn[1]+1.1],[e.cn[0]+.5,e.cn[1]+1.1]]),pale)}
  for(const p of Cs){shell(p,K.cs,e.cs[0],22.8,pale);add(sweep(p,[[e.cs[0]+.2,e.cs[1]],[e.cs[0]+.2,e.cs[1]+1.1],[e.cs[0]+.5,e.cs[1]+1.1]]),pale)}
  // the side decks stop in a raking white wall at each corner
  for(const p of Cs)for(const t of[p[0],p[p.length-1]]){const L=[];for(let i=0;i<=6;i++){const d=.1+(e.cs[0]+.4)*i/6,h=K.cs.h+(d-.5)/.82*.43;L.push([...pt(t,d),h+1.1,h-2.8])}sheet(L,pale)}
  /* ---- the suite levels: dark glass in two bands with the long white fascia between, names of the greats along it, and a ribbon board under the top deck */
  const rib=led([VN.NAME,...(TI?['NATIONAL TITLE GAME','ONE LEFT TO WIN','WIN IT HERE']:['HOLIDAY BOWL','NEUTRAL GROUND','WIN IT HERE']),'DEFENSE'],['#dfe8ff',UC],-96,1.2),ribE=led([...(TI?['NATIONAL TITLE GAME','ONE LEFT TO WIN','WIN IT HERE']:['HOLIDAY BOWL','NEUTRAL GROUND','WIN IT HERE']),'DEFENSE'],['#ffe2e4',GC],96,1.2);
  const nm=sg_=>{const t=canvas(4096,64,(g,w,h)=>{g.fillStyle='#e9eaec';g.fillRect(0,0,w,h);g.fillStyle='#3a4558';g.font='500 34px "Saira Condensed",Arial';g.textBaseline='middle';['CLASS OF 1978','ROLL OF HONOR','CLASS OF 1986','THREE TIME CHAMPIONS','CLASS OF 1993','ROLL OF HONOR','CLASS OF 2004','UNDEFEATED 2011'].forEach((s,i)=>g.fillText(s,80+i*w/8,h/2+2))}),m=new T.MeshStandardNodeMaterial({side:T.DoubleSide});t.wrapS=T.RepeatWrapping;m.colorNode=texture(t,vec2(uv().x.div(110*sg_),uv().y.div(1.5))).rgb.mul(.38);m.roughnessNode=float(.5);amb(m);m.emissiveNode=m.emissiveNode.add(texture(t,vec2(uv().x.div(110*sg_),uv().y.div(1.5))).rgb.mul(.05));return m};
  D.forEach((p,i)=>{const f=P4[i];boxes(p,f,6.2,10.8,24.9,2.9,null);add(sweep(p,[[5.2,27.5],[5.2,28.9],[5.4,28.9]]),dk);add(sweep(p,[[5.2,27.5],[10.8,27.8]]),soff);boxes(p,f,5.2,9.8,28.7,2.8,null);add(sweep(p,[[5.2,28.9],[5.2,29.6]]),glR);
    add(sweep(p,[[3.4,31.4],[9.8,31.6]]),soff);add(sweep(p,[[3.4,31.4],[3.4,32.9],[3.6,32.9]]),nm(i?-1:1));add(sweep(p,[[3.4,32.9],[3.4,33.6]]),glR);boxes(p,f,3.4,8.0,32.7,2.6,null);
    add(sweep(p,[[.1,35.2],[.1,36.4]]),i?rib:ribE);add(sweep(p,[[.1,36.4],[.1,37.4],[.3,37.4]]),grey);add(sweep(p,[[.1,35.2],[9,35.6]]),soff);
    // the top deck: seven rows, a pale wall with the stairs cut into it, twenty two more
    const[a,h]=e.d0,[x,y]=e.d1;add(sweep(p,[[a-.1,h],[7.0,h]]),grey);add(sweep(p,[[7.0,h],[7.0,43.1],[7.2,43.1]]),pale);
    // the long band of windows round the top, with a pier between each pair
    add(sweep(p,[[x+.3,y],[x+.3,y+1.1],[x+2.2,y+1.1]]),pale);add(sweep(p,[[x+2.2,y+1.1],[x+2.2,y+8.6]]),win)});
  {const L=[],M=[],S1=[];P4.forEach(f=>{for(let n=Math.ceil(f.s0);n<f.s1;n++){const p=f.at(n*12.4+6.2),ry=Math.atan2(p.fx,p.fz),h=e.d0[1];let[x,z]=pt(p,6.95);S1.push([x,h+1.15,z,ry,2.6,2.2,.35]);[x,z]=pt(p,8.8);for(const t of[-1,1])L.push([x+p.fz*t*1.6,h+2.2,z-p.fx*t*1.6,ry,.25,2.6,3.6]);const w=f.at(n*12.4);[x,z]=pt(w,e.d1[0]+2.0);M.push([x,e.d1[1]+4.6,z,Math.atan2(w.fx,w.fz),1.3,7.6,1.2])}});many(unit,pale,L);many(unit,dk,S1);many(unit,pale,M)}
  // tunnels: a dark mouth in each deck every other section
  {const g=(f,k,r,st=2)=>{const L=[];for(let n=Math.ceil(f.s0);n<f.s1-1;n+=st)L.push([n,r]);mouths(f,k,L,dk,grey,2.4,3)};g(P1,K.a,16);g(P2,K.b,8);P3N.forEach(f=>g(f,K.cn,6));P3S.forEach(f=>g(f,K.cs,7))}
  /* ---- the roof. Two box trusses run the whole length; between them a pale panel lets the light through over the field, and ribbed decking falls away on every side */
  const ribs=(a,b)=>{const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide}),P_=positionLocal,u=uv().x,v=uv().y,r=smoothstep(.0,.5,abs(fract(u.div(a)).sub(.5))),t=step(.93,fract(v.div(b))),n=texture(tx.noise,vec2(u,v).div(40)).r;m.colorNode=mix(vec3(.155,.158,.166).mul(r.mul(.26).add(.80)),vec3(.40,.405,.41),t.mul(.8)).mul(n.mul(.3).add(.85)).mul(smoothstep(96,52,P_.y).mul(.55).add(.50));return m},surf=(nu,nv,f,m)=>{const P=[],Uu=[],I=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=f(i/nu,j/nv);P.push(a[0],a[1],a[2]);Uu.push(a[3],a[4]);if(i&&j){const k=j*(nu+1)+i;I.push(k-nu-2,k-nu-1,k,k-nu-2,k,k-1)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uu,2));g.setIndex(I);g.computeVertexNormals();return add(g,m)};
  const rm=ribs(1.9,14),ZE=130,OPEN=60;
  for(const s of[1,-1]){const f=P4[s>0?0:1],n=40,E=f(f.tot/n);surf(n,9,(u,v)=>{const p=E[Math.round(u*n)],[ox,oz]=pt(p,e.d1[0]+3.4),oy=e.d1[1]+8.4,iz=Math.max(-ZE,Math.min(ZE,oz*1.02)),iy=yA(iz)+3,t=v;return[s*43+(ox-s*43)*t,iy+(oy-iy)*t-Math.sin(t*Math.PI)*-5.5,iz+(oz-iz)*t,iz,t*62]},rm)}
  for(const z0 of[1,-1])surf(10,12,(u,v)=>{const z=z0*(OPEN+(ZE-OPEN)*v),x=-38+76*u;return[x,yA(z)+4+Math.cos((u-.5)*Math.PI)*3.2,z,x*1.0,z]},ribs(2.6,11));
  // the moving panels, closed: white fabric glowing with the sky outside, over a grid of light trusses
  {const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,g1=step(.955,fract(u.div(6.35))),g2=step(.955,fract(v.div(7.5))),d1=step(.975,fract(u.div(6.35).add(v.div(7.5)))),d2=step(.975,fract(u.div(6.35).sub(v.div(7.5)))),n=texture(tx.noise,vec2(u,v).div(60)).r;m.colorNode=mix(mix(vec3(.60,.63,.66),vec3(.50,.36,.30),U.sunOn).mul(n.mul(.25).add(.80)),vec3(.24,.25,.265),max(max(g1,g2),max(d1,d2).mul(.8)));surf(12,16,(a,b)=>{const z=-OPEN+2*OPEN*b,x=-38+76*a;return[x,yA(z)+7+Math.cos((a-.5)*Math.PI)*4,z,x+38,z+OPEN]},m)}
  {const L=[],seg=7.2,n=Math.round(2*146/seg);const bar=(x,y,z,x2,y2,z2,w)=>{const dx=x2-x,dy=y2-y,dz=z2-z,l=Math.hypot(dx,dy,dz);L.push([(x+x2)/2,(y+y2)/2,(z+z2)/2,Math.atan2(dx,dz),w,w,l,0,-Math.asin(dy/l)])};
    for(const s of[1,-1])for(let i=0;i<n;i++){const z=-146+i*seg,z2=z+seg,y=yA(z),y2=yA(z2),X=[s*37.6,s*42.8];for(const x of X){bar(x,y,z,x,y2,z2,.62);bar(x,y+10.4,z,x,y2+10.4,z2,.62);bar(x,y,z,x,y+10.4,z,.34);bar(x,y,z,x,y2+10.4,z2,.30);bar(x,y+10.4,z,x,y2,z2,.30)}bar(X[0],y,z,X[1],y,z,.34);bar(X[0],y,z,X[1],y2,z2,.24)}
    // cross trusses at each end of the opening, bowed to match the roof
    for(const zc of[-OPEN,OPEN])for(let i=0;i<14;i++){const f=k=>[-37.6+75.2*k/14,yA(zc)-1.5+Math.cos((k/14-.5)*Math.PI)*5.2],a=f(i),b=f(i+1);bar(a[0],a[1],zc,b[0],b[1],zc,.42);bar(a[0],a[1]+4.4,zc,b[0],b[1]+4.4,zc,.42);bar(a[0],a[1],zc,b[0],b[1]+4.4,zc,.24);bar(a[0],a[1]+4.4,zc,b[0],b[1],zc,.24)}
    many(unit,steel,L)}
  /* ---- the ends: a glass wall 180 feet wide and 120 high, with standing decks in front of it */
  for(const s of[1,-1]){const z=s*128.5,g=(()=>{const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,w=72,h=42,mx=step(.985,fract(u.mul(5))),mt=step(.965,fract(u.mul(25))),my=step(.94,fract(v.mul(9))),vd=normalize(positionWorld.sub(cameraPosition)),sd=max(dot(vd,U.sun),0),sky=mix(mix(vec3(.30,.38,.44),vec3(.52,.64,.78),v),s<0?mix(vec3(1.55,.66,.24),vec3(.62,.50,.52),smoothstep(0,.85,v)).add(vec3(1.0,.62,.30).mul(pow(sd,40).mul(1.5).add(pow(sd,420).mul(5)).add(smoothstep(.99965,.9998,sd).mul(26)))):mix(vec3(.50,.38,.40),vec3(.24,.30,.45),v),U.sunOn),hz=smoothstep(.20,.24,v.add(texture(tx.noise,vec2(u.mul(1.7),.3)).r.mul(.12)));m.colorNode=mix(mix(vec3(.07,.09,.06),sky,hz),vec3(.10,.105,.12),max(mx,max(mt,my).mul(.8))).mul(.92);return m})();
    plane(76,41,0,35.5,z,g,s>0?Math.PI:0);surf(16,1,(u,v)=>{const x=-38+76*u;return[x,v?56+Math.cos((u-.5)*Math.PI)*8.6:56,z,u,v*.4+.6]},g);box(77,1.5,1.2,0,56,z-s*.6,steel);for(const x of[-22.8,-7.6,7.6,22.8])box(.7,42,.9,x,35,z-s*.5,steel);
    box(150,1,1,0,14.5,z,grey);for(const e_ of[-1,1])box(64,86,1,e_*70,43,z+s*.8,dk);box(140,22,1,0,72,z+s*1.2,dk);box(76,15,1,0,7.5,z,dk);
    for(const y of[24.2,36.1]){const zf=s*104.2,L=56,g_=(d,h0,h1,m,w=L)=>{const o=plane(w,h1-h0,0,(h0+h1)/2,s*d,m,s>0?Math.PI:0);return o};
      box(L,.35,1,0,y-.55,s*104.7,grey);const u=box(L,.3,8.4,0,y+.45,s*108.6,soff);u.rotation.x=-s*Math.atan2(3.2,7);g_(104.15,y-1.0,y+.2,y>30?(s>0?ribS:ribN):(s>0?ribS:ribN));g_(104.12,y+.2,y+1.05,glR);box(L,.08,.12,0,y+1.08,s*104.15,steel);
      box(L,1.1,.25,0,y+4.4,s*111.0,pale);box(L,.3,5,0,y+3.7,s*113.4,grey);for(const e_ of[-1,1]){box(.35,1.3,8.2,e_*L/2,y+2,s*108,pale).rotation.x=-s*Math.atan2(3.2,7);for(const x of[9.6,28.2])box(.9,y-15.5+.2,.9,e_*x,15.2+(y-15.5)/2,s*112,steel)}}
    {const t=print(2048,220,(g,w,h)=>{g.fillStyle='#0b1a3c';g.fillRect(0,0,w,h);g.fillStyle=UC;g.fillRect(0,0,w*.5,h);g.fillStyle=GC;g.fillRect(w*.5,0,w*.5,h);g.fillStyle='#fff';g.font='700 150px "Saira Condensed",Arial';g.textAlign='center';g.textBaseline='middle';g.letterSpacing='14px';g.fillText(TI?'TITLE':'HOLIDAY',w*.25,h/2+8);g.fillText(TI?'GAME':'BOWL',w*.75,h/2+8)},{glow:1.3});plane(44,4.5,0,20.1,s*104.0,t,s>0?Math.PI:0);box(45,5,.6,0,20.1,s*104.4,dk)}
    box(76,.5,30,0,15.6,s*112,grey);
    // field level behind the goalposts: suites under a long sloping canopy, with their guests on the terrace in front
    {const cz=t=>s*(65.4+t),r=plane(53,2.3,0,4.35,cz(.42),(()=>print(2048,90,(g,w,h)=>{g.fillStyle='#17254c';g.fillRect(0,0,w,h);for(let i=0;i<7;i++)emblem(g,140+i*295,h/2,36,'#e9eefc','#17254c')},{glow:.25}))(),s>0?Math.PI:0);r.rotation.x=s>0?.38:-.38;box(53,.3,.3,0,3.35,cz(.1),steel);for(let i=0;i<=10;i++)box(.35,3.4,.35,-26+i*5.2,1.7,cz(.6),grey);plane(53,3.4,0,1.8,cz(4.9),stm,s>0?Math.PI:0);
      const T_=[];for(let i=0;i<20;i++)T_.push([-24.5+i*2.6,1.06,cz(1.6+(i%2)*1.1),0,.75,.08,.75],[-24.5+i*2.6,.53,cz(1.6+(i%2)*1.1),0,.09,1.05,.09]);many(unit,steel,T_);}
    // towers of stairs either side of the glass, where the decks stop
    const TR=[],RL=[],flight=(e_,x,z0,y0,z1,y1)=>{const n=Math.round((y1-y0)/.36),L=Math.hypot(z1-z0,y1-y0),a=Math.atan2(y1-y0,z1-z0);for(let i=0;i<n;i++)TR.push([e_*x,y0+(y1-y0)*(i+.5)/n,s*(z0+(z1-z0)*(i+.5)/n),0,2.3,.1,Math.abs(z1-z0)/n+.06]);for(const t of[-1.2,1.2]){RL.push([e_*(x+t),(y0+y1)/2-.12,s*(z0+z1)/2,0,.12,.42,L,0,-s*a]);RL.push([e_*(x+t),(y0+y1)/2+1.0,s*(z0+z1)/2,0,.08,.10,L,0,-s*a]);for(let i=1;i<5;i++)RL.push([e_*(x+t),y0+(y1-y0)*i/5+.45,s*(z0+(z1-z0)*i/5),0,.05,1.1,.05])}};
    for(const e_ of[-1,1]){for(const[y0,y1]of[[15.85,24.45],[24.45,36.35]]){const n=y1-y0>10?3:2;let y=y0;for(let k=0;k<n;k++){const y2=y0+(y1-y0)*(k+1)/n,up=k%2===0;flight(e_,up?31:33.9,up?103.2:110.8,y,up?110.8:103.2,y2);if(k<n-1)box(5.8,.3,2.4,e_*32.4,y2-.15,s*(up?112:102),pale);y=y2}}
      // landings level with each deck, and the bridges over to the stands at the side
      for(const[y,x1]of[[24.45,44],[36.35,43.5]]){box(6.4,.35,2.8,e_*31.2,y-.2,s*102,pale);box(6.4,.35,2.8,e_*31.2,y-.2,s*112.2,pale);box(x1-34.6,.4,9,e_*(x1+34.6)/2,y-.2,s*107,pale);box(9,.4,2.8,e_*32.2,y-.2,s*112.2,pale);for(const t of[102.6,111.4]){const w=x1-34.6;box(w,.08,.08,e_*(x1+34.6)/2,y+1.1,s*t,steel);const g_=plane(w,1,e_*(x1+34.6)/2,y+.55,s*t,glR,0);box(w,.7,.3,e_*(x1+34.6)/2,y-.6,s*t,steel)}}
      box(9,.35,14,e_*32.6,15.6,s*107,pale);for(const zz of[100.6,113.6])for(const x of[29.6,35.3])box(.55,42,.55,e_*x,36,s*zz,steel);for(let i=0;i<4;i++)for(const x of[29.6,35.3])RL.push([e_*x,20.5+i*10.4,s*107.1,0,.26,.26,16.4,0,(i%2?1:-1)*.67]);box(7.6,10.5,2.2,e_*32,31.4,s*98.5,dk);const L=[];for(let i=0;i<6;i++)for(const t of[-1,1])L.push([e_*32+t*4.4,27+i*1.8,s*98.2,0,.5,.8,.5]);many(unit,lampW,L)}many(unit,pale,TR);many(unit,steel,RL)}
  // people on the standing decks are part of the crowd: see DECKS below
  /* ---- the screen over midfield */
  {const fr=dk;box(16.4,23.6,50.4,0,39,0,fr);{const u=print(1024,2048,(g,w,h)=>{g.fillStyle='#0b1020';g.fillRect(0,0,w,h);g.strokeStyle='#26324d';g.lineWidth=10;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*w/4,0);g.lineTo(i*w/4,h);g.stroke()}for(let i=0;i<=10;i++){g.beginPath();g.moveTo(0,i*h/10);g.lineTo(w,i*h/10);g.stroke();if(i<10)for(let k=0;k<4;k++){g.beginPath();g.moveTo(k*w/4,i*h/10);g.lineTo((k+1)*w/4,(i+1)*h/10);g.stroke()}}emblem(g,w/2,h/2,300,'#dfe6f8',UC)},{glow:.5});const o=plane(16.2,50.2,0,27.1,0,u);o.rotation.set(Math.PI/2,0,0)}for(const s of[1,-1]){const g=new T.CylinderGeometry(9.8*Math.SQRT2,7.2*Math.SQRT2,13.4,4,1);g.rotateY(Math.PI/4);const o=add(g,navy);o.scale.set(1,1,.22);o.position.set(0,46.4,s*26.2);const em=print(512,512,(q_,w,h)=>{q_.fillStyle='#0a1430';q_.fillRect(0,0,w,h);emblem(q_,w/2,h/2,190,'#e9eefc',UC)},{glow:.8});plane(8.6,8.6,0,46.6,s*28.35,em,s>0?0:Math.PI,s>0?.10:.10);box(17.6,10.2,1.6,0,34.9,s*27.1,fr)}
    const C=[];for(const x of[-5,5])for(const z of[-21,-7,7,21])C.push([x,66,z,0,.28,31,.28]);many(unit,dk,C);box(13,1,48,0,51.4,0,steel)}
  // speaker clusters on cables, and the trunk of ductwork along the foot of the roof
  {const L=[],Q_=[];for(const s of[1,-1])for(const[x,y,z]of[[46,57,-58],[54,54,-22],[54,54,22],[46,57,58]]){for(let i=0;i<9;i++){const a=(i-4)*.17;Q_.push([s*(x+Math.cos(a)*9-9),y+(i-4)*(i-4)*.16-1.2,z+Math.sin(a)*9,-s*a,.9,1.1,1.65])}L.push([s*x,y+13,z,0,.12,26,.12])}many(unit,conc([.55,.55,.53]),Q_);many(unit,dk,L);for(const p of D)add(sweep(p,[[17.4,60.6],[18.6,61.6],[17.4,62.6],[16.2,61.6],[17.4,60.6]]),steel)}
  return{}}
let win=null;
export const init=c=>{const U=c.U,m=new T.MeshBasicNodeMaterial({side:T.DoubleSide}),u=uv().x,v=uv().y,mu=step(.95,fract(u.div(1.5)));m.colorNode=mix(mix(vec3(.50,.58,.66),mix(vec3(.30,.32,.44),vec3(1.05,.52,.24),smoothstep(60,-90,positionWorld.z.sub(U.sz).mul(U.ends))),U.sunOn),vec3(.07,.075,.085),max(mu,step(.93,fract(v.div(3.7)))));win=m};
// the two decks in front of the glass at each end, seven rows apiece, and guests on the terrace behind the goalposts. Blue left, crimson right, like everywhere else
const flat=(e_,sx,z0,x0,x1,w)=>st=>{const n=Math.max(2,Math.round((x1-x0)/st)),o=[];for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;o.push({x:sx*x,z:e_*z0,nx:0,nz:e_,fx:0,fz:e_,s:(x-x0)/w*12.4+6.2,k:sx>0?1:2})}return[o]};
for(const e_ of[-1,1])for(const s of[1,-1]){for(const y of[24.45,36.35])DECKS.push({id:'e'+e_+y+s,path:flat(e_,s,104.3,.1,27.6,9.2),d:.3,h:y,rows:7,dp:.92,rise:.47,A:9.2,seat:.4422,ld:low});DECKS.push({id:'g'+e_+s,lo:1e-6,path:flat(e_,s,66,.2,25.5,2.6),d:.6,h:.02,rows:2,dp:1.7,rise:0,A:2.6,ld:()=>.16})}
// a third crowd stands at the rail on the open floor under them, and people are always crossing the bridges
for(const e_ of[-1,1])for(const s of[1,-1]){DECKS.push({id:'f'+e_+s,lo:1e-6,path:flat(e_,s,102.4,.1,30,7.5),d:.2,h:15.85,rows:3,dp:1.1,rise:0,A:7.5,ld:()=>.3});for(const y of[24.45,36.35])DECKS.push({id:'b'+e_+y+s,lo:1e-6,path:flat(e_,s,103.2,35,43,9),d:.2,h:y,rows:2,dp:3.4,rise:0,A:9,ld:()=>.5})}
/* late sun comes in low through the glass at one end. For any spot in the building: does the line back to the sun leave through that glass, or run into a deck, a tower or the big screen? */
const gate=(P,S)=>{const h=max(length(S.xz),.001),dx=S.x.div(h),dz=S.z.div(h),tn=S.y.div(h),at_=z=>{const t=float(z).sub(P.z).div(dz);return[P.x.add(dx.mul(t)),P.y.add(tn.mul(t)),t]},bd=(v,a,b,w)=>smoothstep(a-w,a+w,v).mul(smoothstep(b+w,b-w,v));
  const[gx,gy,gt]=at_(-128.5),ax=abs(gx),bars=smoothstep(.62,.05,abs(fract(gx.sub(7.6).div(15.2).add(.5)).sub(.5)).mul(15.2)).mul(.7).max(bd(gy,55.2,56.8,.5).mul(.7)),open=bd(gy,14.6,62,.7).mul(smoothstep(38.4,37.4,ax)).mul(step(0,gt));
  const[ex,ey,et]=at_(-106),axe=abs(ex),deck=bd(ey,22.8,28.6,.5).max(bd(ey,34.8,40.6,.5)).mul(smoothstep(28.5,27.7,axe)).max(bd(ey,17.6,22.6,.4).mul(smoothstep(22.8,22.1,axe))).max(smoothstep(29,30,axe).mul(.62)).mul(step(0,et));
  const[cx,cy,ct]=at_(0),scr=bd(cy,23,56,3).mul(smoothstep(13.5,10.5,abs(cx))).mul(step(0,ct));
  return open.mul(bars.oneMinus()).mul(deck.oneMinus()).mul(scr.oneMinus())};
const LZ=[-62,-46,-30,-15,0,15,30,46,62];
export const OPT={indoor:true,gate,ais:[.085,.088,.095],emK:14,em:[us([.010,.070,.46]),[.74,.76,.76]],seat:[[.014,.018,.034],[.014,.018,.034]],seatHi:[[.030,.040,.075],[.030,.040,.075]],paintK:.9,
 fans:[[[.70,us([.045,.19,.86])],[.17,[.90,.91,.93]]],[[.70,gu([.88,.040,.070])],[.17,[.92,.90,.88]]]],
 ez:{size:360,ls:52,out:22,guest:1,s:[us([.010,.060,.40]),[.78,.80,.80],[.30,.33,.40]],n:[gu([.30,.008,.022]),[.78,.80,.80],[.40,.30,.30]]},
 band:{at:[-34,7,67],x:[-60,60],z:[-100,100],y:9.2,s:[12.4*3.5,12.4*4.5],rows:21.6,row0:3.5,sou:18.5,coat:us([.03,.11,.52]),sash:[.84,.85,.88],sw:.9,hat:[.84,.85,.88],plume:us([.10,.25,.85])},
 towel:[us([.10,.26,.92]),[.88,.88,.88]],flags:[us([.03,.12,.6]),[.8,.8,.8]],post:0xffd400,pads:us([.010,.06,.36]),ribbon:[UC,'#fff'],conf:[us([.05,.18,.85]),[.95,.95,.95],gu([.86,.05,.08])],
 wallH:.05,wallMat:({wall,n})=>{wall.colorNode=vec3(.012,.030,.105).mul(n.mul(.3).add(.8))},patch:null,
 lights:[1,-1].flatMap(s=>LZ.map(z=>({x:s*(93-Math.abs(z)*.16),y:59.6,z,w:8.6,h:1.5,base:null,bare:1,aim:[0,8,z*.35]}))),glow:[15,9],shafts:0,
 boards:()=>[[48.8,21.9,9.0,39.2,0,90,0,-1,.05],[48.8,21.9,-9.0,39.2,0,-90,0,-1,.05],[15.6,8.8,0,34.9,28.0,0,90,-1,.04],[15.6,8.8,0,34.9,-28.0,0,-90,-1,.04]],
 flagAt:()=>[],shade:[],fly:{r:60,y:[40,44],at:[2,-4],fov:[62,78]}};
