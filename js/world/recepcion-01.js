/* Recepción 01. Layout in 32-unit cells, independent material and light clocks. */
(function(root,make){
 const api=make();
 if(root.G)root.G.Reception01=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,()=>{
 'use strict';
 const {sin,cos,floor}=Math;
 const noise=n=>{const v=sin(n*17.184+9.217)*3761.119;return v-floor(v)};
 function layout(f,wall,island,catalog,addBox){
  const lamps=f.reception=[];
  function panel(x,y,w,light){
   const start=f.lights.length;
   wall('m01-recepcion-0-'+x+'-'+y,x,y,w,1);
   f.lights.length=start;
   const b=f.blocks[f.blocks.length-1];b.paper=true;
   if(light){
    const lamp={x:light*32,y:(y+1)*32+4,phase:1+lamps.length};
    b.lamp=lamp;f.lights.push(lamp);lamps.push(lamp);
   }
  }
  panel(12,14,15,24);panel(34,14,14,37);
  panel(12,23,15,25);panel(34,23,14,36);
  panel(12,31,10,20);panel(26,31,2,27);panel(33,31,2,34);panel(39,31,9,41);
  panel(12,41,15,23);panel(34,41,14,37);
  // Keep the middle service bay open for the counter.
  island(1,17,38);
  function prop(piece,x,y,k){
   const src=catalog.piezas.find(p=>p.id===piece);
   const boxes=src.huellaSugerida.cajasXYWH.map(b=>b.map(z=>z*k));
   const spec={...src,dibujoUnidades:src.dibujoUnidades.map(z=>z*k),huellaSugerida:{...src.huellaSugerida,cajasXYWH:boxes}};
   const p={type:'p1-object',piece,spec,x:(x+.5)*32,y:(y+.5)*32,r:0,solid:false,reception:true};
   f.props.push(p);
   for(const [dx,dy,w,h] of boxes)addBox(f,{x:p.x+dx,y:p.y+dy,w,h,owner:p});
  }
  prop('mostrador_recepcion',30,36,2.25);
  prop('archivadores_dobles',35,24.9,1.65);
  prop('archivadores_dobles',37.45,24.9,1.38);
  prop('sillas_par',24.5,24.9,1.68);
  prop('sillas_par',21.4,24.9,1.4);
  prop('escritorio_monitor',19,16.5,1.55);
  prop('pilar',40,25,1.2);
  prop('archivadores_dobles',41,34,1.6);
  prop('sillas_par',40,37,1.5);
  prop('escritorio_monitor',44,15.8,1.45);
  prop('pilar',20,25,1.3);
  prop('consola_tecnica',16,24,1.35);
  prop('tabique_bajo_l',39,16,1.65);
 }
 // Offices occupy the unassigned connector, not one of the eight districts.
 // The cubicle backs, worktops and chairs form a single continuous solid plinth.
 function offices(f,wall,addBox){
  const lamps=f.office=[];
  function light(x,y){
   const l={x,y,phase:11+lamps.length};
   lamps.push(l);f.lights.push(l);return l;
  }
  function partition(x,y,w,h,lamp){
   const count=f.lights.length;
   wall('m01-red-'+x+'-'+y,x,y,w,h);
   f.lights.length=count;
   const b=f.blocks[f.blocks.length-1];
   b.paper=true;b.jamb=w===1;
   if(lamp)b.lamp=light(lamp*32,(y+h)*32+4);
  }
  for(const y of [12,42]){
   partition(48,y,7,1,53);partition(60,y,7,1,62);
  }
  // Recessed jambs at opposite ends of the two service doors.
  partition(54,13,1,2);partition(60,13,1,2);
  partition(54,41,1,1.0);partition(60,41,1,1.0);
  partition(62,22,5,1,63.5);partition(62,20,1,2);
  partition(51,33,2,1,52);partition(52,34,1,3);
  partition(66,33,1,1);partition(66,31,1,2);
  function moduleAt(kind,x,y,w,h,frame,over=0){
   const [sx,sy,sw,sh]=frame;
   const spec={rectPx:[sx,sy,sw,sh],anclajePx:[sw/2,sh],dibujoUnidades:[w,h+over],
    huellaPropuesta:{cajasXYWH:[[-w/2,-h,w,h]]}};
   const p={type:'p1-object',piece:'red-'+kind,office:kind,spec,x:x+w/2,y:y+h,r:0,solid:false};
   f.props.push(p);addBox(f,{x,y,w,h,owner:p});return p;
  }
  for(const [x,y,offset] of [[52,19,0],[56,32,1]]){
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    const v=(i+2*j+offset)%4;
    const p=moduleAt('desk',x*32+i*112,y*32+j*96,112,96,[v*112,0,112,112],16);
    p.crt=v===0||v===3;p.side=i;p.front=j;
    p.light={x:p.x+(p.crt?-12:18),y:p.y-72,phase:24+offset*4+i+j*2};
   }
  }
  moduleAt('copy',63.4*32,24*32,58,32,[0,112,58,82],50);
  moduleAt('files',51*32,14*32,82,29,[58,112,82,88],59);
  moduleAt('bench',61*32,14*32,78,26,[140,112,78,52],26);
  moduleAt('plant',51.25*32,36*32,22,18,[218,112,30,68],33);
 }
 let officeAtlas;
 function loadOffice(){
  return new Promise((resolve,reject)=>{
   const im=new Image(),timer=setTimeout(()=>reject(Error('Tiempo de carga de Oficinas')),12000);
   im.onload=()=>{clearTimeout(timer);if(im.width!==448||im.height!==208)return reject(Error('Atlas de Oficinas incompatible'));officeAtlas=im;resolve()};
   im.onerror=()=>{clearTimeout(timer);reject(Error('No se pudo cargar Red de Oficinas'))};
   im.src='assets/scenarios/m01-p1/red-oficinas.png';
  });
 }
 function jamb(c,b){
  const x=b.x*32,y=b.y*32,h=b.h*32;
  rect(c,x,y-40,32,h+40,'#191714');
  rect(c,x+3,y-37,25,h+35,'#55432a');
  rect(c,x+6,y-37,17,h-2,'#302d23');
  for(let a=0;a<h-2;a+=16){
   rect(c,x+7,y-36+a,16,13,'#514a39');rect(c,x+6,y-36+a,16,1,'#928369');
  }
  rect(c,x+3,y-37,2,h+31,'#b39764');rect(c,x+25,y-38,3,h+32,'#2a2219');
  rect(c,x+4,y+h-37,23,4,'#8d7953');rect(c,x+4,y+h-11,23,6,'#30251b');
  rect(c,x+12,y+h-31,7,18,'#201b12');rect(c,x+14,y+h-29,3,14,'#ffc568');
 }
 function finishOffice(c,p){
  if(!p.light)return;
  const a=p.light.power??.9,x=p.light.x,y=p.light.y;
  c.save();c.globalAlpha=.42*a;
  halo(c,x,y,p.crt?22:32,p.crt?'rgba(129,230,203,.76)':'rgba(255,178,59,.9)');
  c.globalAlpha=.7*a;
  if(p.crt)rect(c,x-6,y-1,10,1,'#d3ffdf');
  else rect(c,x-6,y,12,2,'#ffe5ab');
  c.restore();
 }



 function intensity(t,p,calm=false){
  const dip=Math.max(0,sin(t*(2.13+.07*p)+p*2.8))**32;
  return calm ? .91 : .93+.035*sin(t*3.6+p)-dip*(.23+.09*cos(t*15+p));
 }
 const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 function halo(c,x,y,r,from){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,from);g.addColorStop(1,'rgba(255,187,72,0)');
  rect(c,x-r,y-r,r*2,r*2,g);
 }
 // Baked once per ground chunk. All joints line up across the 16/32 px modes.
 // Render-only state. Keep the seeded rooms, light origins and collision grid immutable.
 const districts=new WeakMap();
 const district=f=>districts.get(f);
 // Relative dye, joint contrast, enamel, floor trim. Last entry is circulation.
 const finishes=[
  [0,0,0,0,'#b39547'],[9,6,2,-4,'#c29459'],[0,0,0,0,'#b39547'],
  [-7,-4,-8,4,'#b9ad74'],[-10,0,10,-6,'#799894'],[9,0,-4,-6,'#cd8f52'],
  [-8,4,14,-4,'#83bdb3'],[12,10,6,2,'#d1be8a'],[-2,0,4,-3,'#928667']
 ].map(([r,g,b,contrast,trim],id)=>({id,r,g,b,contrast,trim}));
 function profile(s,x,y){
  if(x>=48&&x<67&&y>=12&&y<43)return finishes[2];
  for(const z of s.zones)if(x>=z.x&&x<z.end&&y>=z.y&&y<z.bottom)return z.finish;
  return finishes[8];
 }
 function prepare(f,areas){
  const zones=areas.map(([x,y,w,h],i)=>({x,y,end:x+w,bottom:y+h,finish:finishes[i]}));
  const faces=new WeakMap(),nearest=new WeakMap(),sources=new WeakMap();
  const lamps=f.lights.map(l=>{
   const art=l.phase===undefined?{x:l.x,y:l.y,phase:3+(floor(l.x/16)*7+floor(l.y/32)*11)%29,extended:true,portable:l.y%32!==4}:l;
   sources.set(l,art);return art;
  });
  const s={zones,faces,nearest,lamps,sources};
  districts.set(f,s);
  for(const b of f.blocks){
   if(b.paper){faces.set(b,b);continue}
   const finish=profile(s,b.x+b.w/2,b.y+.5);
   const tubes=lamps.filter(l=>l.y===(b.y+1)*32+4&&l.x>b.x*32&&l.x<(b.x+b.w)*32);
   faces.set(b,{...b,paper:true,jamb:b.w===1,finish,tubes});
  }
  for(const p of f.props){
   let best=Infinity;
   for(const l of p.office?f.office:p.reception?f.reception:lamps){
    const distance=(l.x-p.x)**2+(l.y-p.y)**2;
    if(distance<best){nearest.set(p,l);best=distance}
   }
  }
 }
 function trim(c,x,y,w,f){
  const k=f.id,u=x+((x/32+y+106)%3===0?w-76:20);
  rect(c,x+12,y+74,w-24,4,'#251e18');
  rect(c,x+12,y+75,w-24,2,f.trim);
  if(w<100)return;
  if(k===1||k===2||k===7){
   // Glazed directory with uneven index cards.
   rect(c,u,y+30,54,35,'#2b241b');rect(c,u+2,y+32,50,30,'#746752');
   rect(c,u+4,y+34,46,26,'#29332e');
   for(let i=0;i<3;i++){
    rect(c,u+7+i*14,y+37+i%2*3,11,17-i*2,i===1?f.trim:'#b7a882');
    for(let j=0;j<3;j++)rect(c,u+9+i*14,y+40+i%2*3+j*3,7-j,1,'#615540');
   }
   rect(c,u+5,y+35,43,4,'#dcf9ef29');
  }else if(k===5||k===4||k===6){
   rect(c,u,y+36,42,28,'#26241d');rect(c,u+2,y+38,38,23,'#534e3e');
   for(let i=0;i<5;i++)rect(c,u+4,y+40+i*4,25,2,'#191c18');
   rect(c,u+33,y+41,4,5,f.trim);
   if(k===6)rect(c,u+33,y+48,4,5,'#adedd6');
   if(k===5)for(let i=0;i<5;i++)rect(c,u+7*i,y+76,4,6,f.trim);
  }else{
   rect(c,u,y+44,31,16,'#302d22');
   for(let i=0;i<(k===3?3:2);i++)rect(c,u+5+i*8,y+47,4,10,f.trim);
  }
 }


 function tiles(c,cx,cy,n,T,f){
  const x0=cx*n,y0=cy*n;
  const scene=district(f);
  c.save();c.globalAlpha=1;
  const u=T/32;
  for(let y=y0;y<y0+n;y++)for(let x=x0;x<x0+n;x++){
   const m=scene?profile(scene,x,y):finishes[0],z=scene?.zones[m.id];
   // Ease the dye out over four tiles, keeping identical grout and noise at chunk edges.
   const blend=z?Math.max(0,Math.min(1,(x-z.x)/4,(z.end-1-x)/4,(y-z.y)/4,(z.bottom-1-y)/4)):0;
   const channel=k=>Math.round(finishes[8][k]*(1-blend)+m[k]*blend);
   const r=channel('r'),g=channel('g'),blue=channel('b'),contrast=channel('contrast');
   const X=(x-x0)*T,Y=(y-y0)*T;
   rect(c,X,Y,T,T,'#3a3930');
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    const a=X+i*T/2,b=Y+j*T/2,k=x*793+y*41+j*4+i,wear=sin((x*2+i)*.54+(y*2+j)*.37)*8+cos(x*.3-y*.71)*6,
     v=floor(noise(k)*18+wear)+(i===j?93-contrast:133+contrast);
    rect(c,a,b,T/2-.6,T/2-.6,'rgb('+(v+r)+','+(v+1+g)+','+(v-17+blue)+')');
    rect(c,a,b,T/2-1,1,'rgba(255,241,188,.12)');
    for(let l=0;l<(T===16?2:5);l++)rect(c,a+floor(noise(k+l*9)*12*u),b+floor(noise(k-l*7)*15*u),(1+l%4)*u,u,l%3?'rgba(39,36,27,.14)':'rgba(252,244,220,.17)');
    if(noise(k*17)<.04)for(let l=0;l<5;l++)rect(c,a+(5+l+floor(noise(l)*3))*u,b+l*2*u,u,2*u,'#47453b');
   }
   if(noise(x*13+y*17)>.69){
    const z=x*91+y*73;
    for(let l=0;l<15;l++){
     const r=l*2,dx=4+floor(noise(z+l)*7+sin(l*.63)*3);
     rect(c,X+dx*u,Y+r*u,(6+floor(noise(z-l)*11))*u,2*u,'rgba(23,32,27,.16)');
    }
   }
   if(z&&m.id>0&&y>z.y+1&&y<z.bottom-2&&(x===z.x+3||x===z.end-4)){
    const a=X+(x===z.x+3?0:T-3*u);
    rect(c,a,Y,2*u,T,m.trim);
    if((y-z.y)%4===0)rect(c,a,Y,3*u,4*u,'#494839');
   }
   // Interrupt the inlay at doors. Keep the fighting lane free of prop-like decals.
   if(z&&m.id>0&&y>=z.y+3&&y<z.bottom-3){
    const d=Math.min(x-z.x,z.end-1-x),row=y-z.y;
    if(d===4&&row%5===0&&(m.id===4||m.id===6)){
     rect(c,X+2*u,Y+5*u,28*u,18*u,'#383a32');
     for(let i=0;i<6;i++)rect(c,X+(4+4*i)*u,Y+7*u,u,14*u,m.trim);
    }
    if((row===4||y===z.bottom-5)&&d>=3&&d<(m.id===7?14:9)){
     rect(c,X,Y+4*u,T,2*u,m.trim);
     if(m.id===5)for(let i=0;i<4;i++)rect(c,X+i*8*u,Y+7*u,4*u,4*u,m.trim);
     if(m.id===7||m.id===1)rect(c,X,Y+9*u,T,u,m.trim);
    }
   }
   if((x===27||x===33)&&(y===26||y===30)){
    const a=X+(x===27?0:T-3*u),b=Y+(y===26?0:T-3*u);
    rect(c,a,Y,3*u,T,'#b39547');rect(c,X,b,T,3*u,'#b39547');
   }
   if(((x===27||x===33)&&y===29)||((x===54||x===60)&&y===28)||(x===57&&(y===26||y===30))){
    rect(c,X,Y+5*u,T,16*u,'#6b6452');rect(c,X+u,Y+6*u,30*u,14*u,'#232523');
    for(let l=0;l<8;l++)rect(c,X+(2+l*4)*u,Y+7*u,u,12*u,'#706b55');
   }
  }
  c.restore();
 }
 // Stained wallpaper and flaking plaster. Cache by width and stain pattern.
 const skins=new Map();
 function paper(c,w,k){
  rect(c,0,0,w,106,'#17160f');
  const g=c.createLinearGradient(0,0,0,106);
  ['#1d1912','#74522b','#977039','#89602e','#503722','#281f19'].forEach((v,i)=>g.addColorStop(i/5,v));
  rect(c,3,5,w-6,96,g);
  for(let x=4;x<w-6;x+=12){
   rect(c,x,10,1,67,'#24170e3b');
   for(let y=15;y<73;y+=16){
    const u=x+5+(y%32===15?0:3);
    for(let j=-3;j<=3;j++)rect(c,u-Math.abs(j)*.65,y+j*1.5,2+Math.abs(j),1.6,'#362b1745');
   }
  }
  for(let i=0;i<w*2;i++){
   const x=3+floor(noise(k+i*7)*(w-8)),y=9+floor(noise(i*17+k)*66);
   rect(c,x,y,1+i%3,1,i%2?'#efc16f40':'#100b0844');
   if(i%27===0){
    const top=i%2===0;
    for(let j=0;j<11;j++){
     const h=floor(noise(i+j)*8)+1,xx=x+floor(noise(j)*10)-5,yy=top?9:76-h;
     rect(c,xx,yy,2,h*1.35,'#35261a99');rect(c,xx,yy,1,h,'#af9b73a1');
    }
   }
  }
  for(let x=4;x<w-4;x+=36){
   rect(c,x,79,Math.min(34,w-x-3),19,'#36271c');rect(c,x+3,80,Math.min(29,w-x-4),1,'#785338');
   rect(c,x,7,2,69,'#231e1533');rect(c,x,9,1,noise(x)*47,'#2d21174d');
  }
  for(const [y,h,v] of [[1,6,'#494332'],[2,1,'#968365'],[7,3,'#28241b'],[76,4,'#241d14'],[76,1,'#9c7f51'],[98,6,'#211d15'],[99,1,'#795938']])rect(c,1,y,w-2,h,v);
  for(const x of [2,w-10]){
   rect(c,x,1,8,102,'#4b402e');rect(c,x+1,2,1,99,'#aa9164');rect(c,x+6,5,2,96,'#1d1913');
   for(const y of [4,77,94])rect(c,x,y,8,3,'#241f17');
  }
 }
 function wall(c,b){
  if(b.jamb)return jamb(c,b);
  const x=b.x*32,y=(b.y+1)*32-106,w=b.w*32,k=b.x%3,key=w*4+k;
  if(atlas){
   const sx=(b.x*11+b.y*17)%(513-w);
   c.drawImage(atlas,sx,(b.y+floor(b.x/10))%2*106,w,106,x,y,w,106);
   for(const side of [0,1]){
    const u=side?x+w-13:x;
    rect(c,u,y,13,106,'#211e18');rect(c,u+2,y+3,9,99,'#514332');
    rect(c,u+3,y+4,2,93,'#97805b');rect(c,u+9,y+4,2,95,'#332819');
    for(const j of [1,74,94]){rect(c,u,y+j,13,6,'#211a12');rect(c,u+1,y+j,11,2,'#ad9362')}
   }
   if(b.y===23&&b.x===12){
    const u=23*32,v=y+17;
    rect(c,u-4,v-4,56,48,'#2f271a');rect(c,u-2,v-2,52,44,'#887657');
    rect(c,u,v,48,40,'#162525');rect(c,u+3,v+4,42,30,'#263533');
    rect(c,u+5,v+21,37,11,'#574629');rect(c,u+11,v+9,14,11,'#111b19');
    rect(c,u+13,v+11,10,6,'#b3ceb1');rect(c,u+28,v+3,3,33,'#191a13');
    rect(c,u+1,v+2,46,2,'#967d53');rect(c,u+4,v+6,39,3,'#bbd2c22b');
   }
  }else if(typeof document!=='undefined'){
   if(!skins.has(key)){
    const im=document.createElement('canvas');im.width=w;im.height=106;
    paper(im.getContext('2d'),w,k);skins.set(key,im);
   }
   c.drawImage(skins.get(key),x,y);
  }else{c.save();c.translate(x,y);paper(c,w,k);c.restore()}
  // Numbered enamel on the west wing identifies the same crossing on return.
  if(b.y===23&&b.x===12){
   const u=26*32,v=y+42;
   rect(c,u-5,v-5,30,25,'#201e17');rect(c,u-4,v-4,28,23,'#51452c');
   for(const [a,d,w,h] of [[0,0,9,3],[0,0,3,15],[6,0,3,15],[0,12,9,3],[12,2,6,3],[15,0,3,15],[12,12,9,3]])
    rect(c,u+a,v+d,w,h,'#efcf8c');
  }
  if(b.finish)trim(c,x,y,w,b.finish);
  for(const lamp of b.tubes||(b.lamp?[b.lamp]:[]))tube(c,x,y,w,lamp,b.y);
 }
 function tube(c,x,y,w,lamp,row){
  const X=lamp.x,Y=y+22,L=Math.min(row===23?45:58,w-25,2*(x+w-X)-10),a=c.globalAlpha;
  c.save();c.beginPath();c.rect(x,y,w,106);c.clip();
  rect(c,X-L/2-4,Y-5,L+8,12,'#17140e');
  rect(c,X-L/2-2,Y-4,L+4,2,'#a99d7e');
  c.globalAlpha=a*(lamp.power??.9);
  halo(c,X,Y,76,'rgba(255,183,65,.61)');halo(c,X,Y+16,50,'rgba(255,198,90,.31)');
  rect(c,X-L/2,Y-1,L,5,'#ffc04b');rect(c,X-L/2+2,Y,L-4,3,'#fff8bd');
  for(const side of [-1,1])rect(c,X+side*(L/2-3),Y-2,2,7,'#493620');
  c.restore();
 }
 // Atlas coordinates are independent of the collision grid. Each reflection
 // stops at the nearest solid edge, including the feet of the counter.
 let atlas,loading;
 const patches=new WeakMap();
 function load(){
  if(loading)return loading;
  loading=new Promise(resolve=>{
   const im=new Image(),timer=setTimeout(()=>resolve(false),6000);
   im.onload=()=>{clearTimeout(timer);if(im.width===512&&im.height===480)atlas=im;resolve(!!atlas)};
   im.onerror=()=>{clearTimeout(timer);resolve(false)};
   im.src='assets/scenarios/m01-p1/materiales-recepcion.png';
  });
  return loading;
 }
 function wet(l,f){
  if(patches.has(l))return patches.get(l);
  const y=l.y,w=l.portable?52:l.phase===2?38:76,x=l.x-w/2;
  let h=l.portable?62:l.extended?140:Math.min(42*32-y,140);
  for(const b of f.boxes)if(b.x<x+w&&b.x+b.w>x&&b.y+b.h>y)h=Math.min(h,b.y-y-1);
  const patch=h<32?null:{x,y,w,h:floor(h)};
  patches.set(l,patch);return patch;
 }
 function vapor(t,p,i){
  const a=t*(i ? .34 : .48)+p+i*2.7;
  return {x:13*sin(a)+6*cos(.73*a+p),y:5*sin(a*1.13)+2*cos(p+t*.51),
   alpha:(i ? .53 : .65)+.08*sin(.86*a)+.05*cos(t*.37+p),width:1+.054*sin(a*.82+p)};
 }
 function mist(c,b,time,calm,low){
  if(!atlas)return false;
  c.save();
  for(let i=0;i<(low?2:3);i++){
   const v=vapor(calm?0:time,b.phase,i),w=b.rx*(i===2?2.74:2.47)*v.width,h=b.ry*(i===1?2.05:1.47);
   c.globalAlpha=v.alpha*(i===2 ? .38 : 1);
   c.drawImage(atlas,i%2*256,212,256,128,b.x+v.x-w/2,b.y+v.y-h/2+(i===2?14:0),w,h);
  }
  c.restore();return true;
 }
 function surface(c,cam,f,time,G){
  const calm=!!G.Settings?.get('calm'),low=G.TrialVisuals?.mode==='16',t=calm?0:time;
  const scene=district(f);if(!scene)return;
  c.save();
  for(const l of scene.lamps){
   if(!cam.sees(l.x,l.y,240))continue;
   const p=l.phase,x=l.x,y=l.y,power=intensity(t,p,calm),patch=wet(l,f);
   l.power=power;
   if(!l.extended&&y>=42*32)continue;
   c.globalAlpha=.52*power;
   halo(c,x,y,103,'rgba(255,181,63,.54)');
   if(patch&&atlas){
    const {x:X,y:Y,w,h}=patch;
    c.globalAlpha=power*(l.portable ? .37:l.extended ? .78:1);
    c.drawImage(atlas,p%2*112,340,112,140,X,Y,w,h);
    if(!low){
     c.globalAlpha=power*(l.portable ? .09:.28+.11*sin(t*1.51+p));
     c.drawImage(atlas,(1-p%2)*112,340,112,140,X+w*.22+1.8*sin(t+p),Y,w*.56,h);
    }
   }
   if(!calm)for(let i=0;i<(low?5:12);i++){
    const v=(noise(i*3+p)+t*(.026+.016*noise(i)))%1;
    c.globalAlpha=power*sin(v*Math.PI)*(.45+.26*sin(i+t*.71));
    rect(c,floor(x-18*v+sin(i*14+p)*44+sin(t*.73+i)*8),floor(y+v*127),i%3?1:2,2,'#ffefb3');
   }
  }
  c.globalAlpha=1;
  if(cam.sees(976,1208,130)){
  rect(c,889,1186,174,48,'#19140f');
  if(atlas)c.drawImage(atlas,224,340,192,70,892,1188,168,44);
  }
  for(const p of f.props)if(cam.sees(p.x,p.y,p.type==='p1-island'?260:180)){
   if(p.light)p.light.power=intensity(t,p.light.phase,calm);
   if(p.type==='p1-island'){
    // Avoid rectangular shadows in the transparent parts of an assembled set.
    if(atlas){
     c.globalAlpha=.36;
     for(const [x,y,w,h] of p.spec.huellaPropuesta.cajasXYWH)
      c.drawImage(atlas,336,412,112,68,p.x+x-6,p.y+y+h-12,w+12,22);
    }
    continue;
   }
   const w=p.spec.dibujoUnidades[0]*.46,h=p.spec.dibujoUnidades[1]*.28;
   const l=scene.nearest.get(p);
   const d=Math.atan2(p.y-l.y,p.x-l.x),dx=cos(d)*h,dy=sin(d)*h;
   c.globalAlpha=1;
   const g=c.createLinearGradient(p.x,p.y,p.x+dx,p.y+dy);
   g.addColorStop(0,'rgba(4,7,6,.68)');g.addColorStop(1,'rgba(4,7,6,0)');
   c.beginPath();c.moveTo(p.x-w,p.y-3);c.lineTo(p.x+w,p.y-3);
   c.lineTo(p.x+w+dx,p.y+dy);c.lineTo(p.x-w+dx,p.y+dy);c.closePath();c.fillStyle=g;c.fill();
   if(atlas)c.drawImage(atlas,336,412,112,68,p.x-w*1.44,p.y-17,2.88*w,34);
  }
  c.restore();
 }
 // Grade only the furniture sprites used in this district. No readback or per-frame filters.
 const graded=new WeakMap();
 function furniture(im){
  if(!im||typeof document==='undefined')return im;
  if(!graded.has(im)){
   const a=document.createElement('canvas');a.width=im.width/2;a.height=im.height/2;
   const g=a.getContext('2d');g.drawImage(im,0,0,a.width,a.height);
   g.globalCompositeOperation='source-atop';rect(g,0,0,a.width,a.height,'rgba(15,26,24,.29)');
   graded.set(im,a);
  }
  return graded.get(im);
 }
 return {district,prepare,profile,offices,loadOffice,finishOffice,get officeAtlas(){return officeAtlas},layout,intensity,tiles,wall,surface,load,mist,vapor,wet,furniture};
});
