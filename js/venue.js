// Which stadium and home team this visit uses. Chosen on the menu, read once while the game loads.
export const VENUES={
 summit:{id:'summit',name:'Summit',NAME:'SUMMIT',css:'#4d0f1c',css2:'#5c1222',hud:['#6b1528','#4a0d1a'],off:'p_off.webp',paint:[.078,.006,.013],num:[.075,.005,.012],bench:[.075,.006,.013],label:'Summit'},
 prairie:{id:'prairie',name:'Prairie',NAME:'PRAIRIE',css:'#841617',css2:'#841617',hud:['#97191b','#6d1012'],off:'p_off2.webp',paint:[.200,.0085,.0095],num:[.215,.0085,.0095],bench:[.215,.009,.010],label:'Prairie'}};
let id='summit';try{id=localStorage.getItem('rtd-venue')||id}catch(e){}if(typeof window!=='undefined'&&window.__venue)id=window.__venue;
{const q=new URLSearchParams(location.search).get('v_');if(q)id=q}
export const VN=VENUES[id]||VENUES.summit;
