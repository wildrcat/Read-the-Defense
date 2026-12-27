// Shared tools for the stadiums copied from real ones: seating plans traced from photographs, and the common pieces they are built with.
import * as T from 'three/webgpu';
import {texture,uv,vec2,vec3,float,mix,smoothstep,positionWorld,positionLocal,fract,floor,abs,step,max,min,rand,hash,instanceIndex,normalWorldGeometry,cameraPosition,dot,normalize} from 'three/tsl';
/* a stand, given as pairs of points: where a line of seats starts and where it ends [front x, front z, back x, back z]. D is the depth in metres between them on the straight.
   o.A: metres between stairways halfway up, o.k: which colour list it uses, o.ref: the front point section 0 is centred on */
export const plan=(pts,D,o={})=>{const N=pts.length,cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),P=[];
  for(let i=0;i<N-1;i++){const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(N-1,i+2)],lin=o.poly||b[4]||0;for(let q=0;q<24;q++){const t=q/24;P.push([0,1,2,3].map(j=>lin?b[j]+(c[j]-b[j])*t:cr(a[j],b[j],c[j],d[j],t)))}}P.push(pts[N-1].slice(0,4));
  const L=[0];for(let i=1;i<P.length;i++){const m=q=>[(q[0]+q[2])/2,(q[1]+q[3])/2],a=m(P[i-1]),b=m(P[i]);L.push(L[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
  const tot=L[L.length-1];let L0=tot/2;if(o.ref){let bd=1e9;P.forEach((p,i)=>{const d=Math.hypot(p[0]-o.ref[0],p[1]-o.ref[1]);if(d<bd){bd=d;L0=L[i]}})}
  const get=l=>{let i=1;while(i<L.length-1&&L[i]<l)i++;const t=(l-L[i-1])/(L[i]-L[i-1]||1),a=P[i-1],b=P[i],v=[0,1,2,3].map(j=>a[j]+(b[j]-a[j])*t);let fx=b[1]-a[1],fz=-(b[0]-a[0]),h=Math.hypot(fx,fz)||1;const nx=(v[2]-v[0])/D,nz=(v[3]-v[1])/D;if(fx*nx+fz*nz<0){fx=-fx;fz=-fz}return{x:v[0],z:v[1],nx,nz,fx:fx/h,fz:fz/h,s:(l-L0)/(o.A||8.4)*12.4,k:o.k??0}};
  const f=(st,a=0,b=tot)=>{const n=Math.max(2,Math.round((b-a)/st)),r=[];for(let i=0;i<=n;i++)r.push(get(a+(b-a)*i/n));return r};f.tot=tot;f.A=o.A||8.4;f.at=s=>get(Math.min(tot,Math.max(0,L0+s*(o.A||8.4)/12.4)));f.sOf=(x,z)=>{let bd=1e9,l=0;P.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[1]-z);if(d<bd){bd=d;l=L[i]}});return(l-L0)/(o.A||8.4)*12.4};f.s0=-L0/(o.A||8.4);f.s1=(tot-L0)/(o.A||8.4);
  // a piece of the same stand, between two section numbers
  f.cut=(a,b)=>{const A=o.A||8.4,g=st=>f(st,Math.max(0,L0+a*A),Math.min(tot,L0+b*A));g.A=A;return g};return f};
export const flip=p=>p.map(([a,b,c,d,e])=>[-a,b,-c,d,e]).reverse();
export const pt=(p,d)=>[p.x+p.nx*d,p.z+p.nz*d];
/* the parts every one of them needs */
export const kit=c=>{const{add,sweep,conc,q,tx,U,VN,S,scan,glassy,canvas,amb}=c;
  const box=(w,h,d,x,y,z,m,ry=0,rz=0)=>{const o=add(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.set(0,ry,rz);return o};
  const bbox=(w,h,d,x,y,z,m,ry=0)=>{const g=new T.BoxGeometry(w,h,d),a=g.attributes.uv,N=g.attributes.normal;for(let i=0;i<a.count;i++){const s=Math.abs(N.getX(i))>.5?d:w,t=Math.abs(N.getY(i))>.5?d:h;a.setXY(i,a.getX(i)*s,a.getY(i)*t)}const o=add(g,m);o.position.set(x,y,z);o.rotation.y=ry;return o};
  // a sheet through a line of points [x, z, top, bottom]
  const sheet=(L,m)=>{const P=[],Uu=[],I=[];let u=0;L.forEach(([x,z,t,b=0],k)=>{if(k)u+=Math.hypot(x-L[k-1][0],z-L[k-1][1]);P.push(x,t,z,x,b,z);Uu.push(u,t,u,b);if(k){const e=k*2;I.push(e-2,e-1,e,e,e-1,e+1)}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uu,2));g.setIndex(I);g.computeVertexNormals();return add(g,m)};
  const end=k=>[k.d+k.rows*k.dp,k.y?k.y(k.rows):k.h+k.rows*k.rise];
  /* the concrete shell of an upper deck: lip with whatever is mounted on it, parapet, underside, back wall, and a raking wall closing each end */
  const shell=(p,k,e,{lip,par,under,un,lh=1.3,ph=.85,back,bh=1.25,drop=7,ends=1})=>{const w=(pr,m)=>add(sweep(p,pr),m),h0=k.y?k.y(0):k.h;w([[k.d-.4,h0-lh],[k.d-.4,h0+.05]],lip);w([[k.d-.4,h0+.05],[k.d-.4,h0+ph]],par);w([[k.d-.4,h0+ph],[k.d-.15,h0+ph]],par);w([[k.d-.4,h0-lh],[e[0]+.6,un]],under);if(back)w([[e[0]+.6,e[1]+.1],[e[0]+.6,e[1]+bh],[e[0]+1,e[1]+bh],[e[0]+1,e[1]-drop]],back);
    if(ends)for(const t of[p[0],p[p.length-1]]){const L=[];for(let i=0;i<=6;i++){const f=i/6,d=k.d-.4+(e[0]+1.4-k.d)*f,[x,z]=pt(t,d);L.push([x,z,h0+(e[1]-h0)*f+1.0,Math.min(h0-lh+(un-h0+lh)*f,h0+(e[1]-h0)*f-1.6)])}sheet(L,back||par)}return w};
  // dark glass with lit rooms behind it, in bays
  const suites=(bay=4.7,lamp=.8)=>{const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),u=uv().x,b=fract(u.div(bay)),k=rand(vec2(floor(u.div(bay)),floor(positionLocal.y.div(3)))),fr=step(.03,b).mul(step(.02,fract(u.div(bay/3))));m.colorNode=mix(vec3(.10,.105,.11),mix(vec3(.012,.015,.019),vec3(.030,.036,.043),k),fr);m.emissiveNode=vec3(.9,.64,.36).mul(fr).mul(k.mul(.5).add(.12)).mul(U.lamp).mul(lamp);m.roughnessNode=float(.32);amb(m);m.emissiveNode=m.emissiveNode.add(glassy(.11).mul(fr));return m};
  // a printed panel. f draws it, glow lights it up at night
  const print=(w,h,f,{glow=.35,r=.6}={})=>{const t=canvas(w,h,f),m=new T.MeshStandardNodeMaterial({side:T.DoubleSide});m.colorNode=texture(t).rgb.mul(.72);m.roughnessNode=float(r);amb(m);m.emissiveNode=m.emissiveNode.add(texture(t).rgb.mul(U.lamp).mul(glow));return m};
  const plane=(w,h,x,y,z,m,ry=0,rx=0)=>{const o=add(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.order='YXZ';o.rotation.y=ry;o.rotation.x=rx;return o};
  // many copies of one box. L: [x,y,z,turn,sx,sy,sz]
  const many=(g,m,L)=>{const im=new T.InstancedMesh(g,m,L.length),o=new T.Object3D();L.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);o.rotation.order='YXZ';o.rotation.set(0,a[3]||0,a[7]||0);o.scale.set(a[4]??1,a[5]??1,a[6]??1);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.computeBoundingSphere();S.add(im);return im};
  const unit=new T.BoxGeometry(1,1,1);
  /* the ways in from the concourse: a dark mouth with a pale kerb over it, set into the seats at section edges */
  const mouths=(path,k,list,dark,rim,w=2.3,dep=4)=>{const A=[],B=[];for(const[n,r]of list){const p=path.at((n+.5)*12.4+1.9/path.A*12.4),d=k.d+r*k.dp,[x,z]=pt(p,d+dep/2),h=k.y?k.y(r):k.h+r*k.rise,ry=Math.atan2(p.fx,p.fz);A.push([x,h+.35,z,ry,w,1.7,dep]);const[bx,bz]=pt(p,d+dep);B.push([bx,h+1.6,bz,ry,w+.5,1.1,.3])}many(unit,dark,A);many(unit,rim,B)};
  let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
  /* ground with streets and lawns, and trees that keep clear of anything built */
  const ground=(gr,r0=70,o={})=>{const g=new T.RingGeometry(r0,430,64,3);g.rotateX(-Math.PI/2);const m=new T.MeshStandardNodeMaterial(),p=positionWorld.sub(vec3(0,0,U.sz)),n=texture(tx.noise,p.xz.div(160)).r,n2=texture(tx.noise,p.xz.div(31)).g,lot=step(o.lot??.56,n),gx=max(step(abs(fract(p.x.div(118)).sub(.5)).mul(118),4.5),step(abs(fract(p.z.div(134)).sub(.5)).mul(134),4.5)),near=smoothstep(o.plaza??150,(o.plaza??150)-4,max(abs(p.x),abs(p.z).mul(.95)));m.colorNode=mix(mix(mix(vec3(...gr),vec3(.21,.205,.19),lot),vec3(.12,.12,.125),gx),vec3(.27,.255,.23),near).mul(n2.mul(.5).add(.72));m.roughnessNode=float(.95);amb(m);const e=add(g,m);e.position.y=-.25};
  const trees=(N,spots,clear,o={})=>{const tg=new T.IcosahedronGeometry(1,q.ao?3:2),tm=new T.MeshStandardNodeMaterial({side:T.DoubleSide});{const a=tg.attributes.position,b=tg.attributes.normal;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=1+.15*Math.sin(x*4+y*3)+.12*Math.sin(z*5-y*4+1)+.09*Math.sin(x*9-z*7);a.setXYZ(i,x*k,y*k*.92,z*k);b.setXYZ(i,x,y,z)}}
    {const p=positionWorld,n=texture(tx.noise,p.xy.add(p.z.mul(.7)).div(5.3)).r,n2=texture(tx.noise,p.zy.add(p.x.mul(.6)).div(1.7)).g,lf=n.mul(.45).add(n2.mul(.55)),up=normalWorldGeometry.y.mul(.5).add(.5),edge=abs(dot(normalize(cameraPosition.sub(p)),normalWorldGeometry));tm.colorNode=mix(vec3(...(o.a||[.040,.066,.020])),vec3(...(o.b||[.105,.135,.036])),hash(instanceIndex)).mul(smoothstep(.25,.72,lf).mul(1.15).add(.22)).mul(up.mul(.75).add(.35));tm.maskNode=lf.greaterThan(smoothstep(.75,.0,edge).mul(.70))}tm.roughnessNode=float(.95);amb(tm);
    const L=[];for(const[x,z,s]of spots){const k=s||6;L.push([x,k*.85,z,rn()*6,k,k*(.8+rn()*.3),k])}while(L.length<N){let r,a,x,z,t=0;do{a=rn()*6.283;r=138+Math.pow(rn(),.75)*270;x=Math.cos(a)*r;z=Math.sin(a)*r}while(clear(x,z)&&t++<60);const s=4+rn()*4.5+(r>300?2:0);L.push([x,s*.85,z,rn()*6,s,s*(.9+rn()*.35),s])}many(tg,tm,L)};
  return{box,bbox,sheet,end,shell,suites,print,plane,many,unit,mouths,ground,trees,rn}};
