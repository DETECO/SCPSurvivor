// R1. Independent draw, never advances map or combat RNG.
G.Supply=(()=>{
 const bands=[
  [1,0,1,['pistol','baton','smg']],
  [3,90,1,['shotgun','AR01']],
  [6,300,2,['CC04','IN03','RU04','TE01']],
  [9,600,3,['FR07','PE04','AN09']]
 ];
 const active=()=>!!G.PlayableArsenal?.active();
 function pool(player,state){
  const {elapsed,sector}=state;
  if(!Number.isFinite(elapsed)||!Number.isInteger(sector)||!Number.isInteger(player?.level))return [];
  return bands.flatMap(([level,t,s,ids])=>player.level>=level&&elapsed>=t&&sector>=s?ids:[])
   .filter(id=>G.FieldCatalog.models[id]&&G.PlayableArsenal.ids().includes(id)&&!player.fieldWeapons.some(w=>w.model===id));
 }
 function pick(player,id){
  const state=G.Expedition.state;
  const reserved=String(id).startsWith('event:')?G.WeaponTerminal?.state.models[0]:null;
  const ids=pool(player,state).filter(m=>m!==reserved);
  let h=2166136261;
  for(const ch of state.sector+':'+id)h=Math.imul(h^ch.charCodeAt(0),16777619);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return ids[Math.floor(((h^(h>>>16))>>>0)/4294967296*ids.length)]||null;
 }
 const art=d=>(['smg','shotgun','baton'].includes(d.id)?'assets/ui/armory-014/':'assets/menus/approved-weapons-arm-vis-r1/')+d.artId+'-32.png';
 function draw(ctx,near){
  // Small stepped surfaces, same contact point as the original map marker.
  const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  r(-19,-3,39,10,'#09080788');r(-15,0,31,6,'#0c0906bd');
  if(near){r(-20,-10,39,14,'#f59b161c');r(-15,4,31,2,'#ffc25661');}
  r(-17,-18,29,20,'#171411');r(-14,-16,29,20,'#171411');r(-10,-14,28,19,'#15100e');
  r(-16,-17,27,15,'#694115');r(-14,-16,28,16,'#b16e20');
  r(-11,-14,27,17,'#935416');r(-9,-12,25,13,'#c18728');
  r(-15,-17,26,1,'#f4ba53');r(-13,-15,26,1,'#ce932f');
  r(-10,-13,26,2,'#ffd57c');r(-16,-12,3,2,'#3d2614');r(-13,-10,4,2,'#231d15');
  r(-10,-9,27,2,'#392715');r(-15,-8,2,5,'#151211');r(-13,-4,3,2,'#151211');
  for(const x of [-7,11]){
   r(x-6,-17,4,2,'#41342a');r(x-3,-15,4,2,'#261e17');
   r(x,-13,3,17,'#33291f');r(x-1,-12,5,6,'#15120e');
   r(x,-11,3,2,'#c7a679');r(x,-8,3,1,'#816242');r(x-1,1,5,3,'#201a16');
  }
  r(-3,-9,13,1,near?'#fff7cb':'#f6b444');r(1,-6,5,5,'#54320f');
  r(2,-5,3,3,'#d7a346');r(3,-6,1,3,'#382314');r(-3,-3,2,1,'#efd285');
  r(8,0,2,1,'#73481a');r(-14,-14,2,2,'#ffcd66');
 }
 return {active,pool,pick,art,draw};
})();
