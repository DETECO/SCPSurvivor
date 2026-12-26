const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(require.resolve('../js/ui/archivo-ambiente.js'),'utf8');
function load(browser={}){
  const G={};vm.runInNewContext(src,{G,...browser});return G.ArchivoAmbiente;
}
test('humanoid appears before flash, disappears at flash and triggers a 4.15 s look-back',()=>{
  const sim=load().director(()=>.5),frames=[];
  for(let i=0;i<600;i++)frames.push(sim.advance(.05,{idle:true,weather:false}));
  const seen=frames.findIndex(f=>f.silhouette>.4),flash=frames.findIndex(f=>f.flashed);
  assert.ok(seen>=0&&flash>seen);assert.ok(frames[flash-1].silhouette>0);
  assert.equal(frames[flash].silhouette,0);assert.equal(frames[flash].alert,true);
  assert.ok(frames[flash].flash>.8);
  assert.ok(frames[flash+70].alert);assert.equal(frames[flash+85].alert,false);
  assert.equal(frames.some(f=>f.thunder),false);
});
test('entity waits until the operator is free, rain has ramps, thunder follows flash',()=>{
  const sim=load().director(()=>.5);
  for(let i=0;i<260;i++)assert.equal(sim.advance(.05,{idle:false,weather:true}).silhouette,0);
  const frames=[];for(let i=0;i<500;i++)frames.push(sim.advance(.05,{idle:true,weather:true}));
  assert.ok(frames.some(f=>f.silhouette>.5));
  assert.ok(frames.some(f=>f.storm>0&&f.storm<1));
  assert.ok(frames.some(f=>f.storm===1));
  const flash=frames.findIndex(f=>f.flashed),thunder=frames.findIndex(f=>f.thunder);assert.ok(flash>=0&&thunder>flash);
  for(let i=0;i<60;i++)sim.advance(.05,{weather:false});
  assert.equal(sim.advance(.05,{weather:false}).storm,0);
});
test('three separate breath profiles: normal, long and double short',()=>{
  const p=load().patterns;
  assert.equal(p.length,3);assert.equal(new Set(p.map(x=>x.name)).size,3);
  assert.ok(p[1].puffs[0].duration>p[0].puffs[0].duration);
  assert.ok(p[1].puffs[0].count>p[0].puffs[0].count);
  assert.equal(p[2].puffs.length,2);assert.ok(p[2].puffs[1].delay>p[2].puffs[0].duration);
});
test('opening rain, variable wind and immediate weather opt-out even after a flash',()=>{
  const director=load().director;
  const wet=director(()=>.5),dry=director(()=>.5);
  assert.ok(wet.advance(0).storm>.5);
  assert.equal(dry.advance(0,{weather:false}).storm,0);
  const wind=[];
  for(let i=0;i<500;i++){
    const f=wet.advance(1/30);
    wind.push(f.wind);
    assert.ok(f.storm>0);
    if(f.flashed)break;
  }
  assert.ok(wind.length<500&&Math.min(...wind)<0&&Math.max(...wind)>0);
  assert.ok(wind.every(w=>Math.abs(w)<=1));
  for(let i=0;i<100;i++){
    const muted=wet.advance(.05,{weather:false});
    assert.equal(muted.storm,0);
    assert.equal(muted.thunder,false);
    assert.equal(muted.weather,false);
  }
  assert.ok(wet.advance(.05,{weather:true}).storm>0);
});
test('light textures are reused across frames after the initial render',()=>{
  let allocated=0;
  const gradient={addColorStop(){}};
  function canvas(){
    const ctx=new Proxy({
      globalAlpha:1,createRadialGradient(){allocated++;return gradient},
      createLinearGradient(){return gradient},
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
    },{get(o,k){return k in o?o[k]:()=>{};}});
    return {setAttribute(){},getContext:()=>ctx};
  }
  const api=load({document:{createElement:canvas},window:{devicePixelRatio:1,matchMedia:()=>({matches:false})}});
  const env=api.create({clientWidth:390,clientHeight:300,append(){},classList:{add(){}}},{width:216,height:285});
  const body={lit:true,breathVisible:false,feet:[[55,465],[146,465]]};
  const f=env.advance(.05);
  env.paint(f,body,.05,'');
  const initial=allocated;
  for(let i=0;i<8;i++)env.paint(f,body,.05,'');
  assert.ok(initial>0);
  assert.equal(allocated,initial);
});
test('layer renderer draws live operator reflection and fog, suspends and resizes',()=>{
  const calls=[];
  const gradient={addColorStop(){}};
  const context=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient,drawImage:(...v)=>calls.push(v),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:()=>({data:new Uint8ClampedArray(224*66*4)})},{get(o,k){return k in o?o[k]:()=>{};}});
  const scene={clientWidth:390,clientHeight:300,append(c){this.layers.push(c)},layers:[],classList:{add(){}}};
  const actor={width:212,height:475};
  const api=load({document:{createElement(){return {getContext:()=>context,setAttribute(){}}}},window:{devicePixelRatio:2,matchMedia:()=>({matches:false})}});
  const env=api.create(scene,actor);
  assert.equal(scene.layers.length,3);env.still({breathX:145,breathY:64});
  assert.ok(calls.some(a=>a[0]===actor));assert.equal(scene.layers[0].width,585);
  for(let i=0;i<480;i++){const t=env.advance(.05,{idle:true,weather:true});env.paint(t,{breathVisible:i%10!==0,breathX:145,breathY:64},.05,'');}
  env.suspend();scene.clientWidth=800;scene.clientHeight=450;env.still();assert.equal(scene.layers[0].width,900);
});

test('lighting follows the power circuit, lightning and moving reflection without an extra DOM layer',()=>{
  const layers=[],samples=[],reflection=[];
  const gradient={addColorStop(){}};
  let actor;
  function canvas(){
    const el={setAttribute(){},width:212,height:475};
    const ctx=new Proxy({
      createRadialGradient:()=>gradient,createLinearGradient:()=>gradient,
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      drawImage(source,...coords){
        if(el===actor)samples.push(this.globalAlpha);
        if(source===actor&&el===layers[2])reflection.push(coords[4]);
      }
    },{get(o,k){return k in o?o[k]:()=>{};}});
    el.getContext=()=>ctx;
    return el;
  }
  actor=canvas();
  const api=load({document:{createElement:canvas},window:{devicePixelRatio:2,matchMedia:()=>({matches:false})}});
  const env=api.create({clientWidth:390,clientHeight:300,append(el){layers.push(el)},classList:{add(){}}},actor);
  const frame={time:1,storm:0,flash:0,silhouette:0};
  env.still();
  assert.ok(reflection.every(x=>x===0));
  const paint=opts=>{
    samples.length=reflection.length=0;
    env.paint({...frame,...opts},{breathVisible:false},.033,'idle');
    assert.equal(samples.length,3);
    return {rim:[...samples],wave:Math.max(...reflection.map(Math.abs))};
  };
  const normal=paint({});
  assert.ok(paint({time:6.41}).rim[0]<normal.rim[0]*.25);
  assert.ok(paint({flash:1}).rim[1]>normal.rim[1]);
  assert.ok(paint({storm:1}).wave>normal.wave*3);
  assert.equal(layers.length,3);
  // A pre-lit operator must not receive the old three outline passes.
  actor.width=360;
  samples.length=0;
  env.paint({...frame,flash:1,lightningSeed:.6,storm:1},{
    lit:true,feet:[[58,466],[151,464]],rainHits:[[110,5],[60,88]],
    breathVisible:false
  },.033,'lookBack');
  assert.equal(samples.length,0);
});

test('scene and operator share independent light intensities under all weather',()=>{
  const sim=load().director(()=>.48);
  const frames=Array.from({length:800},()=>sim.advance(.05));
  for(const key of ['amber','blue','red']){
    const values=frames.map(s=>s[key]);
    assert.ok(values.every(n=>Number.isFinite(n)&&n>=0&&n<=1));
    assert.ok(Math.min(...values)<.2&&Math.max(...values)>.9);
  }
  assert.ok(frames.some(s=>s.amber>.88&&s.red<.2&&s.blue>.88));
  assert.ok(frames.some(s=>s.amber<.2&&s.blue>.88));
});
