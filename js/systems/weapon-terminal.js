/* Optional local replacement terminal. No account/collection/currency mutation. */
G.WeaponTerminal=(()=>{
 let locked=null;
 let point=null,owner=null,near=false,opened=false,slots=[],notice='',serial=0,key='';
 const enabled=()=>G.MapTrial?.expanded===true;
 const models=()=>G.PlayableArsenal?.active()?(locked?[locked]:[]):G.WeaponRevisionTrial?.active()?['pistol']:Object.keys(G.FieldCatalog.models).filter(k=>['pistol','smg','shotgun','baton'].includes(k));
 const alive=p=>!!p&&!p.dead&&p.hp>0;
 function clearLine(p,q){
  const d=Math.hypot(q.x-p.x,q.y-p.y),n=Math.max(1,Math.ceil(d/8));
  for(let i=0;i<=n;i++)if(G.World.projectileBlock?.(p.x+(q.x-p.x)*i/n,p.y+(q.y-p.y)*i/n,2))return false;
  return true;
 }
 const inRange=()=>!!point&&alive(owner)&&Math.hypot(point.x-owner.x,point.y-owner.y)<=70&&clearLine(owner,point);
 const milestones=[[25,.30],[45,.55],[65,.80],[85,1]];
 let base='',stage=0,ordinal=0,clock=0,attempt=0,pending=false,retry=0,exitPoint=null;
 function drawRoll(id,i){
  let h=2166136261;
  for(const c of 'resupply/'+id+'/'+i)h=Math.imul(h^c.charCodeAt(0),16777619);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return ((h^(h>>>16))>>>0)/4294967296;
 }
 function step(dt,p){
  if(!(dt>0)||point||opened||!alive(p)||G.Hungry?.busy||G.RiftExpedition?.state?.active||
     G.Game?.state!=='playing'||G.ArmamentRewards?.state.pending)return;
  const s=G.Expedition.state;
  if(s.phase!=='combat'||s.pending||s.v2?.bossSpawned||s.v2?.mapTime>=180)return;
  clock+=dt;
  const id=base+':supply:'+(ordinal+1);
  while(!pending&&attempt<4&&clock+1e-8>=milestones[attempt][0]){
   pending=drawRoll(id,attempt)<milestones[attempt][1];attempt++;
  }
  if(!pending||clock<retry)return;
  retry=clock+1;
  const portal=G.RiftExpedition?.state?.portal;
  const avoid=[exitPoint,portal?.status==='open'?portal:null,...G.EnemyMgr.all(),...(G.ExplorationChests?.state?.chests||[])].filter(Boolean);
  const offset=drawRoll(id,4)*Math.PI*2;
  for(let i=0;i<48;i++){
   const a=offset+i*2.399963,r=152+80*Math.floor(i/16);
   const x=Math.round(p.x+r*Math.cos(a)),y=Math.round(p.y+r*Math.sin(a));
   if(!G.World.isFree(x,y,20)||avoid.some(e=>Math.hypot(e.x-x,e.y-y)<96)||
      !G.Path.reachable(x,y,p))continue;
   key=id;ordinal++;point={x,y};G.Hungry?.map(key,stage);
   clock=attempt=retry=0;pending=false;return;
  }
 }
 function reset(geometry,{player,sector=1,seed=0}={}){
  locked=null;point=null;owner=player||null;near=false;opened=false;slots=[];notice='';serial=0;key=`${seed>>>0}:${sector}`;
  base=key;stage=sector;exitPoint=geometry?.exit;ordinal=clock=attempt=retry=0;pending=false;
  if(G.Supply?.active())G.Hungry?.reset?.();
  if(!enabled()||!geometry?.entry||!owner)return;
  const entry=geometry.entry,exit=geometry.exit;
  const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&G.World.isFree(p.x,p.y,18)&&G.Path.reachable(p.x,p.y,owner)&&(!exit||Math.hypot(p.x-exit.x,p.y-exit.y)>100);
  if(G.PlayableArsenal?.fusionPractice()){
   const p=[[40,0],[0,40],[-40,0],[0,-40]].map(([x,y])=>({x:owner.x+x,y:owner.y+y})).find(valid);
   if(p){point=p;near=true;if(G.Supply?.active())G.Hungry?.map(key,sector);return;}
  }
  const candidates=(geometry.spawnPoints||[]).filter(p=>valid(p)&&Math.hypot(p.x-entry.x,p.y-entry.y)>=100&&Math.hypot(p.x-entry.x,p.y-entry.y)<=900)
   .sort((a,b)=>Math.hypot(a.x-entry.x,a.y-entry.y)-Math.hypot(b.x-entry.x,b.y-entry.y));
  const fallback=[{x:entry.x+96,y:entry.y},{x:entry.x,y:entry.y+96},{x:entry.x-96,y:entry.y},{x:entry.x,y:entry.y-96}].find(valid);
  const p=candidates[0]||fallback;
  if(p){point={x:p.x,y:p.y};if(G.Supply?.active())G.Hungry?.map(key,sector);}
 }
 function tick(dt,p){if(p===owner){if(G.MapTrial.directed&&G.Supply?.active())step(dt,p);near=enabled()&&inRange();G.Hungry?.hint(dt,near);}}
 function canOpen(reachable=near){return !!(enabled()&&!opened&&reachable&&(!G.Hungry?.trap||G.EnemyMgr.count<G.Expedition.enemyCap)&&G.Game?.state==='playing'&&!G.RiftExpedition?.state?.active&&['combat','boss'].includes(G.Expedition.state.phase)&&!G.Expedition.state.pending&&!G.ArmamentRewards?.state.pending&&owner?.fieldWeapons?.length);}
 function prompt(){if(G.Hungry?.trap&&G.EnemyMgr.count>=G.Expedition.enemyCap)return 'Zona saturada · Despeja el área.';if(G.Supply?.active())return 'Suministros · Inspecciona el contenedor.';return 'Terminal de armas · cambia un arma equipada.'+(owner?.fieldWeapons?.length===1?' Ranura 2: cofre de armamento.':'')+' La partida se pausa al abrir.';}
 function open(){
  if(G.BossReveal?.active)return false;
  if(!canOpen(inRange()))return false;
  if(G.Hungry?.trap){
   if(!G.Hungry.wake(point,owner))return false;
   near=false;point=null;return true;
  }
  if(G.PlayableArsenal?.active()){
   locked ||= G.Supply?.pick(owner,"field:"+key);
   if(!locked)return false;
  }
  slots=owner.fieldWeapons.map(w=>({id:w.id,model:w.model,level:w.level}));
  if(G.Expedition.awaitTerminal()!==true){slots=[];return false;}
  opened=true;near=true;notice=locked?'Suministros':G.WeaponRevisionTrial?.active()
   ?'Elige la copia que reemplazarás. La nueva Pistola AF01 empieza en nivel 1.'
   :'Elige la ranura y el modelo. La nueva arma empieza sin sus ramas propias.';return true;
 }
 function close(){
  if(!opened)return false;opened=false;slots=[];G.Expedition.resolveTerminal();return true;
 }
 function ready(){
  return opened&&locked&&G.Game?.state==='playing'&&G.Expedition.state.phase==='terminal'&&inRange();
 }
 function consume(){G.Hungry?.consumed();near=false;point=null;locked=null;return close();}
 function discard(){return !!ready()&&consume();}
 function choose(slot,model){
  if(locked){
   if(!ready()||model!==locked||slots.length!==owner.fieldWeapons.length||
    slots.some((w,i)=>w.id!==owner.fieldWeapons[i].id||w.model!==owner.fieldWeapons[i].model))return false;
   const id='supply:'+key;
   const ok=slots.length===1?slot===1&&G.FieldCombat.acquire(model,id):
    slots.length===2&&(slot===0||slot===1)&&G.FieldCombat.replace(slots[slot].id,model,id);
   return !!ok&&consume();
  }
  if(!enabled()||!opened||G.Game?.state!=='playing'||G.Expedition.state.phase!=='terminal'||!inRange()||
   !Number.isInteger(slot)||slot<0||slot>=slots.length||!models().includes(model))return false;
  const expected=slots[slot],current=owner.fieldWeapons[slot];
  if(!current||current.id!==expected.id||current.model!==expected.model){notice='El equipo cambió; cierra y vuelve a abrir el terminal.';return false;}
  const id=`terminal:${key}:${serial+1}`;
  if(G.FieldCombat.replace(current.id,model,id)!==true){notice='No se pudo reemplazar el arma.';return false;}
  serial++;notice='Arma reemplazada: conserva la otra copia y las mejoras generales.';close();return true;
 }
 function draw(ctx){
  if(!enabled()||!point)return;ctx.save();ctx.translate(point.x,point.y);
  if(G.Supply?.active()){if(G.Hungry)G.Hungry.disguise(ctx,near);else G.Supply.draw(ctx,near);ctx.restore();return;}
  ctx.fillStyle='#161317';ctx.strokeStyle=near?'#fff5f2':'#d93c49';ctx.lineWidth=2;
  ctx.fillRect(-13,-23,26,30);ctx.strokeRect(-13,-23,26,30);ctx.fillStyle='#d93c49';ctx.fillRect(-8,-18,16,10);
  ctx.fillStyle='#fff5f2';ctx.font='bold 9px monospace';ctx.textAlign='center';ctx.fillText('T',0,2);ctx.restore();
 }
 return{get schedule(){return {key,ordinal,clock,attempt,pending}},reset,tick,open,choose,close,discard,draw,get state(){return{available:enabled()&&!!point,point:point?{...point}:null,near:enabled()&&near,canOpen:canOpen(),prompt:prompt(),open:opened,slots:slots.map(s=>({...s})),models:enabled()?models():[],notice};}};
})();
