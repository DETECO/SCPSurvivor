const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const R=require('../js/world/recepcion-01'),S=require('../js/world/scene-p1-maps');
test('Recepción | cambios continuos, dos capas independientes y modo tranquilo',()=>{
 const p=R.vapor(1,2,0),q=R.vapor(1,2,1);
 assert.notDeepEqual(p,q);assert.notDeepEqual(p,R.vapor(4,2,0));
 for(let i=0;i<300;i++){
  const a=R.vapor(i/30,2,0),b=R.vapor((i+1)/30,2,0);
  assert.ok(Math.hypot(b.x-a.x,b.y-a.y)<1.5);
  assert.ok(a.alpha>0&&a.alpha<.9);
  assert.equal(R.intensity(i/30,2,true),R.intensity(0,2,true));
 }
});
test('Recepción | reflejos anclados, sin brillo atravesando sólidos ni fuera del sector',()=>{
 const f=S.generate('m01',7,require('../'+S.configs.m01.file)).fixture.p1full;
 let count=0;
 for(const l of f.reception){
  const patch=R.wet(l,f);
  if(!patch)continue;
  count++;assert.ok(Math.abs(patch.x+patch.w/2-l.x)<10);
  assert.ok(patch.y>=l.y&&patch.y+patch.h<=42*32);
  for(let y=patch.y;y<patch.y+patch.h;y+=3)
    for(let x=patch.x;x<patch.x+patch.w;x+=3)assert.ok(!S.blocked(f,x,y,0));
 }
 assert.ok(count>=5);
});
test('Recepción | atlas único ≤ 400 KiB, 512 × 480',()=>{
 const bytes=fs.readFileSync(require.resolve('../assets/scenarios/m01-p1/materiales-recepcion.png'));
 assert.ok(bytes.length<400*1024);assert.equal(bytes.readUInt32BE(16),512);assert.equal(bytes.readUInt32BE(20),480);
});
