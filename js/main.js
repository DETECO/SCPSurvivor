/* Arranque local P01. La aplicación completa sigue pendiente de sus fases. */
(() => {
  const NEED = ['U', 'Settings', 'Input', 'Touch', 'Sprites', 'Camera', 'Tiles', 'World',
                'Player', 'Weather', 'EnemyMgr', 'Projectiles', 'FX', 'Content', 'FieldCatalog', 'PlayableArsenal', 'FieldStats', 'FieldAbilities', 'FieldLoadout', 'DimensionalRifts', 'InventoryModel', 'InventoryTrial', 'TechnicalUI', 'FieldCombat', 'ContainmentAI', 'BiologicalAI', 'ContainmentBoss', 'SectorMaps', 'FieldUpgrades', 'WeaponTerminal', 'ExpandedPractice', 'ExpandedUI', 'FieldRadar', 'CharacterCatalog', 'PersonajesArt', 'AF01ApprovedArt', 'ApprovedFieldWeaponArt', 'ArsenalWeaponArt', 'Expedition', 'Game', 'LocalAccounts', 'RunCheckpoint', 'RunContinuity', 'AccountUI','SceneR7','SceneM01A','SceneM01P1','RiftDirector','WeaponRevisionR1','WeaponRevisionTrial','OperationsMenu','RiftVisuals','CornerHUD'];
  async function boot() {
    const miss = NEED.filter(k => !window.G || !G[k]);
    if (miss.length) {
      const el = document.getElementById('boot');
      el.hidden = false; el.textContent = 'No se cargaron todos los módulos. Recarga la página.';
      console.error('[SCP Survivor] faltan módulos:', miss.join(', ')); return;
    }
    if (G.LOCAL_TECHNICAL_MODE !== true || G.ENABLE_CLOUD !== false || G.ENABLE_MULTIPLAYER !== false
        || G.ENABLE_SOCIAL !== false || G.ENABLE_SIGNUPS !== false || G.FIREBASE_CONFIG !== null) {
      G.TechnicalUI.fail(new Error('La escena requiere configuración local sin servicios')); return;
    }
    try {
      const el=id=>document.getElementById(id);
      G.Content.install(); G.TrialVisuals.install(); G.MonstruosUmbral.install();
      const maps=[],art=[];
      if(G.MapTrial?.expanded||G.MapTrial?.rewardRiftPractice)maps.push(G.SceneR7);
      if(G.SceneM01P1.active())maps.push(G.SceneM01P1);
      if(G.SceneP1Full.active()){maps.push(G.SceneP1Full);art.push(G.MonstruosUmbralArt);}
      art.push(G.AF01ApprovedArt);
      // Count finished startup units, including initialization and the final UI mount.
      const images=['marca','puesto-limpio','guardia','retrato','sello','niebla','metal','rejilla','rojo','boton','base'];
      const total=2+images.length+art.length+maps.length;
      let done=0;
      function advance(){
        const percent=Math.floor(100*++done/total);
        el('access-progress').value=percent;
        el('access-percent').textContent=percent+'%';
      }
      advance();
      el('access-step').textContent='Preparando el sector...';
      el('access-art').textContent='Verificando';
      el('access-world').textContent='En curso';
      let operator;
      const menu=Promise.all(images.map(async name=>{
        const img=new Image();
        img.src='assets/archivo/'+name+'.png';
        await img.decode();
        G.ArchivoAmbiente?.setAsset?.(name,img);
        if(name==='guardia') operator=img;
        advance();
      }));
      menu.catch(()=>{}); // observed again after the map sequence
      for(const group of maps){await group.preload();advance();}
      el('access-world').textContent='Listo';
      for(const group of art){await group.preload();advance();}
      await menu;
      el('access-art').textContent='Listos';
      el('access-step').textContent='Abriendo archivo...';
      G.ApprovedFieldWeaponArt.preload();G.RiftPowerArt.preload();
      G.ArsenalWeaponArt.preload();
      G.Game.init({ technical: true }); G.TechnicalUI.init(); G.InventoryTrial.init(); G.AccountUI.init(); G.TrialVisuals.initUI(); G.OperationsMenu.init(operator); G.GachaTrialUI?.init(); G.Lobby014?.init(); G.OperationsMenu.render();
      advance();
      requestAnimationFrame(()=>requestAnimationFrame(()=>{if(el('access-progress')) el('boot').hidden=true;}));
      // OperationsMenu owns the start action. Loading an atlas must never relabel it.
    } catch (e) { G.TechnicalUI.fail(e); }
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot);
  else boot();
})();
