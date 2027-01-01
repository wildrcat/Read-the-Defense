// Game logic: plays, coverages, movement and outcomes. No rendering here. Units are yards; x is right, y is downfield from the line of scrimmage.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b=0)=>b+Math.random()*(a-b),pick=a=>a[Math.random()*a.length|0],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const on={ui(){},event(){}};
// a bad number must never get into the score, the yard line or a position. d stands in for it
export const fin=(v,d,tag)=>Number.isFinite(v)?v:(globalThis.__nan?.(tag,v),d);
// weather underfoot: less grip means wider cuts, wet or frozen hands drop a few
let grip=1,slick=0;export const setEnv=w=>{grip=w.grip??1;slick=w.drop??0};
export let G=null,P=null,mode='menu';
// with a physics engine attached, contact is worked out by real bodies. Without one (balance tests), a short formula stands in
let phys=false;export const setPhys=v=>{phys=v};
export const OPP=['Harbor','Red Mesa','Northgate','Ironwood','Bayline','Granite','Fort Dane','Cedarvale','Stone Creek','Capital'];
/* a career game brings its own opponent, difficulty, player and playbook. A quick game has none of that and everybody is a 1 */
const ME0={ball:1,deep:1,sg:1,heat:1,pocket:0,run:1,juke:1,wet:1,see:0,ice:1,late:1,bite:1,dive:0,cool:1.45,aud:0,gaze:1,film:false};let CR=null,ME=ME0,LOCK=null;export const mine=()=>ME;
export const setCareer=(c,lock)=>{CR=c;ME=c?{...ME0,...c.me}:ME0;LOCK=c?lock||null:null};const open_=(t,i)=>!LOCK||LOCK(t,i);
export let QL=900;export const setQtr=v=>{QL=v||900};const QT=()=>G&&G.ql||300;
/* Who you are up against. 1 weak, 3 average, 5 great. rush: pass rush, cov: coverage, run: stopping the run, tack: tackling, off: their offense */
export const TEAM={Harbor:{rush:4,cov:2,run:3,tack:3,off:2},'Red Mesa':{rush:2,cov:3,run:4,tack:3,off:3},Northgate:{rush:3,cov:4,run:2,tack:3,off:3},Ironwood:{rush:4,cov:2,run:5,tack:4,off:2},Bayline:{rush:2,cov:4,run:2,tack:3,off:5},Granite:{rush:3,cov:3,run:5,tack:5,off:2},'Fort Dane':{rush:5,cov:3,run:3,tack:3,off:3},Cedarvale:{rush:2,cov:5,run:3,tack:4,off:4},'Stone Creek':{rush:4,cov:4,run:4,tack:3,off:4},Capital:{rush:5,cov:4,run:4,tack:4,off:5},
 /* the six you can play for, met on the road in a career */
 Prairie:{rush:2,cov:3,run:3,tack:3,off:3},Flatiron:{rush:3,cov:3,run:3,tack:2,off:3},Brazos:{rush:3,cov:3,run:4,tack:3,off:4},Highland:{rush:4,cov:4,run:3,tack:4,off:3},Bayou:{rush:4,cov:5,run:3,tack:4,off:4},Summit:{rush:5,cov:4,run:4,tack:4,off:5}};
const EVEN={rush:3,cov:3,run:3,tack:3,off:3};let byTeam=true;export const setTeams=v=>{byTeam=v};const tm=()=>G&&G.tm||EVEN;
const NAMES={rush:['weak pass rush','fierce pass rush'],cov:['soft coverage','tight coverage'],run:['soft against the run','strong against the run'],tack:['poor tackling','sure tackling'],off:['slow offense','dangerous offense']};
export const scout=(o,m)=>{if(!byTeam&&!m)return'';const t=m||TEAM[o],k=Object.keys(NAMES),hi=k.filter(q=>t[q]>=4).sort((a,b)=>t[b]-t[a]).slice(0,2),lo=k.filter(q=>t[q]<=2).slice(0,1),L=[...hi.map(q=>NAMES[q][1]),...lo.map(q=>NAMES[q][0])];const x=L.join(', ');return x?x[0].toUpperCase()+x.slice(1)+'.':''};
/* How good the defense is. v: closing speed, lag: how far behind a man defender trails, read: time to see the throw, rush: seconds of pocket, juke: how often a cut works, hands: how often a defender finishes the play */
const TOUGH=[{n:'Rookie',v:.97,lag:.06,read:.07,rush:.5,juke:1.25,hands:.86,lv:-1},{n:'Pro',v:1.03,lag:-.03,read:-.03,rush:-.15,juke:.95,hands:1,lv:0},{n:'All-Pro',v:1.05,lag:-.05,read:-.05,rush:-.35,juke:.72,hands:1.14,lv:3}];
let D_=TOUGH[1];export const tough=TOUGH.map(t=>t.n),setTough=i=>{Object.assign(TUNE,T0_);D_=TOUGH[i]||TOUGH[1]};
export const setG=g=>{G=g},setMode=m=>{mode=m};
/* ---------------- the playbook ----------------
   A route tree in yards from where the man lines up: first number toward his own sideline (negative is inside), second is depth. 's' means he stops there.
   A play is a formation, one route for each man, what it is built to beat, and who the quarterback reads */
const RT={
 go:[[.6,12],[.8,40]],seam:[[0,40]],bend:[[0,10],[-4.5,30]],fade:[[2.4,8],[4,36]],
 hitch:[[0,6.2],[-.7,5],'s'],curl:[[0,12.5],[-1.8,10.6],'s'],back:[[0,15.6],[3,12.8],'s'],stop:[[0,9],[-.4,8],'s'],
 qout:[[0,4.4],[8,5.4]],out:[[0,11.4],[9,12]],slant:[[0,2.8],[-10,12.4]],in5:[[0,5.2],[-14,6]],dig:[[0,12],[-26,13]],basic:[[0,10],[-24,11]],
 post:[[0,12],[-11,34]],skinny:[[0,8],[-5.5,29]],corner:[[0,10.5],[11,20.5]],corner7:[[0,7.6],[10,16.5]],
 sluggo:[[0,3],[-2.6,6],[-1,11],[-.4,40]],outup:[[0,5.4],[3.4,6.4],[4,40]],pcorner:[[0,10],[-3,14],[6,27]],
 drag:[[-3,2.4],[-32,5.4]],under:[[-3,2],[-32,4.4]],over:[[-2.6,4],[-32,6.6]],cross:[[-1.5,7.5],[-28,18.5]],deep:[[-1,13],[-30,21]],
 stick:[[0,5.8],[1.3,5.6],'s'],sit:[[-1,5.4],[-2.2,5.2],'s'],spot:[[-3.6,4.6],[-6.4,5.8],'s'],hook:[[-1.5,9],[-2.6,8.2],'s'],
 flat:[[3,1.4],[14,4]],arrow:[[6,2],[15,3.4]],whip:[[-3,3.6],[-3.4,4.4],[8,5.4]],wheel:[[5,1],[9,6],[10.5,36]],
 nod:[[0,5.6],[1.4,6.2],[.6,10],[-1,38]],glance:[[0,6],[-7,19]],tunnel:[[.5,1.3],[-4,-.9],[-7.5,-.5]],leak:[[-1,.2],[-10,1.6],[-24,14],[-27,30]],bootx:[[-3,5],[-29,9.5]],
 bubble:[[1.2,-1.3],[7,-1],[12,3]],stalk:[[0,1.8],[0,2.2],'s'],
 // he reads it himself: sits down in the window against zone, breaks away from his man against man
 choice:[[0,5.8],[1.1,5.6],'s'],option:[[0,6.4],[-.6,6],'s']};
const MANS={choice:[[0,5.6],[9,7]],option:[[0,6.2],[-13,8.4]],stick:[[0,5.6],[8,6.4]],spot:[[-3.6,4.6],[-14,7]],hitch:[[0,5.6],[-7,10]]};
// the back, from beside the quarterback. Positive is the strong side
const BK={swing:[[7,-2.6],[17,1.2]],wing:[[-6,-3.4],[-17,.6]],check:[[1,1],[0,4.6],'s'],flat:[[8,-.6],[21,3.2]],wflat:[[-5,-1],[-19,3]],angle:[[7.4,.4],[-7,9.6]],wheel:[[13,-1],[19,7],[20.4,38]],over:[[0,1],[-3,6.2],'s'],leak:[[-1,1.6],[-9,5.4]],pa:[[0,-4.2],[-4,-1.4],[-6.4,1.6],'s'],pas:[[-.4,-4.2],[-7,-1.6],[-18,2.6]]};
const FM={ // X, slot, tight end, Z, and the back when he is split out
 doubles:[-18,-9,6.4,18],trips:[-18,11.6,6.4,18],bunch:[-18,10.2,8.4,12],stack:[-16.4,-14.4,6.4,18],tight:[-11,-7.4,6.2,11],empty:[-18,-9.6,6.4,18,12.2],slot:[-18,-10.5,-6.2,18]};
const PB=(n,f,r,b,d,read)=>({n,f,r,b,d,read});
/* b: what it beats, measured: each play was run against every coverage and these are the ones it gained most on. 2 two deep, 3 three deep, 4 four deep, m man, b blitz. d: 1 quick, 2 medium, 3 deep shot, 0 goal line only */
export const PLAYS=[
PB('Stick','trips',['slant','qout','choice','go','wing'],'b',1,'Watch the outside linebacker. He widens, hit the stick. He sits, throw the out.'),
PB('Slant flat','doubles',['slant','arrow','arrow','slant','check'],'3',1,'The flat defender decides it. He chases the flat, throw the slant behind him.'),
PB('Double slants','doubles',['slant','slant','stick','slant','swing'],'34',1,'Inside slant first. If a linebacker jumps it, the outside slant is right behind.'),
PB('Hitch seam','doubles',['hitch','seam','seam','hitch','check'],'3',2,'Look the middle safety off, then throw the other seam.'),
PB('Quick outs','doubles',['qout','seam','qout','qout','check'],'34b',1,'Corners are backing up. Ball out before the receiver turns.'),
PB('All hitches','doubles',['hitch','hitch','hitch','hitch','check'],'4',1,'Take the man with the softest corner.'),
PB('Snag','bunch',['basic','corner7','flat','spot','wing'],'4b',1,'Corner, flat, then the snag settling inside. One defender cannot cover all three.'),
PB('Spacing','bunch',['curl','stick','sit','flat','over'],'4m',1,'Five men across the field at five yards. Find the window between linebackers.'),
PB('Bubble','trips',['hitch','bubble','stalk','stalk','wing'],'4mb',1,'Count them. Three on three out there, throw it now.'),
PB('Smash','doubles',['hitch','corner','corner','hitch','check'],'3',2,'Read the corner. He sinks, take the hitch. He sits, throw the corner route over him.'),
PB('Smash divide','trips',['hitch','corner','bend','hitch','wing'],'2',2,'Tight end splits the safeties. If they squeeze him, the corner route is open outside.'),
PB('China','doubles',['in5','corner','corner','in5','swing'],'3',2,'Corner route over the top, quick in underneath the flat man.'),
PB('Curl flat','doubles',['curl','arrow','arrow','curl','over'],'mb',2,'Flat defender again. He runs with the flat, the curl is behind him.'),
PB('Hank','doubles',['curl','flat','hook','curl','swing'],'4mb',2,'Tight end over the ball first, then curl to flat.'),
PB('Drive','trips',['post','basic','flat','drag','wing'],'4',2,'Drag underneath, dig behind it. Throw off the linebacker.'),
PB('Shallow cross','doubles',['drag','basic','seam','curl','wing'],'34',2,'Shallow to the dig coming in behind it.'),
PB('Levels','trips',['go','basic','corner','in5','wing'],'b',2,'Low in route pulls the linebackers up. The dig is over their heads.'),
PB('Mesh','doubles',['corner','over','under','curl','swing'],'mb',2,'Two men rub off each other underneath. Against man, one runs free.'),
PB('Mesh wheel','doubles',['post','over','under','go','wheel'],'b',2,'Wheel first if a linebacker has the back. Then the mesh.'),
PB('Mesh sit','bunch',['drag','sit','corner','over','swing'],'34',2,'Man, take the crosser. Zone, the sit route in the middle.'),
PB('Y cross','doubles',['go','wheel','cross','dig','check'],'2m',2,'Tight end across the field behind the linebackers.'),
PB('Dagger','slot',['dig','seam','drag','back','swing'],'34',2,'The seam takes the safety away. The dig comes in underneath him.'),
PB('Sail','trips',['post','out','flat','go','wing'],'2',2,'Three levels on one side. Out route behind the flat man, in front of the corner.'),
PB('Flood','doubles',['deep','drag','corner','go','flat'],'23',2,'Deep, middle, flat, all on the strong side. Take the first one open from the top down.'),
PB('Flood switch','bunch',['basic','corner','flat','go','wing'],'4b',2,'Corner route in the hole between the flat and the deep third.'),
PB('Comebacks','doubles',['back','bend','drag','back','swing'],'3',2,'He sells deep, then comes back to you at thirteen. Throw it as he turns.'),
PB('Mills','slot',['post','basic','drag','out','swing'],'4',3,'The dig is bait. The safety steps up on it, the post is over his head.'),
PB('Scissors','trips',['dig','post','corner','stop','wing'],'3',3,'Corner and post cross. The safeties cannot trade them off cleanly.'),
PB('Yankee','tight',['post','flat','arrow','deep','check'],'4',3,'Two men, two deep routes. Safety takes the crosser, throw the post.'),
PB('Four verticals','doubles',['go','seam','seam','go','check'],'23',3,'One safety, two seams. Hold him with your eyes and throw the other one.'),
PB('Trips verticals','trips',['go','seam','bend','go','over'],'2m',3,'The inside man bends to the empty middle if there are two safeties.'),
PB('Middle read','doubles',['curl','bend','in5','go','swing'],'m',3,'Two safeties split wide. The slot runs right between them.'),
PB('Post wheel','doubles',['post','wheel','sit','dig','wing'],'34',3,'The post drags the corner in. The wheel comes up the empty sideline.'),
PB('Double post','slot',['post','skinny','drag','back','swing'],'3',3,'Inside post holds the safety, the outside one goes behind him.'),
PB('Corner strike','doubles',['skinny','corner','corner','skinny','check'],'mb',3,'Both corner routes hit the hole behind the corners.'),
PB('Sluggo seam','doubles',['sluggo','seam','stick','sluggo','check'],'3b',3,'Pump the slant with your eyes. When the corner bites, go over him.'),
PB('Out and up','doubles',['outup','hook','drag','outup','over'],'2',3,'It looks like the quick out. Wait for the corner to jump it.'),
PB('Slot fade','stack',['slant','fade','option','go','wing'],'2',2,'Slot runs outside off the stack. Drop it over his shoulder.'),
PB('Switch','stack',['wheel','post','in5','curl','swing'],'4',3,'They cross at the snap. Somebody has to run around it.'),
PB('Texas','doubles',['go','curl','flat','go','angle'],'2',2,'The back starts out, then cuts across the linebacker\'s face.'),
PB('Tight end option','doubles',['go','flat','option','hitch','swing'],'mb',1,'He reads it for you. Zone, he sits. Man, he runs away from it.'),
PB('Whip','bunch',['slant','whip','corner7','drag','wing'],'34',2,'He sells the inside cut and comes back out. Man coverage loses him.'),
PB('Pivot dig','trips',['slant','dig','whip','go','wing'],'2',2,'Whip to dig, short to long.'),
PB('Bench','doubles',['back','stick','flat','corner7','over'],'2',2,'Corner route or the flat, whichever the corner leaves.'),
PB('Follow','trips',['curl','in5','under','basic','wing'],'4',2,'Three men in at three depths. The second one follows the first into the hole.'),
PB('Empty stick','empty',['slant','slant','choice','fade','qout'],'2',1,'No back. Count the box, know where you are hot, and get it out.'),
PB('Empty drive','empty',['hitch','drag','basic','go','flat'],'2m',2,'Five out. Drag, then the dig behind it.'),
PB('Empty verticals','empty',['go','seam','option','go','seam'],'2',3,'Four up, one sitting underneath. Beat one safety with two seams.'),
PB('Back wheel','trips',['dig','drag','cross','post','wheel'],'34',3,'Everything drags across. The back sneaks up the sideline behind it.'),
PB('Fade','doubles',['fade','slant','arrow','fade','check'],'2',0,'One on one outside. Put it where only he can get it.'),
PB('Pick flat','bunch',['slant','sit','arrow','slant','wing'],'3',0,'Tight end leaks out behind two bodies. Quick.'),
PB('Back corner','trips',['fade','corner7','drag','stop','wing'],'2',0,'High to low in the corner of the end zone.'),
PB('Play action post','doubles',['post','drag','drag','dig','pa'],'24',3,'Fake the run and the safety steps up. The post goes in behind him.'),
PB('Play action crossers','doubles',['go','deep','cross','back','pa'],'23b',2,'Linebackers bite on the fake. Both crossers come open over their heads.'),
PB('Play action boot','doubles',['post','bootx','flat','corner','pas'],'23b',2,'The run fake pulls them one way. Work the crossers coming the other way.'),
PB('Play action glance','trips',['glance','stalk','stalk','hitch','pa'],'23mb',1,'Hold the linebackers with the fake and throw the glance right behind them.'),
PB('Play action leak','tight',['deep','go','leak','post','pa'],'24',3,'The tight end blocks, then sneaks all the way across the field. Be patient.'),
PB('Play action seam','slot',['back','seam','flat','go','pa'],'4b',2,'The linebackers step up and the seam is empty behind them.'),
PB('Tunnel screen','trips',['go','stalk','stalk','tunnel','wing'],'m',1,'He comes back inside behind two blockers. Throw it right away.'),
PB('Stick nod','trips',['slant','qout','nod','go','wing'],'2m',3,'It looks like stick. When the linebacker sits on it, he is gone up the seam.'),
PB('Ohio','slot',['hitch','seam','out','go','check'],'4',2,'Go route clears the corner out. The out comes open underneath it.'),
PB('Dragon','trips',['slant','spot','flat','slant','wing'],'m',1,'Slant and flat on one side, a quick snag inside. Throw off the flat defender.'),
PB('Arches','slot',['curl','under','seam','curl','swing'],'3b',2,'The slot runs under the curl. Take the curl when they chase him.'),
PB('Cross country','trips',['back','over','dig','post','wing'],'2',3,'Post clears it, the dig behind it, the crosser under both.')];
// the man each play is built to get open
[2,0,1,1,0,0,3,2,1,1,1,1,0,2,3,0,1,1,4,1,2,0,1,2,1,0,0,2,0,1,2,1,1,1,1,0,0,1,0,4,2,1,1,3,1,2,1,1,4,0,2,1, 0,2,1,0,2,1,3,2,2,0,0,2].forEach((h,i)=>PLAYS[i].hot=h);
for(const p of PLAYS)p.pa=p.n.startsWith('Play action');
const SPD=[7.6,7.2,6.8,7.6,7];

/* Coverages. z = zone landmark [x,y,deep], m = man, b = blitz. x is positive to the strong side */
export const COV={
c2:{n:'Cover 2',sh:2,c:5,tip:'Soft spots: deep middle, and the sideline behind the corners.',a:{C1:[-17,5],C2:[17,5],S1:[9.5,16,1],S2:[-9.5,16,1],N:[-9,8],M:[0,8],W:[9,8]}},
c3:{n:'Cover 3',sh:1,c:7,tip:'Soft spots: the flats, and the seams beside the deep safety.',a:{C1:[-17,16,1],C2:[17,16,1],S2:[0,18,1],S1:[13,6],N:[-13,6],M:[-4,8],W:[5,8]}},
c1:{n:'Cover 1 man',sh:1,c:2,tip:'Beat it with crossers and hard breaks away from the defender.',a:{C1:'m',C2:'m',N:'m',S1:'m',W:'r',S2:[0,17,1],M:[0,7]}},
c4:{n:'Cover 4',sh:2,c:7,tip:'Four deep. Take the short stuff underneath.',a:{C1:[-17,15,1],C2:[17,15,1],S1:[6,14,1],S2:[-6,14,1],N:[-11,7],M:[0,7],W:[11,7]}},
m2:{n:'2-Man',sh:2,c:2,tip:'Two deep over tight man. Crossers and the back get free.',a:{C1:'m',C2:'m',N:'m',M:'m',W:'r',S1:[11,17,1],S2:[-11,17,1]}},
fz:{n:'Zone blitz',sh:1,c:7,tip:'Five rush, only three underneath. Throw short and quick.',a:{C1:[-17,16,1],C2:[17,16,1],S2:[0,18,1],S1:[10,7],M:[-9,7],W:[1,7],N:'b'}},
c0:{n:'Cover 0 blitz',sh:0,c:3,tip:'Six rush and nobody is deep. Get it out now.',a:{C1:'m',C2:'m',N:'m',S1:'m',S2:'r',M:'b',W:'b'}},
t2:{n:'Tampa 2',sh:2,c:5,tip:'The middle linebacker runs deep. Attack the seams under him, and the flats.',a:{C1:[-18,5],C2:[18,5],S1:[11,17,1],S2:[-11,17,1],M:[0,15,1],N:[-8,7],W:[8,7]}},
c6:{n:'Cover 6',sh:2,c:6,tip:'Quarters on one side, two deep on the other. Work the two deep side.',a:{C1:[-17,5],C2:[17,15,1],S1:[6,14,1],S2:[-12,17,1],N:[-8,7],M:[0,8],W:[10,7]}},
rb:{n:'Robber',sh:2,c:2,tip:'Man with a safety dropping into the middle. Throw outside the numbers.',a:{C1:'m',C2:'m',N:'m',M:'m',W:'r',S2:[0,18,1],S1:[1,9]}},
sk:{n:'Cover 3 sky',sh:2,c:7,tip:'A late safety takes the flat. Hit the seam he left.',a:{C1:[-17,16,1],C2:[17,16,1],S2:[0,18,1],S1:[14,5],N:[-14,5],M:[-5,9],W:[5,9]}},
cl:{n:'Cover 3 cloud',sh:2,c:5,tip:'One corner sits in the flat, the other bails deep. Read which.',a:{C1:[-17,16,1],C2:[18,5],S1:[15,17,1],S2:[0,18,1],N:[-13,6],M:[-4,8],W:[5,8]}},
pm:{n:'Palms',sh:2,c:6,tip:'Corners jump anything quick to the flat. Go over the top of them.',a:{C1:[-18,8],C2:[18,8],S1:[13,15,1],S2:[-13,15,1],N:[-8,7],M:[0,7],W:[8,7]}},
cr:{n:'Corner blitz',sh:1,c:4,tip:'The corner comes. Throw right over his head.',a:{C1:'b',C2:[17,16,1],S1:[4,17,1],S2:[-14,16,1],N:[-14,6],M:[-3,7],W:[7,7]}},
s1:{n:'Safety blitz',sh:1,c:2,tip:'A safety rushes. His man is late, so find the tight end.',a:{C1:'m',C2:'m',N:'m',M:'m',W:'r',S1:'b',S2:[0,17,1]}},
d8:{n:'Drop eight',sh:2,c:6,tip:'Three rush, eight cover. Be patient, and use your legs.',a:{C1:[-18,10],C2:[18,10],S1:[11,18,1],S2:[-11,18,1],N:[-9,7],M:[0,10],W:[9,7]}}};
/* Every base coverage also comes in versions: a different man rushes, the corners press or play off, the shell rotates */
const VAR={};{const A=Array.isArray,mk=(k,id,n,tip,f,o={})=>{const b=COV[k],a={};for(const q in b.a)a[q]=A(b.a[q])?[...b.a[q]]:b.a[q];f(a);COV[k+id]={...b,...o,n:b.n+' '+n,tip,a};(VAR[k]=VAR[k]||[]).push(k+id)},each=(a,f)=>{for(const q in a)if(A(a[q]))f(a[q],q)};
const press=k=>mk(k,'P','press','Corners are up in your receivers\' faces. Double moves and fades beat it.',a=>each(a,(v,q)=>{if(q[0]==='C'&&!v[2])v[1]=3.5}),{c:1.2}),
soft=k=>mk(k,'O','soft','Everybody is backing up. Take the easy throw underneath.',a=>each(a,v=>{v[1]+=v[2]?3:2.5}),{c:9}),
rot=(k,s,n)=>mk(k,s>0?'R':'L',n,s>0?'The zones slide to the strong side. Come back weak.':'The zones slide to the weak side. Attack the strong side.',a=>each(a,(v,q)=>{if(q[0]!=='C')v[0]+=s*3.5}));
for(const k of['c2','c3','c4','t2','c6','sk','cl','pm']){
  mk(k,'N','nickel blitz','The nickel comes. Throw to the man he left.',a=>{if(A(a.M)&&A(a.N))a.M=[(a.M[0]+a.N[0])/2,7];a.N='b'});
  mk(k,'M','Mike blitz','The middle linebacker comes. The middle is open behind him.',a=>{if(A(a.W))a.W=[a.W[0]*.35,7];a.M='b'});
  mk(k,'W','Will blitz','The weak linebacker comes. Hot throw to the back.',a=>{if(A(a.M))a.M=[a.M[0]+3,7,...a.M.slice(2)];a.W='b'});
  press(k);soft(k);rot(k,1,'strong');rot(k,-1,'weak')}
for(const k of['c1','m2','rb','s1','c0','fz','cr','d8']){press(k);soft(k)}rot('d8',1,'strong');rot('d8',-1,'weak');
mk('c1','M','Mike blitz','No help in the middle. Win across the field.',a=>{a.M='b'});mk('m2','W','Will blitz','Tight man and five rushing. The back is free.',a=>{a.W='b'});mk('rb','W','Will blitz','Man with a robber, and five coming. Throw outside, fast.',a=>{a.W='b'})}
const POOL=l=>['c2','c3','c1','c4','c3','t2','c6','sk','cl',...(l>1?['m2','c1','c0','rb','pm','s1','d8']:[]),...(l>2?['cr','rb','c6']:[]),...(l>3?['c4','fz']:[]),...(l>5?['fz','c0','m2']:[])];

/* a quick game on the road is against the team that lives there */
let host_=null;export const setHost=n=>{host_=n};export const foe=wk=>host_||OPP[(wk-1)%OPP.length];
export const fresh=wk=>{const g=fresh_(wk);if(host_&&!CR){g.opp=host_;g.tm=byTeam?TEAM[host_]||EVEN:null}if(CR){const s=CR.start;Object.assign(g,{wk:CR.wk,opp:CR.opp,tm:CR.tm,hard:CR.lv,ql:CR.ql,t:CR.ql});if(s)Object.assign(g,{q:s.q,us:s.us,them:s.them,yl:s.yl,drv:{n:0,y0:s.yl}})}return g};
const fresh_=(wk=1)=>({wk,opp:OPP[(wk-1)%OPP.length],level:Math.min(14,(wk-1)*2+1),us:0,them:0,q:1,t:QL,ql:QL,to:3,tm:byTeam?TEAM[OPP[(wk-1)%OPP.length]]:null,poss:'us',run:false,yl:30,down:1,togo:10,att:0,cmp:0,yds:0,td:0,int:0,sk:0,rush:0,aud:1,lastPlay:-1,drv:{n:0,y0:30},kickBonus:0});
export const rating=g=>{if(!g.att)return 0;const c=v=>clamp(v,0,2.375);return(c((g.cmp/g.att-.3)*5)+c((g.yds/g.att-3)*.25)+c(g.td/g.att*20)+c(2.375-g.int/g.att*25))/6*100};
/* ---- the clock, by the book. Forty seconds from the whistle to the next snap, twenty five after a stoppage. If the last play ended in bounds the game clock runs through it, otherwise it waits for the snap.
   Nobody wants to sit through forty seconds, so once a play is in, the time the team would spend walking up is taken off both clocks at once. Not when you are chasing the game late: then every second is yours.
   Shorter quarters take less off, so there is still a game's worth of snaps in them */
const PILE=6,WALK=15,pace=()=>Math.min(1,.3+QT()/900*.7);
const two=()=>{if(QT()<300||G.q!==2&&G.q!==4||G.twq===G.q)return false;G.twq=G.q;on.event('twomin');return true};
const burn=d=>{const b=G.t;G.t=b-d;if(b>120&&G.t<=120&&QT()>=300&&(G.q===2||G.q===4)&&G.twq!==G.q){G.t=120;two();return true}return false};
const chasing=()=>late()&&(G.q===2||G.us<=G.them);
function hurryUp(){if(!P.pc||P.pc<=WALK||chasing())return;const d=P.pc-WALK;P.pc=WALK;G.off=0;if(P.cr&&burn(d*pace()))P.cr=false}
/* time before the snap, as it passes */
function deadClock(dt){if(P.pc==null)return true;P.pc-=dt;if(P.cr&&!P.stop){if(burn(dt))P.cr=false;if(G.t<=0){const q=G.q;quarter();P.cr=false;if(G.over||G.poss==='them'){mode='done';P.kind='time';P.pick=false;P.gain=0;P.msg=[G.over?'Final':q===2?'End of the half':'Time runs out',''];P.at=performance.now();on.event('expire');on.ui();return false}on.event('newq')}}
  if(P.pick&&P.pc<=10){on.event('sentin');choosePlay(suggest()[0]);return true}
  if(P.pc<=0){const n=Math.min(5,Math.floor(G.yl/2));G.yl-=n;G.togo+=n;G.dl=(G.dl||0)+1;G.off0=25;on.event('delay',G.dl);newPlay();return false}return true}
export const clockText=t=>{t=Math.max(0,Math.ceil(t));return(t/60|0)+':'+String(t%60).padStart(2,'0')};
export const ord=n=>['','1st','2nd','3rd','4th'][n];
export const spotName=y=>y===50?'Midfield':y<50?'Own '+y:'Opponent '+(100-y);

/* Each route is run once by a point mass that accelerates, rounds its cuts and sinks into its stops. The result is a smooth table. */
const HZ=60,TMAX=9,SX=25.4;
const EL=()=>109-P.yl; // one yard inside the end line, measured from the line of scrimmage
// how much of his speed a man can carry through a corner: nearly all of it on a slant, hardly any when he comes back to the ball
const CUT=[[0,1],[.35,1],[.8,.76],[1.2,.58],[1.57,.44],[2.1,.26],[2.7,.12],[3.2,.08]],cutSpeed=(a,b,c)=>{let g=Math.abs(Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]));if(g>Math.PI)g=2*Math.PI-g;let i=1;while(i<CUT.length-1&&CUT[i][0]<g)i++;const[p,q]=CUT[i-1],[u,v]=CUT[i];return mix(q,v,clamp((g-p)/(u-p),0,1))};
function runRoute(r){
  const p=r.pts,seg=[];let tot=0;for(let i=1;i<p.length;i++){const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);seg.push([tot,l]);tot+=l}
  const at=L=>{let i=0;while(i<seg.length-1&&L>seg[i][0]+seg[i][1])i++;const k=(L-seg[i][0])/seg[i][1],a=p[i],b=p[i+1];if(r.stop&&L>tot)return p[p.length-1];return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]};
  const n=TMAX*HZ,T=new Float32Array((n+1)*2),B_=bodyOf(r.m||90),H_={vx:0,vy:0},cuts=[];let x=p[0][0],y=p[0][1],vx=0,vy=0,L=0;const dt=1/HZ;
  for(let i=0;i<=n;i++){T[i*2]=x;T[i*2+1]=y;
    let top=r.sp;for(let k=1;k<seg.length;k++){const d=seg[k][0]-L;if(d>-.5&&d<4.5){const vc=r.sp*(cuts[k]||(cuts[k]=cutSpeed(p[k-1],p[k],p[k+1])));top=Math.min(top,Math.sqrt(vc*vc+2*B_.b*.82*Math.max(0,d-.25)))}}
    if(r.stop)top=Math.min(top,Math.sqrt(Math.max(0,tot-L)*2*B_.b*.78)+.02);
    const tg=at(L+1.15),E_=EL(),dx=clamp(tg[0],-24.5,24.5)-x,dy=Math.min(tg[1],E_)-y,m=Math.hypot(dx,dy)||1;let v=Math.min(top,m*7);let tx_=dx/m*v;if(tx_*x>0){const w=Math.sqrt(1.5*B_.b*Math.max(0,24.8-Math.abs(x)));tx_=clamp(tx_,-w,w)}let ax=tx_-vx,ay=dy/m*v-vy;const eg=!r.stop&&E_-y<Math.max(.25,vy*vy/(2*B_.b*.8));if(eg){if(!r.bd)r.bd=Math.sign(-x)||1;ax=(Math.abs(x+r.bd)<21?r.bd*2.6:0)-vx;ay=-vy}{H_.vx=vx;H_.vy=vy;const k=legs(H_,ax,ay,dt,B_);ax*=k;ay*=k}
    vx+=ax;vy+=ay;x+=vx*dt;y+=vy*dt;const cx=clamp(x,-24.9,24.9);if(cx!==x){x=cx;vx*=.8}
    // at the back of the end zone a receiver works along the end line instead of leaving it
    if(y>E_){y=E_;vy=Math.min(vy,0)}
    // progress is the nearest point on the path ahead
    let bl=L,bd=1e9;for(let q=0;q<=.5;q+=.05){const o=at(L+q),e=Math.hypot(o[0]-x,o[1]-y);if(e<bd){bd=e;bl=L+q}}L=bl}
  r.tab=T}
const mans=new Set(['c1','m2','c0','rb','s1']);
/* which family a look belongs to, the way a quarterback sorts it before the snap */
export const fam=k=>{const c=COV[k],b=Object.values(c.a).filter(v=>v==='b').length,q=k.slice(0,2);return(mans.has(q)?'m':q==='c4'?'4z':q==='c6'?'42z':c.sh===1||q==='sk'||q==='cl'||q==='c3'?'3z':'2z')+(b?'b':'')};
export const suits=(p,k)=>[...fam(k)].some(f=>p.b.includes(f)&&f!=='z');
/* what a coach would send in: down, distance and field position first, then something that has an answer for the look. An audible always has one */
function choose(aud){const last=G.hist||(G.hist=[]),go=100-G.yl,t=G.togo;let W=PLAYS.map((p,i)=>{if(last.includes(i)||!open_('pass',i))return 0;const need=p.d===0?(go<=8?5:0):p.d===1?(t<=3?3:t<=6?1.6:.8):p.d===2?(t<=3?.7:1.6):(go<18?0:t<=3?.5:t>=9?1.3:1);return need*(suits(p,P.show)?(aud?1:2.2):(aud?0:.7))*(p.f==='empty'?.8:1)});
  if(!W.some(w=>w>0))W=PLAYS.map((p,i)=>(p.d===1||p.d===2)&&open_('pass',i)?1:0);let x=Math.random()*W.reduce((a,b)=>a+b,0),i=0;for(;i<W.length-1;i++){x-=W[i];if(x<=0)break}last.push(i);if(last.length>9)last.shift();return i}
export function routeAt(r,t){const f=clamp(t,0,TMAX-.02)*HZ,i=f|0,k=f-i,T=r.tab,j=i*2;return{x:T[j]+(T[j+2]-T[j])*k,y:T[j+1]+(T[j+3]-T[j+1])*k}}
export function setPlay(i){const L=PLAYS[i],F=FM[L.f],g=P.sg;P.pi=i;P.name=L.n;P.read=L.read;P.fm=L.f;P.tw=L.f==='doubles'&&Math.random()<.22?.78:1;
  const mk=(k,R)=>{const stop=R[R.length-1]==='s',a=stop?R.slice(0,-1):R,b=k===4&&!F[4],x0=b?3:F[k]*(k===2?1:P.tw),o=b?1:Math.sign(x0),y0=b?-5:k===3||k===0?0:-.6;return{stop,pts:[[x0*g,y0],...a.map(q=>[(b?q[0]>0?Math.max(q[0],0):q[0]:x0+q[0]*o)*g,q[1]])]}};
  P.rec=L.r.map((n,k)=>{const T_=k===4&&!F[4]?BK:RT,b=mk(k,T_[n]),m=T_===RT&&MANS[n]?mk(k,MANS[n]):null;return{i:k,rn:n,...b,ch:m,sp:SPD[k]*(G.outs?.some(o=>o.i===k)?.955:1),x:b.pts[0][0],y:b.pts[0][1],vx:0,vy:0,ph:rnd(6)}});
  // near the goal line there is less room, so every route is shortened to fit in front of the end line
  const deep=Math.max(...P.rec.flatMap(q=>q.pts.map(p=>p[1]))),k=Math.min(1,(EL()-1.2)/deep);if(k<1)for(const q of P.rec)for(const w of[q,q.ch])if(w)w.pts=w.pts.map(p=>[p[0],p[1]>0?p[1]*k:p[1]]);
  P.rec.forEach((q,i)=>{runRoute(q);q.m=[90,90,114,90,99][i]});P.pa=!!L.pa;
  // a man in motion. If a defender runs with him it is man coverage, if they only slide over it is zone, unless they are lying
  P.mo=null;if(phys&&Math.random()<.34&&L.f!=='stack'){const c=L.f==='empty'?[1,4]:L.f==='bunch'?[1]:[1,3],r=P.rec[c[Math.random()*c.length|0]],to=r.pts[0][0],s_=Math.sign(to),from=r.i===3?clamp(to+s_*5.5,-24,24):to-s_*(L.f==='trips'?9:-6.5);if(Math.abs(from-to)>3)P.mo={r,from,to,x:from,lie:Math.random()<.15};if(P.mo)r.x=from}}
function setRoutes(aud){setPlay(choose(aud))}
function align(key){const c=COV[key],g=P.sg,r=P.rec.map(q=>({x:q.pts[0][0]})),o={},F_=P.fm==='trips'||P.fm==='bunch'?3:2;
  o.C1=[r[0].x,c.c];o.C2=[r[3].x,c.c];o.N=[r[1].x,4.5];o.M=[-2*g,5];o.W=[4*g,5];
  if(c.sh===2){o.S1=[10*g,13];o.S2=[-10*g,13]}else if(c.sh===1){o.S2=[0,15];o.S1=[F_===3?r[2].x:r[2].x+3*g,7]}else{o.S1=[r[2].x,6];o.S2=[2*g,7]}
  if(Math.abs(r[4].x)>8){o.W=[r[4].x-1.2*g,5];o.M=[0,5]}if(P.fm==='trips'&&c.a.N!=='b')o.W=[1.5*g,5],o.M=[-3.6*g,5];if(c.a.M==='b'){o.M=[-1.5*g,2];o.W=[3*g,2]}
  if(c.a.N==='b')o.N=[r[1].x*.8,3];
  return o}
/* What they want you to believe before the snap. In the real game about three snaps in ten are a lie, and nearly always the same one: two safeties deep, one of them drops as the ball is snapped.
   Sky, cloud and robber are built that way. Now and then one safety becomes two, quarters hides as Cover 2, a blitz hides behind a calm look, or everybody crowds the line and then backs out */
const wpick=L=>{let u=Math.random()*L.reduce((a,x)=>a+x[1],0);for(const[k,w]of L)if((u-=w)<0)return k;return L[0][0]};
function looks(cov,l){const k=cov.slice(0,2),T2=[['c2',4],['c4',3],['c6',1.5]],man=mans.has(k);if(k==='sk'||k==='cl')return wpick(T2);if(k==='rb')return wpick([['m2',2],['c2',3],['c4',2]]);
  const long=G.down>=3&&G.togo>=5;if(Math.random()>=Math.min(.42,.07+l*.02+(long?.10:0)))return cov;
  if(l>3&&!fam(cov).includes('b')&&Math.random()<.14)return'c0';
  if(k==='c0')return wpick([['c2',4],['m2',3],['c1',3]]);if(k==='d8')return wpick([['c0',1],['c2',2]]);if(k==='m2')return wpick([['c4',2],['c2',2],['c1',1]]);if(k==='c2'||k==='t2')return wpick([['c3',4],['c4',3],['c1',2]]);if(k==='c4'||k==='c6'||k==='pm')return wpick([['c2',5],['c3',3]]);
  return wpick(man?[...T2,['m2',4]]:T2)}
export function newPlay(){
  let cr=false;{const w=G.run,tw=G.t<=120&&G.t>0&&two();G.run=false;G.off=0;if(w){const q=G.q;cr=true;if(tw)cr=false;else{const o=Math.min(G.kn?39:PILE*pace(),G.t);if(burn(o))cr=false;else G.off=o;quarter();if(G.q!==q){G.off=0;cr=false}}}}const kn_=G.kn;G.kn=0;if(G.over||G.poss==='them')return;G.level=clamp((G.hard??(G.wk-1)*.8)+Math.min(4,G.q)*.7+D_.lv,0,14);
  {const p=road&&G.down>=3?clamp(.24-(G.mo||0)*.30+(late()?.12:0)-(ME.aud?.12:0),0,.48):0;G.deaf=Math.random()<p}G.aud=G.deaf?0:2+ME.aud;P={sg:Math.random()<.5?1:-1,t:0,look:0,yl:G.yl};P.call='pass';
  const l=G.level;P.cov=pick(POOL(l));if(VAR[P.cov]&&Math.random()<Math.min(.8,.55+l*.03))P.cov=pick(VAR[P.cov]);P.show=P.cov;
  P.show=looks(P.cov,l);
  setRoutes();
  /* the ball keeps going to the same man: whoever has him plays him tighter, and the safety leans his way */
  {const h=G.tgs||(G.tgs=[]),c=[0,0,0,0,0];for(const i of h)c[i]++;const b=c.indexOf(Math.max(...c));P.hot=h.length>=6&&c[b]/h.length>=.45?b:-1}
  /* four big men who have chased you for six snaps in a row have less left. A stopped clock or a new man brings some of it back */
  P.tired=clamp((G.drv?.n||0)-5-(G.rest||0),0,8);
  const c=COV[P.cov];
  const nb=Object.values(c.a).filter(v=>v==='b').length;
  {// pockets vary. League passers get rid of it in just under three seconds, so most pockets last about that long, some collapse at once and a few hold up
    const u=Math.random(),b=u<.18?rnd(2.6,2.15):u<.76?rnd(3.3,2.6):u<.94?rnd(4.0,3.3):rnd(5.0,4.0);P.sack=Math.max(1.95,b+P.tired*.055+ME.pocket+(G.mo||0)*.12+(D_.rush+.15)*.7+(3-tm().rush)*.17-.012*l-nb*.25+(P.cov.startsWith('d8')?.6:0))}
  P.def=['C1','C2','S1','S2','N','M','W'].map(id=>({id,vx:0,vy:0,ph:rnd(6),job:c.a[id],lag:Math.max(.15,.30-.008*l+D_.lag+(3-tm().cov)*.022+(G.outs?.some(o=>o.i===id)?.07:0))*rnd(1.35,.7),m:id[0]==='C'||id==='N'?87:id[0]==='S'?93:109,rx:rnd(.09)}));
  placeDef();
  P.dl=[-5,-1.8,1.8,5].map((x,i)=>({x,y:1,sx:x,vx:0,vy:0,ph:rnd(6),blk:[0,1,3,4][i],edge:i%3===0?Math.sign(x):0,m:136,pw:rnd(1.18,.86)+l*.008}));
  P.ol=[-4.4,-2.2,0,2.2,4.4].map(x=>({x,y:-.6,sx:x,vx:0,vy:0,ph:rnd(6),m:142,pw:rnd(1.16,.88)}));P.rec.forEach((r,i)=>r.m=[90,90,114,90,99][i]);
  // who wins his block, and when
  const win=pick([0,3,0,3,1,2]),S0=Math.max(1.0,P.sack-.95);P.dl.forEach((d,i)=>d.shed=i===win?S0:S0+rnd(1.9,.35));
  const bz=P.def.filter(d=>d.job==='b');bz.forEach((d,i)=>{if(i===0&&(bz.length>1||d.id==='N')){d.blk=2;d.shed=S0+rnd(1.1,.2)}});
  P.qb={x:0,y:-5,vx:0,vy:0,ix:0,iy:0,moved:false,m:101};P.heat=0;P.scr=false;P.brk=1.9;P.wait=0;P.cr=cr;P.pc=cr?40-(kn_?30:PILE):G.off0??25;G.off0=null;
  P.open=P.rec.map(()=>0);
  P.pick=pickOn&&phys;mode='pre';if(!P.pick)hurryUp();on.event('huddle');on.ui()}
function placeDef(){const a=align(P.show),b=align(P.cov),J=COV[P.cov].a;
  // underneath zones go to whoever is nearest from left to right, so three receivers to one side do not leave a man running across the field to his spot
  const un=P.def.filter(d=>{d.job=J[d.id];d.mir=null;d.flt=null;d.rbd=0;d.rub=0;return Array.isArray(d.job)&&!d.job[2]&&d.id[0]!=='C'}),L=un.map(d=>d.job).sort((p,q)=>p[0]-q[0]);un.sort((p,q)=>(b[p.id][0]-b[q.id][0])*P.sg).forEach((d,i)=>d.job=L[i]);P.nd=P.def.filter(d=>d.job[2]===1).length;P.isM=mans.has(P.cov.slice(0,2));
  for(const d of P.def){[d.ax,d.ay]=a[d.id];[d.bx,d.by]=b[d.id];d.ax=clamp(d.ax,-SX,SX);d.bx=clamp(d.bx,-SX,SX);d.ay=Math.min(d.ay,EL()-1.5);d.by=Math.min(d.by,EL()-1.5);d.x=d.ax;d.y=d.ay;d.man=null}
  const back=P.rec[4];P.def.filter(d=>d.job==='r').forEach(d=>d.man=back);
  const mm=P.def.filter(d=>d.job==='m').sort((p,q)=>p.bx-q.bx),rr=P.rec.slice(0,4).sort((p,q)=>p.x-q.x);
  mm.forEach((d,i)=>d.man=rr[i])}
/* ---------- flags. Walked off from where the ball was snapped, never more than half the way to the goal line ---------- */
let fouls=false;export const setFouls=v=>{fouls=!!v};
const half=(yd,to)=>Math.max(1,Math.round(Math.min(yd,to/2))),throwFlag=f=>{P.foul=f;on.event('flag',f)};
/* while the play runs: a beaten blocker grabs, a defender gets there early */
function watchFouls(){if(!fouls||P.foul||P.kneel||P.spk||P.pr||P.k)return;
  if(mode==='air'&&!P.piT&&P.ball.r&&!P.ball.pop&&!P.tipped){const b=P.ball,T_=b.T-b.t;if(T_>.14&&T_<.5){const r=b.r,[m]=near(r);if(m<1&&r.y>1.5&&dist(b.to,r)<3.6&&!r.phys){P.piT=1;if(Math.random()<.075)throwFlag({k:'pass',on:'def',auto:true,spot:Math.round(Math.max(1,r.y)),at:[r.x,r.y]})}}}
  if(mode==='live'||mode==='run')for(const d of P.dl)if(d.beat&&!d.hT&&P.t-d.beat<.4){d.hT=1;const o=P.ol[d.blk];if(o&&!o.phys&&dist(o,d)<1.8&&Math.random()<(P.run?.010:.024)){throwFlag({k:'hold',on:'off',yd:10,at:[o.x,o.y]});break}}}
/* before the snap: the play never happens */
export function preFoul(k){if(mode!=='pre'||G.poss!=='us'||G.over)return false;const yd=half(5,G.yl);G.yl-=yd;G.togo+=yd;mode='done';P.kind='flag';P.gain=-yd;P.fail=false;P.lvUp=false;P.lost=false;P.car=null;P.disg='';P.yac=0;P.pick=false;P.foul={k,on:'off',yd,ruled:true,at:[rnd(3,-3),0]};P.msg=['False start, offense, '+yd+(yd===1?' yard':' yards'),'Same down, further back.'];P.at=performance.now();G.run=false;P.dead=0;on.event('flag',P.foul);on.event('end','flag');on.ui();return true}
/* the hard count. You bark, and somebody over there may jump. They learn: every one you use works less often than the last */
export const canHard=()=>mode==='pre'&&!P.pick&&!P.k&&!P.kneel&&!P.spk&&!P.hc&&!P.jump&&P.look>=P.brk+.25&&G.poss==='us'&&fouls;
export function hardCount(){if(!canHard())return false;P.hc=P.look;G.hcn=(G.hcn||0)+1;const big=G.down>=3&&G.togo<=5?.30:G.down>=3?.20:.13,u=Math.random();if(u<big/(1+.45*(G.hcn-1)))P.jump={d:P.dl[Math.random()*4|0],t:0};else if(u>.975)P.flz=P.look+.35;on.event('hard',P.jump);return true}
/* he is in the neutral zone. The play is dead before it starts */
function jumped(){const yd=half(5,100-G.yl);P.yl=G.yl;G.yl+=yd;G.togo-=yd;let first=false;if(G.togo<=0){first=true;G.down=1;G.togo=Math.min(10,100-G.yl)}mode='done';P.kind='flag';P.gain=yd;P.fail=false;P.lvUp=first;P.lost=false;P.car=null;P.disg='';P.yac=0;P.pick=false;P.foul={k:'off',on:'def',yd,ruled:true,at:[P.jump.d.x,0]};P.msg=['Offside, defense, '+yd+(yd===1?' yard':' yards')+(first?', first down':''),'He jumped at your hard count.'];P.at=performance.now();G.run=false;P.dead=0;on.event('flag',P.foul);on.event('end','flag');on.ui()}
/* the other side takes the penalty when it is worth more than what happened. True when the play does not count */
function judged(kind,y){const f=P.foul,us=f.on==='def',lost=kind==='pick'||kind==='fum'&&P.fum?.def;if(f.ruled)return false;f.ruled=true;/* a late hit on a pass that was caught is walked off from the end of the play, and the catch counts */if(f.k==='rough'&&(kind==='catch'||kind==='td')){if(kind==='td'){f.no=true;return false}f.add=half(15,100-P.yl-Math.max(0,y));return false}const auto=!!f.auto,yd=f.spot!=null?Math.max(1,Math.min(f.spot,99-P.yl)):half(f.yd,us?100-P.yl:P.yl);
  if(us){const good=yd>=G.togo||auto;if(kind==='td'||!lost&&kind!=='sack'&&(y>=G.togo||y>=yd&&!good||y>yd)){f.no=true;return false}}
  else if(lost||kind==='sack'&&y<=-6||kind!=='td'&&(G.down>=4&&y<G.togo||y<=0&&G.down>=3)){f.no=true;return false}
  const NM={off:'Offside, defense',hold:'Holding, offense',pass:'Pass interference, defense',rough:'Roughing the passer, defense'}[f.k];if(P.rel!=null&&!P.scr&&!P.ho)G.att=Math.max(0,G.att-1);mode='done';P.kind='flag';P.fail=false;const d=us?yd:-yd;G.yl=clamp(P.yl+d,1,99);G.togo-=G.yl-P.yl;let first=false;if(us&&(auto||G.togo<=0)){first=true;G.down=1;G.togo=Math.min(10,100-G.yl)}
  P.lvUp=first;P.lost=false;P.gain=d;P.disg='';P.yac=0;P.msg=[NM+', '+yd+(yd===1?' yard':' yards')+(first?', first down':''),us?'':'The play does not count. Same down, further back.'];P.at=performance.now();G.run=false;quarter();settle();on.event('end','flag');on.ui();return true}
/* ---------- momentum, -1 to 1. It fades by itself. Theirs makes their crowd louder and their rush a touch quicker, yours does the opposite ---------- */
export const swing=x=>{G.mo=clamp((G.mo||0)*.94+x,-1,1)};
function mood(k){const g=P.gain||0,b=G.down>=3?1.3:1;swing(k==='td'?.45:k==='pick'||k==='fum'&&P.lost?-.5:k==='fum'?-.05:k==='sack'?-.22*b:P.lost?-.35:k==='flag'?(g>0?.06:-.10):P.lvUp?.10+Math.min(.15,Math.max(0,g-8)*.01):k==='catch'||k==='rush'?clamp((g-3)*.015,-.08,.10):-.05*b)}
/* on the road a big down can be too loud to change the play. A quiet crowd is something you earn */
let road=false;export const setRoad=v=>{road=!!v};
/* hurt men. outs: which receiver spot, and for how many more snaps somebody else has it */
export const hurt=(i,n)=>{(G.outs||(G.outs=[])).push({i,n});G.run=false;G.hurtN=(G.hurtN||0)+1};
export const healed=()=>{const b=[];for(const o of G.outs||[])if(--o.n<=0)b.push(o.i);if(b.length)G.outs=G.outs.filter(o=>o.n>0);return b};
/* the coin. first: who has the ball now. The other side has it after the half */
export function toss(first){G.first=first;if(first==='them')kickoff('them')}
/* two minutes, down four, one drive */
export function drill(){Object.assign(G,{q:4,t:120,us:17,them:21,to:3,run:false,mo:0});series(25);newPlay()}
export function snap(){if(mode!=='pre')return;if(P.pick){choosePlay(suggest()[0]);return}if(phys&&(P.look<P.brk||P.look<(P.rdy||0)||P.mo&&!P.mo.dn)){P.ask=true;return}if(P.mo)P.mo.r.x=P.mo.to;if(P.isM&&!P.run)for(const r of P.rec)if(r.ch){r.pts=r.ch.pts;r.stop=r.ch.stop;runRoute(r)}P.nb=box();G.tend=(G.tend||0)*.74+(P.run?.26:0);mode='live';P.t=0;G.dl=0;/* now and then a rusher goes too early. The flag is out and the play goes on: nothing to lose */if(fouls&&!P.kneel&&!P.spk&&Math.random()<.016){const d=P.dl[Math.random()*4|0];d.y-=.5;throwFlag({k:'off',on:'def',yd:5,at:[d.x,d.y]})}if(P.hq){P.qb.x=0;P.qb.y=-5}for(const i of G.outs||[])if(P.rec[i.i])P.rec[i.i].bk=1;on.event('snap');on.ui()}
const gauss=()=>Math.sqrt(-2*Math.log(1-Math.random()*.9999))*Math.cos(6.2832*Math.random());
// where the receiver will be when a ball thrown now gets there
export const lead=(r,touch)=>{const q=P.qb;let T=.5,l;for(let i=0;i<12;i++){l=routeAt(r,P.t+T);T=Math.max(.32,dist(q,l)/(touch?15:(l.y>16?20.5:24)*ME.ball))}return{x:l.x,y:l.y,T}};
export const REACH=3.2; // how far, in yards, the ball can be placed away from the receiver's path
// how far a man already running can bend his path to meet a ball put somewhere else
const bend=T=>Math.min(3.3*T+.35,2.3*T*T+.35);
/* Feet and accuracy. Climbing or sliding in the pocket costs nothing, up to about 8 mph. Past that it is a throw on the run:
   easiest on the way to where he is running, hardest back across his body */
export const RUNP=.36,onRun=(q,l)=>{const v=Math.hypot(q.vx,q.vy),d=dist(q,l)||1,f=v?((l.x-q.x)*q.vx+(l.y-q.y)*q.vy)/(d*v):0;return clamp((v-3.8)/1.6,0,1)*(1-.45*f)};
export function throwTo(r,touch=false,ox=0,oy=0){if(mode!=='live'||P.t<.35||P.scr||P.run||P.qb.phys)return;{const h=G.tgs||(G.tgs=[]);h.push(r.i);if(h.length>14)h.shift()}P.rel=P.t;
  const q=P.qb,l=lead(r,touch),d=dist(q,l),run=onRun(q,l),rushd=clamp((P.heat-.52)/.45,0,1),deep=clamp((d-20)/26,0,1),sg=(.12+.80*rushd*rushd*ME.heat+RUNP*run+.75*deep*deep*ME.deep+slick*2.2*ME.wet)*ME.sg*(G.q>=4?ME.late:1);
  P.why=run>.35?'on the move':rushd>.55?'under pressure':'';P.aimed=Math.hypot(ox,oy)>.3;
  const aim={x:clamp(l.x+ox,-25.2,25.2),y:Math.min(l.y+oy,EL())},to={x:clamp(aim.x+gauss()*sg,-26.5,26.5),y:Math.min(aim.y+gauss()*sg*1.2,EL()+.7)},T=Math.max(.32,dist(q,to)/(touch?15:(l.y>16?20.5:24)*ME.ball));
  const go=Math.min(1,bend(T)/Math.max(.01,Math.hypot(aim.x-l.x,aim.y-l.y))),res=Math.max(0,dist(to,aim)-(.72*T+.06))+dist(aim,l)*(1-go);
  P.ball={rel:Math.min(.2,T*.3),from:{x:q.x,y:q.y},to,aim,res,route:{x:l.x,y:l.y},T,t:0,t0:P.t,r,touch,hz:touch?2.12:1.42,peak:Math.max(.35,dist(q,l)**2/(touch?95:190))};mode='air';G.att++;on.event('throw');on.ui()}
/* What a body can do. In yards and seconds: how hard he can speed up from a stand, brake, and cut, which is about one g for a light man on good cleats and less for a heavy one.
   Speeding up fades the faster he goes, and all three share the same grip, so nobody turns at full speed without slowing down first */
const BD_={};export const bodyOf=m=>BD_[m]||(BD_[m]=(()=>{const u=clamp((m-87)/55,0,1);return{f:mix(8.8,6.6,u),b:mix(10.2,8.0,u),l:mix(10.8,8.2,u)}})());
export function legs(a,ax,ay,dt,B,k=1){const v=Math.hypot(a.vx,a.vy),g=(grip*.45+.55)*k*dt;if(v<1.1){const m=Math.hypot(ax,ay),c=B.f*1.2*g;return m>c?c/m:1}const ux=a.vx/v,uy=a.vy/v,al=ax*ux+ay*uy,la=ay*ux-ax*uy,q=Math.hypot(al/((al>0?B.f*(1.08-.72*Math.min(1,v/9.4)):B.b)*g),la/(B.l*g));return q>1?1/q:1}
function steer(d,x,y,sp,dt,acc=19){x=clamp(x,-SX,SX);y=Math.min(y,EL()-.2);const dx=x-d.x,dy=y-d.y,m=Math.hypot(dx,dy)||1,B=bodyOf(d.m||95),lock=d.eng||d.held>0;
  // he runs with a moving target instead of always chasing where it was
  let fx=0,fy=0;if(d.tq===P&&P.t-d.tt<.05){const ux=(x-d.tx)/dt,uy=(y-d.ty)/dt;if(Math.hypot(ux,uy)<11){const k=1-Math.exp(-dt*10);d.fx+=(ux-d.fx)*k;d.fy+=(uy-d.fy)*k}fx=d.fx;fy=d.fy}else d.fx=d.fy=0;d.tq=P;d.tt=P.t;d.tx=x;d.ty=y;
  const v=lock?Math.min(sp,m*4.5):Math.min(sp,m*4.5,Math.sqrt(1.5*B.b*m)+.15);let vx=dx/m*v+(lock?0:fx*FF),vy=dy/m*v+(lock?0:fy*FF);if(vx*d.x>0){const w=Math.sqrt(1.3*B.b*Math.max(0,25.7-Math.abs(d.x)));vx=clamp(vx,-w,w)}const V_=Math.hypot(vx,vy);if(V_>sp){vx*=sp/V_;vy*=sp/V_}
  let ax=(vx-d.vx)*Math.min(1,dt*9),ay=(vy-d.vy)*Math.min(1,dt*9);const a=Math.hypot(ax,ay);
  if(lock){const lim=acc*(grip*.45+.55)*dt;if(a>lim){ax*=lim/a;ay*=lim/a}}else{const k=legs(d,ax,ay,dt,B,Math.min(1.06,.45+acc/36));if(phys&&k<.6&&mode!=='done'&&Math.hypot(d.vx,d.vy)>5.2&&Math.random()<dt*(slick*2.6+.006)*Math.min(2,1/k-1.5))on.event('slip',d);ax*=k;ay*=k}
  d.vx+=ax;d.vy+=ay;d.x+=d.vx*dt;d.y+=d.vy*dt}
const FF=.72,RUNB={f:9.4,b:10.6,l:11.4};
const chase=(d,c,sp,dt,acc,lead=1)=>{const t=Math.min(1.5,dist(d,c)/sp)*.92*lead;steer(d,c.x+c.vx*t,c.y+c.vy*t,sp,dt,acc)};
/* They cannot turn on a dime, so they play with their heads: am and az are how far ahead (seconds) they read a route in man and in zone, rd how much sooner they break on a throw, r1 and r2 how close they must be to knock it down or bother it */
const T0_={am:.40,az:.40,rd:.12,r1:1.25,r2:2.7};export const TUNE={bat:.36,mid:.26,int:.052,up:.05,...T0_};export const easy=()=>Object.assign(TUNE,{am:0,az:0,rd:-.10,r1:.75,r2:1.3});
function moveDef(d,dt){if(d.phys)return;if(reads(d,dt))return;
  const b=P.ball;if(d.stun>0){d.stun-=dt;const k=Math.exp(-dt*(d.fell?6:1.6));d.vx*=k;d.vy*=k;d.x+=d.vx*dt;d.y+=d.vy*dt;return}
  const v=D_.v,L_=G.level;
  if(mode==='run'){if(P.run&&!(d.held>0)){if(d.ang==null){d.ang=1-RUNT.ang*Math.random()**2;d.wide=Math.random()<RUNT.miss?(Math.random()<.5?-1:1)*rnd(3.4,1.8):0}if(d.wide&&dist(d,P.car)<2.4&&d.y<P.car.y+1.2)d.wide=0;const c_=P.car;return chase(d,d.wide?{x:c_.x+d.wide,y:c_.y,vx:c_.vx,vy:c_.vy}:c_,(RUNT.sp+(d.id[0]==='C'||d.id[0]==='S'?.35:0)+L_*.03)*v,dt,26,d.ang)}return chase(d,P.car,d.held>0?3.1:(9.0+L_*.03)*v,dt,d.held>0?13:30)}
  if(P.scr&&d.job!=='b'&&(P.qb.y>-1||!d.man||dist(d,P.qb)<11))return chase(d,P.qb,8.3*v,dt,24);
  if(d.job==='b')return;
  // the throw is in the air: everybody sees it and goes. The close ones play the ball, the rest rally to where the runner will be
  if(b&&b.t>Math.max(.08,.24-TUNE.rd-.008*L_+D_.read+(3-tm().cov)*.022)+(d.rx||0)+ME.see){const D=dist(d,b.to),left=Math.max(.05,b.T-b.t);if(D<13||D<left*9.5)return steer(d,b.to.x,b.to.y+(d.job[2]&&D>2.4?.7:0),(8.4+L_*.02)*v,dt,26);return steer(d,b.to.x*.85+d.x*.15,b.to.y+3.2,8.0*v,dt,22)}
  if(d.man){const now=d.man;
    // two receivers crossing close together: the man chasing has to run around the traffic
    if(d.rub>0)d.rub-=dt;else if(now.y<9&&P.t>.5&&!d.rbd)for(const r of P.rec)if(r!==now&&Math.hypot(r.x-d.x,r.y-d.y)<1.5&&Math.sign(r.vx||0)!==Math.sign(now.vx||0)&&Math.abs(now.vx||0)>3){d.rub=.42;d.rbd=1;break}
    const g=routeAt(now,P.t-d.lag*(P.nd<2?.80:1)*(now.i===P.hot?.80:1)+TUNE.am),over=now.y>9?.9:.1,lev=P.nd===1?.85:.55,in_=clamp(-now.x*.05,-lev,lev);return steer(d,g.x+in_,Math.max(g.y+over,Math.min(d.by,now.y+3)),(d.rub>0?3.6:8.6)*v,dt,d.rub>0?12:25)}
  const R_=P.t>.4?P.rec.map(r=>{const f=routeAt(r,P.t+TUNE.az);return{x:f.x,y:f.y,vx:r.vx,vy:r.vy,i:r.i}}):P.rec,z=d.job,zx=z[0]*P.sg,zy=z[1],sd=Math.sign(zx)||1;let tx=zx,ty=zy;
  if(P.pa&&d.id[0]!=='C'){if(d.bite==null||d.biteP!==P){d.biteP=P;d.bite=(z[2]?.30:.62)*rnd(1.35,.55)*ME.bite+(G.tend||0)*.55-L_*.008}if(P.t<d.bite)return steer(d,d.bx*.92,Math.max(d.by-(z[2]?1.4:3.2),1.8),z[2]?2.6:4.4,dt,14)}
  // zone defenders read the passer's eyes, and cheat toward whatever he stares at
  const gz=P.gaze!=null&&P.t>.6?clamp(P.qb.x+P.gaze*(d.y-P.qb.y)-zx,-6,6)*Math.min(1,(P.t-.6)*1.4)*(z[2]?.30:.26)*(1+L_*.02)*ME.gaze:0;
  if(z[2]){ // deep: nobody gets behind him. One man, he stays over the top of him. Two at once, he has to split them
    const cb=d.id[0]==='C',w=cb?7:P.nd>=4?7:P.nd===3?(Math.abs(zx)<6?11:8):P.nd===2?14:15,T=R_.filter(r=>r.y>6.5&&Math.abs(r.x-zx)<w&&((r.vy||0)>2.2||r.y>10)).sort((a,b)=>b.y-a.y),h=T[0],h2=T[1];
    // quarters safety: the inside man breaking at ten to twelve is his to drive on, and that is what the post behind him is for
    if(P.nd>=4&&d.id[0]==='S'){const q=R_.find(r=>r.i>0&&r.i<3&&r.y>8.5&&r.y<15&&(r.vy||0)<2.4&&Math.abs(r.x-d.x)<9);if(q&&d.mir==null)d.mir=Math.random()<.62-L_*.012?1:0;if(q&&d.mir)return steer(d,q.x,q.y+1.2,7.6*v,dt,21)}
    if(h){const both=!cb&&h2&&h.y-h2.y<8&&Math.abs(h.x-h2.x)>4;tx=both?mix(zx,(h.x+h2.x)/2,.7):mix(zx,h.x,P.nd===2&&!P.isM&&h.x*sd>Math.abs(zx)+1?.42:.74);ty=Math.max(zy,h.y+(both?1.6:2.4))}
    return steer(d,tx+gz,ty,8.0*v,dt,21)}
  if(d.id[0]==='C'){ // flat corner in two deep: sink under the outside man until somebody threatens the flat, then come up and hit it
    const F_=R_.filter(r=>r.y>-1.5&&r.y<7.5&&r.x*sd>9.5&&(P.t>.9)&&((r.vy||0)<3.4)).sort((a,b)=>dist(a,d)-dist(b,d))[0],up=R_.filter(r=>r.y>7&&r.x*sd>9).sort((a,b)=>b.y-a.y)[0];
    if(F_)return steer(d,mix(zx,F_.x,.82),F_.y+.9,7.4*v,dt,21);if(up)return steer(d,mix(zx,up.x,.6)+gz,Math.min(12.5,up.y-1),7.2*v,dt,20);return steer(d,zx+gz,zy,6.4*v,dt,18)}
  if(Math.abs(zx)>=10.4){ // curl to flat: wall off the slot, get under the curl, and drive on the flat only when it is thrown at or nothing is behind him
    const lo=R_.filter(r=>r.y>-1.5&&r.y<6.6&&r.x*sd>8.5&&P.t>.8).sort((a,b)=>Math.abs(b.x)-Math.abs(a.x))[0],hi=R_.filter(r=>r.y>=6.6&&r.y<17&&r.x*sd>7&&Math.abs(r.x-zx)<9&&(r.vy||0)<4.5).sort((a,b)=>dist(a,d)-dist(b,d))[0];
    if(d.flt==null&&lo)d.flt=Math.random()<.74-L_*.012?1:0;if(lo&&(!hi||d.flt))return steer(d,mix(zx,lo.x,.78),lo.y+1,7.1*v,dt,20);if(hi)return steer(d,mix(zx,hi.x,.66)+gz,Math.min(11,hi.y-1),7.1*v,dt,20);return steer(d,zx+gz,Math.min(10,zy+P.t*1.4),6.4*v,dt,18)}
  // hook and middle: carry a seam to twelve, get under anything breaking in behind, and let the shallow crosser go to the next man
  const S_=R_.filter(r=>r.y>5.5&&r.y<17.5&&Math.abs(r.x-zx)<7.5).sort((a,b)=>dist(a,d)-dist(b,d))[0],lo=R_.filter(r=>r.y>1&&r.y<=5.5&&Math.abs(r.x-zx)<6.5&&r!==S_).sort((a,b)=>dist(a,d)-dist(b,d))[0],bite=lo&&(!S_||dist(lo,d)+1.2<dist(S_,d));
  if(bite){tx=mix(zx,lo.x,.55);ty=mix(zy,lo.y+1,.62)}else if(S_){tx=mix(zx,S_.x,.62);ty=clamp(S_.y-.8,zy-1,12.5)}
  steer(d,tx+gz,ty,7.0*v,dt,20)}
/* The quarterback goes where you push him. Without input he takes his drop. */
function moveQB(dt){const q=P.qb;if(q.phys||P.run&&!P.scr&&mode==='live')return;const m=Math.hypot(q.ix,q.iy);if(m>.12)q.moved=true;let tx=0,ty=0;
  if(m>.12){const k=Math.min(1,m)/m,sp=(q.iy<-.3?4.3:5.5)*(P.run?1.13:1)*ME.run;tx=q.ix*k*sp;ty=q.iy*k*sp}else if(!q.moved&&P.t<1.15&&!P.run)ty=-(7.3+q.y)*3.4;
  if(mode!=='live'){tx*=.25;ty*=.25}
  const ax=tx-q.vx,ay=ty-q.vy,k_=legs(q,ax,ay,dt,RUNB,1.12);q.vx+=ax*k_;q.vy+=ay*k_;q.x+=q.vx*dt;q.y=clamp(q.y+q.vy*dt,Math.max(-17,.5-P.yl-6),EL())}
/* Rushers fight through a block, shed it, then have to run you down. */
function rush(dt){const q=P.qb,t=P.t,calm=mode==='air'&&P.ball.t>.55;let heat=9;
  const rs=[...P.dl,...P.def.filter(d=>d.job==='b')];
  for(const d of rs){if(d.phys)continue;if(d.stun>0){d.stun-=dt;const k=Math.exp(-dt*1.6);d.vx*=k;d.vy*=k;d.x+=d.vx*dt;d.y+=d.vy*dt;continue}const D=dist(d,q)||.01,ux=(q.x-d.x)/D,uy=(q.y-d.y)/D,o=d.blk!=null?P.ol[d.blk]:null;
    if(o&&!d.beat){if(Math.abs(q.x)>4.6||q.y>-3.4)d.shed-=dt*1.3;
      const g=dist(d,o);d.eng=g<1.35&&t>.2;
      if(t>d.shed&&d.eng||P.scr){d.beat=t;d.side=Math.sign((d.x-o.x)*-uy+(d.y-o.y)*ux)||(Math.random()<.5?-1:1);if(d.edge)d.side=d.edge*(uy<0?1:-1)*1}
      else if(d.eng){const pr=clamp(t/d.shed,0,1),sw=Math.sin(t*3.1+d.ph)*.45,pw=mix(.95,1.25,pr);// strength against strength: the pair moves as one mass, and whoever is pushing harder decides which way it goes
        const ad=(d.pw||1)*(1+.22*Math.sin(t*2.3+d.ph)),ao=(o.pw||1)*(1+.15*Math.sin(t*1.9+o.ph)),f=(ad*d.m*8.6-ao*o.m*7.5)/(d.m+o.m);d.dr=clamp((d.dr||0)+(f-(d.dr||0)*2.2)*dt,-1.1,2.1);const v=mix(d.dr,1.25,pr*pr)+.35;if(!d.ev&&t>.9){if(d.dr<-.55&&Math.random()<dt*.22){d.ev=1;on.event('pancake',{who:d,by:o})}else if(d.dr>1.25&&Math.random()<dt*.30){d.ev=1;d.beat=t;d.side=Math.random()<.5?-1:1;on.event('pancake',{who:o,by:d})}}
        steer(d,d.x+(ux*v-uy*sw+q.vx*.12)*.4,d.y+(uy*v+ux*sw)*.4,Math.max(.5,Math.abs(v)+.7),dt,11)}
      else{const w=d.edge?1.5:0;steer(d,o.x+(d.edge||0)*.5-ux*.8,o.y-uy*.8+.1,4.6,dt,13)}
      heat=Math.min(heat,Math.max(0,d.shed-t)+Math.max(0,D-1)/5.4)}
    else{ // free runner
      const since=d.beat?t-d.beat:t;let sp=d.beat?(7.1+G.level*.03)*D_.v*(1-(P.tired||0)*.012):clamp(Math.hypot(d.bx,d.by+7)/(P.sack-.45),4.2,7);if(D<3.4)sp=Math.max(sp,7.2*D_.v);if(calm)sp=1.2;
      if(d.beat&&since<.34&&o){const k=d.side;steer(d,d.x+(ux*.75-uy*k*.9),d.y+(uy*.75+ux*k*.9),5.2,dt,30)}
      else if(!d.beat&&D>4.5&&d.id){const s=d.id==='M'?-1:d.id==='N'?Math.sign(d.bx):1;steer(d,q.x+s*Math.min(3.4,D*.42),q.y+D*.30,sp,dt,16)}
      else chase(d,q,sp,dt,15+G.level*.2);
      heat=Math.min(heat,Math.max(0,D-1)/sp)}}
  P.heat=mix(P.heat,clamp(1-heat/3.4,0,1),Math.min(1,dt*7));
  // blockers stay between their man and the ball
  P.ol.forEach((o,i)=>{if(o.phys)return;const d=rs.find(r=>r.blk===i&&!r.phys);
    if(!d){const n=P.dl[1].shed<P.dl[2].shed?P.dl[1]:P.dl[2];return steer(o,mix(0,n.x,.45),Math.min(-1.5,n.y-1.25),2.6,dt,9)}
    const D=dist(d,q)||1,ux=(q.x-d.x)/D,uy=(q.y-d.y)/D;
    if(d.beat){const s=t-d.beat;return s<.5?steer(o,d.x,d.y,2.2,dt,9):steer(o,d.x,d.y,3.8,dt,9)}
    const set=-2.0*clamp(t/.55,0,1)-.5,ty=d.y+uy*.90;steer(o,d.x+ux*.90+(d.edge||0)*.12,t<1&&!d.eng?Math.min(ty,set):ty,d.eng?3.4:4.4,dt,d.eng?24:16)});
}
/* nobody walks through anybody */
function bump(dt){const A=[...P.ol,...P.dl,...P.def,P.qb];const hit=(a,b,R0,stiff)=>{const dx=b.x-a.x,dy=b.y-a.y,m=Math.hypot(dx,dy);if(m>R0||m<1e-4)return;const nx=dx/m,ny=dy/m,wa=a.phys?0:1/(a.m||95),wb=b.phys?0:1/(b.m||95),w=wa+wb;if(!w)return;const k=(R0-m)*Math.min(1,dt*stiff)/w;a.x-=nx*k*wa;a.y-=ny*k*wa;b.x+=nx*k*wb;b.y+=ny*k*wb;
    const vn=((b.vx||0)-(a.vx||0))*nx+((b.vy||0)-(a.vy||0))*ny;if(vn<0){const J=-vn*.62/w;a.vx-=nx*J*wa;a.vy-=ny*J*wa;b.vx+=nx*J*wb;b.vy+=ny*J*wb;if(-vn>2.2){a.jolt=[-nx*-vn,-ny*-vn];b.jolt=[nx*-vn,ny*-vn];if(-vn>3.6&&P.t-(P.crk||-9)>.12){P.crk=P.t;on.event('pads',{x:(a.x+b.x)/2,y:(a.y+b.y)/2,v:-vn})}}}};
  for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++)hit(A[i],A[j],.74,16);
  for(const r of P.rec)for(const d of P.def){if(d===P.pk&&mode==='ret')continue;hit(d,r,.62,14)}}
const hunters=()=>[...P.dl.map(d=>[d,d.beat?1.02:.86]),...P.def.map(d=>[d,1.02])];
function contact(){const q=P.qb;for(const[d,r]of hunters())if(!(d.stun>0)&&!d.phys&&dist(d,q)<(q.jk>0?r*.74:r)){const rvx=d.vx-q.vx,rvy=d.vy-q.vy;let hx=d.vx*1.0+(q.x-d.x)*3.2,hy=d.vy*1.0+(q.y-d.y)*3.2;const m=Math.hypot(hx,hy)||1;return{x:hx/m,y:hy/m,v:clamp(Math.hypot(rvx,rvy),2.2,9),by:d}}return null}
/* linemen drift out of the passer's line of sight once the ball is gone, so you can watch your throw */
/* bodies meet. From here the physics engine carries both men until somebody is down, or the runner tears free */
function engage(d,c){if(d.phys)return;const first=!c.phys,vx=(d.vx||0)-(c.vx||0),vy=(d.vy||0)-(c.vy||0);d.phys=true;if(first){c.phys=true;P.fp=c.y;P.ht=0;P.tk=d;const hx=(d.vx||0)+(c.x-d.x)*2,hy=(d.vy||0)+(c.y-d.y)*2,m=Math.hypot(hx,hy)||1;P.hit={x:hx/m,y:hy/m,v:clamp(Math.hypot(vx,vy),2.2,12),by:d}}on.event('tackle',{by:d,on:c,first})}
// the men who can bring down whoever has the ball
const foes=c=>mode==='ret'?[...P.rec,...P.ol,P.qb]:[...P.def,...P.dl];
export const carrier=()=>mode==='run'?P.car:mode==='ret'?P.ret:mode==='live'?P.qb:null;
function held(c,dt){// he can also go down without being tackled, tripped by a body: progress counts from there
  if(!Number.isFinite(P.fp)||P.fp===null)P.fp=c.y;P.ht=(P.ht||0)+dt;P.fp=mode==='ret'?Math.min(P.fp,c.y):Math.max(P.fp,c.y);let n=0;for(const d of foes(c))if(d.phys)n++;if(n<5)for(const d of foes(c))if(!d.phys&&!(d.stun>0)&&!d.eng&&dist(d,c)<1.22&&n<5){engage(d,c);n++}
  if(P.ht>2.3&&Math.hypot(c.vx||0,c.vy||0)<.7){P.stood=true;downed()}}
export function downed(){const c=carrier();if(!c)return;const y=P.fp!=null?(mode==='ret'?Math.min(P.fp,c.y):Math.max(P.fp,c.y)):c.y;if(mode==='live')return end(y>=0?'rush':'sack',y>=0?Math.floor(y+.3):Math.min(-1,Math.round(y)));end(mode==='ret'?'pick':'catch',Math.round(y))}
// he ran through it
export function freed(vx,vy){const c=carrier();if(!c||!c.phys)return;c.phys=false;c.vx=vx;c.vy=vy;c.stum=.30;P.broke=(P.broke||0)+1;P.hit=null;P.fp=null;on.event('broke',{on:c})}
/* a loose ball. lb is where the physics engine says it is */
export const lb={x:0,y:0,h:0,v:0};
export function fumble(who){const c=carrier();if(!c||mode==='done')return;P.fum={by:who,from:mode,t:0,c};if(mode==='run'&&!P.pr){if(P.ho)G.rush+=Math.round(c.y);else{if(!P.scr)G.cmp++;G.yds+=Math.round(c.y)}}mode='loose';on.event('fumble',P.fum);on.ui()}
function scramble(dt){const F=P.fum;F.t+=dt;const O=[...P.rec,...P.ol,P.qb],D=[...P.def,...P.dl];for(const a of[...O,...D]){if(a.phys)continue;if(a.stun>0){a.stun-=dt;continue}const q=dist(a,lb);if(q<16)steer(a,lb.x+(lb.vx||0)*.25,lb.y+(lb.vy||0)*.25,q<1.6?4.2:6.6,dt,18);
    if(F.t>.38&&q<.85&&lb.h<1.5&&lb.v<7&&Math.random()<dt*(lb.h<.5?3.4:1.6)){F.rec=a;F.def=D.includes(a);on.event('recover',a);const y=clamp(Math.round(lb.y),1-P.yl,99-P.yl);return end('fum',y)}}
  if(Math.abs(lb.x)>26.67||F.t>7||P.yl+lb.y>109||P.yl+lb.y<-9){F.def=false;F.oob=true;end('fum',clamp(Math.round(Math.min(lb.y,F.c.y)),1-P.yl,99-P.yl))}}
/* an interception is live: he brings it back, and your side has to tackle him */
function startReturn(w){P.pk=w;P.ret=w;P.rt=0;P.pky=w.y;w.phys=false;mode='ret';on.event('pick',w);on.ui()}
function runBack(dt){const c=P.ret,pr=!!P.pr;P.rt+=dt;
  if(pr){ // covering a kick: some men overrun it, and anybody a blocker gets his hands on is held up for a while
    const O=[...P.rec,...P.ol,P.qb],busy=new Set();for(const f of O){if(f.wide==null||f.wp!==P){f.wp=P;f.wide=Math.random()<.42?(Math.random()<.5?-1:1)*rnd(3.6,1.8):0;f.shed_=rnd(2.6,.5);f.hld=0;f.held=0}f.held=0}
    for(const d of[...P.def,...P.dl]){if(d===c||d.phys)continue;let t=null,m=18;for(const f of O){if(busy.has(f)||f.phys||f.hld>f.shed_||f.y>c.y+1.5)continue;const q=dist(f,d)+dist(f,c)*.4;if(q<m){m=q;t=f}}if(!t){steer(d,c.x*.6+d.x*.4,c.y-5,5.8,dt,12);continue}busy.add(t);const D=dist(t,c)||1;steer(d,t.x+(c.x-t.x)/D*.6,t.y+(c.y-t.y)/D*.6,6.9,dt,18);if(dist(d,t)<1.2){t.held=1;t.hld+=dt}}
    for(const f of O){if(f.phys)continue;f.jk=0;if(f.wide&&(dist(f,c)<2.2||f.y>c.y+1))f.wide=0;chase(f,f.wide?{x:c.x+f.wide,y:c.y,vx:c.vx,vy:c.vy}:c,f.held?2:P.rec.includes(f)?7.9:P.ol.includes(f)?6.3:5.8,dt,f.held?12:22)}}
  else{for(const r of P.rec)if(!r.phys){r.jk=0;chase(r,c,7.4,dt,20)}for(const a of[...P.ol,P.qb])if(!a.phys&&!(a.stun>0)&&P.rt>.35)chase(a,c,a===P.qb?5.6:5.2,dt,13);
  for(const d of[...P.def,...P.dl])if(d!==c&&!d.phys){const t=[...P.rec,...P.ol].filter(q=>!q.phys).map(q=>[dist(q,c)+dist(q,d)*.4,q]).sort((a,b)=>a[0]-b[0])[0];if(t&&t[0]<14)steer(d,mix(t[1].x,c.x,.3),mix(t[1].y,c.y,.3),6.2,dt,14);else steer(d,c.x*.6+d.x*.4,c.y-4,5.5,dt,12)}}
  if(c.phys){held(c,dt);if(mode!=='ret')return}else{let ax=0;for(const f of foes(c)){if(f.phys)continue;const q=dist(f,c);if(q<8&&f.y<c.y+1)ax+=(c.x-f.x)/q*(8-q)*.34}const k=clamp(ax-c.x*.02,-.9,.9);steer(c,c.x+k*4,c.y-4,P.rt<.35?3:pr?8.2:7.3,dt,pr?19:15);
    let m=99,w=null;for(const f of foes(c)){if(f.phys)continue;const q=dist(f,c);if(q<m){m=q;w=f}}if(m<1.1&&P.rt>.2){if(phys)engage(w,c);else return end('pick',Math.round(c.y))}}
  if(P.yl+c.y<=0){P.six=true;return end('pick',-P.yl)}if(Math.abs(c.x)>26.4){P.oob=true;end('pick',Math.round(c.y))}}
function lane(dt){const f=P.car||(P.kind==='pick'?P.pk:null)||P.ball&&P.ball.to;if(!f||P.late||P.scr)return;const q=P.qb,L=dist(f,q)||1,ux=(f.x-q.x)/L,uy=(f.y-q.y)/L;for(const a of[...P.dl,...P.ol,...P.def]){if(a===f)continue;if(a.lq!==P){a.lq=P;a.lx=a.ly=0}const e=1-Math.exp(-dt*7);let wx=0,wy=0;const dx=a.x-q.x,dy=a.y-q.y,s=dx*ux+dy*uy;if(!(s<.2||s>Math.min(8,L-3))){const l=dx*uy-dy*ux,w=clamp(1.15-Math.abs(l),0,1)*3.4*(s<2.5?1.35:1),k=Math.sign(l)||1;wx=uy*k*w;wy=-ux*k*w}a.lx+=(wx-a.lx)*e;a.ly+=(wy-a.ly)*e;a.x+=a.lx*dt;a.y+=a.ly*dt}}
/* once the ball is caught, the other receivers find somebody to block */
function blocks(dt){const c=P.car,busy=new Set();if(!P.run)for(const d of P.def)d.held=0;for(const r of P.rec){if(r===c||r.phys)continue;let b=null,m=9;for(const d of P.def){if(busy.has(d)||d.phys||d.stun>0||d.tk_&&d.held||dist(d,c)>13||(d.hld||0)>.42)continue;const q=dist(d,r)+dist(d,c)*.25;if(q<m){m=q;b=d}}
    if(b){busy.add(b);const D=dist(b,c)||1,x=b.x+(c.x-b.x)/D*.55,y=b.y+(c.y-b.y)/D*.55;steer(r,x,y,7,dt,17);if(dist(b,r)<1.12){b.held=1;b.hld=(b.hld||0)+dt;r.blkd=b}else r.blkd=null}else{r.blkd=null;steer(r,r.x+(c.x-r.x)*.05,r.y+4,5.4,dt,14)}}}
export const runner=()=>mode==='run'?P.car:mode==='live'&&(P.scr||P.qb.phys)?P.qb:null;
/* a hard cut that can leave a tackler grabbing air. Best when he is a step or two away. */
export const jukeWait=()=>{const c=runner();return !P||!c||c.phys?0:Math.max(0,ME.cool-(P.t-(P.jkT??-9)))};
export function juke(sx=0){const c=runner();if(!c)return false;if(c.phys){on.event('fight',c);return true}if(P.t-(P.jkT??-9)<ME.cool||(mode==='run'&&P.rt<.05))return false;let b=null,m=99;for(const d of[...P.def,...P.dl]){const q=dist(d,c);if(!(d.stun>0)&&!d.phys&&q<m){m=q;b=d}}
  const s=Math.abs(sx)>.25?Math.sign(sx):Math.sign(c.x-(b?b.x:0))||1;P.jkT=P.t;c.jk=.40;c.jks=s;if(Math.random()<slick*1.9){c.stum=.62;P.slipd=(P.slipd||0)+1;on.event('lost',c)}let got=0;for(const d of[...P.def,...P.dl]){const q=dist(d,c);if(q<3.5&&!(d.stun>0)&&Math.random()<(q>1.0&&q<2.7?.46:.14)*D_.juke*ME.juke*(1+(3-tm().tack)*.09)*(d.jkd?.35:1)/(1+.25*(P.jks||0))){d.jkd=1;d.stun=.38;d.vx-=s*1.2;got++}}P.jks=(P.jks||0)+1;P.jukes=(P.jukes||0)+got;on.event('juke',{s,got});return true}
/* nobody but the ball carrier crosses a boundary, and nobody ever runs past the end line */
function inside(){const E=EL()+.4,O=-10.5-P.yl;for(const a of[...P.rec,...P.def,...P.dl,...P.ol]){if(a.phys)continue;const w=a===P.car||a===P.tk?27.4:26;if(Math.abs(a.x)>w){a.x=Math.sign(a.x)*w;if(a.vx*a.x>0)a.vx=0}if(a.y>E){a.y=E;if(a.vy>0)a.vy=0}if(a.y<O){a.y=O;if(a.vy<0)a.vy=0}}}
/* bodies carry their momentum after the whistle */
function after(dt){P.dead=(P.dead||0)+dt;const all=[...P.rec,...P.def,...P.dl,...P.ol,P.qb],c=P.car||(P.kind==='sack'||P.scr?P.qb:P.kind==='pick'?P.pk:null);
  for(const a of all){if(a.phys)continue;const room=EL()-.6-a.y,f=a===c?(P.kind==='td'?Math.max(.7,a.vy>0?a.vy/Math.max(.25,room):0):3.4):a===P.tk?3.6:2.1,k=Math.exp(-dt*f);a.vx*=k;a.vy*=k;a.x+=a.vx*dt;a.y+=a.vy*dt}
  if(P.kind==='td'&&c&&P.dead>.5)for(const a of[...P.rec,...P.ol,P.qb])if(a!==c){const D=dist(a,c),ring=1.5+(a.ph||0)%1.4;if(D<22&&D>ring)steer(a,c.x+(a.x-c.x)/D*ring,c.y+(a.y-c.y)/D*ring,Math.min(5.6,1.2+D*.6),dt,9)}
  if(P.dead<.7&&c&&P.kind!=='td')for(const d of P.def)if(!d.phys&&d!==P.tk&&d!==c&&dist(d,c)<9&&dist(d,c)>2.4)steer(d,c.x,c.y,4.5,dt,12);if(P.kind!=='sack'&&P.kind!=='rush')lane(dt);bump(dt);inside()}
// a hand gets on it and the ball stays up: anyone can have it
function pop(w){const b=P.ball,a=Math.random()*6.28,up=Math.random()<.45,d=up?rnd(2.8,.9):rnd(4.4,1.8);P.pk=w;P.tipped=true;P.ball={from:{x:b.x,y:b.y},to:{x:clamp(b.x+Math.cos(a)*d,-25.5,25.5),y:Math.min(b.y+Math.sin(a)*d,EL())},aim:b.aim,route:b.route,res:0,T:up?rnd(1.0,.72):rnd(.58,.40),t:0,t0:P.t,r:b.r,touch:false,h0:Math.max(1.5,(b.h||1.5)*.9144),hz:1.2,peak:0,pop:true};on.event('pop',w)}
export function near(p){let m=99,w;for(const d of P.def){const q=dist(d,p);if(q<m){m=q;w=d}}return[m,w]}

export function step(dt){
  if(mode==='pre'){if(!deadClock(dt))return;if(P.pick){P.look=0;return}P.look+=dt;/* one of your linemen hears something. In a loud building he hears less */if(P.flz==null)P.flz=fouls&&!P.kneel&&!P.spk&&!P.k&&Math.random()<(road?G.down>=3?.030:.018:.011)?P.brk+rnd(.9,.35):0;if(P.flz&&P.look>P.flz&&preFoul('false'))return;if(P.jump){const j=P.jump;j.t+=dt;if(j.t>.16)j.d.y=Math.max(-1.1,j.d.y-dt*4.6);if(j.t>.62){jumped();return}}if(!P.hq)
    {const u=clamp(P.look/P.brk,0,1),e=u*u*(3-2*u);P.qb.y=mix(-7.6,-5,phys?e:1)}
    if(P.look>P.brk&&!P.ran){P.ran=true;on.ui()}
    const k=P.pc!=null?clamp((1.2-P.pc)/1.2,0,1)*.3:0;for(const d of P.def){d.x=mix(d.ax,d.bx,k);d.y=mix(d.ay,d.by,k)}const M_=P.mo;if(M_){if(!M_.dn&&P.look>P.brk-.2){const s_=Math.sign(M_.to-M_.x);M_.x+=s_*dt*Math.min(6.4,2+(P.look-P.brk+.2)*14);if((M_.to-M_.x)*s_<=.05){M_.x=M_.to;M_.dn=1}}M_.r.x=M_.x;const off=M_.x-M_.to,fol=P.isM!==M_.lie;M_.dx=mix(M_.dx??off,off,Math.min(1,dt*3.2));let w=null;if(fol){w=P.def.find(d=>d.man===M_.r)||P.def.filter(d=>d.id!=='M'&&d.id!=='S2').sort((p,q)=>Math.abs(p.x-M_.to)-Math.abs(q.x-M_.to))[0]}for(const d of P.def)d.x=clamp(d.x+(d===w?M_.dx:d.job[2]||d.job==='b'?0:M_.dx*.10),-SX,SX)}if(P.want&&P.look>=P.brk+.25){const f=P.want;P.want=null;f();return}if(P.ask&&P.look>=Math.max(P.brk+.25,P.rdy||0)||P.wait&&P.look>=P.wait)snap();
    return}
  if(mode==='kick')return kickStep(dt);
  if(mode==='done')return after(dt);
  if(mode!=='live'&&mode!=='air'&&mode!=='run'&&mode!=='ret'&&mode!=='loose')return;
  for(const a of[...P.rec,...P.def,...P.dl,...P.ol,P.qb]){if(Number.isFinite(a.x+a.y)&&Number.isFinite((a.vx||0)+(a.vy||0))){a.gx=a.x;a.gy=a.y}else{fin(NaN,0,'agent '+(a.id||a.i||a.blk||'')+' '+mode);a.x=a.gx||0;a.y=a.gy||0;a.vx=a.vy=0}}
  P.t+=dt;G.t=Math.max(0,G.t-dt);if(mode==='loose'){scramble(dt);if(mode==='loose'){bump(dt)}return}if(mode==='ret'){runBack(dt);if(mode==='ret'){inside();bump(dt)}return}if(P.run&&mode!=='air'){if(mode==='live'){runLive(dt);if(mode!=='live'&&mode!=='run')return}moveQB(dt);trench(dt)}else if(!P.pr)moveQB(dt);
  if(P.run||P.pr)0;else if(mode!=='run'||P.rt<.4)rush(dt);else for(const a of[...P.dl,...P.ol]){if(a.phys)continue;if(phys&&P.dl.includes(a)&&dist(a,P.car)<16&&!(a.stun>0)){chase(a,P.car,6.5*D_.v,dt,14);continue}const k=Math.exp(-dt*2);a.vx*=k;a.vy*=k;a.x+=a.vx*dt;a.y+=a.vy*dt}
  if(P.pr)prBlocks(dt);else if(mode==='run')blocks(dt);else if(P.run)0;else if(mode==='air'&&P.ball.pop){for(const a of[...P.rec,...P.def])if(!a.phys){if(dist(a,P.ball.to)<7)steer(a,P.ball.to.x,P.ball.to.y,6.8,dt,22);else steer(a,a.x+a.vx*.18,a.y+a.vy*.18,4,dt,16)}}else for(const r of P.rec){if(r.phys)continue;const q=routeAt(r,P.t),b=P.ball;
    // a ball just out of reach: he leaves his feet a moment before it gets there
    if(mode==='air'&&b.r===r&&!P.lay&&b.res>.45&&b.res<=1.35&&b.T-b.t<.25){P.lay=true;on.event('lay',r)}
    if(P.lay&&b&&b.r===r)continue;
    if(mode==='air'&&b.r===r){const k=clamp(b.t/b.T,0,1),e=k*k*(3-2*k),go=(ax,ay,bx,by,rc)=>{const ox=bx-ax,oy=by-ay,m=Math.hypot(ox,oy),f=m>0?Math.min(1,rc/m):0;q.x+=ox*f*e;q.y+=oy*f*e};const rt=routeAt(r,b.t0+b.T);q.x+=(b.route.x-rt.x)*e;q.y+=(b.route.y-rt.y)*e;
      // he runs under a ball you placed on purpose, and has far less time to fix one that got away from you
      go(b.route.x,b.route.y,b.aim.x,b.aim.y,bend(b.T));go(b.aim.x,b.aim.y,b.to.x,b.to.y,.72*b.T+.06)}
    r.vx=(q.x-r.x)/dt;r.vy=(q.y-r.y)/dt;r.x=q.x;r.y=q.y}
  if(!(mode==='air'&&P.ball.pop)&&!P.pr)for(const d of P.def)moveDef(d,dt);
  if(mode!=='live'&&!P.run&&!P.pr)lane(dt);
  inside();
  bump(dt);
  if(mode==='live'){const q=P.qb;
    if(P.t>.7&&!P.scr&&!P.run)P.rec.forEach((r,i)=>{P.open[i]=r.y>1?near(r)[0]:0});
    if(!P.scr&&!P.run&&q.y>-.35&&!q.phys){P.scr=true;on.event('scramble');on.ui()}
    if(q.jk>0)q.jk-=dt;if(P.scr&&G.yl+q.y>=100)return end('td',100-G.yl);
    if(q.phys){held(q,dt);if(mode!=='live')return;if(Math.abs(q.x)>26.4){P.oob=true;return downed()}if(P.yl+q.y<=-.5&&P.ht>.3&&0)return;return}
    const h=P.run&&!P.scr?null:contact();if(h&&phys){engage(h.by,q);return}if(h){P.hit=h;P.tk=h.by;return end(q.y>=0?'rush':'sack',q.y>=0?Math.floor(q.y+.3):Math.min(-1,Math.round(q.y)))}
    if(Math.abs(q.x)>26.4){P.oob=true;return end(q.y>=0?'rush':'sack',q.y>=0?Math.floor(q.y):Math.min(-1,Math.round(q.y)))}
    return}
  // hit while the arm is coming forward: the ball can come straight out, or flutter, or still get away clean
  if(mode==='air'&&!P.late&&!P.ball.pop&&P.ball.t<P.ball.rel){const h=contact();if(h){const u=Math.random(),f=.28+(Math.random()<.4?.14:0);P.hitThrow=true;
    if(phys&&u<f){G.att--;P.ball=null;P.rel=null;mode='live';engage(h.by,P.qb);if(mode==='live')fumble(h.by);return}
    if(u<f+.30){P.late=h;const b=P.ball,q=P.qb;b.x=q.x;b.y=q.y+.4;b.h=2.0;b.from={x:q.x,y:q.y};pop(h.by);P.tipped=false;P.pk=null;P.miss='Hit as he threw';on.event('knock',h);return}
    P.late=h;on.event('knock',h)}}
  if(mode==='air'&&!P.late&&P.ball.t<.5){const h=contact();if(h){P.late=h;/* the ball was long gone */if(fouls&&!P.foul&&P.ball.t>.30&&Math.random()<.16)throwFlag({k:'rough',on:'def',yd:15,auto:true,at:[P.qb.x,P.qb.y]});on.event('knock',h)}}
  watchFouls();
  if(mode==='air'){const b=P.ball;b.t+=dt;const k=Math.min(1,b.t/b.T);b.x=mix(b.from.x,b.to.x,k);b.y=mix(b.from.y,b.to.y,k);b.h=(mix(b.h0||1.95,b.hz||1.42,k)+4.905*b.T*b.T*k*(1-k))/.9144;
    if(k>.12&&k<.86&&b.h<2.7&&!b.pop){const[m,w]=near(b);if(m<.80&&!w.saw){w.saw=true;if(Math.random()<TUNE.mid){P.pk=w;const u=Math.random();if(u<.11)return startReturn(w);return u<.22?pop(w):end('tip',0)}}}
    if(k<.45&&b.h<2.72&&!b.pop)for(const d of P.dl)if(!d.bat&&!d.phys&&dist(d,b)<.62){d.bat=true;if(Math.random()<TUNE.bat){P.pk=d;P.bat=true;on.event('bat',d);return Math.random()<.18?pop(d):end('tip',0)}}
    if(k>=1){const[m,w]=near(b.to),rr=b.res,far=dist(P.qb,b.to)-dist(P.qb,b.route);
      if(rr>.45){ // off target: he has to lay out for it, or it is gone
        if(m<.95&&m<rr){P.pk=w;if(Math.random()<.18)return startReturn(w);return end('inc',0)}
        P.miss=Math.abs(far)>rr*.55?(far>0?'Overthrown':'Underthrown'):'Off target';if(rr>1.35)return end('inc',0);
        P.dive=true;if(Math.random()<.60+ME.dive-slick*2*ME.wet-(m<1.4?.25:0)){P.car=b.r;P.caught=b.to.y;P.miss='';return G.yl+b.to.y>=100?end('td',100-G.yl):end('catch',Math.round(b.to.y))}return end('inc',0)}
      if(b.pop){const R_=[...P.rec,...P.def].filter(a=>!a.phys).map(a=>[dist(a,b.to),a]).sort((x,y)=>x[0]-y[0])[0];if(!R_||R_[0]>1.15||Math.random()<.30)return end('inc',0);if(P.def.includes(R_[1])){if(Math.random()<.22)return end("inc",0);return startReturn(R_[1])}P.car=R_[1];P.caught=b.to.y;mode='run';P.rt=0;return on.event('catch')}
      const hd=D_.hands;if(m<TUNE.r1){P.pk=w;if(w.m<120&&Math.random()<TUNE.int*hd)return startReturn(w);if(Math.random()<.84*hd)return Math.random()<TUNE.up?pop(w):end('inc',0)}
      else if(m<TUNE.r2&&Math.random()<.24*hd){P.pk=w;return Math.random()<TUNE.up?pop(w):end('inc',0)}
      if(Math.random()<slick*ME.wet*(m<2.4?1.6:.7)+(b.r.bk?.05:0)){P.dropped=true;return end('inc',0)}
      P.car=b.r;P.caught=b.to.y;mode='run';P.rt=0;on.event('catch')}
    return}
  const c=P.car;P.rt+=dt;if(c.jk>0)c.jk-=dt;if(c.phys){held(c,dt);if(mode!=='run')return;if(G.yl+c.y>=100)return end('td',100-G.yl);if(Math.abs(c.x)>26.6){P.oob=true;return downed()}return}
  let m=99,w=null;for(const d of[...P.def,...P.dl]){if(d.stun>0||d.phys)continue;const q=dist(d,c);if(q<m){m=q;w=d}}
  const im=Math.hypot(c.ix||0,c.iy||0);if(im>.12)P.ctl=true;
  if(im>.12||P.ctl){const k=im>.12?Math.min(1,im)/im:0,sp=(c.iy<-.25?5.0:7.75+(P.run&&m>3?RUNT.go*clamp((c.y-3)/9,0,1):0))*(c.stum>0?.55:1),v0=Math.hypot(c.vx,c.vy),tx=im>.12?c.ix*k*sp:v0>1.5?c.vx/v0*7:0,ty=im>.12?c.iy*k*sp:v0>1.5?c.vy/v0*7:6.9;let ax=tx-c.vx,ay=ty-c.vy;if(c.jk>0){ax=c.jks*5.4-c.vx;ay=(c.vy>4.6?4.6:c.vy)-c.vy}const k_=legs(c,ax,ay,dt,RUNB,c.jk>0?1.35:1.12);c.vx+=ax*k_;c.vy+=ay*k_}
  else if(P.ho||P.rt>.4){const side=P.ho&&c.y<.4?clamp((P.run.hole-c.x)*1.5,-4,4):w&&Math.abs(c.x-w.x)<5&&w.y>c.y?Math.sign(c.x-w.x||1)*3:0;c.vx=mix(c.vx,side,dt*4);c.vy=mix(c.vy,7.2,dt*3)}
  if(c.stum>0)c.stum-=dt;c.x+=c.vx*dt;c.y+=c.vy*dt;
  if(G.yl+c.y>=100)return end('td',100-G.yl);
  if(phys&&w&&m<(c.jk>0?.78:1.12)&&P.rt>.12){engage(w,c);return}
  if(w&&m<(c.jk>0?.74:1.0)&&P.rt>.12){const hx=w.vx+(c.x-w.x)*2,hy=w.vy+(c.y-w.y)*2,rel=Math.hypot(w.vx-c.vx,w.vy-c.vy);
    // an arm tackle at the wrong angle can be run through, once per man
    if(!w.tried&&P.ctl){w.tried=true;const ho=((c.vx*-w.vx+c.vy*-w.vy)/((Math.hypot(c.vx,c.vy)*Math.hypot(w.vx,w.vy))||1));if(Math.random()<(c.i===4||c.i===2?.17:.08)+(ho<-.2?.07:0)+(c.jk>0?.18:0)-(rel>8?.06:0)){w.stun=3;w.fell=true;P.broke=(P.broke||0)+1;c.stum=.34;c.vx*=.75;c.vy*=.72;on.event('broke',{x:hx,y:hy,v:4,by:w});return}}
    P.tk=w;P.hit={x:hx,y:hy,v:5,by:w};return end('catch',Math.round(c.y))}
  if(Math.abs(c.x)>26.4){P.oob=true;end('catch',Math.round(c.y))}}

/* ---------- kicks that come back ----------
   Every punt return is a real play: eleven men covering, ten blocking, and tackles decided by the same bodies as any other. You run back theirs. They run back yours */
export function puntCatch(spot,what='punt'){const k=pickOn;pickOn=false;G.run=false;series(spot);newPlay();pickOn=k;if(mode!=='pre')return false;const ko=what!=='punt',c=P.rec[3],x0=rnd(9,-9);P.run=null;P.scr=false;P.ho=false;P.pc=null;P.cr=false;P.hq=0;P.look=9;P.ball=null;P.pr={us:true,what,spot};P.car=c;P.caught=0;P.rt=0;P.t=.5;P.fp=null;
  const set=(a,x,y,vy=0)=>Object.assign(a,{x:clamp(x,-24,24),y,vx:0,vy,phys:false,eng:false,stun:0,jk:0,held:0,hld:0,shed_:rnd(3.0,.5),off_:0,blk:null,tk_:0}),far=ko?13:0,s=()=>Math.random()<.5?-1:1;set(c,x0,0,.5);
  set(P.def.find(d=>d.id==='C1'),x0-rnd(10,5),rnd(17,12)+far,-6.5);set(P.def.find(d=>d.id==='C2'),x0+rnd(10,5),rnd(17,12)+far,-6.5);P.def.filter(d=>d.id[0]!=='C').forEach((d,i)=>set(d,(i-2)*8+rnd(3,-3),rnd(29,20)+far,-6));P.dl.forEach((d,i)=>set(d,(i-1.5)*9+rnd(3,-3),rnd(36,28)+far*.6,-5.4));
  let j=0;for(const q of P.rec)if(q!==c){set(q,x0+[-5,5,-2,2][j]+rnd(1.5,-1.5),[8,8,13,4][j]+rnd(2)+far*.5);j++}P.ol.forEach((o,i)=>set(o,(i-2)*6.5+rnd(2,-2),rnd(20,14)+far*.7));set(P.qb,x0*.4+s()*3,17+far*.7);
  mode='run';on.event('pret',P.pr);on.ui();return true}
/* the man who caught your punt takes off */
export function puntRet(d,n){P.k=null;P.run=null;P.scr=false;P.ball=null;P.car=null;P.ho=false;P.pr={us:false,n};for(const a of[...P.rec,...P.def,...P.dl,...P.ol,P.qb]){a.eng=false;a.held=0;a.stun=0;a.phys=false;a.jk=0}P.pk=P.ret=d;P.rt=0;P.t=1;P.fp=null;P.pky=d.y;mode='ret';on.event('pretA',d);on.ui()}
/* ten men look for somebody to hit. A block lasts as long as the other man lets it */
function prBlocks(dt){const c=P.car,F=[...P.def,...P.dl],busy=new Set();for(const d of F){d.held=0;if(d.off_>0)d.off_-=dt}
  for(const b of[...P.rec,...P.ol,P.qb]){if(b===c||b.phys)continue;let t=null,m=16;for(const d of F){if(busy.has(d)||d.phys||d.stun>0||d.off_>0||d.y<c.y-1.5)continue;const q=dist(d,b)+dist(d,c)*.35;if(q<m){m=q;t=d}}const v=P.rec.includes(b)?6.9:b===P.qb?5.8:5.6;
    if(!t){steer(b,b.x+(c.x-b.x)*.1,Math.max(b.y,c.y+6),v*.7,dt,12);continue}busy.add(t);const D=dist(t,c)||1;steer(b,t.x+(c.x-t.x)/D*.6,t.y+(c.y-t.y)/D*.6,v,dt,16);if(dist(t,b)<1.15){t.held=1;t.hld+=dt;if(t.hld>t.shed_){t.off_=1.4;t.hld=0;t.held=0}}}
  for(const d of F){if(d.phys)continue;if(d.stun>0){d.stun-=dt;const k=Math.exp(-dt*1.6);d.vx*=k;d.vy*=k;d.x+=d.vx*dt;d.y+=d.vy*dt;continue}chase(d,c,d.held>0?2.0:(P.dl.includes(d)?6.5:8.5)*D_.v,dt,d.held>0?12:24)}}
function prEnd(kind,y){const R=P.pr,yd=n=>n+(Math.abs(n)===1?' yard':' yards'),nm=R.what==='kick'?'kickoff':'punt';mode='done';P.fail=false;P.lvUp=false;P.lost=false;P.yac=0;P.hint=null;let t;
  if(R.us){const spot=clamp(P.yl+y,1,99);P.gain=y;
    if(kind==='td'){P.kind='td';G.us+=6;P.xp=Math.random()<.95;if(P.xp)G.us++;t=(R.what==='kick'?'Kickoff':'Punt')+' returned '+yd(100-P.yl)+' for a touchdown';P.gain=100-P.yl;kickoff('them')}
    else if(kind==='fum'&&P.fum?.def){P.kind='fum';P.lost=true;t='Fumble on the return, '+G.opp+' ball';turn(spot)}
    else{P.kind='catch';series(spot);t=y>0?yd(y).replace(' yards',' yard')+' '+nm+' return':'No room on the return'}}
  else{const spot=P.yl+y,ret=Math.round((P.pky||0)-y);P.kind='pret';P.gain=0;P.lost=true;
    if(spot<=0||P.six){P.six=true;t='Punt returned for a touchdown';G.them+=7;kickoff('us')}
    else if(kind==='fum'&&P.fum&&!P.fum.def){P.lost=false;t='Fumble on the return. Your ball';series(clamp(spot,1,99))}
    else{t=R.n+' yard punt, '+(ret>0?'returned '+ret:'no return');turn(clamp(spot,1,99))}}
  P.disg='';P.msg=[t,''];P.at=performance.now();quarter();settle();on.event('end',P.kind);on.ui()}
export function end(kind,y){if(mode==='done')return;y=fin(y,0,'end '+kind);if(P.pr)return prEnd(kind,y);if(P.foul&&judged(kind,y)){mood('flag');return}
  mode='done';P.kind=kind;P.fail=false;const c=COV[P.cov],hid=P.show.slice(0,2)!==P.cov.slice(0,2);let t,first=false,lost=false,safety=false;if(kind!=='pick'&&kind!=='fum'&&P.yl+y<=0&&(kind==='sack'||kind==='rush'||P.ho&&kind==='catch')){safety=true;y=-P.yl}
  const good=kind==='catch'||kind==='td'||kind==='rush';if(kind!=='td'&&!safety&&kind!=='pick')y=clamp(y,1-G.yl,99-G.yl);
  if(good){if(P.scr||P.ho)G.rush+=y;else{G.cmp++;G.yds+=y}}if(kind==='sack'&&!P.ho)G.sk++;G.drv.n++;
  G.run=!(kind==='inc'||kind==='tip'||kind==='away'||P.oob||kind==='td'||kind==='pick'||kind==='fum'||safety)||(P.oob&&!late()&&kind!=='td');
  const y0=G.yl;if(kind!=='pick'&&kind!=='fum'){G.yl+=y;G.togo-=y}const add=P.foul?.add;if(add&&kind==='catch'){G.yl=clamp(G.yl+add,1,99);G.togo=0;G.run=false}
  if(kind==='td'){t='Touchdown';if(!P.scr&&!P.ho)G.td++;G.us+=6;P.xp=Math.random()<.95;if(P.xp)G.us++;first=true;kickoff('them')}
  else if(safety){t='Safety';lost=true;G.them+=2;kickoff('them')}
  else if(kind==='pick'){G.int++;lost=true;if(P.six){t='Intercepted and returned for a touchdown';G.them+=7;kickoff('us')}else{t='Intercepted';turn(clamp(y0+y,1,99))}}
  else if(kind==='fum'){const F=P.fum;if(F.def){t=(P.hitThrow?'Hit as he threw. ':P.blind&&P.fum.from==='live'?'Hit from behind. ':'')+'Fumble, '+G.opp+' ball';lost=true;turn(clamp(y0+y,1,99))}else{G.yl=clamp(y0+Math.min(y,Math.round(F.c.y)),1,99);G.togo-=G.yl-y0;t=(P.hitThrow?'Hit as he threw. ':'')+(F.oob?'Fumble, out of bounds':'Fumble, recovered');if(G.togo<=0)first=true;else if(++G.down>4){lost=true;turn(G.yl)}}}
  else{const gain=y>0?y+' yard ':'';t={sack:P.hit?'Sacked, loss of '+-y:'Out of bounds, loss of '+-y,rush:y>0?gain+'scramble':'Scramble for no gain',tip:'Tipped at the line of scrimmage',inc:P.miss||(P.dropped?'Dropped':'Broken up'),away:'Thrown away',catch:y>0?y+' yard gain':y<0?'Loss of '+-y:'No gain'}[kind];if(P.spk)t='Spiked. Clock stopped';if(P.kneel)t='Kneel down';else if(kind==='rush'&&P.run)t=y>0?y+(P.run.qb?' yard quarterback run':' yard keeper'):y<0?'Keeper, loss of '+-y:'Keeper for no gain';if(P.ho)t=y>0?y+' yard run':y<0?'Run for a loss of '+-y:'Run for no gain';if(kind==='tip')t=P.bat?'Batted down at the line':'Tipped by a defender';
    if(add&&kind==='catch')t+=', plus '+add+' for roughing the passer';if(G.togo<=0){first=true;t+=', first down'}else if(++G.down>4){lost=true;t+='. Turnover on downs';turn(G.yl)}}
  let s=c.tip;if(P.run){const R_=P.run,k=R_.key;s=G.tend>.62?'They are sitting on the run now. Throw one to back them off.':R_.opt&&k?(k.crash?'The end you were reading crashed down on the back. Keep it when he does.':'The end you were reading stayed home. Hand it off when he waits for you.'):P.nb>=8?'They had '+P.nb+' men in the box. That is a look to throw against.':P.nb<=6?'Only '+P.nb+' men in the box. That is the look to run into.':'Seven in the box is an even fight. Follow your blockers, then cut.'}if(P.spk||P.kneel)s='';P.yac=!P.ho&&(kind==='catch'||kind==='td')?Math.round(Math.max(0,y-(P.caught??y))):0;
  if(!good&&kind!=='fum'&&!P.run&&!P.spk){let b=0;P.open.forEach((o,i)=>{if(o>P.open[b])b=i});if(P.open[b]>2.6&&(!P.ball||P.ball.r!==P.rec[b])){P.hint=b;s+=' The circled receiver had the most room when '+(kind==='sack'?'you went down.':'you let it go.')}}
  if(first&&kind!=='td'){G.down=1;G.togo=Math.min(10,100-G.yl)}
  P.lvUp=first;P.lost=lost;P.gain=y||0;P.disg=hid?COV[P.show].n:'';if(P.foul?.no)s=({off:'Offside',hold:'Holding',pass:'Pass interference',rough:'Roughing the passer'}[P.foul.k])+' was declined. '+s;P.msg=[t,s];mood(kind);note(kind);P.at=performance.now();quarter();settle();on.event('end',kind);on.ui()}
/* what the film of this drive shows: who kept getting open while the ball went somewhere else */
function note(k){if(P.run||P.spk||P.kneel||P.scr)return;const F=G.fl||(G.fl={m:[0,0,0,0,0],n:0,sk:0});F.n++;if(k==='sack')F.sk++;if(P.hint!=null)F.m[P.hint]++}
export function film(){const F=G.fl;G.fl=null;if(!F||F.n<2)return null;const i=F.m.indexOf(Math.max(...F.m));return F.m[i]>=2?{i,n:F.m[i]}:F.sk>=2?{sk:F.sk}:F.m[i]===1&&F.n>=3?{i,n:1}:null}
/* ---------------- the game around the play ---------------- */
export const late=()=>(G.q===2||G.q>=4)&&G.t<Math.min(120,QT()*.4);
// overtime: both sides get the ball once, then the next score wins
function settle(){if(G.q>4&&G.us!==G.them&&(G.otp||G.them>G.us)){G.over=true;G.run=false}}
function turn(y){G.cd=null;y=fin(y,50,'turn');G.poss='them';G.cpu=100-y;G.run=false}
function kickoff(to){G.poss=to;G.run=false;G.cd=null;if(to==='them')G.cpu=25;else series(25)}
function series(y){y=fin(y,30,'series');G.poss='us';G.yl=clamp(Math.round(y),1,99);G.down=1;G.togo=Math.min(10,100-G.yl);G.drv={n:0,y0:G.yl};G.rest=0}
export function tick(sec){G.t-=sec;quarter()}
function quarter(){if(G.over||G.t>0)return;if(G.q===2){G.q=3;G.to=3;G.t=QT();G.run=false;G.half=true;kickoff(G.first==='them'?'us':'them');return}
  if(G.q>=4){if(G.us!==G.them){G.over=true;G.t=0;return}G.q++;G.t=QT();G.run=false;G.ot=true;kickoff('us');return}G.q++;G.t=QT();G.run=false}
/* The other side's possession, played out down by down from their own numbers. Returns the whole drive so it can be shown. */
export function theirDrive(){const st=clamp(.29+.038*Math.min(10,G.hard??G.wk-1)+(tm().off-3)*.075,.15,.95),y0=clamp(Math.round(G.cpu??30),1,99),t0=G.t,q0=G.q,path=[y0],plays=[];let rb=null;let y=y0,down=G.cd?.down||1,togo=G.cd?.togo||Math.min(10,100-y),n=0,res='',pts=0,back=25,tos=0;const ot=G.q>4,k_=pace();G.cd=null;
  while(!res&&n<24){// ahead, with you out of timeouts and not enough clock left to matter: they take a knee
    if(G.q===4&&G.them>G.us&&!G.to&&G.t<(4-down)*41){n+=4-down;G.t=0;res='time';break}
    n++;let g=0,sec=0,stop=false;const pa={d:down,g:togo,a:y,b:y,k:'run'};plays.push(pa);const lng=togo>7,pass=Math.random()<(lng?.70:.52);
    if(pass){const u=Math.random();pa.k='pass';if(u<.068-.03*st){g=-Math.round(rnd(9,4));pa.k='sack'}else if(u<.40-.13*st){stop=true;pa.k='inc'}else if(u<.424-.13*st){res='int';pa.k='int'}else{g=Math.round(3+-Math.log(1-Math.random()*.985)*(4.3+3.2*st));if(Math.random()<.14&&G.t<120)stop=true}}else{g=Math.round(rnd(3.2,-1.6)+-Math.log(1-Math.random()*.985)*(2.15+1.7*st));if(Math.random()<.011){res='fum';pa.k='fum'}}
    y=Math.max(1,y+g);pa.b=pa.k==='int'?Math.min(104,y+14):Math.min(100,y);togo-=g;sec=rnd(7,4.5);
    if(!stop){const L=G.q===2&&G.t<120||G.q===4&&G.t<240;if(G.q===4&&G.them>G.us&&G.t<150&&G.to>0){G.to--;tos++}else sec+=(L&&G.them<=G.us?rnd(16,10):G.q===4&&G.t<300&&G.them>G.us?rnd(36,31):rnd(31,20))*k_}
    if(burn(sec))sec=0;if(y>=100){y=100;res='td';pts=7;path.push(y);break}path.push(y);if(res){back=100-clamp(y+(res==='int'?Math.round(rnd(14,2)):0),1,99);break}
    if(G.t<=0){res='time';break}
    if(togo<=0){down=1;togo=Math.min(10,100-y);continue}
    if(++down>4){const d=117-y,go=G.q>=4&&G.them<G.us&&G.t<170&&(d>54||G.us-G.them>3);if(d<=54&&!go){const p=clamp(1.12-(d-20)*.0125,.40,.99);const ki={d:4,g:togo,a:y,b:110,k:'miss'};plays.push(ki);if(Math.random()<p){res='fg';ki.k='fg';pts=3}else{res='miss';back=clamp(100-y+7,20,99)}}else if(go||(y>55&&togo<=2&&Math.random()<.6)){const ok=Math.random()<(togo<=2?.62:.32),pg={d:4,g:togo,a:y,b:y,k:togo<=2?'run':'inc'};plays.push(pg);if(ok){const g2=togo+Math.round(rnd(5));y=Math.min(100,y+g2);pg.b=y;if(togo>2)pg.k='pass';path.push(y);if(y>=100){res='td';pts=7}else{down=1;togo=Math.min(10,100-y)}}else{res='downs';back=100-y}}else{res='punt';const net=Math.round(rnd(50,37));back=100-(y+net);const live=back>=6&&Math.random()<.58;if(back<=0)back=20;else if(live)rb={spot:back,what:'punt'};else if(back<6&&Math.random()<.5)back=20;plays.push({d:4,g:togo,a:y,b:Math.min(100,y+net),k:'punt'})}}}
  G.them+=pts;const used=Math.min(t0,t0-Math.max(0,G.t));if(res==='td'||res==='fg'){back=25;if(Math.random()<.4)rb={spot:Math.round(rnd(9,1)),what:'kick'}}if(!res)res='time';
  if(res==='time'){if(G.t>0)G.t=0;quarter();if(!G.over&&!G.half&&G.poss==='them'&&!G.ot){G.cpu=y;G.cd=togo<=0?{down:1,togo:Math.min(10,100-y)}:{down:Math.min(4,down+1),togo};return{tos,rb:G.over||G.half||G.ot||G.q>4||G.t<=0||G.poss!=='us'?null:rb,plays,y0,y1:y,n,used,res:'quarter',pts,path,q:q0,t0}}}else series(back);
  if(ot){G.otp=(G.otp||0)+1;settle()}
  return{tos,rb:G.over||G.half||G.ot||G.q>4||G.t<=0||G.poss!=='us'?null:rb,plays,y0,y1:y,n,used,res,pts,path,q:q0,t0}}
/* fourth down */
export const fgDist=()=>117-G.yl;
export function kick(type){if(mode!=='pre')return;if(P.pc!=null)hurryUp();G.t=Math.max(1,G.t);mode='kick';P.k={type,t:0,d:fgDist(),y:type==='fg'?-7:-13,aim:0,up:type==='fg'?0:1};on.event('kick',P.k);on.ui()}
/* A field goal takes two taps. The first sets the power: enough to get there, but swing too hard and the ball hooks or slices. The second sets the line, on a marker that moves faster the longer the kick is,
   and faster again with the game on the line. The green parts are honest: they come from how far the ball really carries and how wide the posts look from there */
export const kickNeed=d=>clamp((8.8+.4*d-19)/15.2+.02,.33,.95),HARD=.97,AIM=13;
const kickSpeed=k=>ME.ice*(4.3+Math.max(0,k.d-20)*.018)*(G.q>=4&&late()&&Math.abs(G.us-G.them)<=3?1.12:1);
export function strike(auto){const k=P.k;if(mode!=='kick'||k.hit!=null||k.t<.9)return;
  if(k.type==='punt'){if(k.snap==null){k.snap=k.t;on.event('strike',k);on.ui();return}const h=k.t-k.snap;if(h<.95)return;k.pw=puntPow(k.t);k.hit=k.t;on.event('boot',k);on.ui();return}
  if(k.type==='fg'){if(k.pw==null){k.pw=auto?.5:kickPow(k.t);k.t2=k.t;k.side=Math.random()<.5?1:-1;k.pull=k.pw>HARD?(Math.random()<.5?1:-1)*(2+Math.random()*2.5):0;if(!auto){on.ui();return}}else if(!auto&&k.t-k.t2<.22)return;k.aim=meter(k.t)}
  k.hit=k.t;on.event('strike',k);on.ui()}
const kickPow=t=>{const u=Math.max(0,t-.9)*1.5%2;return u>1?2-u:u};
/* a punter needs a moment to get his steps. Rush it and it comes off short. Hold it and they are on you */
export const puntPow=t=>{const k=P.k;return k.snap==null?0:clamp((t-k.snap-.78)/.92,0,1)};
/* where the marker is, -1 to 1 */
export const meter=t=>{const k=P.k;if(k.type==='punt')return puntPow(t)*2-1;return k.pw==null?kickPow(t)*2-1:k.side*Math.cos((t-k.t2)*kickSpeed(k))};
function kickStep(dt){const k=P.k;k.t+=dt;if(k.type==='punt'){if(k.snap==null){if(k.t>7)strike()}else if(k.hit==null&&k.t-k.snap>2.5)strike()}else if(k.hit==null&&k.t>9)strike(true);if(k.hit!=null||k.snap!=null)G.t=Math.max(0,G.t-dt)}
export function kicked(o){const k=P.k;if(mode!=='kick')return;mode='done';P.kind='kick';G.run=false;let t;if(k.type==='fg'){if(o.good){G.us+=3;t=k.d+' yard field goal is good';kickoff('them')}else{t=(o.why||'Missed')+' from '+k.d;turn(Math.min(80,Math.max(20,G.yl-7)))}}else if(o.why==='muff'){const y=clamp(Math.round(o.y),1,99);t='Muffed. Your ball';series(y)}else if(o.why==='block'||o.why==='sack'){const y=Math.round(o.y);t=o.why==='block'?'Punt blocked':'Punter tackled';if(y<=0){t+='. Safety';G.them+=2;kickoff('them')}else turn(clamp(y,1,99))}else{const y=o.y>=100?80:clamp(Math.round(o.y),1,99);t=o.fc?(y-G.yl)+' yard punt, fair catch':o.y>=100?'Punt into the end zone, touchback':(y-G.yl)+' yard punt';turn(y)}
  P.made=!!o.good;P.gain=0;P.lost=!o.good;P.msg=[t,''];P.at=performance.now();quarter();settle();on.event('kicked',o);on.ui()}

const BEAT=[['m','man'],['2','two deep'],['3','one deep'],['4','four deep'],['b','a blitz']];
/* what a play is good against, in plain words, so a look you have just read has an answer you can find */
export const beats=it=>it.t==='run'?(RUNS[it.i].d===2?'Run, wide':'Run, inside'):'Beats '+BEAT.filter(q=>PLAYS[it.i].b.includes(q[0])).map(q=>q[1]).join(', ');
/* the short list you can shout at the line: something for every coverage, and a run or two. It never says which one fits. That is your read */
export function audibles(){if(P.auds)return P.auds;const out=[],go=100-G.yl,t=G.togo,cur=P.run?null:P.pi,got=i=>out.some(o=>o.t==='pass'&&o.i===i);if(P.run)out.push({t:'run',i:P.run.k,flip:1});
  const W=PLAYS.map((p,i)=>i===cur||!open_('pass',i)||P.run==null&&PLAYS[i].n===P.name?0:(p.d===0?(go<=8?2:0):p.d===1?(t<=6?1.8:1):p.d===2?(t<=3?.6:1.4):(go<18?0:t>=8?1:.6))*(p.pa?.3:1)*(.5+Math.random()));
  for(const[k]of BEAT){let b=-1;W.forEach((w,i)=>{if(w>0&&!got(i)&&PLAYS[i].b.includes(k)&&(b<0||w*(4-PLAYS[i].b.length*.4)>W[b]*(4-PLAYS[b].b.length*.4)))b=i});if(b>=0)out.push({t:'pass',i:b})}
  const R_=RUNS.map((q,i)=>i).filter(i=>open_('run',i)&&!RUNS[i].opt&&!RUNS[i].qb&&!RUNS[i].draw&&(!P.run||P.run.k!==i));for(const d of[0,2]){const L=R_.filter(i=>RUNS[i].d===d);if(L.length)out.push({t:'run',i:L[Math.random()*L.length|0]})}
  return P.auds=out}
export const deaf=()=>!!G?.deaf;
export const atLine=()=>mode==='pre'&&!P.pick&&P.look>=P.brk-.3;
export function audible(it){if(mode!=='pre'||P.pick)return false;if(!G.aud)return false;it=it||(P.run?{t:'run',i:P.run.k,flip:1}:null);G.aud--;const f=P.fm;P.auds=null;P.ask=false;if(it&&it.flip&&P.run){setRun(P.run.k,-P.run.dir);if(P.wait)P.look=Math.min(P.look,P.wait-3);on.event('audible')}else if(it)choosePlay({t:it.t,i:it.i},1);else{setRoutes(true);placeDef();if(P.wait)P.look=Math.min(P.look,P.wait-3);on.event('audible')}
  // nobody snaps it while men are still moving to a new spot
  P.look=Math.max(P.look,P.brk);P.rdy=phys&&P.fm!==f?P.look+1.5:P.look+.5;on.ui();return true}
export function throwAway(){if(mode!=='live'||P.qb.phys||P.run&&!P.scr)return;if(P.scr){P.slide=true;return end('rush',Math.max(0,Math.floor(P.qb.y)))}G.att++;end('away',0)}
export function start(g){G=g&&typeof g==='object'?g:fresh(g||1);newPlay()}

/* ---------------- calls: pass, run, option, and playing the clock ---------------- */
/* hole: how far out he aims, in yards. to: where he crosses behind the line. pull: linemen who leave their man and lead, counted from the far side (0 tackle, 1 guard, 3 and 4 are on the play side).
   mesh: when he gets the ball. d: 0 inside, 1 off tackle, 2 outside. opt: you read the end. qb: he keeps it himself */
export const RUNS=[
{n:'Inside zone',hole:1.2,to:1.7,d:0,f:'doubles',g:0,t:'Press the center, then cut off his block.'},
{n:'Split zone',k:-.3,hole:.5,to:1.2,d:0,f:'doubles',te:1,g:1,t:'Tight end comes back across. Look for the cutback.'},
{n:'Duo',k:-.2,hole:1.0,to:1.1,d:0,f:'tight',mesh:.58,g:0,t:'Double teams, straight downhill. Best in short yardage.'},
{n:'Power',k:.7,hole:3.4,to:3.1,d:1,f:'doubles',pull:[1],g:1,t:'Far guard pulls and leads you through. Get on his back.'},
{n:'Counter',k:1.4,hole:3.9,to:2.4,d:1,f:'doubles',pull:[1],te:2,step:1,mesh:.92,g:-1,t:'One step the wrong way, then follow two pullers.'},
{n:'Trap',k:1.3,hole:.7,to:.8,d:0,f:'slot',pull:[1],trap:3,g:0,t:'They let a tackle through and hit him from the side.'},
{n:'Outside zone',k:.1,hole:6.4,to:5.4,d:2,f:'doubles',g:1,t:'Stretch it wide. One cut, then go.'},
{n:'Pin and pull',k:1.35,hole:5.9,to:5.0,d:2,f:'doubles',pull:[3,2],g:1,t:'Two linemen out in front on the edge.'},
{n:'Buck sweep',k:1.5,hole:5.4,to:4.4,d:2,f:'slot',pull:[1,3],g:-1,t:'Both guards pull and lead you around the corner.'},
{n:'Draw',k:.1,hole:.6,to:.7,d:0,f:'trips',mesh:1.12,draw:1,g:0,t:'Looks like a pass until they are all upfield. Good on long downs.'},
{n:'Quarterback draw',k:1.3,hole:.8,to:1.6,d:0,f:'trips',mesh:.80,draw:1,qb:1,g:0,t:'Drop back, let them rush past, then take off yourself.'},
{n:'Quarterback power',k:2.1,hole:3.4,to:3.8,d:1,f:'doubles',pull:[1],mesh:.34,qb:1,g:1,t:'The back leads and you keep it. An extra blocker.'},
{n:'Zone read',k:0.3,hole:1.5,to:2.0,d:0,f:'doubles',mesh:1.02,opt:1,g:0,t:'Read the end. He crashes, keep it. He waits, give it.'},
{n:'Outside zone read',k:-.1,hole:6.0,to:5.0,d:2,f:'trips',mesh:.96,opt:1,g:1,t:'Same read, but the back is going wide.'},
{n:'Counter read',k:1.25,hole:3.8,to:2.6,d:1,f:'slot',pull:[1],mesh:1.06,step:1,opt:1,g:-1,t:'A puller leads the back. You read the end he left behind.'}];
export const box=()=>P.dl.length+P.def.filter(d=>d.ay<8.2&&Math.abs(d.ax)<8.6).length;
/* the back's path, and who the line leaves alone */
function setRun(k,dir){const Q=RUNS[k],opt=!!Q.opt,g=dir||(Q.g?Q.g*P.sg:Math.random()<.5?1:-1),back=P.rec[4],side=-g; // he lines up away from the hole and crosses the quarterback's face
  back.x=side*3;back.y=-5.1;back.pts=[[side*3,-5.1]];const s0=Q.qb?[[0,-5]]:Q.step?[[side*3,-5.1],[side*4.2,-4.9],[side*.5,-5.0]]:[[side*3,-5.1],[side*.5,-5.2]],path={pts:[...s0,[g*Q.to*.55,-2.6],[g*Q.hole,.6],[g*Q.hole*1.12,9]],stop:false,sp:6.6};runRoute(path);
  P.run={k,nm:Q.n,opt,qb:Q.qb,Q,dir:g,hole:g*Q.hole,path,key:null,mesh:Q.mesh||.66,give:null};P.name=Q.n+(g>0?' right':' left');P.pa=false;P.read='';
  // the option leaves the end on the far side alone on purpose. He is the read
  if(opt){P.run.key=[...P.dl].sort((a,b)=>a.sx*g-b.sx*g)[0]}}
const still_=()=>{if(P.mo){P.mo.r.x=P.mo.to;P.mo=null}};
const BASE=n=>PLAYS.findIndex(p=>p.f===n&&p.d);
/* you, or the coach, send in a play. it is {t:'run'|'pass', i} */
export function choosePlay(it,aud){if(mode!=='pre'||!it)return;P.pick=false;P.run=null;P.it=it;if(!aud&&P.pc!=null)hurryUp();if(it.t==='run'){setPlay(BASE(RUNS[it.i].f));still_();placeDef();setRun(it.i);P.call=RUNS[it.i].opt?'option':'run'}else{setPlay(it.i);if(P.look>P.brk)still_();placeDef();P.call='pass'}
  const h=G.calls||(G.calls=[]);h.push(it.t+it.i);if(h.length>8)h.shift();if(P.look>P.brk&&P.wait)P.look=Math.min(P.look,P.wait-3);on.event(aud?'audible':'call',P.call);on.ui()}
/* what a coach would send in for this down, distance, spot and look. Best first, always with a run and a pass among the first three */
export function suggest(){if(P.sug)return P.sug;const go=100-G.yl,t=G.togo,dn=G.down,h=G.calls||[],nb=box(),hurry=late()&&G.us<=G.them,L=[];
  RUNS.forEach((q,i)=>{if(!open_('run',i))return;let w=t<=2?3:t<=4?1.9:t<=6?1.25:dn===1?1.35:.5;if(q.draw)w=t>=8&&dn>1?1.7:t<=3?.3:.6;if(t<=2)w*=q.d===0?1.35:q.d===2?.6:1.1;if(q.n==='Duo'&&t<=2)w*=1.3;if(go<=5)w*=q.d===2?.7:1.2;w*=nb<=6?1.45:nb>=8?.6:1;if(q.d===2&&fam(P.show).includes('b'))w*=.7;if(hurry)w*=.3;if(!hurry&&late()&&G.us>G.them)w*=2;if(q.qb)w*=.55;L.push({t:'run',i,w})});
  PLAYS.forEach((p,i)=>{if(!open_('pass',i))return;let w=p.d===0?(go<=8?2.6:0):p.d===1?(t<=3?1.9:t<=6?1.4:.75):p.d===2?(t<=3?.6:t<=9?1.45:1.7):(go<18?0:t<=3?.45:t>=9?1.35:.95);if(go<12&&p.d===2)w*=.6;if(p.pa)w*=dn===1||t<=4?1.35:t>=9&&dn>1?.4:1;if(hurry&&p.pa)w*=.3;if(suits(p,P.show))w*=1.2;L.push({t:'pass',i,w})});
  for(const x of L){if(h.includes(x.t+x.i))x.w*=.35;x.w*=.55+Math.random()*.9}L.sort((a,b)=>b.w-a.w);
  // no more than four of a kind, no two that are nearly the same, and both kinds up front
  const out=[],n={run:0,pass:0},seen=new Set();for(const x of L){const f=x.t==='run'?'r'+RUNS[x.i].d+(RUNS[x.i].qb||RUNS[x.i].opt||''):PLAYS[x.i].n.split(' ')[0];if(x.w<=0||n[x.t]>=5||seen.has(f))continue;seen.add(f);n[x.t]++;out.push(x);if(out.length===8)break}
  for(const k of['run','pass'])if(!out.slice(0,3).some(x=>x.t===k)&&!(k==='run'&&(hurry||t>=12))){const j=out.findIndex(x=>x.t===k);if(j>2){const[z]=out.splice(j,1);out.splice(2,0,z)}}
  return P.sug=out}
export const dropPick=()=>{if(P){P.pick=false;if(P.look<P.brk)P.look=P.brk+.3}};
let pickOn=false;export const setPick=v=>{pickOn=v};
export const unlocked=(t,i)=>open_(t,i);
export const picking=()=>mode==='pre'&&!!P.pick;
/* a drawing of a play, in yards, always run to the right */
export function sketch(it){const men=[],ln=[],R_=it.t==='run'?RUNS[it.i]:null,L=R_?PLAYS[BASE(R_.f)]:PLAYS[it.i],F=FM[L.f],g=R_&&R_.g<0?-1:1;for(const x of[-4.4,-2.2,0,2.2,4.4])men.push([x,-.6]);
  const at=k=>k===4&&!F[4]?[3,-5]:[F[k]*g,k===3||k===0?0:-.6];
  if(R_){const X=k=>[-4.4,-2.2,0,2.2,4.4][k],pl=R_.pull||[];for(let k=0;k<5;k++)if(!pl.includes(k)&&!(R_.opt&&k===0&&!pl.length))ln.push({p:[[X(k),0],R_.draw?[X(k)*1.1,-1.6]:[X(k)+(R_.d===2||R_.n.includes('zone')?1.6:pl.length&&k<3?-.9:.3),2.4]],b:1});for(const k of pl)ln.push({p:[[X(k),-.8],[X(k)+1,-2.4],[R_.hole-1.4,-2.0],[R_.hole+.2,2.6]],b:1});
    for(let k=0;k<4;k++){men.push(at(k));const a=at(k);if(k===2&&R_.te)ln.push({p:R_.te===2?[[a[0],-.9],[a[0]+2,-2.8],[R_.hole-.2,-2.2],[R_.hole+1.2,3.4]]:[[a[0],-.9],[a[0]-2,-1.8],[-5.4,-.6]],b:1});else ln.push({p:[a,[a[0]*.97,2.6]],b:1})}
    const bx=F[4]?null:[-3,-5.1];men.push([0,-5]);men.push(bx||at(4));if(R_.qb){if(bx)ln.push({p:[bx,[R_.hole*.5,-3],[R_.hole,1.6]],b:1});ln.push({p:[[0,-5],...(R_.draw?[[0,-6.4]]:[]),[R_.hole*.8,-1.6],[R_.hole,1],[R_.hole*1.15,9]],hot:1})}
    else{const s0=R_.step?[[-3,-5.1],[-4.2,-4.8],[-.4,-4.4]]:[[-3,-5.1],[0,-4.4]];ln.push({p:[...s0,[R_.to*.6,-2.6],[R_.hole,.6],[R_.hole*1.15,9]],hot:1})}
    if(R_.opt)ln.push({p:[[0,-5],[-3,-4],[-7,1],[-8,5]],dash:1})}
  else{men.push([0,-5]);L.r.forEach((n,k)=>{const a=at(k),b=k===4&&!F[4],T_=b?BK:RT,q=T_[n],stop=q[q.length-1]==='s',o=b?1:Math.sign(a[0]);men.push(a);ln.push({p:[a,...(stop?q.slice(0,-1):q).map(v=>[b?v[0]:a[0]+v[0]*o,v[1]])],hot:k===L.hot,stop,b:n==='stalk'})})}
  return{men,ln,n:R_?R_.n:L.n,run:!!R_,d:R_?R_.t:L.read.split('. ')[0]+(L.read.includes('. ')?'.':'')}}
export function call(c){if(mode!=='pre')return;const o=c==='option',L=RUNS.map((q,i)=>i).filter(i=>!!RUNS[i].opt===o&&open_('run',i));choosePlay(c==='pass'?{t:'pass',i:choose()}:{t:'run',i:L[Math.random()*L.length|0]})}
export const canSpike=()=>mode==='pre'&&late()&&(G.q===2||G.us<=G.them)&&G.down<4,canKneel=()=>mode==='pre'&&(G.q>=4&&G.us>G.them&&G.t<QT()*.6||G.q===2&&G.t<40);
const ready=f=>{if(P.look<P.brk+.25&&phys){P.want=f;return false}return true};
export function spike(){if(!canSpike()||!ready(spike))return;G.t=Math.min(QT(),G.t+(G.off?7:0));P.spk=true;P.t=.6;G.att++;end('away',0)}
export function kneel(){if(!canKneel()||!ready(kneel))return;P.kneel=true;P.slide=true;P.scr=true;P.t=.6;P.qb.y=Math.max(P.qb.y,-5);mode='live';end('rush',G.yl>1?-1:0);if(!G.over&&G.poss==='us'){G.run=true;G.kn=1}}
export const canTime=()=>!!G&&G.to>0&&!G.over&&(mode==='pre'||mode==='done'&&G.run&&G.poss==='us');
export function timeout(){if(!canTime())return;G.to--;if(mode==='pre'){G.t=Math.min(QT(),G.t+(G.off||0));G.off=0;P.look=Math.min(P.look,P.brk);P.stop=true;P.cr=false;P.pc=25}else{G.run=false;G.kn=0}on.event('timeout');on.ui()}
/* the quarterback pulls it out of the back's belly */
export function keep(){if(mode!=='live'||!P.run||!P.run.opt||P.run.give!=null||P.qb.phys)return false;P.run.give=false;P.scr=true;const q=P.qb;q.vx=-P.run.dir*3.4;q.vy=1.6;P.run.kt=P.t;on.event('keep');on.ui();return true}
function handOff(){const c=P.rec[4],R_=P.run;R_.give=true;P.ho=true;P.car=c;P.caught=c.y;mode='run';P.rt=0;c.phys=false;on.event('handoff',c);on.ui()}
/* How hard it is to run. sh: how long blocks last. lu: how much one snap differs from the next. see: how soon they read run. hm: blocks on linebackers.
   sp: how fast they chase. ang, miss: how often somebody takes a bad angle or overruns it. go: what the runner has in open grass */
export const RUNT={sh:-1.1,lu:1.45,see:-.22,hm:-.5,sp:7.5,ang:1.2,go:1.3,miss:.4};
/* Run blocking. Each lineman tries to get between his man and the hole and drive him out of it. How long he holds the block is decided by strength, and by who they are */
function trench(dt){const R_=P.run,q=P.qb,t=P.t,c=mode==='run'?P.car:P.scr?q:P.rec[4],hx=P.scr&&R_.opt?-R_.dir*6:R_.hole,str=(tm().run-3)*.17+clamp((P.nb||6)-6.4,-1,2.2)*.26+Math.max(0,(G.tend||0)-.30)*1.15+(G.togo<=2||G.yl>=95?.16:0)+(D_.lv>0?.12:D_.lv<0?-.16:0);
  const Q=R_.Q,g=R_.dir,IX=k=>g>0?k:4-k;
  if(!R_.set){R_.set=1;R_.pl=(Q.pull||[]).map((k,j)=>({o:P.ol[IX(k)],j}));for(const z of R_.pl){const d=P.dl.find(q=>q.blk===IX(Q.pull[z.j]));if(d&&d!==R_.key){const c_=IX(2);if(!R_.pl.some(q=>q.o===P.ol[2])&&!P.dl.some(q=>q.blk===2)&&!Q.trap)d.blk=2;else if(!Q.trap)d.down=1}}if(Q.trap){const d=P.dl.find(q=>q.blk===IX(3)),far=P.dl.find(q=>q.blk===IX(1));if(far)far.blk=2;if(d){d.blk=IX(1);d.trap=1}}
    const lu=(rnd(1,-1)+rnd(1,-1))*RUNT.lu+(Q.k||0);/* some snaps the line just wins, some it just loses */P.dl.forEach(d=>{const near_=d.trap?9:Math.abs(d.sx-R_.hole);d.shed=d===R_.key?0:RUNT.sh+rnd(2.85,1.2)+lu*.9-str*.9-(near_<2.4?.10:0)+(Math.random()<.11+str*.12?-1.0:0);d.push=rnd(2.3,.5)+lu*1.1-str*.9;if(Q.draw){d.shed+=R_.mesh*.55;d.push-=1.4}if(d.down)d.shed=Math.max(d.shed,1.5);if(Q.d===2&&d.sx*g>0)d.shed+=.7});P.def.forEach(d=>d.hmax=RUNT.hm+rnd(1.7,.7)+lu*.8-str*.7-(d.gap?.9:0));
    if(R_.key)R_.key.crash=Math.random()<.5;const lbs=P.def.filter(d=>d.id[0]!=='C').sort((a,b)=>a.ay-b.ay);lbs.forEach(d=>{d.fool=rnd(.85,.42);d.see=RUNT.see+rnd(.70,.36)+lu*.34-str*.16+(d.id[0]==='S'?.22:0)+(Q.k||0)*.10+(Q.draw?R_.mesh*.62:Q.step?.20:0)});if(Math.random()<(Q.draw?.10:.24)+str*.25){const g=lbs[Math.random()*3|0];if(g){g.see=.12;g.fool=.8;g.gap=1}} // a linebacker guesses the gap
    P.def.forEach(d=>{d.ang=null;if(d.see==null)d.see=rnd(1.15,.8)})}
  for(const d of P.dl){if(d.phys)continue;if(d.stun>0){d.stun-=dt;const k=Math.exp(-dt*1.6);d.vx*=k;d.vy*=k;d.x+=d.vx*dt;d.y+=d.vy*dt;continue}
    if(d===R_.key){ // squeeze down on the back, or sit and wait for the quarterback
      d.eng=false;if(t<.30){steer(d,d.sx,.9,2.5,dt,12);continue}
      if(R_.give==null||R_.give===false&&t-R_.kt<(d.crash?.85:.05)||R_.give&&!d.crash&&P.rt<.5){if(d.crash)chase(d,P.rec[4],5.6,dt,17);else steer(d,-R_.dir*4.3,-1.7,3.0,dt,12);continue}
      d.beat=d.beat||t;chase(d,c,(d.crash?6.3:6.9)*D_.v,dt,d.crash?11:16);continue}
    const o=P.ol[d.blk],g=dist(d,o);if(!d.beat&&(t>d.shed||g>2.3&&t>(d.trap||d.down?1.25:.9)||c&&c.y>d.y+3.2)){d.beat=t}
    if(d.beat){d.eng=false;const D=dist(d,c);chase(d,c,(t-d.beat<.4?3.4:D<3?5.8:6.5)*D_.v,dt,14);continue}
    d.eng=g<1.35&&t>.15;const away=Math.sign(d.sx-hx)||1,k=clamp(t/Math.max(.4,d.shed),0,1);if(d.eng)steer(d,d.x+away*.42*(1-k*.8),d.y+d.push*.30*(1-k),1.9,dt,10);else if(d.trap&&t<.7)steer(d,d.sx,-.9,2.2,dt,10);else if(d.down)steer(d,d.sx+g*.3,.7,1.6,dt,8);else steer(d,o.x,o.y+.75,3.6,dt,12)}
  // the line: four men on men, the spare one climbs to a linebacker
  const free=P.def.filter(d=>d.id[0]!=='C'&&!d.phys&&!(d.stun>0)&&d.ay<9).sort((a,b)=>Math.abs(a.x-hx)-Math.abs(b.x-hx));for(const d of P.def)d.held=0;
  P.ol.forEach((o,i)=>{if(o.phys)return;const pz=!Q.trap&&R_.pl.find(z=>z.o===o);if(pz&&c.y<.8&&t<2.2&&!pz.dn){const x1=R_.hole-g*.5-g*pz.j*-1.3;if((o.x-x1)*g<-.5&&t<1.8)return steer(o,x1+g*.8,-2.0-pz.j*.25,6.4,dt,24);pz.dn=1}const d=P.dl.find(z=>z.blk===i);if(d&&!d.phys&&!d.beat&&d!==R_.key){const in_=Math.sign(hx-d.x)||1;steer(o,d.x+in_*.40,d.y-.82,t<.2?3.4:4.6,dt,20);return}
    let b=null,m=8;for(const f of free){if(f.tk_&&f.tk_!==o||(f.hld||0)>f.hmax)continue;const z=dist(f,o);if(z<m){m=z;b=f}}
    if(b){b.tk_=o;const D=dist(b,c)||1;steer(o,b.x+(c.x-b.x)/D*.6,b.y+(c.y-b.y)/D*.6,6.0,dt,17);if(dist(b,o)<1.3){b.held=1;b.hld=(b.hld||0)+dt;o.on_=b}else o.on_=null}else{o.on_=null;steer(o,mix(o.x,c.x,.1),o.y+2.4,3.6,dt,9)}});
  // tight end and receivers: the nearest man who is not already blocked
  if(mode==='live'){const busy=new Set();for(const r of P.rec.slice(0,4)){if(r.i===2&&Q.te&&!r.phys){const x1=Q.te===2?R_.hole+g*.8:-g*5.0;if(!r.dn&&Math.abs(r.x-x1)>1.1&&t<1.7){steer(r,x1,Q.te===2?-2.4:-1.6,6.6,dt,22);continue}r.dn=1}let b=null,m=12;for(const d of P.def){if(busy.has(d)||d.phys||d.tk_)continue;const z=dist(d,r);if(z<m){m=z;b=d}}if(b){busy.add(b);steer(r,b.x+(c.x-b.x)*.10,b.y-.9,5.8,dt,15);if(dist(b,r)<1.15){b.held=1;b.hld=(b.hld||0)+dt*.7;r.blkd=b}else r.blkd=null}}}
  P.heat=P.scr?mix(P.heat,.3,dt*3):0}
/* a defender who has not read the play yet still thinks it might be a pass */
const R_f=d=>P.run.kt!=null&&P.t-P.run.kt<(d.fool||0);
function reads(d,dt){if(!P.run||d.phys||d.stun>0)return false;if(P.t<d.see){const z=d.job;steer(d,d.bx+(Array.isArray(z)?(z[0]*P.sg-d.bx)*.12:0),d.by+(d.id[0]==='C'?.8:0),2.2,dt,10);return true}
  const c=mode==='run'?P.car:P.scr&&!(R_f(d))?P.qb:P.rec[4],deep=d.id[0]==='S'&&d.ay>11;if(d.held>0){chase(d,c,1.1,dt,9);return true}
  if(mode!=='live'&&(!P.ho||P.rt>1.5))return false;if(P.scr&&mode==='live'&&!R_f(d)&&c.y>0){chase(d,c,(deep?7.4:7.5)*D_.v,dt,deep?18:20);return true}chase(d,c,(d.id[0]==='C'?5.2:deep?(P.rt>.9&&d.fool>(d.id==='S1'?.72:.76)?2.6:5.2):6.0)*D_.v,dt,14);return true}
function runLive(dt){const R_=P.run,b=P.rec[4],q=P.qb;if(!P.scr&&!q.phys){q.ix=q.iy=0;const k=Math.exp(-dt*6);q.vx*=k;q.vy*=k}
  if(R_.qb&&!P.scr){if(R_.Q.draw&&!q.phys){q.vy=P.t<.5?-3.2:0;q.y+=q.vy*dt}if(!b.phys&&Math.abs(b.x)<8)steer(b,R_.hole,2,6.2,dt,22);if(P.t>=R_.mesh&&!q.phys){R_.give=false;P.scr=true;R_.kt=P.t;q.vx=R_.dir*1.2;q.vy=2.4;for(const d of P.def)d.fool=Math.min(d.fool||0,.30);on.event('keep');on.ui()}return}
  if(R_.qb&&P.scr&&!b.phys){steer(b,b.x*.7+R_.hole*.3,b.y+4,6.0,dt,16);return}
  if(R_.give==null&&R_.Q.step&&P.t<.34){if(!b.phys)steer(b,b.x-R_.dir*2,b.y+.2,3.4,dt,16);return}
  if(R_.give==null){const mx=q.x+(-R_.dir)*.15,my=q.y+.62,u=P.t/R_.mesh;if(P.t<.18)steer(b,b.x,b.y,.5,dt,10);else{const D=Math.hypot(mx-b.x,my-b.y),tl=Math.max(.05,R_.mesh-P.t);if(!b.phys)steer(b,mx,my,clamp(D/tl*1.15,1.2,6),dt,34)}
    if(P.t>=R_.mesh){if(b.phys||q.phys)return;b.x-=b.vx*dt;b.y-=b.vy*dt;handOff()}}
  else if(P.scr&&!b.phys){steer(b,b.x+R_.dir*3,b.y+4,5.6,dt,14)}}
export function forceRun(i){newPlay();P.pick=false;choosePlay({t:'run',i})}
// for checking the book: this play against this coverage
export function forceNew(i,c){newPlay();P.cov=P.show=c;const a=COV[c].a;for(const d of P.def){d.job=a[d.id];d.blk=undefined}setPlay(i);P.mo=null;placeDef()}

/* who had which job on this snap, for the film room. Landmarks in yards, already turned to the side they were played on */
export const jobs=()=>P.def.map(d=>Array.isArray(d.job)?{z:[d.job[0]*P.sg,d.job[1],d.job[2]||0]}:d.job==='b'?{b:1}:{m:d.man?P.rec.indexOf(d.man):-1});
export const shown=()=>Object.values(COV[P.show].a).filter(Array.isArray).map(z=>({z:[z[0]*P.sg,z[1],z[2]||0]}));
