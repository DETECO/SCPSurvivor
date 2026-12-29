const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(ok=true){
 let imageLoads=0;
 class Image{set src(p){imageLoads++;assert.equal(p,'assets/personajes-20261022/operador03/legs.webp');ok?this.onload():this.onerror()}}
 const G={MapTrial:{expanded:true},Settings:{get:()=>false},RiftCompanion:{},Game:{state:'playing'}};
 vm.runInNewContext(fs.readFileSync('js/ui/soldados-s1.js','utf8'),{G,Image});
 const S=G.SoldadosS1,p={x:0,y:0,anim:{dex:'guard01'},baseSpd:110,weaponAim:0,walking:false,fieldWeapons:[],hp:100,r:12};
 const step=(a,speed=0,dt=1/60)=>{p.weaponAim=a;p.walking=speed>0;p.x+=Math.cos(a)*speed*dt;p.y+=Math.sin(a)*speed*dt;S.update(p,dt);return S.inspectContainment(p,a)};
 return {S,p,step,loads:()=>imageLoads};
}
const ranges={idle:[0,48],walk:[48,76],run:[76,94],hurt:[94,138]};
test('real supplied frame order, all eight directions, 24 fps nominal and phase matched actions',async()=>{
 const {S,p,step,loads}=fixture();
 assert.equal(await S.preload(),true);assert.equal(await S.preload(),true);assert.equal(loads(),1);
 const captures={idle:new Set(),walk:new Set(),run:new Set(),hurt:new Set()};
 for(let d=0;d<8;d++){
  const a=Math.PI/2-d*Math.PI/4;
  for(const speed of [0,110,176]){
   for(let i=0;i<150;i++){
    const f=step(a,speed).source,[lo,hi]=ranges[f.action],relative=f.index%138;
    assert.ok(relative>=lo&&relative<hi);assert.equal(Math.floor(f.index/138),f.dir);
    assert.ok(f.dir>=0&&f.dir<8&&Math.abs(f.shiftX)<=2.10001&&Math.abs(f.shiftY)<=1.70001);
    if(i>60)captures[f.action].add(relative);
   }
  }
  p.flash=.1;let f=step(a,0).source;assert.equal(f.action,'hurt');assert.ok(f.index%138<96);
  p.flash=0;for(let i=0;i<115;i++){f=step(a,0).source;if(f.action==='hurt')captures.hurt.add(f.index%138)}
 }
 for(const [name,set] of Object.entries(captures))assert.ok(set.size>=15,name+' '+set.size);
 assert.equal(p.hp,100);assert.equal(p.r,12);
});
test('pause freezes original frame, phase continuous on clip switches, release and fallback',async()=>{
 const {S,p,step}=fixture(false);assert.equal(await S.preload(),false);
 let f;for(let i=0;i<120;i++)f=step(0,110).source;
 const before=JSON.stringify(f);S.update(p,0);assert.equal(JSON.stringify(S.inspectContainment(p).source),before);
 assert.equal(f.action,'walk');assert.ok(Math.abs(f.rate-1)<1e-6);
 let switched=false;for(let i=0;i<120;i++){f=step(0,176).source;if(f.action==='run'){switched=true;assert.ok(f.rate<=1.35);break}}
 assert.ok(switched);
 for(let i=0;i<150;i++)f=step(0,0).source;assert.equal(f.action,'idle');
});
