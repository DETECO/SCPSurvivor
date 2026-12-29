// Optional supplies only. One draw per supply ID, never touches expedition RNG.
G.Hungry=(()=>{
 let safe=false,key='',seed=0,sector=0,failed=0,encounterSector=0,trap=false,age=0,actor=null,receipt=null,nearSound=-5;
 const chances=[.10,.15,.25,.40];
 const active=()=>G.Game.state==='playing'&&!G.RiftExpedition?.state.active;
 const quiet=()=>G.Settings?.get?.('calm')||G.Settings?.fx===0||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function roll(run,id){
  let n=(run^0xa358e19b)>>>0;
  for(const c of 'hungry:'+id)n=Math.imul(n^c.charCodeAt(0),16777619);
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
 }
 function reset(){
  if(receipt?.waiting)G.RiftPowers.reject();
  actor=null;receipt=null;trap=false;age=0;nearSound=-5;
 }
 function start(run){reset();seed=run;safe=false;key='';failed=0;encounterSector=0;}
 function map(id,n){
  if(key===id)return;
  reset();key=id;sector=n;
  if(!safe||encounterSector===sector)return;
  trap=roll(seed,key)<chances[Math.min(3,Math.floor(failed/3))];
  if(!trap)failed++;
 }
 function consumed(){safe=true;}
 function hint(dt,near){
  if(!trap||!active()||G.Expedition.state.phase==='levelup')return;
  age+=dt;
  if(near&&age-nearSound>4.3){nearSound=age;G.Audio.sfx('hungryBreath');}
 }
 function disguise(ctx,near){
  if(trap&&!quiet()){
   const breath=Math.sin(age*3.1);
   ctx.translate(Math.sin(age*47)*Math.max(0,breath-.75)*3,0);
   ctx.scale(1,1+.048*breath);
  }
  G.Supply.draw(ctx,near);
 }
 function clear(e,p){
  const n=Math.ceil(Math.hypot(e.x-p.x,e.y-p.y)/5);
  for(let i=1;i<=n;i++)if(G.World.projectileBlock(e.x+(p.x-e.x)*i/n,e.y+(p.y-e.y)*i/n,2))return false;
  return true;
 }
 function update(dt,p){
  if(!active())return;
  if(this.dead){this.fade-=dt;return;}
  this.age+=dt;this.flash=Math.max(0,this.flash-dt);
  if(this.slowT>0){this.slowT-=dt;if(this.slowT<=0)this.slow=0;}
  if(this.burn>0){
   this.burnT-=dt;this.burnTick-=dt;
   if(this.burnTick<=0){this.burnTick=.5;this.hurt(1.6*this.burn*(1+p.level*.06),'#ff9a4d');}
   if(this.burnT<=0)this.burn=0;
  }
  if(this.poison>0){
   this.poisonT-=dt;this.poisonTick-=dt;
   if(this.poisonTick<=0){this.poisonTick=.6;this.hurt(this.maxHp*.012*this.poison+1,'#d47cf0');}
   if(this.poisonT<=0)this.poison=0;
  }
  if(this.dead||this.age<1.55||p.dead)return;
  const dx=p.x-this.x,dy=p.y-this.y,dist=Math.hypot(dx,dy)||1;
  const old=this.wind;
  this.wind=Math.max(0,this.wind-dt);this.cool=Math.max(0,this.cool-dt);
  if(old>0){
   if(this.wind===0){
    this.cool=1.48;
    G.Audio.sfx('hungrySnap');
    if(dist<=this.reach&&clear(this,p))p.hurt(Math.min(this.dmg,p.maxHp*.16));
   }
   return;
  }
  if(this.cool>1.02)return;
  if(!this.cool&&dist<54&&clear(this,p)){this.wind=.82;G.Audio.sfx('hungryBreath');return;}
  const [nx,ny]=G.Path.dirFor(this,p)||[dx/dist,dy/dist];
  const speed=dist>31?this.spd*(1-this.slow):0,follow=1-Math.exp(-dt*9);
  this.vx+=(nx*speed-this.vx)*follow;this.vy+=(ny*speed-this.vy)*follow;
  if(Math.abs(this.vx)>9)this.face=Math.sign(this.vx);
  const vx=(this.vx+this.kx)*dt,vy=(this.vy+this.ky)*dt;
  this.kx*=Math.exp(-12*dt);this.ky*=Math.exp(-12*dt);
  const steps=Math.max(1,Math.ceil(Math.hypot(vx,vy)/4)),x=this.x,y=this.y;
  for(let i=0;i<steps;i++){
   if(G.World.isFree(this.x+vx/steps,this.y,this.r))this.x+=vx/steps;
   if(G.World.isFree(this.x,this.y+vy/steps,this.r))this.y+=vy/steps;
  }
  this.stride+=Math.hypot(this.x-x,this.y-y)/8;
 }
 function wake(point,p){
  if(!trap||actor||!active()||G.EnemyMgr.count>=G.Expedition.enemyCap)return false;
  const lv=Math.max(1,Math.min(30,p.level)),n=Math.min(8,sector);
  const def={dex:G.Content.pursuer.dex,name:'Hambriento',containment:true,radius:16,behavior:'hungry',
   hp:96+16*lv+35*(n-1),spd:Math.min(86,53+n*4),dmg:8+n,xp:0};
  const e=new G.Enemy(def,point.x,point.y,{hp:1,spd:1,dmg:1});
  Object.assign(e,{name:def.name,bodyH:56,age:0,vx:0,vy:0,stride:0,wind:0,cool:0,reach:66,face:1,update,
   die(){if(this.dead)return;this.dead=true;this.fade=.55;failed=0;G.Audio.sfx('hungryDown');},
   draw(ctx){const paintBody=surface=>{G.HungryArt.sprite(surface,this,quiet());};
      if(!G.CombatStyle?.paint(ctx,this,paintBody,68))paintBody(ctx);}});
  Object.defineProperty(e,'visualBodyH',{value:56});
  actor=G.EnemyMgr.add(e);encounterSector=sector;trap=false;
  G.BossReveal?.start(actor,'hungry');G.Audio.sfx('hungryOpen');return true;
 }
 function settle(player,dt=0){
  if(actor?.dead&&active())actor.wait=(actor.wait||0)+dt;
  if(!actor?.dead||(actor.fade>0&&actor.wait<.6)||receipt||!active()||player.dead||player.hp<=0)return false;
  if(!G.Expedition.awaitTerminal())return false;
  const card=G.RiftPowers.supplyPower(key);
  if(!card){G.Expedition.resolveTerminal();return false;}
  receipt={key,card,player,waiting:true};return true;
 }
 function resolve(token,action,replaceId){
  if(!receipt?.waiting||token!==receipt||!active()||G.Expedition.state.phase!=='terminal'||receipt.player.dead)return false;
  if(action==='reject'){if(!G.RiftPowers.reject())return false;}
  else if(action!=='take'||!G.RiftPowers.choose(receipt.card.id,receipt.player,{replaceId}).accepted)return false;
  receipt.waiting=false;G.Expedition.resolveTerminal();return true;
 }
 function overlay(ctx){
  if(!actor||actor.dead||G.RiftExpedition?.state.active||!G.Camera.sees(actor.x,actor.y,140))return;
  G.HungryArt.intro(ctx,actor,quiet(),'HAMBRIENTO',!G.BossReveal?.coversName(actor));
 }
 return {roll,start,map,reset,consumed,hint,disguise,wake,settle,resolve,overlay,
  get busy(){return !!actor&&(!receipt||receipt.waiting)},get trap(){return trap},get defeated(){return !!actor?.dead&&!receipt},
  get offer(){return receipt?.waiting?receipt:null}};
})();
