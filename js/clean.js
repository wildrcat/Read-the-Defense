// Phone graphics chips do not agree on what to do with an invalid number: some pass it straight through min, max and clamp.
// One such pixel is enough for the glow to turn the whole picture black for a frame. So the bits themselves are checked, which no compiler can optimise away.
import {Fn,floatBitsToUint,uint,select,vec4,vec3,float,min,max} from 'three/tsl';
const INF=uint(0x7f800000),odd=x=>floatBitsToUint(x).bitAnd(INF).equal(INF);
export const clean4=Fn(([c])=>{const v=vec4(c).toVar(),bad=odd(v.x).or(odd(v.y)).or(odd(v.z)).or(odd(v.w));return select(bad,vec4(0),vec4(min(max(v.rgb,vec3(0)),vec3(90)),min(max(v.a,float(0)),float(90))))});
export const clean3=Fn(([c])=>{const v=vec3(c).toVar(),bad=odd(v.x).or(odd(v.y)).or(odd(v.z));return select(bad,vec3(0),min(max(v,vec3(0)),vec3(90)))});
export const clean1=Fn(([c])=>{const v=float(c).toVar();return select(odd(v),float(0),v)});
