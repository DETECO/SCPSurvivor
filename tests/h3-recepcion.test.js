'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const S=require('../js/world/scene-p1-maps'),fog=require('../js/world/scene-fog'),cat=require('../'+S.configs.m01.file);
const G={MapTrial:{enabled:true,expanded:true},U:{norm:(x,y)=>{const n=Math.hypot(x,y)||1;return [x/n,y/n]}}};
for(const file of ['core/camera','systems/pathing','systems/weapon-terminal','data/field-catalog'])
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/'+file+'.js'),'utf8'),{G,performance});
const pt=(x,y)=>({x:(x+.5)*32,y:(y+.5)*32});
const paths=[[[30,28],[49,28]],[[30,28],[30,18],[34,18],[49,18],[49,28]],[[30,28],[24,28],[24,39],[36,39],[36,28],[49,28]]];
test('M01 | three traversable circuits, actual terminal, north fog, counter footprint',()=>{
 for(const seed of [1,7,1337,525676201,71,12,31,401,927,2468,8191,88421,9345,97,120,39]){
  const m=S.generate('m01',seed,cat),f=m.fixture.p1full;
  assert.ok(f.reception);assert.equal(m.chestCandidates.length,6);
  assert.ok(m.chestCandidates.some(c=>c.x===pt(34,18).x&&c.y===pt(34,18).y));
  for(const route of paths)for(const r of [12,18,30]){
   const actor={...m.entry,r};
   for(const [x,y] of route){const dest=pt(x,y);assert.equal(S.move(f,actor,dest.x-actor.x,dest.y-actor.y),false,seed+'/'+x+','+y);assert.ok(Math.hypot(dest.x-actor.x,dest.y-actor.y)<.1)}
  }
  assert.ok(fog.contains(f,pt(30,24)));assert.ok(!fog.contains(f,m.entry));
  const p={...m.entry,hp:100,fieldMode:true,fieldWeapons:[{}]};
  G.World={TS:32,fixture:m.fixture,walkable:(x,y)=>!S.blocked(f,(x+.5)*32,(y+.5)*32,12),isFree:(x,y,r)=>!S.blocked(f,x,y,r)};
  G.Path.clear();G.Path.update(1,[p]);G.WeaponTerminal.reset(m,{player:p,seed});
  const t=G.WeaponTerminal.state.point;assert.ok(t&&!fog.contains(f,t));assert.equal(S.move(f,p,t.x-p.x,t.y-p.y),false);
  const desk=f.props.find(o=>o.piece==='mostrador_recepcion'&&o.reception);
  assert.ok(desk&&S.blocked(f,desk.x,desk.y,12));assert.ok(S.playerOcclusion(desk,{x:desk.x,y:desk.y-50})<.25);
  for(const q of [m.entry,m.terminalAnchor,m.exit,m.bossSpawn,...m.chestCandidates])assert.ok(!S.blocked(f,q.x,q.y,30));
 }
});
test('M01 | camera and asynchronous lamps',()=>{
 for(const [w,h,cols] of [[390,844,16],[844,390,28.4]]){G.Camera.resize(w,h);assert.ok(Math.abs(G.Camera.w/32-cols)<.02)}
 const R=require('../js/world/recepcion-01');
 const a=Array.from({length:100},(_,i)=>R.intensity(i/10,1)),b=a.map((_,i)=>R.intensity(i/10,2));
 assert.notDeepEqual(a,b);assert.ok(Math.min(...a)>.5&&Math.max(...a)<=1&&Math.max(...a)-Math.min(...a)>.1);
});


test('Reception 01 | 80 pursuers at the counter',()=>{
    const id='m01',scene=S,T=32;
    const m=S.generate(id,71,cat),f=m.fixture.p1full;
    G.World={TS:T,fixture:m.fixture,walkable:(x,y)=>!scene.blocked(f,(x+.5)*T,(y+.5)*T,12)};
    const player={...pt(30,32),fieldMode:true};
    G.Path.clear();G.Path.update(1,[player]);
    const distance=e=>Math.hypot(player.x-e.x,player.y-e.y);
    const crowd=m.spawnPoints.filter(p=>distance(p)>220&&G.Path.reachable(p.x,p.y,player))
      .sort((a,b)=>distance(a)-distance(b)).slice(0,80).map(p=>({...p,r:12,start:distance(p)}));
    assert.equal(crowd.length,80);
    let detours=0;
    for(let tick=0;tick<20;tick++)for(const e of crowd){
      const vector=G.Path.dirFor(e,player);
      if(!tick&&vector)detours++;
      const [dx,dy]=vector||G.U.norm(player.x-e.x,player.y-e.y);
      scene.move(f,e,dx*6,dy*6);
      assert.equal(scene.blocked(f,e.x,e.y,e.r),false);
    }
    const closer=crowd.filter(e=>e.start-distance(e)>50).length;
    assert.ok(closer>=60&&detours>0,id+' '+closer+' closer, '+detours+' detouring');
    console.log('Reception',closer,'closer',detours,'detours');
});
