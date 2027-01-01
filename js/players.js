// The 22 athletes: skinned meshes, uniform materials and the animation layer that turns simulation movement into body motion.
import * as T from 'three/webgpu';
import {Fn,texture,uv,vec2,vec3,vec4,float,mix as tmix,smoothstep,positionGeometry,normalMap,normalGeometry,uniform,step as tstep,floor,abs,color,attribute,positionWorld,normalView,max,clamp as tclamp,select,If,cameraPosition,length,positionLocal,time,sin,atan,dot} from 'three/tsl';
import {shape,R,Body,POSE,newPose,copyPose,sample,blend,fingers,qmul,qax,qinv,qrot,spring} from './rig.js';
import {clamp,mix,dist} from './sim.js';
import {readPts,NP} from './phys.js';
import {US} from './venue.js';
export const YD=.9144;
const ang=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
/* one sheet holds the block numerals (top) and every nameplate (below). Red: fill. Blue: outline. */
const NAMES=['BRENNER','OKAFOR','VANCE','HOLLIS','DRUMMOND','PRUITT','MADDEROSE','KELTON','TREVINO','STROUD','BELLAMY','ACHEBE','WINSLOW','COLE','RADFORD','IVERSEN','TATE','MONROE','DELACRUZ','KNOX','FARROW','GRADY','SUTTER','BANKS','LOWE'];
function sheet(){const c=document.createElement('canvas');c.width=1280;c.height=512;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1280,512);
  const L=26,Rr=102,t=24,m=96,b=168,D={0:[[L,t,Rr,t,Rr,b,L,b,L,t,Rr,t]],1:[[36,46,66,t,66,b],[34,b,98,b]],2:[[L,58,L,t,Rr,t,Rr,m-6,L,b,Rr+4,b]],3:[[L,t,Rr,t,Rr,b,L,b],[44,m,Rr,m]],4:[[86,b,86,t,20,118,112,118]],5:[[Rr,t,L,t,L,m-10,Rr,m-10,Rr,b,L,b]],6:[[Rr,t,L,t,L,b,Rr,b,Rr,m-4,L,m-4]],7:[[L,t,Rr,t,56,b]],8:[[L,t,Rr,t,Rr,b,L,b,L,t,Rr,t],[L,m,Rr,m]],9:[[L,b,Rr,b,Rr,t,L,t,L,m+4,Rr,m+4]]};
  for(const[w,s]of[[34,'#00f'],[22,'#f0f']]){g.lineWidth=w;g.strokeStyle=s;g.lineJoin='bevel';g.lineCap='butt';for(let d=0;d<10;d++)for(const p of D[d]){g.beginPath();for(let i=0;i<p.length;i+=2)i?g.lineTo(d*128+p[i],p[i+1]):g.moveTo(d*128+p[i],p[i+1]);g.stroke()}}
  g.fillStyle='#f00';g.textAlign='center';g.textBaseline='middle';NAMES.forEach((n,i)=>{let f=54;do{g.font=`700 ${f}px "Saira Condensed","Arial Narrow",Arial,sans-serif`;f-=2}while(g.measureText(n).width>224);g.fillText(n,(i%5)*256+128,192+Math.floor(i/5)*64+34)});
  const x=new T.CanvasTexture(c);x.anisotropy=8;x.generateMipmaps=true;return x}
export const uWet=uniform(1);
/* close-up detail: yarn, sweat, pores, scuffed lacquer. uRich turns it on and off while the game runs, uSweat grows through the game. It is only compiled in when q.rich asks for it,
   and the parts that read a texture are only in the material for men within a few metres */
export const uRich=uniform(0),uSweat=uniform(0);
/* fuzz: loose fibres catch the light where cloth turns away from you */
export const fuzz=(c,w)=>{const e=float(1).sub(tclamp(normalView.z,0,1)),k=e.mul(e).mul(e).mul(w).mul(uRich);return c.mul(k.mul(.55).add(1)).add(vec3(.045).mul(k))};
export function makeAssets(tx,q){
  // everything that does not depend on the man is made once: where the paint goes, which bones pull where, which corners make a triangle
  const SH=R.lods.map(l=>({uv:new T.BufferAttribute(l.U,2),huv:new T.BufferAttribute(l.U2,2),ap:new T.BufferAttribute(l.P,3),skinIndex:new T.Uint16BufferAttribute(new Uint16Array(l.J),4),skinWeight:new T.BufferAttribute(new Uint8Array(l.W),4,true)})),ball_=new T.Sphere(new T.Vector3(0,1,0),2.5);
  const pickI=(pt,I0,ok)=>{const I=[];for(const[n,s,c]of pt)if(ok(n))for(let i=s;i<s+c;i++)I.push(I0[i]);return new T.BufferAttribute(new Uint16Array(I),1)},L_=R.lods,EXTRA=['visor','guard','hair','hair2','plate','brace','coach','collar','bars'],HEADS=['head','shell','mask','strap','liner',...EXTRA.filter(n=>n!=='coach'&&n!=='brace')],SHI=new T.BufferAttribute(new Uint16Array(L_[2].I),1),CX=new Map(),
    sets=has=>{const k=[...has].sort().join();if(!CX.has(k)){const ok=n=>n!=='visor'&&(!EXTRA.includes(n)||has.has(n));CX.set(k,{gl:has.has('visor')?pickI(L_[0].parts,L_[0].I,n=>n==='visor'):null,a:[0,1].map(j=>pickI(L_[j].parts,L_[j].I,ok)),t:pickI(R.far.parts,R.far.I,n=>ok(n)&&n!=='guard'&&n!=='coach'),fp:pickI(L_[0].parts,L_[0].I,n=>ok(n)&&!HEADS.includes(n))})}return CX.get(k)};
  const fit=(sh,has,fp)=>{const IX=sets(has),A_=sh.lods.map((q,j)=>({position:new T.BufferAttribute(q.P,3),normal:new T.BufferAttribute(q.N,4,true),...SH[j]})),mk=(j,ix)=>{const g=new T.BufferGeometry();for(const n in A_[j])g.setAttribute(n,A_[j][n]);g.setIndex(ix);g.boundingSphere=ball_;return g};sh.lods=null;return{g:[mk(0,IX.a[0]),mk(1,IX.a[1])],thin:mk(1,IX.t),shadow:mk(2,SHI),fp:fp?mk(0,IX.fp):null,glass:IX.gl?mk(0,IX.gl):null}},dg=sheet();
  // cr: the version for the men on the sideline, whose number, face and skin travel with each vertex
  const mat=(team,cr,far)=>{const coat=q.clear&&!q.phone,m=cr||far||!coat?new T.MeshStandardNodeMaterial():new T.MeshPhysicalNodeMaterial();
    const obj=(k,t)=>uniform(t).onObjectUpdate(({object},self)=>{const v=object.userData[k];if(v===undefined)return;if(self.value?.copy)self.value.copy(v);else return v});
    const pn=cr&&attribute('pn','vec4').mul(255).add(.5).floor(),ps=cr&&attribute('ps','vec4'),bp=cr&&attribute('bp','vec4');
    const num=cr?vec4(select(ps.w.greaterThan(.5),pn.x,-1),pn.y,pn.z,pn.w):obj('num',new T.Vector4(1,2,0,0)),skin=cr?ps.xyz.mul(2):obj('skin',new T.Color(1,1,1)),glove=cr?vec3(...colors(team)[0]):obj('glove',new T.Color(.1,.1,.1)),slv=cr?vec3(.03,.03,.03):obj('slv',new T.Color(.1,.1,.1)),V4=()=>new T.Vector4(9,-9,9,-9),arm=cr?vec4(9,-9,9,-9):obj('arm',V4()),tape=cr?vec4(9,-9,9,-9):obj('tape',V4()),tapc=cr?vec3(.7):obj('tapc',new T.Color(.7,.7,.7)),low_=cr?vec4(0):obj('low',new T.Vector4()),shoeC=cr?vec3(.7):obj('shoeC',new T.Color(.7,.7,.7)),gc=cr?vec3(.7):obj('gc',new T.Color(.7,.7,.7)),pc=cr?vec3(.7):obj('pc',new T.Color(.7,.7,.7)),ut=cr?vec3(...colors(team)[0]):obj('ut',new T.Color(.7,.7,.7)),tat=cr?vec4(0):obj('tat',new T.Vector4()),flags=cr?vec2(1,0):obj('flags',new T.Vector2(0,0)); // num: tens, ones, name row, face
    const alb=texture(tx[team]),orm=texture(tx.orm),msk=texture(tx.mask),P=cr?bp.xyz.mul(2.2):attribute('ap','vec3'),N=cr?vec3(0,0,bp.w):normalGeometry,huv=attribute('huv','vec2');
    // numbers, nameplate and shoulder numbers share one lookup: each covers its own patch of the jersey
    const ink=Fn(()=>{const front=P.z.greaterThan(0),two=num.x.greaterThanEqual(0),top=P.y.greaterThan(1.455).and(abs(P.x).greaterThan(.145)),plate=front.not().and(P.y.greaterThan(1.436)).and(top.not());
      const h=select(front,float(.222),float(.250)),y0=select(front,float(1.288),float(1.298)),x=select(front,P.x,P.x.negate());
      const du=x.div(h.mul(.60)).add(select(two,1,.5)),dv=P.y.sub(y0).div(h).add(.5);
      const sg=select(P.x.greaterThan(0),-1,1),su=P.z.add(.012).mul(sg).div(.052).add(select(two,1,.5)),sv=float(.232).sub(abs(P.x)).div(.066).add(.5);
      const u=select(top,su,du),v=select(top,sv,dv),cell=floor(u),dd=select(two,select(cell.lessThan(.5),num.x,num.y),num.y),q0=vec2(dd.add(tclamp(u.sub(cell),.045,.955)).div(10),tclamp(v,.03,.97).mul(.375).add(.625));
      const pu=P.x.negate().div(.27).add(.5),pv=P.y.sub(1.442).div(.040),q1=vec2(floor(num.z.mod(5)).add(tclamp(pu,.004,.996)).div(5),float(.625).sub(floor(num.z.div(5)).add(float(1).sub(tclamp(pv,.02,.98))).mul(.125)));
      const okD=u.greaterThan(.05).and(u.lessThan(select(two,float(1.95),float(.95)))).and(v.greaterThan(.03)).and(v.lessThan(.97)).and(top.or(abs(P.x).lessThan(.22).and(P.y.greaterThan(1.0)))),okP=pu.greaterThan(0).and(pu.lessThan(1)).and(pv.greaterThan(0)).and(pv.lessThan(1)).and(abs(N.z).greaterThan(.3));
      const gd=vec4(u.dFdx().div(10),v.dFdx().mul(.375),u.dFdy().div(10),v.dFdy().mul(.375)),gp=vec4(pu.dFdx().div(5),pv.dFdx().mul(.125),pu.dFdy().div(5),pv.dFdy().mul(.125)),gg=select(plate,gp,gd);
      const at_=select(plate,q1,q0).toVar(),gv=vec4(gg).toVar(),s=vec4(0).toVar();/* the lookup starts a good way outside the part that is shown: right where it starts, the chip mixes in pixels that never did it, which drew a dotted box round the number */const wide=select(plate,pu.greaterThan(-.2).and(pu.lessThan(1.2)).and(pv.greaterThan(-.6)).and(pv.lessThan(1.6)),u.greaterThan(-.3).and(u.lessThan(2.3)).and(v.greaterThan(-.25)).and(v.lessThan(1.25)));If(wide.and(P.y.greaterThan(1.0)),()=>{s.assign(texture(dg,at_).grad(gv.xy,gv.zw))});return select(plate,select(okP,vec2(s.r,s.r),vec2(0,0)),select(okD,vec2(s.b,s.r),vec2(0,0)))})();
    const clothy=orm.g.greaterThan(.52),isSkin=msk.r,over_=0,isHead=huv.x.greaterThan(-.25);

    // where a sleeve ends and a glove begins is worked out on the arm itself, so the edge is clean however close you look
    const fa=R.restP(R.ix['L Forearm']),ha=R.restP(R.ix['L Hand']),da=[0,1,2].map(k=>ha[k]-fa[k]),dd=da.reduce((a,v)=>a+v*v,0),along=abs(P.x).sub(fa[0]).mul(da[0]).add(P.y.sub(fa[1]).mul(da[1])).add(P.z.sub(fa[2]).mul(da[2])).div(dd),aw=along.fwidth().max(.004).min(.05),isArm=isSkin.mul(tstep(huv.x,-.25)),cutA=c=>smoothstep(float(c).sub(aw),float(c).add(aw),along),gl_=isArm.mul(cutA(.90)).mul(flags.x).toVar(),left=P.x.greaterThan(0),
      // sleeves, tape and bands are stretches of the arm, each side its own: where it starts and where it stops, elbow 0, wrist 1
      part_=(v)=>{const a=select(left,v.xy,v.zw);return isArm.mul(smoothstep(a.x.sub(aw),a.x.add(aw),along)).mul(float(1).sub(smoothstep(a.y.sub(aw),a.y.add(aw),along)))},sl_=part_(arm).mul(float(1).sub(gl_)).toVar(),tp_=part_(tape).mul(float(1).sub(gl_)).toVar(),isAcc=huv.x.lessThan(-1.5);
    // ink: the sleeve is a picture wrapped round the line from shoulder to wrist, with its seam on the inside of the arm
    const sa=R.restP(R.ix['L UpperArm']),hd_=[0,1,2].map(k=>ha[k]-sa[k]),hl=Math.hypot(...hd_),hn=hd_.map(v=>v/hl),q_=vec3(abs(P.x),P.y,P.z).sub(vec3(...sa)),ta=dot(q_,vec3(...hn)),rv=q_.sub(vec3(...hn).mul(ta)),ang_=atan(rv.z,dot(rv,vec3(-hn[1],hn[0],0))).div(6.2832).add(.5),
      tattoo=cr?float(0):Fn(()=>{const o=float(0).toVar(),code=select(left,tat.x,tat.y).toVar(),v=ta.div(hl).toVar(),uv_=vec2(ang_.mul(.98).add(.01).mul(.5).add(floor(code.sub(1).div(3)).mul(.5)),float(1).sub(v.sub(.16).div(.86))).toVar(),gr=vec4(rv.z.dFdx(),ta.dFdx(),rv.z.dFdy(),ta.dFdy()).mul(vec4(1.6,1.9,1.6,1.9)).toVar();If(isArm.greaterThan(.5).and(code.greaterThan(.5)),()=>{const t=texture(tx.tattoo,uv_).grad(gr.xy,gr.zw),ch=code.sub(1).mod(3);o.assign(select(ch.lessThan(.5),t.r,select(ch.lessThan(1.5),t.g,t.b)).mul(smoothstep(tat.z.sub(.02),tat.z.add(.02),v)).mul(float(1).sub(smoothstep(tat.w.sub(.03),tat.w.add(.01),v))))});return o})();
    // below the knee: long tights, or a white sock with the calf bare above it
    const legs_=clothy.and(isSkin.lessThan(.1)).and(isAcc.not()).and(P.y.lessThan(.612)).and(P.y.greaterThan(.06)).select(float(1),float(0)),bare_=legs_.mul(smoothstep(low_.x,low_.x.add(.004),P.y)).mul(tstep(.01,low_.x)).toVar(),crew_=legs_.mul(float(1).sub(smoothstep(low_.x,low_.x.add(.004),P.y))).mul(tstep(.01,low_.x)),spat=legs_.mul(float(1).sub(smoothstep(low_.y,low_.y.add(.004),P.y))),
      shoe_=orm.g.greaterThan(.30).and(orm.g.lessThan(.46)).and(P.y.lessThan(.125)).and(P.y.greaterThan(.036)).and(isAcc.not()).and(isSkin.lessThan(.1)).select(float(1),float(0)).mul(low_.z);
    const over=tclamp(gl_.add(sl_).add(tp_),0,1);
    const fc=num.w,face=Fn(()=>{const c_=vec3(0).toVar(),u_=vec2(fc.mod(6).add(tclamp(huv.x,.004,.996)).div(6),float(4).sub(floor(fc.div(6))).add(tclamp(huv.y,.004,.996)).div(5)).toVar(),gx=huv.dFdx().div(vec2(6,5)).toVar(),gy=huv.dFdy().div(vec2(6,5)).toVar();If(isHead,()=>{c_.assign(texture(tx.faces,u_).grad(gx,gy).rgb)});return c_})();
    const body=alb.rgb.mul(tmix(vec3(1),skin,isSkin.mul(float(1).sub(over))));
    let c=select(isHead,face,tmix(tmix(tmix(body.mul(tmix(vec3(1),vec3(.13,.16,.19),tattoo.mul(.86))),slv,sl_),tapc,tp_),glove,gl_));
    // a plain undershirt closes the neck
    const und=isHead.select(float(1),float(0)).mul(float(1).sub(smoothstep(1.5235,1.5265,P.y.add(P.z.mul(.10)))));c=tmix(c,ut,und);
    if(!cr){c=tmix(c,vec3(.60,.33,.205).mul(skin),bare_);c=tmix(c,vec3(.78,.78,.76),tclamp(crew_.add(spat),0,1));c=tmix(c,shoeC.mul(alb.g.mul(.5).add(.6)),shoe_);
      // loose pieces carry their colour slot with them: mouthguard, plate or neck roll, visor
      c=select(isAcc,select(huv.y.greaterThan(.15),pc,select(huv.y.greaterThan(.05),gc,alb.rgb)),c)}
    const cu_=a=>uniform(new T.Vector3(...a)),C1=cu_(team==='off'?US.ink||[.82,.81,.78]:US.opp?.num||[.47,.088,.005]),C2=cu_(team==='off'?US.num:US.opp?.line||[.030,.013,.008]),jersey=clothy.and(isSkin.lessThan(.1)).and(isAcc.not()).and(P.y.greaterThan(1.0)),nm=ink.mul(select(jersey,1,0));
    c=tmix(tmix(c,C2,nm.x),C1,nm.y);
    // skin glows a little where it turns away from you; cloth soaks and darkens on the shoulders first
    const nv=tclamp(normalView.z,0,1),grz=float(1).sub(nv),sk=tclamp(isSkin.mul(float(1).sub(over)).mul(float(1).sub(und)).add(bare_),0,1),soak=smoothstep(1.05,1.5,P.y).mul(.16).add(.17).mul(uWet);
    c=c.mul(tmix(vec3(1),vec3(1.32,.93,.80),sk.mul(grz).mul(.65)));
    if(q.rich)c=fuzz(c,clothy.select(float(1),float(0)).mul(float(1).sub(uWet.mul(.7))));
    m.colorNode=c.mul(float(1).sub(clothy.select(soak,uWet.mul(.03))));
    m.roughnessNode=tclamp(orm.g.sub(uWet.mul(clothy.select(float(.22),float(.03)))).sub(sk.mul(uWet).mul(.10)).add(sk.mul(.11)).add(sl_.add(tp_).mul(.24)).sub(bare_.mul(.20)).add(und.mul(.45)).add(gl_.mul(.06)).sub(nm.y.mul(.10)),.06,1);
    // a film of sweat on bare skin, more of it every quarter
    const sheen_=sk.mul(uSweat).mul(uRich).mul(float(1).sub(uWet));if(q.rich)m.roughnessNode=m.roughnessNode.sub(sheen_.mul(.13)).max(.06);
    const hard=orm.g.lessThan(.27);
    m.metalnessNode=select(hard.and(orm.g.greaterThan(.14)),.28,0); // flake under the helmet lacquer
    // whatever hangs, swings: it trails behind him when he runs and never quite stops
    if(!cr){const sw=obj('sway',new T.Vector4()),s_=max(0,huv.x.negate().sub(2)),t_=time.mul(6.1).add(sw.z);m.positionNode=positionLocal.add(vec3(sw.x.mul(-.0085).add(sin(t_).mul(sw.w)),abs(sin(t_.mul(1.9))).mul(sw.w).mul(.5),sw.y.mul(-.0085).add(sin(t_.mul(1.13).add(1.7)).mul(sw.w))).mul(s_))}
    m.aoNode=orm.r;if(cr){m.envMapIntensity=1.1;return m}
    // past the first few metres the weave of the cloth and the second coat of lacquer are finer than a pixel: keep the folds, let the shell itself carry the shine
    if(far){m.normalNode=normalMap(vec3(texture(tx.nor).xy.mul(2).sub(1).mul(1.55),texture(tx.nor).z.mul(2).sub(1)).mul(.5).add(.5));if(q.clear){const rn_=m.roughnessNode;m.roughnessNode=select(hard,rn_.mul(.55),rn_)}m.envMapIntensity=1.1;return m}
    // open mesh knit over the baked folds
    const n0=texture(tx.nor).xyz.mul(2).sub(1),side=abs(N.x).greaterThan(.72),kn=texture(tx.knit,select(side,P.zy,P.xy).mul(q.clear?20:14)).xyz.mul(2).sub(1),ks=select(clothy,select(nm.y.greaterThan(.4),float(.05),float(.42)),float(0));
    let fine=vec2(0,0),grain=float(0),clo=float(0);if(q.rich){const sp=select(side,P.zy,P.xy),g1=texture(tx.noise,sp.mul(6.5).add(vec2(0,P.z.mul(1.7)))).toVar();clo=smoothstep(Math.min(9,q.lodD||9),Math.min(9,q.lodD||9)*.5,length(cameraPosition.sub(positionWorld))).mul(uRich).toVar();grain=g1.r.add(g1.g).mul(.5).sub(.5).toVar();
      // pores on skin, orange peel on lacquer, rain standing on both
      fine=vec2(g1.r.sub(g1.g),g1.g.sub(g1.b)).mul(select(isSkin.greaterThan(.4),float(.30),select(hard,uWet.mul(.34).add(.05),float(.06)))).mul(clo);
      // the holes of the mesh are in shadow, the yarn between them is not
      m.colorNode=m.colorNode.mul(float(1).sub(clothy.select(tclamp(float(1).sub(kn.z).mul(1.5),0,.5),float(0)).mul(select(nm.y.greaterThan(.4),.15,1)).mul(clo)));
      // paint marks and dull patches where the shell has been hit
      const hit=smoothstep(.13,.24,grain).mul(hard.select(float(1),float(0))).mul(clo).mul(uSweat).mul(float(1).sub(uWet));m.colorNode=m.colorNode.mul(hit.mul(-.05).add(1));
      // sweat lies in patches, trousers are smoother than the jersey
      const satin=clothy.select(float(1),float(0)).mul(tstep(P.y,1.0)).mul(tstep(.45,P.y));
      m.roughnessNode=m.roughnessNode.sub(sheen_.mul(grain.mul(1.6).add(.06)).mul(clo)).add(hit.mul(.16)).add(clothy.select(float(1),float(0)).mul(grain).mul(.11).mul(clo)).sub(satin.mul(.12).mul(clo)).clamp(.06,1)}
    m.normalNode=normalMap(vec3(n0.xy.mul(1.55).add(kn.xy.mul(q.rich?ks.mul(clo.mul(.35).add(1)):ks)).add(fine),n0.z).mul(.5).add(.5));
    if(q.clear&&!coat){const rn_=m.roughnessNode;m.roughnessNode=select(hard,rn_.mul(.5),rn_.sub(sk.mul(uWet).mul(.12)).max(.06))}if(coat){m.clearcoatNode=select(hard,1,sk.mul(uWet).mul(.30));m.clearcoatRoughnessNode=select(hard,.045,.30)}
    m.envMapIntensity=1.1;return m};
  // clear visors: you see his eyes through them, and the light off them at a slant
  const glass=new T.MeshStandardNodeMaterial({transparent:true,depthWrite:false,roughness:.05,metalness:0,side:T.FrontSide});{const e=float(1).sub(tclamp(abs(normalView.z),0,1));glass.colorNode=vec3(.55,.60,.64);glass.opacityNode=e.mul(e).mul(.42).add(.075);glass.envMapIntensity=1.5}
  return{fit,glass,rich:!!q.rich,mats:{off:mat('off'),def:mat('def')},far:{off:mat('off',0,1),def:mat('def',0,1)},bench:{off:mat('off',1),def:mat('def',1)},shadowMat:new T.MeshBasicNodeMaterial()}}
class Skel{constructor(){this.bones=Array.from({length:R.n},()=>null);this.boneMatrices=new Float32Array(R.n*16);this.next=new Float32Array(R.n*16);this.previousBoneMatrices=null;this.boneTexture=null;this.previousBoneTexture=null;this.boneInverses=[];for(let i=0;i<R.n;i++)for(let j=0;j<4;j++)this.boneMatrices[i*16+j*5]=this.next[i*16+j*5]=1}
  update(){this.boneMatrices.set(this.next)}dispose(){}}
// skin tone of each face, measured from its own photo, applied to that player's arms
export const TONE=[[0.208,0.187,0.168],[1.002,0.896,0.814],[0.277,0.235,0.204],[0.275,0.238,0.203],[0.193,0.175,0.163],[0.354,0.307,0.266],[0.276,0.24,0.204],[1.15,1.115,1.106],[0.348,0.298,0.26],[0.267,0.229,0.201],[0.527,0.469,0.372],[0.269,0.239,0.209],[0.458,0.412,0.346],[0.173,0.162,0.15],[1.092,1.105,1.093],[0.385,0.341,0.28],[0.207,0.192,0.172],[0.366,0.321,0.278],[0.482,0.445,0.362],[0.269,0.234,0.202],[0.649,0.589,0.498],[0.201,0.183,0.163],[0.494,0.427,0.356],[0.366,0.321,0.272],[1.508,1.519,1.636],[0.257,0.227,0.2],[0.629,0.557,0.474],[0.251,0.221,0.195],[1.167,1.102,1.094],[0.2,0.189,0.168]];
// body builds by role: height scale, then girth for torso, arms, legs
const BUILD={OL:[1.045,1.17,1.22,1.2],DL:[1.04,1.14,1.2,1.15],LB:[1.0,1.06,1.12,1.08],CB:[.965,.97,.98,.98],S:[.985,1,1.02,1],WR:[.985,.965,.98,.97],TE:[1.035,1.06,1.1,1.05],RB:[.955,1.05,1.12,1.14],QB:[1.0,1,1.02,1],REF:[1.0,1,1,1]};
/* Every uniform's own colors, jersey first, taken from the paint. Sleeves, gloves, bands, braces, shoes, mouthguards and undershirts only ever use these, so nothing clashes: no black on a team that has none */
const hx_=h=>[0,2,4].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4}),WHT_='ecebe7',
  PAL={p_off:['4d0f1c',WHT_],p_off2:['841617',WHT_],p_highland:['e25c02',WHT_],p_brazos:['b24e04',WHT_],p_bayou:['441a74','eea81a',WHT_],p_flatiron:['18181a','c4a058'],p_frontier:['123eb0',WHT_,'b0b6be'],p_def:[WHT_,'b9560f'],p_crimson:[WHT_,'961228'],p_w_prairie:[WHT_,'841617'],p_w_summit:[WHT_,'4d0f1c'],p_w_highland:[WHT_,'e25c02'],p_w_brazos:[WHT_,'b8540c'],p_w_bayou:[WHT_,'46166b','eea81a'],p_w_flatiron:[WHT_,'18181a','be9e5c']},
  colors=team=>(PAL[String(team==='off'?US.off:US.away||'p_def.webp').replace('.webp','')]||PAL.p_def).map(hx_);
/* What he wears, by what men at his position really wear. Linemen: braces, tape, elbow sleeves, the heavy cage. Backs and receivers: visor, mouthguard on a strap, back plate, sleeves, bands.
   Linebackers: a bit of everything and the odd neck roll. The quarterback: bare hands and a play sheet on his left wrist. Everything is picked once and stays his */
function dress(u,role,team,id,num){const has=new Set(),p=k=>rs()<k,one=a=>a[rs()*a.length|0],col=a=>new T.Color(...a),CL=colors(team),W=hx_(WHT_),J1=CL[0],pal=()=>p(.58)?J1:one(CL.slice(1)),ac=pal(),line=role==='OL'||role==='DL',skill=/WR|CB|RB|^S$/.test(role),off_=[9,-9],FULL=[-.30,.90],ELB=[-.34,.30],FORE=[.16,.90],CUFF=[.74,.93],BAND=[.66,.84],BIC=[-.52,-.42],TAPE=[.80,.97];
  let L=off_,Q=off_,l=off_,q=off_;u.tapc=col(one([W,ac]));u.slv=col(ac);u.glove=col(p(.5)?J1:one(CL));u.ut=col(p(.6)?J1:one(CL));u.tat=new T.Vector4(0,0,.16,1.02);u.low=new T.Vector4(0,0,0,0);u.shoeC=col(W);u.gc=col(one(CL));u.pc=col(role==='QB'||role==='OL'?(p(.6)?J1:one(CL)):pal());u.sway=new T.Vector4(0,0,rs()*6.28,.004);
  if(role==='QB'){has.add('coach');if(p(.4))Q=ELB;if(p(.5))q=BAND}
  else if(role==='OL'){if(p(.85))has.add('brace');has.add('bars');l=q=TAPE;u.tapc=col(W);if(p(.45))L=Q=ELB;else if(p(.3))L=ELB;if(p(.3))has.add('guard')}
  else if(role==='DL'){if(p(.6))has.add('bars');l=q=TAPE;if(p(.4))L=Q=ELB;else if(p(.5))Q=FULL;if(p(.35))has.add('guard');if(p(.35))has.add(p(.6)?'hair':'hair2')}
  else if(role==='TE'){if(p(.5))L=Q=ELB;else L=FULL;q=BAND;if(p(.4))has.add('bars');if(p(.4))has.add('guard');if(p(.3))has.add('visor')}
  else if(role==='LB'){if(p(.35))has.add('collar');else if(p(.6))has.add(p(.6)?'hair':'hair2');if(p(.4))has.add('visor');if(p(.5))has.add('guard');const c=rs();if(c<.3)L=Q=FULL;else if(c<.6)L=FULL;else if(c<.8)L=Q=ELB;if(p(.6))l=q=TAPE;if(p(.3))has.add('bars')}
  else{if(p(.45))has.add('visor');if(p(.66))has.add('guard');if(p(.52))has.add(p(.62)?'hair':'hair2');if(p(role==='RB'?.7:.48))has.add('plate');const c=rs();if(c<.24)L=Q=FULL;else if(c<.44)L=FULL;else if(c<.6)Q=FULL;else if(c<.7)L=Q=FORE;if(L===off_&&p(.45))l=one([BAND,BIC,CUFF]);if(Q===off_&&p(.45))q=one([BAND,BIC,CUFF])}
  // light skin hair would not be black dreads: those men go without
  if(TONE[u.num.w][0]>.75){has.delete('hair');has.delete('hair2')}
  u.arm=new T.Vector4(...L,...Q);u.tape=new T.Vector4(...l,...q);
  // ink on a good half of them: one arm, both, upper arm only or forearm only
  if(role!=='QB'&&p(line?.5:.66)){const a=1+(rs()*6|0),b=1+(a+(rs()*5|0))%6,c=rs();u.tat.set(c<.75?a:0,c>.45?b:0,p(.22)?.58:.16,p(.28)?.60:1.02)}
  // socks and shoes: most in full tights, some with a white sock and the calf bare, some taped over the ankle
  if(!line&&p(.26))u.low.x=.26+rs()*.10;if(p(line?.5:.24))u.low.y=.135+rs()*.03;const sh=rs();if(sh<.40){u.low.z=1;u.shoeC=col(one(CL))}
  return has}
let seed=11;const rs=()=>(seed=(seed*16807)%2147483647)/2147483647;
export class Player{
  constructor(A,scene,team,role,num,id=0){
    this.team=team;this.role=role;this.A=A;const mx=MIX[role];
    if(mx){ // his own body. Two men at the same position are never quite the same size
      const w=mx.map(v=>v?Math.max(0,v+(rs()-.5)*.34*Math.min(1,v*3)):0);if(role==='WR'&&id%3===2){w[0]=.55;w[1]=0;w[3]=.45}if(role==='DL'&&(id+num)%2){w[3]+=.45;w[4]*=.6}if(role==='LB'&&num%2)w[2]+=.18;const t=w.reduce((a,v)=>a+v,0);for(let i=0;i<6;i++)w[i]/=t;
      w.face=[0,1,2,3,4,5].map(()=>(rs()-.5)*2);const g=shape(w);this.shp=g;this.body=new Body(g);
      // how tall he stands without the helmet, in inches: the average for his position, give or take
      const inch=(TALL[role]||73)+(rs()-.5)*(role==='WR'?1.6:2.6)+(role==='WR'?[1.2,-2.2,2.2][id%3]:0),unit=w.reduce((a,v,i)=>a+v*UNIT[i],0);this.tall=inch;this.body.k=inch*.0254/unit;this.body.girth=1+w[3]*.10+w[4]*.20+w[5]*.26+w[2]*.05-w[1]*.03;const av=(rs()-.5)*.07,lv=(rs()-.5)*.05;this.body.thick=Object.keys(R.ix).map(n=>/Arm|arm/.test(n)?1+av:/Thigh|Calf/.test(n)?1+lv:1)}
    else{this.body=new Body();this.body.k=BUILD[role][0]*(1+(rs()-.5)*.03);this.body.thick=null}
    this.sk=new Skel();const ud={num:new T.Vector4(num>9?Math.floor(num/10):-1,num%10,id%25,0),skin:new T.Color(),glove:team==='off'?new T.Color(...(rs()<.5?[.012,.012,.014]:[.62,.6,.58])):new T.Color(...(rs()<.6?[.55,.6,.66]:[.012,.014,.02])),flags:new T.Vector2(role==='QB'?0:1,rs()<.5?1:0),slv:new T.Color(...[US.sleeve||[.012,.012,.014],[.012,.012,.014],[.66,.65,.62]][rs()*3|0])};if(team!=='off'&&rs()<.5)ud.slv.setRGB(...(US.opp?.num||[.47,.088,.005]));
    const mk=(g,m)=>{const o=new T.SkinnedMesh(g,m);o.skeleton=this.sk;o.bindMode='attached';o.bindMatrix=new T.Matrix4();o.bindMatrixInverse=new T.Matrix4();o.updateMatrixWorld=T.Mesh.prototype.updateMatrixWorld;o.matrixAutoUpdate=false;o.boundingSphere=new T.Sphere(new T.Vector3(),1.7);o.userData=ud;scene.add(o);return o};
    const fc=id%30;ud.num.w=fc;ud.skin.setRGB(...TONE[fc]);const has=mx?dress(ud,role,team,id,num):null,G=this.shp?A.fit(this.shp,has,team==='off'&&role!=='OL'):{g:A.bare,thin:null,shadow:A.geo[2],fp:null};
    this.lod=[mk(G.g[0],A.mats[team]),mk(G.g[1],(A.far||A.mats)[team]),mk(G.thin||G.g[1],(A.far||A.mats)[team])];this.shadow=mk(G.shadow,A.shadowMat);this.shadow.castShadow=true;this.shadow.layers.set(3);
    if(G.glass){const o=mk(G.glass,A.glass);o.receiveShadow=false;o.castShadow=false;o.boundingSphere=this.lod[0].boundingSphere;this.lod[0].add(o)}
    if(team==='off'&&role!=='OL'){this.fp=mk(G.fp,A.mats.off);this.fp.visible=false}
    for(const o of this.lod)o.receiveShadow=true;if(this.fp)this.fp.receiveShadow=true;
    this.x=this.z=0;this.gt=newPose();this.sp=newPose();this.idle=rs();this.t=rs()*10;this.ph=rs();this.vis=true;this.tw=(rs()-.5);this.f=[{o:0,x:0,z:0,ox:0,oz:0},{o:0,x:0,z:0,ox:0,oz:0}];this.feet=[[0,0,0],[0,0,0]];this.chest=[0,1.3,0];this.S={};this.place(0,0,team==='off'?Math.PI:0)}
  place(x,z,yaw,st){this.ofs=null;this.ragOn=0;this.x=x;this.z=z;const S=this.S={vx:0,vz:0,mv:0,yaw,hip:0,hold:0,eng:0,cat:0,carry:0,grab:0,swim:0,hy:0,hp:0,lx:0,lz:0,run:0,jog:0};this.yaw=yaw;this.fallT=0;this.fallA=0;this.back=false;this.snapSt=true;this.pqOn=0;this.rag=null;this.rise=null;this.jolt=null;this.prevPts=null;this.lastPts=null;this.stN=null;for(const f of this.f){f.o=0;f.ox=f.oz=0}}
  /* a: x,z (metres), face, stance, hold (0 legs run, 1 legs stay in stance), look [x,y,z], hands {p,w}, grip {p,w} chest of the man being blocked, grab {p,w}, carry, swim, fall, fallYaw, roll */
  update(dt,a){
    if(this.ofs){const o=this.ofs;if(o[2]<0){o[0]=this.x-a.x;o[1]=this.z-a.z;o[2]=0;o[3]=clamp(Math.hypot(o[0],o[1])/4.6,.25,1.5)}o[2]+=dt/o[3];if(o[2]>=1)this.ofs=null;else{const u=1-o[2],k=u*u*(3-2*u);a.x+=o[0]*k;a.z+=o[1]*k}}
    if(this.rag)return this.updateRag(dt,a);
    if(this.rise&&!this.gh&&this.rise.d>.8){const u=this.rise.t/this.rise.d;a={...a,stance:u<.60?'dl':'ready',quick:u<.60?30:3.0,face:this.S.yaw,hold:0,hands:undefined,grab:undefined,grip:undefined,carry:0,cheer:0,swim:0}}
    dt=Math.max(dt,1e-3);const S=this.S,B=this.body,P=B.pose,I=R.ix,_=0;let mx=a.x-this.x,mz=a.z-this.z;const ml=Math.hypot(mx,mz);
    this.x=a.x;this.z=a.z;const jump=ml>1.6;const tvx=jump?0:mx/dt,tvz=jump?0:mz/dt,ox=S.vx,oz=S.vz;spring(S,'vx',tvx,16,dt);spring(S,'vz',tvz,16,dt);this.vx=S.vx;this.vz=S.vz;spring(S,'lx',(S.vx-ox)/dt,6.5,dt);spring(S,'lz',(S.vz-oz)/dt,6.5,dt);
    const sp=Math.hypot(S.vx,S.vz);this.sp_=sp;this.t+=dt;
    let face=a.face;if(face==null)face=sp>1?Math.atan2(S.vx,S.vz):S.yaw;spring(S,'yaw',S.yaw+ang(face-S.yaw),a.turn||9.5,dt);this.yaw=S.yaw;
    const fallen=this.fallT>0,mv=spring(S,'mv',clamp((sp-.35)/1.5,0,1),9,dt),hold=spring(S,'hold',a.hold||0,7,dt);
    // travel direction relative to facing decides hip turn and whether the cycle runs backwards
    let rel=sp>.3?ang(Math.atan2(S.vx,S.vz)-S.yaw):0;if(!this.back&&Math.abs(rel)>1.95)this.back=true;else if(this.back&&Math.abs(rel)<1.35)this.back=false;
    let hip=this.back?ang(rel-Math.PI):rel;hip=clamp(hip,-1.2,1.2);spring(S,'hip',hip*mv,8.5,dt);
    const cyc=sp<1.9?1.45:sp<4.2?mix(1.45,2.5,(sp-1.9)/2.3):3.5*Math.pow(sp/5.84,.55);spring(S,'rate',(this.back?-1:1)*sp/cyc,14,dt);this.ph+=S.rate*dt;
    // stance eases toward whatever is asked for
    const st=POSE[a.stance||'ready'];if(this.snapSt){copyPose(this.sp,st);this.snapSt=false}else blend(this.sp,this.sp,st,1-Math.exp(-dt*(a.quick||6.5)));
    const g=this.gt,w=spring(S,'run',clamp((sp-2.5)/2.6,0,1),8,dt),jg=spring(S,'jog',clamp((sp-1.1)/1.3,0,1),8,dt);
    if(mv>.01){if(w<.995){if(jg<.995){sample(g,'walk',this.ph);if(jg>.005)sample(g,'jog',this.ph,jg)}else sample(g,'jog',this.ph);if(w>.005)sample(g,'run',this.ph,w)}else sample(g,'run',this.ph);if(!this.gf){fingers(g,.55,.55);this.gf=1}}
    blend(P,this.sp,g,mv*(1-hold));
    // breathing, weight shifting from foot to foot, never perfectly still
    const id=(1-mv)*(fallen?0:1),t=this.t,n=this.idle*6.28,sw=(Math.sin(t*.83+n)+.5*Math.sin(t*1.71+n*2))*.022*id;P.r[1]+=(Math.sin(t*1.9+n)*.005+Math.abs(sw)*-.12)*id;
    const cy=Math.cos(S.yaw),sy=Math.sin(S.yaw);
    const acc=Math.hypot(S.lx,S.lz),lean=clamp(acc*.030,0,.30)*(fallen?0:1),la=Math.atan2(S.lx,S.lz);
    const ch=spring(S,'cheer',fallen?0:a.cheer||0,5,dt);if(ch>.01){const g2=this.gc||(this.gc=newPose());if(!this.gcf){fingers(g2,.5,.5);this.gcf=1}sample(g2,'cheer',t*.42+this.idle);g2.r[0]=0;g2.r[2]=0;blend(P,P,g2,ch*(1-mv*.75))}
    let rq=qax([0,1,0],S.yaw+S.hip),rx=this.x+sw*cy,ry=a.hop||0,rz=this.z-sw*sy;
    const dip=spring(S,'dip',fallen?0:a.dip||0,13,dt);if(dip>.01){rq=qmul(qax([cy,0,-sy],dip*.44),rq);ry-=dip*.05}
    if(lean>.004)rq=qmul(qax([Math.cos(la),0,-Math.sin(la)],lean),rq);
    if(a.fall||fallen){ // topple about the feet like a felled post, bounce once, settle
      if(!this.fallT){this.fy=a.fallYaw??S.yaw;this.fr=(a.roll??this.tw*1.5)}this.fallT+=dt;const T=a.fallTime||.62,f=this.fallT/T,ang_=f<1?1.45*Math.pow(f,1.9):1.45-.10*Math.abs(Math.sin((f-1)*5.2))*Math.exp(-(f-1)*3.4),e=clamp(ang_/1.45,0,1),s=e*e*(3-2*e);this.fallA=e;
      blend(P,P,POSE.prone,s*.85);const d=this.fy;rq=qmul(qax([Math.cos(d),0,-Math.sin(d)],ang_),qmul(rq,qax([0,1,0],this.fr*s)));ry=.15*s;const q=clamp(f,0,1)*.42;rx-=Math.sin(d)*q;rz-=Math.cos(d)*q}
    B.root.q=rq;B.root.p[0]=rx;B.root.p[1]=ry;B.root.p[2]=rz;B.fk();
    if(Math.abs(S.hip)>.01){const h=-S.hip;B.turn(I.Spine1,qax([0,1,0],h*.42));B.turn(I.Spine2,qax([0,1,0],h*.42));B.turn(I.Neck,qax([0,1,0],h*.16))}
    const f1=clamp((sp-4)*.035,0,.12)*(this.back||fallen?0:1);if(f1>.003)B.turn(I.Spine1,qax([cy,0,-sy],f1));
    if(dip>.01){B.turn(I.Spine1,qax([cy,0,-sy],dip*.26));B.turn(I.Neck,qax([cy,0,-sy],-dip*.36));B.turn(I.Head,qax([cy,0,-sy],-dip*.20))}
    if(id>.05){B.turn(I.Spine2,qax([0,1,0],Math.sin(t*.61+n)*.035*id))}
    // plant the feet: a foot in contact stays where it landed until the body really leaves it
    if(!fallen)for(let i=0;i<2;i++){const L=R.limb[i?'Rleg':'Lleg'],c=L.C*3,p=B.p,fx=p[c],fy=p[c+1],fz=p[c+2],F=this.f[i],down=(a.hop||0)<.02&&fy<(mv>.5?.127:.160)*B.k;
      if(jump){F.o=0;F.ox=F.oz=0}
      if(down&&!F.o&&!F.cool){F.o=1;F.x=fx+F.ox;F.z=fz+F.oz;const e=sp*.55+Math.hypot(S.lx,S.lz)*.32;if(e>2.2)this.step=[F.x,F.z,e,S.vx-S.lx*.16,S.vz-S.lz*.16]}if(!down){F.o=0;F.cool=0}
      if(F.o){F.ox=F.x-fx;F.oz=F.z-fz;if(Math.hypot(F.ox,F.oz)>mix(.13,.25,mv)){F.o=0;F.cool=1}}
      if(!F.o){const k=Math.exp(-dt*(mv>.5?13:10));F.ox*=k;F.oz*=k;if(F.cool&&Math.hypot(F.ox,F.oz)<.035)F.cool=0}
      const o=Math.hypot(F.ox,F.oz);F.l=(F.l||0)+((F.o||!down?0:Math.min(.07,o*.5))-(F.l||0))*(1-Math.exp(-dt*15));if(o>.002||F.l>.002){const q0=B.Q(L.C),lift=F.l,ky=S.yaw+S.hip*.7;B.nudge(i?'Rleg':'Lleg',fx+F.ox,fy+lift,fz+F.oz,Math.sin(ky),Math.cos(ky),Math.min(1,o/.06));B.setQ(L.C,q0)}}
    // head tracks a point of interest
    if(a.look&&this.fallA<.35){const hq=I.Head,fw=qrot(qmul(B.Q(hq),[R.ibq[hq*4],R.ibq[hq*4+1],R.ibq[hq*4+2],R.ibq[hq*4+3]]),[0,0,1]),p=B.p,h=hq*3,dx=a.look[0]-p[h],dyy=a.look[1]-p[h+1],dz=a.look[2]-p[h+2],dl=Math.hypot(dx,dyy,dz)||1,c0=Math.atan2(fw[0],fw[2]);spring(S,'hy',clamp(ang(Math.atan2(dx,dz)-c0),-1.2,1.2),7.5,dt);spring(S,'hp',clamp(-Math.asin(dyy/dl)+Math.asin(clamp(fw[1],-1,1)),-.6,.6),7.5,dt);const y2=c0+S.hy;for(const[b,k]of[[I.Neck,.4],[hq,.6]])B.turn(b,qmul(qax([Math.cos(y2),0,-Math.sin(y2)],S.hp*k),qax([0,1,0],S.hy*k)))}
    // hands
    const wx=(v0,v2)=>this.x+v0*cy+v2*sy,wz=(v0,v2)=>this.z-v0*sy+v2*cy,arm=(l,x,y,z,gx,k,py=-1,pb=-.1)=>B.ik(l,x,y,z,gx*cy+pb*sy,py,-gx*sy+pb*cy,k),h=B.k;
    const eng=spring(S,'eng',a.grip?a.grip.w:0,9,dt);if(a.grip)this.gp=a.grip.p;
    if(eng>.01&&this.gp&&!fallen){const q=this.gp,dx=q[0]-this.chest[0],dz=q[2]-this.chest[2],dl=Math.hypot(dx,dz)||1,nx=dx/dl,nz=dz/dl,far=clamp(1.5-dl,0,1),pm=Math.sin(t*6.3+n)*.022;
      for(const[l,s]of[['Larm',1],['Rarm',-1]])arm(l,q[0]-nx*.17+cy*s*.17,q[1]-.02+pm*s,q[2]-nz*.17-sy*s*.17,s*.75,eng*far)}
    const cat=spring(S,'cat',a.hands?a.hands.w:0,13,dt);if(a.hands){ // reach toward the ball, but only as far and as far behind as shoulders allow
      const c=this.chest,bx=a.hands.p[0]-c[0],by=a.hands.p[1]-c[1],bz=a.hands.p[2]-c[2];let f=bx*sy+bz*cy,l=bx*cy-bz*sy;f=Math.max(f,.10+Math.abs(l)*.25);const m=Math.hypot(f,by,l)||1,re=clamp(m,.36,.62)/m,H=this.hpl||(this.hpl=[0,0,0]);H[0]=l*re;H[1]=Math.max(-.75,by*re);H[2]=f*re}if(cat>.01&&this.hpl){const H=this.hpl,c=this.chest,q=[c[0]+H[2]*sy+H[0]*cy,c[1]+H[1],c[2]+H[2]*cy-H[0]*sy];for(const[l,s]of[['Larm',1],['Rarm',-1]])arm(l,q[0]+s*.095*cy,q[1],q[2]-s*.095*sy,s*.6,cat)}
    const gb=spring(S,'grab',a.grab?a.grab.w:0,12,dt);if(a.grab)this.gbp=a.grab.p;if(gb>.01&&this.gbp){const q=this.gbp;for(const[l,s]of[['Larm',1],['Rarm',-1]])arm(l,q[0]+s*.20*cy+sy*.10,q[1]+s*.05,q[2]-s*.20*sy+cy*.10,s,gb,-.3)}
    const swm=spring(S,'swim',a.swim||0,10,dt);if(swm>.01&&!fallen){arm('Rarm',wx(-.05,.45),1.95*h,wz(-.05,.45),-.9,swm,.1);arm('Larm',wx(.34,.38),1.02*h,wz(.34,.38),.8,swm)}
    const car=spring(S,'carry',a.carry||0,9,dt);if(car>.01){ // high and tight: hand over the front tip, forearm round the outside, ball pinned in the pocket between the arm and the ribs
      const c=I.Spine2*3,p=B.p,rx_=-(cy*.285)+sy*.215,rz_=sy*.285+cy*.215;B.ik('Rarm',p[c]+rx_,p[c+1]-.005,p[c+2]+rz_,-cy*.85-sy*.30,-1,sy*.85-cy*.30,car)}
    // the torso gives when something hits it, then springs back
    if(this.jolt){const j=this.jolt;S.jx_v=(S.jx_v||0)+j[0]*3.1;S.jz_v=(S.jz_v||0)-j[1]*3.1;this.jolt=null}
    if(S.jx_v||S.jx){for(const q of['jx','jz']){const v=S[q+'_v']||0,x=S[q]||0,ac=-170*x-15*v;S[q+'_v']=v+ac*dt;S[q]=clamp(x+S[q+'_v']*dt,-.42,.42)}const m=Math.hypot(S.jx,S.jz);if(m>.004){const ax=[S.jz/m,0,-S.jx/m];B.turn(I.Spine,qax(ax,m*.45));B.turn(I.Spine2,qax(ax,m*.45));B.turn(I.Neck,qax(ax,-m*.35))}}
    if(a.after)a.after(B,v=>[wx(v[0],v[2]),v[1],wz(v[0],v[2])],arm);
    // last pass: joints follow through instead of snapping. Local rotations chase the solved pose.
    {const A=R.soft||(R.soft=['Spine1','Spine2','Neck','Head','L Clavicle','L UpperArm','L Forearm','L Hand','R Clavicle','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','R Thigh','R Calf','R Foot'].map(n=>I[n])),pq=this.pq||(this.pq=new Float32Array(R.n*4));
      if(jump||!this.pqOn){pq.set(P.q);this.pqOn=1}else{const rt=this.role==='QB'&&!fallen&&!a.fall?70:fallen?5+Math.min(16,this.fallT*34):21,ka=1-Math.exp(-dt*rt),kl=1-Math.exp(-dt*(fallen?6+Math.min(16,this.fallT*34):34)),n0=I['L Thigh'];for(const i of A){const e=i*4,dq=pq[e]*P.q[e]+pq[e+1]*P.q[e+1]+pq[e+2]*P.q[e+2]+pq[e+3]*P.q[e+3],k0=i>=n0?kl:ka,an=rt===70?0:2*Math.acos(Math.min(1,Math.abs(dq))),k=an>.05?Math.min(k0,(i>=n0?24:17)*dt/an):k0,s=dq<0?-k:k,u=1-k,x=pq[e]*u+P.q[e]*s,y=pq[e+1]*u+P.q[e+1]*s,z=pq[e+2]*u+P.q[e+2]*s,w=pq[e+3]*u+P.q[e+3]*s,l=1/Math.sqrt(x*x+y*y+z*z+w*w);pq[e]=P.q[e]=x*l;pq[e+1]=P.q[e+1]=y*l;pq[e+2]=P.q[e+2]=z*l;pq[e+3]=P.q[e+3]=w*l}B.sub(0)}}
    // coming back from the ground, or shaking off a tackler: ease from where physics left the body into the animation
    if(this.rise&&!this.gh){const r=this.rise;r.t+=dt;const u=clamp(r.t/r.d,0,1),lg=r.d>.8,w1=lg?clamp((u-.04)/.56,0,1):u,w=w1*w1*(3-2*w1),wr=lg?clamp((u-.04)/.52,0,1):clamp(u*1.25-.05,0,1),w2=wr*wr*(3-2*wr),qT=B.Q(0),pT=B.P(0),sg=r.qw[0]*qT[0]+r.qw[1]*qT[1]+r.qw[2]*qT[2]+r.qw[3]*qT[3]<0?-1:1,q=[0,1,2,3].map(z=>r.qw[z]*(1-w2)+qT[z]*sg*w2),l=1/Math.hypot(...q);
      for(let i=1;i<R.n;i++){const e=i*4,s_=r.q[e]*P.q[e]+r.q[e+1]*P.q[e+1]+r.q[e+2]*P.q[e+2]+r.q[e+3]*P.q[e+3]<0?-1:1;let m=0;for(let z=0;z<4;z++){const v=r.q[e+z]*(1-w)+P.q[e+z]*s_*w;P.q[e+z]=v;m+=v*v}m=1/Math.sqrt(m);for(let z=0;z<4;z++)P.q[e+z]*=m}
      B.root.q=[0,0,0,1];B.root.p[0]=B.root.p[1]=B.root.p[2]=0;for(let z=0;z<4;z++)P.q[z]=q[z]*l;const k=B.k;P.r[0]=(pT[0]+r.dx*(1-w))/k;P.r[1]=mix(r.y,pT[1],w)/k;P.r[2]=(pT[2]+r.dz*(1-w))/k;B.fk();
      // no foot or knee goes through the turf on the way up
      let lo=9;for(const n of['L Foot','R Foot','L Calf','R Calf','L Hand','R Hand'])lo=Math.min(lo,B.p[I[n]*3+1]-(/Calf|Foot/.test(n)?.075:.04));if(lo<0){P.r[1]-=lo/k;B.fk()}if(u>=1)this.rise=null}
    // remember where every joint was, so a collision inherits real momentum
    this.pq.set(P.q);{const o=this.prevPts||new Float32Array(NP*3);this.prevPts=this.lastPts;this.lastPts=o;readPts(B,o);this.prevDt=dt;if(jump)this.prevPts=null}
    this.finish()}
  /* the animation this body would be playing at this spot, for its muscles to aim at while physics moves it */
  ghost(dt,a){const B=this.body,pq=this.pq,g=this.rag,pp=this.prevPts,lp=this.lastPts,pd=this.prevDt,cp=this.chest,X=this.x,Z=this.z;if(!this.ab){this.ab=new Body(B.g);this.ab.k=B.k;this.gp=new Float32Array(NP*3)}if(!this.gh0){this.gh0=1;this.pg=Float32Array.from(pq||B.pose.q);this.S.vx=this.vx||0;this.S.vz=this.vz||0}
    this.body=this.ab;this.pq=this.pg;this.rag=null;this.gh=1;this.chest=this.gc_||(this.gc_=[0,1.3,0]);this.x=this.gx??X;this.z=this.gz??Z;this.update(dt,a);readPts(this.ab,this.gp);const sp=this.sp_;this.gx=this.x;this.gz=this.z;
    this.body=B;this.pq=pq;this.rag=g;this.gh=0;this.prevPts=pp;this.lastPts=lp;this.prevDt=pd;this.chest=cp;this.x=X;this.z=Z;g.pose(this.gp,dt);this.gsp=sp}
  /* hand the body back to the animator */
  unrag(d,yaw){const g=this.rag,B=this.body;this.rag=null;this.ragOn=0;this.gh0=0;this.gx=this.gz=null;const f=g.frame(0),v=g.vel();this.x=g.x[0];this.z=g.x[2];if(yaw==null){const hx=f[3],hz=f[5];yaw=Math.hypot(hx,hz)<.55?Math.atan2(f[6],f[8]):f[7]>.15?Math.atan2(-hx,-hz):Math.atan2(hx,hz)}
    const S=this.S;S.yaw=yaw;S.yaw_v=0;this.yaw=yaw;S.vx=v[0];S.vz=v[1];S.vx_v=S.vz_v=0;for(const k of['jx','jz','jx_v','jz_v','hy','hp','hip','lx','lz'])S[k]=0;this.rise={t:0,d,q:Float32Array.from(B.pose.q),qw:B.Q(0),y:B.p[1],dx:B.p[0]-this.x,dz:B.p[2]-this.z};this.snapSt=d>.6;this.pqOn=0;this.prevPts=null;for(const q of this.f){q.o=0;q.ox=q.oz=0}this.fallA=0}
  finish(){const B=this.body,I=R.ix;if(this.gh)return;{const w=this.lod[0].userData.sway;if(w){w.x+=((this.vx||0)-w.x)*.12;w.y+=((this.vz||0)-w.y)*.12;w.w=.005+Math.min(8,this.sp_||0)*.0026}}B.matrices(this.sk.next);
    const c=I.Spine2*3,p=B.p;this.chest[0]=p[c];this.chest[1]=p[c+1];this.chest[2]=p[c+2];for(const o of[...this.lod,this.shadow,this.fp])if(o)o.boundingSphere.center.set(p[c],p[c+1],p[c+2]);
    for(let i=0;i<2;i++){const k=this.rag?(i?I.Pelvis:I.Spine2)*3:R.limb[i?'Rleg':'Lleg'].C*3,f=this.feet[i];f[0]=p[k];f[1]=p[k+1];f[2]=p[k+2]}}
  /* physics owns the body now: joints come from the simulation, eased in over the first few frames */
  updateRag(dt,a){const B=this.body,P=B.pose,g=this.rag,pq=this.pq;if(g.live&&!g.fell)this.ghost(dt,{...a,x:g.x[0],z:g.x[2]});if(!this.ragOn){this.ragOn=1;pq.set(P.q);for(let i=0;i<4;i++)pq[i]=B.q[i];this.rr=[B.p[0]/B.k,B.p[1]/B.k,B.p[2]/B.k];this.gx=this.gz=null}
    g.write(B);const k=1-Math.exp(-dt*Math.min(55,16+g.t*190));const cap=this.cap||(this.cap=(()=>{const c=new Float32Array(R.n).fill(23);for(const n in R.ix)if(/Foot|Toe|Hand|Finger/.test(n))c[R.ix[n]]=10;return c})());for(let i=0;i<R.n;i++){const e=i*4,dq=pq[e]*P.q[e]+pq[e+1]*P.q[e+1]+pq[e+2]*P.q[e+2]+pq[e+3]*P.q[e+3],an=2*Math.acos(Math.min(1,Math.abs(dq))),k_=an>.01?Math.min(k,cap[i]*dt/an):k,s=dq<0?-k_:k_,u=1-k_,x=pq[e]*u+P.q[e]*s,y=pq[e+1]*u+P.q[e+1]*s,z=pq[e+2]*u+P.q[e+2]*s,w=pq[e+3]*u+P.q[e+3]*s,l=1/Math.sqrt(x*x+y*y+z*z+w*w);pq[e]=P.q[e]=x*l;pq[e+1]=P.q[e+1]=y*l;pq[e+2]=P.q[e+2]=z*l;pq[e+3]=P.q[e+3]=w*l}
    const kp=1-Math.exp(-dt*Math.min(70,30+g.t*200));for(let z=0;z<3;z++){this.rr[z]+=(P.r[z]-this.rr[z])*kp;P.r[z]=this.rr[z]}B.fk();this.x=B.p[0];this.z=B.p[2];this.fallA=1;this.sp_=g.speed();this.finish()}
  show(cam,fpMode){const d=Math.hypot(cam.x-this.x,cam.z-this.z),near=d<(this.A.lodD||13)*(this.lod[0].visible?1.12:1),v=this.vis;this.lod[0].visible=v&&near&&!fpMode;const thin=!near&&d>(this.A.lodD||13)*2.5*(this.lod[2].visible?.94:1);this.lod[1].visible=v&&!near&&!thin&&!fpMode;this.lod[2].visible=v&&thin&&!fpMode;if(this.fp)this.fp.visible=v&&!!fpMode;this.shadow.visible=v}
}
/* Bake a posed body into a static geometry, used for the bench */
/* who is built like what: shares of [receiver, corner, back, linebacker, D-line, O-line] and how much one man differs from the next */
const TALL={OL:77,DL:76,TE:76.4,QB:75,LB:74,S:72.4,WR:73,CB:71.4,RB:70.4},UNIT=[1.800,1.801,1.821,1.800,1.812,1.812];
const MIX={OL:[.06,0,0,.10,.10,.74],DL:[0,0,0,.30,.60,.10],LB:[.14,0,.16,.70,0,0],CB:[.22,.78,0,0,0,0],S:[.55,.25,.10,.10,0,0],WR:[.72,.28,0,0,0,0],TE:[.14,0,0,.80,0,.06],RB:[.05,.05,.80,.10,0,0],QB:[.68,0,.02,.30,0,0]};
export function bakeStatic(A,pose,build,lod=1){const b=new Body();b.pose=pose;const g0=BUILD[build];b.k=g0[0];b.fk();const M=new Float32Array(R.n*16);b.matrices(M);const l=typeof lod==='object'?lod:R.lods[lod],n=l.nv,P=new Float32Array(n*3),N=new Float32Array(n*3);
  for(let i=0;i<n;i++){let x=0,y=0,z=0,u=0,v=0,w=0;for(let j=0;j<4;j++){const W=l.W[i*4+j]/255;if(!W)continue;const e=l.J[i*4+j]*16,a=l.P[i*3],c=l.P[i*3+1],d=l.P[i*3+2],p=l.N[i*4]/127,q=l.N[i*4+1]/127,r=l.N[i*4+2]/127;x+=W*(M[e]*a+M[e+4]*c+M[e+8]*d+M[e+12]);y+=W*(M[e+1]*a+M[e+5]*c+M[e+9]*d+M[e+13]);z+=W*(M[e+2]*a+M[e+6]*c+M[e+10]*d+M[e+14]);u+=W*(M[e]*p+M[e+4]*q+M[e+8]*r);v+=W*(M[e+1]*p+M[e+5]*q+M[e+9]*r);w+=W*(M[e+2]*p+M[e+6]*q+M[e+10]*r)}P.set([x,y,z],i*3);N.set([u,v,w],i*3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(l.U,2));g.setAttribute('huv',new T.BufferAttribute(l.U2,2));const I=[];for(const[pn,s,c]of l.parts)if(pn!=='visor')for(let i=s;i<s+c;i++)I.push(l.I[i]);g.setIndex(new T.BufferAttribute(new Uint16Array(I),1));return g}
