'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const S=require('../js/world/scene-p1-maps'),R=require('../js/world/recepcion-01');
function map(seed){return S.generate('m01',seed,require('../'+S.configs.m01.file))}
test('M01 | ocho ambientes, conector y cruces sin mutar la fixture',()=>{
 for(const seed of [1,7,1337,525676201,71,12,31,401,927,2468,8191,88421,9345,97,120,39]){
  const m=map(seed),f=m.fixture.p1full,scene=R.district(f);
  assert.equal(scene.zones.length,8);
  for(const [i,r] of m.rooms.entries()){
   assert.equal(R.profile(scene,r.x+r.w/2,r.y+r.h/2).id,i);
   assert.ok(f.props.some(p=>p.x>=32*r.x&&p.x<32*(r.x+r.w)&&p.y>=32*r.y&&p.y<32*(r.y+r.h)));
  }
  assert.equal(R.profile(scene,57,28).id,2);
  assert.equal(R.profile(scene,111,84).id,8);
  for(const b of f.blocks){
   const face=scene.faces.get(b);
   assert.ok(face.paper);
   for(const l of face.tubes||[]){
    assert.ok(l.x>b.x*32&&l.x<(b.x+b.w)*32);
    assert.equal(l.y,(b.y+b.h)*32+4);
    assert.ok(Number.isFinite(l.phase));
   }
  }
  assert.equal(scene.lamps.length,f.lights.length);
  for(const p of f.props)assert.ok(scene.nearest.has(p));
 }
});
test('M01 | reflejos fuera de sólidos en ambos pisos y animación reducida',()=>{
 const f=map(7).fixture.p1full,s=R.district(f);
 let north=0,south=0;
 for(const l of s.lamps){
  const p=R.wet(l,f);if(!p)continue;
  if(l.y>100*32)south++;else north++;
  assert.ok(!f.boxes.some(b=>p.x<b.x+b.w&&p.x+p.w>b.x&&p.y<b.y+b.h&&p.y+p.h>b.y));
  assert.equal(R.intensity(1,l.phase,true),R.intensity(2.7,l.phase,true));
 }
 assert.ok(north>30&&south>30);
});
test('M01 | suelo continuo a dos escalas y sin polígonos fuera del chunk',()=>{
 const f=map(7).fixture.p1full;
 for(const T of [16,32])for(const [x,y] of [[0,0],[4,1],[9,4],[13,8],[14,9]]){
  let count=0;
  R.tiles({save(){},restore(){},fillRect(a,b,w,h){if(w===T&&h===T)count++;assert.ok(a>=0&&b>=0&&a+w<=16*T&&b+h<=16*T)}},x,y,16,T,f);
  assert.equal(count,256);
 }
});
test('M01 | extremo superior de muro largo y transparencia sobre el jugador',()=>{
 const m=map(7),f=m.fixture.p1full;
 const p=f.decor.find(o=>o.p1.h>30),x=p.x,y=p.p1.y*32;
 const cam={sees:(a,b,r)=>Math.abs(a-x)<=r&&Math.abs(b-y)<=r};
 assert.ok(S.visibleProps(m.fixture,cam).includes(p));
 let opacity;
 const ctx={save(){},restore(){},beginPath(){},ellipse(){},fill(){},fillRect(){opacity=this.globalAlpha},globalAlpha:1};
 S.drawProp(ctx,p,m.fixture,{x,y:y-16});
 assert.ok(opacity<=.22);
 for(const o of f.props)assert.ok(S.playerOcclusion(o,{x:o.x,y:o.y-10})<.25);
});
