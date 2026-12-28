// Offline integration model. No server, client, worker, network, test runner or renderer.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const S=require('../js/world/scene-p1-maps');
const noop=()=>{},empty=()=>[],samples=[];
function run(key,seed,width,height,turnover){
 let map,f,list=[],serial=0,arrivals=0,bosses=0,walk=0,contacts=0,events=[],t=0;
 const pl={hp:100,maxHp:100,level:1,kills:0,r:12,xp:0,xpNext:1e9,update:noop};
 const G={
  Game:{state:'playing'},U:{dist:(x,y,a,b)=>Math.hypot(x-a,y-b),norm(x,y){let n=Math.hypot(x,y)||1;return [x/n,y/n]},damp:(x,y)=>y},
  World:{TS:32,reset:noop,setFixture(m){this.fixture=m;f=m.p1full},setBiome:noop,update:noop,
   walkable:(x,y)=>!f||!S.blocked(f,(x+.5)*32,(y+.5)*32,12),isFree:(x,y,r)=>!f||!S.blocked(f,x,y,r)},
  SectorMaps:{generate(n){
   if(!key)return {entry:{x:0,y:0},exit:{x:32,y:0},bossSpawn:{x:256,y:0},fixture:{minX:-24,maxX:24,minY:-24,maxY:24},spawnPoints:Array.from({length:10},(_,i)=>({x:540,y:i*48}))};
   return map=S.generate(key,n,require('../'+S.configs[key].file));
  }},
  Content:{sectors:[{},{}],boss:{radius:22},pursuer:{radius:12,spd:52},biological:{radius:14,spd:48}},
  Enemy:class{constructor(def,x,y,sc,boss=false){Object.assign(this,{id:++serial,def,x,y,r:def.radius,spd:def.spd*sc.spd,boss,hp:100})}},
  EnemyMgr:{get count(){return list.length},all:()=>list,clear(){list=[]},get:id=>list.find(e=>e.id===id),
   add(e){
    assert.ok(G.World.isFree(e.x,e.y,e.r)&&G.Path.reachable(e.x,e.y,pl));
    if(e.boss){bosses++;assert.ok(Math.hypot(e.x-pl.x,e.y-pl.y)>100)}
    else assert.ok(!G.Camera.sees(e.x,e.y,42));
    list.push(e);return e;
   },
   update(dt){
    list=list.filter(e=>!e.dead);
    if(!f)return;
    for(const e of list){
     if(e.boss)continue;
     if(Math.hypot(e.x-pl.x,e.y-pl.y)<36){if(!e.contact){contacts++;e.contact=true}continue}
     const [dx,dy]=G.Path.dirFor(e,pl)||G.U.norm(pl.x-e.x,pl.y-e.y);
     if(e.waveEntry)walk++;
     S.move(f,e,dx*dt*e.spd,dy*dt*e.spd);
     assert.ok(!S.blocked(f,e.x,e.y,e.r));
    }
   }},
  Combat:{resolve:noop},Input:{reset:noop},Touch:{reset:noop},Projectiles:{clear:noop,update:noop},Pickups:{clear:noop,update:noop,all:empty},
  FX:{update:noop},Spawner:{CAP:64,say:noop,tickBanner:noop},FieldAbilities:{reset:noop,tick:noop},FieldStats:{apply:noop},
  ArmamentRewards:{state:{},startRun:noop,offer(o){events.push(o.id)},claimAll:()=>true},
  FieldCombat:{reset:noop,tick:noop}
 };
 const ctx=vm.createContext({G,performance:{now:()=>t*1000},URLSearchParams,window:{location:{hostname:'deteco.github.io',protocol:'https:',pathname:'/SCPSurvivor/',search:''}}});
 for(const name of ['systems/map-trial','core/camera','systems/pathing','data/monstruos-umbral','systems/expedition-pressure','systems/wave-director','systems/expedition'])
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+name+'.js'),'utf8'),ctx,{filename:name});
 assert.equal(G.MapTrial.directed,true);
 Object.assign(G.MapTrial,{reset:noop,updateAllies:noop,arrive(){arrivals++}});
 G.Camera.resize(width,height,1);
 const E=G.Expedition;E.start(pl,{seed});
 const checkStart=()=>{assert.equal(E.state.v2.mapTime,0);assert.equal(E.state.spawned,4);assert.equal(list.length,4);assert.equal(G.WaveDirector.stats.events.length,0)};
 checkStart();
 if(!key){
  if(turnover)pl.x=-120;
  E.update(180);assert.equal(bosses,1);E.update(600);assert.equal(E.state.v2.doorOpen,false);
  list.find(e=>e.boss).dead=true;
  const trace=[];
  for(let i=0;i<3;i++){
   if(i===2)pl.x=32;
   E.update(.1);trace.push([E.state.sector,E.state.v2.mapTime]);
   if(i===(turnover?2:0))checkStart();
  }
  assert.deepEqual(trace,turnover?[[1,180],[1,180],[2,0]]:[[2,0],[2,.1],[2,.2]]);
  assert.equal(events.length,1);assert.equal(arrivals,1);
  console.log({startDistance:turnover?152:32,trace});return;
 }
 for(const q of [map.exit,map.bossSpawn,map.terminalAnchor,...map.chestCandidates])assert.ok(G.Path.reachable(q.x,q.y,pl));
 assert.equal(map.chestCandidates.length,6);
 const peaks=[0,0,0,0],warnings=new Set();
 const hz=seed===1?60:10;
 for(let i=1;i<=180*hz;i++){
  t=i/hz;
  if(turnover&&i%hz===0)for(const e of list.slice(0,2))e.dead=true;
  const start=performance.now();E.update(1/hz);samples.push(performance.now()-start);
  assert.equal(bosses,+(i===180*hz));assert.ok(list.length<=80);
  const j=Math.floor((i-1)/(45*hz));peaks[j]=Math.max(peaks[j],list.length);
  if(G.WaveDirector.warning)warnings.add(G.WaveDirector.warning);
 }
 const stats=G.WaveDirector.stats;
 assert.equal(warnings.size,4);assert.equal(stats.events.length,10);
 assert.equal(E.state.v2.mapTime,180);assert.equal(E.state.v2.doorOpen,false);
 const boss=list.find(e=>e.boss);boss.dead=true;E.update(.1);
 assert.equal(E.state.v2.doorOpen,true);assert.equal(events.length,1);
 Object.assign(pl,{x:map.exit.x,y:map.exit.y});E.update(.1);checkStart();assert.equal(E.state.sector,2);
 E.update(1/60);assert.equal(E.state.v2.mapTime,1/60);assert.equal(events.length,1);
 console.log(JSON.stringify({key,seed,width,hz,turnover,peaks,contacts,walk,recoveries:stats.recovered,placed:stats.events.map(e=>e.placed)}));
}
run(null,1,844,390,false);run(null,1,844,390,true);
for(const key of S.ids)for(const seed of [7,401,1])for(const [w,h] of [[390,844],[844,390]])run(key,seed,w,h,seed!==7);
samples.sort((a,b)=>a-b);
console.log({ticks:samples.length,ms:[.5,.95,.99,1].map(x=>samples[Math.ceil(samples.length*x)-1])});
