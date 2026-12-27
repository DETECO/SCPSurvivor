'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const S=require('../js/world/scene-p1-maps'),fog=require('../js/world/scene-fog'),cat=require('../'+S.configs.m01.file);
const G={MapTrial:{enabled:true,expanded:true},U:{norm:(x,y)=>{const n=Math.hypot(x,y)||1;return [x/n,y/n]}}};
for(const file of ['core/camera','systems/pathing','systems/weapon-terminal','data/field-catalog'])
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/'+file+'.js'),'utf8'),{G,performance});
const pt=(x,y)=>({x:(x+.5)*32,y:(y+.5)*32});

const routes=[
 [[49,28],[65,28]],
 [[49,28],[50,28],[50,17],[60,17],[60,28],[65,28]],
 [[49,28],[54,28],[54,39],[64,39],[64,28],[65,28]],
 [[57,11],[57,17],[60,17],[60,28]],
 [[57,28],[54,28],[54,39],[58,39],[58,44]]
];
test('Oficinas | paso central, dos rodeos y puertas sin impacto',()=>{
 for(const seed of [1,7,1337,525676201,71,12,31,401,927,2468,8191,88421,9345,97,120,39]){
  const m=S.generate('m01',seed,cat),f=m.fixture.p1full;
  assert.equal(m.rooms.length,8);
  const desks=f.props.filter(p=>p.office==='desk');
  assert.equal(desks.length,8);
  for(const [i,route] of routes.entries())for(const r of [12,18,30]){
   const a={...pt(...route[0]),r};let d=0;
   for(const [x,y] of route){
    const q=pt(x,y);d+=Math.hypot(q.x-a.x,q.y-a.y);
    assert.equal(S.move(f,a,q.x-a.x,q.y-a.y),false,[seed,i,r,x,y].join('/'));
    assert.ok(Math.hypot(a.x-q.x,a.y-q.y)<.1);
   }
   if(i<3)assert.ok(Math.abs(d-[512,1216,1216][i])<1e-6);
  }
  for(const p of desks){
   assert.ok(S.blocked(f,p.x,p.y-40,12));
   assert.ok(S.playerOcclusion(p,{x:p.x,y:p.y-20})<.25);
  }
  for(const [x,y] of [[55,17],[59,30]]){
   const a={...pt(x,y),r:18};assert.ok(S.move(f,a,0,180));assert.ok(!S.blocked(f,a.x,a.y,a.r));
  }
  assert.ok(fog.contains(f,pt(57,16)));assert.ok(!fog.contains(f,pt(57,28)));
  for(const q of m.chestCandidates.concat(m.entry,m.exit,m.bossSpawn,m.terminalAnchor))assert.ok(!S.blocked(f,q.x,q.y,30));
 }
});
test('Oficinas | 80 pursuers en el cruce',()=>{
    const id='m01',scene=S,T=32;
    const m=S.generate(id,71,cat),f=m.fixture.p1full;
    G.World={TS:T,fixture:m.fixture,walkable:(x,y)=>!scene.blocked(f,(x+.5)*T,(y+.5)*T,12)};
    const player={...pt(57,28),fieldMode:true};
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
    console.log('Oficinas',closer,'closer',detours,'detours');
});
