const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const scene=require('../js/world/scene-p1-maps.js');
const fog=require('../js/world/scene-fog.js');

test('la niebla deja libres inicio, terminal, salida y al menos una puerta por sala en M01–M04',()=>{
  for(const id of scene.ids){
    const catalog=require('../'+scene.configs[id].file);
    for(const seed of [7,31,130,2456,525676201]){
      const m=scene.generate(id,seed,catalog), map=m.fixture.p1full;
      assert.ok(map.fog.length>=8);
      for(const p of [m.entry,m.terminalAnchor,m.exit])assert.equal(fog.contains(map,p),false);
      for(const room of m.rooms)assert.ok(room.doors.some(p=>!fog.contains(map,p)));
      for(const b of map.fog){
        assert.equal(scene.blocked(map,b.x,b.y,12),false);
        assert.ok(fog.contains(map,b));
      }
      assert.deepEqual(scene.generate(id,seed,catalog).fixture.p1full.fog,map.fog);
    }
  }
});

function systems(){
  const map={fog:[{x:0,y:0,rx:100,ry:80}]};
  const G={
    SceneFog:fog,MapTrial:{expanded:true},World:{fixture:{p1full:map},collide(){}},
    U:{norm:(x,y)=>[x/Math.hypot(x,y),y/Math.hypot(x,y)],dist:(a,b,c,d)=>Math.hypot(c-a,d-b)},
    Sprites:{dirFromAngle:()=>0},Path:{dirFor:()=>null},
    EnemyMgr:{all:()=>[50,300,301,899,905].map(x=>({x,y:0,hp:1})).concat({x:800,y:0,boss:true,hp:100})},
    DimensionalRifts:{state:{x:975,y:0,status:'open',remaining:11}},
    ExplorationChests:{state:{chests:[{x:40,y:0,discovered:false}]}},
    WeaponTerminal:{state:{available:true,point:{x:600,y:0}}}
  };
  for(const src of ['../js/systems/containment-ai.js','../js/ui/field-radar.js']){
    vm.runInNewContext(fs.readFileSync(require.resolve(src),'utf8'),{G});
  }
  return G;
}
test('cruzar la niebla frena el desplazamiento del perseguidor, sin alterar sus estadísticas ni acumular penalizaciones',()=>{
  const G=systems(), player={x:600,y:0,r:12};
  const e={x:0,y:0,r:12,behavior:'pursuer',spd:60,bob:0,anim:{loop(){},update(){}}};
  for(let i=0;i<10;i++)G.ContainmentAI.tick(e,.1,player);
  assert.ok(Math.abs(e.x-42)<.00001);
  assert.equal(e.spd,60);
  e.x=110;G.ContainmentAI.tick(e,.1,player);assert.equal(e.x,116);
  e.x=0;e.elite=true;G.ContainmentAI.tick(e,.1,player);assert.equal(e.x,6);
  for(const variant of [{behavior:'biological'},{boss:true},{dimensional:true}]){
    assert.equal(fog.mobility(G.World.fixture.p1full,{...e,elite:false,...variant}),1);
  }
});
test('la interferencia conserva el peligro cercano, las señales especiales y la escala del radar',()=>{
  const G=systems(), p={x:0,y:0},state={exit:{x:1200,y:0},v2:{doorOpen:true,elite:{x:750,y:0,hp:1}}};
  const read=()=>Array.from(G.FieldRadar.markers(p,state));
  const filtered=read(), enemies=filtered.filter(m=>m.type==='enemy');
  assert.deepEqual(enemies.map(m=>m.distance),[50,300]);
  assert.equal(enemies[1].x,300/900);
  assert.equal(enemies[0].priority,0);
  for(const type of ['boss','rift','elite','door','terminal'])assert.ok(filtered.some(m=>m.type===type));
  assert.ok(!filtered.some(m=>m.type==='chest'));
  p.y=81;
  assert.ok(read().some(m=>m.type==='enemy'&&m.distance>300));
  p.y=0;
  G.World.fixture={riftArt:{}};
  assert.deepEqual(read().filter(m=>m.type==='enemy').map(m=>m.distance),[50,300,301,899]);
});
test('la atmósfera de cada mapa tiene un movimiento propio y no usa el azar del combate',()=>{
  const frames=new Set();
  for(const id of scene.ids){
    const rects=[];
    const ctx={save(){},restore(){},fillRect(...r){rects.push(r)}};
    scene.drawAtmosphere(ctx,{w:768,h:432,left:()=>0,top:()=>0},3,{p1full:{id}});
    assert.ok(rects.length>0 && rects.length<=64);
    frames.add(JSON.stringify(rects));
  }
  assert.equal(frames.size,4);
});
