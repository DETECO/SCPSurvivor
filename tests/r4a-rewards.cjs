'use strict';
// Local contracts, real reward modules and Player.hurt without a game loop.
const a=require('node:assert/strict'),noop=()=>{};
const G=global.G={MapTrial:{expanded:true,infinite:true,directed:true},Game:{},Enemy:class{},
 Audio:{sfx:noop},Camera:{kick:noop},FX:{burst:noop,dmgText:noop},Projectiles:{clearOrbs:noop,all:()=>[]}};
for(const f of ['data/rift-power-tuning','systems/rift-anomalies','systems/field-stats','systems/infinite-progression','systems/rift-powers','systems/field-upgrades','entities/player'])require('../js/'+f);
const A=G.RiftPowers,H='hambriento_resguardo',pl=G.Game.player=Object.assign(Object.create(G.Player.prototype),
 {hp:100,maxHp:100,fieldMode:true,fieldWeapons:[],dmgReduce:0,buffs:{def:{n:0,amount:0}},anim:{play:noop},hasItem:()=>false});
const ids=G.RiftAnomalies.catalog.map(x=>x.id);
a.deepEqual(A.catalog.map(x=>x.id),ids);
const win=(k,id,rng=()=>0)=>A.victory(k,pl,{anomalyId:id,rng});
function hidden(id){
 a.deepEqual(A.levelCards(pl),[]);a.equal(A.applyCard({id},pl),false);
 for(const revision of [true,false]){
  G.WeaponRevisionTrial={active:()=>revision,canUpgrade:()=>false};
  for(const list of [G.FieldUpgrades.candidates(pl),G.FieldUpgrades.offer(pl)])
   a(!list.some(c=>c.category==='power'||c.key.startsWith('rift-power:')));
 }
}
for(const id of ids){
 A.startRun();
 for(let i=1;i<=6;i++){
  const key=id+i,c=win(key,id).cards[0];a.equal(c.id,id);a.equal(c.apply?.(pl)??false,false);
  a(!A.choose(H,pl).accepted);a(!A.choose(ids.find(x=>x!==id),pl).accepted);
  a(A.choose(id,pl).accepted);a(!A.choose(id,pl).accepted);a.equal(win(key,id),null);
  hidden(id);a.equal(A.state.owned[0].rank,i);
 }
 a.equal(win('max',id).cards[0].id,'saturation');a(A.choose('saturation',pl).accepted);a.equal(pl.infiniteTactical.type,'power');
 a.equal(A.supplyPower('test').id,H);a(A.reject());a.equal(A.supplyPower('test'),null);
 a.equal(A.state.owned[0].rank,6);console.log('PASS',id,'assigned victory only, ranks 1..MAX, saturation, stale XP, no supply leak');
}
A.startRun();a.throws(()=>win('wrong',H));a.equal(A.state.wins,0);
win('first','huesped');A.choose('huesped',pl);
for(let i=0;i<3;i++)a.equal(win('miss'+i,'larva',()=>.25).cards.length,0);
for(let i=1;i<=6;i++){
 const k='h'+i;a.equal(A.supplyPower(k).id,H);a(!A.choose('huesped',pl).accepted);a(A.choose(H,pl).accepted);
 a(!A.choose(H,pl).accepted);a.equal(A.supplyPower(k),null);hidden(H);
 a.deepEqual(A.state.owned.map(o=>o.rank),[1,i]);a.equal(A.state.wins,4);a.equal(A.state.empty,3);
}
a.equal(A.supplyPower('max').id,'supply_protection');a(A.choose('supply_protection',pl).accepted);
a.deepEqual(pl.infiniteTactical,{type:'protection',remaining:15});a(!A.choose('supply_protection',pl).accepted);
a.equal(A.supplyPower('max'),null);a.equal(win('guarantee','larva',()=>a.fail()).cards[0].id,'larva');A.choose('larva',pl);
a.equal(A.supplyPower('full').id,'supply_protection');a(A.reject());a.equal(A.supplyPower('full'),null);
a.equal(win('chance','malla',()=>.24999).cards[0].id,'malla');a(A.choose('malla',pl).requiresReplacement);a(A.reject());
console.log('PASS Hungry 1..MAX, no reroll, pity, 15s protection, full slots');
G.InfiniteProgression.tick(15,pl);a.equal(pl.infiniteTactical,null);
const hit=n=>{pl.invuln=0;const hp=pl.hp;pl.hurt(n);return hp-pl.hp};
a.equal(hit(10),10);const ward=()=>A.state.owned.find(o=>o.id===H);
a.equal(ward().active,2.5);a.equal(ward().remaining,14);pl.hurt(10);a.equal(pl.hp,90);
const token=A.suspend();A.tick(0,pl);A.resume(token);a.equal(ward().active,2.5);
A.tick(.5,pl);a(Math.abs(hit(10)-8.2)<1e-8);a.equal(ward().active,2);a.equal(ward().remaining,13.5);
pl.dmgReduce=.69;a(Math.abs(hit(10)-3)<1e-8);pl.dmgReduce=0;
A.tick(2,pl);a.equal(hit(10),10);a.equal(ward().active,0);
A.tick(11.5,pl);a.equal(hit(10),10);a.equal(ward().activations,2);
win('replace','malla');a(A.choose('malla',pl,{replaceId:H}).accepted);a.equal(hit(10),10);
console.log('PASS real hurt, no recursion or refresh, 70% cap, pause, suspension, cooldown, removal');
const beforeReject=A.state.owned;A.supplyPower('four');a(A.choose(H,pl).requiresReplacement);a(A.reject());a.deepEqual(A.state.owned,beforeReject);
A.supplyPower('five');a(A.choose(H,pl,{replaceId:'malla'}).accepted);a.equal(ward().rank,1);
hit(10);A.tick(.5,pl);a(Math.abs(hit(10)-9.2)<1e-8);A.tick(14,pl);hit(200);a(pl.dead);a.equal(ward().active,0);
A.startRun();a.equal(A.state.owned.length,0);console.log('PASS reject/replace, rank 1, lethal hit, reset');
global.window={location:{search:''}};G.Camera.setRoomBounds=noop;G.RiftCompanion={startRun:noop,clear:noop};
require('../js/systems/rift-director');require('../js/systems/rift-expedition');
const R=G.RiftExpedition;R.startRun(47);R.startMap({},2,47,pl);
pl.dead=false;pl.hp=100;pl.dmgReduce=0;
for(let i=0;i<6;i++){
 const c=A.supplyPower('ward'+i);a(Object.isFrozen(c));a(A.choose(H,pl).accepted);
 hit(10);a(Math.abs(A.guardBonus(pl)-(8+2*i)/100)<1e-9);a.equal(A.state.cycles.length,0);
 if(i<5)A.tick(15,pl);
}
win('legacy','huesped');A.choose('huesped',pl);
const prior=A.state.owned;R.startMap({},3,48,pl);a.deepEqual(A.state.owned,prior);
a.equal(A.supplyPower('ward5'),null);a.equal(win('legacy','huesped'),null);
const suspended=A.suspend();A.tick(.5,pl);A.resume(suspended);a.equal(ward().active,2);a.equal(ward().remaining,13.5);
a.equal(A.state.owned[1].id,'huesped');a.equal(A.state.owned[1].rank,1);
console.log('PASS all six protection values, sector transfer with receipts, no rewind after active rift time');
