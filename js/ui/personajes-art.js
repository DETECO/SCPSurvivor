/* Existing PERSONAJES parts, render only. World size is independent of PNG resolution. */
G.PersonajesArt=(()=>{
 const cache=new Map(),models=new Set(['pistol','smg','shotgun','baton']);
 if(G.PlayableArsenal?.active())Object.keys(G.PlayableArsenal.profiles).forEach(id=>models.add(id));
 // Canvas extents are not weapon lengths. The 32px AF01 occupies 21px
 // of its tile, so drawing the entire tile at actor height makes it
 // look like a carbine. Aim for ~1/3 actor height for AF01 and clearly
 // larger, but still human-sized, long guns. Collection art is unchanged.
 const carriedScale=Object.freeze({
  pistol:.48,smg:.58,shotgun:.66,baton:.61,AR01:.40,CC04:.70,
  IN03:.61,FR07:.72,PE04:.69,RU04:.60,TE01:.52,AN09:.40,F24:.70
 });
 // The 16px atlas is redrawn, not exactly half the 32px art.
 // Compensate small differences in their actual occupied widths.
 const carriedScale16=Object.freeze({
  pistol:.56,smg:.60,shotgun:.68,baton:.64,AR01:.46,CC04:.73,
  IN03:.63,FR07:.75,PE04:.69,RU04:.65,TE01:.57,AN09:.40,F24:.73
 });
 function weaponScale(model,n=32){return (n===16?carriedScale16:carriedScale)[model]??.60;}
 function calibrateMount(mount,model,n){
  if(!mount)return null;
  const scale=weaponScale(model,n),s=scale*n/mount.width,g=mount.grip;
  const point=p=>p?{x:g.x+(p.x-g.x)*s,y:g.y+(p.y-g.y)*s}:p;
  // Scale artwork, support, muzzle and tip around the primary hand.
  // Residual rotations already applied to anchors commute with this scaling.
  return {...mount,x:g.x+(mount.x-g.x)*s,y:g.y+(mount.y-g.y)*s,
   width:mount.width*s,height:mount.height*s,scale,
   support:point(mount.support),muzzle:point(mount.muzzle),tip:point(mount.tip)};
 }
 const enabled=()=>G.TrialVisuals?.enabled===true&&['16','32'].includes(G.TrialVisuals.mode);
 function asset(id){
  if(!enabled())return null;
  const mode=G.TrialVisuals.mode,cat=G.CharacterCatalog?.modes[mode]?.[id];if(!cat?.human)return null;
  const key=mode+'/'+id;if(cache.has(key))return cache.get(key);
  const entry={cat,n:Number(mode),img:new Image(),ready:false};cache.set(key,entry);
  entry.loaded=new Promise(resolve=>{entry.img.onload=()=>{entry.ready=true;resolve()};entry.img.onerror=()=>resolve();});
  entry.img.src=cat.partsPathRuntime||`assets/personajes-20261022/${mode}/${id}/Partes.png`;
  if(cat.fallbackPathRuntime){entry.fallback=new Image();entry.fallback.onload=()=>entry.fallbackReady=true;entry.fallback.src=cat.fallbackPathRuntime;entry.down=new Image();entry.down.onload=()=>entry.downReady=true;entry.down.src=cat.neutralizedPathRuntime;}
  return entry;
 }
 function preload(){return enabled()?Promise.all([...['guardia','medico','apoyo',...(G.CompanionCharacters?.ids||[])].map(id=>asset(id)?.loaded),G.SoldadosS1?.preload?.()]):Promise.resolve();}
 function source(ctx,img,b,x,y,w=b.w,h=b.h,a=0){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.drawImage(img,b.x,b.y,b.w,b.h,-w/2,-h/2,w,h);ctx.restore();}
 function pose(a,actor,anim){
  const n=a.n,aim=actor.fieldWeapons?.[0]?aimFor(actor,actor.fieldWeapons[0]):Number.isFinite(actor.weaponAim)?actor.weaponAim:Number.isFinite(actor.aim)?actor.aim:0,dir=G.Sprites.dirFromAngle(aim),walking=actor.walking??anim.cur==='Walk',phase=actor.stride??(anim.frame||0)%4,move=Number.isFinite(actor.moveAngle)?G.Sprites.dirFromAngle(actor.moveAngle):anim.dir||dir;
  const torso=a.cat.parts[dir],leg=a.cat.parts[(walking?2+phase:1)*8+move],bob=walking&&(phase===1||phase===3)?-Math.max(1,n/32):0,top=n-1-leg.h-torso.h+1+bob;
  return{n,aim,dir,move,step:walking?phase+1:0,torso,leg,top,origin:{x:n/2,y:top+torso.h*.7},shoulderY:top+torso.h*(a.cat.rig?.shoulderRatio??.62)};
 }
 function at(ctx,a,anim,x,y,opts,paint){
  const alpha=opts.alpha??1;if(alpha<=0)return;
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;ctx.translate(x,y);const scale=56/a.n*(anim.scale??1);ctx.scale(scale,scale);ctx.translate(-a.n/2,-(a.n-1));
  if(!opts.flash||opts.softFlash)paint(a.img);
  if(opts.flash){if(opts.softFlash)ctx.globalAlpha*=.55;paint(G.Sprites.white(a.img));}
  ctx.restore();
 }
 function body(ctx,a,p,img){
  if(a.n===32&&G.OperadoresUmbral?.draw(ctx,a.cat.id,p,img!==a.img))return;
  source(ctx,img,p.leg,p.n/2,p.n-1-p.leg.h/2);
  source(ctx,img,p.torso,p.n/2,p.top+p.torso.h/2);
 }
 function draw(ctx,anim,x,y,opts={}){
  const pl=G.Game?.player;if(!enabled()||!pl||pl.anim!==anim||pl.dead||anim.cur==='Faint')return false;
  const a=asset(G.SPRITE_META[anim.dex]?.characterId);if(!a?.ready)return false;
  const p=pose(a,pl,anim);at(ctx,a,anim,x,y,opts,img=>G.SoldadosS1?.draw(ctx,a.cat.id,p,pl,img!==a.img)||body(ctx,a,p,img));return true;
 }
 function rect(ctx,x,y,w,h,color){ctx.fillStyle='#11191e';ctx.fillRect(x-1,y-1,w+2,h+2);ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
 function weapon(ctx,id,n){
  ctx.save();ctx.scale(n/32,n/32);
  if(id==='pistol'){rect(ctx,-2,-2,14,4,'#687777');rect(ctx,0,2,4,6,'#34413e');}
  if(id==='smg'){rect(ctx,-6,-2,23,4,'#687777');rect(ctx,0,2,4,6,'#34413e');rect(ctx,7,2,3,6,'#34413e');}
  if(id==='shotgun'){rect(ctx,-9,-2,21,5,'#4f5751');rect(ctx,10,-2,16,3,'#899184');rect(ctx,7,2,8,4,'#96774c');rect(ctx,-1,3,4,5,'#5f4b38');}
  if(id==='baton'){rect(ctx,-4,-2,23,4,'#78867b');rect(ctx,-5,-2,8,4,'#303f3a');}
  ctx.restore();
 }
 function bone(ctx,img,b,a,c,width){source(ctx,img,b,(a.x+c.x)/2,(a.y+c.y)/2,Math.hypot(c.x-a.x,c.y-a.y),width,Math.atan2(c.y-a.y,c.x-a.x));}
 function limb(ctx,a,img,shoulder,hand,side,angle){
  const dx=hand.x-shoulder.x,dy=hand.y-shoulder.y,d=Math.hypot(dx,dy)||1,k=Math.min(a.n*.1,d*.3),e={x:(shoulder.x+hand.x)/2-dy/d*k*side,y:(shoulder.y+hand.y)/2+dx/d*k*side};
  bone(ctx,img,a.cat.parts[48],shoulder,e,Math.max(2,Math.round(a.n*(a.cat.rig?.armWidth??.1))));bone(ctx,img,a.cat.parts[49],e,hand,Math.max(2,Math.round(a.n*(a.cat.rig?.armWidth??.08))));
 }
 function aimFor(pl,w){if(w.flash>0&&Number.isFinite(w._shotAim))return w._shotAim;const t=w._aimTarget;return t&&!t.dead&&t.hp>0&&Number.isFinite(t.x)&&Number.isFinite(t.y)?Math.atan2(t.y-pl.y,t.x-pl.x):Number.isFinite(pl.weaponAim)?pl.weaponAim:Number.isFinite(pl.aim)?pl.aim:0;}
 // Position along the grip-to-tip axis, rail offset and housing length in 32px units.
 const lamps=Object.freeze({
  pistol:[.82,1.45,2.6],smg:[.77,1.7,3],shotgun:[.68,1.65,3.3],
  baton:[.29,.95,2.3],CC04:[.22,1,2.2],F24:[.24,1,2.2],
  AR01:[.12,1.2,2],AN09:[.15,1,2],IN03:[.66,2,3],
  FR07:[.69,1.5,3.2],PE04:[.7,2.65,3.5],RU04:[.62,1.7,2.7],TE01:[.81,1.55,2.6]
 });
 function lens(model,n,grip,end,angle){
  const [t,offset,len]=lamps[model]||lamps.pistol,k=n/32;
  const side=Math.cos(angle)<-1e-6?-1:1;
  return {x:grip.x+(end.x-grip.x)*t-Math.sin(angle)*offset*k*side,
   y:grip.y+(end.y-grip.y)*t+Math.cos(angle)*offset*k*side,length:len*k};
 }
 function weaponGeometry(a,p,w,angle,index,count){
  const swinging=['baton','CC04','F24'].includes(w.model),n=a.n,wa=angle+(swinging&&w.flash>0?-.7+(1-Math.min(1,w.flash/.16))*1.4:0),ca=Math.cos(wa),sa=Math.sin(wa),side=count===2?(index===0?1:-1):0;
  const native=w.model!=='pistol',recoil=!swinging?n*(native?.035:.017)*Math.min(1,(w.flash||0)/.09):0,lower=native&&w.reload>0?n*.025:0;
  const pivot={x:p.origin.x+ca*(n*.18-recoil)-sa*side*n*.09,y:p.origin.y+sa*(n*.18-recoil)+ca*side*n*.09+lower};
  // Seat the single long axis at the shoulder when aiming north so the muzzle clears the helmet.
  if(n===32&&G.OperadoresUmbral&&count===1&&!swinging&&sa<0)pivot.x+=n*.19*sa*sa;
  const legacyScale=native?.75:1,scale=weaponScale(w.model,n),ratio=scale/legacyScale,
   hand=(x,y)=>({x:pivot.x+ca*x-sa*y,y:pivot.y+sa*x+ca*y}),
   hands=[hand(0,n*.07),hand((w.model==='shotgun'?13:w.model==='smg'?7:1)*n/32*scale,n*.07+n*.01*ratio)];
  const art=w.model==='pistol'?G.AF01ApprovedArt:['smg','shotgun','baton'].includes(w.model)?G.ApprovedFieldWeaponArt:G.ArsenalWeaponArt;
  const approved=calibrateMount(w.model==='pistol'?art?.mount(String(n),angle,hands[0]):art?.mount(w.model,String(n),wa,hands[0]),w.model,n);
  if(approved?.support)hands[1]=approved.support;
  const fallbackEnd={pistol:13,smg:18,shotgun:27,baton:19}[w.model];
  const fallbackLength=(fallbackEnd||0)*n/32*scale,
   fallbackY=n*.07*(1-ratio);
  const origin=approved?(approved.tip||approved.muzzle):Number.isFinite(fallbackEnd)?hand(fallbackLength,fallbackY):null;

  return {origin,n,wa,hands,art,approved,pivot,scale,hand,fallbackLength,fallbackY};
 }
 // The shot and its flash share the exact mount, including grip, recoil and dual wield offset.
 function muzzle(pl,w,angle){
  if(!enabled()||!pl?.anim||pl.dead||!G.SPRITE_META)return null;
  const a=asset(G.SPRITE_META[pl.anim.dex]?.characterId);if(!a?.ready)return null;
  const copies=(pl.fieldWeapons||[w]).slice(0,2).filter(c=>models.has(c?.model)),index=copies.indexOf(w);
  if(index<0)return null;
  const firing={model:w.model,flash:.16,reload:w.ammo===1?1:w.reload};
  const {origin}=weaponGeometry(a,pose(a,pl,pl.anim),firing,angle,index,copies.length);
  if(!origin)return null;
  const scale=56/a.n*(pl.anim.scale??1);
  return {x:pl.x+(origin.x-a.n/2)*scale,y:pl.y+(origin.y-(a.n-1))*scale};
 }
 function lampPoint(model,{n,hands,origin,hand,wa}){
  return lens(model,n,hands[0],origin||hand(n*.25,0),wa);
 }
 // Resolve the same lens before the ground pass, including recoil and dual wield.
 function flashlight(pl){
  if(!enabled()||!pl?.anim||pl.dead||!G.SceneDarkness?.enabled?.())return null;
  const a=asset(G.SPRITE_META[pl.anim.dex]?.characterId);if(!a?.ready)return null;
  const copies=(pl.fieldWeapons||[]).slice(0,2).filter(w=>models.has(w?.model)),w=copies[0];
  if(!w)return null;
  const g=weaponGeometry(a,pose(a,pl,pl.anim),w,aimFor(pl,w),0,copies.length);
  const lamp=lampPoint(w.model,g),s=56/a.n*(pl.anim.scale??1);
  return {x:pl.x+(lamp.x-a.n/2)*s,y:pl.y+(lamp.y-(a.n-1))*s,aim:g.wa};
 }
 function armed(ctx,a,p,img,w,angle,index,count,actor,gesture,reach){
  const {origin,n,wa,hands,art,approved,pivot,scale,hand,fallbackLength,fallbackY}=weaponGeometry(a,p,w,angle,index,count);
  const particles=G.WeaponParticles;
  const nx=-Math.sin(p.aim),ny=Math.cos(p.aim),half=a.cat.rig?.shoulderHalf??.18,shoulders=[{x:n/2+nx*n*half,y:p.shoulderY+ny*n*.08},{x:n/2-nx*n*half,y:p.shoulderY-ny*n*.08}];
  if((w.model==='baton'||approved&&!approved.support)&&count===1)hands[1]={x:shoulders[1].x,y:p.top+p.torso.h+n*.12};
  if(actor)G.SoldadosS1?.shoulders(actor,p,shoulders);
  const support=hands[1];
  const cue=gesture==='radio'?{x:shoulders[1].x-nx*n*.035,y:p.top+p.torso.h*.14}:
   gesture==='point'?{x:shoulders[1].x+Math.cos(wa)*n*.34,y:shoulders[1].y+Math.sin(wa)*n*.16}:null;
  if(cue&&reach>0)hands[1]={x:support.x+(cue.x-support.x)*reach,y:support.y+(cue.y-support.y)*reach};
  const paintHand=h=>source(ctx,img,a.cat.parts[53],h.x,h.y,Math.max(2,Math.round(n*.1)),Math.max(2,Math.round(n*.1)),wa);
  const limbs=count===2?[index]:[1,0];for(const i of limbs){limb(ctx,a,img,shoulders[i],hands[count===2?0:i],i?-1:1,wa);if(i===1&&count===1)paintHand(hands[1]);}
  if(approved)art.draw(ctx,approved,particles&&origin?0:w.flash);
  else{
   ctx.save();ctx.translate(pivot.x,pivot.y);ctx.rotate(wa);ctx.translate(0,fallbackY);weapon(ctx,w.model,n*scale);
   if(!particles&&w.model!=='baton'&&w.flash>0){ctx.fillStyle='#fff0b1';ctx.fillRect(fallbackLength,-n*.04,n*.13,n*.08);}
   ctx.restore();
  }
  if(w.flash>0)particles?.draw(ctx,w.model,origin,wa,w.flash,n);
  paintHand(hands[0]);
  if(index===0&&G.SceneDarkness?.enabled?.()){
   const lamp=lampPoint(w.model,{n,hands,origin,hand,wa}),u=n/32;
   ctx.save();ctx.translate(lamp.x,lamp.y);ctx.rotate(wa);
   ctx.fillStyle='#101c22';ctx.fillRect(-lamp.length,-u,lamp.length,2*u);
   ctx.fillStyle='#64777a';ctx.fillRect(-lamp.length,-u,lamp.length,.55*u);
   ctx.fillStyle='#fff4bf';ctx.fillRect(-u,-.65*u,u,1.3*u);
   ctx.restore();
  }
 }
 function drawWeapons(ctx,pl,options={},weapons=[]){
  if(!enabled()||!pl||pl.dead)return false;const a=asset(G.SPRITE_META[pl.anim?.dex]?.characterId);if(!a?.ready)return false;
  const copies=weapons.slice(0,2).filter(w=>models.has(w?.model)),p=pose(a,pl,pl.anim),alpha=pl.invuln>0&&Math.floor(pl.invuln*18)%2?.45:1;
  for(let i=0;i<copies.length;i++){const angle=aimFor(pl,copies[i]);if(Object.prototype.hasOwnProperty.call(options,'behind')&&(Math.sin(angle)<0)!==!!options.behind)continue;
   at(ctx,a,pl.anim,pl.x,pl.y,{alpha,flash:pl.flash>0,softFlash:true},img=>armed(ctx,a,p,img,copies[i],angle,i,copies.length,pl));
  }return true;
 }
 function drawAlly(ctx,ally){
  if(!enabled()||!ally?.anim)return false;const a=asset(ally.characterId||'apoyo');if(!a)return false;
  if(!a.ready){const img=ally.incapacitated?a.down:a.fallback,ready=ally.incapacitated?a.downReady:a.fallbackReady;if(!ready)return false;const dir=G.Sprites.dirFromAngle(ally.aim||0),n=a.n;at(ctx,a,ally.anim,ally.x,ally.y,{},()=>ctx.drawImage(img,ally.incapacitated?n:0,dir*n,n,n,0,0,n,n));return true;}
  // Only the male rift companion. Practice allies and all other skins retain their rig.
  const survivor=ally.appearance==='masculino'&&ally.characterId==='apoyo'&&G.OperadoresUmbral?.survivor;
  if(ally.incapacitated&&survivor){
   at(ctx,a,ally.anim,ally.x,ally.y,{},()=>survivor(ctx,pose(a,ally,ally.anim),ally));
   return true;
  }
  if(ally.incapacitated){const b=a.cat.parts[56+G.Sprites.dirFromAngle(ally.aim||0)];at(ctx,a,ally.anim,ally.x,ally.y,{},img=>source(ctx,img,b,a.n/2,a.n-1-b.h/2));return true;}
  const motion=ally.motion?.calm?null:ally.motion;
  const walking=ally.anim.cur==='Walk';
  const actor={aim:ally.aim,walking,moveAngle:Math.atan2(ally.ty-ally.y,ally.tx-ally.x),
   stride:motion&&walking?Math.floor(motion.travel/11)%4:undefined};
  const p=pose(a,actor,ally.anim),w={model:ally.weapon?.model||'pistol',flash:ally.flash,reload:ally.reload};
  at(ctx,a,ally.anim,ally.x,ally.y,{},img=>{
   // A small shift about the contact with the floor leaves the boots planted.
   if(motion){
    const roll=motion.turn*.042+(walking?Math.sin(motion.travel*Math.PI/22)*.018:Math.sin(motion.elapsed*2.8)*.012);
    ctx.translate(a.n/2,a.n-1);ctx.rotate(roll);ctx.translate(-a.n/2,-(a.n-1));
   }
   const reach=motion&&ally.flash<=0?motion.reach:0;
   if(Math.sin(p.aim)<0)armed(ctx,a,p,img,w,p.aim,0,1,null,ally.gesture,reach);
   if(survivor)survivor(ctx,p,ally);else body(ctx,a,p,img);
   if(Math.sin(p.aim)>=0)armed(ctx,a,p,img,w,p.aim,0,1,null,ally.gesture,reach);
  });
  return true;
 }
 function status(){
  const player=G.Game?.player,copies=player?.fieldWeapons||[],names={smg:'Subfusil',shotgun:'Escopeta',baton:'Porra'};
  const npc=G.RiftCompanion?.state;
  const missingModels=enabled()?[...new Set([...copies.map(w=>w.model),...(npc&&!npc.incapacitated?[npc.weapon.model]:[])].filter(id=>names[id]&&G.ApprovedFieldWeaponArt?.inspect(id,G.TrialVisuals.mode).loaded!==8))]:[];
  const approvedPistolReady=G.AF01ApprovedArt?.inspect().loaded===16;
  const messages=[];
  if(missingModels.length)messages.push('Recurso en carga o no disponible: '+missingModels.map(id=>names[id]).join(', ')+'. Respaldo temporal.');
  if(enabled()&&copies.some(w=>w.model==='pistol')&&!approvedPistolReady)messages.push('Recurso AF01 no disponible; dibujo provisional.');
  if(enabled()&&player&&!asset(G.SPRITE_META[player.anim?.dex]?.characterId)?.ready)messages.push('Piezas del personaje no disponibles; dibujo de respaldo.');
  return{message:messages.join(' '),missingModels,approvedPistolReady};
 }
 return{preload,draw,drawWeapons,drawAlly,status,muzzle,flashlight,lens,weaponScale,calibrateMount};
})();
