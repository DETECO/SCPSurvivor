const {test}=require('node:test');
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const models=['pistol','smg','shotgun','baton','AR01','CC04','IN03','FR07','PE04','RU04','TE01','AN09','F24'];
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
function setup(){
 const G={TrialVisuals:{enabled:true,mode:'32'}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'js/ui/personajes-art.js'),'utf8'),{G});
 return G.PersonajesArt;
}
test('the visible AF01 side silhouette occupies ~one third an operator; long arms remain distinct',()=>{
 const A=setup();
 // Opaque bounding widths measured from the original 32px east-facing PNGs.
 const width={pistol:21,smg:25,shotgun:29,baton:25,AR01:14,CC04:29,IN03:27,FR07:29,PE04:28,RU04:26,TE01:22,AN09:14,F24:29};
 const low={pistol:9,smg:12,shotgun:14,baton:12,AR01:6,CC04:14,IN03:13,FR07:14,PE04:14,RU04:12,TE01:10,AN09:7,F24:14};
 const ratio=model=>width[model]*A.weaponScale(model)/32;
 assert.ok(ratio('pistol')>.29&&ratio('pistol')<.36);
 for(const model of ['smg','shotgun','IN03','FR07','PE04','RU04','TE01','CC04','baton','F24'])
  assert.ok(ratio(model)>ratio('pistol')&&ratio(model)<.72,model);
 for(const model of ['AR01','AN09'])assert.ok(ratio(model)<.23,model);
 for(const model of models)assert.ok(Math.abs(ratio(model)-low[model]*A.weaponScale(model,16)/16)<.025,model);
});
test('all mounts preserve the grip, support, flash point and residual rotation at 16/32 and all eight directions',()=>{
 const A=setup();
 for(const n of [16,32])for(const model of models)for(let d=0;d<8;d++){
  const size=n*(model==='pistol'?1:.75),angle=d*Math.PI/4,rotation=.12;
  const g=Object.freeze({x:10.125,y:8.75}),pivot=Object.freeze({x:g.x-size*.35,y:g.y-size*.55});
  const point=(dx,dy)=>({x:g.x+dx*Math.cos(angle)+dy*Math.sin(angle),y:g.y+dx*Math.sin(angle)-dy*Math.cos(angle)});
  const support=Object.freeze(point(.23*size,.06*size)),muzzle=Object.freeze(point(.42*size,.15*size)),tip=Object.freeze(point(.45*size,.04*size));
  const image=Object.freeze({src:'original.png'}),original=Object.freeze({image,grip:g,x:pivot.x,y:pivot.y,width:size,height:size,rotation,support,muzzle,tip});
  const mounted=A.calibrateMount(original,model,n),scale=A.weaponScale(model,n),factor=n*scale/size;
  assert.equal(mounted.image,image);assert.equal(mounted.grip,g);assert.equal(mounted.rotation,rotation);
  near(mounted.width,n*scale);near(mounted.height,n*scale);near(mounted.x+mounted.width*.35,g.x);near(mounted.y+mounted.height*.55,g.y);
  for(const key of ['support','muzzle','tip']){
   near(mounted[key].x-g.x,(original[key].x-g.x)*factor);
   near(mounted[key].y-g.y,(original[key].y-g.y)*factor);
  }
 }
});
test('fallback and unsupported points tolerate missing artwork without changing the base mount',()=>{
 const A=setup();
 assert.equal(A.calibrateMount(null,'pistol',32),null);
 const m={grip:{x:2,y:3},x:0,y:0,width:24,height:24,support:null,muzzle:undefined,tip:{x:19,y:3}};
 const before=JSON.stringify(m),result=A.calibrateMount(m,'baton',32);
 assert.equal(JSON.stringify(m),before);assert.equal(result.support,null);assert.equal(result.muzzle,undefined);
 near(result.tip.x,result.grip.x+17*32*.61/24);
});
