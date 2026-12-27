'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const S=require('../js/world/scene-p1-maps'),fog=require('../js/world/scene-fog'),cat=require('../'+S.configs.m03.file);
const seeds=[1,7,1337,525676201,71,12,31,401,927,2468,8191,88421,9345,97,120,39];
const paths=[
 [[30.5,19.25],[26,19.25],[26,23.25],[25,23.25],[25,28.5],[30.5,28.5],[30.5,32.5],[26,32.5],[26,40.5],[30.5,40.5]],
 [[30.5,19.25],[35.5,19.25],[35.5,23.25],[34.75,23.25],[34.75,33.5],[35.5,33.5],[35.5,40.5],[30.5,40.5]],
 [[25,23.25],[35.5,23.25]],[[25,28.5],[34.75,28.5]],[[26,32.5],[34.75,32.5]],
 [[30.5,29.5],[30.5,34.5]]
];
test('Aclimatación | dos rodeos, cruces y terminal con barrido',()=>{
 for(const seed of seeds){
  const m=S.generate('m03',seed,cat),f=m.fixture.p1full;
  assert.equal(f.props.filter(p=>p.bed).length,8);
  for(const r of [12,22,30])for(const path of paths){
   const a={x:path[0][0]*32,y:path[0][1]*32,r};
   for(const [x,y] of path){
    assert.ok(!S.blocked(f,a.x,a.y,r));
    assert.equal(S.move(f,a,x*32-a.x,y*32-a.y),false,[seed,x,y,r].join('/'));
    assert.ok(Math.hypot(a.x-x*32,a.y-y*32)<.01);
   }
  }
  for(const p of f.props.filter(p=>p.bed)){
   assert.ok(S.blocked(f,p.x,p.y-8,4));
   assert.ok(S.playerOcclusion(p,{x:p.x,y:p.y-10})<.25);
  }
  for(const r of [12,22,30]){
   const a={...m.entry,r};
   assert.ok(S.move(f,a,0,-352));assert.ok(!S.blocked(f,a.x,a.y,r));assert.ok(a.y>=27*32+r-.01);
  }
  assert.ok(m.spawnPoints.every(a=>!S.blocked(f,a.x,a.y,30)));
  assert.ok(!fog.contains(f,m.entry)&&!fog.contains(f,m.terminalAnchor));
  assert.ok(f.fog.some(b=>b.x>19*32&&b.x<42*32&&b.y>19*32&&b.y<39*32));
 }
});
test('Aclimatación | deriva de hojas limitada y reducción de movimiento',()=>{
 const H=require('../js/world/aclimatacion');
 const a=Array.from({length:150},(_,i)=>H.sway(i/30,5,false));
 assert.ok(Math.max(...a)-Math.min(...a)>1);
 assert.ok(a.every((v,i)=>Math.abs(v)<3&&(!i||Math.abs(v-a[i-1])<.25)));
 assert.equal(H.sway(1,5,true),H.sway(3,5,true));
});
test('Aclimatación | dos siluetas solapadas conservan recortes independientes',()=>{
 const H=require('../js/world/aclimatacion'),m=S.generate('m03',7,cat);
 const p=m.fixture.p1full.green[1],[w,h]=p.spec.dibujoUnidades;
 const a={x:p.x,y:p.y-h+28,r:18},clips=[];
 const ctx={beginPath(){},rect(){},moveTo(){},ellipse(){},clip(mode){clips.push(mode)}};
 H.cut(ctx,p.x-w/2,p.y-h,w,h,a,[{...a,x:a.x+4},{...a,y:p.y+22},{...a,x:a.x+w}]);
 assert.deepEqual(clips,['evenodd','evenodd']);
});
