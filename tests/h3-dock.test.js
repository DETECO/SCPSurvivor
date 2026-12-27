'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const S=require('../js/world/scene-p1-maps'),D=require('../js/world/scene-darsena-water'),cat=require('../'+S.configs.m02.file);
const seeds=[1,7,1337,525676201,71,12,31,401,927,2468,8191,88421,9345,97,120,39];
const paths=[
 [[29.5,17.5],[29.5,35]],
 [[29.5,17.5],[18,17.5],[18,35],[29.5,35]],
 [[29.5,17.5],[36.5,17.5],[36.5,35],[29.5,35]],
 [[18,23.5],[36.5,23.5]],
 [[18,29.5],[36.5,29.5]]
];
test('Inspección | eje, rodeos y enlaces con cuerpos de 12, 22 y 30',()=>{
 for(const seed of seeds){
  const m=S.generate('m02',seed,cat),f=m.fixture.p1full;
  assert.equal(f.props.filter(p=>p.dock==='cargo').length,5);
  for(const r of [12,22,30])for(const path of paths){
   const a={x:path[0][0]*32,y:path[0][1]*32,r};
   for(const [x,y] of path){
    assert.equal(S.move(f,a,x*32-a.x,y*32-a.y),false,[seed,x,y,r].join('/'));
    assert.ok(Math.hypot(a.x-x*32,a.y-y*32)<.01);
   }
  }
  for(const p of f.props.filter(p=>p.dock)){
   assert.ok(S.blocked(f,p.x,p.y-8,4));
   assert.ok(S.playerOcclusion(p,{x:p.x,y:p.y-10})<.25);
  }
  const e={x:m.entry.x,y:m.entry.y,r:22};
  assert.ok(S.move(f,e,-220,0));assert.ok(!S.blocked(f,e.x,e.y,e.r));
  assert.ok(m.spawnPoints.every(a=>!S.blocked(f,a.x,a.y,30)));
 }
});
test('Dársena | cubierta seca, nave seca y exterior con lluvia',()=>{
 const f=S.generate('m02',7,cat).fixture.p1full;
 for(const [x,y] of [[36.5,23],[36.5,30],[154,27],[37,125],[105,126]])assert.ok(D.covered(f,x*32,y*32));
 for(const [x,y] of [[29,25],[200,26],[81,70]])assert.ok(!D.covered(f,x*32,y*32));
 const rain=[];
 const c={save(){},restore(){},fillRect(x,y){rain.push([x,y])}};
 const cam={left:()=>23*32,top:()=>18*32,w:540,h:512};
 D.rain(c,cam,f,1,true,false);assert.ok(rain.length>10);
 assert.ok(rain.every(([x,y])=>!D.covered(f,x,y)));
 rain.length=0;D.rain(c,cam,f,1,true,true);assert.equal(rain.length,0);
});
test('Inspección | cruce con niebla sin tapar el inicio, el terminal ni ambas puertas',()=>{
 const fog=require('../js/world/scene-fog');
 for(const seed of seeds){
  const m=S.generate('m02',seed,cat),f=m.fixture.p1full;
  assert.ok(f.fog.some(b=>b.x>18*32&&b.x<38*32&&b.y>18*32&&b.y<34*32));
  assert.ok(!fog.contains(f,m.entry)&&!fog.contains(f,m.terminalAnchor));
  assert.ok(m.rooms[0].doors.some(d=>!fog.contains(f,d)));
 }
});
