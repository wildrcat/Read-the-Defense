// Career mode: everything that lasts longer than one game. No drawing here and nothing that needs a browser, so whole careers can be played out in a test.
import {TEAM,OPP,PLAYS,RUNS,fam} from './sim.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[Math.random()*a.length|0],rnd=(a,b)=>a+Math.random()*(b-a);
export const YEARS=['Freshman','Sophomore','Junior','Senior'],WKS=6;
/* pr: how big the job is, 1 to 5. A bigger school plays harder teams, starts you with less trust, and counts for more at the end */
export const SCHOOLS={
 prairie:{n:'Prairie',pr:1,rival:'Red Mesa',coach:'Coach Harlan',css:'#8f1a1c',seats:'80,126',trust:40,d:'A patient coach who lets young quarterbacks learn.'},
 flatiron:{n:'Flatiron',pr:1,rival:'Fort Dane',coach:'Coach Lindqvist',css:'#77591c',seats:'50,183',trust:42,d:'Small, loud and a mile high, under the mountains.'},
 brazos:{n:'Brazos',pr:2,rival:'Capital',coach:'Coach Ruiz',css:'#a64b00',seats:'100,119',trust:34,d:'Bigger crowd, tougher games, less patience.'},
 highland:{n:'Highland',pr:3,rival:'Cedarvale',coach:'Coach Whitlock',css:'#b85503',seats:'101,915',trust:34,d:'They expect to be in the playoff.'},
 bayou:{n:'Bayou',pr:4,rival:'Bayline',coach:'Coach Batiste',css:'#5b2589',seats:'102,321',trust:32,d:'Night games, loud crowds and no excuses.'},
 summit:{n:'Summit',pr:5,rival:'Stone Creek',coach:'Coach Okafor',css:'#6b1528',seats:'102,803',trust:30,d:'The biggest job there is.'}};
export const STYLES={arm:{n:'Gunslinger',d:'Big arm. Throws it past people.',sk:{arm:3,acc:1,poise:1,speed:1}},head:{n:'Field general',d:'Accurate, and calm when it gets crowded.',sk:{arm:1,acc:2,poise:2,speed:1}},legs:{n:'Scrambler',d:'If nobody is open, he is gone.',sk:{arm:1,acc:1,poise:1,speed:3}}};
export const SKILLS={arm:{n:'Arm',d:'Faster throws, truer deep balls'},acc:{n:'Accuracy',d:'Every pass lands closer to where you aimed'},poise:{n:'Poise',d:'Steadier under pressure, and the pocket holds longer'},speed:{n:'Speed',d:'Faster on the run, and your cuts fool more tacklers'}};
export const TRAITS={quick:{n:'Quick release',d:'Defenders see your throw later'},ice:{n:'Ice in the veins',d:'Slower kick marker, truer throws in the fourth quarter'},mud:{n:'Mudder',d:'Rain and snow cost you half as much'},film:{n:'Film study',d:'On third down you are told if a blitz is coming'},fake:{n:'Sells the fake',d:'Linebackers bite longer on play action'},hands:{n:'Trusted hands',d:'Receivers come down with more diving catches'},slip:{n:'Slippery',d:'You can juke again sooner'},cmd:{n:'Full command',d:'Two more audibles on every play'},eyes:{n:'Cold eyes',d:'Zone defenders read your eyes less'}};
/* what those mean on the field. 1 is what everybody has in a quick game */
export function me(c){const k=c.sk,h=t=>c.tr.includes(t);return{ball:.925+.027*k.arm,deep:1.38-.13*k.arm,sg:1.22-.08*k.acc,heat:1.27-.10*k.poise,pocket:-.12+.055*k.poise,run:.915+.031*k.speed,juke:.86+.06*k.speed,wet:h('mud')?.5:1,see:h('quick')?.055:0,ice:h('ice')?.78:1,late:h('ice')?.86:1,bite:h('fake')?1.35:1,dive:h('hands')?.16:0,cool:h('slip')?1.05:1.45,aud:h('cmd')?2:0,gaze:h('eyes')?.55:1,film:h('film')}}

/* ---- the playbook opens up as the coach trusts you. A play you have earned is yours for good, wherever you go */
const RN={0:0,2:0,3:0,6:0,9:0,12:40,1:44,10:48,5:51,7:54,11:58,4:62,8:66,13:70,14:75},P0=new Set([0,1,2,3,4,5,6,8,9,12,14,15,20,23,25,29,31,36,45,53,58]),PN={};
{const by=[1,2,3].map(d=>PLAYS.map((p,i)=>i).filter(i=>PLAYS[i].d===d&&!P0.has(i))),L=[];for(let k=0;by.some(a=>a.length);k++){const a=by[[1,2,1,2,0][k%5]];if(a.length)L.push(a.shift());else for(const b of by)if(b.length){L.push(b.shift());break}}L.forEach((i,k)=>PN[i]=42+Math.round(k/(L.length-1)*56))}
export const need=(t,i)=>t==='run'?RN[i]||0:PN[i]||0;
export const TOTAL=PLAYS.length+RUNS.length;
export const known=b=>PLAYS.filter((p,i)=>need('pass',i)<=b).length+RUNS.filter((p,i)=>need('run',i)<=b).length;
export const nextPlays=b=>{const a=[...PLAYS.map((p,i)=>[need('pass',i),p.n]),...RUNS.map((p,i)=>[need('run',i),p.n])].filter(x=>x[0]>b).sort((x,y)=>x[0]-y[0]);return a.length?{at:a[0][0],n:a.filter(x=>x[0]<=a[0][0]).map(x=>x[1])}:null};
export const between=(a,b)=>[...PLAYS.map((p,i)=>[need('pass',i),p.n]),...RUNS.map((p,i)=>[need('run',i),p.n])].filter(x=>x[0]>a&&x[0]<=b).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);

/* ---- goals. k is how long the game is, 1 for two minute quarters. at: how far along you are. end: only settled when the game is */
const up=(a,k)=>Math.max(1,Math.round(a*k)),s_=(n,w)=>n+' '+w+(n===1?'':'s');
export const GOALS={
 noint:{f:k=>k>2?1:0,t:n=>n?'Throw no more than one interception':'Throw no interceptions',end:1,ok:(s,n)=>s.int<=(n||0)&&s.att>=4,bad:(s,n)=>s.int>(n||0)},
 comp:{t:()=>'Complete 60 percent of your throws',end:1,ok:s=>s.att>=6&&s.cmp/s.att>=.6},
 yds:{f:k=>Math.round(8.5*k**.85)*10,t:n=>`Pass for ${n} yards`,at:s=>s.yds},
 tds:{f:k=>up(1,k**.9),t:n=>'Throw '+(n===1?'a touchdown':n+' touchdowns'),at:s=>s.td},
 blitz:{f:k=>up(2,k**.6),t:n=>n===1?'Beat the blitz for 8 yards or more':`Beat the blitz ${n} times, 8 yards or more`,at:s=>s.bz,w:x=>x.tm.rush>=4?3:1},
 big:{f:k=>up(1,k**.7),t:n=>n===1?'Hit a 20 yard pass':`Hit ${n} passes of 20 yards or more`,at:s=>s.big,w:x=>x.tm.cov<=2?3:1},
 third:{f:k=>up(1.6,k**.8),t:n=>n===1?'Convert a third or fourth down':`Convert ${n} third or fourth downs`,at:s=>s.d3},
 sack:{f:k=>up(1,k),t:n=>`Take no more than ${s_(n,'sack')}`,end:1,ok:(s,n)=>s.sk<=n,bad:(s,n)=>s.sk>n,w:x=>x.tm.rush>=4?3:1},
 legs:{f:k=>Math.round(10*k**.7/5)*5,t:n=>`Run for ${n} yards yourself`,at:s=>s.my,w:x=>x.c.sk.speed>=2?2:.5},
 ground:{f:k=>Math.round(25*k**.85/5)*5,t:n=>`Gain ${n} yards on the ground as a team`,at:s=>s.rush,w:x=>x.tm.run<=2?3:x.bad?2:1},
 share:{f:k=>k>1.3?5:4,t:n=>`Complete a pass to ${n} different players`,at:s=>s.who.length},
 open:{t:()=>'Score on your first drive',end:1,ok:s=>s.open>0,bad:s=>s.open===0,full:1},
 half:{t:()=>'Be ahead or tied at halftime',end:1,ok:s=>s.half!=null&&s.half>=0,bad:s=>s.half!=null&&s.half<0,full:1},
 fake:{f:()=>1,t:()=>'Hit a play action pass for 15 yards',at:s=>s.pa},
 broke:{f:k=>up(3,k**.7),t:n=>`Break or dodge ${n} tackles`,at:s=>s.brk},
 hold:{f:k=>Math.round(17+(k-1)*8),t:n=>`Win without needing more than ${n} points from the defense`,end:1,ok:(s,n)=>s.win&&s.them<=n,w:()=>0},
 streak:{f:k=>k>1.3?6:5,t:n=>`Complete ${n} passes in a row`,at:s=>s.best},
 clean:{f:k=>k>2?1:0,t:n=>n?'No more than one turnover':'Hold on to the ball: no turnovers',end:1,ok:(s,n)=>s.int+s.fum<=(n||0),bad:(s,n)=>s.int+s.fum>(n||0),w:x=>x.bad?4:.6}};
export const goalText=g=>GOALS[g.id].t(g.n);
/* 1 done, -1 missed, 0 still open */
export function goalState(g,s,over){const G=GOALS[g.id];if(G.at)return G.at(s)>=g.n?1:over?-1:0;if(G.bad&&G.bad(s,g.n))return-1;return over?(G.ok(s,g.n)?1:-1):G.id==='open'&&s.open>0?1:0}
export const goalNow=(g,s)=>{const G=GOALS[g.id];return G.at?Math.min(g.n,Math.max(0,G.at(s)))+' of '+g.n:''};
/* how much football is in a game of this length, counted in snaps. A two minute quarter is 1 */
const lenK=c=>({120:1,180:1.15,300:1.6,600:2.2,900:2.6})[c.ql]||1;
function goalsFor(c,g,n=3){const k=lenK(c)*(g.st?.5:1)*(1+.12*c.yr),x={c,tm:g.tm,bad:['storm','snow','fog'].includes(g.wx)},out=[],last=c.lastG||[];const W=Object.keys(GOALS).filter(id=>!(GOALS[id].full&&g.st)).map(id=>({id,w:(GOALS[id].w?GOALS[id].w(x):1)*(last.includes(id)?.25:1)}));
  while(out.length<n){let t=W.reduce((a,b)=>a+b.w,0),r=Math.random()*t,o=W[0];for(o of W){r-=o.w;if(r<=0)break}if(!(o.w>0))continue;o.w=0;if(o.id==='noint')W.find(q=>q.id==='clean').w=0;if(o.id==='clean')W.find(q=>q.id==='noint').w=0;out.push({id:o.id,n:GOALS[o.id].f?GOALS[o.id].f(k):0})}
  c.lastG=out.map(o=>o.id);return out}

/* ---- keeping count during a game */
export const stats=()=>({att:0,cmp:0,yds:0,td:0,int:0,sk:0,rush:0,us:0,them:0,win:false,bz:0,big:0,d3:0,my:0,who:[],open:null,half:null,pa:0,brk:0,cur:0,best:0,fum:0,long:0,rtd:0,dn:1});
export function track(s,e,S){const G=S.G,P=S.P;if(!G)return;if(e==='snap'){s.dn=G.down;return}if(e==='them'){if(s.open===null)s.open=G.us;return}if(e==='half'){s.half=G.us-G.them;return}
  if(e!=='end'||P.kind==='flag')return;const kd=P.kind,y=P.gain||0,mine=P.scr||P.run&&P.run.qb&&!P.ho,pass=(kd==='catch'||kd==='td')&&!mine&&!P.ho;
  Object.assign(s,{att:G.att,cmp:G.cmp,yds:G.yds,td:G.td,int:G.int,sk:G.sk,rush:G.rush});
  if(pass){s.cur++;s.best=Math.max(s.best,s.cur);if(P.car&&!s.who.includes(P.car.i))s.who.push(P.car.i);if(y>=20)s.big++;if(y>=8&&fam(P.cov).includes('b'))s.bz++;if(P.pa&&y>=15)s.pa++}else if(['inc','tip','pick'].includes(kd))s.cur=0;
  if(mine&&(kd==='rush'||kd==='td'||kd==='catch'))s.my+=y;if(kd==='td'&&(P.scr||P.ho||mine))s.rtd++;if((pass||mine||P.ho)&&y>s.long)s.long=y;
  if(P.lvUp&&s.dn>=3&&kd!=='fum')s.d3++;if(kd==='fum'&&P.lost)s.fum++;s.brk+=(P.broke||0)+(P.jukes||0)}
export const rating=s=>{if(!s.att)return 0;const c=v=>clamp(v,0,2.375);return(c((s.cmp/s.att-.3)*5)+c((s.yds/s.att-3)*.25)+c(s.td/s.att*20)+c(2.375-s.int/s.att*25))/6*100};

/* ---- a season */
const WX=[['day','gold','day','clear'],['gold','day','dusk','clear'],['clear','storm','day','dusk'],['dusk','clear','storm','gold'],['fog','clear','storm','gold'],['snow','clear','dusk','snow'],['snow','clear','fog'],['gold']];
const strong=t=>t.rush+t.cov+t.run+t.tack+t.off;
function game(c,o,wk,kind){const S_=SCHOOLS[c.sch],b=TEAM[o],tm={};for(const k in b)tm[k]=clamp(b[k]+(Math.random()<.2?pick([-1,1]):0),1,5);
  const lv=c.yr*1.9+wk*.35+(S_.pr-1)*.45+(kind==='title'?2.2:kind==='semi'?1.4:kind==='rival'?.6:0);
  return{o,wk:wk+1,kind,tm,lv:+lv.toFixed(2),home:kind==='title'?1:kind==='semi'?(c.w>=5?1:0):(wk+c.yr)%2?0:1,wx:pick(WX[Math.min(wk,7)]),r:null}}
export function newSeason(c){const riv=SCHOOLS[c.sch].rival,L=OPP.filter(o=>o!==riv).map(o=>[strong(TEAM[o])+Math.random()*7,o]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),n=Math.min(4,c.yr),o=[0,1,2,3,4].map(i=>L[Math.min(L.length-1,Math.round(i*1.3)+Math.min(n,2))]),S=[...new Set(o)];for(const q of L)if(S.length<5&&!S.includes(q))S.push(q);
  Object.assign(c,{wk:0,w:0,l:0,sn:zero(),phase:'week',mod:{}});c.sched=S.slice(0,5).map((q,i)=>game(c,q,i,'reg'));c.sched.push(game(c,riv,5,'rival'));roads(c);ready(c)}
/* road games are at the other five schools, in their stadiums. Everybody else, your rival included, comes to you. How strong the team is stays as close as it can to who was on the list */
export function roads(c){if(!c.q15){c.q15=1;if(c.ql===120)c.ql=900}const seen=new Set(c.sched.map(g=>g.at).filter(Boolean));for(const g of c.sched){if(g.r||g.at||g.home||c.live&&g===c.sched[c.wk])continue;if(g.kind==='rival'||g.kind==='title'){g.home=1;continue}
  const L=Object.keys(SCHOOLS).filter(k=>k!==c.sch&&!seen.has(k)).sort((a,b)=>Math.abs(strong(TEAM[SCHOOLS[a].n])-strong(TEAM[g.o]))-Math.abs(strong(TEAM[SCHOOLS[b].n])-strong(TEAM[g.o])));let z=c.yr*7+(g.wk||0)*13;for(const q of c.id)z=(z*31+q.charCodeAt(0))>>>0;const k=L[z%Math.min(2,L.length)];if(!k){g.home=1;continue}seen.add(k);g.at=k;g.o=SCHOOLS[k].n;g.tm={...TEAM[g.o]};if(k==='bayou'&&g.wx==='day')g.wx='clear'}return c}
/* another home stadium for a career that is already going. Whoever you were about to visit there, you now meet at the place you left, and the last game of the year is against the new rival */
export function move(c,k){const o=c.sch;if(!SCHOOLS[k]||k===o||c.live||c.done)return;c.sch=k;const L=c.sched.filter(g=>!g.r),set=(g,n)=>{g.o=n;g.tm={...TEAM[n]}};for(const g of L)if(g.at===k){g.at=o;set(g,SCHOOLS[o].n)}
  const R=L.find(g=>g.kind==='rival'),n=SCHOOLS[k].rival;if(R&&R.o!==n){const q=L.find(g=>g!==R&&g.o===n);if(q)set(q,R.o);set(R,n)}}
const zero=()=>({att:0,cmp:0,yds:0,td:0,int:0,rush:0,my:0,g:0,goals:0,rtd:0});
function ready(c){const g=c.sched[c.wk];if(!g)return;if(!g.goals)g.goals=goalsFor(c,g);story(c)}
export function create({name,sch,style,tough,ql}){const c={v:1,q15:1,id:Date.now().toString(36),name:(name||'').trim().slice(0,14)||'Rookie',sch,style,tough,ql,yr:0,trust:SCHOOLS[sch].trust,book:40,xp:0,picks:0,np:0,sk:{...STYLES[style].sk},tr:[],star:1,log:[],tot:zero(),best:{},tro:[],used:[],from:sch,wins:0,losses:0,rw:0,done:false,news:'',live:null};
  newSeason(c);const g=c.sched[0];
  // nobody plans to be a hero. The starter goes down, and you are next
  g.st={q:3,us:7,them:10,yl:35};g.home=1;g.wx='gold';g.lv=0;g.goals=[{id:'comp',n:0},{id:'tds',n:1}];c.ev={id:'first'};return c}
export const cur=c=>c.sched[c.wk]||null;
export const rank=c=>{const r=Math.round(27-SCHOOLS[c.sch].pr*1.6-c.w*3.6+c.l*4.2-(c.log.length&&c.log[c.log.length-1].end==='champ'?5:0));return r<1?1:r>25||c.w+c.l<2&&!c.log.length?0:r};
export const gameName=(c,g)=>g.kind==='title'?'National title game':g.kind==='semi'?'Playoff semifinal':g.kind==='rival'?'Rivalry week':'Week '+g.wk;
/* everything a game needs to know. short: only the fourth quarter */
export function spec(c,short){const g=cur(c),m=c.mod||{},tm={...g.tm};for(const k of['rush','cov','run','tack','off'])if(m[k])tm[k]=clamp(tm[k]+m[k],1,5);let st=g.st?{...g.st}:null,goals=[...g.goals,...(m.goal?[m.goal]:[])];
  if(c.trust<20&&!st&&!short)st={q:3,us:pick([0,3,3,7]),them:pick([10,10,13,14]),yl:25,bench:1};
  if(short){const e=(c.sk.arm+c.sk.acc+c.sk.poise+c.sk.speed)/20*3+(c.trust-40)*.02-(strong(tm)-15)*.22-g.lv*.12,d=clamp(Math.round(e*2-1.5+rnd(-7,7)),-9,6),b=pick([7,10,13,14,17,20]);let us=b+Math.max(0,d),th=b+Math.max(0,-d);const fix=v=>[1,2,4,5,8,11].includes(v)?v+({1:2,2:1,4:3,5:2,8:2,11:2})[v]:v;st={q:4,us:fix(us),them:fix(th),yl:pick([25,30,35,42]),short:1};goals=[]}
  return{opp:g.o,wk:g.wk,lv:Math.max(0,g.lv+(m.lv||0)),tm,home:g.home,at:g.at||null,wx:g.wx,kind:g.kind,start:st,goals,short:!!short,ql:c.ql,tough:c.tough,me:meNow(c),book:c.book}}
export const NEEDXP=170;
/* the game is over: what it was worth */
export function finish(c,sp,s){const g=cur(c),win=s.us>s.them,L=[],rt=rating(s),big=g.kind!=='reg',h=sp.short?.5:1,m=c.mod||{};s.win=win;let xp=0,tr=0;const add=(t,x,q)=>{x=Math.round(x*h);q=Math.round(q*h);xp+=x;tr+=q;L.push({t,x,q})};
  if(win)add(g.kind==='title'?'National champions':g.kind==='semi'?'Playoff win':g.kind==='rival'?'Beat '+g.o:g.st&&!sp.short?'Came off the bench and won it':'Win',g.kind==='title'?80:big||g.st?55:40,(g.kind==='title'?15:big?10:g.st?10:6)+(m.win||0));
  else add('Loss',15,(rt>=105&&s.int===0?-1:-5)-(m.loss||0));
  const goals=sp.goals.map(q=>({t:goalText(q),ok:goalState(q,s,true)===1}));for(const q of goals)if(q.ok){add(q.t,20,2);c.tot.goals++;c.sn.goals++}
  if(s.att>=6&&rt>=115)add('Passer rating of '+Math.round(rt),15,2);if(s.int)add(s_(s.int,'interception'),0,-Math.max(1,Math.round(2*s.int/Math.max(1,lenK(c)*.7))));
  const b0=c.book,t0=c.trust,x0=c.xp;c.trust=clamp(Math.round(c.trust+tr),0,100);c.book=Math.max(c.book,c.trust);c.xp+=xp;let got=0;while(c.xp>=NEEDXP){c.xp-=NEEDXP;c.picks++;got++}
  g.r=[s.us,s.them];c[win?'w':'l']++;c[win?'wins':'losses']++;if(win&&g.kind==='rival')c.rw++;for(const T of[c.tot,c.sn]){for(const k of['att','cmp','yds','td','int','rush','my','rtd'])T[k]+=s[k]||0;T.g++}
  const at=`${SCHOOLS[c.sch].n} ${win?'over':'against'} ${g.o}, ${YEARS[c.yr].toLowerCase()} year`,B=(k,v,x)=>{if(v>0&&(!c.best[k]||v>c.best[k].v))c.best[k]={v,x:at+(x||'')}};B('yds',s.yds);B('td',s.td+s.rtd);if(s.att>=8)B('rt',Math.round(rt));B('long',s.long);B('my',s.my);
  const out={win,L,goals,got,xp,xp0:x0,trust0:t0,trust:c.trust,plays:between(b0,c.book),rt,s:{us:s.us,them:s.them,att:s.att,cmp:s.cmp,yds:s.yds,td:s.td,int:s.int},o:g.o,kind:g.kind,title:gameName(c,g)};
  c.news=headline(c,g,s,win,rt);c.lastR={win,rt,int:s.int,o:g.o,close:Math.abs(s.us-s.them)<=4,yds:s.yds,late:sp.short};c.mod={};c.live=null;c.wk++;
  if(g.kind==='title'){c.end=win?'champ':'final';season(c)}else if(g.kind==='semi'){if(win)c.sched.push(playoff(c,'title'));else{c.end='semi';season(c)}}else if(c.wk>=WKS){if(c.w>=4){c.sched.push(playoff(c,'semi'));for(const g of c.sched)if(g.r)delete g.at;roads(c)}else{c.end='out';season(c)}}
  if(c.phase==='week')ready(c);out.over=c.phase!=='week';return out}
function playoff(c,k){const used=c.sched.map(g=>g.o),L=OPP.filter(o=>!used.includes(o)||k==='title').filter(o=>o!==used[used.length-1]).sort((a,b)=>strong(TEAM[b])-strong(TEAM[a]));const g=game(c,L[Math.random()*Math.min(3,L.length)|0],k==='title'?7:6,k);if(k==='title')g.wx=pick(['gold','clear','day']);return g}
const T_=(c,n)=>c.tro.push({n,y:c.yr,s:SCHOOLS[c.sch].n});
/* the season is done: trophies, and who is calling */
function season(c){const n=c.sn,rt=rating(n),k=lenK(c),aw=[],pr=SCHOOLS[c.sch].pr;if(c.end==='champ')aw.push('National champion');if(c.sched[5]?.r&&c.sched[5].r[0]>c.sched[5].r[1])aw.push('Rivalry trophy');
  const td=(n.td+n.rtd)/Math.max(1,n.g)/k**.8;if(c.w>=5&&rt>=100&&td>=1.5)aw.push('Player of the year');else if(c.w>=4&&rt>=85)aw.push('All-conference');if(c.yr===0&&c.w>=4&&rt>=80)aw.push('Freshman of the year');for(const a of aw)T_(c,a);
  c.star=clamp(+(c.star+(c.w-2)*.30+(rt-78)*.008+({champ:.9,final:.55,semi:.3,out:0})[c.end]).toFixed(2),1,5);
  c.log.push({y:c.yr,s:c.sch,w:c.w,l:c.l,end:c.end,yds:n.yds,td:n.td+n.rtd,int:n.int,rt:Math.round(rt),aw});c.picks++;c.phase='recap';c.ev=null}
export const ENDS={champ:'Won the national title',final:'Lost the title game',semi:'Lost in the playoff',out:'Missed the playoff'};
export function offers(c){const p=SCHOOLS[c.sch].pr,top=Math.floor(c.star+.15);return Object.keys(SCHOOLS).filter(k=>k!==c.sch&&SCHOOLS[k].pr<=top&&SCHOOLS[k].pr>=p-1).sort((a,b)=>SCHOOLS[b].pr-SCHOOLS[a].pr).slice(0,2)}
export function toNext(c,sch){if(c.yr>=3){c.phase='done';c.done=true;c.legacy=legacy(c);return}const mv=sch&&sch!==c.sch;c.yr++;if(mv){c.sch=sch;c.trust=clamp(SCHOOLS[sch].trust+Math.round(c.star*2),25,48)}else c.trust=clamp(Math.round(c.trust*.75+12),30,85);newSeason(c);c.ev={id:mv?'moved':c.log[c.log.length-1].end==='champ'?'defend':'back'}}
export function legacy(c){const P=[];const a=(t,v)=>{if(v)P.push([t,Math.round(v)])},n=x=>c.tro.filter(t=>t.n===x).length,k=lenK(c);a(s_(c.wins,'win'),c.wins*12);a('Rivalry wins',c.rw*20);a('National titles',n('National champion')*160);a('Player of the year',n('Player of the year')*90);a('Other honors',(n('All-conference')+n('Freshman of the year'))*35);a('Playoff runs',c.log.filter(l=>l.end!=='out').length*30);a('Touchdowns',(c.tot.td+c.tot.rtd)*3/k**.8);a('Passing yards',c.tot.yds/45/k**.85);a('Goals met',c.tot.goals*3);
  const pr=c.log.reduce((x,l)=>x+SCHOOLS[l.s].pr,0)/Math.max(1,c.log.length),m=(1+.06*(pr-1))*[.8,1,1.25][Math.min(c.tough,c.easy??2)],b=P.reduce((x,p)=>x+p[1],0),v=Math.round(b*m);return{v,P,m:+m.toFixed(2),t:TIERS.filter(t=>v>=t[0]).pop()}}
export const TIERS=[[0,'A name in the program','You were there, and you got your shot.'],[260,'Letterman','They remember a few of those Saturdays.'],[480,'School legend','Kids there wear your number.'],[760,'Hall of fame','Your picture hangs in the tunnel.'],[1100,'The greatest of all time','Everybody who comes next gets compared to you.']];

/* ---- getting better: one card out of three */
/* at the top of everything there is nothing left to take */
export function cards(c){let z=0;for(const q of c.id)z=(z*31+q.charCodeAt(0))>>>0;z=(z+c.np*7919+13)>>>0;const r=()=>{z=(Math.imul(z^z>>>15,2246822519)+3266489917)>>>0;return z/4294967296};
  const S=Object.keys(SKILLS).filter(k=>c.sk[k]<5).map(k=>[r(),'s',k]).sort((a,b)=>a[0]-b[0]),T=Object.keys(TRAITS).filter(k=>!c.tr.includes(k)).map(k=>[r(),'t',k]).sort((a,b)=>a[0]-b[0]),o=[...S.slice(0,2),...T.slice(0,1)];for(const q of[...S.slice(2),...T.slice(1)])if(o.length<3)o.push(q);return o.map(q=>({k:q[1],id:q[2]}))}
export function take(c,q){if(!c.picks||!cards(c).some(x=>x.k===q.k&&x.id===q.id))return false;if(q.k==='s')c.sk[q.id]++;else c.tr.push(q.id);c.picks--;c.np++;return true}

/* ---- the story. Most weeks somebody wants a word. fx is what the answer does, and it is always shown */
const EV={
first:{who:'coach',t:'Our starter went down before the half. You are up. We are down three. Just play your game.',fix:1},
back:{who:'coach',t:'New year, same job. The defenses have a full season of film on you now. Expect them to be ready.',fix:1},
moved:{who:'coach',t:'Welcome to {s}. Nothing you did before counts in this building. Earn it.',fix:1},
defend:{who:'coach',t:'Everybody wants to beat the champions. You will get their best game every single week.',fix:1},
rival:{who:'press',t:'It is {r} week. A reporter asks what you think of them.',on:c=>cur(c).kind==='rival',a:[['"Great team. We respect them."',{trust:2},'Coach nods from the back of the room.'],['"They have never seen a quarterback like me."',{lv:1,win:8},'It is on their locker room wall by dinner.']]},
semi:{who:'mom',t:'I still have the ball your dad gave you when you were six. Whatever happens, call me after.',on:c=>cur(c).kind==='semi',a:[['"I will. Get here early."',{poise:1},'You sleep eight hours for the first time all month.'],['"Bring the ball."',{win:4},'It is in your locker on game day.']]},
title:{who:'coach',t:'One game left. I can keep it simple, or I can open the whole book. Your call.',on:c=>cur(c).kind==='title',a:[['Keep it simple',{lv:-.8},'Short list, everybody plays fast.'],['Open the book',{book:12},'He slides you a much thicker folder.']]},
drops:{who:'mate',n:'Dez, receiver',t:'I dropped two in practice today. Stay late and throw with me?',a:[['Stay late',{cov:-1},'By the end he is catching them one handed.'],['"Rest. You will be fine."',{poise:1},'You both needed the night off.']]},
film:{who:'mate',n:'Marcus, backup quarterback',t:'I found something on {o}. Their safety cheats when he blitzes. Want to go through it?',a:[['Watch it with him',{rush:-1},'Two hours later you can call their blitzes yourself.'],['"You run the scout team with it."',{trust:3},'Coach likes that you brought Marcus along.']]},
line:{who:'mate',n:'Big Lonnie, left tackle',t:'The line wants steaks. You are buying, right?',a:[['Buy the steaks',{rush:-1,xp:-10},'Five very large men now love you.'],['"Win first, then steaks."',{win:4},'They hold you to it.']]},
class:{who:'staff',n:'Academic office',t:'You have a paper due Friday and a walk through at the same time.',a:[['Write the paper',{trust:3},'Turned in with an hour to spare.'],['Go to the walk through',{run:-1},'You know exactly where every blocker will be.']]},
hype:{who:'press',t:'A national show wants you live tonight. Coach hates that show.',a:[['Do the interview',{xp:25,trust:-3},'Everybody knows your name now. Coach knows it too.'],['Turn it down',{trust:4},'Coach never mentions it. He noticed.']]},
fan:{who:'fan',n:'Theo, age 9',t:'I wrote my report on you. My teacher said pick somebody famous. Can you throw a long one this week?',a:[['"Watch for it."',{goal:{id:'big',n:1}},'You have an extra goal this week: a 20 yard pass.'],['Send him a signed ball',{xp:10},'His mom sends a picture. It is on his shelf already.']]},
sore:{who:'staff',n:'Trainer',t:'Your shoulder is tight. I can hold you out of practice for two days.',a:[['Rest it',{trust:-1,lv:-.5},'It feels brand new on Saturday.'],['Practice anyway',{trust:3,lv:.4},'Coach sees it. So does your shoulder.']]},
slump:{who:'coach',t:'You are pressing. I have seen it before. Simple reads this week, or do you want to throw your way out of it?',on:c=>c.lastR&&(c.lastR.int>=2||!c.lastR.win&&c.lastR.rt<70),a:[['Simple reads',{lv:-.8},'He cuts the plan in half.'],['Throw my way out',{goal:{id:'yds',n:0},win:4},'Extra goal this week: the passing yards.']]},
hot:{who:'coach',t:'You are playing like a senior. I want to put more on your plate.',on:c=>c.lastR&&c.lastR.win&&c.lastR.rt>=110,a:[['"Give me everything."',{book:6},'New pages in your playbook.'],['"Let us keep what works."',{trust:3},'Exactly what he wanted to hear.']]},
bench:{who:'coach',t:'I am starting Marcus on Saturday. Be ready. If it gets away from us, you are going in.',on:c=>c.trust<20,a:[['"I will be ready."',{trust:4},'You take every rep you can get.'],['"You are making a mistake."',{trust:-3,win:12},'The room goes quiet.']]},
weather:{who:'mate',n:'Owen, equipment',t:'The forecast for Saturday is ugly. Want me to set out wet balls all week?',on:c=>['storm','snow'].includes(cur(c).wx),a:[['Wet balls all week',{wet:1},'Your hands are wrecked, but you have a grip.'],['Work on the run game',{run:-1},'If it is a mud fight, you will win it on the ground.']]},
oldqb:{who:'mate',n:'Andre Pell, last starter here',t:'Eyes, kid. They were reading yours the whole game. Want an hour in the film room?',on:c=>c.lastR&&c.lastR.int>0,a:[['Take the hour',{cov:-1},'You had no idea you were doing that.'],['"I have got it figured out."',{xp:10},'He laughs. "So did I."']]},
kids:{who:'staff',n:'Community office',t:'The children\'s hospital asked if you could stop by before the game.',a:[['Go',{poise:1},'A girl in room four tells you to throw it farther. Yes, ma\'am.'],['Send signed jerseys, stay and prepare',{lv:-.4},'The nurses send pictures all week.']]},
streak:{who:'press',t:'You have won {w} straight this year. Do you ever think about running the table?',on:c=>c.w>=3&&c.l===0,a:[['"One at a time."',{trust:3},'The reporter sighs. Coach smiles.'],['"Every day."',{win:7,loss:4},'That will be the headline either way.']]},
loss:{who:'mom',t:'I watched it with the sound off. You looked tired. Are you eating?',on:c=>c.lastR&&!c.lastR.win,a:[['Call her back',{poise:1},'You talk for an hour, and none of it is football.'],['Text back a thumbs up',{lv:-.3},'You go right back to the film.']]},
speed:{who:'mate',n:'Coach Pike, strength staff',t:'Track team has an open lane tonight. Want to get faster or get stronger?',a:[['Run with the track team',{my:1},'Your legs feel light on Saturday.'],['Lift',{tack:-1},'Let them try to bring you down with one arm.']]},
scheme:{who:'coach',t:'{o} sits on the run on first down. I want to fake it and go over the top.',on:c=>cur(c).tm.run>=4,a:[['Work the play action',{goal:{id:'fake',n:1},cov:-1},'Extra goal this week: a 15 yard play action pass.'],['"Let us just run through them."',{run:-1},'The line loves you for saying it.']]}};
const fill=(c,t)=>{const g=cur(c)||{};return t.replaceAll('{s}',SCHOOLS[c.sch].n).replaceAll('{r}',SCHOOLS[c.sch].rival).replaceAll('{o}',g.o||'').replaceAll('{w}',c.w)};
function story(c){c.ev=null;const L=Object.keys(EV).filter(k=>EV[k].a&&!c.used.includes(k)&&(!EV[k].on||EV[k].on(c))),m=L.filter(k=>EV[k].on);let k=m.find(q=>['title','semi','rival','bench'].includes(q))||(m.length&&Math.random()<.75?pick(m):null)||(L.length&&Math.random()<.85?pick(L):null);if(!k)return;c.ev={id:k};c.used.push(k);if(c.used.length>11)c.used.shift()}
export function eventOf(c){const e=c.ev,E=e&&EV[e.id];if(!E)return null;const S_=SCHOOLS[c.sch];return{who:E.who==='coach'?S_.coach:E.who==='mom'?'Mom':E.who==='press'?'Press':E.n,t:fill(c,E.t),a:(E.a||[]).map(a=>({t:a[0],fx:fxText(a[1])})),picked:e.a??null,reply:e.a!=null?E.a[e.a][2]:'',fx:e.a!=null?fxText(E.a[e.a][1]):''}}
const sg=n=>(n>0?'+':'')+n;
export function fxText(f){const o=[];if(f.trust)o.push('Trust '+sg(f.trust));if(f.xp)o.push('Points '+sg(f.xp));if(f.win)o.push('Win: trust +'+f.win);if(f.loss)o.push('Lose: trust -'+f.loss);if(f.lv)o.push(f.lv>0?'Tougher defense':'Easier defense');if(f.rush)o.push('Weaker pass rush');if(f.cov)o.push('Looser coverage');if(f.run)o.push('Easier to run on them');if(f.tack)o.push('Worse tackling');if(f.goal)o.push('Extra goal');if(f.poise)o.push('Poise +1 this week');if(f.my)o.push('Speed +1 this week');if(f.wet)o.push('Better grip this week');if(f.book)o.push('More plays');return o.join(', ')}
export function answer(c,i){const e=c.ev,E=e&&EV[e.id];if(!E||!E.a||!E.a[i]||e.a!=null)return;const f=E.a[i][1],m=c.mod=c.mod||{};e.a=i;if(f.trust){c.trust=clamp(c.trust+f.trust,0,100);c.book=Math.max(c.book,c.trust)}if(f.xp){c.xp=Math.max(0,c.xp+f.xp);while(c.xp>=NEEDXP){c.xp-=NEEDXP;c.picks++}}if(f.book)c.book=Math.min(100,c.book+f.book);
  for(const k of['win','loss','lv','rush','cov','run','tack','poise','my','wet'])if(f[k])m[k]=(m[k]||0)+f[k];if(f.goal){const g={...f.goal},G=GOALS[g.id];if(!g.n&&G.f)g.n=G.f(lenK(c));if(!cur(c).goals.some(q=>q.id===g.id))m.goal=g;else m.win=(m.win||0)+4}}
/* this week's boosts go on top of who you are */
export function meNow(c){const m=c.mod||{},q=me({...c,sk:{...c.sk,poise:c.sk.poise+(m.poise||0),speed:c.sk.speed+(m.my||0)}});if(m.wet)q.wet*=.55;return q}
function headline(c,g,s,win,rt){const n=c.name,S_=SCHOOLS[c.sch].n,d=Math.abs(s.us-s.them),sc=Math.max(s.us,s.them)+' to '+Math.min(s.us,s.them);
  if(g.kind==='title')return win?`${n} and ${S_} are national champions, ${sc}`:`${S_} falls one win short, ${sc}`;if(g.st&&win)return`Who is ${n}? Backup leads ${S_} back to beat ${g.o}`;
  if(g.kind==='rival')return win?`${S_} owns the state: ${n} beats ${g.o} ${sc}`:`${g.o} gets the last word, ${sc}`;if(g.kind==='semi')return win?`${S_} is going to the title game`:`The run ends: ${g.o} ${sc}`;
  if(win&&d<=4)return pick([`${n} saves it late, ${S_} survives ${g.o} ${sc}`,`${S_} holds its breath and beats ${g.o} ${sc}`]);if(win&&rt>=120)return pick([`${n} picks ${g.o} apart, ${sc}`,`Nobody has an answer for ${n}`]);if(win)return pick([`${S_} takes care of ${g.o}, ${sc}`,`${n} does enough, ${S_} moves on`]);
  if(s.int>=2)return`${s.int} interceptions sink ${S_} against ${g.o}`;if(d<=4)return`${S_} comes up just short, ${sc}`;return pick([`${g.o} runs away from ${S_}, ${sc}`,`Long day for ${n} against ${g.o}`])}

/* ---- saving. Three careers, kept on this device, and a code that carries one anywhere */
const KEY=i=>'rtd-career-'+i;
export const load=i=>{try{const c=JSON.parse(localStorage.getItem(KEY(i))||'null');return ok(c)?roads(c):null}catch(e){return null}};
export const save=(i,c)=>{try{localStorage.setItem(KEY(i),JSON.stringify(c));return true}catch(e){return false}};
export const wipe=i=>{try{localStorage.removeItem(KEY(i))}catch(e){}};
export const hall=()=>{try{const h=JSON.parse(localStorage.getItem('rtd-hall')||'[]');return Array.isArray(h)?h:[]}catch(e){return[]}};
export function enshrine(c){const h=hall().filter(x=>x.id!==c.id);h.push({id:c.id,n:c.name,v:c.legacy.v,t:c.legacy.t[1],w:c.wins,l:c.losses,c:c.tro.filter(t=>t.n==='National champion').length});h.sort((a,b)=>b.v-a.v);try{localStorage.setItem('rtd-hall',JSON.stringify(h.slice(0,10)))}catch(e){}}
const fine=v=>typeof v==='number'&&Number.isFinite(v),ok=c=>!!c&&c.v===1&&!!SCHOOLS[c.sch]&&typeof c.name==='string'&&c.name.length<=14&&!/[<>&"]/.test(c.name)&&!!c.sk&&Object.keys(SKILLS).every(k=>fine(c.sk[k])&&c.sk[k]>=1&&c.sk[k]<=5)&&Array.isArray(c.tr)&&c.tr.every(t=>TRAITS[t])&&Array.isArray(c.sched)&&c.sched.every(g=>g&&TEAM[g.o]&&TEAM[g.o]&&fine(g.lv))&&['trust','book','xp','picks','np','star','yr','wk','w','l','wins','losses','rw','ql','tough'].every(k=>fine(c[k]))&&[0,1,2].includes(c.tough)&&[120,180,300,600,900].includes(c.ql)&&c.yr>=0&&c.yr<4&&!!c.tot&&!!c.sn&&Array.isArray(c.log)&&Array.isArray(c.tro)&&['week','recap','offers','done'].includes(c.phase);
const pipe=async(b,S_)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S_)).arrayBuffer());
// what has already been played does not need its goals or the other team's strengths again
export const slim=c=>({...c,live:null,sched:c.sched.map(g=>g.r?{o:g.o,wk:g.wk,kind:g.kind,home:g.home,wx:g.wx,lv:g.lv,r:g.r}:g)});
export async function toCode(c){const t=new TextEncoder().encode(JSON.stringify(slim(c)));let b=t,p='RTDA';if(typeof CompressionStream!=='undefined'){b=await pipe(t,new CompressionStream('gzip'));p='RTDZ'}let s='';for(const x of b)s+=String.fromCharCode(x);return p+btoa(s).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')}
export async function fromCode(t){t=String(t).replace(/\s+/g,'');const p=t.slice(0,4);if(p!=='RTDA'&&p!=='RTDZ'||t.length>40000)return null;try{const s=atob(t.slice(4).replaceAll('-','+').replaceAll('_','/'));let b=Uint8Array.from(s,q=>q.charCodeAt(0));if(p==='RTDZ')b=await pipe(b,new DecompressionStream('gzip'));const c=JSON.parse(new TextDecoder().decode(b));return ok(c)?roads(c):null}catch(e){return null}}
