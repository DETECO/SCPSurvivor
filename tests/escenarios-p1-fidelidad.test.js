'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const scene=require('../js/world/scene-p1-maps.js');
const darkness=require('../js/systems/scene-darkness.js');
const root=path.resolve(__dirname,'..'),ids=['m01','m02','m03','m04'];
const paths={m01:'assets/scenarios/m01-p1/CATALOGO_PILOTO_001.json',m02:'assets/scenarios/m02-p1/atlas-p1-001.json',m03:'assets/scenarios/m03-p1/atlas-p1-001.json',m04:'assets/scenarios/m04-p1/atlas-p1-001.json'};
const catalogs=Object.fromEntries(ids.map(id=>[id,JSON.parse(fs.readFileSync(path.join(root,paths[id]),'utf8'))]));
const make=(id,seed)=>scene.generate(id,seed,catalogs[id]);
const visibleFrom=(b,x,y)=>b.x<x+12&&b.x+b.w>x-12&&b.y<y+7&&b.y+b.h>y-7;

test('cada ambiente utiliza conjuntos arquitectónicos propios con huellas transitables y dos salidas',()=>{
 for(const id of ids)for(const seed of [1,7,525676201]){
  const m=make(id,seed),f=m.fixture.p1full,groups=f.props.filter(p=>p.type==='p1-island');
  assert.ok(groups.length>=12,`${id}/${seed}: faltan conjuntos arquitectónicos`);
  assert.ok(m.rooms.every(room=>groups.some(p=>p.x/32>=room.x&&p.x/32<=room.x+room.w&&p.y/32>=room.y&&p.y/32<=room.y+room.h)),`${id}/${seed}: hay una zona sin conjuntos`);
  for(const p of groups){assert.ok(p.spec.huellaPropuesta.cajasXYWH.length>0,`${id}: conjunto sin huella`);assert.ok(f.boxes.some(b=>b.owner===p),`${id}: la huella no participa en la colisión real`);}
 }
});

test('la zona central ofrece coberturas visibles sin convertir toda la franja en un laberinto cerrado',()=>{
 for(const id of ids)for(const seed of [1,7,19,525676201]){
  const m=make(id,seed),interior=m.fixture.p1full.blocks.filter(b=>b.x>0&&b.y>0&&b.x<239&&b.y<159);
  const views=[28,82,140,198].map(x=>interior.filter(b=>visibleFrom(b,x,75)));
  assert.ok(views.filter(v=>v.length>0).length>=3,`${id}/${seed}: faltan paredes visibles en sectores centrales`);
  assert.ok(views.some(v=>v.every(b=>b.w<12&&b.h<12)),`${id}/${seed}: preservar al menos una zona de maniobra abierta`);
 }
});

test('los cuatro ambientes no repiten exactamente las mismas estructuras centrales',()=>{
 const signatures=ids.map(id=>{const f=make(id,525676201).fixture.p1full,walls=f.blocks.filter(b=>b.id.includes('centro-cobertura')).map(({x,y,w,h})=>[x,y,w,h].join(',')),groups=f.props.filter(p=>p.type==='p1-island'&&p.y/32>65&&p.y/32<86).map(p=>p.spec.huellaPropuesta.cajasXYWH.map(b=>b.map(Math.round).join(',')).join('/'));return [...walls,...groups].join(';');});
 assert.equal(new Set(signatures).size,4,'las cuatro disposiciones centrales deben ser distinguibles');
});

test('la mayoría de zonas muestra una pared o división desde su interior',()=>{
 for(const id of ids)for(const seed of [1,7,525676201]){const m=make(id,seed),blocks=m.fixture.p1full.blocks;
  const withCover=m.rooms.filter(r=>blocks.some(b=>b.x>0&&b.y>0&&b.x<239&&b.y<159&&visibleFrom(b,r.x+r.w/2,r.y+r.h/2))).length;
  assert.ok(withCover>=6,`${id}/${seed}: solo ${withCover} zonas tienen divisiones visibles desde el interior`);
 }
});

test('salidas, jefes y puertas de las zonas son alcanzables con colisiones reales',()=>{
 const w=240,h=160,step=32;
 for(const id of ids)for(const seed of [1,7,525676201])for(const r of [12,22,30]){
  const m=make(id,seed),f=m.fixture.p1full,free=new Uint8Array(w*h),seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)free[y*w+x]=+!scene.blocked(f,(x+.5)*step,(y+.5)*step,r);
  const index=p=>Math.floor(p.y/step)*w+Math.floor(p.x/step),start=index(m.entry),goals=[m.exit,m.bossSpawn,m.terminalAnchor,m.routeAnchor,...m.chestCandidates,...m.rooms.flatMap(room=>room.doors)];
  assert.equal(free[start],1,`${id}/${seed}/r${r}: entrada bloqueada`);let head=0,tail=0;queue[tail++]=start;seen[start]=1;
  while(head<tail){const p=queue[head++];for(const n of [p-1,p+1,p-w,p+w])if(n>=0&&n<free.length&&free[n]&&!seen[n]){seen[n]=1;queue[tail++]=n;}}
  for(const p of goals)assert.equal(seen[index(p)],1,`${id}/${seed}/r${r}: inaccesible ${Math.floor(p.x/32)},${Math.floor(p.y/32)}`);
 }
});

test('cada zona mantiene una vía alternativa si se bloquea uno de sus dos accesos principales',()=>{
 const w=240,h=160,step=32,radius=18;
 for(const id of ids)for(const seed of [1,525676201]){const m=make(id,seed),f=m.fixture.p1full,free=new Uint8Array(w*h);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)free[y*w+x]=+!scene.blocked(f,(x+.5)*step,(y+.5)*step,radius);
  const cell=p=>[Math.floor(p.x/step),Math.floor(p.y/step)],idx=(x,y)=>y*w+x,route=cell(m.routeAnchor);
  for(const room of m.rooms){const cx=Math.floor(room.x+room.w/2),cy=Math.floor(room.y+room.h/2),offsets=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]],start=offsets.map(([x,y])=>[cx+x,cy+y]).find(([x,y])=>free[idx(x,y)]);
   assert.ok(start,`${id}/${seed}/${room.role}: interior sin espacio para el jugador`);
   for(let closed=0;closed<2;closed++){const blocked=cell(room.doors[closed]),opposite=cell(room.doors[1-closed]),seen=new Uint8Array(w*h),q=new Int32Array(w*h);let head=0,tail=0;
    const closure=(x,y)=>Math.abs(x-blocked[0])<=5&&Math.abs(y-blocked[1])<=2;
    const first=idx(...start);q[tail++]=first;seen[first]=1;
    while(head<tail){const p=q[head++],x=p%w,y=(p/w)|0;for(const [nx,ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){const j=idx(nx,ny);if(nx<0||ny<0||nx>=w||ny>=h||seen[j]||!free[j]||closure(nx,ny))continue;seen[j]=1;q[tail++]=j;}}
    assert.ok(seen[idx(...opposite)]&&seen[idx(...route)],`${id}/${seed}/${room.role}: no hay salida alternativa al cerrar acceso ${closed+1}`);
   }
  }
 }
});

test('las coberturas centrales opacas cortan los rayos de la linterna',()=>{
 for(const id of ids){const m=make(id,7),f=m.fixture.p1full,b=f.blocks.find(b=>b.x>1&&b.x<230&&b.y>=68&&b.y<=82&&b.w>=3&&b.h===1);
  assert.ok(b,`${id}: no hay un muro central para comprobar su sombra`);
  const origin={x:(b.x+.5)*32,y:(b.y-2)*32},edges=darkness.segmentsFor(m.fixture,origin,340),distance=darkness.rayDistance(origin,Math.PI/2,340,edges);
  assert.ok(distance<120,`${id}: el rayo no chocó con la estructura`);
 }
});

test('el ambiente contiene pocas partículas sutiles que se mueven con el tiempo',()=>{
 assert.equal(typeof scene.drawAtmosphere,'function','falta la atmósfera animada');
 const camera={w:768,h:432,left:()=>0,top:()=>0};
 for(const id of ids){const fixture=make(id,7).fixture,frames=[];
  for(const t of [0,2]){const drawn=[],ctx={save(){},restore(){},fillRect(x,y,w,h){drawn.push([x,y,w,h]);}};scene.drawAtmosphere(ctx,camera,t,fixture);frames.push(drawn);}
  assert.ok(frames[0].length>0&&frames[0].length<=64,`${id}: cantidad de partículas inadecuada`);
  assert.notDeepEqual(frames[0],frames[1],`${id}: partículas sin movimiento`);
 }
});
