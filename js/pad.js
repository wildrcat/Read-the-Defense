// Game controllers. Laid out the way Madden does it, for anything the browser calls a standard pad: Xbox, PlayStation, Backbone and the rest.
// Menus are walked with the stick or the d-pad. On the field every button goes to the game, which says what it means right then.
const A=0,B=1,X=2,Y=3,LB=4,RB=5,LT=6,RT=7,VIEW=8,MENU=9,L3=10,R3=11,UP=12,DOWN=13,LEFT=14,RIGHT=15;
export const BTN={A,B,X,Y,LB,RB,LT,RT,VIEW,MENU,L3,R3,UP,DOWN,LEFT,RIGHT};
export const PAD={on:false,ps:false,blocked:false,name:'',lx:0,ly:0,rx:0,ry:0,lt:0,rt:0,down:[],game:null,
  glyph(b){return PAD.ps?['\u2715','\u25CB','\u25A1','\u25B3','L1','R1','L2','R2'][b]:['A','B','X','Y','LB','RB','LT','RT'][b]},
  // a knock in the hands. Not every browser can
  rumble(s,w,ms){if(!PAD.on)return;try{const g=pick();g?.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:Math.min(1,s),weakMagnitude:Math.min(1,w)})?.catch?.(()=>{})}catch(e){}}};
const $=i=>document.getElementById(i),body=document.body,vis=e=>e&&!e.hidden&&!e.disabled&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
let id=-1;const pads=()=>{try{return[...navigator.getGamepads()].filter(Boolean)}catch(e){PAD.blocked=true;return[]}};
try{const p=document.permissionsPolicy||document.featurePolicy;if(!navigator.getGamepads||p&&p.allowsFeature&&!p.allowsFeature('gamepad'))PAD.blocked=true}catch(e){}
const pick=()=>{const L=pads();return L.find(g=>g.index===id)||L[0]};
const stick=(x,y,d=.15)=>{const m=Math.hypot(x,y);if(m<d)return[0,0];const k=Math.min(1,(m-d)/(.96-d))/m;return[x*k,y*k]};
function wake(g){if(PAD.on&&PAD.name===g.id)return;if(!PAD.on)fresh=1;PAD.on=true;PAD.name=g.id;id=g.index;PAD.ps=/054c|dualsense|dualshock|playstation|wireless controller/i.test(g.id)&&!/xbox/i.test(g.id);body.classList.add('pad');const s=body.style;for(const[k,b]of[['a',A],['b',B],['x',X],['y',Y]])s.setProperty('--g'+k,'"'+PAD.glyph(b)+'"');PAD.game?.changed?.()}
function sleep(){if(!PAD.on)return;PAD.on=false;PAD.lx=PAD.ly=PAD.rx=PAD.ry=0;body.classList.remove('pad');focus(null);PAD.game?.changed?.()}
addEventListener('pointerdown',e=>{if(e.isTrusted&&e.pointerType!=='mouse')sleep()},true);
addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===id){id=-1;sleep();PAD.game?.lost?.()}});
/* ---------- menus ---------- */
let cur=null,at=null;
function focus(e){if(cur===e&&(!e||e.classList.contains('pf')))return;cur?.classList.remove('pf');cur=e;if(e){e.classList.add('pf');e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect();at=[r.left+r.width/2,r.top+r.height/2]}}
const menu=()=>{for(const i of['ct','set','lib','rv','fr','over','cr','pick','ps'])if(vis($(i))&&!(i==='over'&&!$('load').hidden))return $(i);if(vis($('les'))&&$('les').querySelector('button.go'))return $('les');return null};
const things=m=>[...m.querySelectorAll(m.id==='ps'?'.pc_:not(.lk)':'button,input:not([type=file]),a[href],[role=button]')].filter(vis);
function settle(m){const L=things(m);if(cur&&L.includes(cur))return L;let e=null;if(at&&cur&&m.contains(cur)===false&&cur.isConnected===false){let d=1e9;for(const q of L){const r=q.getBoundingClientRect(),k=Math.hypot(r.left+r.width/2-at[0],r.top+r.height/2-at[1]);if(k<d){d=k;e=q}}if(d>140)e=null}focus(e||(m.id==='ps'?L[0]:L.find(q=>q.classList.contains('go')))||L[0]||null);return L}
function step(m,dx,dy){const L=settle(m);if(!cur)return;if(cur.type==='range'&&dx){cur.value=+cur.value+dx*(+cur.max-+cur.min)/40;cur.dispatchEvent(new Event('input',{bubbles:true}));return}
  const r=cur.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let b=null,bd=1e9;for(const e of L){if(e===cur)continue;const q=e.getBoundingClientRect(),x=q.left+q.width/2-cx,y=q.top+q.height/2-cy,f=x*dx+y*dy;
    // gaps between edges, so a wide button straight below counts as straight below
    const gx=Math.max(0,q.left-r.right,r.left-q.right),gy=Math.max(0,q.top-r.bottom,r.top-q.bottom);if(f<=4||(dx?gx:gy)<=0&&Math.abs(dx?x:y)<8)continue;if(dy&&gy<=0||dx&&gx<=0&&q.width<r.width*3)continue;const d=(dx?gx+gy*3.2+Math.abs(y)*.25:gy+gx*2.2+Math.abs(x)*.12);if(d<bd){bd=d;b=e}}if(b)focus(b)}
const click=e=>{if(!e)return;if(e.type==='range')return;e.click()};
const back=m=>{const f={set:'sr',lib:'lbx',rv:'rvx',fr:'frx',ps:'pcl'}[m.id];if(f){if(vis($(f)))click($(f));return}const L=things(m),e=L.find(q=>/^(back|close|cancel|done|not now|skip)\b/i.test((q.getAttribute('aria-label')||q.textContent).trim()));if(e)click(e)};
function press(m,b){if(!m)return false;
  if(m.id==='ps'){const T=[...$('pt').children].filter(vis),i=T.findIndex(e=>e.getAttribute('aria-selected')==='true');if(b===LB||b===RB){const e=T[(i+(b===RB?1:-1)+T.length)%T.length];click(e);focus(null);settle(m);return true}if(b===Y){click(vis($('pk_'))?$('pk_'):null);return true}if(b===VIEW){click(vis($('pto'))?$('pto'):null);return true}if(b===DOWN)return true}
  if(m.id==='set'&&(b===LB||b===RB)){const T=[...$('sn').children],i=T.findIndex(e=>e.getAttribute('aria-selected')==='true');click(T[(i+(b===RB?1:-1)+T.length)%T.length]);focus(null);settle(m);return true}
  if(m.id==='rv'){const T=[...$('rvc').children],i=T.findIndex(e=>e.getAttribute('aria-checked')==='true');if(b===LB||b===RB){click(T[(i+(b===RB?1:-1)+T.length)%T.length]);return true}if(b===X){click($('rvq'));return true}if(b===Y){click($('rvk'));return true}}
  if(b===A){settle(m);const e=cur;click(e);return true}if(b===B||b===MENU&&m.id==='set'){back(m);return true}
  const d={[UP]:[0,-1],[DOWN]:[0,1],[LEFT]:[-1,0],[RIGHT]:[1,0]}[b];if(d){step(m,...d);return true}return b!==MENU}
/* the keyboard walks the same menus */
export const menuOn=()=>!!menu();
export function nav(b){const m=menu();if(!m)return false;if(m!==lastM){lastM=m;focus(null)}if(!cur&&b!==A&&b!==B&&b!==LB&&b!==RB){settle(m);return true}press(m,b);return true}
addEventListener('pointerdown',()=>{if(!PAD.on)focus(null)},true);
/* ---------- reading the pad ---------- */
let fresh=0,held=[],rep=0,rdir=-1,last=0,lastM=null;const FIELD_NAV=[UP,DOWN,LEFT,RIGHT];
export function poll(now=performance.now()){const dt=Math.min(.05,(now-last)/1000);last=now;let g=null;
  // whichever pad was touched last is the one that counts
  for(const q of pads()){if(q.buttons.some(b=>b.pressed)||q.axes.slice(0,4).some(a=>Math.abs(a)>.5)){if(q.index!==id&&!q.buttons.some(b=>b.pressed)&&PAD.on)continue;id=q.index;wake(q)}}
  g=pick();if(!g||!PAD.on)return;const v=i=>g.buttons[i]?.value||(g.buttons[i]?.pressed?1:0);[PAD.lx,PAD.ly]=stick(g.axes[0]||0,-(g.axes[1]||0));[PAD.rx,PAD.ry]=stick(g.axes[2]||0,-(g.axes[3]||0),.12);PAD.lt=v(LT);PAD.rt=v(RT);
  const m=menu(),D=[];for(let i=0;i<16;i++)D[i]=i===LT||i===RT?v(i)>.4:!!g.buttons[i]?.pressed;PAD.down=D;if(m!==lastM){lastM=m;focus(null)}
  // the press that wakes the pad only shows where you are
  if(fresh){fresh=0;held=D;if(m)settle(m);return}
  if(m){settle(m);for(let i=0;i<16;i++)if(D[i]&&!held[i]&&!(m.id==='rv'&&FIELD_NAV.includes(i)&&PAD.game?.press(i,m)))if(!press(m,i))PAD.game?.press(i,m);
    // the left stick walks the menu too, and both repeat while held
    let q=-1;if(Math.max(Math.abs(PAD.lx),Math.abs(PAD.ly))>.55&&m.id!=='rv')q=Math.abs(PAD.lx)>Math.abs(PAD.ly)?PAD.lx>0?RIGHT:LEFT:PAD.ly>0?UP:DOWN;const s=q;if(q<0)q=FIELD_NAV.find(i=>D[i])??-1;
    if(q!==rdir){rdir=q;rep=.36;if(s>=0)press(m,q)}else if(q>=0&&(rep-=dt)<0){rep=.11;press(m,q)}
    PAD.game?.tick?.(dt,m)}
  else{rdir=-1;for(let i=0;i<16;i++){if(D[i]&&!held[i])PAD.game?.press(i,null);else if(!D[i]&&held[i])PAD.game?.release(i)}PAD.game?.tick?.(dt,null)}
  held=D}
const loop=t=>{poll(t);requestAnimationFrame(loop)};requestAnimationFrame(loop);window.__pad=PAD;PAD.poll=poll;
