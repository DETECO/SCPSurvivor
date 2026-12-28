/* V2 trial (loopback or authorized Pages demo): isolated from accounts and version1 checkpoints. Provisional art/tuning. */
G.MapTrial=(()=>{
 const q=new URLSearchParams(window.location.search);
 const location=window.location;
 const loopback=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 const publicDemo=location.protocol==='https:'&&location.hostname==='deteco.github.io'&&location.pathname.startsWith('/SCPSurvivor/');
 if(loopback&&G.ExpeditionEntry?.standard)q.set('prueba','combate-v2');
 const legacyRiftAlias=(loopback||publicDemo)&&!q.has('cuentas')&&q.get('premios')==='grieta'&&q.get('legado')!=='b3'&&(['mapa-v2','combate-v2','infinito-v2'].includes(q.get('prueba'))||(publicDemo&&!q.has('prueba')));
 if(legacyRiftAlias){q.set('prueba','combate-v2');q.set('ensayo','grietas');q.delete('premios');window.history?.replaceState(null,'',location.pathname+'?'+q.toString()+(location.hash||''));}
 const requested=['mapa-v2','infinito-v2','combate-v2'].includes(q.get('prueba'))||(publicDemo&&!q.has('prueba'));
 const enabled=(loopback||publicDemo)&&requested&&!q.has('cuentas');
 const expanded=enabled&&(q.get('prueba')==='combate-v2'||(publicDemo&&!q.has('prueba')&&q.get('premios')!=='grieta'));
 const infinite=enabled&&(expanded||q.get('prueba')==='infinito-v2'||(publicDemo&&!q.has('prueba')&&q.get('premios')!=='grieta'));
 const practice=expanded&&['terminal','maximos','saturacion','melee'].includes(q.get('ensayo'))?q.get('ensayo'):null;
 const elitePractice=infinite&&q.get('premios')==='elite';
 const rewardBossPractice=enabled&&q.get('premios')==='jefe';
 const rewardRiftPractice=enabled&&!infinite&&q.get('premios')==='grieta';
 const quick=enabled&&!rewardRiftPractice&&(q.get('rapida')==='1'||rewardBossPractice);
 const chestPractice=enabled&&!rewardBossPractice&&!rewardRiftPractice&&q.get('cofres')==='prueba';
 const RANGE=440,INTERVAL=.65,DAMAGE=9;
 let geometry=null,team=[],arrived=false,alertTime=0;
 function clearLine(ax,ay,bx,by){
  const distance=Math.hypot(bx-ax,by-ay);
  for(let n=8;n<distance;n+=8)if(G.World.projectileBlock?.(ax+(bx-ax)*n/distance,ay+(by-ay)*n/distance,2))return false;
  return true;
 }
 function reset(map){geometry=map;team=[];arrived=false;alertTime=0;}
 function arrive(){
  if(!enabled||arrived||!geometry)return;
  arrived=true;alertTime=7;const exit=geometry.exit;
  const positions=[[-36,24],[36,24],[-36,-24],[36,-24],[0,36],[0,-36]]
   .map(([dx,dy])=>({x:exit.x+dx,y:exit.y+dy}))
   .filter(p=>G.World.isFree(p.x,p.y,12)&&clearLine(exit.x,exit.y,p.x,p.y)&&
    (!G.Game?.player||!G.Path?.reachable||G.Path.reachable(p.x,p.y,G.Game.player)));
  for(let i=0;i<2;i++){
   const target=positions[i]||exit;
   const anim=G.Sprites?.Animator?new G.Sprites.Animator(G.TrialVisuals?.mode==='16'||G.TrialVisuals?.mode==='32'?'support01':G.Content.guard.dex,1,false):null;
   team.push({x:exit.x,y:exit.y,tx:target.x,ty:target.y,anim,wait:i*.15,flash:0,aim:-Math.PI/2,shot:null});
  }
  G.Audio?.sfx('rift');
 }
 function updateAllies(dt,player){
  if(!enabled||!arrived||!Number.isFinite(dt)||dt<=0)return;
  alertTime=Math.max(0,alertTime-dt);
  if(infinite&&team.length===2&&!team.some(a=>a.fleeing)){
   const boss=G.EnemyMgr.all().find(e=>e.boss&&!e.dimensional&&!e.dead);
   if(boss&&G.Camera?.sees?.(boss.x,boss.y,0)&&team.every(a=>clearLine(a.x,a.y,boss.x,boss.y))){team[1].fleeing=true;team[1].tx=geometry.exit.x;team[1].ty=geometry.exit.y;}
  }
  for(const ally of team){
   if(ally.hidden)continue;
   ally.flash=Math.max(0,ally.flash-dt);ally.wait=Math.max(0,ally.wait-dt);
   const dx=ally.tx-ally.x,dy=ally.ty-ally.y,distance=Math.hypot(dx,dy);
   if(distance>1){const step=Math.min(distance,72*dt);ally.x+=dx/distance*step;ally.y+=dy/distance*step;}
   if(ally.fleeing){if(distance<=1)ally.hidden=true;continue;}
   ally.anim?.update(dt);ally.anim?.loop(distance>1?'Walk':'Idle');
   if(ally.wait>0)continue;
   const target=G.EnemyMgr.all().filter(e=>!e.dead&&e.hp>(infinite&&e.boss?1:0)&&Math.hypot(e.x-ally.x,e.y-ally.y)<=RANGE&&clearLine(ally.x,ally.y,e.x,e.y))
    .sort((a,b)=>Math.hypot(a.x-ally.x,a.y-ally.y)-Math.hypot(b.x-ally.x,b.y-ally.y))[0];
   if(!target||typeof target.hurt!=='function')continue;
   ally.aim=Math.atan2(target.y-ally.y,target.x-ally.x);
   if(ally.anim)ally.anim.dir=G.Sprites.dirFromAngle(ally.aim);
   ally.shot={x:target.x,y:target.y};ally.wait=INTERVAL;ally.flash=.09;
   G.Audio?.sfx('shot');
   const xp=target.xp;if(infinite)target.xp=0;
   target.hurt(infinite&&target.boss?Math.min(DAMAGE,target.hp-1):DAMAGE,'#e2f1e8',target.x-ally.x,target.y-ally.y,0);
   if(infinite)target.xp=xp;
   // EnemyMgr accounts for every death once when removing it, including allied shots.
  }
 }
 function draw(ctx,state){
  if(!enabled||!geometry||!state?.v2?.doorOpen)return;
  const {x,y}=geometry.exit,unlocked=state.v2.bossDefeated;
  ctx.save();ctx.strokeStyle=unlocked?'#dbece4':'#ec5361';ctx.fillStyle='#080d13aa';ctx.lineWidth=3;
  ctx.beginPath();ctx.ellipse(x,y,42,48,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#172125';ctx.fillRect(x-24,y-36,48,66);ctx.strokeRect(x-24,y-36,48,66);
  ctx.fillStyle='#35434a';ctx.fillRect(x-18,y-30,15,54);ctx.fillRect(x+3,y-30,15,54);
  ctx.fillStyle=unlocked?'#b9eed0':'#e54b5b';ctx.fillRect(x-3,y-25,6,42);
  ctx.fillStyle='#f0eee4';ctx.font='bold 12px system-ui';ctx.textAlign='center';
  ctx.fillText('FUNDACIÓN',x,y-64);ctx.fillText(unlocked?'CRUZA PARA AVANZAR':'DERROTA AL JEFE',x,y-49);
  ctx.restore();
 }
 function drawAlly(ctx,ally){
   ctx.save();ctx.textAlign='center';
   G.Sprites?.drawShadow(ctx,G.Content.guard.dex,ally.x,ally.y);
   let native;const paintBody=surface=>{native=G.PersonajesArt?.drawAlly(surface,ally);
   if(!native)ally.anim?.draw(surface,ally.x,ally.y);
   if(!native){surface.strokeStyle='#d6eee0';surface.lineWidth=3;surface.beginPath();surface.moveTo(ally.x,ally.y-11);
   surface.lineTo(ally.x+Math.cos(ally.aim)*20,ally.y-11+Math.sin(ally.aim)*20);surface.stroke();}};
      if(!G.CombatStyle?.paint(ctx,ally,paintBody,56,true))paintBody(ctx);
   if(ally.flash>0&&ally.shot){ctx.strokeStyle='#fff2af';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(ally.x,ally.y-11);ctx.lineTo(ally.shot.x,ally.shot.y-10);ctx.stroke();}
   ctx.fillStyle='#d9efe3';ctx.font='9px system-ui';ctx.fillText('ALIADO',ally.x,ally.y-(native?65:35));
   ctx.restore();
 }
 const directed=expanded&&!practice&&!quick&&!elitePractice&&!chestPractice&&!rewardRiftPractice;
 return{directed,enabled,publicDemo,infinite,expanded,practice,elitePractice,quick,chestPractice,rewardBossPractice,rewardRiftPractice,legacyRiftAlias,duration:directed?180:300,bossAt:directed?180:240,startTime:quick?270:0,reset,arrive,updateAllies,draw,
  drawables:()=>enabled&&arrived?team.filter(a=>!a.hidden).map(a=>({x:a.x,y:a.y,draw:ctx=>drawAlly(ctx,a)})):[],
  get allies(){return team.map(a=>({x:a.x,y:a.y,...(['16','32'].includes(G.TrialVisuals?.mode)?{dex:a.anim?.dex}:{}),...(infinite?{fleeing:!!a.fleeing,hidden:!!a.hidden}:{})}));},get alertTime(){return alertTime;}};
})();
