const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
function setup(mode,Image=class{set src(p){this.path=p;this.onload()}},document={createElement(){const pixels=[];return{pixels,getContext:()=>({fillRect(x,y,w,h){assert(x>=0&&y>=0&&x+w<=48&&y+h<=48,JSON.stringify([x,y,w,h]));pixels.push([x,y,w,h,this.fillStyle])}})}}}){
 const G={MapTrial:{expanded:true},World:{collide(){},projectileBlock:()=>false},Projectiles:{spawn(){}}};
 const env={G,Image,document,window:{location:{search:'?graficos='+mode}},URLSearchParams,console,fetch:async p=>({ok:true,json:()=>JSON.parse(read(p))}),setTimeout,clearTimeout};
 for(const f of ['data/sprites-meta','core/sprites','data/character-catalog','data/companion-characters','data/trial-visuals','data/field-catalog','data/content','data/rift-dialogues','systems/rift-companion','ui/operadores-umbral','ui/personajes-art'])
  vm.runInNewContext(read('js/'+f+'.js'),env,{filename:f});
 G.Tiles={BIOMES:[{},{}]};G.Content.install();G.TrialVisuals.install();
 const player={x:48,y:0,hp:100,maxHp:100,alias:'Iván'};
 function create(appearance='masculino',tier='D1'){
  return G.RiftCompanion.create({appearance,tier,player,rng:()=>0,geometry:{entry:{x:-40,y:0}}});
 }
 return {G,env,player,create};
}
function sample(G,npc){
 const ops=[],ctx={globalAlpha:1};
 for(const method of ['save','restore','fillRect','scale','translate','rotate','drawImage'])ctx[method]=(...args)=>ops.push([method,...args]);
 const old=JSON.stringify(npc);
 assert(G.PersonajesArt.drawAlly(ctx,npc));
 assert.equal(JSON.stringify(npc),old);
 assert.equal(ops.filter(o=>o[0]==='save').length,ops.filter(o=>o[0]==='restore').length);
 return ops;
}
if(require.main===module){
 for(const n of [16,32])test('H4-B '+n+' | animator, planted feet, eight directions and equipment',()=>{
  const {G,create}=setup(n),npc=create(),heads=new Set();
  npc.anim.loop('Walk');
  for(let i=0;i<8;i++){
   npc.aim=Math.PI/2-i*Math.PI/4;npc.tx=Math.cos(npc.aim);npc.ty=Math.sin(npc.aim);
   const poses=new Set();
   for(let tick=0;tick<32;tick++){
    const ops=sample(G,npc),layers=ops.filter(o=>o[1]?.pixels);
    assert.equal(layers.length,3);assert.deepEqual(ops.find(o=>o[0]==='scale'),['scale',56/n,56/n]);
    const [legs,coat,head]=layers;
    assert.equal(Math.max(...legs[1].pixels.map(p=>p[1]+p[3])),47);
    assert.equal(legs[3],-47);assert(coat[1].pixels.some(p=>p[4]==='#dc8c21'));
    poses.add(legs[1]);heads.add(JSON.stringify(head[1].pixels));
    assert(ops.some(o=>o[1]?.path?.endsWith('/apoyo/Partes.png')));
    npc.anim.update(.56/32);
   }
   assert.equal(poses.size,16);
  }
  assert.equal(heads.size,8);
 });
 test('H4-B | pause, reload, hit, death, original dialogue and infinite reserve',()=>{
  const {G,player,create}=setup(32),npc=create(),C=G.RiftCompanion;
  assert.equal(npc.bubble,G.RiftDialogueData.presentations[npc.presentationId].replaceAll('{nombre_npc}',npc.name));
  const boss={x:100,y:0,hp:99999,dead:false};
  for(let i=0;i<2400;i++)C.update(.05,player,{boss,roomContext:{yellowPaper:true,repeatedCorridors:true}});
  assert(npc.reloads>2&&npc.reserveInfinite);assert(!npc.used.has('11'));
  const frozen=sample(G,npc);C.update(0,player);assert.deepEqual(sample(G,npc),frozen);
  C.hurt(5);C.update(.25,player);assert(npc.invuln>0);assert.notDeepEqual(sample(G,npc),frozen);
  C.update(.3,player);C.hurt(999);assert(npc.dead);
  const down=sample(G,npc);assert(!down.some(o=>o[1]?.path));C.update(1,player);assert.deepEqual(sample(G,npc),down);
 });
 test('H4-B | other appearances keep prior path and original V2 fear',()=>{
  const {G,player,create}=setup(16);
  for(const id of ['delgada','fitness','curvy']){
   const npc=create(id,'D5');assert.equal(npc.appearance,id);
   assert(!sample(G,npc).some(o=>o[1]?.pixels));
   G.RiftCompanion.update(16,player);assert(npc.used.has('14'));
  }
 });
}
module.exports={setup,read};
if(require.main===module)for(const n of [16,32]){
 test('Polish '+n+' | turns, action separation, bounded cache, pause',()=>{
  const {G,create}=setup(n),npc=create(),tiles=new Set();
  const frame=()=>{
   const ops=sample(G,npc),layers=ops.filter(o=>o[1]?.pixels);
   assert.equal(layers.length,3);for(const l of layers)tiles.add(l[1]);
   return {head:layers[2][1],coat:layers[1][1],angles:ops.filter(o=>o[0]==='rotate').map(o=>o[1]),ops};
  };
  npc.age=1;npc.aim=Math.PI/2;
  const start=frame();
  npc.age+=.02;npc.aim=-Math.PI/2;
  const mid=frame();assert.notEqual(mid.head,start.head);assert.deepEqual(frame().ops,mid.ops);
  for(let k=0;k<12;k++){npc.age+=.02;frame()}
  const end=frame();assert.notEqual(end.head,mid.head);assert.notEqual(start.head,end.head);
  npc.aim=0;npc.age+=.3;
  const idle=frame();
  npc.reload=npc.weapon.reloadTime/2;
  const reload=frame();npc.reload=0;npc.invuln=.425;
  const hurt=frame();npc.invuln=0;
  assert(reload.angles.some(a=>a>.18));assert(hurt.angles.some(a=>a<-.18));
  assert.notDeepEqual(reload.angles,idle.angles);assert.notDeepEqual(hurt.angles,idle.angles);
  for(let k=0;k<512;k++){
   npc.anim.loop(k%64<48?'Walk':'Idle');npc.anim.update(.02);npc.age+=.02;
   npc.aim=Math.PI/2-Math.floor(k/32)*Math.PI/4;npc.tx=Math.cos(npc.aim);npc.ty=Math.sin(npc.aim);
   const f=frame();assert(f.angles.every(Number.isFinite));assert.deepEqual(frame().ops,f.ops);
  }
  assert(tiles.size<=232 /* live layers, plus eight fallen */);
  npc.anim.loop('Idle');npc.age+=.5;const rest=frame();
  npc.anim.loop('Walk');npc.age+=.02;const bridge=frame();
  const legs=f=>f.ops.find(o=>o[1]?.pixels)[1];
  npc.age+=.11;const full=frame();
  assert.notEqual(legs(rest),legs(bridge));assert.notEqual(legs(bridge),legs(full));
  npc.anim.loop('Idle');npc.age+=.045;const stopping=frame();
  assert.equal(legs(stopping),legs(bridge));npc.age+=.14;assert.equal(legs(frame()),legs(rest));
 });
 test('Polish '+n+' | clocked collapse, no gameplay delay, pause, calm',()=>{
  for(const active of [true,false])for(const calm of [false,true]){
   const {G,create}=setup(n),npc=create(),room={active,time:10};
   G.Settings={get:()=>calm};G.Game={st:{time:20}};G.RiftExpedition={state:room};
   npc.age=2;sample(G,npc);G.RiftCompanion.hurt(999);
   assert(npc.dead&&npc.incapacitated);assert.equal(npc.hp,0);
   const start=sample(G,npc);const clock=active?room:G.Game.st;
   (active?G.Game.st:room).time+=1;assert.deepEqual(start,sample(G,npc));
   clock.time+=.18;const mid=sample(G,npc);assert.deepEqual(sample(G,npc),mid);
   clock.time+=.2;const end=sample(G,npc);
   if(calm)assert.deepEqual(start,end);else{assert.notDeepEqual(start,mid);assert.notDeepEqual(mid,end)}
   clock.time+=1;assert.deepEqual(sample(G,npc),end);
  }
 });
}
