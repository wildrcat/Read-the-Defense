// Which stadium and home team this visit uses. Chosen on the menu, read once while the game loads.
export const VENUES={
 summit:{id:'summit',name:'Summit',NAME:'SUMMIT',css:'#4d0f1c',css2:'#5c1222',hud:['#6b1528','#4a0d1a'],off:'p_off.webp',paint:[.078,.006,.013],num:[.075,.005,.012],bench:[.075,.006,.013],hx:35.5,label:'Summit'},
 prairie:{id:'prairie',name:'Prairie',NAME:'PRAIRIE',css:'#841617',css2:'#841617',hud:['#97191b','#6d1012'],off:'p_off2.webp',paint:[.200,.0085,.0095],num:[.215,.0085,.0095],bench:[.215,.009,.010],hx:31,label:'Prairie',mod:'prairie',away:'p_def.webp',show:'show_p.json'},
 bayou:{id:'bayou',name:'Bayou',NAME:'BAYOU',css:'#46166b',css2:'#5a2a91',hud:['#5b2589','#3a1158'],off:'p_bayou.webp',paint:[.055,.014,.135],num:[.80,.47,.02],bench:[.070,.018,.17],hx:32.6,label:'Bayou',hz:[64.2,57.7],mod:'bayou',away:'p_def.webp',show:'show_b2.json'},
 highland:{id:'highland',name:'Highland',NAME:'HIGHLAND',css:'#e8730c',css2:'#e8730c',hud:['#f07d12','#c65c04'],off:'p_highland.webp',paint:[.80,.205,.004],num:[.80,.21,.006],bench:[.78,.20,.006],hx:32.6,label:'Highland',hz:[59.2,59.2],mod:'highland',away:'p_crimson.webp',show:'show_h.json',
  opp:{css:'#9c1529',grad:['#a81a30','#7a0d1f'],num:[.34,.008,.022],line:[.02,.006,.008],bench:[.30,.010,.022]}},
 frontier:{id:'frontier',name:'Frontier',NAME:'FRONTIER',css:'#1c4fc4',css2:'#1c4fc4',hud:['#2458cf','#153a93'],off:'p_frontier.webp',paint:[.010,.070,.46],num:[.012,.075,.48],bench:[.012,.075,.46],hx:32.6,hz:[62.8,62.8],label:'Frontier Dome',place:'Frontier Dome',mod:'frontier',away:'p_crimson.webp',show:'show_f.json',
  opp:{css:'#9c1529',grad:['#a81a30','#7a0d1f'],num:[.34,.008,.022],line:[.02,.006,.008],bench:[.30,.010,.022]}},
 brazos:{id:'brazos',name:'Brazos',NAME:'BRAZOS',css:'#bf5700',css2:'#bf5700',hud:['#c96209','#9a4600'],off:'p_brazos.webp',paint:[.46,.085,.002],num:[.46,.088,.004],bench:[.46,.085,.004],hx:36.4,hz:[60,62.2],label:'Brazos',mod:'brazos',away:'p_crimson.webp',show:'show_z.json',
  opp:{css:'#9c1529',grad:['#a81a30','#7a0d1f'],num:[.34,.008,.022],line:[.02,.006,.008],bench:[.30,.010,.022]}}};
let id='summit';try{id=localStorage.getItem('rtd-venue')||id}catch(e){}if(typeof window!=='undefined'&&window.__venue)id=window.__venue;
{const q=new URLSearchParams(location.search).get('v_');if(q)id=q}
export const VN=VENUES[id]||VENUES.summit;
/* half the width from wall to wall. Prairie's stands sit four and a half metres closer, so its sidelines are packed tighter: sq moves anything beyond the white border in to fit */
export const HX=VN.hx,sq=HX>33?x=>x:x=>{const a=Math.abs(x);return a>26.6?Math.sign(x)*(26.6+(a-26.6)*.47):x};
