/* M03: planted beds are solid at the kerb. Only the crowns move. */
(function(root,make){
 const api=make();
 if(root.G)root.G.Acclimation=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,()=>{
 const {sin,cos,floor}=Math;
 const hash=i=>{const z=sin(i*71.3)*23533;return z-floor(z)};
 const rect=(c,x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 const sway=(t,i,calm)=>calm?0:sin(t*1.47+i)*1.15+sin(t*.73+i*.27)*.75;
 let atlas;
 function load(){
  return new Promise((resolve,reject)=>{
   const img=new Image(),timer=setTimeout(()=>reject(Error('Invernadero sin respuesta')),12000);
   img.onload=()=>{clearTimeout(timer);if(img.width!==512||img.height!==256)return reject(Error('Atlas vegetal incompatible'));atlas=img;resolve()};
   img.onerror=()=>{clearTimeout(timer);reject(Error('Falta follaje de M03'))};
   img.src='assets/scenarios/m03-p1/foliage.png';
  });
 }
 function layout(f,addBox,place){
  f.green=[];
  // Footprint in tiles, dominant plant, offset of the grow light.
  for(const [x,y,w,h,kind,offset] of [
   [28,20.5,6,1.5,3,.72],[26.5,24.5,7,2.5,1,.32],[27.5,36,7,3,2,.47],
   [19.5,27,4.5,4,4,0],[36.5,29,5,4,3,.26],[37,21,4,4,5,0],
   [20,34,4,3.5,6,.7],[37,36,4.5,3,0,0]
  ]){
   const W=w*32,H=h*32,B=H+56;
   const boxes=[[-W/2+10,-H,W-20,H],[-W/2,-H+10,10,H-20],[W/2-10,-H+10,10,H-20]];
   const spec={rectPx:[0,0,W,B],anclajePx:[W/2,B],dibujoUnidades:[W,B],huellaPropuesta:{cajasXYWH:boxes}};
   const p={type:'p1-island',piece:'bancal-'+kind,bed:true,kind,spec,x:x*32+W/2,y:y*32+H,r:0,solid:false};
   for(const [a,b,u,v] of boxes)addBox(f,{x:p.x+a,y:p.y+b,w:u,h:v,owner:p});
   if(offset){
    p.lamp={x:x*32+offset*W,y:p.y+3,rgb:'255,192,75',index:f.green.length};
    f.lights.push(p.lamp);
   }
   f.green.push(p);f.props.push(p);
  }
  // Cool glints from the glazed side rails, separate from the grow lights.
  for(const p of f.green)if(!p.lamp){
   p.glass={x:p.x,y:p.y+3,rgb:'144,206,229'};
   f.lights.push(p.glass);
  }
  for(const [id,x,y] of [['gabinete',15,22],['jardinera_corta',16,35],['pilar',44,24],['gabinete',45,34]])place(id,x,y);
 }
 function ground(c,cx,cy,n,T){
  c.save();
  const u=T/32;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const x=cx*n+i,y=cy*n+j,k=x*43+y*137;
   const box=(a,b,w,h,col)=>rect(c,i*T+a*u,j*T+b*u,w*u,h*u,col);
   const bay=x>=12&&x<48&&y>=17&&y<41;
   box(0,0,32,32,bay?(hash(k)>.66?'#384a45':'#364440'):'#142d2c79');
   if(!(x%2))box(0,0,1,32,'#061a19a3');
   if(!(y%2))box(0,0,32,1,'#061a197a');
   if(bay){
    for(let v=0;v<(T===16?5:10);v++){
     const a=floor(hash(k+v)*24),b=floor(hash(k-v)*29);
     box(a,b,2+v%6,1,v%3?'#1929236e':'#bad8b541');
     if(hash(k+3*v)>.9)box(a,b,3,2,v%2?'#92a345':'#aa6e32');
    }
    if((x===27||x===33)&&(y===28||y===31)){
     box(x===27?12:0,y===28?0:29,20,3,'#cbb976');
     box(x===27?12:17,y===28?0:14,3,18,'#cbb976');
    }
   }
  }
  c.restore();
 }
 function halo(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,'#12262800');rect(c,x-r,y-r,r*2,r*2,g);
 }
 function glass(c,b,t){
  const x=b.x*32,y=b.y*32-68,w=b.w*32,a=c.globalAlpha;
  rect(c,x,y,w,100,'#0c1719');
  for(let i=0;i<w;i+=32){
   const k=i+x;
   rect(c,x+i+3,y+5,28,73,hash(k)>.55?'#24434a':'#203c42');
   rect(c,x+i+4,y+6,2,71,'#426768');
   for(let j=0;j<23;j++)rect(c,x+i+7+floor(j*.61),y+31-j,6,1,'#85cbdf28');
   rect(c,x+i+1,y+1,1,78,'#63817b');
   for(let j=0;j<12;j++){
    const v=floor(hash(j+k)*23);
    rect(c,x+i+5+v,y+7+j*5,2,4,'#80afb225');
   }
   if(hash(i+x)>.6)for(let j=0;j<6;j++)rect(c,x+i+5+floor(sin(j+t)*2),y+j*5,5,4,j%2?'#385620':'#20361a');
  }
  for(const d of [1,37,77,91]){
   rect(c,x,y+d,w,6,'#0c1718');rect(c,x,y+d,w,1,'#67817c');
  }
  for(let i=80;i<w-32;i+=192){
   c.globalAlpha=a*(.84+.08*sin(t+i+x));
   halo(c,x+i,y+48,80,'#7aceeb80');
   rect(c,x+i-19,y+39,38,4,'#b3e6ed');
  }
  c.globalAlpha=a;
 }
 const lengths=new WeakMap(),panes=new WeakMap();
 function reach(f,l){
  if(lengths.has(l))return lengths.get(l);
  let h=128;
  for(const b of f.boxes)if(l.x+38>b.x&&l.x-38<b.x+b.w&&b.y+b.h>l.y)h=Math.min(h,b.y-l.y);
  lengths.set(l,h);return h;
 }
 function surface(c,cam,f,time,low,calm){
  const t=calm?0:time;
  c.save();
  // Condensation in the clearings reflects the panes above the beds.
  for(const p of f.green)if((p.glass||p.kind===1)&&cam.sees(p.x,p.y,255)){
   const side=p.x<30*32?1:-1;
   const x=p.x+side*(p.spec.dibujoUnidades[0]/2+42);
   const y=p.y-75;
   if(!panes.has(p))panes.set(p,!f.boxes.some(b=>b.x<x+40&&b.x+b.w>x-40&&b.y<y+93&&b.y+b.h>y));
   if(!panes.get(p))continue;
   c.globalAlpha=.47;
   halo(c,x,y+42,91,'#71bbd562');
   for(let d=0;d<88;d+=low?4:2){
    if(d%31<5)continue;
    const s=x+16-d*.37+3*sin(t+d+p.kind);
    const strength=sin(d*Math.PI/88)*(.07+hash(d+p.x)*.24);
    c.globalAlpha=strength;
    rect(c,s-23,y+d,19,low?4:2,'#80b8ce');
    c.globalAlpha=strength*(.38+hash(d+p.y));
    rect(c,s+2,y+d,14,low?4:2,'#739faf');
   }
  }
  for(const l of f.lights){
   if(!cam.sees(l.x,l.y,180))continue;
   const h=reach(f,l);if(h<15)continue;
   const warm=l.index!==undefined;
   c.globalAlpha=warm ? .35:.62;
   halo(c,l.x,l.y,Math.min(h,95),warm?'#febb48a0':'#a4e5ff95');
   for(let d=1;d<h-3;d+=low?4:2){
    const v=hash(d+l.x),a=sin(t*1.7+v*8+d*.08);
    c.globalAlpha=(warm ? .44:.63)*(1-d/h)*(.64+.32*a);
    const x=l.x-29+v*42;
    rect(c,x,l.y+d,2+v*15,1,warm?'#ffd778':'#a7e3fb');
    if(!warm&&d%37>4)for(const off of [-29,-9,11])
     rect(c,l.x+off+floor(2*a+d*.048),l.y+d,14,low?4:2,'#87d2ff55');
   }
  }
  c.globalAlpha=1;
  for(const p of f.green)if(cam.sees(p.x,p.y,250)){
   p.clock=t;p.calm=calm;
   const [w,h]=p.spec.dibujoUnidades;
   const x=p.x-w/2,y=p.y-h+56;
   rect(c,x+7,y+12,w-14,h-56,'#020c0abd');
   const g=c.createLinearGradient(p.x,p.y,p.x,p.y+24);
   g.addColorStop(0,'#020607bc');g.addColorStop(1,'#04161300');
   rect(c,x+5,p.y-1,w-10,25,g);
   for(let i=0;i<24;i++)rect(c,x+hash(i+p.x)*w,p.y+hash(p.y+i)*14,3+i%3,2,i%3?'#596b32':'#a0803b');
  }
  c.restore();
 }

 // Subtract each silhouette separately. Overlapping actors must never
 // cancel one another as they would in a single even-odd path.
 function cut(c,x,y,w,h,player,enemies){
  function mask(a){
   if(!a||a.y>=y+h||a.y+6<y||a.x<x-48||a.x>x+w+48)return;
   const r=Math.max(23,(a.r||12)+8);
   c.beginPath();c.rect(x-90,y-90,w+180,h+180);
   c.moveTo(a.x+r+6,a.y-r);
   c.ellipse(a.x,a.y-r,r+6,r+13,0,0,Math.PI*2);
   c.clip('evenodd');
  }
  mask(player);
  if(enemies)for(const e of enemies)mask(e);
 }
 function bed(c,p,alpha){
  const [w,h]=p.spec.dibujoUnidades,x=p.x-w/2,y=p.y-h,t=p.clock||0;
  c.save();c.translate(x,y);c.globalAlpha=alpha;
  const slab=(top,bottom,inset,col)=>{
   const a=inset,b=top,d=w-inset,e=bottom;
   c.beginPath();c.moveTo(a+10,b);c.lineTo(d-10,b);c.lineTo(d,b+10);c.lineTo(d,e-10);
   c.lineTo(d-10,e);c.lineTo(a+10,e);c.lineTo(a,e-10);c.lineTo(a,b+10);c.closePath();c.fillStyle=col;c.fill();
  };
  slab(54,h,0,'#080f10');slab(52,h-4,2,'#313c34');
  for(let i=14;i<w-14;i+=25){
   rect(c,i,h-23,2,18,'#111c1c');rect(c,i+2,h-20,1,14,'#515849');
  }
  slab(46,h-19,3,'#747357');slab(48,h-23,6,'#18251b');
  const plant=(i,a,b,size)=>{
   if(atlas)c.drawImage(atlas,i%4*128,floor(i/4)*128,128,128,Math.round(a-size/2),Math.round(b-size*.88),size,size);
  };
  const count=Math.max(2,Math.round(w/49)),rows=h>156?3:h>126?2:1;
  for(let j=0;j<rows;j++)for(let i=0;i<count;i++){
   const k=p.kind*7+j*5+i,dx=sway(t,k,p.calm);
   const a=47+i*(w-94)/(count-1);
   plant((k+2)%6,a+dx,rows===1?h-23:85+j*(h-108)/(rows-1),Math.min(112,h-4));
  }
  for(let i=0;i<count;i++){
   const k=i+p.kind*4;
   plant(i%2? p.kind: (k+4)%7,38+i*(w-76)/(count-1)+sway(t,k+2,p.calm),h-18,84+i%2*8);
  }
  plant(7,w*.34+sway(t,12,p.calm),h-7,51);
  if(p.glass){
   rect(c,8,h-33,w-16,16,'#152326');
   rect(c,9,h-32,w-18,2,'#759a96');
   for(let i=14;i<w-24;i+=21)rect(c,i,h-30,18,10,'#275059');
   rect(c,w/2-19,h-28,38,3,'#a3dbde');
   halo(c,w/2,h-26,34,'#77dced6c');
  }
  if(p.lamp){
   const a=floor(p.lamp.x-x),b=19;
   for(const u of [a-42,a+40]){
    rect(c,u-2,b,6,48,'#111715');rect(c,u-1,b,2,45,'#636b52');
    rect(c,u-3,b+12,8,4,'#161912');
   }
   rect(c,a-44,b,88,7,'#101410');rect(c,a-41,b+1,82,2,'#666d57');
   rect(c,a-22,b+5,44,10,'#16190d');
   c.globalAlpha=alpha*(.88+.08*sin(t*2+p.kind));
   halo(c,a,b+20,58,'#ffbb23b0');halo(c,a,b+39,48,'#e4c71c52');
   rect(c,a-18,b+10,36,4,'#ffbd30');rect(c,a-15,b+11,30,2,'#fffacc');
   c.globalAlpha=alpha;
  }
  rect(c,w-54,h-18,34,12,'#10181a');rect(c,w-53,h-17,32,10,'#928e6a');
  for(let j=0;j<9;j++)rect(c,w-51+j*3,h-15,j%3?1:2,4+floor(hash(p.kind+j)*3),'#293233');
  c.restore();
 }
 return {cut,layout,load,ground,sway,bed,surface,glass};
});
