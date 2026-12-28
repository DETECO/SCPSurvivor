const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=name=>fs.readFileSync(require.resolve('../js/'+name+'.js'),'utf8');
function fixture(name){
 const body=fs.readFileSync(require.resolve('./'+name+'.test.js'),'utf8').split('function setup')[1].split('\ntest(')[0];
 return vm.runInNewContext('(function setup'+body+')',{require,fs,vm,Math,URLSearchParams,performance,assert});
}
const setup=fixture('v2-map-director'),supply=fixture('r1-supply');
function directed(G){
 Object.assign(G.MapTrial,{expanded:true,directed:true,infinite:true,duration:180,bossAt:180});
 vm.runInNewContext(src('systems/wave-director'),{G});
}
test('R3 public entry, 180 active seconds, no timeout or duplicate, door and next sector',()=>{
 const env={G:{},URLSearchParams,window:{location:{hostname:'deteco.github.io',protocol:'https:',pathname:'/SCPSurvivor/',search:''}}};
 vm.runInNewContext(src('systems/map-trial'),env);
 assert.equal(env.G.MapTrial.bossAt,180);assert.equal(env.G.MapTrial.duration,180);
 const {G,player}=setup(1,false,true,{prepare:directed});
 const E=G.Expedition;let rewards=0;
 G.ArmamentRewards={state:{},offer(){rewards++},claimAll(){return true}};
 G.RunContinuity={canAdvance:()=>false};E.update(200);assert.equal(E.state.elapsed,0);delete G.RunContinuity;
 E.awaitTerminal();E.update(45);E.resolveTerminal();E.awaitArmament();E.update(12);E.resolveArmament();
 G.RiftExpedition={state:{active:true},updateRoom(){}};E.update(120);delete G.RiftExpedition;
 assert.equal(E.state.elapsed,0);
 for(let i=1;i<=10800;i++){E.update(1/60);assert.equal(E.state.v2.bossSpawned,i===10800)}
 assert.equal(E.state.v2.mapTime,180);E.update(600);assert.equal(E.state.v2.doorOpen,false);
 const bosses=G.EnemyMgr.all().filter(e=>e.boss);assert.equal(bosses.length,1);
 // The synthetic exit is x=32. Waiting at x=0 crosses immediately (radius 24+12).
 player.x=-120;assert.ok(Math.abs(player.x-E.state.exit.x)>24+player.r);
 bosses[0].dead=true;E.update(.1);E.update(.1);assert.equal(rewards,1);assert.equal(G.MapTrial.arrivals,1);
 assert.equal(E.state.sector,1);assert.equal(E.state.v2.mapTime,180); player.x=E.state.exit.x;player.y=E.state.exit.y;E.update(.1);assert.equal(E.state.sector,2);assert.equal(E.state.v2.mapTime,0);
});
test('R3 10000 independent schedules, no global RNG, no reroll, fixed loot and reset',()=>{
 const {G,p,t,s,env}=supply();G.MapTrial.directed=true;G.EnemyMgr={all:()=>[],count:0};
 vm.runInContext(src('systems/hungry'),env);
 const hist=[0,0,0,0];let traps=0;
 for(let seed=0;seed<10000;seed++){
  G.Hungry.start(seed);t.reset({entry:{x:0,y:0}},{player:p,seed});Object.assign(p,t.state.point);
  assert.ok(!G.Hungry.trap&&t.open());const id=t.state.models[0];t.close();t.tick(600,p);
  assert.equal(t.schedule.clock,0);assert.ok(t.open());assert.equal(t.state.models[0],id);assert.ok(t.discard());
  let index=-1;for(const d of [25,20,20,20]){index++;t.tick(d,p);if(t.state.available)break}
  assert.equal(t.schedule.ordinal,1);assert.equal(t.schedule.key,seed+':1:supply:1');
  hist[index]++;if(G.Hungry.trap)traps++;
 }
 console.log({hist,traps});assert.ok(traps>900&&traps<1100);
 hist.forEach((v,i)=>assert.ok(Math.abs(v-[3000,3850,2520,630][i])<180));
});
test('R3 no space: maintain a single pending win, freeze on pause, boss or unresolved mimic',()=>{
 const {G,p,t,s}=supply();G.MapTrial.directed=true;G.EnemyMgr={all:()=>[]};
 assert.ok(t.open()&&t.discard());G.World.isFree=()=>false;
 G.Game.state='paused';t.tick(120,p);G.Game.state='playing';G.Hungry={busy:true,hint(){}};t.tick(120,p);delete G.Hungry;
 assert.equal(t.schedule.clock,0);t.tick(85,p);const a=t.schedule.attempt;assert.ok(t.schedule.pending);
 t.tick(600,p);assert.equal(t.schedule.attempt,a);G.World.isFree=()=>true;
 s.phase='boss';t.tick(2,p);assert.ok(!t.state.available);s.phase='combat';t.tick(2,p);assert.ok(t.state.available);
 t.tick(600,p);assert.equal(t.schedule.ordinal,1);
 p.level=99;s.sector=3;s.elapsed=59;assert.equal(G.Supply.pool(p,s).length,4);
 s.elapsed=360;assert.equal(G.Supply.pool(p,s).length,11);
});
