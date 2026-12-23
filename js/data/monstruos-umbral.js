/* EST-MON-NOR-001. Original ordinary enemies. The map director owns caps and difficulty. */
(function(root,create){
 const api=create(root);
 if(root.G)root.G.MonstruosUmbral=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,root=>{
 'use strict';
 // id, name, HP, speed, damage, xp, collision radius, visual height
 const specs=[
  ['rastrero-moqueta','Rastrero de Moqueta',24,63,7,13,11,42],
  ['polilla-tubo','Polilla de Tubo',22,66,8,14,11,46],
  ['marco-ciego','Marco Ciego',34,48,11,17,13,62],
  ['caja-carga','Caja de Carga',33,48,9,16,14,49],
  ['valvula-respirante','Válvula Respirante',32,44,9,17,13,55],
  ['archivista-grapas','Archivista de Grapas',24,47,9,16,12,57],
  ['senalero-torcido','Señalero Torcido',28,61,7,14,12,57],
  ['ascensor-sin-puertas','Ascensor Sin Puertas',37,42,12,18,14,62],
  ['babosa-cobre','Babosa de Cobre',26,55,8,15,11,37],
  ['casillero-cazador','Casillero Cazador',33,45,10,17,13,59]
 ];
 const defs=Object.freeze(Object.fromEntries(specs.map(([monsterId,name,hp,spd,dmg,xp,radius,visualHeight])=>[monsterId,Object.freeze({
   dex:'umbral-'+monsterId,monsterId,name,hp,spd,dmg,xp,radius,visualHeight,
   containment:true,behavior:'umbralMonster'
 })])));
 const pools=Object.freeze({
   m01:Object.freeze(['rastrero-moqueta','marco-ciego','senalero-torcido','ascensor-sin-puertas']),
   m02:Object.freeze(['caja-carga','valvula-respirante','polilla-tubo','senalero-torcido']),
   m03:Object.freeze(['polilla-tubo','babosa-cobre','valvula-respirante','rastrero-moqueta']),
   m04:Object.freeze(['archivista-grapas','casillero-cazador','marco-ciego','ascensor-sin-puertas'])
 });
 function install(){
   const G=root.G;
   if(!G?.SPRITE_META?.pursuer01)return;
   const fallback=G.SPRITE_META.pursuer01;
   for(const d of Object.values(defs))G.SPRITE_META[d.dex]={...fallback,a:{...fallback.a}};
 }
 // First four spawns always include two distinct local designs plus the familiar
 // biological and pursuer. Four local designs enter the rotation within eight
 // successful spawns. Advancing seconds gradually increases local variety.
 function pick(mapId,spawned,time,seed){
   const pool=pools[mapId];
   if(!pool)return null;
   const count=pool.length,i=(Math.max(0,Math.floor(spawned))%8),offset=(seed>>>0)%count;
   const local=n=>defs[pool[(offset+n+Math.floor(spawned/8))%count]];
   if(i===1)return root.G?.Content?.pursuer||null;
   if(i===3)return root.G?.Content?.biological||null;
   if(i===0)return local(0);
   if(i===2)return local(1);
   if(i===4)return local(2);
   if(i===6)return local(3);
   // Keep the original threat mix in the first minute. The pressure system
   // already scales the population, so variety changes without extra spawns.
   return time<60?(i===5?root.G?.Content?.pursuer:root.G?.Content?.biological)||null:local(i===5?0:2);
 }
 return Object.freeze({defs,pools,install,pick});
});
