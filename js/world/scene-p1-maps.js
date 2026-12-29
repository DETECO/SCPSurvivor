/* Four seeded P1 scene trials. Geometry, props and collision share a fixture. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root.G)root.G.SceneP1Full=api;})(globalThis,root=>{
 const reception=root.G?.Reception01 || (typeof module==='object'?require('./recepcion-01.js'):null);
 const dock=root.G?.SceneDarsenaWater || (typeof module==='object'?require('./scene-darsena-water.js'):null);
 const green=root.G?.Acclimation || (typeof module==='object'?require('./aclimatacion.js'):null);
 const library=root.G?.ArchiveHall || (typeof module==='object'?require('./biblioteca.js'):null);
 const TS=32,W=240,H=160,BUCKET=256,ids=['m01','m02','m03','m04'],store=new Map();let pending=null;
 const configs={
  m01:{name:'Complejo Liminal',file:'assets/scenarios/m01-p1/CATALOGO_PILOTO_001.json',floor:'#a79564',fleck:'#776a4d',wall:'#a9976c',trim:'#514d40',light:'#f4c66d',roles:['recepcion','administracion','oficinas','laberinto','servicios','talleres','nucleo','plaza'],pieces:['mostrador_recepcion','escritorio_monitor','archivadores_dobles','tabique_bajo_l','pilar','consola_tecnica','banco_taller','sillas_par']},
  m02:{name:'Dársena de Transferencia',file:'assets/scenarios/m02-p1/atlas-p1-001.json',floor:'#64777b',fleck:'#43575c',wall:'#829397',trim:'#364951',light:'#93d7df',roles:['inspeccion','clasificacion','nave_norte','muelle','maquinaria','reparaciones','carga_sur','servicios'],pieces:['contenedor','paleta_cajas','estanteria_carga','tanque_tuberias','consola','valla_corta','pilar','banco_taller']},
  m03:{name:'Invernadero de Contención',file:'assets/scenarios/m03-p1/atlas-p1-001.json',floor:'#9a9d77',fleck:'#737958',wall:'#a7a484',trim:'#586553',light:'#d7df91',roles:['aclimatacion','muestras','cultivo_norte','semillas','patio','fluidos','cultivo_sur','taller'],pieces:['jardinera_larga','jardinera_corta','cilindro_cultivo','banco_laboratorio','estante_cultivo','maquinaria_valvula','pilar','gabinete']},
  m04:{name:'Archivo de Cuarentena',file:'assets/scenarios/m04-p1/atlas-p1-001.json',floor:'#b3aa91',fleck:'#807b6d',wall:'#c1b8a5',trim:'#73535b',light:'#f0ca85',roles:['recepcion','triaje','archivo_norte','catalogacion','investigacion','revision','archivo_sur','servicios'],pieces:['archivadores','estanteria_archivo','mostrador','escritorio','tabique_esquina','carro_clinico','pilar','armario_clinico']}
 };
 // Sector plans use tiles. Room slots refer to the corresponding art vocabulary;
 // the number of playable districts is independent of the eight furnishing sets.
 const zones={
  m01:[[12,14,36,28],[67,9,36,32],[124,18,36,26],[180,12,36,28],[14,105,36,28],[68,116,36,28],[125,104,36,28],[180,112,36,28]],
  m02:[[8,15,42,22],[72,9,40,28],[132,14,44,23],[184,10,32,32],[12,112,50,27],[84,108,42,34],[151,112,48,27]],
  m03:[[12,17,36,24],[85,8,38,26],[150,20,39,24],[28,103,39,27],[110,117,40,26],[164,100,39,27]],
  m04:[[12,13,34,30],[60,18,32,23],[107,10,36,28],[156,18,32,23],[12,104,34,27],[61,115,36,29],[113,106,34,24],[163,113,34,29],[199,10,32,28,2]]
 };
 const routes={
  m01:{boss:[211,80],exit:[231,80],hub:[111,84],
   loot:[[60,52],[107,95],[173,54],[60,100],[115,49],[173,98]],
   stations:[[28,75],[82,75],[140,75],[198,75]],
   // Two loops per junction. Breaks on alternate sides prevent a straight sprint.
   build(wall,prop,pin,shift){
    for(const [x,y] of [[56,67],[111,84],[169,68]]){
     const j=y+shift;
     wall(x,44,1,j-49);wall(x,j+6,1,96-j);
     for(const sign of [-1,1]){
      const left=x+(sign<0?-13:4);
      wall(left,j-6,10,1);wall(left,j+6,10,1);
      prop('pilar',x+sign*12,j);pin(x,j);
     }
    }
   }},
  m02:{boss:[213,117],exit:[230,139],hub:[115,66],
   loot:[[53,46],[108,52],[174,51],[65,113],[137,101],[202,102]],
   stations:[[28,67],[82,75],[140,84],[198,66]],
   // A fast inspection lane and a sheltered freight lane, with transfer bays.
   build(wall,prop,pin,shift){
    for(const [a,b] of [[8,47],[59,101],[117,158],[174,216]]){
     const y=75+shift;
     wall(a,56,b-a,1);wall(a,95,b-a,1);
     for(let x=a+3;x<b-1;x+=7){
      if(x>71&&x<92)continue;
      prop('contenedor',x,y);prop('valla_corta',x,y+5);
     }
     pin(b+5,56);pin(b+5,95);
    }
   }},
  m03:{boss:[202,54],exit:[228,18],hub:[116,77],
   loot:[[59,25],[137,37],[197,21],[73,112],[102,94],[156,127]],
   stations:[[28,79],[82,75],[140,70],[198,78]],
   // Opposing bends between the open glades. Gaps between banks are escape paths.
   build(wall,prop,pin,shift){
    for(const [cx,cy,sign] of [[58,72,1],[113,79,-1],[170,71,1]]){
     for(const side of [-1,1])for(let k=-3;k<=3;k++){
      const x=cx+sign*(5-Math.abs(k)*3)+side*9+shift,y=cy+7*k;
      prop(k%2?'jardinera_larga':'jardinera_corta',x,y);
      if(k%2)prop('cilindro_cultivo',x+side*2,y+3);
      else if(k)wall(x-2,y+3,5,1);
     }
     pin(cx+sign*5+shift,cy);
    }
   }},
  m04:{boss:[211,111],exit:[229,129],hub:[111,64],
   loot:[[50,30],[101,47],[149,32],[53,116],[105,127],[153,111]],
   stations:[[28,75],[82,75],[140,75],[198,75]],
   // Stacks have short cross-aisles at staggered heights. Cutting through a
   // pair of gates is faster than circling the long outer face of the stacks.
   build(wall,prop,pin,shift){
    for(const [x,y] of [[50,64],[101,87],[157,63],[219,87]]){
     for(const side of [-1,1]){
      const col=x+side*6,j=y+shift+side*2;
      wall(col,49,1,j-53);wall(col,j+5,1,98-j);pin(col,j);
      for(let row=54;row<=98;row+=6)if(Math.abs(row-j)>7)prop('estanteria_archivo',col-side*2,row);
     }
    }
   }}
 };
 // A district's furniture forms a recognisable place, rather than drawing the
 // same random selection of all eight pieces in every district.
 const districtPieces={
  m01:[['mostrador_recepcion','sillas_par','pilar','escritorio_monitor'],['escritorio_monitor','archivadores_dobles','sillas_par','tabique_bajo_l'],['escritorio_monitor','archivadores_dobles','tabique_bajo_l'],['tabique_bajo_l','pilar','archivadores_dobles'],['consola_tecnica','pilar','tabique_bajo_l'],['banco_taller','consola_tecnica','archivadores_dobles'],['consola_tecnica','pilar','banco_taller'],['mostrador_recepcion','pilar','sillas_par','tabique_bajo_l']],
  m02:[['consola','valla_corta','paleta_cajas','pilar'],['estanteria_carga','paleta_cajas','consola'],['contenedor','paleta_cajas','estanteria_carga'],['contenedor','valla_corta','paleta_cajas'],['tanque_tuberias','consola','pilar'],['banco_taller','tanque_tuberias','paleta_cajas'],['contenedor','estanteria_carga','paleta_cajas'],['consola','banco_taller','valla_corta','pilar']],
  m03:[['jardinera_corta','pilar','gabinete'],['banco_laboratorio','cilindro_cultivo','gabinete'],['jardinera_larga','jardinera_corta','estante_cultivo'],['estante_cultivo','gabinete','cilindro_cultivo'],['jardinera_larga','jardinera_corta','pilar'],['maquinaria_valvula','cilindro_cultivo','gabinete'],['jardinera_larga','estante_cultivo','jardinera_corta'],['banco_laboratorio','maquinaria_valvula','gabinete']],
  m04:[['mostrador','escritorio','pilar'],['carro_clinico','armario_clinico','tabique_esquina'],['archivadores','estanteria_archivo','escritorio'],['mostrador','archivadores','estanteria_archivo'],['escritorio','armario_clinico','tabique_esquina'],['escritorio','archivadores','mostrador'],['archivadores','estanteria_archivo','tabique_esquina'],['carro_clinico','armario_clinico','pilar']]
 };
 const centralPlans={
  m01:{upper:[[-6,72,5,1],[-6,73,5,1],[-5,71,5,1]],lower:[[2,78,6,1],[3,79,5,1],[2,80,5,1]],pieces:['tabique_bajo_l','mostrador_recepcion','archivadores_dobles']},
  m02:{upper:[[-8,71,7,1],[-7,72,6,1],[-7,73,5,1]],lower:[[3,77,1,5],[4,78,1,4],[3,79,5,1]],pieces:['contenedor','paleta_cajas','valla_corta']},
  m03:{upper:[[-7,72,4,1],[-8,73,5,1],[-6,71,4,1]],lower:[[3,79,4,1],[2,78,5,1],[3,80,4,1]],pieces:['jardinera_larga','jardinera_corta','estante_cultivo']},
  m04:{upper:[[3,71,5,1],[2,72,5,1],[3,73,5,1]],lower:[[-8,78,6,1],[-7,79,5,1],[-8,80,5,1]],pieces:['estanteria_archivo','archivadores','mostrador']}
 };
 // The bottom silhouette in each 32-pixel column was measured on the actual
 // transparent atlas. A missing column stays open instead of becoming a wall.
 const islandFeet={
  m01:[[0,0,0,0,297,344,365,384,410,413,420,431,436,439,441,440,436,431,428,403,0,0,0,0],[0,0,0,350,361,377,419,428,444,444,447,293,266,279,288,306,319,327,313,0,0,0,0,0],[0,0,0,0,323,335,344,327,312,298,313,328,335,352,365,359,362,284,298,286,0,0,0,0]],
  m02:[[0,0,0,0,403,416,404,391,411,430,442,435,417,417,429,419,407,401,393,386,0,0,0,0],[0,0,0,383,392,384,398,390,376,368,356,352,335,324,334,390,403,419,404,404,389,0,0,0],[0,0,0,0,371,380,389,367,354,334,320,333,373,364,370,384,373,384,372,0,0,0,0,0]],
  m03:[[0,0,0,312,352,367,376,384,395,416,431,441,451,456,445,251,263,286,305,309,301,0,0,0],[0,0,0,343,357,385,419,432,437,446,446,444,448,450,455,447,417,404,391,383,337,0,0,0],[0,0,0,255,266,355,371,381,390,400,402,407,415,426,431,429,422,384,261,255,247,0,0,0]],
  m04:[[0,0,0,0,383,393,411,423,431,433,431,412,403,263,457,444,454,447,438,425,0,0,0,0],[0,0,0,431,448,456,449,432,418,410,398,381,367,452,454,459,476,478,467,456,287,0,0,0],[0,0,0,388,413,428,441,450,453,449,437,419,182,451,458,437,454,441,432,429,276,0,0,0]]
 };
 function islandSpec(id,index){const scale=300/768;return {id:'conjunto-'+id+'-'+index,rectPx:[(index%2)*768,Math.floor(index/2)*512,768,512],anclajePx:[384,470],dibujoUnidades:[300,200],huellaPropuesta:{cajasXYWH:islandFeet[id][index].flatMap((y,x)=>y?[[((x*32)-384)*scale,(y-20-470)*scale,32*scale,24*scale]]:[])}};}
 function rng(seed){let n=seed>>>0;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
 function shuffled(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function mapFor(seed,number){const i=Math.max(1,Math.floor(number))-1,round=Math.floor(i/4),offset=i%4,r=rng((seed^Math.imul(round+1,0x9e3779b9)^0x139be31)>>>0);return round===0?['m01',...shuffled(ids.slice(1),r)][offset]:shuffled(ids,r)[offset];}
 const point=(x,y)=>({x:(x+.5)*TS,y:(y+.5)*TS});
 function circleBox(x,y,r,b){const dx=x-Math.max(b.x,Math.min(x,b.x+b.w)),dy=y-Math.max(b.y,Math.min(y,b.y+b.h));return r===0?x>b.x&&x<b.x+b.w&&y>b.y&&y<b.y+b.h:dx*dx+dy*dy<r*r;}
 function addBox(f,b){f.boxes.push(b);for(let y=Math.floor(b.y/BUCKET);y<=Math.floor((b.y+b.h)/BUCKET);y++)for(let x=Math.floor(b.x/BUCKET);x<=Math.floor((b.x+b.w)/BUCKET);x++){const k=x+','+y;(f.buckets[k]||(f.buckets[k]=[])).push(b);}}
 function nearby(f,x,y,r){
  const x0=Math.floor((x-r)/BUCKET),x1=Math.floor((x+r)/BUCKET),y0=Math.floor((y-r)/BUCKET),y1=Math.floor((y+r)/BUCKET);
  if(x0===x1&&y0===y1)return f.buckets[x0+','+y0]||[];
  const out=[];
  for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++){
   const boxes=f.buckets[xx+','+yy];if(boxes)out.push(...boxes);
  }
  return out;
 }
 // Hot path for movement, bisected wall contacts and line of sight. No temporary lists.
 function blocked(f,x,y,r=12){
  if(x-r<TS||y-r<TS||x+r>(W-1)*TS||y+r>(H-1)*TS)return true;
  const x0=Math.floor((x-r)/BUCKET),x1=Math.floor((x+r)/BUCKET),y1=Math.floor((y+r)/BUCKET);
  for(let yy=Math.floor((y-r)/BUCKET);yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++){
   const boxes=f.buckets[xx+','+yy];if(!boxes)continue;
   for(let i=0;i<boxes.length;i++)if(circleBox(x,y,r,boxes[i]))return true;
  }
  return false;
 }
 function collide(f,e){let hit=false;for(let pass=0;pass<4;pass++){
  const ox=e.x,oy=e.y;e.x=Math.max(TS+e.r,Math.min((W-1)*TS-e.r,e.x));e.y=Math.max(TS+e.r,Math.min((H-1)*TS-e.r,e.y));if(e.x!==ox||e.y!==oy)hit=true;
  for(const b of nearby(f,e.x,e.y,e.r)){if(!circleBox(e.x,e.y,e.r,b))continue;hit=true;const qx=Math.max(b.x,Math.min(e.x,b.x+b.w)),qy=Math.max(b.y,Math.min(e.y,b.y+b.h)),dx=e.x-qx,dy=e.y-qy,d=Math.hypot(dx,dy);
   if(d>1e-8){e.x+=dx/d*(e.r-d);e.y+=dy/d*(e.r-d);}else{const ds=[e.x-b.x,b.x+b.w-e.x,e.y-b.y,b.y+b.h-e.y],side=ds.indexOf(Math.min(...ds));if(side===0)e.x=b.x-e.r;else if(side===1)e.x=b.x+b.w+e.r;else if(side===2)e.y=b.y-e.r;else e.y=b.y+b.h+e.r;}}
  if(e.x===ox&&e.y===oy)break;
 }return hit;}
 // Sweep feet rather than the opaque tall art. Resolve contact by bisection and
 // retain tangential movement; a single long frame cannot cross a thin island.
 function move(f,e,dx,dy){
  if(!Number.isFinite(dx)||!Number.isFinite(dy))return false;
  if(blocked(f,e.x,e.y,e.r))collide(f,e);
  const count=Math.max(1,Math.ceil(Math.hypot(dx,dy)/Math.max(1,Math.min(6,e.r*.5))));
  const sx=dx/count,sy=dy/count;let hit=false;
  function axis(x,y){
   if(!blocked(f,e.x+x,e.y+y,e.r)){e.x+=x;e.y+=y;return;}
   hit=true;let lo=0,hi=1;
   for(let j=0;j<12;j++){const mid=(lo+hi)*.5;if(blocked(f,e.x+x*mid,e.y+y*mid,e.r))hi=mid;else lo=mid;}
   e.x+=x*lo;e.y+=y*lo;
  }
  for(let i=0;i<count;i++){
   if(!blocked(f,e.x+sx,e.y+sy,e.r)){e.x+=sx;e.y+=sy;}else{axis(sx,0);axis(0,sy);}
  }
  return hit;
 }
 function generate(id,seed=1,catalog){
  const cfg=configs[id];if(!cfg)throw Error('Mapa P1 desconocido');catalog=catalog||store.get(id)?.catalog;if(!catalog)throw Error('Mapa P1 sin recursos cargados');
  const random=rng((seed^((ids.indexOf(id)+1)*0x51ed270b))>>>0),f={id,props:[],boxes:[],buckets:{},blocks:[],lights:[]},rooms=[],walls=[],wallSet=new Set(),modules=[];
  const route=routes[id],reserved=[route.boss,route.exit,route.hub,...route.loot];
  f.crossings=[];
  const addWall=(name,x,y,w,h)=>{if(w<=0||h<=0)return;const b={id:name,x,y,w,h,kind:'wall'};f.blocks.push(b);modules.push(b);addBox(f,{x:x*TS,y:y*TS,w:w*TS,h:h*TS});if(h===1&&w>=4)for(let dx=64;dx<w*TS-32;dx+=192)f.lights.push({x:x*TS+dx+16,y:(y+h)*TS+4});for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){const k=xx+','+yy;if(!wallSet.has(k)){wallSet.add(k);walls.push([xx,yy]);}}};
  const place=(piece,x,y)=>{const spec=catalog.piezas.find(p=>p.id===piece);if(!spec)throw Error('Pieza P1 ausente: '+piece);const p={type:'p1-object',piece,spec,...point(x,y),r:0,solid:false};f.props.push(p);for(const b of(spec.huellaSugerida||spec.huellaPropuesta)?.cajasXYWH||[])addBox(f,{x:p.x+b[0],y:p.y+b[1],w:b[2],h:b[3]});};
  const overlaps=(a,b,pad=10)=>a.x<b.x+b.w+pad&&a.x+a.w+pad>b.x&&a.y<b.y+b.h+pad&&a.y+a.h+pad>b.y;
  const artRect=p=>{const [w,h]=p.spec.dibujoUnidades,[ax,ay]=p.spec.anclajePx,[,,sw,sh]=p.spec.rectPx;return{x:p.x-ax/sw*w,y:p.y-ay/sh*h,w,h};};
  const placeClear=(piece,x,y)=>{const spec=catalog.piezas.find(p=>p.id===piece),p={...point(x,y),spec},foot=(spec.huellaSugerida||spec.huellaPropuesta).cajasXYWH;
   if(reserved.some(([a,b])=>Math.hypot(a-x,b-y)<4))return false;
   if(foot.some(b=>f.boxes.some(a=>overlaps({x:p.x+b[0],y:p.y+b[1],w:b[2],h:b[3]},a))))return false;
   if(f.props.some(a=>a.type==='p1-island'&&overlaps(artRect(a),artRect(p),4)))return false;
   place(piece,x,y);return true;
  };
  const placeIsland=(index,x,y)=>{const spec=islandSpec(id,index),p={type:'p1-island',piece:spec.id,spec,...point(x,y),r:0,solid:false},foot=spec.huellaPropuesta.cajasXYWH;
   if(reserved.some(([rx,ry])=>Math.hypot(x-rx,y-ry)<6))return false;
   if(foot.some(b=>f.boxes.some(a=>overlaps({x:p.x+b[0],y:p.y+b[1],w:b[2],h:b[3]},a,18))))return false;
   if(f.props.some(a=>overlaps(artRect(a),artRect(p),8)))return false;
   if(f.blocks.some(b=>{const horizontal=b.w>=b.h,visual={x:b.x*TS,y:horizontal?(b.y+b.h)*TS-68:b.y*TS,w:b.w*TS,h:horizontal?68:b.h*TS};return overlaps(visual,artRect(p),4);}))return false;
   f.props.push(p);for(const b of foot)addBox(f,{x:p.x+b[0],y:p.y+b[1],w:b[2],h:b[3],owner:p});
   f.lights.push({x:p.x,y:p.y+22});return true;
  };
  const coverClear=(name,x,y,w,h)=>{const b={x:x*TS,y:y*TS,w:w*TS,h:h*TS},visual={x:b.x,y:w>=h?b.y+b.h-68:b.y,w:b.w,h:w>=h?68:b.h};if(reserved.some(([u,v])=>circleBox((u+.5)*TS,(v+.5)*TS,TS*2,b))||f.boxes.some(a=>overlaps(b,a,14))||f.props.some(a=>a.type==='p1-island'&&overlaps(visual,artRect(a),4)))return false;addWall(name,x,y,w,h);return true;};
  // Visible perimeter in short chunks, aligned with the movement boundary.
  for(let x=0;x<W;x+=16){addWall(id+'-borde-n-'+x,x,0,Math.min(16,W-x),1);addWall(id+'-borde-s-'+x,x,H-1,Math.min(16,W-x),1);}
  for(let y=1;y<H-1;y+=16){addWall(id+'-borde-o-'+y,0,y,1,Math.min(16,H-1-y));addWall(id+'-borde-e-'+y,W-1,y,1,Math.min(16,H-1-y));}
  for(let n=0;n<zones[id].length;n++){
   const [x,y,w,h,slot=n]=zones[id][n],mid=x+Math.floor(w/2)+(Math.floor(random()*3)-1)*2,gap=8;
   const variation=Math.floor(random()*3),name=id+'-'+cfg.roles[slot]+'-'+n;
   if(id==='m01'&&n===0){
    // Consume the same furniture draws as the old room so later districts retain their seeds.
    for(let draw=0;draw<29;draw++)random();
    rooms.push({id:name,role:cfg.roles[slot],x,y,w,h,doors:[point(30,13),point(30,42)]});
    reception.layout(f,addWall,placeIsland,catalog,addBox);
    continue;
   }
   // Two broad openings remain in every zone; optional short side adds variety.
   addWall(name+'-n1',x,y,mid-gap/2-x,1);addWall(name+'-n2',mid+gap/2,y,x+w-mid-gap/2,1);
   if(!(id==='m03'&&n%2===0)&&!(id==='m02'&&n%3===1)){addWall(name+'-s1',x,y+h-1,mid-gap/2-x,1);addWall(name+'-s2',mid+gap/2,y+h-1,x+w-mid-gap/2,1);}
   if(variation!==0&&!(id==='m03'&&n%2===0))addWall(name+'-side',variation===1?x:x+w-1,y+3,1,h-6);
   const doors=[point(mid,y-1),point(mid,y+h)];rooms.push({id:name,role:cfg.roles[slot],x,y,w,h,doors});
   if(id==='m02'&&n===0){
    // Same rotation and 14 jitter pairs as the generic district.
    for(let i=0;i<29;i++)random();
    addWall(name+'-servicio',33,25,1,3);
    dock.inspection(f,addBox,place,mid);
    continue;
   }
   if(id==='m03'&&n===0){
    // Consume the generic room's rotation and fourteen jitter pairs.
    for(let i=0;i<29;i++)random();
    addWall(name+'-bancal',19,24,5,1);
    green.layout(f,addBox,place);
    continue;
   }
   if(id==='m04'&&n===0){
    // Preserve later districts' rotation and jitter sequence.
    for(let i=0;i<29;i++)random();
    library.layout(f,addWall,addBox,place);
    continue;
   }
   const cx=x+Math.floor(w/2),cy=y+Math.floor(h/2),patterns={
    m01:[[-7,-7],[6,-6],[-8,-1],[7,1],[-6,6],[5,7],[-3,-5],[4,-3],[-4,3],[3,4]],
    m02:[[-8,-7],[7,-6],[-7,-1],[6,1],[-8,6],[5,6],[-3,-4],[4,-3],[-4,3],[3,4]],
    m03:[[-7,-7],[1,-7],[8,-4],[-8,1],[7,3],[-5,7],[-3,-4],[4,-3],[-4,3],[3,4]],
    m04:[[-8,-6],[5,-8],[-6,-1],[8,0],[-8,6],[6,7],[-3,-4],[4,-3],[-4,3],[3,4]]
   };
   const theme=districtPieces[id][slot],locs=[[x+4,y+5],[x+w-5,y+5],[x+4,y+h-5],[x+w-5,y+h-5],...patterns[id].map(([dx,dy])=>[cx+dx,cy+dy])],rotation=Math.floor(random()*theme.length);
   if(id==='m03')addWall(name+'-bancal',cx-11,cy-5,5,1);
   const islandSites=[[-8,-3],[7,4],[-8,4],[7,-3],[-10,0],[10,0]];let islands=0;
   for(let j=0;j<islandSites.length&&islands<2;j++){const [dx,dy]=islandSites[(j+n)%islandSites.length],px=cx+dx,py=cy+dy;
    if(n===0&&Math.hypot(px-cx,py-(cy+5))<7)continue;
    if(placeIsland((n+j)%3,px,py))islands++;
   }
   // Place separated partitions first, then furniture, so neither sprite nor
   // collider can be hidden inside a new wall. Each leaves both ends open.
   const inside=[[-9,-5,5,1],[3,5,5,1],[-9,5,5,1],[3,-5,5,1],[-11,-2,4,1],[7,3,4,1],[-11,3,4,1],[7,-2,4,1],[-12,-8,4,1],[8,-8,4,1],[-12,8,4,1],[8,8,4,1],[-12,-2,1,4],[11,-2,1,4]];
   let added=0;for(let j=0;j<inside.length&&added<3;j++){const [dx,dy,ww,hh]=inside[(j+n*2)%inside.length];if(coverClear(name+'-interior-'+j,cx+dx,cy+dy,ww,hh))added++;}
   for(let j=0;j<locs.length;j++){const offset=(j+rotation)%theme.length,dx=Math.floor(random()*3)-1,dy=Math.floor(random()*3)-1,px=locs[j][0]+dx,py=locs[j][1]+dy;
    if(n===0&&Math.hypot(px-cx,py-(cy+5))<6)continue;
    placeClear(theme[offset],px,py);
   }
   // Small groups beside the partitions give each district an identity while
   // preserving generous gaps for the player and enemies to circle them.
   const clusters=[[-6,-10],[-2,-10],[5,-10],[9,-10],[-9,9],[-5,9],[4,9],[8,9]];
   let grouped=0;for(let j=0;j<clusters.length&&grouped<4;j++){const [dx,dy]=clusters[(j+n*2)%clusters.length],px=cx+dx,py=cy+dy;
    if(px<=x+2||px>=x+w-2||py<=y+2||py>=y+h-2||(n===0&&Math.hypot(px-cx,py-(cy+5))<6))continue;
    if(placeClear(theme[(j+rotation)%theme.length],px,py))grouped++;
   }
  }
  // Lay out the strategic barriers before secondary cover. Use the same
  // spatial buckets as movement, pathing, light occlusion and spawn filtering.
  const shift=Math.floor(random()*5)-2;
  let serial=0;
  route.build(
   (x,y,w,h)=>addWall(id+'-ruta-'+serial++,x,y,w,h),
   (piece,x,y)=>{if(!reserved.some(([a,b])=>Math.hypot(a-x,b-y)<4))placeClear(piece,x,y);},
   (x,y)=>{f.crossings.push({x,y});reserved.push([x,y]);},shift);
  // Short, separated barriers and furniture define the middle of the level while
  // preserving routes around both ends for the player and pursuing enemies.
  for(let n=0;n<4;n++){
   const [cx,cy]=route.stations[n],offset=cy-75,shift=Math.floor(random()*5)-2;
   coverClear(id+'-centro-'+n+'-n',cx-9+shift,offset+59+(n%2)*3,10+(n%3)*2,1);
   coverClear(id+'-centro-'+n+'-s',cx-3-shift,offset+91-(n%2)*3,10+(n%2)*3,1);
   // Each central block is deliberately short and separated: visible cover
   // with room to escape around either end during a horde.
   const plan=centralPlans[id];
   let centralIslands=0;for(const [dx,dy] of [[-6,75],[6,80],[-9,79],[9,74],[-10,84],[10,82]]){if(placeIsland((n+1+centralIslands)%3,cx+dx,dy+offset))centralIslands++;if(centralIslands===2)break;}
   for(const [label,choices] of [['n',[...plan.upper,[9,70,4,1],[-13,70,4,1]]],['s',[...plan.lower,[9,83,4,1],[-13,83,4,1]]]])for(const [dx,yy,ww,hh] of choices)if(coverClear(id+'-centro-cobertura-'+n+'-'+label,cx+dx,yy+offset,ww,hh))break;
   const points=[[cx-10,70],[cx+8,70],[cx-7,81],[cx+9,82]],turn=Math.floor(random()*cfg.pieces.length);
   for(let j=0;j<points.length;j++)placeClear(cfg.pieces[(turn+j+n)%cfg.pieces.length],points[j][0],points[j][1]+offset);
   const places=[[-9,75],[9,75],[-8,79],[9,79],[-3,69],[5,82]];let grouped=0;
   for(let j=0;j<places.length&&grouped<3;j++){const [dx,yy]=places[(j+n)%places.length];if(placeClear(plan.pieces[(j+n)%plan.pieces.length],cx+dx,yy+offset))grouped++;}
  }
  const first=rooms[0],entry=point(first.x+Math.floor(first.w/2),first.y+Math.floor(first.h/2)),exit=point(...route.exit),bossSpawn=point(...route.boss),routeAnchor=point(...route.hub),terminalAnchor=point(first.x+Math.floor(first.w/2),first.y+Math.floor(first.h/2)+5);
  const chestCandidates=route.loot.map(([x,y],i)=>({id:id+'-cofre-'+i,...point(x,y)}));
  if(f.reception)Object.assign(chestCandidates[0],point(34,18));
  if (id === 'm02') {
   const water = root.G?.SceneDarsenaWater || (typeof module === 'object' ? require('./scene-darsena-water.js') : null);
   if (water) {
    f.leaks = water.placeLeaks(f.blocks, [rooms[0], rooms[3], rooms[6]], TS, b => {
     return !nearby(f, b.x + b.w / 2, b.y + b.h / 2, 96).some(p => overlaps(p, b, 6))
       && !f.props.some(p => overlaps(artRect(p), b, 4));
    });
    for (const leak of f.leaks) {
     f.lights.push({x:leak.x,y:leak.wallBase+8,rgb:'104,219,245'});
    }
   }
  }
  if(id==='m01')reception.offices(f,addWall,addBox);
  const floorTiles=[],spawnPoints=[];for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){if(!wallSet.has(x+','+y))floorTiles.push([x,y]);if(x%3===1&&y%3===1){const p=point(x,y);if(Math.hypot(p.x-entry.x,p.y-entry.y)>220&&!blocked(f,p.x,p.y,30))spawnPoints.push(p);}}
  if(f.reception)reception.prepare(f,zones[id]);
  f.entry = entry;
  const fog=root.G?.SceneFog || (typeof module==='object' ? require('./scene-fog.js') : null);
  if(fog)f.fog=fog.place(f,rooms,entry,terminalAnchor,exit,TS,rng(seed^0x435055));
  f.decor=f.blocks.map(b=>({type:'p1-wall',p1:b,x:(b.x+b.w/2)*TS,y:(b.y+b.h)*TS,r:0,solid:false}));
  const fixture={minX:0,maxX:W-1,minY:0,maxY:H-1,walls,props:[],layout:'NIV-'+id.toUpperCase()+'-P1',sceneRevision:'NIV-ESC-008-A-r1',staticNavigation:true,p1full:f};
  return{seed,layout:fixture.layout,layoutVersion:'P1-rutas-r2',name:cfg.name,fixture,entry,exit,bossSpawn,routeAnchor,terminalAnchor,chestCandidates,rooms,modules,floorTiles,spawnPoints};
 }
 function preload(){if(pending)return pending;pending=Promise.all(ids.map(async id=>{const cfg=configs[id],response=await fetch(cfg.file);if(!response.ok)throw Error('No se pudo cargar '+cfg.name);const c=await response.json(),meta=c.atlas||c.imagen;if(!meta||!Array.isArray(c.piezas)||c.piezas.length!==8||!cfg.pieces.every(p=>c.piezas.some(q=>q.id===p)))throw Error('Catálogo P1 inválido: '+id);
  const url=cfg.file.slice(0,cfg.file.lastIndexOf('/')+1)+meta.archivo,im=await new Promise((resolve,reject)=>{const image=new Image(),timer=setTimeout(()=>reject(Error('Tiempo de carga de '+id)),10000);image.onload=()=>{clearTimeout(timer);if(image.width!==meta.anchoPx||image.height!==meta.altoPx)reject(Error('Atlas incompatible '+id));else resolve(image)};image.onerror=()=>{clearTimeout(timer);reject(Error('No se pudo cargar atlas '+id))};image.src=url;});store.set(id,{catalog:c,image:im});}).concat([reception.load(),reception.loadOffice(),green.load(),library.load(),loadFidelityWalls(),loadMaterials(),...ids.map(loadIslands)]));return pending;}
 function loadIslands(id){return new Promise((resolve,reject)=>{const image=new Image(),timer=setTimeout(()=>reject(Error('Tiempo de carga de conjuntos '+id)),15000);image.onload=()=>{clearTimeout(timer);if(image.width!==1536||image.height!==1024)reject(Error('Conjuntos incompatibles '+id));else{store.set('islands-'+id,{image});resolve();}};image.onerror=()=>{clearTimeout(timer);reject(Error('No se pudieron cargar conjuntos '+id));};image.src='assets/scenarios/p1-fidelidad/conjuntos-'+id+'-r2.png';});}
 async function loadFidelityWalls(){const base='assets/scenarios/p1-fidelidad/',response=await fetch(base+'muros-p1-fidelidad-001.json');if(!response.ok)throw Error('No se pudo cargar el catálogo de muros P1');
  const c=await response.json(),meta=c.imagen,side=c.imagenLateral,valid=(p,key,m)=>{const a=p[key];return !!m&&Array.isArray(a)&&a.length===4&&a.every(Number.isFinite)&&a[0]>=0&&a[1]>=0&&a[2]>0&&a[3]>0&&a[0]+a[2]<=m.anchoPx&&a[1]+a[3]<=m.altoPx;};
  if(!meta||!side||!Array.isArray(c.piezas)||!ids.every(id=>c.piezas.some(p=>p.id===id&&valid(p,'rectPx',meta)&&valid(p,'rectLateralPx',side))))throw Error('Catálogo de muros P1 inválido');
  const load=m=>new Promise((resolve,reject)=>{const im=new Image(),timer=setTimeout(()=>reject(Error('Tiempo de carga de muros P1')),10000);im.onload=()=>{clearTimeout(timer);if(im.width!==m.anchoPx||im.height!==m.altoPx)reject(Error('Atlas de muros P1 incompatible'));else resolve(im);};im.onerror=()=>{clearTimeout(timer);reject(Error('No se pudo cargar atlas de muros P1'));};im.src=base+m.archivo;});
  const [image,lateral]=await Promise.all([load(meta),load(side)]);store.set('fidelity-walls',{catalog:c,image,lateral});
 }
 function loadMaterials(){return new Promise(resolve=>{const image=new Image(),timer=setTimeout(resolve,6000);image.onload=()=>{clearTimeout(timer);store.set('floor-materials',{image});root.G?.World?.invalidateGround?.();resolve();};image.onerror=()=>{clearTimeout(timer);resolve();};image.src='assets/scenarios/m01-r7/materiales-r7-v1.png';});}
 function active(){
  if(root.G?.MapTrial?.enabled!==true||!root.window)return false;
  const q=new URLSearchParams(root.window.location.search);
  return q.has('escenario')?q.get('escenario')==='p1-cuatro':root.G.MapTrial.expanded===true;
 }
 // Only local automation may pin the first room. A normal run always uses the rotation.
 function forGame(seed,number){
  const local=['localhost','127.0.0.1','[::1]'].includes(root.window?.location?.hostname);
  const q=local&&active()?new URLSearchParams(root.window.location.search):null;
  const wanted=q?.get('prueba')==='combate-v2'?q.get('vistamapa'):null;
  return number===1&&ids.includes(wanted)?wanted:mapFor(seed,number);
 }
 function paintChunk(cx,cy,N,fixture,seed){const T=root.G.TrialVisuals?.mode==='16'?16:32,c=root.G.SceneR7.paintChunk(cx,cy,N,{...fixture,r7Blocks:[],sceneRevision:'NIV-ESC-008-A-r1'},seed);const x=c.getContext('2d'),id=fixture.p1full.id,cfg=configs[id];x.imageSmoothingEnabled=false;
  if(fixture.p1full.reception){reception.tiles(x,cx,cy,N,T,fixture.p1full);return c;}
  const floors={m01:{tiles:['#9b8257','#a88d5d','#9d865f','#a99063'],joint:'#776749',mark:'#776449',tint:'#a17638',alpha:.48},m02:{tiles:['#687d7e','#708382','#6d8181','#637879'],joint:'#53696b',mark:'#aab6ac',tint:'#3e6e79',alpha:.16},m03:{tiles:['#92967a','#999c80','#8d9376','#a1a387'],joint:'#818873',mark:'#5f7556',tint:'#a9aa7e',alpha:.49},m04:{tiles:['#b2ae9d','#b9b5a4','#aba99b','#c0baaa'],joint:'#9a998f',mark:'#786b68',tint:'#90918d',alpha:.2}},material=store.get('floor-materials')?.image;
  x.fillStyle=floors[id].joint;x.fillRect(0,0,c.width,c.height);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const tx=cx*N+i,ty=cy*N+j,ox=i*T,oy=j*T;if(tx<=0||ty<=0||tx>=W-1||ty>=H-1)continue;const h=root.G.U.hash(tx,ty,seed),unit=Math.max(1,Math.round(T/16));
   const floor=floors[id];
   if(material){const qx=Math.floor(material.width/2),qy=Math.floor(material.height/2),pw=Math.floor(qx/8),ph=Math.floor(qy/8),sector=zones[id].findIndex(([zx,zy,zw,zh])=>tx>=zx&&tx<zx+zw&&ty>=zy&&ty<zy+zh),technical=sector>=0&&[1,4,5,6].includes(sector),lightFloor=(id==='m01'||id==='m04')?!technical:technical;
    for(let yy=0;yy<2;yy++)for(let xx=0;xx<2;xx++){const sx=(lightFloor?qx:0)+(((tx*2+xx)%8+8)%8)*pw,sy=qy+(((ty*2+yy)%8+8)%8)*ph;x.drawImage(material,sx,sy,pw,ph,ox+xx*T/2,oy+yy*T/2,T/2,T/2);}
    x.globalAlpha=technical?Math.min(.68,floor.alpha+.14):floor.alpha;x.fillStyle=floor.tint;x.fillRect(ox,oy,T,T);x.globalAlpha=1;
   }else{x.fillStyle=floor.tiles[Math.min(3,Math.floor(h*4))];x.fillRect(ox+1,oy+1,T-1,T-1);}
   // Sparse wear and joints remain quieter than actors and attack telegraphs.
   x.fillStyle=floor.mark;x.globalAlpha=.24;
   if(id==='m02'&&(tx+ty)%4===0){x.fillRect(ox+3*unit,oy+3*unit,unit,unit);x.fillRect(ox+T-4*unit,oy+T-4*unit,unit,unit);}
   if(id==='m03'&&h<.12){x.fillRect(ox+3*unit,oy+10*unit,4*unit,unit);x.fillRect(ox+8*unit,oy+11*unit,2*unit,unit);}
   if(id==='m04'&&h<.08)x.fillRect(ox+4*unit,oy+9*unit,5*unit,unit);
   x.globalAlpha=1;
  }
  x.fillStyle={m01:'rgba(20,13,5,.22)',m02:'rgba(5,12,15,.16)',m03:'rgba(16,19,10,.17)',m04:'rgba(15,13,10,.15)'}[id];x.fillRect(0,0,c.width,c.height);
  root.G.SuelosUmbral?.paint(x,cx,cy,N,T,fixture,seed,zones[id]);

  if(id==='m04')library.ground(x,cx,cy,N,T);
  if(id==='m03')green.ground(x,cx,cy,N,T);
  if(id==='m02')dock.pavement(x,cx,cy,N,T);
  return c;
 }
 function visibleProps(fixture,cam){const f=fixture.p1full;return [...f.decor.filter(p=>cam.sees(p.x,f.reception?p.y-p.p1.h*TS/2:p.y,Math.max(p.p1.w,p.p1.h)*TS/2+(f.reception?108:80))),...f.props.filter(p=>cam.sees(p.x,p.y,p.type==='p1-island'?260:180))];}
 const ambientTiles=new WeakMap();
 function paintAmbient(c,polygon,lamp,rgb,radius){
  c.beginPath();c.moveTo(lamp.x,lamp.y);for(const point of polygon)c.lineTo(point.x,point.y);c.closePath();c.clip();
  const glow=c.createRadialGradient(lamp.x,lamp.y,0,lamp.x,lamp.y,radius);
  glow.addColorStop(0,`rgba(${rgb},.50)`);glow.addColorStop(.42,`rgba(${rgb},.23)`);glow.addColorStop(1,`rgba(${rgb},0)`);
  c.fillStyle=glow;c.fillRect(lamp.x-radius,lamp.y-radius,radius*2,radius*2);
 }
 function ambientTile(polygon,lamp,rgb,radius){
  let tile=ambientTiles.get(polygon);
  if(tile)return tile;
  tile=document.createElement('canvas');tile.width=tile.height=radius;
  const c=tile.getContext('2d');c.scale(.5,.5);c.translate(radius-lamp.x,radius-lamp.y);
  paintAmbient(c,polygon,lamp,rgb,radius);
  ambientTiles.set(polygon,tile);return tile;
 }
 function drawAmbientLighting(ctx,cam,fixture,time=0){const id=fixture?.p1full?.id,light=root.G?.SceneDarkness;if(!configs[id]||!cam||!light)return;
  if(fixture.p1full.library)library.surface(ctx,cam,fixture.p1full,time,root.G.TrialVisuals?.mode==='16',root.G.Settings?.get('calm'));
  if(fixture.p1full.green)green.surface(ctx,cam,fixture.p1full,time,root.G.TrialVisuals?.mode==='16',root.G.Settings?.get('calm'));
  if(fixture.p1full.dock)dock.surface(ctx,cam,fixture.p1full,time,root.G.TrialVisuals?.mode==='16',root.G.Settings?.get('calm'));
  if(fixture.p1full.reception)reception.surface(ctx,cam,fixture.p1full,time,root.G);
  // Roof cutaway behind actors keeps targets and combat warnings visible.
  if(fixture.p1full.dock&&cam.sees(1056,804,500))dock.canopy(ctx,root.G?.Game?.player,fixture.p1full);
  const colors={m01:'255,205,112',m02:'169,221,229',m03:'221,218,149',m04:'255,224,164'},radius=160;
  for(const source of light.ambientLights(fixture,cam)){
   const lamp=reception?.district(fixture.p1full)?.sources.get(source)||source;
   const polygon=light.lampPolygon(fixture,lamp,radius);
   const rgb=lamp.rgb || (id==='m02'&&Math.floor(lamp.x/192)%3!==0?'245,185,104':colors[id]);
   ctx.save();if(lamp.phase!==undefined)ctx.globalAlpha=.63*reception.intensity(time,lamp.phase,root.G.Settings?.get('calm'));
   ctx.globalCompositeOperation='screen';ctx.imageSmoothingEnabled=true;
   if(fixture.staticNavigation&&fixture.p1full.lights?.includes(source))
    ctx.drawImage(ambientTile(polygon,lamp,rgb,radius),lamp.x-radius,lamp.y-radius,radius*2,radius*2);
   else paintAmbient(ctx,polygon,lamp,rgb,radius);
   ctx.restore();
  }
 }
 function drawAtmosphere(ctx,cam,time,fixture){const id=fixture?.p1full?.id;if(!configs[id]||!cam)return;
  if(fixture.p1full.dock){

   dock.rain(ctx,cam,fixture.p1full,time,root.G?.TrialVisuals?.mode==='16',root.G?.Settings?.get('calm'));
   return;
  }
  const left=cam.left(),top=cam.top(),size=256,t=(id==='m01'||id==='m03'||id==='m04')&&root.G?.Settings?.get('calm')?0:Number.isFinite(time)?time:0;
  // Dust in dry air, cold condensation, drifting pollen and falling paper flecks.
  const [color,drift,fall,rate]={
   m01:['#ffe7a1',12,-5,7],m02:['#a7e4f8',5,21,7],
   m03:['#deed86',27,-6,8],m04:['#f6e4c1',16,9,6]
  }[id];
  ctx.save();ctx.fillStyle=color;
  for(let gy=Math.floor(top/size)-1;gy<=Math.floor((top+cam.h)/size)+1;gy++)for(let gx=Math.floor(left/size)-1;gx<=Math.floor((left+cam.w)/size)+1;gx++){
   const next=rng((Math.imul(gx,73856093)^Math.imul(gy,19349663)^((ids.indexOf(id)+1)*83492791))>>>0);
   for(let i=0;i<rate;i++){
    const phase=next()*6.28,sway=Math.sin(t*.85+phase);
    const x=gx*size+next()*size+drift*sway;
    const h=((next()*size+t*fall*(.65+next()*.8))%size+size)%size,y=gy*size+h;
    if(x<left||x>left+cam.w||y<top||y>top+cam.h)continue;
    ctx.globalAlpha=(.54+.26*Math.sin(phase*2+t*1.7))*Math.min(1,h/18,(size-h)/18);
    const width=id==='m04'?2+Math.round(2*Math.abs(sway)):i%2+1;
    const height=id==='m02'?3:i%2+1;
    ctx.fillRect(Math.round(x),Math.round(y),width,height);
   }
  }ctx.restore();
 }
 function playerOcclusion(p,player){
  if(!player||!p.spec||!['p1-island','p1-object'].includes(p.type)||player.y>=p.y)return 1;
  const [w,h]=p.spec.dibujoUnidades,[ax,ay]=p.spec.anclajePx,[,,sw,sh]=p.spec.rectPx,X=p.x-ax/sw*w,Y=p.y-ay/sh*h;
  return player.x+20>X&&player.x-20<X+w&&player.y+4>Y&&player.y-54<Y+h ? .16 : 1;
 }
 function drawProp(ctx,p,fixture,player){const id=fixture.p1full.id;ctx.save();ctx.imageSmoothingEnabled=false;
  if(p.shelf){
   const [w,h]=p.spec.dibujoUnidades;
   green.cut(ctx,p.x-w/2,p.y-h,w,h,player,root.G?.EnemyMgr?.all?.());
   library.shelf(ctx,p);ctx.restore();return;
  }
  if(p.bed){
   const [w,h]=p.spec.dibujoUnidades;
   green.cut(ctx,p.x-w/2,p.y-h,w,h,player,root.G?.EnemyMgr?.all?.());
   green.bed(ctx,p,1);ctx.restore();return;
  }
  if(p.dock){dock.drawUnit(ctx,p,playerOcclusion(p,player));ctx.restore();return;}
  if(p.type==='p1-object'||p.type==='p1-island'){const [sx,sy,sw,sh]=p.spec.rectPx,[w,h]=p.spec.dibujoUnidades,[ax,ay]=p.spec.anclajePx,source=p.office?reception.officeAtlas:store.get(p.type==='p1-island'?'islands-'+id:id)?.image,im=p.reception?reception.furniture(source):source,X=p.x-ax/sw*w,Y=p.y-ay/sh*h;
   const scale=im===source?1:.5;
   const opacity=playerOcclusion(p,player),behind=opacity<1;
   if(im&&behind){ctx.save();ctx.beginPath();ctx.rect(X,Y,w,h);ctx.rect(player.x-20,player.y-54,40,58);ctx.clip('evenodd');ctx.drawImage(im,sx*scale,sy*scale,sw*scale,sh*scale,X,Y,w,h);ctx.restore();ctx.save();ctx.beginPath();ctx.rect(player.x-20,player.y-54,40,58);ctx.clip();ctx.globalAlpha=opacity;ctx.drawImage(im,sx*scale,sy*scale,sw*scale,sh*scale,X,Y,w,h);ctx.restore();}
   else if(im)ctx.drawImage(im,sx*scale,sy*scale,sw*scale,sh*scale,X,Y,w,h);
   if(p.office&&!behind)reception.finishOffice(ctx,p);
   if(id==='m03'&&p.piece.startsWith('jardinera_'))root.G.Umbral?.leaves(ctx,X,Y,w,h);
  }
  else{const b=reception?.district(fixture.p1full)?.faces.get(p.p1)||p.p1,X=b.x*TS,Y=b.y*TS,W=b.w*TS,D=b.h*TS,H=52;const behind=player&&player.x>X-16&&player.x<X+W+16&&player.y>Y-(b.paper?106:H)-25&&player.y<Y+D+8;if(behind)ctx.globalAlpha=.22;
   const horizontal=b.w>=b.h;
   ctx.fillStyle='#0004';ctx.beginPath();if(horizontal)ctx.ellipse(X+W/2,Y+D+2,Math.max(12,W/2),4,0,0,Math.PI*2);else ctx.ellipse(X+W/2+3,Y+D/2,8,Math.max(12,D/2),0,0,Math.PI*2);ctx.fill();
   if(id==='m04'&&(b.spine||horizontal)){
    green.cut(ctx,X,Y-48,W,D+48,player,root.G?.EnemyMgr?.all?.());
    library.wall(ctx,b);ctx.restore();return;
   }
   if(id==='m03'&&b.h===1&&b.id.startsWith('m03-aclimatacion-')){
    if(player&&player.x>X-20&&player.x<X+W+20&&player.y>Y-102&&player.y<Y+D+6)ctx.globalAlpha=.2;
    green.cut(ctx,X,Y-68,W,100,player,root.G?.EnemyMgr?.all?.());
    green.glass(ctx,b,fixture.p1full.green[0].clock||0);ctx.restore();return;
   }
   if(b.id==='m02-inspeccion-0-servicio'){
    dock.drawUnit(ctx,{dock:'rail',x:X+16,y:Y+D,spec:{dibujoUnidades:[32,D+24]},beacon:fixture.p1full.railLight},behind ? .2:1);
    ctx.restore();return;
   }
   if(b.paper){reception.wall(ctx,b);ctx.restore();return;}
   const atlas=store.get('fidelity-walls'),art=atlas?.catalog.piezas.find(piece=>piece.id===id);
   if(art&&atlas.image&&atlas.lateral){const [sx,sy,sw,sh]=art.rectPx;
    if(horizontal){const count=Math.max(1,Math.ceil(W/196)),ww=W/count,hh=ww*sh/sw;for(let n=0;n<count;n++)ctx.drawImage(atlas.image,sx,sy,sw,sh,X+n*ww,Y+D-hh,ww,hh);}
    else{const [lx,ly,lw,lh]=art.rectLateralPx,count=Math.max(1,Math.ceil(D/160)),length=D/count;for(let n=0;n<count;n++)ctx.drawImage(atlas.lateral,lx,ly,lw,lh,X,Y+n*length,W,length);}
   }
  }
  ctx.restore();
  if (p.type === 'p1-wall' && fixture.p1full.leaks) {
   for (const leak of fixture.p1full.leaks) {
    if (leak.wall === p.p1) root.G.SceneDarsenaWater.drawPipe(ctx, leak);
   }
  }
 }
 return{ids,configs,mapFor,forGame,generate,blocked,collide,move,playerOcclusion,preload,active,paintChunk,visibleProps,drawProp,drawAtmosphere,drawAmbientLighting};
});
