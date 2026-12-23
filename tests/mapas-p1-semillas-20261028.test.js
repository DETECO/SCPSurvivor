const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const scenes=require('../js/world/scene-p1-maps.js');
const root=path.resolve(__dirname,'..');
const cats=[
 'assets/scenarios/m01-p1/CATALOGO_PILOTO_001.json',
 'assets/scenarios/m02-p1/atlas-p1-001.json',
 'assets/scenarios/m03-p1/atlas-p1-001.json',
 'assets/scenarios/m04-p1/atlas-p1-001.json'
].map(p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8')));
function reachable(scene,g,r){
 const f=g.fixture.p1full,step=32,w=240,h=160,seen=new Uint8Array(w*h),q=new Int32Array(w*h),s=Math.floor(g.entry.y/step)*w+Math.floor(g.entry.x/step);let head=0,tail=0;q[tail++]=s;seen[s]=1;
 assert.equal(scene.blocked(f,g.entry.x,g.entry.y,r),false,`entrada bloqueada con radio ${r}`);
 while(head<tail){const i=q[head++],x=i%w,y=(i/w)|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,j=ny*w+nx;if(nx<0||ny<0||nx>=w||ny>=h||seen[j]||scene.blocked(f,(nx+.5)*step,(ny+.5)*step,r))continue;seen[j]=1;q[tail++]=j;}}
 for(const p of [g.exit,g.bossSpawn,g.terminalAnchor,g.routeAnchor,...g.chestCandidates,...g.rooms.flatMap(r=>r.doors)]){const i=Math.floor(p.y/step)*w+Math.floor(p.x/step);assert.ok(seen[i],`radio ${r}, punto inaccesible ${JSON.stringify(p)}`);}
}
test('la primera ronda inicia en M01 y cada ronda contiene cuatro mapas distintos',()=>{
 for(const seed of [1,2,713,0xffffffff]){const first=Array.from({length:4},(_,i)=>scenes.mapFor(seed,i+1));assert.equal(first[0],'m01');assert.equal(new Set(first).size,4);for(let round=1;round<4;round++){const ids=Array.from({length:4},(_,i)=>scenes.mapFor(seed,round*4+i+1));assert.equal(new Set(ids).size,4);}}
});
test('20 semillas por mapa conservan entradas y objetivos accesibles para cuerpos grandes',()=>{
 for(let index=0;index<4;index++)for(let seed=0;seed<20;seed++)reachable(scenes,scenes.generate(scenes.ids[index],seed,cats[index]),30);
});
for(let index=0;index<4;index++)test(`mapa ${index+1}: semillas reproducibles y recorridos para cuerpos reales`,()=>{
 for(const seed of [1,71,1337]){const id=['m01','m02','m03','m04'][index],a=scenes.generate(id,seed,cats[index]),b=scenes.generate(id,seed,cats[index]);assert.equal(a.fixture.maxX,239);assert.equal(a.fixture.maxY,159);assert.deepEqual(a.modules,b.modules);assert.deepEqual(a.fixture.p1full.props,b.fixture.p1full.props);assert.ok(a.fixture.p1full.props.length>=24);assert.ok(a.rooms.length>=6);assert.ok(a.modules.some(m=>m.id.includes('-borde-n-'))&&a.modules.some(m=>m.id.includes('-borde-s-'))&&a.modules.some(m=>m.id.includes('-borde-e-'))&&a.modules.some(m=>m.id.includes('-borde-o-')),'los límites físicos tienen muros visibles');for(const radius of [12,22,30])reachable(scenes,a,radius);}
 const id=['m01','m02','m03','m04'][index],a=scenes.generate(id,1,cats[index]),b=scenes.generate(id,713,cats[index]);assert.notDeepEqual(a.modules,b.modules,'las semillas deben variar el mapa');
});
