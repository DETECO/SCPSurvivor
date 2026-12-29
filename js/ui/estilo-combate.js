// Combat-only presentation. No game RNG, hitbox, rewards or additional entities.
G.CombatStyle=(()=>{
 const pool=new Map(),reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 let clock=0,remaining=0,lastPlayer,falls=new WeakMap(),saved=new WeakMap();
 function tick(dt,player){
  if(player!==lastPlayer){lastPlayer=player;clock=0;falls=new WeakMap();saved=new WeakMap();}
  inserts=0;
  if(dt>0)clock+=dt;
  remaining=[3,6,10][G.Settings.fx]||3;
 }
 function canvas(n){
  const c=document.createElement('canvas');c.width=c.height=n;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;return g;
 }
 function sticker(ctx,src,x,y,n){
  const key=-n;
  if(!pool.has(key))pool.set(key,canvas(n));
  const mask=pool.get(key);
  mask.clearRect(0,0,n,n);
  mask.drawImage(src,0,0);
  mask.globalCompositeOperation='source-in';
  mask.fillStyle='#fff0cf';mask.fillRect(0,0,n,n);
  mask.globalCompositeOperation='source-over';
  const r=n>=192?3:2;
  ctx.drawImage(mask.canvas,x-r,y);ctx.drawImage(mask.canvas,x+r,y);
  ctx.drawImage(mask.canvas,x,y-r);ctx.drawImage(mask.canvas,x,y+r);
 }
 // Two bounded atlases (32 small + 72 medium cells, ~7.24 MiB RGBA).
 // A 2px apron isolates neighbouring outlines. Recycle the least recent cell.
 const atlases=new Map();
 let inserts=0;
 function cached(ctx,actor,layer,x,y,n,key){
  let a=atlases.get(n);
  if(!a){
   a={pages:[],stride:n+4,limit:n===96?32:72,poses:new Map()};
   atlases.set(n,a);
  }
  if(a.disabled)return false;
  const {stride,poses}=a;
  let slot=poses.get(key);
  if(slot!==undefined)poses.delete(key);
  else{
   if(inserts>=6)return false;
   inserts++;
   layer.clearRect(0,0,n,n);
   if(!G.MonstruosUmbralArt.draw(layer,actor,n/2,Math.floor(n*.72)))return false;
   if(poses.size===a.limit){
    const oldest=poses.keys().next().value;
    slot=poses.get(oldest);poses.delete(oldest);
   }else{
    // Small pages avoid copying a multi-megabyte canvas when a queued
    // draw references a page that receives a new pose in the same frame.
    const i=poses.size,page=i>>3;
    if(!a.pages[page]){
     const surface=document.createElement('canvas');
     surface.width=4*stride;surface.height=2*stride;
     const g=surface.getContext('2d');
     if(!g){a.disabled=true;return false;}
     g.imageSmoothingEnabled=false;a.pages.push(g);
    }
    slot={g:a.pages[page],x:(i%4)*stride,y:((i>>2)%2)*stride};
   }
   const g=slot.g;
   g.clearRect(slot.x,slot.y,stride,stride);
   sticker(g,layer.canvas,slot.x+2,slot.y+2,n);
   g.drawImage(layer.canvas,slot.x+2,slot.y+2);
  }
  poses.set(key,slot);
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(slot.g.canvas,slot.x,slot.y,stride,stride,x-2,y-2,stride,stride);
  ctx.restore();
  return true;
 }
 function breakApart(ctx,actor,src,x,y,n,h,human){
  let f=falls.get(actor);
  if(!f){f={born:clock,side:Math.sin(actor.x*17+actor.y)<0?-1:1};falls.set(actor,f)}
  const still=reduce?.matches||G.Settings.get('calm');
  const t=still?1:Math.min(1,(clock-f.born)/.48+.13);
  const k=1-(1-t)*(1-t),arc=4*t*(1-t),side=f.side;
  const cx=n/2,foot=Math.floor(n*.72),neck=foot-Math.round(h*.69),hip=foot-Math.round(h*.36);
  const half=Math.round(h*(human?.135:.21));
  ctx.save();ctx.translate(x+cx,y+foot);
  ctx.fillStyle='#530f19';ctx.beginPath();ctx.ellipse(0,0,h*.43*k,h*.115*k,0,0,Math.PI*2);ctx.fill();
  if(!still&&remaining>0){
   remaining--;
   const count=G.Settings.fx===0?3:8;
   for(let i=0;i<count;i++){
    const angle=i*2.4+side;
    ctx.fillStyle=i%2?'#8a1424':'#b8242b';
    ctx.fillRect(Math.round(Math.cos(angle)*h*(.2+k*.49)),Math.round(Math.sin(angle)*k*9-arc*(9+i*2)),i%3+1,2);
   }
  }
  function piece(l,top,r,b,mx,my,dx,dy,spin){
   ctx.save();
   ctx.translate(mx-cx+dx*h*k,(my-foot)*(1-k)-h*(dy*arc+.035));
   ctx.rotate(spin*k);
   ctx.drawImage(src,l,top,r-l,b-top,l-mx,top-my,r-l,b-top);
   ctx.restore();
  }
  piece(0,0,n,neck,cx,neck-h*.15,side*.53,.4,side*1.9);
  piece(cx-half,neck,cx+half,hip,cx,(neck+hip)/2,0,.16,-1.4*side);
  for(const sign of [-1,1]){
   piece(sign<0?0:cx+half,neck,sign<0?cx-half:n,hip,cx+sign*half,(neck+hip)/2,sign*.33,.28,sign*1.7);
   piece(sign<0?0:cx,hip,sign<0?cx:n,n,cx+sign*half*.5,hip+h*.18,sign*.22,.12,sign*1.1);
  }
  ctx.restore();
 }
 function paint(ctx,actor,draw,height,human=false,lift=0){
  const settings=G.Settings;
  const outlined=settings?.get('sticker')===true,gore=settings?.get('gore')===true;
  if((!outlined&&!gore)||!G.MapTrial?.expanded||typeof document==='undefined')return false;
  const dead=!!actor.dead;
  if(!outlined&&!dead&&!human)return false;
  const h=Math.round(height||48),n=h<=42?96:h<=76?144:h<=128?256:384;
  const x=actor.x-n/2,y=actor.y-lift-Math.floor(n*.72);
  let layer=human&&gore?saved.get(actor):pool.get(n);
  const frozen=dead&&gore&&human&&layer?.canvas.width===n;
  if(!layer||layer.canvas.width!==n){
   layer=canvas(n);
   if(human&&gore)saved.set(actor,layer);else pool.set(n,layer);
  }
  if(outlined&&!human&&n<=144&&actor.def?.monsterId){
   const key=G.MonstruosUmbralArt?.stickerKey?.(actor);
   if(key&&cached(ctx,actor,layer,x,y,n,key))return true;
  }
  if(!frozen){
   layer.clearRect(0,0,n,n);layer.save();layer.translate(-x,-y);draw(layer);layer.restore();
  }
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(dead&&gore)breakApart(ctx,actor,layer.canvas,x,y,n,h,human);
  else{
   if(outlined)sticker(ctx,layer.canvas,x,y,n);
   ctx.drawImage(layer.canvas,x,y);
  }
  ctx.restore();return true;
 }
 return {paint,tick};
})();
