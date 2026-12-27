// Post pipeline. Scene in linear HDR -> occlusion -> temporal upscaling -> rain on the visor -> sharpening -> motion blur -> bloom -> film response -> SDR or true HDR display.
import * as T from 'three/webgpu';
import {texture,pass,mrt,output,velocity,normalView,packNormalToRGB,unpackRGBToNormal,sample,uniform,vec2,vec3,vec4,float,screenUV,length,mix,smoothstep,abs,max,min,time,hash,screenCoordinate,clamp,int,dot,fract,floor,sin,exp,pow,step,select,Fn,Loop,If,cos,perspectiveDepthToViewZ,cameraNear,cameraFar} from 'three/tsl';
import {traa} from 'three/addons/tsl/display/TRAANode.js';
import {taau} from './taau.js';
import {clean4,clean3,clean1} from './clean.js';
import {ao} from 'three/addons/tsl/display/GTAONode.js';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
export const L={blur:uniform(.3),helmet:uniform(1),fade:uniform(0),asp:uniform(1.8),hit:uniform(0),dizzy:uniform(0),mud:uniform(0),exp:uniform(1),px:uniform(new T.Vector2(1/800,1/400)),drops:uniform(1),peak:uniform(1),cut:uniform(0),dof:uniform(0),thr:uniform(1.3),glo:uniform(.46),ray:uniform(new T.Vector3()),foc:uniform(5)};
/* filmic curve with a real toe, a straight middle and a shoulder that lands on the display's peak. Peak 1 is a normal screen; above 1 the lights go brighter than white on HDR screens. */
const film=Fn(([x,P])=>{const m=.20,l=.38,c=1.30,a=1.06,l0=P.sub(m).mul(l).div(a),S0=l0.add(m),S1=l0.mul(a).add(m),C=P.mul(a).div(P.sub(S1)),t=smoothstep(0,m,x),w0=float(1).sub(t),w2=step(S0,x),w1=float(1).sub(w0).sub(w2);
  const toe=pow(max(x,1e-5).div(m),c).mul(m),lin=x.sub(m).mul(a).add(m),sh=P.sub(P.sub(S1).mul(exp(C.negate().div(P).mul(x.sub(S0)))));return toe.mul(w0).add(lin.mul(w1)).add(sh.mul(w2))});
/* the film industry's reference curve (ACES, fitted): deep shadows, and bright colours that roll off toward white instead of clipping */
const aces=Fn(([c])=>{const v=vec3(dot(c,vec3(.59719,.35458,.04823)),dot(c,vec3(.07600,.90834,.01566)),dot(c,vec3(.02840,.13383,.83777))),k=v.mul(v.add(.0245786)).sub(.000090537).div(v.mul(v.mul(.983729).add(.4329510)).add(.238081));return clamp(vec3(dot(k,vec3(1.60475,-.53108,-.07367)),dot(k,vec3(-.10208,1.10813,-.00605)),dot(k,vec3(-.00327,-.07276,1.07602))),0,1)});
export function makePost(renderer,scene,camera,q,tx){
  const pp=new T.RenderPipeline(renderer),sp=pass(scene,camera,{samples:q.taa?0:4});
  if(q.taa){sp.setMRT(mrt({output:clean4(output),velocity}));}
  sp.setResolutionScale(q.scale);
  const col=sp.getTextureNode('output'),depth=sp.getTextureNode('depth');let c=col,vel=null,hist=null;
  let occ=null;if(q.ao){const g=ao(depth,null,camera);g.resolutionScale=.5;g.radius.value=.5;g.thickness.value=1;g.scale.value=1.25;g.samples.value=q.aoN||12;const at=g.getTextureNode();occ=u=>{let s=float(0);for(const x of[-1.5,0,1.5])for(const y of[-1.5,0,1.5])s=s.add(at.sample(u.add(L.px.mul(vec2(x,y)).mul(1.3))).r);return mix(float(1),clean1(s.div(9)),smoothstep(-34,-14,sp.getViewZNode()).mul(.9))}}
  if(q.taa){vel=sp.getTextureNode('velocity');const t=q.up?taau(c,depth,vel,camera):traa(c,depth,vel,camera);t.currentFrameWeight=.05;hist=t;c=t.getTextureNode?t.getTextureNode():t}
  const a=L.asp;let uvb=screenUV;
  // rain on the face shield: small lenses that land, hold and slide off
  if(q.drops){const g=(n,sd,sp_)=>{const p=vec2(screenUV.x.mul(a),screenUV.y).mul(n),t=time.mul(sp_),id0=floor(p),h0=hash(id0.x.mul(127.1).add(id0.y.mul(311.7)).add(sd)),cy=floor(t.add(h0)),lf=fract(t.add(h0)),k=id0.x.mul(127.1).add(id0.y.mul(311.7)).add(sd).add(cy.mul(17.3)),h1=hash(k.add(1.3)),h2=hash(k.add(5.9)),h3=hash(k.add(9.1)),slide=lf.mul(lf).mul(h3).mul(.35),f=fract(p).sub(.5).sub(vec2(h1.sub(.5).mul(.5),h2.sub(.5).mul(.45).add(slide))),r=h3.mul(.085).add(.05),d=length(f.mul(vec2(1,.86))).div(r),on=step(.80,hash(k.add(21.7))).mul(smoothstep(0,.03,lf)).mul(smoothstep(1,.72,lf)),b=smoothstep(1,.35,d).mul(on);return vec3(f.div(r).mul(b),b)};
    const k=L.helmet.mul(L.drops);uvb=Fn(()=>{const o=vec2(screenUV).toVar();If(k.greaterThan(.001),()=>{const d1=g(5.5,3.1,.17),d2=g(11,47.7,.24);o.subAssign(d1.xy.mul(.020).add(d2.xy.mul(.010)).mul(k).div(vec2(a,1)))});return o})()}
  // a single bad pixel must never reach the glow, where it would spread over the whole picture
  const src=c,ok=clean3,tap=u=>ok(src.sample(u).rgb);let base=tap(uvb);
  // contrast adaptive sharpening, limited to the local range so nothing rings around the lamps
  if(q.taa&&q.sharp){const e=L.px,n1=tap(uvb.add(vec2(0,e.y))),n2=tap(uvb.sub(vec2(0,e.y))),n3=tap(uvb.add(vec2(e.x,0))),n4=tap(uvb.sub(vec2(e.x,0))),lo=min(base,min(min(n1,n2),min(n3,n4))),hi=max(base,max(max(n1,n2),max(n3,n4))),am=clamp(lo.div(max(hi,1e-4)).oneMinus().oneMinus(),0,1).sqrt().mul(q.sharp);base=clamp(base.add(base.mul(4).sub(n1).sub(n2).sub(n3).sub(n4).mul(.25).mul(am)),lo.mul(.86),hi.mul(1.12))}
  // lens blur for the replay and portrait cameras: a ring of taps, each one only counted if it is out of focus itself, so sharp edges stay sharp
  if(q.taa){const near=uniform(camera.near),far=uniform(camera.far),coc=u=>{const z=perspectiveDepthToViewZ(depth.sample(u).r,near,far).negate();return clamp(abs(z.sub(L.foc)).div(max(z,.4)).sub(.10).mul(1.5),0,1)},b0=base;
    base=Fn(()=>{const o=vec3(b0).toVar();If(L.dof.greaterThan(.01),()=>{const c0=coc(uvb).toVar(),R_=c0.mul(L.dof).mul(.0135).toVar(),sum=vec3(0).toVar(),ws=float(0).toVar(),rot=hash(screenCoordinate.x.add(screenCoordinate.y.mul(917.3))).mul(6.2832);
      const N=q.blur?22:14;for(let i=0;i<N;i++){const rr=Math.sqrt((i+.5)/N),an=rot.add(i*2.39996),u=uvb.add(vec2(cos(an).div(a),sin(an)).mul(rr).mul(R_)),cc=coc(u),t=tap(u),w=cc.mul(.96).add(.04).mul(dot(t,vec3(.3,.5,.2)).mul(.5).add(.7));sum.addAssign(min(t,vec3(6)).mul(w));ws.addAssign(w)}
      o.assign(mix(o,sum.div(ws),smoothstep(.02,.16,c0.mul(L.dof))))});return o})()}
  if(q.blur){const vv=vel.sample(uvb).xy.mul(L.blur).mul(vec2(.5,-.5)),vl=max(length(vv),1e-5),v=vv.mul(min(float(1),float(.020).div(vl))),n=q.blur,wB=smoothstep(.0004,.002,vl);let s=base;for(let i=1;i<n;i++)s=s.add(tap(uvb.add(v.mul(i/(n-1)-.5))));base=mix(base,s.div(n),wB)}
  if(occ)base=base.mul(occ(uvb));
  const ds=L.dizzy.mul(L.dizzy),wv=vec2(time.mul(5.1).sin().mul(.6).add(.7),time.mul(3.7).cos().mul(.45)).mul(ds).mul(.030),b1_=base;
  let o=Fn(()=>{const c_=vec3(b1_).toVar();If(ds.greaterThan(.0005),()=>{const gh=tap(screenUV.add(wv)).add(tap(screenUV.sub(wv.mul(.8)))).mul(.5);c_.assign(mix(c_,gh,clamp(ds.mul(1.6),0,.62)))});return c_})();
  if(q.bloom){const b=bloom(vec4(ok((q.taa?c:col).rgb),1),.46,.72,1.3);if(q.glow)b.setResolutionScale(q.glow);b.threshold=L.thr;b.strength=L.glo;o=o.add(ok(b.rgb));/* shafts of sun: the glow, smeared away from where the sun stands on the screen */if(q.sharp||q.glow){const o2=o,bt=b.getTextureNode();o=Fn(()=>{const c_=vec3(o2).toVar();If(L.ray.z.greaterThan(.01),()=>{const n=q.sharp?14:8,d=L.ray.xy.sub(screenUV).mul(.82/n),j=hash(screenCoordinate.x.add(screenCoordinate.y.mul(713.3))),s_=vec3(0).toVar();for(let i=0;i<n;i++)s_.addAssign(min(bt.sample(screenUV.add(d.mul(j.add(i)))).rgb,vec3(4)).mul(Math.pow(.93,i)));c_.addAssign(s_.div(n).mul(L.ray.z).mul(.42))});return c_})()}}
  // helmet: brow shadow and out of focus bars, only in first person
  const u=screenUV,x=u.x.sub(.5).mul(a),y=u.y;
  const brow=smoothstep(.060,-.02,y.sub(x.mul(x).mul(.030))),bar=smoothstep(.046,.0,abs(y.sub(.992).add(x.mul(x).mul(.05)))).mul(.5),side=smoothstep(.09,.0,min(u.x,float(1).sub(u.x)).mul(a)).mul(smoothstep(.1,1,y)).mul(.4);
  const hm=clamp(brow.mul(.9).add(bar).add(side),0,.94).mul(L.helmet);
  const r=length(vec2(x,y.sub(.5)).div(vec2(max(a,1),1))),vig=float(1).sub(smoothstep(.34,1.0,r).mul(.40));
  o=mix(o,vec3(.004,.005,.007),hm).mul(vig).mul(L.exp);
  {const o1=o;o=Fn(()=>{const c_=vec3(o1).toVar();If(L.mud.greaterThan(.001),()=>{const mu=texture(tx.noise,vec2(x,y).mul(.62).add(.17)).g.add(texture(tx.noise,vec2(x,y).mul(1.9).add(.3)).g.mul(.35)),me=smoothstep(.12,.8,r);c_.assign(mix(c_,c_.mul(.12).add(vec3(.012,.018,.007)),smoothstep(1.02,1.10,mu.add(me.mul(.17))).mul(L.mud).mul(.9)))});return c_})()}
  // grade in scene light: cool shadows, warm highlights
  const l=dot(o,vec3(.2126,.7152,.0722));o=mix(vec3(l),o,1.04).mul(mix(vec3(.90,.985,1.12),vec3(1.03,1.0,.965),smoothstep(.0,.55,l)));
  const gr=hash(screenCoordinate.x.add(screenCoordinate.y.mul(1931.7)).add(time.mul(60).floor().mul(71.3))).sub(.5);o=o.mul(gr.mul(.05).div(l.mul(3).add(1)).add(1));
  o=mix(o,vec3(.55,.05,.04).mul(l.add(.05)),L.hit.mul(smoothstep(.2,.9,r)));
  // film response: mostly per channel like real stock, partly on brightness alone so colours keep their hue
  o=max(o,vec3(0));if(L.peak.value<=1)o=aces(o.mul(1.18)).mul(float(1).sub(L.fade)).mul(float(1).sub(L.cut));else{const P=L.peak,ll=max(dot(o,vec3(.2126,.7152,.0722)),1e-5),ch=vec3(film(o.x,P),film(o.y,P),film(o.z,P)),hu=min(o.mul(film(ll,P).div(ll)),vec3(P));
  o=mix(ch,hu,.38).mul(float(1).sub(L.fade)).mul(float(1).sub(L.cut))}
  pp.outputNode=vec4(clean3(o),1);
  // on a camera cut the picture's history is thrown away, so the last shot never ghosts into the next
  return{pp,sp,hist,cut(){hist?._historyRenderTarget?.setSize(1,1)}}}
