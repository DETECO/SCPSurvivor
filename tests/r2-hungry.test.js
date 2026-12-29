'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
function setup(){
 const s={phase:'combat',elapsed:33,sector:1};
 const p={x:0,y:0,r:12,hp:100,maxHp:100,level:4,hurt(n){this.hp-=n},fieldWeapons:[{id:'w',model:'pistol',level:1}]};
 const G={MapTrial:{expanded:true,infinite:true},Game:{state:'playing',player:p},Content:{pursuer:{dex:1}},DEX_BY:{},Coop:{},U:{dist2:(x,y,a,b)=>(x-a)**2+(y-b)**2,rand:()=>2,norm:()=>[1,0]},Sprites:{Animator:class{busy(){return false}play(){}},bodyHeight:()=>50},Audio:{sfx(){}},FX:{dmgText(){},spark(){}},Progress:{kill(){}},World:{isFree:()=>true,projectileBlock:()=>false,collide(){}},Path:{reachable:()=>true,dirFor:()=>null},
  RiftExpedition:{state:{active:false}},Expedition:{state:s,enemyCap:80,awaitTerminal(){if(s.phase!=='combat')return false;s.phase='terminal';return true},resolveTerminal(){s.phase='combat'}}};
 const env=vm.createContext({G,Math:Object.create(Math),URLSearchParams,performance});
 for(const name of ['data/playable-arsenal','data/field-catalog','data/rift-power-tuning','systems/rift-powers','entities/enemy','systems/supply','systems/weapon-terminal','systems/hungry','ui/hungry']){
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+name+'.js'),'utf8'),env,{filename:name});
 }
 const h=G.Hungry,t=G.WeaponTerminal,a=G.RiftPowers;
 h.start(73);a.startRun();
 function map(n,seed){
  s.sector=n;t.reset({entry:{x:0,y:0}},{player:p,seed,sector:n});Object.assign(p,t.state.point);t.tick(.1,p);
 }
 function seedFor(n){let k=1;while(h.roll(73,k+':'+n)>=.1)k++;return k;}
 function spawn(){
  map(1,seedFor(1));assert(!h.trap);assert(t.open());assert(t.discard());
  map(2,seedFor(2));assert(h.trap);assert(t.open());assert.equal(s.phase,'combat');assert(!t.open());assert.equal(G.EnemyMgr.count,1);
  return G.EnemyMgr.all()[0];
 }
 function win(){
  const e=spawn();e.hurt(9999);assert(h.defeated);
  for(let i=0;i<36;i++)G.EnemyMgr.update(1/60,[p]);
  assert.equal(G.EnemyMgr.count,0);assert(h.settle(p));assert(!h.settle(p));return h.offer;
 }
 return {G,p,s,h,t,a,map,seedFor,spawn,win,env};
}
test('R2 | seed distribution, replay, skipped maps and cancel protect first consumed supply',()=>{
 const {h,map,t,seedFor,env}=setup();let hits=0;
 env.Math.random=()=>assert.fail('RNG');
 for(let i=0;i<100000;i++){
  const key=(Math.imul(i,2654435761)>>>0)+':2',r=h.roll(i,key);
  assert.equal(r,h.roll(i,key));if(r<.1)hits++;
 }
 console.log('100000 seeds, traps',hits);assert(Math.abs(hits-10000)<350);
 map(1,seedFor(1));map(3,seedFor(3));assert(!h.trap);assert(t.open());t.close();map(4,seedFor(4));assert(!h.trap);
 assert(t.open());assert(t.discard());map(5,seedFor(5));assert(h.trap);
 h.start(73);map(5,seedFor(5));assert(!h.trap);
});
test('F3 | failed eligible boxes climb four bands, exclude a second encounter per map and reset on defeat',()=>{
 const {G,h,p}=setup();
 let serial=0;
 function box(sector,lower,upper){
  let key,value;
  do{key='f3:'+ ++serial;value=h.roll(73,key);}while(value<lower||value>=upper);
  h.map(key,sector);
  return key;
 }
 for(let i=0;i<12;i++){box(1,0,.1);assert(!h.trap);}
 h.consumed();
 const expected=[.10,.15,.25,.40];
 for(let failures=0;failures<expected.length*3;failures++){
  const chance=expected[Math.floor(failures/3)];
  // Choose a roll just above the current band. It must not prematurely use the next band.
  const key=box(2,chance,chance+.005);assert(!h.trap);
  h.map(key,2);assert(!h.trap);
 }
 box(2,.26,.39);assert(h.trap);
 assert(h.wake(p,p));
 const actor=G.EnemyMgr.all()[0];
 actor.hurt(1e6);assert(actor.dead);assert.equal(actor.xp,0);
 box(2,0,.09);assert(!h.trap);
 box(3,.105,.14);assert(!h.trap);
 box(3,0,.09);assert(h.trap);
});
test('R2 | cap and no reroll on opening, real enemy manager, freeze, rift and dodge',()=>{
 const {G,h,t,p,map,seedFor}=setup();map(1,4);t.open();t.discard();map(2,seedFor(2));
 G.Expedition.enemyCap=0;assert(!t.open());assert(h.trap);G.Expedition.enemyCap=80;assert(t.open());assert(!t.open());
 const e=G.EnemyMgr.all()[0];G.Game.state='paused';e.update(3,p);G.Game.state='playing';G.RiftExpedition.state.active=true;e.update(3,p);
 assert.equal(e.age,0);G.RiftExpedition.state.active=false;
 for(let i=0;i<138;i++)e.update(1/60,p);assert.equal(p.hp,100);assert(e.wind>0);
 p.x+=90;for(let i=0;i<10;i++)e.update(1/60,p);assert.equal(p.hp,100);
 h.reset();assert(!h.offer&&!h.defeated);
});
test('R2 | warned bite, obstacle, capped hit, no repeated contact, movement and death',()=>{
 for(const blocked of [true,false]){
  const {G,p,spawn,h}=setup();const e=spawn();p.x+=25;
  for(let i=0;i<100;i++)e.update(1/60,p);
  G.World.projectileBlock=()=>blocked;
  for(let i=0;i<80;i++)e.update(1/60,p);
  assert.equal(p.hp,blocked?100:90);
  const x=e.x;p.x+=200;G.World.isFree=tx=>tx<=x+10;for(let i=0;i<80;i++)e.update(1/60,p);
  assert(e.x>x&&e.x<=x+10);p.dead=true;e.die();e.fade=0;assert(!h.settle(p));h.reset();assert(!h.offer);
 }
});
test('R2 | guarantee, accept once, pause guard, no pity or gold, rejection',()=>{
 for(const reject of [true,false]){
  const {G,h,a,win,s}=setup();const token=win();assert.equal(token.card.id,'hambriento_resguardo');assert.equal(s.phase,'terminal');
  G.Game.state='paused';assert(!h.resolve(token,'take'));G.Game.state='playing';
  assert(h.resolve(token,reject?'reject':'take'));assert(!h.resolve(token,'take'));assert.equal(s.phase,'combat');
  assert.equal(a.state.owned.length,reject?0:1);assert.equal(a.state.wins,0);assert.equal(a.state.empty,0);assert(!a.state.pending);
  assert.equal(a.supplyPower(token.key),null);
 }
});
test('R2 | full portfolio, rank vs MAX, explicit replacement or rejection, pity unchanged',()=>{
 for(const ids of [['esporario','malla','larva'],['huesped','larva','malla'],['huesped']]){
  const {p,a,win,h}=setup();
  for(const id of ids){a.victory(id,p,{rng:()=>0,anomalyId:id});a.choose(id,p)}
  if(ids.length>1)for(const id of ids)for(let i=0;i<5;i++){a.victory(id+i,p,{rng:()=>0,anomalyId:id});assert(a.choose(id,p).accepted);}
  a.victory('empty',p,{rng:()=>1,anomalyId:'portador'});
  const token=win();
  if(ids.length===3){
   assert(!h.resolve(token,'take'));assert.equal(a.state.owned.length,3);
   assert(h.resolve(token,'take',ids[1]));assert.equal(a.state.owned.length,3);assert(!a.state.owned.some(o=>o.id===ids[1]));
  }else{assert(h.resolve(token,'take'));assert.deepEqual(Array.from(a.state.owned,o=>o.id),['huesped','hambriento_resguardo']);assert.equal(a.state.owned[0].rank,1)}
  assert.equal(a.state.empty,1);assert.equal(a.state.wins,ids.length*(ids.length>1?6:1)+1);
 }
});
