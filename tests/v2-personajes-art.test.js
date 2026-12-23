const{test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const catalog=JSON.parse(fs.readFileSync(require.resolve('../assets/personajes-20261022/catalogo.json'),'utf8'));
function setup(mode='32'){
 const images=[],ops=[],ctx={globalAlpha:1,imageSmoothingEnabled:true,save(){ops.push(['save',this.globalAlpha]);this.stack.push(this.globalAlpha)},restore(){this.globalAlpha=this.stack.pop();ops.push(['restore'])},stack:[],translate(...a){ops.push(['translate',...a])},rotate(a){ops.push(['rotate',a])},scale(...a){ops.push(['scale',...a])},drawImage(...a){ops.push(['image',...a])},fillRect(...a){ops.push(['rect',...a])}};
 class Image{constructor(){images.push(this)}set src(v){this.url=v;this.onload()}get src(){return this.url}}
 const anim={dex:'guard01',cur:'Walk',frame:1,dir:0,scale:1},pl={x:100,y:120,anim,walking:true,moveAngle:Math.PI/2,weaponAim:0,aim:0,invuln:0,flash:0,dead:false};
 const G={TrialVisuals:{mode,enabled:mode!=='clasicos'},CharacterCatalog:catalog,SPRITE_META:{guard01:{characterId:'guardia',characterSize:Number(mode)},support01:{characterId:'apoyo',characterSize:Number(mode)}},Sprites:{dirFromAngle:a=>((Math.round((Math.PI/2-a)/(Math.PI/4))%8)+8)%8,white:i=>({white:i})},Game:{player:pl}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../js/ui/personajes-art.js'),'utf8'),{G,Image,Map,Promise,Math,Number});return{G,pl,anim,ctx,ops,images};
}
test('native body uses original parts with equal world scale, alpha/flash and no gameplay changes',async()=>{
 for(const mode of['16','32']){
  const{G,pl,anim,ctx,ops,images}=setup(mode);await G.PersonajesArt.preload();const before=JSON.stringify(pl);
  assert.equal(G.PersonajesArt.draw(ctx,anim,100,120,{alpha:.45,flash:true,softFlash:true}),true);
  assert.equal(images.length,3);assert(ops.some(o=>o[0]==='scale'&&o[1]*Number(mode)===56));
  assert(ops.some(o=>o[0]==='image'&&o[1].white));assert.equal(ctx.globalAlpha,1);assert.equal(JSON.stringify(pl),before);
  assert.equal(G.PersonajesArt.draw(ctx,{...anim},100,120,{}),false,'other actors keep native atlas renderer');
 }
});
test('two weapons follow independent living targets and render once across front/back passes',async()=>{
 const{G,pl,ctx,ops}=setup();await G.PersonajesArt.preload();const weapons=[{model:'pistol',flash:.05,_aimTarget:{x:200,y:100,hp:100}},{model:'shotgun',flash:0,_aimTarget:{x:20,y:160,hp:100}}],before=JSON.stringify({pl,weapons});
 assert.equal(G.PersonajesArt.drawWeapons(ctx,pl,{behind:true},weapons),true);assert.equal(G.PersonajesArt.drawWeapons(ctx,pl,{behind:false},weapons),true);
 const rotations=ops.filter(o=>o[0]==='rotate').map(o=>o[1]);for(const w of weapons)assert(rotations.some(a=>Math.abs(a-Math.atan2(w._aimTarget.y-pl.y,w._aimTarget.x-pl.x))<1e-8));
 assert.equal(ops.filter(o=>o[0]==='scale'&&o[1]===56/32).length,2);assert.equal(JSON.stringify({pl,weapons}),before);assert.equal(ctx.globalAlpha,1);
});
test('supports use their own parts and legacy/dead/nonhuman paths remain available',async()=>{
 const{G,ctx,ops}=setup();await G.PersonajesArt.preload();const ally={x:90,y:100,tx:100,ty:100,aim:0,flash:.05,anim:{dex:'support01',cur:'Walk',frame:2,dir:0,scale:1}};
 const before=JSON.stringify(ally);assert.equal(G.PersonajesArt.drawAlly(ctx,ally),true);assert(ops.some(o=>o[0]==='image'&&o[1].url?.includes('/apoyo/Partes.png')));assert.equal(JSON.stringify(ally),before);
 for(const mode of['v1','clasicos']){const s=setup(mode);assert.equal(s.G.PersonajesArt.draw(s.ctx,s.anim,0,0,{}),false);assert.equal(s.G.PersonajesArt.drawWeapons(s.ctx,s.pl,{},[]),false);assert.equal(s.images.length,0)}
 const s=setup();s.pl.dead=true;assert.equal(s.G.PersonajesArt.draw(s.ctx,s.anim,0,0,{}),false);
});

test('INC-VIS-001 ordinary pistol uses the approved mount; missing art and unsupported models are disclosed',async()=>{
 const{G,pl,ctx}=setup();await G.PersonajesArt.preload();let mounts=0,draws=0;
 G.WeaponRevisionTrial={active:()=>false};
 G.AF01ApprovedArt={mount(mode,angle,grip){mounts++;const n=Number(mode);return{grip:{...grip},support:{...grip},x:grip.x-n/2,y:grip.y-n/2,width:n,height:n}},draw(){draws++},inspect:()=>({loaded:16})};
 pl.fieldWeapons=[{model:'pistol',flash:0}];const before=JSON.stringify(pl);
 G.PersonajesArt.drawWeapons(ctx,pl,{},pl.fieldWeapons);
 assert.equal(mounts,1);assert.equal(draws,1);assert.equal(G.PersonajesArt.status().message,'');
 assert.equal(JSON.stringify(pl),before);
 pl.fieldWeapons.push({model:'smg'});assert.deepEqual(Array.from(G.PersonajesArt.status().missingModels),['smg']);assert.match(G.PersonajesArt.status().message,/Subfusil/);
 pl.fieldWeapons.pop();G.AF01ApprovedArt.inspect=()=>({loaded:0});assert.match(G.PersonajesArt.status().message,/AF01/);
});

test('muzzle uses the particle mount for opposing hands and scaled walking sprites',async()=>{
 for(const mode of ['16','32']){
  const {G,pl,ctx}=setup(mode);await G.PersonajesArt.preload();
  pl.anim.scale=1.2;
  const flashes=[];
  G.WeaponParticles={draw(ctx,model,o){flashes.push(o)}};
  pl.fieldWeapons=['pistol','shotgun'].map((model,i)=>({model,flash:.16,_aimTarget:{x:i?200:0,y:i?20:220,hp:1}}));
  const points=pl.fieldWeapons.map(w=>G.PersonajesArt.muzzle(pl,w,Math.atan2(w._aimTarget.y-pl.y,w._aimTarget.x-pl.x)));
  G.PersonajesArt.drawWeapons(ctx,pl,{},pl.fieldWeapons);
  assert.equal(flashes.length,2);
  const scale=56/Number(mode)*pl.anim.scale;
  points.forEach((pt,i)=>{
   assert.equal(pt.x,pl.x+(flashes[i].x-Number(mode)/2)*scale);
   assert.equal(pt.y,pl.y+(flashes[i].y-(Number(mode)-1))*scale);
  });
 }
});

test('arsenal projectile starts at the muzzle, reaches target plane, preserves physics and beam endpoint',async()=>{
 const {G,pl,ctx}=setup();await G.PersonajesArt.preload();
 G.LIFT=16;G.PlayableArsenal={active:()=>true,tiers:{}};
 for(const f of ['entities/projectile','systems/arsenal-attacks'])vm.runInNewContext(fs.readFileSync(require.resolve('../js/'+f+'.js'),'utf8'),{G});
 const copy={model:'pistol',ammo:10},target={x:200,y:120};
 const e={attack:'bullet',speed:200,range:300,pellets:1,spread:0,damage:10,pierce:0};
 pl.fieldWeapons=[copy];
 const muzzle=G.PersonajesArt.muzzle(pl,copy,0);
 G.ArsenalAttacks.fire(pl,copy,e,target);
 const p=G.Projectiles.all()[0];
 assert.deepEqual([p.x,p.y,p.vx,p.vy],[100,120,200,0]);
 let pos,beam;
 Object.assign(ctx,{beginPath(){},ellipse(){},fill(){},translate(...a){pos=a}});
 G.Projectiles.draw(ctx);
 assert.deepEqual(pos,[muzzle.x,muzzle.y]);
 p.t=.5;p.x=200;
 G.Projectiles.draw(ctx);
 assert.deepEqual(pos,[200,104]);
 G.FX={beam(...a){beam=a}};
 G.ArsenalAttacks.fire(pl,copy,{...e,attack:'beam'},target);
 const [x,y,a,l]=beam;
 assert.deepEqual([x,y],[muzzle.x,muzzle.y]);
 assert(Math.abs(x+l*Math.cos(a)-400)<1e-6&&Math.abs(y+l*Math.sin(a)-104)<1e-6);
});
