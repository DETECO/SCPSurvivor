'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(calm=false){
 const G={MapTrial:{expanded:true},Settings:{get:k=>k==='calm'&&calm},RiftCompanion:{},Game:{state:'playing'}};
 vm.runInNewContext(fs.readFileSync('js/ui/soldados-s1.js','utf8'),{G});
 const p={x:0,y:0,anim:{dex:'guard01'},baseSpd:110,weaponAim:Math.PI/2,walking:false,fieldWeapons:[],hp:100,r:12};
 const s=G.SoldadosS1,step=(a,speed=0,dt=1/60)=>{p.weaponAim=a;p.walking=speed>0;p.x+=Math.cos(a)*speed*dt;p.y+=Math.sin(a)*speed*dt;s.update(p,dt);return s.inspectContainment(p,a)};
 return {G,p,s,step};
}
test('8 directions, repeated full turns; stable foot bounds and unchanged collision/health',()=>{
 const {p,step}=setup();
 for(let cycle=0;cycle<4;cycle++)for(let d=0;d<8;d++){
  const a=Math.PI/2-(d+cycle*8)*Math.PI/4;let f;
  for(let i=0;i<45;i++){f=step(a,95);assert.ok(f.dir>=0&&f.dir<8);for(const l of f.legs){assert.ok(l.foot.y<=44.21&&l.foot.y>=35);assert.ok(Number.isFinite(l.knee.x));}}
  assert.equal(f.dir,d);
 }
 assert.equal(p.r,12);assert.equal(p.hp,100);
});
test('independent scarf in idle, amplified stride and running mix, continuity through stop',()=>{
 const {step}=setup();let f=step(0),a=f.tails[0].at(-1);for(let i=0;i<50;i++)f=step(0);assert.notEqual(f.tails[0].at(-1).y,a.y);
 for(let i=0;i<90;i++)f=step(0,100);assert.ok(f.drive>.9&&f.run<.1);
 for(let i=0;i<90;i++)f=step(0,185);assert.ok(f.run>.9);const before=f;
 f=step(0);assert.ok(f.drive>.75&&Math.abs(f.run-before.run)<.15);
 assert.ok(Math.abs(f.tails[0].at(-1).x-before.tails[0].at(-1).x)<3);
 for(let i=0;i<100;i++)f=step(0);assert.ok(f.drive<.01);
});
test('turns retract old side, no tail points extend in horizontal muzzle direction',()=>{
 const {step}=setup();
 for(let i=0;i<45;i++)step(0,150);
 for(const aim of [Math.PI,0,Math.PI,0]){
  for(let i=0;i<45;i++){
   const f=step(aim,150);for(const tail of f.tails)for(const point of tail)assert.ok((point.x-f.hip.x)*Math.cos(aim)<=0);
   assert.ok(Math.abs(f.amount)<=1.18);
  }
 }
});
test('hurt blend decays, no progression during paused dt, reduced motion idle static',()=>{
 const {p,s,step}=setup();step(0);p.flash=1;let f=step(0);assert.ok(f.hurt>.9);const before=JSON.stringify(f);s.update(p,0);assert.equal(JSON.stringify(s.inspectContainment(p)),before);
 p.flash=0;for(let i=0;i<90;i++)f=step(0);assert.ok(f.hurt<.001);
 const q=setup(true);const a=q.step(0);for(let i=0;i<90;i++)q.step(0);const b=q.s.inspectContainment(q.p);assert.equal(JSON.stringify(a.tails),JSON.stringify(b.tails));assert.equal(b.bob,0);
});
test('medic and unrelated NPC untouched; guard fallback before first update',()=>{
 const {s,p}=setup();assert.equal(s.inspectContainment(p),null);
 p.anim.dex='medic01';s.update(p,.016);assert.equal(s.inspectContainment(p),null);
 assert.equal(s.draw({},'apoyo',{},p,false),false);
});
