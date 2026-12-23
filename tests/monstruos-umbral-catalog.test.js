const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../js/data/monstruos-umbral.js'),'utf8');
function load(){
 const G={Content:{pursuer:{dex:'pursuer01'},biological:{dex:'biological01'}},SPRITE_META:{pursuer01:{base:'actors/pursuer',a:{Idle:{w:24}}}}};
 vm.runInNewContext(source,{G});return G;
}
test('the ordinary catalog includes every approved original and leaves boss/rift defs alone',()=>{
 const G=load(),api=G.MonstruosUmbral;
 assert.equal(Object.keys(api.defs).length,10);
 const ids=[...new Set(Object.values(api.pools).flat())].sort();
 assert.deepEqual(ids,Object.keys(api.defs).sort());
 for(const d of Object.values(api.defs)){
   assert.ok(d.hp>0&&d.dmg>0&&d.spd>0&&d.xp>0&&d.radius<=14);
   assert.equal(d.behavior,'umbralMonster');assert.equal(d.containment,true);
   assert.equal(d.dex,'umbral-'+d.monsterId);
 }
 api.install();assert.ok(G.SPRITE_META['umbral-marco-ciego']);
 assert.equal(api.pick('rift',0,0,3),null);
});
test('new beasts emerge from the first four real spawns, all local types by eight, no RNG consumption',()=>{
 const G=load(),api=G.MonstruosUmbral;
 for(const [map,local] of Object.entries(api.pools))for(let seed=0;seed<9;seed++){
   const deck=Array.from({length:8},(_,i)=>api.pick(map,i,0,seed));
   assert.equal(new Set(deck.slice(0,4).map(d=>d.dex)).size,4);
   assert.deepEqual(deck.filter(d=>d.monsterId).map(d=>d.monsterId).sort(),[...local].sort());
   assert.ok(Array.from({length:120},(_,i)=>api.pick(map,i,110,seed)).every(d=>!d.monsterId||local.includes(d.monsterId)));
   assert.equal(deck[0],api.pick(map,0,0,seed));
 }
});
