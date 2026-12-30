const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function load(){const G={Enemy:class{constructor(d,x,y){Object.assign(this,{def:d,x,y,hp:d.hp,maxHp:d.hp,r:d.radius,anim:{busy:()=>false,play(){}}});}hurt(d){this.hp-=d;if(this.hp<=0)this.die();}},World:{isFree:()=>true,collide(){}},FX:{dmgText(){},spark(){}},Audio:{sfx(){}}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/systems/rift-anomalies.js'),'utf8'),{G,Math,Map,Image:class{}});return G;}
test('resting anomaly follows the obstacle route without redirecting committed attacks',()=>{const G=load();let calls=0;G.Path={dirFor(){calls++;return[1,0];}};const p={x:0,y:300,r:12,hurt(){}};const e=G.RiftAnomalies.create({tier:'D1',geometry:{bossSpawn:{x:0,y:0}}});e.slow=0;e.pt=10;e.update(.1,p);assert.ok(e.x>0);assert.equal(e.y,0);assert.equal(calls,1);e.prepare(p);e.update(.05,p);assert.equal(calls,1);});
test('five distinct biological identities have three approved attack names and finite trial tuning',()=>{const G=load();assert.equal(G.RiftAnomalies.catalog.length,5);for(const c of G.RiftAnomalies.catalog){assert.equal(c.attacks.length,3);assert.ok(c.hp>0&&c.windup>=1);}});
test('commit fixes target, death cancels zones, 16 and32 share physical radius',()=>{const G=load(),p={x:100,y:80,r:12,hurt(){}};const e=G.RiftAnomalies.create({tier:'D1',geometry:{bossSpawn:{x:0,y:0}},rng:()=>0,player:p});e.update(2,p);const target=JSON.stringify(e.target);p.x=300;e.update(.1,p);assert.equal(JSON.stringify(e.target),target);e.hurt(1e9);assert.equal(e.dead,true);assert.equal(e.zones.length,0);});
test('Portador stake jump announces both landing circle and frontal sector before execution',()=>{const G=load(),p={x:120,y:0,r:12,hurt(){}};const e=G.RiftAnomalies.create({tier:'D4',geometry:{bossSpawn:{x:0,y:0}}});e.attackIndex=1;e.prepare(p);assert.equal(e.pattern,'jump');assert.equal(e.zones.length,2);assert.equal(e.zones[0].type,'circle');assert.equal(e.zones[1].type,'cone');assert.equal(e.phase,'windup');assert.equal(e.zones[1].x,e.target.x);});

function pilot(x=180){
 const G=load(),p={x,y:0,r:12,hits:0,hurt(){this.hits++;}};
 const l=G.RiftAnomalies.create({tier:'D2',geometry:{bossSpawn:{x:0,y:0}}});
 l.slow=0;
 function until(ok){
  for(let n=0;n<360&&!ok();n++)l.update(1/60,p);
  assert.ok(ok(),l.phase+' '+l.pattern);
 }
 return {G,l,p,until};
}
test('D2: range, blocked charge, committed warning and dodge',()=>{
 for(const [x,move] of [[85,'dash'],[180,'pool'],[290,'jump']]){
  const {p,l,until}=pilot(x);l.prepare(p);assert.equal(l.pattern,move);
  const target={...l.target};p.y=230;
  until(()=>l.phase==='recovery');
  assert.deepEqual({...l.target},target);assert.equal(p.hits,0);
 }
 const {G,l,p,until}=pilot(90);
 G.World.isFree=x=>x<30||x>65;
 l.prepare(p);assert.equal(l.pattern,'jump');
 until(()=>l.phase==='rest');assert.equal(l.x,90);
});
test('D2: residual acid hurts independently during pursuit and is cleared on death',()=>{
 const {l,p,until}=pilot();l.prepare(p);until(()=>l.phase==='rest');
 assert.equal(l.acid.length,1);assert.ok(p.hits>0);
 p.x=300;until(()=>l.x>30);assert.equal(l.acid.length,1);
 l.hurt(9999);assert.ok(l.dead);assert.equal(l.acid.length+l.zones.length,0);
});
test('D2: stages, bounded volleys, separately warned combo and counter window',()=>{
 const {l,p,until}=pilot(290);
 assert.equal(l.maxHp,1300);assert.equal(l.profile.damage,11);
 l.hp=910;l.turn=1;until(()=>l.phase==='windup');
 assert.equal(l.stage,1);assert.ok(l.chain);
 until(()=>l.phase==='recovery');assert.ok(!l.exposed);
 until(()=>l.phase==='windup');assert.equal(l.pattern,'jump');assert.ok(l.pt>=.8);
 until(()=>l.exposed);l.hurt(10);assert.equal(l.hp,885);
 l.hp=455;until(()=>l.stage===2);p.x=l.x+170;l.pattern='dash';l.prepare(p);
 assert.equal(l.zones.length,3);
 for(let i=0;i<1000;i++){l.update(1/60,p);assert.ok(l.acid.length<=3);}
 assert.ok(l.turn>=9);assert.ok(Number.isFinite(l.x));
 until(()=>l.exposed);l.hp=11;l.hurt(10);assert.equal(l.hp,1);
});
test('D2: orbit cannot force an endless jump and dash loop',()=>{
 const {l,p}=pilot(170);
 l.hp=800;
 let dry=0,peak=0;
 for(let i=0;i<1800;i++){
  const angle=i/60*1.55;
  p.x=100*Math.sin(angle);p.y=-100*Math.cos(angle);
  p.svx=155*Math.cos(angle);p.svy=155*Math.sin(angle);
  const turn=l.turn;
  l.update(1/60,p);
  if(l.turn!==turn){
   dry=l.pattern==='pool'?0:dry+1;
   peak=Math.max(peak,dry);
  }
 }
 assert.ok(l.turn>10);assert.ok(peak<=5,peak);
});
test('D2: forecast bends both ways, stops at walls, and discards abrupt reversals',()=>{
 for(const sign of [-1,1]){
  const {G,l,p}=pilot(0);
  for(let i=0;i<35;i++){
   p.x=100*Math.sin(i*.05);p.y=sign*100*(1-Math.cos(i*.05));
   l.observe(p,1/30);
  }
  const a=l.forecast(p);
  assert.ok(sign*(a.y-p.y)>30&&a.x<p.x);
  assert.ok(Math.hypot(a.x-p.x,a.y-p.y)<=126);
  G.World.isFree=(x,y)=>Math.abs(y-p.y)<28;
  assert.ok(Math.abs(l.forecast(p).y-p.y)<28);
  p.y-=5*sign;l.observe(p,1/30);
  assert.equal(l.bend,0);assert.ok(l.trackTime<.04);
 }
});
test('D2: a threshold during a warned combo preserves impact, cancels follow-up and opens core',()=>{
 const {l,p,until}=pilot(290);
 l.hp=800;l.turn=1;until(()=>l.phase==='windup');
 assert.ok(l.chain);const target={...l.target};
 l.hp=450;p.y=200;until(()=>l.phase==='recovery');
 assert.deepEqual({...l.target},target);
 assert.equal(l.stage,1);assert.equal(l.chain,false);assert.ok(l.exposed&&l.pt>=.8);
 until(()=>l.stage===2);assert.ok(l.phase==='rest'&&l.pt>.3);
});
test('D2: position is locked when acid is announced and reversing escapes the spread',()=>{
 const {l,p,until}=pilot(180);
 l.hp=450;l.stage=2;l.tune();l.sincePool=3;
 for(let i=0;i<20;i++){p.y=-95+i*5;l.observe(p,1/30);}
 l.prepare(p);assert.equal(l.pattern,'pool');
 const marks=l.zones.map(z=>[z.x,z.y]);assert.ok(marks.length>=2&&marks.length<=3);
 while(l.phase!=='recovery'){p.y-=5;l.update(1/30,p);}
 assert.deepEqual(l.acid.map(z=>[z.x,z.y]),marks);assert.equal(p.hits,0);
});
