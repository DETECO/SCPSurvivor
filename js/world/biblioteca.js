// M04. Stacks use the same physical footprints as movement and shadow casting.
(function(root,make){
 const api=make();
 if(root.G)root.G.ArchiveHall=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,()=>{
 const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const rand=i=>{const n=Math.sin(i*31.15)*43761;return n-Math.floor(n)};
 const power=(l,t,calm)=>calm ? .9:.91+.045*Math.sin(1.8*t+l.x)+.024*Math.cos(3.2*t+l.y);
 let atlas;
 function load(){
  return new Promise((resolve,reject)=>{
   const im=new Image(),timer=setTimeout(()=>reject(Error('Tiempo de carga del archivo')),10000);
   im.onload=()=>{clearTimeout(timer);if(im.width!==448||im.height!==256)return reject(Error('Atlas de archivo incompatible'));atlas=im;resolve()};
   im.onerror=()=>{clearTimeout(timer);reject(Error('Falta atlas del archivo'))};
   im.src='assets/scenarios/m04-p1/archivo.png';
  });
 }
 function layout(f,wall,addBox,place){
  const stacks=f.library=[];
  function lamp(x,y,violet){
   const l={x,y,violet,rgb:violet?'194,128,242':'255,222,184'};
   f.lights.push(l);return l;
  }
  for(const [x,y,w,k,off] of [[22,22,7,0,.54],[33,26,7,1,.29],[20,26,6,3,.67],
    [31,32,6,0,.35],[20,36,7,2,.62],[34,37,7,3,.44],[33,18,7,2,.61],[20,18,5,1,.32]]){
   const W=w*32,X=x*32,Y=y*32;
   const spec={rectPx:[k%2*224,Math.floor(k/2)*102,224,102],anclajePx:[112,102],
    dibujoUnidades:[W,102],huellaPropuesta:{cajasXYWH:[[-W/2,-32,W,32]]}};
   const p={type:'p1-island',shelf:true,piece:'archivo-'+k,spec,x:X+W/2,y:Y+32,solid:false,r:0,
    lamp:lamp(X+Math.round(W*off),Y+35,false)};
   f.props.push(p);stacks.push(p);addBox(f,{x:X,y:Y,w:W,h:32,owner:p});
  }
  for(const [x,y,h] of [[28,18,4],[32,22,5],[26,32,4],[30,36,4]]){
   wall('m04-recepcion-0-lomo-'+x,x,y,1,h);
   const b=f.blocks[f.blocks.length-1];
   b.spine=lamp(x*32+(x%4?35:-3),(y+h*.5)*32,true);
  }
  for(const [piece,x,y] of [['escritorio',23,31],['escritorio',38,30],['archivadores',15,22],
    ['estanteria_archivo',15,33],['carro_clinico',39,22],['mostrador',15,39]])place(piece,x,y);
 }
 function ground(c,cx,cy,n,T){
  c.save();const u=T/32;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=cx*n+i,y=cy*n+j,k=x*773+y*47;
   const box=(a,b,w,h,col)=>rect(c,i*T+a*u,j*T+b*u,w*u,h*u,col);
   const bay=x>=12&&x<46&&y>=13&&y<43;
   box(0,0,32,32,bay?(rand(k)>.57?'#524b57':'#494653'):'#322c40ad');
   if(x%2===0)box(0,0,1,32,'#17162092');
   if(y%2===0)box(0,0,32,1,'#16152185');
   if(!bay)continue;
   for(let h=0;h<(T===16?4:10);h++){
    const a=Math.floor(rand(k+h)*24),b=Math.floor(rand(k-h)*30);
    box(a,b,2+h%6,1,h%3?'#100e192e':'#d8c2ac29');
   }
   if((x===27||x===31)&&(y===27||y===30)){
    box(x===27?0:12,y===27?0:29,20,3,'#ccad74');
    box(x===27?0:29,y===27?0:14,3,18,'#ccad74');
   }
   const dist=Math.min(x-12,45-x,y-13,42-y);
   if(dist<3)box(0,0,32,32,['#2e24386b','#2e243844','#2e243822'][dist]);
   if(rand(k+3)>.935&&Math.abs(x-29)>2){
    if(rand(k+4)>.45)box(6,7,12,10,'#6f635d');
    box(11,10,14,10,'#2e2634');box(10,9,13,9,'#a29287');
    for(let q=0;q<3;q++)box(12,11+q*2,7-q,1,'#524b50');
   }
  }
  c.restore();
 }
 function halo(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,'#261c3500');
  rect(c,x-r,y-r,r*2,r*2,g);
 }
 function shelf(c,p){
  const [w,h]=p.spec.dibujoUnidades;
  const x=p.x-w/2,y=p.y-h,l=p.lamp;
  c.drawImage(atlas,...p.spec.rectPx,x,y,w,h);
  const shade=c.createLinearGradient(x,y+21,x,y+h);
  shade.addColorStop(0,'#09051344');shade.addColorStop(.55,'#100a1611');shade.addColorStop(1,'#08051399');
  rect(c,x,y+21,w,h-21,shade);
  rect(c,l.x-20,y+15,40,8,'#17131e');
  rect(c,l.x-19,y+14,38,2,'#82726e');
  c.globalAlpha=l.power??.9;
  const beam=c.createLinearGradient(l.x,y+23,l.x,y+110);
  beam.addColorStop(0,'#ffcf942f');beam.addColorStop(1,'#e6a77400');
  c.fillStyle=beam;c.beginPath();c.moveTo(l.x-14,y+23);c.lineTo(l.x+14,y+23);
  c.lineTo(l.x+35,y+110);c.lineTo(l.x-35,y+110);c.closePath();c.fill();
  halo(c,l.x,y+36,70,'#ffcc9169');
  rect(c,l.x-16,y+19,32,4,'#ffe3b2');rect(c,l.x-14,y+20,28,2,'#fffce4');
 }
 function wall(c,b){
  const x=b.x*32,y=b.y*32,w=b.w*32,h=b.h*32;
  if(b.spine){
   const l=b.spine;
   rect(c,x,y-47,32,h+47,'#12111b');rect(c,x+3,y-45,26,h+40,'#433746');
   rect(c,x+4,y-42,2,h+34,'#796375');
   for(let j=0;j<h+30;j+=25){
    rect(c,x+7,y-40+j,21,21,'#29212e');
    rect(c,x+7,y-40+j,20,2,'#5e5061');
    rect(c,x+12,y-34+j,10,5,'#807063');
   }
   const u=l.x<x?x+4:x+20;
   rect(c,u-2,l.y-43,12,34,'#221b29');
   c.globalAlpha=l.power??.9;halo(c,u+4,l.y-25,50,'#ca78ff88');
   rect(c,u,l.y-40,7,27,'#b476cb');rect(c,u+2,l.y-39,3,25,'#f5ccff');
   return;
  }
  const count=Math.ceil(w/64);
  for(let i=0;i<count;i++){
   const a=Math.floor(i*w/count),d=Math.floor((i+1)*w/count)-a;
   c.drawImage(atlas,((i+b.x)%7)*64,204,64,52,x+a,y-30,d,62);
  }
  for(let a=80;a<w-16;a+=192){
   rect(c,x+a-16,y-23,32,7,'#161320');rect(c,x+a-14,y-21,28,3,'#ffe4c1');
   halo(c,x+a,y-18,44,'#ffce9452');
  }
 }
 const patches=new WeakMap();
 function patch(f,l){
  if(patches.has(l))return patches.get(l);
  const side=l.violet,sign=side&&l.x%32>16?-1:1;
  const x=l.x+(side?sign*33:0),y=l.y;
  let h=side?78:114;
  for(const b of f.boxes)if(x-31<b.x+b.w&&x+31>b.x&&y<b.y+b.h)h=Math.min(h,b.y-y);
  const a=h>20?{x,y,h}:null;patches.set(l,a);return a;
 }
 function surface(c,cam,f,t,low,calm){
  if(calm)t=0;
  c.save();
  for(const p of f.library)if(cam.sees(p.x,p.y,240)){
   const w=p.spec.dibujoUnidades[0],x=p.x-w/2,y=p.y;
   c.fillStyle='#07061178';c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);
   c.lineTo(x+w+35,y+32);c.lineTo(x+32,y+32);c.closePath();c.fill();
   rect(c,x,y-3,w,9,'#08091099');
  }
  for(const l of f.lights){
   if(!cam.sees(l.x,l.y,160))continue;
   const a=power(l,t,calm),s=patch(f,l);
   if(l.violet!==undefined)l.power=a;
   if(!s)continue;
   const {x,y,h}=s,seed=l.x*.61+l.y;
   c.globalAlpha=a*.52;
   halo(c,x,y+15,Math.min(93,h),l.violet?'#bd71ff91':'#ffe4b678');
   const step=low?4:2;
   for(let i=2;i<h-4;i+=step){
    const r=rand(seed+i),v=Math.sin(i*Math.PI/h);
    const dx=Math.floor(6*Math.sin(t*.83+seed+i*.21)+8*r-4);
    const w=2+Math.floor(19*v*(.71+.27*r));
    c.globalAlpha=a*.46;
    rect(c,x+dx-w,y+i,w*2,step,'#100f1b97');
    c.globalAlpha=a*v*(l.violet ? .81:.37)*(.6+.34*Math.cos(t*1.7+i));
    rect(c,x+dx-6,y+i,3+r*10,2,l.violet?'#eaa7ff':'#ffe7ba');
    if(r>.45)rect(c,x+dx+6,y+i+1,3,1,'#fff6d9');
   }
  }
  c.restore();
 }
 return {layout,load,ground,surface,wall,shelf,power,patch};
});
