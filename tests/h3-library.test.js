'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const S=require('../js/world/scene-p1-maps'),fog=require('../js/world/scene-fog'),cat=require('../'+S.configs.m04.file);
const seeds=[1,7,1337,525676201,71,12,31,401,927,2468,8191,88421,9345,97,120,39];
const paths=[
 [[29.5,15.5],[30.5,15.5],[30.5,28.5],[29.5,28.5],[29.5,33.5],[28.5,33.5],[28.5,41],[29.5,41]],
 [[29.5,15.5],[18.5,15.5],[18.5,41],[29.5,41]],
 [[29.5,15.5],[42.5,15.5],[42.5,41],[29.5,41]],
 [[18.5,28.5],[42.5,28.5]],[[18.5,24.5],[30.5,24.5]],[[29.5,34.5],[42.5,34.5]]
];
test('Biblioteca | rutas, atajos, barrido y anclas',()=>{
 for(const seed of seeds){
  const m=S.generate('m04',seed,cat),f=m.fixture.p1full;
  assert.equal(f.props.filter(p=>p.shelf).length,8);
  for(const r of [12,22,30]){
   for(const path of paths){
    const a={x:path[0][0]*32,y:path[0][1]*32,r};
    for(const [x,y] of path){
     assert.ok(!S.blocked(f,a.x,a.y,r));
     assert.equal(S.move(f,a,x*32-a.x,y*32-a.y),false,[seed,x,y,r].join('/'));
     assert.ok(Math.hypot(a.x-x*32,a.y-y*32)<.01);
    }
   }
   const a={...m.entry,r};assert.ok(S.move(f,a,420,-230));assert.ok(!S.blocked(f,a.x,a.y,r));
   assert.ok(!S.move(f,{...m.entry,r},0,m.terminalAnchor.y-m.entry.y));
  }
  assert.equal(m.rooms.length,9);assert.equal(m.chestCandidates.length,6);
  assert.ok(m.spawnPoints.every(a=>!S.blocked(f,a.x,a.y,30)));
  assert.ok(!fog.contains(f,m.entry)&&!fog.contains(f,m.terminalAnchor));
  assert.ok(m.rooms.every(room=>room.doors.some(d=>!fog.contains(f,d))));
 }
});
test('Biblioteca | cada estante es sólido, recorte de dos actores y luz en reposo',()=>{
 const m=S.generate('m04',7,cat),f=m.fixture.p1full;
 const A=require('../js/world/biblioteca'),G=require('../js/world/aclimatacion');
 for(const p of f.props.filter(p=>p.shelf)){
  const [w,h]=p.spec.dibujoUnidades;
  assert.ok(S.blocked(f,p.x,p.y-8,4));
  const a={x:p.x,y:p.y-h+27,r:18},clips=[];
  const ctx={beginPath(){},rect(){},moveTo(){},ellipse(){},clip(mode){clips.push(mode)}};
  G.cut(ctx,p.x-w/2,p.y-h,w,h,a,[{...a,x:a.x+4},{...a,y:p.y+22}]);
  assert.deepEqual(clips,['evenodd','evenodd']);
  assert.equal(A.power(p.lamp,1,true),A.power(p.lamp,2.7,true));
  assert.notEqual(A.power(p.lamp,1,false),A.power(p.lamp,2.7,false));
 }
});
