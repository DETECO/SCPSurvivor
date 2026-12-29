/* Armas de campo por copia física. Las fórmulas pertenecen a FieldStats. */
G.FieldCombat = (() => {
  const SWITCH_TIME = 0.2;
  const infinite=()=>G.MapTrial?.infinite===true;
  let weapons = [], activeIndex = 0, shotWait = 0, switchRemaining = 0, shots = 0, currentPlayer = null;
  let aimTarget = null;

  function makeCopy(model, id, mods = []) {
    const C = G.FieldCatalog;
    if (!C?.makeWeapon) throw new Error('FieldCatalog is required before FieldCombat');
    return C.makeWeapon(model, id, mods);
  }
  function cloneLoadout(loadout) {
    const C = G.FieldCatalog;
    const source = loadout || (infinite()?C?.defaultLoadout?.().slice(0,1):C?.defaultLoadout?.());
    if (!Array.isArray(source) || (infinite()?![1,2].includes(source.length):source.length !== 2)) throw new Error('Field loadout must contain exactly two weapon copies');
    const ids = source.map(w => w && w.id);
    if (ids.some(id => typeof id !== 'string' || !id.trim()) || new Set(ids).size !== source.length) throw new Error('Field weapon copy IDs must be unique nonempty strings');
    return source.map(w => {
      if (!w || typeof w.model !== 'string' || !Array.isArray(w.mods || [] ) || !C?.validateMods?.(w.model,w.mods || [])) throw new Error('Invalid field weapon copy');
      if(infinite()&&(!Object.prototype.hasOwnProperty.call(C.models,w.model)||(w.mods||[]).length))throw new Error('Invalid infinite weapon copy');
      const copy = makeCopy(w.model, w.id, w.mods || []);
      if(infinite()){
        if(w.branches!==undefined)copy.branches={...w.branches};
        if(!G.InfiniteProgression.ensure(copy))throw new Error('Invalid infinite weapon branches');
        if(w.shotWait!==undefined&&(!Number.isFinite(w.shotWait)||w.shotWait<0))throw new Error('Invalid per-copy timer');
        copy.shotWait=w.shotWait||0;Object.defineProperty(copy,'_aimTarget',{value:null,writable:true});
      }
      copy.level = Math.max(1, Math.min(G.PlayableArsenal?.active()?6:5, w.level || 1));
      if(G.PlayableArsenal?.active())for(const key of ['attackCount','reloadExtraReady','pendingExtra','pendingProjection'])if(w[key]!==undefined)copy[key]=typeof w[key]==='object'&&w[key]!==null?{...w[key]}:w[key];
      copy.ammo = Number.isFinite(w.ammo) ? w.ammo : null;
      copy.reload = Number.isFinite(w.reload) ? Math.max(0,w.reload) : 0;
      copy.reloadTime = Number.isFinite(w.reloadTime) ? w.reloadTime : 0;
      return copy;
    });
  }
  function active() { return weapons[activeIndex] || null; }
  function effective(pl, copy) {
    if (!G.FieldStats?.weapon) throw new Error('FieldStats is required before FieldCombat');
    return G.FieldStats.weapon(pl,copy);
  }
  function sync(pl,copy) {
    const e=effective(pl,copy), cap=Math.max(1,e.capacity|0);
    if(e.family==='melee'||e.ammoFree){copy.ammo=0;copy.reload=0;copy.reloadTime=0;copy._initialized=true;return e;}
    if (copy._initialized !== true) { if (!Number.isFinite(copy.ammo)) copy.ammo=cap; copy._initialized=true; }
    copy.ammo=Math.min(cap,Math.max(0,copy.ammo));
    if (copy.reload>0 && copy.reloadTime>0 && e.reloadTime!==copy.reloadTime) copy.reload=copy.reload/copy.reloadTime*e.reloadTime;
    copy.reloadTime=e.reloadTime;
    return e;
  }
  function reset(pl,loadout) {
    if(G.PlayableArsenal?.active()&&loadout?.some(w=>G.PlayableArsenal.get(w.model)?.fusionOnly))throw Error('F24 is obtained only through fusion');
    const revision=G.WeaponRevisionTrial;
    if(revision?.active())loadout=revision.prepareLoadout(loadout);
    weapons=cloneLoadout(loadout); currentPlayer=pl||null; activeIndex=0; shotWait=0; switchRemaining=0; shots=0; aimTarget=null;
    if(G.PlayableArsenal?.active()&&pl)pl.arsenalFusionUsed=false;
    if (pl) { pl.fieldWeapons=weapons; for (const w of weapons) sync(pl,w); }
    if(revision?.active())revision.bindPlayer(pl,weapons);
  }
  function distance(pl,e) { return Math.hypot(e.x-pl.x,e.y-pl.y); }
  function blocksLOS(pl,x,y) {
    const block=G.World?.projectileBlock?.(x,y,2);
    return block==='wall'||!!(block&&!block.destructible);
  }
  function visible(pl,target,strict=false) {
    const dx=target.x-pl.x,dy=target.y-pl.y,len=Math.hypot(dx,dy);
    if (!G.World?.projectileBlock) return true;
    const blocked=(x,y)=>strict?!!G.World.projectileBlock(x,y,2):blocksLOS(pl,x,y);
    for (let d=8;d<len;d+=8) if (blocked(pl.x+dx*d/len,pl.y+dy*d/len)) return false;
    return blocked(target.x,target.y)===false;
  }
  function targetFor(pl, copy=active()) {
    if (!copy) return null;
    const oldTarget=infinite()?copy._aimTarget:aimTarget;
    const remember=target=>{if(infinite())copy._aimTarget=target;else aimTarget=target;return target;};
    const range=effective(pl,copy).range;
    const strict=G.FieldCatalog.models[copy.model]?.family==='melee';
    // Visibility is pure but expensive. Keep the stable order and the 20% aim lock.
    const candidates=[];
    let previous;
    for(const e of G.EnemyMgr?.all?.()||[]){
      if(!e||e.dead)continue;
      const d=distance(pl,e);
      if(!(d<=range))continue;
      const item={e,d,rank:d<=80?0:e.boss?1:2};
      if(e===oldTarget)previous=item;
      candidates.push(item);
    }
    candidates.sort((a,b)=>a.rank-b.rank||a.d-b.d);
    for(const item of candidates){
      if(!visible(pl,item.e,strict))continue;
      // Any earlier candidate, including a previously locked one, was obstructed.
      if(previous&&previous!==item&&previous.rank===item.rank&&
          previous.d>=item.d&&item.d>previous.d*.8&&visible(pl,previous.e,strict))return oldTarget;
      return remember(item.e);
    }
    remember(null);
    if(effective(pl,copy).family==='melee')return null;
    const props=G.World?.propsInCircle?.(pl.x,pl.y,range)||[];
    const breakables=props.filter(p=>p&&p.destructible&&p.solid&&p.hp>0&&distance(pl,p)<=range&&visible(pl,p));
    if (!G.World?.propsInCircle&&G.World?.nearestBreakable) {
      const p=G.World.nearestBreakable(pl.x,pl.y,range);
      if (p&&p.destructible&&p.solid&&p.hp>0&&distance(pl,p)<=range&&visible(pl,p)) breakables.push(p);
    }
    breakables.sort((a,b)=>distance(pl,a)-distance(pl,b));
    return breakables[0]||null;
  }
  function angles(aim,e,copy) {
    const spread=e.spread;
    if (e.pellets>1) { const n=Math.max(1,e.pellets|0),fan=spread*Math.PI/180; return Array.from({length:n},(_,i)=>aim+(n===1?0:(i/(n-1)-.5)*fan)); }
    return [aim+(Math.random()-.5)*spread*Math.PI/180];
  }
  function beginReload(pl,copy,e) { if (copy.reload<=0&&copy.ammo<e.capacity) { copy.reload=e.reloadTime; copy.reloadTime=e.reloadTime; G.Audio?.sfx?.('reload'); } }
  function fire(pl,copy,e,target) {
    const aim=Math.atan2(target.y-pl.y,target.x-pl.x); pl.weaponAim=aim; pl.attackFace=.25;copy._shotAim=aim;copy.flash=.09;
    const trajectories=angles(aim,e,copy),visualMuzzle=G.PersonajesArt?.muzzle?.(pl,copy,aim);
    for (const a of trajectories) {
      let x=pl.x+Math.cos(a)*3,y=pl.y+Math.sin(a)*3;
      if (G.World?.projectileBlock?.(x,y,2)) { x=pl.x; y=pl.y; }
      G.Projectiles.spawn({visualMuzzle,visualRange:Math.hypot(target.x-x,target.y-y),x,y,vx:Math.cos(a)*e.speed,vy:Math.sin(a)*e.speed,
        dmg:e.damage,r:e.pellets>1?2:3,life:e.range/e.speed,pierce:e.pierce||0,hits:new Set(),friendly:true,
        mtype:null,fieldWeapon:true,color:'#e8cf9b',owner:pl});
    }
    copy.ammo--; shots++; if(infinite())copy.shotWait=e.interval;else shotWait=e.interval; copy.flash=.09;
    if(G.WeaponRevisionTrial?.active())G.WeaponRevisionTrial.onMainShot(copy,target,trajectories[0]??aim);
    if (G.Audio) G.Audio.sfx('shot',{kind:'projectile',type:'normal',model:copy.model});
    if (copy.ammo<=0) beginReload(pl,copy,e);
  }
  function fireExtra(pl,copy,e,extra) {
    const aim=extra.aim,x=pl.x+Math.cos(aim)*3,y=pl.y+Math.sin(aim)*3;copy._shotAim=aim;copy.flash=.09;pl.attackFace=.25;
    const sx=G.World?.projectileBlock?.(x,y,2)?pl.x:x,sy=G.World?.projectileBlock?.(x,y,2)?pl.y:y;
    G.Projectiles.spawn({visualMuzzle:G.PersonajesArt?.muzzle?.(pl,copy,aim),x:sx,y:sy,vx:Math.cos(aim)*e.speed,vy:Math.sin(aim)*e.speed,
      dmg:extra.damage,r:e.pellets>1?2:3,life:e.range/e.speed,pierce:e.pierce||0,hits:new Set(),friendly:true,
      mtype:null,fieldWeapon:true,color:'#e8cf9b',owner:pl});
    shots++;copy.flash=.09;
    G.Audio?.sfx('shot',{kind:'projectile',type:'normal',model:copy.model});
  }
  function canFireRevisionExtra(pl,fireAllowed) {
    const phase=G.Expedition?.state?.phase;
    return !!pl&&!pl.dead&&pl.hp>0&&fireAllowed&&G.Game?.state==='playing'&&
      !['levelup','armament','terminal','paused','finished','idle'].includes(phase);
  }
  function strike(pl,copy,e,target){
    const aim=Math.atan2(target.y-pl.y,target.x-pl.x);pl.weaponAim=aim;pl.attackFace=.25;copy._shotAim=aim;
    const list=(G.EnemyMgr?.all?.()||[]).filter(enemy=>enemy&&!enemy.dead&&enemy.hp>0&&distance(pl,enemy)<=e.range&&visible(pl,enemy,true)&&
      Math.abs(Math.atan2(Math.sin(Math.atan2(enemy.y-pl.y,enemy.x-pl.x)-aim),Math.cos(Math.atan2(enemy.y-pl.y,enemy.x-pl.x)-aim)))<=e.arc/2)
      .sort((a,b)=>distance(pl,a)-distance(pl,b)).slice(0,e.maxTargets);
    if(!list.length)return;
    for(const enemy of list)enemy.hurt(e.damage,'#eee4e7',enemy.x-pl.x,enemy.y-pl.y,0);
    copy.shotWait=e.interval;copy.flash=.09;shots++;
    G.FX?.slash?.(pl.x,pl.y,aim,e.range,e.arc,'#eee4e7',{melee:'impact',pal:'normal'});
    G.Audio?.sfx('shot',{kind:'melee',type:'normal',model:copy.model});
  }
  function tick(dt,pl,fireAllowed) {
    dt=Math.max(0,dt||0);
    if(G.PlayableArsenal?.active()&&(G.Game?.state!=='playing'||['levelup','armament','terminal','paused','finished','idle'].includes(G.Expedition?.state?.phase)))return;
    const timerDt=G.WeaponRevisionTrial?.active()?G.WeaponRevisionTrial.timerStep(dt):dt;
    shotWait=Math.max(0,shotWait-timerDt); switchRemaining=Math.max(0,switchRemaining-timerDt);
    if (!pl) return; currentPlayer=pl; pl.fieldWeapons=weapons;
    for (const w of weapons) {
      const e=sync(pl,w); w.flash=Math.max(0,(w.flash||0)-timerDt);
      if(infinite())w.shotWait=Math.max(0,(w.shotWait||0)-timerDt);
      if (w.reload>0) {
        w.reload=Math.max(0,w.reload-timerDt);
        if (w.reload===0) {
          w.ammo=e.capacity;G.Audio?.sfx?.('reloadDone');
          if(G.PlayableArsenal?.active())w.reloadExtraReady=true;
          if(G.WeaponRevisionTrial?.active())G.WeaponRevisionTrial.completeReload(w.id);
        }
      }
      const extra=G.WeaponRevisionTrial?.active()&&canFireRevisionExtra(pl,fireAllowed)
        ?G.WeaponRevisionTrial.advanceExtra(w,timerDt):null;
      if(extra)fireExtra(pl,w,e,extra);
      if(G.PlayableArsenal?.active()&&fireAllowed&&!pl.dead&&pl.hp>0)G.ArsenalAttacks.tick(w,timerDt,pl,e);
    }
    if(infinite()){
      if(pl.dead||!(pl.hp>0)||!fireAllowed)return;
      for(const copy of weapons){
        const e=effective(pl,copy);if(copy.reload>0||copy.shotWait>0)continue;
        if(G.PlayableArsenal?.active()){
          if(!e.ammoFree&&copy.ammo<=0){beginReload(pl,copy,e);continue;}
          const target=targetFor(pl,copy);if(target&&G.ArsenalAttacks.fire(pl,copy,e,target))shots++;continue;
        }
        if(e.family==='melee'){const target=targetFor(pl,copy);if(target)strike(pl,copy,e,target);continue;}
        if(copy.ammo<=0){beginReload(pl,copy,e);continue;}
        const target=targetFor(pl,copy);if(target)fire(pl,copy,e,target);
      }
      return;
    }
    const copy=active(); if (!copy||pl.dead||!fireAllowed||switchRemaining>0||shotWait>0) return;
    const e=effective(pl,copy); if (copy.reload>0) return;
    if (copy.ammo<=0) { beginReload(pl,copy,e); return; }
    const target=targetFor(pl); if (target) fire(pl,copy,e,target);
  }
  function switchTo(slot) {
    if(infinite())return false;
    const i=typeof slot==='number'?slot:weapons.findIndex(w=>w.id===slot);
    if(i<0||i>=weapons.length||i===activeIndex||switchRemaining>0)return false;
    activeIndex=i; switchRemaining=SWITCH_TIME; return true;
  }
  function configureMods(slot,ids) {
    if(infinite())return false;
    const i=typeof slot==='number'?slot:weapons.findIndex(w=>w.id===slot),w=weapons[i];
    if(!w||!Array.isArray(ids)||ids.length>2||new Set(ids).size!==ids.length)return false;
    const C=G.FieldCatalog;
    if(C?.validateMods&&!C.validateMods(w.model,ids))return false;
    if(C?.mods) for(const id of ids) if(!(C.mods[id]||C.mods.find?.(m=>m.id===id)))return false;
    const pl=currentPlayer,old=w.reloadTime;
    const phase=G.Expedition?.state?.phase;
    if (G.Expedition && !['idle','preparation','finished'].includes(phase)) return false; w.mods=ids.slice();
    if(pl){const e=effective(pl,w);if(w.reload>0&&old>0)w.reload=w.reload/old*e.reloadTime;w.reloadTime=e.reloadTime;w.ammo=Math.min(w.ammo,e.capacity);}
    return true;
  }
  function acquire(model,id){
    if(G.PlayableArsenal?.active()&&G.PlayableArsenal.get(model)?.fusionOnly)return false;
    if(!infinite()||!currentPlayer||currentPlayer.dead||!(currentPlayer.hp>0)||weapons.length!==1||
      typeof id!=='string'||!id.trim()||weapons.some(w=>w.id===id)||!Object.prototype.hasOwnProperty.call(G.FieldCatalog.models,model)||!G.FieldCatalog.validateMods(model,[]))return false;
    if(G.WeaponRevisionTrial?.active()&&!G.WeaponRevisionTrial.allowRuntimeAcquire(model,id))return false;
    const next=cloneLoadout([{model,id,mods:[]}])[0];sync(currentPlayer,next);weapons.push(next);currentPlayer.fieldWeapons=weapons;return true;
  }
  function replace(id,model,newId){
    if(G.PlayableArsenal?.active()&&G.PlayableArsenal.get(model)?.fusionOnly)return false;
    const index=weapons.findIndex(w=>w.id===id);
    if(G.MapTrial?.expanded!==true||G.Expedition?.state?.phase!=='terminal'||!currentPlayer||currentPlayer.dead||!(currentPlayer.hp>0)||
      currentPlayer.fieldWeapons!==weapons||index<0||typeof newId!=='string'||!newId.trim()||weapons.some(w=>w.id===newId)||
      !G.FieldCatalog.validateMods(model,[]))return false;
    const revision=G.WeaponRevisionTrial?.active()?G.WeaponRevisionTrial.replaceCopy(id,model,newId):null;
    if(G.WeaponRevisionTrial?.active()&&!revision?.ok)return false;
    const freshId=revision?.copy?.id||newId;
    const fresh=cloneLoadout([{id:freshId,model,mods:[]}])[0];sync(currentPlayer,fresh);weapons[index]=fresh;
    if(G.WeaponRevisionTrial?.active())G.WeaponRevisionTrial.syncCopy(fresh.id);
    return true;
  }
  function upgrade(id,branch) {
    const w=weapons.find(x=>x.id===id);
    if(G.PlayableArsenal?.active())return !!w&&!branch&&G.PlayableArsenal.upgrade(w);
    if(G.WeaponRevisionTrial?.active())return !!w&&!branch&&G.WeaponRevisionTrial.advanceCopy(id).ok;
    if(infinite())return !!w&&G.InfiniteProgression.upgrade(w,branch);
    if(!w||w.level>=5)return false; w.level++; return true;
  }
  function clearTemporary(pl) {
    currentPlayer=pl||currentPlayer;
    if(G.WeaponRevisionTrial?.active())G.WeaponRevisionTrial.resetProgress();
    else for(const w of weapons){w.level=1;w.pendingExtra=null;w.pendingProjection=null;if(infinite())w.branches=Object.fromEntries(G.InfiniteProgression.branches.map(k=>[k,0]));}
    if(infinite()&&pl)pl.infiniteTactical=null;
    if(pl){pl.tempStats={};if(G.FieldStats?.apply)G.FieldStats.apply(pl);}
  }
  function drawWeapon(ctx,pl,options={}) {
    if(!pl||pl.dead)return;
    if(G.PersonajesArt?.drawWeapons(ctx,pl,options,weapons))return;
    if(G.TrialWeaponArt?.draw(ctx,pl,options,weapons))return;
    const has=Object.prototype.hasOwnProperty.call(options||{},'behind'),behind=has?!!options.behind:null;
    const a=Number.isFinite(pl.weaponAim)?pl.weaponAim:Number.isFinite(pl.aim)?pl.aim:0,ca=Math.cos(a),sa=Math.sin(a),side=Math.PI/2;
    const x=pl.x+ca*7-Math.cos(a+side)*5,y=pl.y-9+sa*7-Math.sin(a+side)*5;
    const isBehind=sa<0;
    if(behind!==null&&isBehind!==behind)return;
    const w=active();ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle='#20252b';ctx.fillRect(-2,-2,12,5);ctx.fillStyle='#b8c2cb';ctx.fillRect(1,-3,9,3);ctx.fillStyle='#687681';ctx.fillRect(-1,1,4,5);ctx.restore();
    if(w?.flash>0){ctx.save();ctx.globalAlpha=Math.min(1,w.flash/.09);ctx.fillStyle='#ffd889';ctx.beginPath();ctx.arc(x+ca*10,y+sa*10,4,0,Math.PI*2);ctx.fill();ctx.restore();}
  }
  function getstate() {
    const pl=currentPlayer||G.Game?.player,list=weapons.map(w=>{const e=effective(pl,w);return {...w,mods:w.mods.slice(),...(infinite()?{branches:{...w.branches}}:{}),name:e.name||w.model,capacity:e.capacity,reloadTime:e.reloadTime,effective:e};}),w=list[activeIndex]||null;
    const ability=G.FieldAbilities?.state ? G.FieldAbilities.state(pl) : null;
    return {ammo:w?.ammo??0,capacity:w?.capacity??0,reload:w?.reload??0,shotWait,shots,activeIndex,switchRemaining,weapons:list,list2:list,
      sprintRemaining:ability?.remaining||0,sprintCooldown:ability?.cooldown||0,ability,currentability:ability};
  }
  function sprint(pl) { return G.FieldAbilities?.sprint?G.FieldAbilities.sprint(pl):false; }
  function exportData(){
    return {weapons:weapons.map(w=>({id:w.id,model:w.model,mods:w.mods.slice(),level:w.level,ammo:w.ammo,reload:w.reload,reloadTime:w.reloadTime,...(G.PlayableArsenal?.active()?{attackCount:w.attackCount||0,reloadExtraReady:!!w.reloadExtraReady,pendingExtra:w.pendingExtra?{...w.pendingExtra}:null,pendingProjection:w.pendingProjection?{...w.pendingProjection,seen:[...w.pendingProjection.seen]}:null}:{}),...(infinite()?{branches:{...w.branches},shotWait:w.shotWait}:{})})),
      activeIndex,shotWait,switchRemaining,shots,...(G.PlayableArsenal?.active()?{arsenalFusionUsed:!!currentPlayer?.arsenalFusionUsed}:{})};
  }
  function restoreData(data,pl){
    const next=cloneLoadout(data.weapons);
    if(infinite()&&(!Number.isInteger(data.activeIndex)||data.activeIndex<0||data.activeIndex>=next.length||![data.shotWait,data.switchRemaining,data.shots].every(n=>Number.isFinite(n)&&n>=0)))throw new Error("Invalid infinite combat state");
    weapons=next;currentPlayer=pl;activeIndex=data.activeIndex;shotWait=data.shotWait;switchRemaining=data.switchRemaining;shots=data.shots;aimTarget=null;
    pl.fieldWeapons=weapons;for(const w of weapons)sync(pl,w);
    if(G.PlayableArsenal?.active())pl.arsenalFusionUsed=!!data.arsenalFusionUsed;
  }
  function fusionPreview(){
    return {...G.PlayableArsenal.fusionBlocker(),used:!!currentPlayer?.arsenalFusionUsed,description:'F24: fusión pendiente de validar sala y poses. CC04 MAX + TE01 MAX.'};
  }
  function fuse(){
    if(!fusionPreview().ready||G.Game?.state!=='playing'||G.Expedition?.state?.phase!=='terminal'||!G.WeaponTerminal?.state.open)return false;
    const next=cloneLoadout([{model:'F24',id:`fusion:${weapons[0].id}:${weapons[1].id}`,mods:[],level:1}])[0];
    sync(currentPlayer,next);weapons.splice(0,2,next);activeIndex=0;currentPlayer.arsenalFusionUsed=true;return true;
  }
  return {reset,tick,switchTo,configureMods,acquire,replace,upgrade,clearTemporary,targetFor,drawWeapon,sprint,getstate,exportData,restoreData,fusionPreview,fuse,getweapons:()=>weapons,get state(){return getstate();}};
})();
