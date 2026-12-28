// Offline contract checks only. No client, network, subprocess, game loop or map simulation.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const noop=()=>{};
const p={x:0,y:0,r:12,hp:100,level:5,fieldWeapons:[{model:'pistol',id:'p',mods:[],level:1}]};
const s={sector:2,elapsed:225,phase:'combat',v2:{mapTime:45}};
const G={MapTrial:{infinite:true,expanded:true,directed:true},Game:{state:'playing',player:p},
 Camera:{setRoomBounds:noop},World:{isFree:()=>true},Path:{reachable:()=>true},
 RiftCompanion:{clear:noop,startRun:noop},RiftAnomalies:{catalog:[]},Audio:{sfx:noop},
 Expedition:{state:s,enemyCap:80,awaitTerminal(){s.phase='terminal';return true},resolveTerminal(){s.phase='combat'},
 awaitArmament(){s.phase='armament';return true},resolveArmament(){s.phase='combat'}}};
const math=Object.create(Math);
const env=vm.createContext({G,Math:math,window:{location:{search:''}},URLSearchParams});
function load(...names){
 for(const name of names)vm.runInContext(fs.readFileSync(require.resolve('../js/'+name+'.js'),'utf8'),env,{filename:name});
}
load('systems/rift-director','data/rift-power-tuning','systems/rift-powers','systems/rift-expedition');
const R=G.RiftExpedition;
const geometry={spawnPoints:[{x:350,y:0}],exit:{x:800,y:0}};
function begin(random=()=>0){
 math.random=random;R.startRun(47);R.startMap(geometry,2,47,p);
}
const at=t=>R.updateOrigin(0,t,p);
const classic=G.RiftDirector.create({rng:()=>.99});
classic.startMap('old',2);
assert.deepEqual(Array.from(classic.advanceTo(300),o=>o.atSeconds),[60,120,180,240]);
begin();R.startMap(geometry,1,47,p);at(180);assert.equal(R.state.director.requests.length,0);
console.log('PASS classic schedule and first sector exclusion');
let rolls=[.99,.99,0,.99,0,0,0,0,0,0];
begin(()=>rolls.shift());at(28);at(56);at(84);
const first=R.state.portal;assert.equal(first.tier,'D5');assert.equal(first.remaining,45);
at(112);at(112);assert.equal(R.state.portal.id,first.id);
assert.equal(R.state.director.requests.length,2);assert.equal(R.state.director.appearanceCount,1);
at(128.99);assert.equal(R.state.portal.id,first.id);
at(129);assert.notEqual(R.state.portal.id,first.id);assert.equal(R.state.portal.remaining,45);
assert.equal(R.state.director.appearanceCount,2);assert.equal(rolls.length,0);
at(174);assert.equal(R.state.portal.status,'expired');at(180);assert.equal(R.state.director.opportunities.length,4);
console.log('PASS latest pair 84/112, one pending, opens 129, closes 174, no duplicate RNG');
for(let mask=0;mask<16;mask++){
 const values=[];let accepted=0;
 for(let i=0;i<4&&accepted<2;i++){
  if(mask&(1<<i)){values.push(0,0,0,0);accepted++}else values.push(.9);
 }
 begin(()=>values.shift());
 for(const t of [28,56,73,84,101,112,118,129,146,157,174,180])at(t);
 const d=R.state.director;assert.equal(d.appearanceCount,accepted);
 assert.equal(d.opportunities.length,4);assert.ok(!d.requests.some(r=>r.status==='pending'));
 assert.notEqual(R.state.portal?.status,'open');assert.equal(values.length,0);
}
console.log('PASS 16 combinations, cap 2, four decisions, no open portal at 180');
begin();at(28);at(56);R.startMap(geometry,3,42,p);at(0);assert.equal(R.state.portal,null);
G.World.isFree=()=>false;at(28);assert.equal(R.state.director.requests[0].status,'failed');
G.World.isFree=()=>true;at(56);assert.equal(R.state.director.appearanceCount,1);
console.log('PASS sector reset and unreachable point releases reservation');
R.clear();G.RiftExpedition={state:{active:false}};
load('data/playable-arsenal','data/field-catalog','systems/field-stats','systems/infinite-progression','systems/field-combat','systems/supply','systems/armament-rewards','systems/weapon-terminal','systems/hungry');
const A=G.ArmamentRewards,T=G.WeaponTerminal,H=G.Hungry,P=G.RiftPowers;
math.random=()=>assert.fail('unexpected RNG');
G.Content={pursuer:{dex:1}};G.Enemy=class{};let actor;
G.EnemyMgr={count:0,all:()=>[],add(e){actor=e;return e}};
G.FieldCombat.reset(p,[{model:'pistol',id:'p',mods:[],level:1}]);P.startRun();H.start(12);
let seed=1;while(H.roll(12,seed+':2:supply:1')>=.1)seed++;
T.reset({entry:{x:0,y:0}},{player:p,sector:2,seed});Object.assign(p,T.state.point);
assert.ok(!H.trap&&T.open());const model=T.state.models[0];T.close();assert.ok(T.open());assert.equal(T.state.models[0],model);
assert.ok(T.choose(1,model));assert.ok(!T.choose(1,model));assert.equal(p.fieldWeapons.length,2);
T.tick(85,p);assert.ok(H.trap);Object.assign(p,T.state.point);assert.ok(T.open());assert.ok(!T.open());
T.tick(45,p);assert.equal(T.schedule.clock,0);
actor.die();actor.fade=0;assert.ok(H.settle(p));const token=H.offer;assert.ok(!H.settle(p));
assert.ok(H.resolve(token,'take'));assert.ok(!H.resolve(token,'take'));assert.equal(P.state.wins,0);assert.equal(P.state.owned.length,1);
T.tick(85,p);assert.equal(T.schedule.ordinal,2);assert.notEqual(T.schedule.key,token.key);
console.log('PASS fixed supply, double claim, trap, single power, no rift pity, next ID');
A.startRun();
for(const kind of ['boss','elite']){
 const id='run:2:'+kind;
 assert.ok(A.offer({id,kind,seed:9,player:p}));assert.ok(A.claim(id,p).ok);
 assert.equal(A.claim(id,p).outcome,'already-claimed');
}
assert.equal(A.offer({id:'r',kind:'rift',seed:9,player:p}),null);assert.ok(A.claimAll(p));assert.equal(A.state.receipts.length,2);
console.log('PASS boss and elite receipts once, crossing claimAll, rift excluded');
// Additional isolated receipt and boss controller checks. No expedition loop.
for(const discard of [true,false]){
 G.FieldCombat.reset(p,[{model:'pistol',id:'first',mods:[],level:1}]);
 A.startRun();s.phase='combat';const id='crossing';A.offer({id,kind:'boss',seed:1,player:p});
 assert.equal(A.claimAll(p),false);assert.equal(s.phase,'armament');
 const item=A.state.pending.models[0];assert.ok(item);
 assert.ok(discard?A.discard():A.choose(item));assert.ok(A.claimAll(p));
 assert.equal(A.state.receipts.length,1);assert.equal(p.fieldWeapons.length,discard?1:2);
 assert.ok(!A.discard()&&!A.choose(item));assert.equal(s.phase,'combat');
}
console.log('PASS exit gate refuses unresolved reward, acquire/discard releases exactly once');
load('systems/containment-boss','systems/wave-director');
const D=G.WaveDirector;
assert.deepEqual([0,45,90,135].map(D.cap),[24,38,56,80]);
let strikes=0,calls=0;
G.U={norm:()=>[0,0]};G.FX={ring:noop};p.hurt=n=>{strikes+=n};
G.Expedition.summon=(_,n)=>{calls+=n;return 0};
const boss={x:p.x,y:p.y,hp:100,maxHp:100,dmg:15,bossSummonT:7.99,bossCd:0};
G.EnemyMgr.count=80;G.ContainmentBoss.tick(boss,.02,p);assert.equal(boss.bossWarn,.85);assert.ok(!boss.bossSummonWarn);
G.EnemyMgr.count=78;G.ContainmentBoss.tick(boss,.02,p);assert.equal(boss.bossSummonWarn,1);
G.ContainmentBoss.tick(boss,.84,p);assert.equal(strikes,15);
G.ContainmentBoss.tick(boss,.17,p);assert.equal(calls,2);
console.log('PASS pressure tiers, melee and summon request after 80 -> 78; summon sink stubbed, no actual reinforcements');
