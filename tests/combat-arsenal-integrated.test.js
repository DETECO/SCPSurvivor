'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..'), code=f=>fs.readFileSync(path.join(root,f),'utf8');
function setup(){
 const enemies=[],events=[],G={LIFT:18,MapTrial:{expanded:true,infinite:true},Game:{state:'playing'},Expedition:{state:{phase:'combat'}},World:{projectileBlock:()=>null,propsInCircle:()=>[]},EnemyMgr:{all:()=>enemies,queryCircle:(x,y,r)=>enemies.filter(e=>Math.hypot(x-e.x,y-e.y)<=r+e.r)},Camera:{sees:()=>true},U:{dist2:(x,y,a,b)=>(x-a)**2+(y-b)**2},FX:{burst(){},px(){},sp(){},spark(){},dmgText(){},beam(...a){events.push(['beam',...a])},ring(...a){events.push(['ring',...a])},slash(...a){events.push(['slash',...a])}},PersonajesArt:{muzzle:()=>({x:12,y:-24})},Audio:{sfx(){}}};
 const c=vm.createContext({G,Math,URLSearchParams,console,window:{location:{search:''}}});
 for(const f of ['js/data/playable-arsenal.js','js/data/field-catalog.js','js/systems/field-stats.js','js/systems/infinite-progression.js','js/entities/projectile.js','js/systems/combat.js','js/systems/arsenal-attacks.js','js/systems/field-combat.js'])vm.runInContext(code(f),c,{filename:f});
 const p={x:0,y:0,hp:100,maxHp:100,baseMaxHp:100,training:{},tempStats:{},fieldMode:true,dmgDealt:0,onDealt(){},hurt(){}};G.Game.player=p;
 let seq=0;const enemy=(x,y=0)=>{const e={id:++seq,x,y,r:6,bodyH:18,hp:500,dead:false,hurt(n){this.hp-=n;this.dead=this.hp<=0},applySlow(){this.slowed=true}};enemies.push(e);return e};
 return {G,p,enemies,events,enemy};
}
const ids=['pistol','smg','shotgun','baton','AR01','CC04','IN03','FR07','PE04','RU04','TE01','AN09'];
for(const id of ids)test(id+' actual attack, damage, ammo and cooldown at rank 1 and MAX',()=>{
 for(const level of [1,6]){
  const {G,p,enemy,events,enemies}=setup(),target=enemy(46);
  G.FieldCombat.reset(p,[{model:id,id:'w',mods:[],level}]);
  const w=p.fieldWeapons[0],e=G.PlayableArsenal.stats(id,level);
  const ammo=w.ammo;G.FieldCombat.tick(.01,p,true);
  assert.equal(w.attackCount,1,id);assert.ok(w.flash>0&&w.shotWait>0,id);
  assert.equal(w.ammo,e.ammoFree?0:ammo-1,id);
  const shots=G.Projectiles.all();
  if(['bullet','pellets','grenade','rocket','bolt'].includes(e.attack)){
   assert.equal(shots.length,e.pellets,id);
   assert.equal(shots[0].visualMuzzle.x,12);assert.equal(shots[0].visualMuzzle.y,-24);
   for(let i=0;i<100&&G.Projectiles.all().length;i++){
    G.Projectiles.update(.02,p,enemies);G.Combat.resolve(.02,p,i*.02);
   }
  }else{assert.equal(shots.length,0);assert.ok(events.length>0,id)}
  assert.ok(target.hp<500,id+' fails to damage target');
  if(id==='AN09')assert.equal(target.slowed,true);
  G.Expedition.state.phase='terminal';const before=w.shotWait;G.FieldCombat.tick(1,p,true);assert.equal(w.shotWait,before);
 }
});
test('a projectile reaches the last part of its range before disappearing',()=>{
 const {G,p,enemies,enemy}=setup(),target=enemy(95);
 G.Projectiles.spawn({x:0,y:0,vx:100,vy:0,r:2,life:1,dmg:10,fieldWeapon:true,owner:p,hits:new Set()});
 G.Projectiles.update(.8,p,enemies);G.Combat.resolve(.8,p,.8);assert.equal(target.hp,500);
 G.Projectiles.update(.25,p,enemies);G.Combat.resolve(.25,p,1.05);
 assert.equal(target.hp,490);assert.equal(G.Projectiles.all().length,0);
});
test('AF01 MAX extra shot has its own matching flash and recorded facing even after target changes',()=>{
 const {G,p,enemy}=setup();enemy(80);
 G.FieldCombat.reset(p,[{id:'w',model:'pistol',mods:[],level:6}]);const w=p.fieldWeapons[0];w.reloadExtraReady=true;
 G.FieldCombat.tick(.01,p,true);assert.ok(w.pendingExtra);const angle=w.pendingExtra.aim;
 w.flash=0;p.weaponAim=Math.PI;G.ArsenalAttacks.tick(w,.13,p,G.PlayableArsenal.stats('pistol',6));
 assert.ok(w.flash>0,'extra projectile has no muzzle flash');assert.equal(w._shotAim,angle);
});
test('P1 player cannot skip a thin obstacle on a large movement step, and can slide along it',()=>{
 const scene=require('../js/world/scene-p1-maps.js'),box={x:180,y:100,w:9,h:180},f={boxes:[box],buckets:{'0,0':[box],'0,1':[box]}},p={x:150,y:170,r:10};
 assert.equal(scene.blocked(f,p.x,p.y,p.r),false);scene.move(f,p,80,0);
 assert.ok(p.x<=170.001&&p.x>=169,'must stop against thin obstacle');assert.equal(scene.blocked(f,p.x,p.y,p.r),false);
 scene.move(f,p,40,40);assert.ok(p.x<=170.001&&p.y>=209,'slide without crossing');assert.equal(scene.blocked(f,p.x,p.y,p.r),false);
});
test('P1 foreground occlusion becomes transparent only at the actual character silhouette',()=>{
 const scene=require('../js/world/scene-p1-maps.js'),p={type:'p1-island',x:150,y:200,spec:{dibujoUnidades:[140,100],anclajePx:[70,98],rectPx:[0,0,140,100]}};
 assert.ok(scene.playerOcclusion(p,{x:150,y:175,r:12,bodyH:56})<=.22);
 assert.equal(scene.playerOcclusion(p,{x:150,y:220,r:12,bodyH:56}),1);
 assert.equal(scene.playerOcclusion(p,{x:400,y:175,r:12,bodyH:56}),1);
});

test('MAX specials change actual pellets, blast size, piercing, cones, pulse and reload behavior',()=>{
 const cases=[['shotgun',2,7,'pellets'],['AR01',2,80,'blastRadius'],['FR07',2,3,'pierce'],['PE04',1,96,'blastRadius']];
 for(const [id,count,expected,feature] of cases){
  const {G,p,enemy}=setup();enemy(46);G.FieldCombat.reset(p,[{id:'w',model:id,level:6,mods:[],attackCount:count}]);
  G.FieldCombat.tick(.01,p,true);let shots=G.Projectiles.all();
  assert.equal(feature==='pellets'?shots.length:shots[0][feature],expected,id);
 }
 for(const [id,count,n] of [['baton',3,4],['CC04',3,5],['IN03',5,5],['AN09',2,8],['TE01',3,2]]){
  const {G,p,enemy,enemies}=setup();
  for(let i=0;i<n;i++)enemy(22+i*3,0);G.FieldCombat.reset(p,[{id:'w',model:id,level:6,mods:[],attackCount:count}]);
  G.FieldCombat.tick(.01,p,true);assert.equal(enemies.filter(e=>e.hp<500).length,n,id);
 }
 const {G,p,enemy,enemies}=setup();enemy(44);G.FieldCombat.reset(p,[{id:'w',model:'RU04',level:6,mods:[],attackCount:2}]);
 G.FieldCombat.tick(.01,p,true);const w=p.fieldWeapons[0];assert.equal(w.ammo,0);assert.ok(w.reload>0);
 G.Projectiles.update(.12,p,enemies);G.Combat.resolve(.12,p,.12);
 assert.equal(w.ammo,1);assert.equal(w.reload,0);
});
test('real approved PNG mounts, flashes and rail lamps agree for 12 models in both pixel modes and all 8 directions',async()=>{
 const {G,p}=setup(),samples=[];
 class LocalImage{set src(value){try{const b=fs.readFileSync(path.resolve(root,value));this.naturalWidth=b.readUInt32BE(16);this.naturalHeight=b.readUInt32BE(20);this.onload?.()}catch(e){this.onerror?.()}}}
 G.TrialVisuals={enabled:true,mode:'32'};G.SPRITE_META={guard:{characterId:'guardia'}};
 G.Sprites={dirFromAngle:a=>((Math.round((a-Math.PI/2)/(Math.PI/4))%8)+8)%8,white:i=>i};
 G.OperadoresUmbral={};G.SceneDarkness={enabled:()=>true};
 G.WeaponParticles={draw(_ctx,model,origin,aim){samples.push({model,origin,aim})}};
 p.x=120;p.y=90;p.anim={dex:'guard',scale:1,frame:1,dir:0};p.walking=true;p.moveAngle=0;
 const c=vm.createContext({G,Math,Image:LocalImage,setTimeout,clearTimeout,fetch:async url=>({ok:true,json:async()=>JSON.parse(code(url))})});
 for(const f of ['js/data/character-catalog.js','js/ui/af01-approved-art.js','js/ui/approved-field-weapon-art.js','js/ui/arsenal-weapon-art.js','js/ui/personajes-art.js'])vm.runInContext(code(f),c,{filename:f});
 assert.ok(await G.AF01ApprovedArt.preload());assert.ok(await G.ApprovedFieldWeaponArt.preload());assert.ok(await G.ArsenalWeaponArt.preload());
 const ctx={save(){},restore(){},translate(){},rotate(){},scale(){},drawImage(){},fillRect(){},globalAlpha:1};
 for(const mode of ['16','32']){
  G.TrialVisuals.mode=mode;await G.PersonajesArt.preload();
  for(const model of ids)for(const dual of [false,true])for(let i=0;i<8;i++){
   let aim=i*Math.PI/4,other=aim+Math.PI;
   const w={model,flash:.16,ammo:2,reload:0,_shotAim:aim,_aimTarget:{x:p.x+Math.cos(other)*60,y:p.y+Math.sin(other)*60,hp:50}};
   p.fieldWeapons=dual?[w,{model:model==='pistol'?'smg':'pistol',flash:.16,ammo:2,reload:0,_shotAim:other}]:[w];
   p.weaponAim=aim;
   const muzzle=G.PersonajesArt.muzzle(p,w,aim);assert.ok(muzzle,mode+'/'+model);
   p.weaponAim=other; // global aim changed by a different weapon
   samples.length=0;assert.ok(G.PersonajesArt.drawWeapons(ctx,p,{},p.fieldWeapons));
   const shot=samples[0];assert.equal(shot.model,model);assert.equal(shot.aim,aim+(model==='baton'||model==='CC04'?-.7:0));
   const n=Number(mode),scale=56/n;
   assert.ok(Math.abs(p.x+(shot.origin.x-n/2)*scale-muzzle.x)<1e-6,mode+'/'+model+'/x');
   assert.ok(Math.abs(p.y+(shot.origin.y-(n-1))*scale-muzzle.y)<1e-6,mode+'/'+model+'/y');
   assert.ok(Number.isFinite(p._sceneFlashlight.x)&&Math.hypot(p._sceneFlashlight.x-p.x,p._sceneFlashlight.y-p.y)<100);
  }
 }
});
