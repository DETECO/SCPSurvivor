const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../js/systems/monstruos-umbral-ai.js'),'utf8');
const ids=['rastrero-moqueta','polilla-tubo','marco-ciego','caja-carga','valvula-respirante','archivista-grapas','senalero-torcido','ascensor-sin-puertas','babosa-cobre','casillero-cazador'];
function setup(id,x=32,y=0){
  let visible=true,wall=Infinity,fog=false;
  const shots=[];
  const G={
    Camera:{sees:()=>visible},
    World:{
      fixture:{p1full:{}},
      projectileBlock:(x,y,r)=>x+r>=wall&&x-r<=wall+8?'wall':null,
      isFree:(x,y,r)=>x+r<wall||x-r>wall+8,
      collide(e){if(this.isFree(e.x,e.y,e.r))return false;e.x=wall-e.r-.01;return true;}
    },
    SceneFog:{contains:()=>fog,speedFactor:.7},
    Path:{dirFor:()=>null},
    Sprites:{dirFromAngle:a=>a},
    Projectiles:{spawn:p=>shots.push(p)}
  };
  vm.runInNewContext(source,{G});
  const api=G.MonstruosUmbralAI,p=api.profiles[id];
  const e={def:{monsterId:id},x:0,y:0,r:12,spd:55,dmg:10,flash:0,bob:0,dead:false,fade:.5,
    anim:{dir:0,loop(){},play(){},update(){}}};
  const pl={x,y,r:12,hp:100,dead:false,hits:0,hurt(d){this.hp-=d;this.hits++;}};
  const step=(dt=1/30)=>api.tick(e,dt,pl);
  function until(phase){for(let i=0;i<300;i++){if(e.monsterPhase===phase)return;step();}assert.fail('Never entered '+phase);}
  return {api,p,e,pl,shots,step,until,setVisible:v=>{visible=v;},setWall:x=>{wall=x;},setFog:v=>{fog=v;}};
}
test('the ten approved monster IDs enter their own readable warning and attack phases',()=>{
  const cases=new Set();
  for(const id of ids){
    const q=setup(id);
    assert.ok(q.p);
    cases.add(JSON.stringify(q.p));
    q.step();
    assert.equal(q.e.monsterPhase,'warn',id);
    assert.equal(q.pl.hits,0,id);
    assert.equal(q.shots.length,0,id);
    q.step(5); // long background frame may never skip the warning
    assert.equal(q.e.monsterPhase,'warn',id);
    assert.ok(q.e.monsterProgress<.15,id);
    q.until('attack');
    assert.equal(q.e.monsterProgress,0,id);
    q.until('recover');
    assert.ok(q.pl.hits>0||q.shots.length===1,id);
  }
  assert.equal(cases.size,10);
});
test('projectiles are fixed-aim, finite, have differentiated radius/speed and never home',()=>{
  for(const id of ['caja-carga','archivista-grapas']){
    const q=setup(id,140);
    q.step();q.pl.x=100;q.pl.y=90;
    q.until('attack');
    assert.equal(q.shots.length,1);
    const p=q.shots[0];
    assert.equal(p.friendly,false);assert.equal(p.homing,0);
    assert.equal(p.vy,0);assert.equal(p.vx,q.p.speed);
    assert.equal(p.r,q.p.radius);
    assert.ok(Number.isFinite(p.life)&&p.life<=q.p.range/q.p.speed);
    q.until('recover');assert.equal(q.shots.length,1);
  }
});
test('the attacks cannot initiate offscreen or continue after leaving the screen',()=>{
  for(const id of ids){
    const q=setup(id);
    q.setVisible(false);q.step();
    assert.equal(q.e.monsterPhase,'approach');
    assert.equal(q.pl.hp,100);
    q.setVisible(true);q.step();assert.equal(q.e.monsterPhase,'warn');
    q.setVisible(false);
    q.until('recover');
    assert.equal(q.pl.hits,0);assert.equal(q.shots.length,0);
  }
});
test('walls interrupt the warned attack, including charges',()=>{
  for(const id of ids){
    const q=setup(id,40);
    q.step();assert.equal(q.e.monsterPhase,'warn',id);
    q.setWall(16);
    q.until('attack');
    if(q.p.kind==='double'){
      q.until('warn');q.until('attack');
    }
    q.until('recover');
    assert.equal(q.pl.hp,100,id);
    assert.equal(q.shots.length,0,id);
    if(q.p.kind==='dash')assert.ok(q.e.x+q.e.r<=16,id);
  }
});
test('the two charges never turn toward a dodging player, hit once, and stop at walls',()=>{
  for(const id of ['rastrero-moqueta','polilla-tubo']){
    const dodge=setup(id,100);
    dodge.step();dodge.pl.y=80;
    dodge.until('attack');dodge.until('recover');
    assert.equal(dodge.e.y,0);assert.equal(dodge.pl.hits,0);assert.ok(dodge.e.x>80);
    const hit=setup(id);
    hit.step();hit.until('attack');hit.until('recover');
    assert.equal(hit.pl.hits,1);
    const wall=setup(id,110);
    wall.step();wall.until('attack');wall.setWall(45);
    wall.until('recover');
    assert.ok(wall.e.x+wall.e.r<45);assert.equal(wall.pl.hits,0);
  }
});
test('the lateral sweep can be dodged on its safe side, and the double sweep warns again',()=>{
  const marco=setup('marco-ciego',44,0);
  marco.step();marco.pl.x=19;marco.pl.y=-38;
  marco.until('attack');assert.equal(marco.pl.hits,0);
  const s=setup('senalero-torcido',35,0);
  s.step();s.until('attack');assert.equal(s.pl.hits,1);
  s.until('warn');assert.equal(s.e.monsterState.shot,1);assert.equal(s.pl.hits,1);
  s.step();assert.equal(s.e.monsterPhase,'warn');
  s.pl.x=22;s.pl.y=27;s.until('attack');assert.equal(s.pl.hits,2);
  s.until('recover');
});
test('the radial pulse is avoided by leaving its radius; arc and door miss beyond their lanes',()=>{
  const valve=setup('valvula-respirante',45);
  valve.step();valve.pl.x=100;valve.until('attack');assert.equal(valve.pl.hits,0);
  for(const id of ['babosa-cobre','ascensor-sin-puertas']){
    const q=setup(id,40);q.step();q.pl.y=70;
    q.until('attack');assert.equal(q.pl.hits,0,id);
  }
});
test('the locker pushes only on real damage and only through free space',()=>{
  const q=setup('casillero-cazador',32);q.step();q.setWall(60);
  q.until('attack');assert.equal(q.pl.hits,1);
  assert.ok(q.pl.x>32);assert.ok(q.pl.x+q.pl.r<60);
  assert.ok(q.pl.x<=32+q.p.push);
  const safe=setup('casillero-cazador',32);safe.pl.hurt=()=>{};
  safe.step();safe.until('attack');assert.equal(safe.pl.x,32);
});
test('fog reduces close-range pursuit without altering its base speed; reset clears warning lock',()=>{
  const q=setup('rastrero-moqueta',260);
  q.setFog(true);q.step(.05);
  assert.ok(Math.abs(q.e.x-55*.7*.05)<1e-6);assert.equal(q.e.spd,55);
  q.pl.x=q.e.x+40;q.step();
  assert.equal(q.e.monsterPhase,'warn');
  q.api.reset(q.e);
  assert.equal(q.e.monsterState,null);assert.equal(q.e.monsterPhase,'approach');
  q.setVisible(false);q.step();assert.equal(q.pl.hp,100);
});
test('all normal monster warnings produce geometry without depending on pixel art',()=>{
  for(const id of ids){
    const q=setup(id);
    const calls=[];
    const ctx=new Proxy({},{
      get:(o,k)=>o[k]||((...args)=>calls.push([k,args])),
      set:(o,k,v)=>(o[k]=v,true)
    });
    q.step();
    q.api.draw(ctx,q.e);
    assert.ok(calls.some(c=>['rect','arc'].includes(c[0])),id);
    assert.ok(calls.some(c=>c[0]==='stroke'),id);
    assert.equal(calls[0][0],'save');assert.equal(calls.at(-1)[0],'restore');
    calls.length=0;q.e.dead=true;q.api.draw(ctx,q.e);assert.equal(calls.length,0,id);
  }
});
