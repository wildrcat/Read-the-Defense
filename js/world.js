// Stadium, wet turf, crowd, rain and lights. World space: metres, line of scrimmage at z=0, downfield is -z.
import {clean4} from './clean.js';
import * as T from 'three/webgpu';
import {Fn,texture,equirectUV,normalWorldGeometry,normalWorld,positionWorldDirection,uv,vec2,vec3,vec4,float,mix,smoothstep,positionWorld,positionLocal,positionGeometry,normalMap,uniform,fract,floor,abs,sin,cos,time,attribute,cameraPosition,max,min,sign,clamp,select,fwidth,hash,exp,dot,normalize,length,fog,instanceIndex,mod,varying,color,step,frontFacing,normalView,cameraViewMatrix,transformNormalToView,positionView,pow,rand,atan,mrt,output} from 'three/tsl';
const YD=.9144;
export const U={yl:uniform(30),togo:uniform(10),wet:uniform(1),rain:uniform(1),hype:uniform(.25),coach:uniform(0),flash:uniform(0),fog:uniform(1),fwd:uniform(new T.Vector2(0,-1)),cam:uniform(new T.Vector3()),snow:uniform(0),fogK:uniform(1),fogA:uniform(new T.Color(.040,.054,.078)),fogB:uniform(new T.Color(.062,.080,.110)),lamp:uniform(1),hot:uniform(1),conf:uniform(-1),confAt:uniform(new T.Vector3()),td:uniform(0),wind:uniform(1),wv:uniform(new T.Vector2(1.1,.45)),now:uniform(0),kick:uniform(new T.Color(.05,.09,.03)),kickSoft:uniform(0),crowdLo:uniform(new T.Color(.05,.065,.09)),crowdHi:uniform(new T.Color(.52,.54,.57)),sun:uniform(new T.Vector3(0,1,0)),sunOn:uniform(0),sz:uniform(0),skyMul:uniform(new T.Color(1,1,1)),skyRot:uniform(0),vp:uniform(new T.Matrix4()),pvp:uniform(new T.Matrix4())};
// screen motion for things placed in the shader: solid ones follow the camera, see-through ones leave the motion behind them alone
const moveOf=p=>{const a=U.vp.mul(vec4(p,1)),b=U.pvp.mul(vec4(p,1));return mrt({output:clean4(output),velocity:a.xy.div(max(abs(a.w),1e-4)).sub(b.xy.div(max(abs(b.w),1e-4)))})},still=()=>{const m=mrt({output:clean4(output),velocity:vec2(0,0)}),b=new T.BlendMode(T.AdditiveBlending);return m.setBlendMode('velocity',b)};
/* wear on the field, written by cleats and bodies as the game goes on */
export const TRACK={W:512,H:1024,tex:null};{const t=new T.DataTexture(new Uint8Array(TRACK.W*TRACK.H),TRACK.W,TRACK.H,T.RedFormat,T.UnsignedByteType);t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.needsUpdate=true;TRACK.tex=t}
/* ---- the seven kinds of day. Everything visual reads from here. sun: [azimuth, elevation, colour, strength]; azimuth 0 is the right sideline, -90 is downfield */
export const WEATHER={
 storm:{name:'Rain',wind:[8,19],temp:[44,56],sky:'storm',peak:1.05,mul:[.062,.075,.10],texAz:36,wet:1,rain:1,snow:0,haze:1,fogK:1,fogA:[.040,.054,.078],fogB:[.062,.080,.110],lamp:1,key:3.1,key2:1.7,rim:.62,env:.72,lo:[.05,.065,.09],hi:[.52,.54,.57],exp:1,drops:1,grip:.86,drop:.07,w:2},
 clear:{name:'Clear night',wind:[1,8],temp:[52,68],sky:'star',peak:9,mul:[.0075,.0085,.0125],texAz:45,wet:.12,rain:0,snow:0,haze:.42,fogK:.45,fogA:[.020,.026,.040],fogB:[.030,.038,.056],lamp:1,key:3.7,key2:2.1,rim:1.1,env:.66,lo:[.045,.055,.08],hi:[.56,.57,.58],exp:1,drops:0,grip:1,drop:0,w:2},
 snow:{name:'Snow',wind:[5,16],temp:[19,30],sky:'grey',peak:3.42,mul:[.055,.066,.088],texAz:30,wet:.38,rain:0,snow:.82,haze:.8,fogK:2.1,fogA:[.13,.155,.20],fogB:[.17,.20,.25],lamp:1,key:2.7,key2:1.6,rim:.9,env:.85,lo:[.09,.105,.135],hi:[.54,.56,.60],exp:.92,drops:0,cold:1,grip:.80,drop:.075,w:2},
 fog:{name:'Fog',wind:[0,3],temp:[38,49],sky:'grey',peak:3.42,mul:[.040,.047,.058],texAz:30,wet:.62,rain:0,snow:0,haze:1.7,fogK:5.6,fogA:[.125,.145,.175],fogB:[.20,.225,.26],lamp:1,key:2.6,key2:1.5,rim:.9,env:.8,lo:[.06,.07,.09],hi:[.5,.52,.55],exp:1.05,drops:.35,cold:1,grip:.95,drop:.03,w:1.2},
 day:{name:'Sunny',wind:[3,13],temp:[64,82],sky:'day',peak:2.58,mul:[.62,.62,.62],texAz:34,wet:0,rain:0,snow:0,haze:0,fogK:.32,fogA:[.42,.50,.62],fogB:[.46,.56,.72],lamp:0,sun:[11,43,[1,.93,.82],6.0],key2:0,rim:0,env:.95,lo:[.16,.19,.25],hi:[.60,.59,.57],exp:.90,drops:0,grip:1,drop:0,w:2},
 gold:{name:'Sunset',wind:[1,9],temp:[55,70],sky:'gold2',peak:4.84,mul:[.30,.27,.27],texAz:36,wet:.05,rain:0,snow:0,haze:.16,fogK:.50,fogA:[.36,.24,.15],fogB:[.38,.31,.28],lamp:.30,sun:[-66,25,[1,.63,.32],7.4],key2:.45,rim:.25,env:.90,lo:[.21,.18,.20],hi:[.86,.66,.50],exp:.88,drops:0,grip:1,drop:0,w:2},
 dusk:{name:'Dusk',wind:[2,11],temp:[48,61],sky:'gold',peak:12.5,mul:[.115,.085,.095],texAz:38,wet:.07,rain:0,snow:0,haze:.5,fogK:.8,fogA:[.095,.080,.115],fogB:[.125,.105,.155],lamp:.9,az:-72,key:3.0,key2:1.7,rim:.9,env:.85,lo:[.085,.08,.115],hi:[.54,.51,.52],exp:.98,drops:0,grip:1,drop:0,w:1.6}};
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
/* painted field, evaluated in yards so it stays razor sharp at any distance */
function paintTextures(){
  const F='600 170px "Barlow Condensed","Arial Narrow",Impact,sans-serif';
  const nums=canvas(1280,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='700 230px "Saira Condensed","Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';['1','2','3','4','5'].forEach((n,i)=>{g.fillText(n,i*256+66,h/2+10);g.fillText('0',i*256+190,h/2+10)})});nums.colorSpace=T.NoColorSpace;
  const end=canvas(2048,384,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='800 330px "Saira Condensed","Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.letterSpacing='70px';g.fillText('SUMMIT',w/2+35,h/2+18)});end.colorSpace=T.NoColorSpace;
  return{nums,end}}
export function makeField(tx){
  const pt=paintTextures();
  const cov=(d,w,f)=>clamp(w.mul(.5).sub(abs(d)).div(f).add(.5),0,1).mul(min(float(1),w.div(f)));
  // returns rgb paint and coverage
  const paint=Fn(([p])=>{const fx=p.x.div(YD).toVar(),fy=p.z.div(-YD).add(U.yl).toVar(),wx=max(fwidth(fx),.004).toVar(),wy=max(fwidth(fy),.004).toVar();
    const inX=clamp(float(26.67).sub(abs(fx)).div(wx).add(.5),0,1),inY=clamp(fy.add(.1).div(wy),0,1).mul(clamp(float(100.1).sub(fy).div(wy),0,1));
    const y5=fy.sub(floor(fy.div(5).add(.5)).mul(5)),y1=fy.sub(floor(fy.add(.5))),goal=min(abs(fy),abs(fy.sub(100)));
    let w=cov(y5,float(.115),wy).mul(inX).mul(inY);
    w=max(w,clamp(float(.11).sub(goal).div(wy).add(.5),0,1).mul(inX));
    const hash_=max(cov(abs(fx).sub(3.08),float(.67),wx),max(cov(abs(fx).sub(26.1),float(.67),wx),cov(abs(fx).sub(18.7).sub(0),float(.0),wx)));
    w=max(w,cov(y1,float(.115),wy).mul(hash_).mul(inY));
    // sideline and end line border
    const bx=clamp(abs(fx).sub(26.67).div(wx).add(.5),0,1).mul(clamp(float(28.6).sub(abs(fx)).div(wx).add(.5),0,1)),ey=max(abs(fy.sub(50)).sub(60),0),by=clamp(float(2).sub(ey).div(wy).add(.5),0,1);
    const endl=clamp(abs(fy.sub(50)).sub(60).div(wy).add(.5),0,1).mul(by).mul(clamp(float(28.6).sub(abs(fx)).div(wx).add(.5),0,1));
    w=max(w,max(bx.mul(by),endl));
    // yard numbers, tops toward the middle of the field
    const ten=floor(fy.div(10).add(.5)).mul(10),lab=select(ten.greaterThan(50),float(100).sub(ten),ten).div(10),along=fy.sub(ten).mul(select(fx.greaterThan(0),1,-1)),across=float(18.6).sub(abs(fx));
    const nu=along.div(4.1).add(.5),nv=across.div(2.5).add(.5),okN=nu.greaterThan(.02).and(nu.lessThan(.98)).and(nv.greaterThan(.02)).and(nv.lessThan(.98)).and(lab.greaterThan(.5)).and(lab.lessThan(5.5));
    const nt=texture(pt.nums,vec2(nu.add(lab.sub(1)).div(5),nv)).grad(vec2(wy.mul(.05),0),vec2(0,wx.mul(.4))).r;
    w=max(w,select(okN,nt,0));
    // end zones
    const ez=max(fy.negate(),fy.sub(100)),inE=clamp(ez.div(wy),0,1).mul(clamp(float(10).sub(ez).div(wy),0,1)).mul(inX),fl=select(fy.greaterThan(50),1,-1);
    const et=texture(pt.end,vec2(fx.mul(fl).div(46).add(.5),ez.sub(5).div(8.6).mul(float(1)).add(.5))).grad(vec2(wx.div(46),0),vec2(0,wy.div(8.6))).r.mul(step(ez,9.3)).mul(step(.7,ez));
    // midfield emblem
    const mx=fx,my=fy.sub(50),rr=length(vec2(mx,my)),slash=max(max(cov(mx.sub(my.mul(.45)).add(3),float(1.7),wx),cov(mx.sub(my.mul(.45)),float(1.7),wx)),cov(mx.sub(my.mul(.45)).sub(3),float(1.7),wx)).mul(clamp(float(4.2).sub(abs(my)).div(wy),0,1)),disc=clamp(float(7.4).sub(rr).div(wx),0,1),rim=cov(rr.sub(7),float(.8),wx);
    const red=vec3(.078,.006,.013),white=vec3(.74,.76,.74);
    let col=mix(red,white,max(slash,rim)),a=disc;
    col=mix(col,mix(red,white,et),step(.001,inE));a=max(a,inE);
    col=mix(col,white,w);a=max(a,w);
    return vec4(col,a)});
  const turf=Fn(([p])=>{ // photographed grass, two scales blended to hide tiling
    const n=texture(tx.noise,p.xz.div(37)).rgb,a=texture(tx.turf,p.xz.div(2)).rgb,b=texture(tx.turf,p.zx.div(5.3).add(.37)).rgb;
    const fy=p.z.div(-YD).add(U.yl),band=floor(fy.div(5)),s=smoothstep(.0,.06,abs(fract(fy.div(5)).sub(.5)).sub(.5).negate()),alt=select(mod(band,2).lessThan(.5),1,-1).mul(s);
    const g=mix(a,b,n.g.mul(.75)).mul(n.r.mul(.75).add(.62));
    const wr=smoothstep(9,2,abs(p.x.div(YD))).mul(smoothstep(.42,.66,texture(tx.noise,p.xz.div(5.7)).r.mul(.6).add(texture(tx.noise,p.zx.div(1.9)).g.mul(.45)))).mul(.62);
    const lum=dot(g,vec3(.3,.6,.1)),nat=mix(vec3(lum),g,.92).mul(vec3(.98,.98,.74));return mix(nat.mul(alt.mul(.15).add(1)),vec3(.060,.052,.026).mul(n.g.mul(.8).add(.6)),wr.mul(.55))});
  // snow settles in drifts, thinner where it has been shovelled off the lines and trampled between the hashes
  const trackAt=p=>texture(TRACK.tex,vec2(p.x.div(YD*60).add(.5),p.z.div(-YD).add(U.yl).add(12).div(124))).r;
  const snowAt=Fn(([p])=>{const fx=p.x.div(YD),fy=p.z.div(-YD).add(U.yl),n=texture(tx.noise,p.xz.div(8.3)).r.mul(.55).add(texture(tx.noise,p.zx.div(1.7)).g.mul(.45)),y5=abs(fy.sub(floor(fy.div(5).add(.5)).mul(5))),clr=max(smoothstep(.62,.30,y5.add(n.mul(.25))),smoothstep(1.4,.7,abs(abs(fx).sub(27.4)).add(n.mul(.4)))).mul(step(abs(fy.sub(50)),61)),tr=smoothstep(11,3,abs(fx)).mul(.26);
    return clamp(U.snow.mul(1.12).sub(n.mul(.95)).sub(clr.mul(.62)).sub(tr).mul(3.0).add(.42),0,1).mul(float(1).sub(trackAt(p).mul(.80))).mul(step(.01,U.snow))});
  const surf=Fn(([p])=>{const fxa=abs(p.x.div(YD)),fya=abs(p.z.div(-YD).add(U.yl).sub(50)),apr=max(smoothstep(29.6,29.8,fxa),smoothstep(63.0,63.2,fya)),tm=smoothstep(28.6,28.7,fxa).mul(smoothstep(31.4,31.3,fxa)).mul(smoothstep(25.1,25,fya)),g0=turf(p),nz=texture(tx.noise,p.xz.div(23.7)).r.mul(.7).add(texture(tx.noise,p.zx.div(7.1)).g.mul(.3)),c=mix(mix(g0,vec3(.044,.052,.040).mul(nz.mul(.6).add(.7)),apr),vec3(.115,.016,.020).mul(nz.mul(.5).add(.75)),tm),q=paint(p),wear=texture(tx.noise,p.xz.div(3.1)).g,tl=c.g.div(.11);
    const a=q.a.mul(clamp(tl.mul(.55).add(.52).sub(wear.mul(.22)),0,.95)),g=mix(c,q.rgb.mul(clamp(tl.mul(.35).add(.62),.4,1.15)),a);const tkv=trackAt(p),mud=mix(g.mul(mix(vec3(1.0,1.0,1.0),vec3(.80,.86,.62),tkv)),vec3(.060,.040,.022).mul(wear.mul(.7).add(.65)),tkv.mul(tkv).mul(clamp(U.wet.mul(1.25).sub(.12),0,.82)).mul(step(U.snow,.01).mul(.75).add(.25)));return mix(mud,vec3(.70,.745,.82).mul(wear.mul(.22).add(.86)),snowAt(p).mul(.96))});
  const vpaint=Fn(([p])=>{const fx=p.x.div(YD),fy=p.z.div(-YD).add(U.yl),y5=fy.sub(floor(fy.div(5).add(.5)).mul(5)),y1=fy.sub(floor(fy.add(.5))),inX=step(abs(fx),26.67),inY=step(-.1,fy).mul(step(fy,100.1));
    const l=max(step(abs(y5),.075).mul(inX).mul(inY),max(step(abs(y1),.075).mul(step(abs(abs(fx).sub(3.08)),.35)).mul(inY),step(abs(abs(fx).sub(27.6)),1).mul(step(abs(fy.sub(50)),62))));
    const ez=max(fy.negate(),fy.sub(100)),inE=step(.05,ez).mul(step(ez,10)).mul(inX),my=fy.sub(50),rr=length(vec2(fx,my)),sl=min(min(abs(fx.sub(my.mul(.45)).add(3)),abs(fx.sub(my.mul(.45)))),abs(fx.sub(my.mul(.45)).sub(3))),wh=max(step(sl,.8).mul(step(abs(my),4.2)),step(abs(rr.sub(7)),.4)),disc=step(rr,7.4);
    const white=vec3(.70,.72,.70),red=vec3(.085,.008,.015);return vec4(mix(mix(red,white,wh.mul(disc)),white,l),max(l,max(inE,disc)))});
  return{paint,turf,surf,vpaint,snowAt}}
export function makeTurf(tx,F,q){
  const g=new T.PlaneGeometry(130,190,1,1);g.rotateX(-Math.PI/2);
  const m=new T.MeshStandardNodeMaterial();const p=positionWorld;
  const n0=texture(tx.turfN,p.xz.div(2)).xyz.mul(2).sub(1),n1=texture(tx.turfN,p.xz.div(.71)).xyz.mul(2).sub(1),d=length(p.sub(cameraPosition));
  const pud=smoothstep(.55,.92,texture(tx.noise,p.xz.div(19)).b.add(texture(tx.noise,p.xz.div(4.6)).r.sub(.5).mul(.36)).add(texture(tx.noise,p.xz.div(1.3)).g.sub(.5).mul(.10))).mul(U.wet);
  const near=smoothstep(26,2,d);
  const wetc=float(1).sub(U.wet.mul(.34)).sub(pud.mul(.18));
  const sn=F.snowAt(p).toVar();m.colorNode=F.surf(p).mul(mix(wetc,float(1),sn));
  // blades hide light between them: darker straight down, brighter along the lean
  m.roughnessNode=mix(mix(float(.82),mix(float(.56),float(.27),pud),U.wet),float(.72),sn);
  const k=mix(float(.26),float(1.1),near).mul(float(1).sub(pud.mul(.60))).mul(float(1).sub(sn.mul(.35)));
  m.normalNode=normalMap(vec3(n0.xy.add(n1.xy.mul(.6)).mul(k).mul(vec2(1,1)),n0.z).mul(.5).add(.5));
  m.envMapIntensity=1.1;const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;mesh.position.z=-20;mesh.name='turf';return mesh}
/* real blades around the viewer, wrapped so they follow the camera forever */
export function makeBlades(tx,F,count,rad){
  const g=new T.InstancedBufferGeometry();const w=.0024,h=.036,PP=[],II=[],NN=[],TT=[];
  // each instance is a small tuft of blades with its own offset and heading
  for(const[ox,oz,rot,k]of[[0,0,0,1],[.017,.009,2.1,.82],[-.012,.018,4.0,.92],[.006,-.019,1.1,.74]]){const b=PP.length/3;for(const[x,y]of[[-w,0],[w,0],[-w*.75,h*.55],[w*.75,h*.55],[0,h]]){PP.push(x,y*k,0);NN.push(0,1,0);TT.push(ox,oz,rot)}II.push(b,b+1,b+2,b+2,b+1,b+3,b+2,b+3,b+4)}
  g.setAttribute('position',new T.Float32BufferAttribute(PP,3));g.setAttribute('normal',new T.Float32BufferAttribute(NN,3));g.setAttribute('tuft',new T.Float32BufferAttribute(TT,3));g.setIndex(II);count=Math.round(count*.436);g.instanceCount=count;
  const r=new Float32Array(count*4);for(let i=0;i<count;i++){r[i*4]=Math.random();r[i*4+1]=Math.random();r[i*4+2]=Math.random();r[i*4+3]=Math.random()}g.setAttribute('r',new T.InstancedBufferAttribute(r,4));
  const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide});const R=attribute('r','vec4'),sz=float(rad*2);
  // grown only where the viewer is facing: a patch ahead of him, at the same density as a full circle
  const cam=U.cam,bs=sz.mul(.66),c0=cam.xz.add(U.fwd.mul(rad*.5)),b0=mod(R.xy.mul(bs).sub(c0),bs).sub(bs.mul(.5)),base=b0.add(c0).sub(cam.xz),wp=vec3(b0.x.add(c0.x),0,b0.y.add(c0.y)),dc=length(base),fade=smoothstep(rad,rad*.55,dc);
  const tf=attribute('tuft','vec3'),a=R.z.mul(6.283).add(tf.z),ca=cos(a),sa=sin(a),t=positionGeometry.y.div(.036),wide=float(1).add(dc.mul(.36));
  const vp=F.vpaint(wp).toVar(),sc=F.snowAt(wp).toVar(),varyPaint=float(1).sub(vp.a.mul(.45)).mul(float(1).sub(sc.mul(.42)));const lean=t.mul(t).mul(R.w.mul(.028).add(.007)),px=positionGeometry.x.mul(wide),hh=positionGeometry.y.mul(R.w.mul(.45).add(.5)).mul(fade).mul(varyPaint);
  const wind=sin(time.mul(2.1).add(wp.x.mul(1.3)).add(R.w.mul(5))).mul(.0035).mul(t);
  const off=vec3(ca.mul(px).add(sa.mul(lean)).add(wind),hh,sa.mul(px).negate().add(ca.mul(lean)));
  m.positionNode=wp.add(off).add(vec3(tf.x,0,tf.y));
  const root=varying(wp);m.mrtNode=moveOf(root);const tv=varying(t),rv=varying(R.w);
  const pv=varying(vp),sv=varying(sc),gt=texture(tx.turf,root.xz.div(2)).rgb.mul(vec3(1.02,1,.86)),hu=mix(vec3(.80,1.02,.78),vec3(1.30,1.06,.70),rv.mul(rv));
  m.colorNode=mix(gt.mul(hu),pv.rgb,pv.a.mul(rv.mul(.35).add(.6))).mul(mix(float(.30),float(1.55),tv)).mul(rv.mul(.5).add(.78)).mul(float(1).sub(U.wet.mul(.22))).mul(float(1).sub(sv.mul(.25))).add(vec3(.52,.56,.62).mul(smoothstep(.35,1,tv)).mul(sv).mul(rv.mul(.7).add(.3)));
  m.roughnessNode=mix(float(.75),float(.34),U.wet);m.normalNode=transformNormalToView(normalize(vec3(sa.mul(.45),1,ca.mul(.45))));m.envMapIntensity=1;
  const o=new T.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=true;o.name='blades';return o}
/* ---------------- stadium bowl ----------------
   Built in real metres: 1.9 m field wall, stands 11 m from the sideline and 7.5 m from the end line, two decks all the way round, a third deck on each of the
   four sides with open corners between them, long roofs over both sidelines, and light towers standing in the corners. */
const HX=35.5,HZ=62.4,RC=7;
function ringPath(step){const pts=[];const add=(x,z,nx,nz)=>pts.push({x,z,nx,nz});
  const cor=(cx,cz,a0)=>{const n=Math.max(7,Math.round(RC*Math.PI/2/step));for(let i=0;i<=n;i++){const a=a0+i/n*Math.PI/2;add(cx+Math.cos(a)*RC,cz+Math.sin(a)*RC,Math.cos(a),Math.sin(a))}};
  const line=(x0,z0,x1,z1,nx,nz)=>{const l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(l/step));for(let i=1;i<n;i++)add(x0+(x1-x0)*i/n,z0+(z1-z0)*i/n,nx,nz)};
  const x=HX-RC,z=HZ-RC;cor(x,z,0);line(x,HZ,-x,HZ,0,1);cor(-x,z,Math.PI/2);line(-HX,z,-HX,-z,-1,0);cor(-x,-z,Math.PI);line(-x,-HZ,x,-HZ,0,-1);cor(x,-z,Math.PI*1.5);line(HX,-z,HX,z,1,0);pts.push({...pts[0]});return pts}
// one straight stand: side is [normal x, normal z], half its half length, cut back by `slant` metres for every metre of depth
const linePath=(side,half,step)=>{const[nx,nz]=side,n=Math.max(2,Math.round(half*2/step)),o=[];for(let i=0;i<=n;i++){const t=(i/n*2-1);o.push(nx?{x:nx*HX,z:t*nx*half,nx,nz,t,ax:'z',sg:nx}:{x:-t*nz*half,z:nz*HZ,nx,nz,t,ax:'x',sg:-nz})}return o};
const at=(p,d,sl=0,d0=0)=>{const q={x:p.x+p.nx*d,z:p.z+p.nz*d};if(sl&&p.ax)q[p.ax]-=p.sg*Math.sign(p.t)*Math.abs(p.t)*sl*(d-d0);return q};
function sweep(path,prof,sl=0,d0=0){ // prof: [[d,h],...]
  const P=[],N=[],UVv=[],Sv=[],I=[];let base=0,v=0;
  for(let k=0;k<prof.length-1;k++){const[da,h0]=prof[k],[db,h1]=prof[k+1],l=Math.hypot(db-da,h1-h0)||1,nd=-(h1-h0)/l,nh=(db-da)/l;let u=0,s=0,pa,pm;
    path.forEach((p,i)=>{const a=at(p,da,sl,d0),b=at(p,db,sl,d0),m=at(p,22);if(i){u+=Math.hypot(a.x-pa.x,a.z-pa.z);s+=Math.hypot(m.x-pm.x,m.z-pm.z)}pa=a;pm=m;P.push(a.x,h0,a.z,b.x,h1,b.z);for(let q=0;q<2;q++){N.push(p.nx*nd,nh,p.nz*nd);Sv.push(s)}UVv.push(u,v,u,v+l);
      if(i){const a=base+(i-1)*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}});base+=path.length*2;v+=l}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(UVv,2));g.setAttribute('s',new T.Float32BufferAttribute(Sv,1));g.setIndex(I);return g}
/* rows, tread depth and rise per row in metres. sec: ring goes all the way round, the others are the four upper stands */
export const DECKS=[
 {sec:'ring',d:.7,h:1.95,rows:44,dp:.80,rise:.32,ld:r=>r>34?.30+(r-34)*.035:.02},
 {sec:'ring',d:29.4,h:17.4,rows:10,dp:.82,rise:.42,ld:r=>r>5?.30+(r-5)*.06:.08},
 {sec:'ring',d:34.6,h:24.5,rows:18,dp:.82,rise:.46,ld:r=>r>13?.30:.06},
 {sec:'side',d:46.2,h:35,rows:28,dp:.80,rise:.53,half:60,slant:.26,ld:r=>.10+r*.012},
 {sec:'end',d:46.2,h:35,rows:30,dp:.80,rise:.54,half:56,slant:.20,ld:r=>.05+r*.004}];
const AISLE=12.4,SEAT=.457; // metres between stairways, and the width of one bench seat (18 inches)
const secs=(k,step)=>k.sec==='ring'?[ringPath(step)]:k.sec==='side'?[linePath([1,0],k.half,step),linePath([-1,0],k.half,step)]:[linePath([0,-1],k.half,step),linePath([0,1],k.half,step)];
export let SEATS=0;
export function makeStadium(tx,q){
  const S=new T.Group(),path=ringPath(4),add=(g,m)=>{const o=new T.Mesh(g,m);S.add(o);return o};
  const conc=(c,o={})=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide});const n=texture(tx.noise,uv().div(9)).r.mul(.5).add(.72);m.colorNode=vec3(...c).mul(n);m.roughnessNode=float(o.r??.78);m.envMapIntensity=o.e??.8;if(o.glow)m.emissiveNode=vec3(...o.glow).mul(U.lamp);return m};
  const D=DECKS,tan=conc([.36,.30,.225]),tanD=conc([.20,.17,.13]),dark=conc([.045,.048,.055]),soff=conc([.10,.095,.085]);
  // seating rake with row shading, stairways and a landing every section
  const seat=new T.MeshStandardNodeMaterial({side:T.DoubleSide});{const v=fract(uv().y.div(.87)),sx=abs(fract(attribute('s','float').div(AISLE)).sub(.5)).mul(AISLE),ais=smoothstep(.72,.60,sx);seat.colorNode=mix(mix(vec3(.030,.030,.034),vec3(.085,.020,.022),smoothstep(.35,.6,v)),vec3(.26,.235,.195).mul(v.mul(.35).add(.75)),ais);
    // seen from above, the seats are full of heads and shoulders rather than the edges of the crowd strips
    const cu=uv().x.div(.51),cv=uv().y.div(.87),id=floor(cu).add(floor(cv).mul(173.3)),r1=hash(id.add(11)),r2=hash(id.mul(1.7).add(5)),body=select(r1.lessThan(.46),vec3(.42,.035,.045),select(r1.lessThan(.70),vec3(.55,.55,.54),vec3(.10,.11,.15))).mul(r2.mul(.5).add(.65)),hd=smoothstep(.30,.22,length(vec2(fract(cu).sub(.5),fract(cv).sub(.5).mul(1.2)))),hair=mix(vec3(.030,.020,.014),vec3(.34,.22,.15),step(.72,r2)),fl=float(1).sub(ais).mul(step(.07,hash(id.mul(2.3)))),up_=smoothstep(.42,.72,abs(dot(normalize(cameraPosition.sub(positionWorld)),normalWorld)));
    seat.emissiveNode=mix(body,hair,hd).mul(mix(U.crowdLo,U.crowdHi,U.sunOn.mul(.35).add(.55))).mul(fl).mul(up_).mul(.8);seat.roughnessNode=float(.7)}
  for(const k of D)for(const p of secs(k,4))add(sweep(p,[[k.d-.2,k.h-.08],[k.d+k.rows*k.dp+.6,k.h+k.rows*k.rise+.2]],k.slant||0,k.d),seat);
  const end=k=>[k.d+k.rows*k.dp,k.h+k.rows*k.rise],[eA,eB,eC,eS,eE]=D.map(end);
  const tdT=canvas(2048,64,(g,w,h)=>{g.font='500 54px "Saira Condensed","Arial Narrow",Arial,sans-serif';g.textBaseline='middle';for(let i=0;i<4;i++){g.fillStyle=i%2?'#fff':'#c4141f';g.fillRect(i*512,0,512,h);g.fillStyle=i%2?'#c4141f':'#fff';g.fillText('TOUCHDOWN',i*512+130,h/2+3)}});tdT.wrapS=T.RepeatWrapping;const tdN=(x,y,w)=>texture(tdT,vec2(x.div(w).add(time.mul(.05)),y)).rgb;
  // field wall: pale stone with the club's name set into it
  const wallTx=canvas(2048,64,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.font='500 40px "Saira Condensed","Arial Narrow",Arial,sans-serif';g.textBaseline='middle';g.textAlign='center';g.fillStyle='#fff';g.fillText('SUMMIT FOOTBALL',w*.25,h/2+3);g.fillText('HOME OF THE SUMMIT',w*.75,h/2+3)});wallTx.wrapS=T.RepeatWrapping;wallTx.colorSpace=T.NoColorSpace;
  const wall=new T.MeshStandardNodeMaterial({side:T.DoubleSide});{const x=uv().x,y=uv().y,j=smoothstep(.03,.0,abs(fract(x.div(2.4)).sub(.5)).mul(2.4)),cap=smoothstep(1.72,1.76,y),n=texture(tx.noise,vec2(x,y).div(3.3)).r,t=texture(wallTx,vec2(x.div(61),y.div(1.9))).r;wall.colorNode=mix(mix(vec3(.40,.335,.25).mul(n.mul(.45).add(.76)),vec3(.20,.17,.13),j.mul(.7)),vec3(.085,.010,.018),max(t,cap));wall.roughnessNode=float(.72)}
  add(sweep(path,[[0,0],[0,1.9]]),wall);add(sweep(path,[[0,1.9],[.8,1.9]]),tan);
  // LED ribbons
  const led=(txt,c,scale,h)=>{const t=canvas(4096,64,(g,w,hh)=>{g.fillStyle='#05070c';g.fillRect(0,0,w,hh);g.font='500 48px "Saira Condensed","Arial Narrow",Arial,sans-serif';g.textBaseline='middle';let x=20,i=0;for(let go=true;go;){for(const s of txt){const tw=g.measureText(s).width;if(x+tw+70>w){go=false;break}if(i++%2){g.fillStyle=c[1];g.fillRect(x-30,0,tw+60,hh);g.fillStyle='#fff'}else g.fillStyle=c[0];g.fillText(s,x,hh/2+3);x+=tw+100}}});t.wrapS=T.RepeatWrapping;
    const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide});const u=vec2(uv().x.div(scale),uv().y.div(h)),px=smoothstep(.0,.35,abs(fract(uv().y.mul(26)).sub(.5))).mul(.5).add(.5);m.colorNode=mix(texture(t,u).rgb,tdN(uv().x,uv().y.div(h),32*h).mul(.8),step(.5,U.td)).mul(px).mul(2.6).add(vec3(.010,.012,.02));return m};
  // behind the lower deck: concourse openings glowing under the overhang, then the ribbon on the lip of the second deck
  const cnc=new T.MeshStandardNodeMaterial({side:T.DoubleSide});{const sx=abs(fract(attribute('s','float').div(AISLE)).sub(.5)).mul(AISLE),op=smoothstep(2.6,2.5,sx).mul(smoothstep(1.5,1.45,uv().y));cnc.colorNode=mix(vec3(.13,.115,.09),vec3(.03,.028,.025),op);cnc.emissiveNode=vec3(.85,.60,.36).mul(op).mul(uv().y.mul(.30).add(.10)).mul(U.lamp.mul(.7).add(.3));cnc.roughnessNode=float(.8)}
  add(sweep(path,[[eA[0]+.6,eA[1]],[eA[0]+.6,eA[1]+2.1]]),cnc);add(sweep(path,[[29.0,16.1],[eA[0]+.6,eA[1]+2.0]]),soff);
  add(sweep(path,[[29.0,16.1],[29.0,17.35]]),led(['MAKE SOME NOISE','SUMMIT','EVERY DOWN','LOUD AND PROUD','DEFENSE'],['#f2f4f8','#5c1222'],80,1.25));add(sweep(path,[[29.0,17.35],[29.0,18.05]]),tan);
  // club level: a band of lit glass, with the stone lip of the deck above it
  const glass=new T.MeshPhysicalNodeMaterial({side:T.DoubleSide});{const r=rand(floor(vec2(uv().x.div(4.6),0))),fr=smoothstep(.03,.05,fract(uv().x.div(4.6))).mul(smoothstep(.02,.04,fract(uv().x.div(1.53)))),lit=mix(vec3(.9,.62,.34),vec3(.55,.68,.9),step(.72,r)).mul(r.mul(.5).add(.16)).mul(smoothstep(-.2,2.4,uv().y));glass.colorNode=vec3(.02,.025,.03);glass.emissiveNode=lit.mul(fr).mul(U.lamp.mul(.6).add(.15));glass.roughnessNode=float(.08)}
  add(sweep(path,[[eB[0]+.8,eB[1]],[eB[0]+.8,eB[1]+2.6]]),glass);add(sweep(path,[[34.2,23.2],[eB[0]+.8,23.5]]),soff);add(sweep(path,[[34.2,23.2],[34.2,25.1]]),tan);
  add(sweep(path,[[eC[0]+.6,eC[1]],[eC[0]+.6,eC[1]+1.5],[eC[0]+1.2,eC[1]+1.5]]),tanD);
  // upper stands: lip, underside, end walls and parapet
  const rib=led(['HOME OF THE SUMMIT','EARN IT','SUMMIT FOOTBALL'],['#f2f4f8','#4d0f1c'],96,1.3);
  D.forEach((k,i)=>{if(k.sec==='ring')return;const e=i===3?eS:eE;for(const p of secs(k,6)){const w=(pr,m)=>add(sweep(p,pr,k.slant,k.d),m);w([[k.d-.4,k.h-1.2],[k.d-.4,k.h+.1]],k.sec==='side'?rib:tan);w([[k.d-.4,k.h+.1],[k.d-.4,k.h+.8]],tan);w([[k.d-.4,k.h-1.2],[e[0]+.6,e[1]-2.6]],soff);add(sweep(p,[[eC[0]+3.2,eC[1]-1],[eC[0]+3.2,eC[1]+1.6],[eC[0]+3.2,eC[1]+7]],k.slant,k.d),cnc);w([[e[0]+.6,e[1]+.1],[e[0]+.6,e[1]+1.3],[e[0]+1.1,e[1]+1.3],[e[0]+1.1,e[1]-8]],tanD);
    for(const pt of[p[0],p[p.length-1]]){const a=at(pt,k.d-.4,k.slant,k.d),b=at(pt,e[0]+1.1,k.slant,k.d),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([a.x,k.h+.8,a.z,b.x,e[1]+1.3,b.z,a.x,k.h-2.6,a.z,b.x,e[1]-12,b.z],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,3,26,9,0,0,26,0],2));g.setIndex([0,2,1,1,2,3]);g.computeVertexNormals();add(g,tan)}}});
  // ---- crowd: one strip per row, the shader seats a different person in each place and leaves the stairways clear
  SEATS=0;const crowd=()=>{const P=[],A=[],Bq=[],I=[];let b=0,row=0;
    D.forEach((k,di)=>{for(const cp of secs(k,6)){for(let r=0;r<k.rows;r++){const d=k.d+r*k.dp+.35,h=k.h+r*k.rise-.02;let u=0,s=0,pa,pm;const ld=k.ld(r);row++;
      for(let i=0;i<cp.length;i++){const p=cp[i],q_=at(p,d,k.slant||0,k.d),m=at(p,22);let du=1;if(i){const a=Math.hypot(q_.x-pa.x,q_.z-pa.z),c=Math.hypot(m.x-pm.x,m.z-pm.z);u+=a;s+=c;du=a/c}pa=q_;pm=m;
        P.push(q_.x,h,q_.z,q_.x+p.nx*.12,h+2.34,q_.z+p.nz*.12);A.push(u,0,row+di*40,ld,u,1,row+di*40,ld);Bq.push(s,du,s,du);if(i){const a=b+(i-1)*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}}b+=cp.length*2;SEATS+=u*(1-1.2/AISLE)/SEAT}}});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('a',new T.Float32BufferAttribute(A,4));g.setAttribute('b',new T.Float32BufferAttribute(Bq,2));g.setIndex(I);
    const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide,alphaTest:q.taa?.42:.5});if(!q.taa)m.alphaToCoverage=true;const a=attribute('a','vec4'),bs=attribute('b','vec2'),PW=1.02,row0=floor(a.z.add(.5)),ex=U.hype;
    const stair=step(.62,abs(fract(bs.x.div(AISLE)).sub(.5)).mul(AISLE).mul(bs.y));
    const dux=a.x.dFdx().div(PW),dvx=a.y.dFdx(),duy=a.x.dFdy().div(PW),dvy=a.y.dFdy();
    const one=(off,sd)=>{const cx=a.x.div(PW).add(off),cell=floor(cx),fx=fract(cx),row=row0.add(sd),h0=hash(cell.mul(7.13).add(row.mul(131.7)).add(3)),h1_=hash(cell.mul(3.71).add(row.mul(57.3)).add(91)),h2_=hash(cell.mul(11.9).add(row.mul(17.1)).add(47));
      const up=step(h1_,ex.mul(1.05).sub(.02)),wv=step(.5,fract(time.mul(h2_.mul(1.2).add(1.1)).add(h0.mul(7)))),pose=select(up.greaterThan(.5),select(h2_.lessThan(.45),float(1),select(wv.greaterThan(.5),float(2),float(3))),float(0));
      const person=floor(h0.mul(15.99)),flip=select(h2_.greaterThan(.5),fx,float(1).sub(fx)),aw=1.44,hop=up.mul(abs(sin(time.mul(h2_.mul(3).add(5)).add(h0.mul(20))))).mul(ex).mul(.035).add(h1_.mul(.03));
      const tu=person.add(flip.sub(.5).mul(PW/aw).add(.5)).div(16),tv=float(3).sub(pose).add(clamp(a.y.sub(hop),.004,.996)).div(4);
      const t=texture(tx.crowd,vec2(tu,tv)).grad(vec2(dux.mul(PW/aw/16),dvx.div(4)).mul(.72),vec2(duy.mul(PW/aw/16),dvy.div(4)).mul(.72));
      const seatd=step(.07,hash(cell.mul(5.7).add(row.mul(33.1)).add(7))),lum=dot(t.rgb,vec3(.3,.5,.2)),skinish=smoothstep(.02,.10,t.r.sub(t.b)).mul(smoothstep(.16,.3,t.r)),tint=select(h1_.lessThan(.40),vec3(.62,.05,.06),select(h1_.lessThan(.62),vec3(.72,.72,.72),vec3(1))),dy=select(h1_.lessThan(.62),lum.mul(1.6).mul(tint),t.rgb),bodyc=mix(dy,t.rgb,max(skinish,step(.735,fract(tv.mul(4)))));
      const tw=select(h2_.greaterThan(.62),up,float(0)).mul(step(.25,ex)),ta=time.mul(h0.mul(3).add(8)).add(h1_.mul(40)),tq=vec2(fx.sub(.5).mul(PW).sub(sin(ta).mul(.20)),a.y.mul(2.34).sub(cos(ta).mul(.07).add(1.98)).sub(hop)),tr=vec2(tq.x.add(tq.y.mul(sin(ta.add(1.2)).mul(.5))),tq.y.sub(tq.x.mul(cos(ta).mul(.45)))),towel=smoothstep(.17,.14,abs(tr.x)).mul(smoothstep(.115,.085,abs(tr.y))).mul(tw),tcol=mix(vec3(.80,.80,.78),vec3(.66,.045,.055),step(.55,h1_.mul(9).fract())).mul(tr.x.mul(9).add(ta).sin().mul(.13).add(.87));
      const phone=step(.99965,hash(cell.add(row.mul(91)).add(floor(time.mul(7)).mul(13.7)))).mul(U.flash);
      return[mix(bodyc.mul(h2_.mul(.45).add(.72)),tcol,towel).add(vec3(9,9.6,11).mul(phone).mul(smoothstep(.5,.6,a.y)).mul(smoothstep(.7,.6,a.y))),max(t.a,towel).mul(seatd)]};
    const lit=clamp(dot(normalize(vec3(positionWorld.x.negate(),22,positionWorld.z.sub(U.sz).mul(-.72))),U.sun).mul(1.9).sub(.12),0,1),sunl=mix(float(1),lit.mul(1.9).add(.30),U.sunOn);const[c1,a1]=one(0,0),[c2,a2]=one(.5,400),fr=step(.45,a1),shade=float(1).sub(a.w),grad=smoothstep(-.15,.75,a.y);
    m.colorNode=mix(c2.mul(.72),c1,fr).mul(mix(U.crowdLo,U.crowdHi.mul(sunl),shade.mul(mix(float(1),float(.85),U.sunOn)))).mul(grad.mul(.75).add(.25)).mul(1.05);
    m.opacityNode=max(a1,a2).mul(stair);const o=new T.Mesh(g,m);o.name='crowd';return o};
  S.add(crowd());
  // ---- long roofs over both sidelines, with a line of lights under the front edge and the press box hanging on one side
  const roofT=conc([.30,.31,.33],{r:.38,e:1}),roofU=conc([.42,.41,.39],{r:.7,glow:[.055,.052,.046]});
  const stripM=new T.MeshBasicNodeMaterial({side:T.DoubleSide});{const c=uv().mul(vec2(22,3)),r=length(fract(c).sub(.5));stripM.colorNode=vec3(1,.965,.90).mul(smoothstep(.46,.2,r)).mul(U.lamp.mul(6).mul(U.hot).add(.10)).add(vec3(.02))}
  for(const s of[-1,1]){const f=HX+47,b=HX+eS[0]+2.4,L=63,yf=56.4,yb=52.8,quad=(p,m)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,126,0,0,24,126,24],2));g.setIndex([0,1,2,1,3,2]);g.computeVertexNormals();return add(g,m)},v=(x,y,z)=>[s*x,y,z];
    quad([v(f,yf,-L),v(f,yf,L),v(b,yb,-L),v(b,yb,L)],roofU);quad([v(f,yf+1.1,-L),v(f,yf+1.1,L),v(b,yb+3,-L),v(b,yb+3,L)],roofT);quad([v(f,yf,-L),v(f,yf,L),v(f,yf+1.1,-L),v(f,yf+1.1,L)],roofT);for(const e of[-L,L])quad([v(f,yf,e),v(b,yb,e),v(f,yf+1.1,e),v(b,yb+3,e)],roofT);
    for(let i=0;i<9;i++){const o=add(new T.PlaneGeometry(10,1.35),stripM);o.position.set(s*(f+1.7),yf-.75,-52+i*13);o.lookAt(0,-6,o.position.z*.7)}
    for(let i=0;i<8;i++){const o=add(new T.BoxGeometry(1.1,yb-eS[1]+6,1.1),roofT);o.position.set(s*(b-.4),(yb+eS[1])/2-2,-49+i*14)}
    if(s>0){const o=add(new T.BoxGeometry(5,3.6,66),dark);o.position.set(b-6.5,51.8,0);const w=add(new T.PlaneGeometry(66,2.4),glass);w.position.set(b-9.05,51.9,0);w.rotation.y=-Math.PI/2}}
  // ---- light towers in the four open corners
  const lampG=new T.PlaneGeometry(1,1),lampM=new T.MeshBasicNodeMaterial({side:T.DoubleSide});{const c=uv().mul(vec2(10,6)),f=fract(c).sub(.5),r=length(f);lampM.colorNode=vec3(1,.965,.90).mul(smoothstep(.46,.2,r)).mul(U.lamp.mul(15).mul(U.hot).add(.10)).add(vec3(.02))}
  const banks=[];for(const sx of[-1,1])for(const sz of[-1,1]){const x=sx*(HX+42),z=sz*(HZ+40),y=58;const o=new T.Mesh(lampG,lampM);o.scale.set(14,8.2,1);o.position.set(x,y,z);o.lookAt(0,0,z*.25);S.add(o);banks.push(o.position.clone());
    const f=add(new T.BoxGeometry(14.8,9,.8),dark);f.position.copy(o.position);f.quaternion.copy(o.quaternion);f.translateZ(-.6);for(const k of[-3.4,3.4]){const c=add(new T.CylinderGeometry(.42,.62,30,10),roofT);c.position.copy(o.position);c.quaternion.copy(new T.Quaternion());c.position.y=41;c.position.x+=Math.cos(Math.atan2(-z,-x)+Math.PI/2)*k+sx*.9;c.position.z+=Math.sin(Math.atan2(-z,-x)+Math.PI/2)*k+sz*.9}}
  // haze glow around each tower
  const glowM=new T.SpriteNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false});{const r=length(uv().sub(.5)).mul(2);const e=uv().sub(.5),an=atan(e.y,e.x),ray=(n,o,w)=>pow(abs(cos(an.mul(n).add(o))),w),rays=ray(3,.35,90).mul(.9).add(ray(3,1.12,240).mul(.55)).add(ray(1,1.5708,900).mul(.8)),f0=max(float(1).sub(r),0);glowM.colorNode=vec3(.80,.90,1).mul(pow(f0,3.4).mul(.85).add(pow(f0,11).mul(2.4)).add(rays.mul(pow(f0,5)).mul(1.25))).mul(U.fog.mul(.55).add(.18)).mul(U.lamp)}
  glowM.mrtNode=still();const glows=new T.Group();for(const b of banks){const s=new T.Sprite(glowM);s.position.copy(b).multiplyScalar(.985);s.scale.set(72,58,1);glows.add(s)}S.add(glows);
  // slanting shafts through the weather
  const shaftM=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false});{const u=uv();shaftM.colorNode=vec3(.66,.78,.95).mul(pow(u.y,1.7)).mul(smoothstep(0,.5,u.x)).mul(smoothstep(1,.5,u.x)).mul(texture(tx.noise,vec2(u.x.mul(.7).add(time.mul(.006)),u.y.mul(.25).sub(time.mul(.02)))).r.mul(1.1).add(.35)).mul(U.fog).mul(U.lamp).mul(.07)}
  shaftM.mrtNode=still();const shafts=new T.Group();for(const b of banks){const L=92,g=new T.BufferGeometry(),t=new T.Vector3(b.x*.08,0,b.z*.15),d=t.clone().sub(b).setLength(L),s=new T.Vector3().crossVectors(d,new T.Vector3(0,1,0)).normalize();const p=[];for(const[k,w]of[[0,6],[1,30]])for(const e of[-1,1])p.push(b.x+d.x*k+s.x*w*e,b.y+d.y*k,b.z+d.z*k+s.z*w*e);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,0,0,1,0],2));g.setIndex([0,1,2,1,3,2]);const so=new T.Mesh(g,shaftM);so.visible=shafts.children.length<q.shafts;shafts.add(so)}S.add(shafts);
  // ---- video boards: two in the corners behind the far end zone (54 by 36 feet) and the big one over the near end (163 by 47 feet)
  const bc=document.createElement('canvas');bc.width=1024;bc.height=640;const bt=new T.CanvasTexture(bc);bt.colorSpace=T.SRGBColorSpace;const bm=new T.MeshBasicNodeMaterial();{const px=smoothstep(.0,.3,abs(fract(uv().x.mul(256)).sub(.5))).mul(smoothstep(.0,.3,abs(fract(uv().y.mul(160)).sub(.5)))).mul(.35).add(.65);bm.colorNode=texture(bt).rgb.mul(px).mul(2.1)}
  const vb=(w,h,x,y,z,tx_,tz)=>{const o=add(new T.PlaneGeometry(w,h),bm),n=new T.Vector3(tx_-x,0,tz-z).normalize();o.position.set(x,y,z);o.rotation.y=Math.atan2(n.x,n.z);const f=add(new T.BoxGeometry(w+1.1,h+1.1,1.6),dark);f.position.copy(o.position).addScaledVector(n,-.9);f.rotation.y=o.rotation.y;const l=add(new T.BoxGeometry(w*.5,8,1),dark);l.position.copy(f.position);l.position.y-=h/2+3;l.rotation.y=o.rotation.y};
  for(const s of[-1,1])vb(16.5,11,s*(HX+29.5),39.4,-(HZ+44),0,20);vb(49.7,14.3,0,60.5,HZ+eE[0]+2.4,0,-20);
  // ---- team flags along the top of both end stands, all in the same wind
  {const fp=[];for(const e of[-1,1])for(let i=0;i<26;i++){const x=-46+i*3.68;if(e>0&&Math.abs(x)<27)continue;fp.push([x,eE[1]+1.2,e*(HZ+eE[0]+.8)])}const n=fp.length,b=new Float32Array(n*4),g=new T.InstancedBufferGeometry(),pg=new T.PlaneGeometry(1,1,10,2);pg.translate(.5,0,0);g.setAttribute('position',pg.attributes.position);g.setAttribute('uv',pg.attributes.uv);g.setIndex(pg.index);g.instanceCount=n;const pl_=new T.InstancedMesh(new T.CylinderGeometry(.05,.07,5.4,6),conc([.5,.5,.52],{r:.35}),n),d=new T.Object3D();fp.forEach(([x,y,z],i)=>{b.set([x,y+4.5,z,i],i*4);d.position.set(x,y+2.6,z);d.updateMatrix();pl_.setMatrixAt(i,d.matrix)});g.setAttribute('b',new T.InstancedBufferAttribute(b,4));
    const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide}),B=attribute('b','vec4'),p=positionGeometry,ph=time.mul(U.wind.mul(3.2).add(3)).add(B.w.mul(2.4)),wv=sin(ph.sub(p.x.mul(6.5))).mul(p.x).mul(.30).add(sin(ph.mul(1.7).sub(p.x.mul(11))).mul(p.x).mul(.10)),dx=p.x.mul(2.3);
    m.positionNode=vec3(B.x.add(dx.mul(.94)).add(wv.mul(.34)),B.y.add(p.y.mul(1.4)).sub(p.x.mul(p.x).mul(.25)),B.z.add(dx.mul(.34)).sub(wv.mul(.94)));const st=step(.18,abs(uv().y.sub(.5))),odd=varying(step(.5,fract(B.w.mul(.5)))),c=mix(vec3(.60,.035,.05),vec3(.80,.80,.78),abs(st.sub(odd)));m.colorNode=c.mul(varying(cos(ph.sub(p.x.mul(6.5)))).mul(.22).add(.80)).mul(mix(U.crowdHi.mul(.95),U.crowdHi.mul(1.75),U.sunOn));const f=new T.Mesh(g,m);f.frustumCulled=pl_.frustumCulled=false;S.add(f,pl_)}
  // ---- goal posts
  const goals=[];const pm=new T.MeshPhysicalNodeMaterial({color:0xf2b705,roughness:.28,clearcoat:.7});for(const e of[-1,1]){const z=e*(60*YD+.0),G=new T.Group(),cy=(r,l,x,y,zz,rx=0,rz=0)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,l,16),pm);o.position.set(x,y,zz);o.rotation.set(rx,0,rz);o.castShadow=false;G.add(o)};
    cy(.085,2.8,0,1.4,e*1.9);cy(.085,1.95,0,2.92,e*.95,Math.PI/2);cy(.07,5.64,0,3.05,0,0,Math.PI/2);for(const s of[-1,1])cy(.05,10.6,s*2.82,8.3,0);const pad=new T.Mesh(new T.CylinderGeometry(.26,.26,1.9,20),conc([.30,.012,.016],{r:.45}));pad.position.set(0,.95,e*1.9);G.add(pad);G.position.z=z;goals.push(G);S.add(G)}
  // pylons
  // sideline furniture: benches, yard markers, camera carts and the chains
  {const bx=(w0,h0,d0,x,y,z,mt,ry=0)=>{const o=new T.Mesh(new T.BoxGeometry(w0,h0,d0),mt);o.position.set(x,y,z);o.rotation.y=ry;S.add(o);return o},steel=conc([.30,.31,.33],{r:.32,e:1}),dk=0,org=new T.MeshStandardNodeMaterial({color:0xff4d0a,roughness:.55}),wht=new T.MeshStandardNodeMaterial({color:0xe8e8e4,roughness:.6});
    for(const s of[-1,1])for(let i=-2;i<3;i++){bx(.42,.06,7.2,s*32.2,.46,i*8.6,steel);bx(.05,.42,7.2,s*32.42,.80,i*8.6,steel);for(const e of[-3,0,3])bx(.36,.44,.06,s*32.2,.22,i*8.6+e,dark)}
    for(const s of[-1,1])for(const z of[-18,20]){bx(1.5,.5,2.4,s*30.2,.45,z,dark);bx(.12,1.7,.12,s*30.2,1.5,z,steel);bx(.42,.42,.9,s*29.9,2.4,z,dark,s*.5)}}
  return{group:S,goals,banks,board:{ctx:bc.getContext('2d'),tex:bt},glows,shafts,seats:Math.round(SEATS)}}
/* ---------------- rain ---------------- */
export function makeRain(n){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,0,0,1,0,0,-1,1,0,1,1,0]),3));g.setIndex([0,1,2,1,3,2]);g.instanceCount=n;const r=new Float32Array(n*4).map(()=>Math.random());g.setAttribute('r',new T.InstancedBufferAttribute(r,4));
  const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,side:T.DoubleSide});const R=attribute('r','vec4'),B=vec3(22,13,22),cam=U.cam;
  const sp=R.w.mul(2.5).add(8.5),y=mod(R.y.mul(B.y).sub(time.mul(sp)),B.y),x=mod(R.x.mul(B.x).sub(cam.x).add(time.mul(U.wv.x.mul(.5))),B.x).sub(B.x.mul(.5)),z=mod(R.z.mul(B.z).sub(cam.z),B.z).sub(B.z.mul(.5)),p=vec3(x.add(cam.x),y,z.add(cam.z)),to=normalize(vec3(x,0,z)),side=vec3(to.z.negate(),0,to.x),d=length(vec2(x,z));
  m.positionNode=p.add(side.mul(positionGeometry.x).mul(d.mul(.0007).add(.0012))).add(vec3(-.045,.36,0).mul(positionGeometry.y));
  const k=varying(smoothstep(.7,2.4,d).mul(smoothstep(11,6,d)).mul(R.w.mul(.7).add(.3)));m.colorNode=vec3(.62,.72,.86).mul(k).mul(U.rain).mul(.075);m.mrtNode=still();const o=new T.Mesh(g,m);o.frustumCulled=false;return o}
export function makeSplash(n,rad){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,0,0,1,0,0,-1,1,0,1,1,0]),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,0,1,0,0,1,1,1]),2));g.setIndex([0,1,2,1,3,2]);g.instanceCount=n;g.setAttribute('r',new T.InstancedBufferAttribute(new Float32Array(n*4).map(()=>Math.random()),4));
  const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,side:T.DoubleSide});const R=attribute('r','vec4'),cam=U.cam,ph=time.mul(2.6).add(R.w.mul(9)),cy=floor(ph),f=fract(ph),q=vec2(hash(R.x.mul(971).add(cy.mul(3.3))),hash(R.y.mul(733).add(cy.mul(7.7)))),s=float(rad*2),b=mod(q.mul(s).sub(cam.xz),s).sub(rad),to=normalize(b),side=vec3(to.y.negate(),0,to.x),sz=f.mul(.035).add(.012);
  m.positionNode=vec3(b.x.add(cam.x),.02,b.y.add(cam.z)).add(side.mul(positionGeometry.x).mul(sz)).add(vec3(0,1,0).mul(positionGeometry.y).mul(sz.mul(1.5)));
  const c=uv().sub(vec2(.5,0)),arc=smoothstep(.13,.0,abs(length(c.mul(vec2(1,.9))).sub(.42)));m.colorNode=vec3(.7,.8,.95).mul(arc).mul(float(1).sub(varying(f))).mul(varying(smoothstep(rad,rad*.4,length(b)))).mul(.15).mul(U.rain);m.mrtNode=still();const o=new T.Mesh(g,m);o.frustumCulled=false;return o}
/* distance haze that glows toward the lights */
export function makeFog(){const d=length(positionWorld.sub(cameraPosition)),dir=normalize(positionWorld.sub(cameraPosition)),low=smoothstep(22,0,positionWorld.y).mul(.35).add(.75),amt=float(1).sub(exp(d.mul(-.0034).mul(U.fogK).mul(low))),up=smoothstep(-.05,.45,dir.y),sg=pow(max(dot(dir,U.sun),0),6).mul(U.sunOn);return fog(mix(U.fogA,U.fogB,up).mul(sg.mul(1.6).add(1)),amt)}
// photographed sky, stored compactly as the square root of its brightness
export function makeSky(tex){const t=texture(tex),d=normalWorldGeometry,e=equirectUV(d),q=t.sample(vec2(fract(e.x.add(U.skyRot)),clamp(e.y.sub(.48).div(.52),.004,.996))).rgb;const col=q.mul(q).mul(U.skyMul),city=vec3(.022,.031,.048).mul(smoothstep(.75,.0,d.y)).mul(U.lamp);return{tex:t,node:mix(col.add(city),mix(U.fogA,U.fogB,smoothstep(0,.6,d.y)),clamp(U.fogK.sub(1.6).mul(.22),0,.92))}}
export function makeSnow(n){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0]),3));g.setIndex([0,1,2,1,3,2]);g.instanceCount=n;g.setAttribute('r',new T.InstancedBufferAttribute(new Float32Array(n*4).map(()=>Math.random()),4));
  const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,side:T.DoubleSide});const R=attribute('r','vec4'),B=vec3(26,12,26),cam=U.cam,sp=R.w.mul(.7).add(.95),wob=sin(time.mul(R.z.mul(1.3).add(.7)).add(R.x.mul(40))).mul(.35);
  const y=mod(R.y.mul(B.y).sub(time.mul(sp)),B.y),x=mod(R.x.mul(B.x).sub(cam.x).add(time.mul(U.wv.x.mul(.8))).add(wob),B.x).sub(B.x.mul(.5)),z=mod(R.z.mul(B.z).sub(cam.z).add(time.mul(U.wv.y.mul(.8))).add(wob.mul(.6)),B.z).sub(B.z.mul(.5)),p=vec3(x.add(cam.x),y,z.add(cam.z)),d=length(p.sub(cam)),rt=vec3(cameraViewMatrix.element(0).x,cameraViewMatrix.element(1).x,cameraViewMatrix.element(2).x),up=vec3(cameraViewMatrix.element(0).y,cameraViewMatrix.element(1).y,cameraViewMatrix.element(2).y),s=R.w.mul(.006).add(.0065).mul(max(float(1),d.mul(.16)));
  m.positionNode=p.add(rt.mul(positionGeometry.x).mul(s)).add(up.mul(positionGeometry.y).mul(s));const q=varying(positionGeometry.xy),k=varying(smoothstep(.45,1.6,d).mul(smoothstep(13,8,d)).mul(R.x.mul(.5).add(.5)));m.colorNode=vec3(.80,.86,.95).mul(smoothstep(1,.15,length(q))).mul(k).mul(step(.01,U.snow)).mul(.62);m.mrtNode=still();const o=new T.Mesh(g,m);o.frustumCulled=false;return o}
/* what cleats and falling bodies throw up: grass and rubber on a dry field, water in the rain, powder in the snow. One ring buffer, flown on the graphics chip. */
/* everything on the sideline that can be run over: pylons and yard markers, as separate bodies */
export function makeProps(){const g=new T.Group(),items=[],org=new T.MeshStandardNodeMaterial({color:0xff5a10,roughness:.6}),wht=new T.MeshStandardNodeMaterial({color:0xe8e8e4,roughness:.6});const add=(w,h,d,x,z,ry,m,lab)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),org);o.position.set(x,h/2,z);o.rotation.y=ry;o.castShadow=true;o.layers.enable(3);if(lab){const k=new T.Mesh(new T.BoxGeometry(w*1.05,h*.48,d*.65),wht);k.position.y=.05;o.add(k)}g.add(o);items.push({o,h:[w/2,h/2,d/2],m})};
  for(const e of[-1,1])for(const s of[-1,1])for(const k of[50,60])add(.1,.46,.1,s*24.44,e*k*YD,0,2.2);for(const s of[-1,1])for(let y=10;y<=90;y+=10)add(.10,.62,.46,s*27.6,(50-y)*YD,s*.35,3.6,1);return{group:g,items}}
export function makeKick(n){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0]),3));g.setIndex([0,1,2,1,3,2]);g.instanceCount=n;const mk=()=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T.DynamicDrawUsage);return a},A=mk(),V=mk();for(let i=0;i<n;i++)A.array[i*4+3]=-99;g.setAttribute('p',A);g.setAttribute('v',V);
  const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide,transparent:true,depthWrite:false}),P=attribute('p','vec4'),Q=attribute('v','vec4'),rt=vec3(cameraViewMatrix.element(0).x,cameraViewMatrix.element(1).x,cameraViewMatrix.element(2).x),up=vec3(cameraViewMatrix.element(0).y,cameraViewMatrix.element(1).y,cameraViewMatrix.element(2).y),h=hash(instanceIndex.add(3)),soft=U.kickSoft,
    pos=t=>{const k=mix(float(1.1),float(3.4),soft),e=float(1).sub(exp(t.mul(k).negate())).div(k);return vec3(P.x.add(Q.x.mul(e)),max(P.y.add(Q.y.mul(e)).sub(t.mul(t).mul(mix(float(4.4),float(1.0),soft))),.012),P.z.add(Q.z.mul(e))).add(vec3(U.wv.x,0,U.wv.y).mul(t.mul(t)).mul(mix(float(.06),float(.55),soft)))},t0=U.now.sub(P.w),t=max(t0,0),live=step(0,t0).mul(step(t0,1.15)),c=pos(t),an=t.mul(h.mul(16).add(6)).add(h.mul(40)),sz=Q.w.mul(live).mul(mix(float(1),t.mul(3.6).add(1),soft)).mul(smoothstep(1.15,.85,t0)),ca=cos(an),sa=sin(an),x=positionGeometry.x.mul(mix(float(.55),float(1),soft)),y=positionGeometry.y;
  m.positionNode=c.add(rt.mul(x.mul(ca).sub(y.mul(sa))).add(up.mul(x.mul(sa).add(y.mul(ca)))).mul(sz));const q=varying(positionGeometry.xy),a=varying(mix(float(1),smoothstep(.9,.05,t0).mul(.42),soft));m.colorNode=U.kick.mul(varying(h.mul(.7).add(.55)));m.opacityNode=mix(float(1),smoothstep(1,.1,length(q)),soft).mul(a);
  const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=2;let w=0;o.userData.clear=()=>{for(let i=0;i<n;i++)A.array[i*4+3]=-99;A.needsUpdate=true};o.userData.emit=(x,y,z,vx,vz,pow,cnt,now)=>{const S_=U.kickSoft.value;for(let i=0;i<cnt;i++){const e=w*4,r=Math.random,sp=pow*(.25+r()*.75);A.array[e]=x+(r()-.5)*.12;A.array[e+1]=y;A.array[e+2]=z+(r()-.5)*.12;A.array[e+3]=now+r()*.03;V.array[e]=vx*(.15+r()*.35)+(r()-.5)*sp*.9;V.array[e+1]=sp*(.45+r()*.55);V.array[e+2]=vz*(.15+r()*.35)+(r()-.5)*sp*.9;V.array[e+3]=S_>.5?.030+r()*.035:.006+r()*.011;w=(w+1)%n}A.needsUpdate=V.needsUpdate=true};return o}
/* touchdown confetti: real tumbling paper that drifts down and settles on the turf */
export function makeConfetti(n){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0]),3));g.setIndex([0,1,2,1,3,2]);g.instanceCount=n;g.setAttribute('r',new T.InstancedBufferAttribute(new Float32Array(n*4).map(()=>Math.random()),4));
  // fired from cannons on both sidelines, slowed by the air, then it flutters down
  const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide});const R=attribute('r','vec4'),h1=hash(instanceIndex.add(7)),h2=hash(instanceIndex.add(991)),t=max(U.conf.sub(.15).sub(h1.mul(.9)),0),k=1.9,e=float(1).sub(exp(t.mul(-k))),side=sign(R.x.sub(.5)),vt=h2.mul(.9).add(1.35),yy=t.sub(e.div(k)).mul(vt).negate().add(e.div(k).mul(R.y.mul(17).add(8))).add(1.2),y=max(yy,.03),fly=step(.04,y),ft=min(t,float(9)).mul(mix(float(0),float(1),fly)),an=ft.mul(h1.mul(7).add(5)).add(R.w.mul(40)),b=ft.mul(R.w.mul(3).add(1.5)).add(h2.mul(30)),
    c=vec3(side.mul(float(21).sub(e.div(k).mul(fract(R.x.mul(7.7)).mul(34).add(6)))).add(sin(ft.mul(1.4).add(h1.mul(30))).mul(.6)),y,R.z.sub(.5).mul(e.mul(26).add(2)).add(cos(ft.mul(1.1).add(h2.mul(30))).mul(.6))).add(U.confAt).add(vec3(U.wv.x,0,U.wv.y).mul(ft).mul(.62)),
    ux=vec3(cos(b),0,sin(b)),uy=mix(vec3(sin(b).negate(),0,cos(b)),vec3(sin(b).negate().mul(cos(an)),sin(an),cos(b).mul(cos(an))),fly),s=step(.0001,t);
  m.positionNode=c.add(ux.mul(positionGeometry.x.mul(.062)).add(uy.mul(positionGeometry.y.mul(.036))).mul(s));const v=varying(select(R.w.lessThan(.30),vec3(.72,.035,.05),select(R.w.lessThan(.72),vec3(.95,.95,.93),vec3(.95,.70,.22)))),sh=varying(mix(float(.75),abs(cos(an)).mul(.75).add(.45),fly)),W_=mix(float(.62),float(.95),U.sunOn);m.colorNode=v.mul(sh).mul(W_);m.mrtNode=mrt({output,velocity:vec2(0,0)});const o=new T.Mesh(g,m);o.frustumCulled=false;o.visible=false;return o}
/* cold air: each player breathes a small cloud through the cage */
export function makeBreath(n){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0]),3));g.setIndex([0,1,2,1,3,2]);g.instanceCount=n;const at=new T.InstancedBufferAttribute(new Float32Array(n*4),4),dr=new T.InstancedBufferAttribute(new Float32Array(n*4),4);at.setUsage(T.DynamicDrawUsage);dr.setUsage(T.DynamicDrawUsage);g.setAttribute('p',at);g.setAttribute('f',dr);
  const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false,side:T.DoubleSide});const P=attribute('p','vec4'),F=attribute('f','vec4'),ph=fract(time.mul(F.w).add(P.w)),a=smoothstep(0,.12,ph).mul(smoothstep(.62,.18,ph)),rt=vec3(cameraViewMatrix.element(0).x,cameraViewMatrix.element(1).x,cameraViewMatrix.element(2).x),up=vec3(cameraViewMatrix.element(0).y,cameraViewMatrix.element(1).y,cameraViewMatrix.element(2).y),s=ph.mul(.26).add(.035),c=P.xyz.add(F.xyz.mul(ph.mul(.62).add(.03))).add(vec3(0,1,0).mul(ph.mul(ph).mul(.20)));
  m.positionNode=c.add(rt.mul(positionGeometry.x).mul(s)).add(up.mul(positionGeometry.y).mul(s));const q=varying(positionGeometry.xy);m.colorNode=vec3(.46,.49,.54);m.opacityNode=smoothstep(1,.0,length(q)).mul(varying(a)).mul(.34);const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=3;o.userData={p:at,f:dr};return o}
export function makeSun(){const m=new T.SpriteNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}),c=uniform(new T.Color(1,.9,.7)),e=uv().sub(.5),r=length(e).mul(2),an=atan(e.y,e.x),f0=max(float(1).sub(r),0),ray=(n,o,w)=>pow(abs(cos(an.mul(n).add(o))),w);m.colorNode=c.mul(smoothstep(.052,.040,r).mul(18).add(pow(f0,14).mul(7)).add(pow(f0,3.6).mul(.55)).add(ray(4,.2,70).add(ray(3,1.1,140).mul(.7)).mul(pow(f0,6)).mul(1.7)));m.mrtNode=still();const s=new T.Sprite(m);s.scale.set(210,210,1);s.userData.c=c;s.frustumCulled=false;return s}
/* direct sun is cut off by the rim of the stadium, so a low sun leaves part of the field in shade */
export const sunMask=()=>{const s=U.sun,h=max(length(s.xz),.001),dx=s.x.div(h),dz=s.z.div(h),tn=s.y.div(h),P=vec3(positionWorld.x,positionWorld.y,positionWorld.z.sub(U.sz)),
  wall=(o,l,D_,H_,W_)=>{const t=D_.sub(P[o].mul(sign(l))).div(max(abs(l),.001)),y=P.y.add(tn.mul(t)),c=o==='x'?P.z.add(dz.mul(t)):P.x.add(dx.mul(t));return smoothstep(H_-1.2,H_+1.2,y).oneMinus().mul(smoothstep(W_+1,W_-1,abs(c)))};
  return float(1).sub(max(max(wall('x',dx,float(82.5),57.4,63),wall('z',dz,float(132.6),52.6,51)),max(wall('x',dx,float(85),33.5,200),wall('z',dz,float(112),33.5,200))))};
/* contact shadows under every cleat */
export function makeContacts(n){const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2});const r=length(uv().sub(.5)).mul(2);m.colorNode=vec3(.004,.008,.006);m.opacityNode=pow(max(float(1).sub(r),0),1.5).mul(.72);const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.renderOrder=1;return o}
