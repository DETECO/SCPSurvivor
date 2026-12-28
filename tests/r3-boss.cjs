// Isolated Custodio contract. Actual roster, definitions, AI and Expedition.summon.
// Skip movement during the single clock jump. Discrete AI calls below use a stationary boss.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const noop=()=>{},dist=(x,y,a,b)=>Math.hypot(x-a,y-b);
const p={x:0,y:0,hp:100,maxHp:100,kills:0,level:1,xp:0,xpNext:999,update:noop};
const G={MapTrial:{enabled:true,infinite:true,expanded:true,directed:true,duration:180,bossAt:180},
 U:{dist,rand:()=>1,norm:()=>[0,0]},DEX_BY:{},Coop:{},
 Sprites:{Animator:class{loop(){} update(){}},bodyHeight:()=>44,dirFromAngle:()=>0},
 World:{reset:noop,setFixture:noop,setBiome:noop,isFree:()=>true,update:noop},
 Camera:{w:512,h:768,sees:()=>false,follow:noop},Path:{clear:noop,update:noop,reachable:()=>true},
 SectorMaps:{generate:()=>({fixture:{},entry:{x:0,y:0},exit:{x:800,y:0},bossSpawn:{x:180,y:0},spawnPoints:[320,376,432,488].map(x=>({x,y:0}))})},
 FieldStats:{apply:noop},FieldAbilities:{reset:noop,tick:noop},FieldCombat:{reset:noop,tick:noop},
 FX:{update:noop},Combat:{resolve:noop},Spawner:{CAP:64,say:noop,tickBanner:noop},
 Input:{reset:noop},Touch:{reset:noop},Projectiles:{clear:noop,update:noop},Pickups:{clear:noop,update:noop}};
const ctx=vm.createContext({G});
for(const name of ['data/field-catalog','data/content','entities/enemy','systems/containment-boss','systems/containment-ai','systems/wave-director','systems/expedition-pressure','systems/expedition'])
 vm.runInContext(fs.readFileSync(require.resolve('../js/'+name+'.js'),'utf8'),ctx,{filename:name});
const E=G.Expedition,M=G.EnemyMgr,update=M.update;
function start(n){
 G.World.isFree=G.Path.reachable=()=>true;
 E.start(p,{seed:7});M.update=noop;E.update(180);M.update=update;
 assert.equal(E.state.spawned,4);assert.equal(E.state.v2.spawnClosed,true);
 const boss=M.all().find(e=>e.boss);assert.ok(boss);assert.equal(M.count,5);
 while(M.count<n)fill();return boss;
}
function fill(){M.add(new G.Enemy(G.Content.pursuer,600,M.count*36,{hp:1,spd:1,dmg:1}))}
const tick=dt=>G.ContainmentAI.tick(b,dt,p);
let b=start(78);
tick(7.99);assert.ok(!b.bossSummonWarn);tick(.01);assert.equal(b.bossSummonWarn,1);
tick(.99);assert.equal(M.count,78);tick(.01);assert.equal(M.count,80);assert.equal(b.minions.length,2);
for(const m of b.minions){
 assert.equal(m.def,G.Content.pursuer);assert.equal(M.get(m.id),m);
 assert.ok(dist(m.x,m.y,p.x,p.y)>=100);assert.ok(G.World.isFree(m.x,m.y,m.r));
}
tick(9);assert.equal(M.count,80);assert.ok(!b.bossSummonWarn);
console.log('PASS 78+2=80 including boss, 8s + 1s, real pursuers, no further cue at cap');
b=start(79);tick(8);tick(1);assert.equal(M.count,80);assert.equal(b.minions.length,1);
b=start(79);tick(8);fill();tick(.1);assert.equal(b.bossSummonWarn,0);tick(1);assert.equal(M.count,80);assert.equal(b.minions.length,0);
console.log('PASS one free slot, capacity taken mid-warning');
b=start(5);G.Path.reachable=()=>false;tick(8);assert.ok(!b.bossSummonWarn);
G.Path.reachable=()=>true;G.World.isFree=x=>x<90;tick(.5);assert.ok(!b.bossSummonWarn);
G.World.isFree=()=>true;tick(.5);assert.equal(b.bossSummonWarn,1);G.World.isFree=()=>false;tick(1);assert.equal(M.count,5);
console.log('PASS no cue for disconnected or player-adjacent sites, revalidation when obstructed');
b=start(5);tick(8);tick(1);tick(8);tick(1);assert.equal(b.minions.length,4);
for(const m of b.minions)for(const other of b.minions)if(m!==other)assert.ok(dist(m.x,m.y,other.x,other.y)>=30);
tick(10);assert.ok(!b.bossSummonWarn);assert.equal(M.count,9);
M.update=noop;E.update(20);M.update=update;
assert.equal(E.state.spawned,4);assert.equal(M.count,9);assert.equal(E.state.v2.mapTime,180);
assert.equal(E.summon(M.all()[0],2),0);b.dead=true;assert.equal(E.summon(b,2),0);
console.log('PASS four distinct living minions max, ordinary count frozen, dead or unrelated caller rejected');
