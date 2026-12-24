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
