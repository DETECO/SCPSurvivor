/* Approved local operations menu for the account-free V2 field trial. */
G.OperationsMenu = (() => {
  const byId = id => document.getElementById(id);
  const roles = ['guard', 'medic'];
  const approvedArmasPath = 'assets/menus/approved-weapons-arm-vis-r1/';
  let root = null, ready = null, screen = 'home', initialized = false, approvedCatalogPromise = null;
  let observer = null, frame = 0, previousFrame = 0, previewReady = false;
  const animators = {};
  const sticker=()=>G.Settings?.get?.('sticker')===true;
  const portraitCache=new Map(),layers=new WeakMap();
  function layerFor(canvas){
    let l=layers.get(canvas);
    if(!l){l={body:document.createElement('canvas'),mask:document.createElement('canvas')};layers.set(canvas,l);}
    for(const tile of [l.body,l.mask])if(tile.width!==canvas.width||tile.height!==canvas.height){tile.width=canvas.width;tile.height=canvas.height;}
    return l;
  }
  function outline(ctx,source,mask,radius=2){
    const m=mask.getContext('2d');if(!m)return;
    m.clearRect(0,0,mask.width,mask.height);m.drawImage(source,0,0);
    m.globalCompositeOperation='source-in';m.fillStyle='#fff0cf';m.fillRect(0,0,mask.width,mask.height);m.globalCompositeOperation='source-over';
    for(const [x,y] of [[-radius,0],[radius,0],[0,-radius],[0,radius],[-1,-1],[1,-1],[-1,1],[1,1]])ctx.drawImage(mask,x,y);
    ctx.drawImage(source,0,0);
  }
  function rigPortrait(ctx,role){
    if(!G.ArchivoOperator)return false;
    let tile=portraitCache.get(role);
    if(!tile){
      tile=document.createElement('canvas');tile.width=G.ArchivoOperator.W;tile.height=G.ArchivoOperator.H;
      const paint=G.ArchivoOperator.create(),g=tile.getContext('2d');if(!g)return false;
      paint(g,role,'',0,0,{amber:.95,blue:.9},true);
      portraitCache.set(role,tile);
    }
    ctx.clearRect(0,0,128,112);ctx.imageSmoothingEnabled=false;
    ctx.drawImage(tile,10,0,178,156,0,0,128,112);return true;
  }

  function isEnabled() {
    const query = new URLSearchParams(window.location.search || '');
    return G.MapTrial?.enabled === true && (G.MapTrial.expanded===true||G.MapTrial.rewardRiftPractice===true) && G.LocalAccounts?.enabled !== true && !G.LocalAccounts?.user &&
      !query.has('cuentas') && query.get('interfaz') !== 'clasica';
  }

  function setSelect(id, value, allowed) {
    if (!allowed.includes(value)) return false;
    const select = byId(id);
    if (!select) return false;
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  function selectSoldier(id) {
    if (!setSelect('field-role', id, roles)) return false;
    try { localStorage.setItem('scp-survivor.archivo.role', id); } catch {}
    return true;
  }

  function currentRole() { return roles.includes(byId('field-role')?.value) ? byId('field-role').value : 'guard'; }
  function roleData(id = currentRole()) { return G.FieldCatalog.soldiers[id] || G.FieldCatalog.soldiers.guard; }
  function roleName(id = currentRole()) { return roleData(id).name; }
  function abilityName(id = currentRole()) { return roleData(id).ability === 'heal' ? 'Primeros auxilios' : 'Sprint'; }
  function statText(id) {
    const soldier = roleData(id);
    const stats = G.FieldStats.player({ baseMaxHp: soldier.maxHp, maxHp: soldier.maxHp, training: {}, tempStats: {} });
    return `Vida base ${Math.round(stats.maxHp)} · Velocidad ${Math.round(soldier.speed * stats.spdMul)}`;
  }

  function graphicsMode() {
    const selected = byId('character-resolution')?.value;
    if (selected === '16' || selected === '32') return selected;
    return G.TrialVisuals?.mode === '16' ? '16' : '32';
  }

  function approvedWeaponModels(catalog = window.MENU_APPROVED_WEAPONS) {
    if (catalog?.source !== 'ARM-VIS-001/R1' || catalog.status !== 'visually_approved_not_integrated' || !Array.isArray(catalog.entries)) return [];
    return catalog.entries.map(asset => {
      const image = graphicsMode() === '16' ? asset.image16 : asset.image32;
      if (!asset.approved || asset.approvalScope !== 'visual_design' || !image) return null;
      return {
        id: asset.id,
        name: asset.name,
        tier: asset.tier,
        category: asset.category,
        image,
        approved: true,
      };
    }).filter(Boolean);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }

  function approvedWeaponCardsMarkup(catalog = window.ARMAS_CATALOGO) {
    const entries = approvedWeaponModels(catalog);
    if (!entries.length) return '<p class="operations-catalog-status" role="status">No se pudo cargar el catálogo visual aprobado.</p>';
    return entries.map(entry => `<article class="operations-approved-weapon-card" data-approved-weapon="${escapeHtml(entry.id)}"><img src="${escapeHtml(entry.image)}" width="16" height="16" alt="" aria-hidden="true"><div><h3>${escapeHtml(entry.name)}</h3><p>${escapeHtml(entry.tier)} · ${escapeHtml(entry.category)}</p></div></article>`).join('');
  }

  function loadApprovedWeaponCatalog() {
    if (window.MENU_APPROVED_WEAPONS) return Promise.resolve(window.MENU_APPROVED_WEAPONS);
    if (!approvedCatalogPromise) approvedCatalogPromise = fetch(`${approvedArmasPath}catalog.json`, { cache: 'no-store' })
      .then(response => { if (!response.ok) throw new Error('Catálogo ARMAS no disponible'); return response.json(); })
      .catch(() => null);
    return approvedCatalogPromise;
  }

  function template() {
    return `<div class="operations-heading">
      <div class="operations-brand"></div>
      <span class="operations-stamp">EXPEDICIÓN · CUATRO SECTORES</span>
    </div>
    <div class="operations-screen" data-screen="home">
      <div class="operations-home-layout">
        <div class="archivo-scene" aria-hidden="true">
          <i class="archivo-light"></i><i class="archivo-dust"></i>
          <i class="archivo-reflection"></i><i class="archivo-agent"></i><i class="archivo-fog"></i>
        </div>
        <section class="operations-stage" aria-labelledby="operations-selected-title">
          <h2 id="operations-selected-title">Operador</h2>
          <div class="operations-main-actor">
            <canvas class="operations-main-preview" width="128" height="112" role="img" aria-label="Retrato del soldado seleccionado"></canvas>
            <p class="operations-selected-name"></p><p class="operations-selected-ability"></p>
          </div>
          <div class="operations-role-cards" aria-label="Elegir soldado">
            <button class="operations-role-card" type="button" data-role="guard" aria-pressed="false"><canvas class="operations-preview-canvas operations-mini-preview" data-role="guard" width="96" height="88" aria-hidden="true"></canvas><span>Guardia</span></button>
            <button class="operations-role-card" type="button" data-role="medic" aria-pressed="false"><canvas class="operations-preview-canvas operations-mini-preview" data-role="medic" width="96" height="88" aria-hidden="true"></canvas><span>Médico</span></button>
          </div>
        </section>
        <section class="operations-actions" aria-label="Acciones de expedición">
          <div class="umbral-title" role="heading" aria-level="1"><span>Archivo clasificado</span><p>Operación <b>UMBRAL</b></p><strong>SCP <span>SURVIVOR</span></strong></div>
          <div class="operations-start-slot"></div>
          <nav class="operations-nav" aria-label="Menú de operaciones">
            <button type="button" data-open-screen="soldiers"><span class="operations-icon" aria-hidden="true"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M8 27V20a16 16 0 0 1 32 0v7h4v8h-9v-8H13v8H4v-8zM17 31h14v10H17z"/></svg></span><span>Soldados</span></button>
            <button type="button" data-open-screen="weapons"><span class="operations-icon" aria-hidden="true"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M5 12h37v12H26l-4 17H12l4-17H5zM33 8h6v5h-6z"/></svg></span><span>Equipo</span></button>
            <button type="button" data-open-screen="guide"><span class="operations-icon" aria-hidden="true"><svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="4"><circle cx="24" cy="24" r="15"/><path d="M24 1v14M24 33v14M1 24h14M33 24h14"/></g></svg></span><span>Guía</span></button>
            <button type="button" data-open-screen="settings"><span class="operations-icon" aria-hidden="true"><svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="7"><circle cx="24" cy="24" r="13"/><path d="M24 2v8M24 38v8M2 24h8M38 24h8M8 8l6 6M34 34l6 6M8 40l6-6M34 14l6-6"/></g><circle cx="24" cy="24" r="5" fill="currentColor"/></svg></span><span>Ajustes</span></button>
          </nav>
          <button class="operations-weapon-summary" type="button" data-open-screen="weapons"><img alt="" width="52" height="52"><span><small>Arma inicial</small><b></b></span></button>
        </section>
      </div>
    </div>
    <section class="operations-screen" data-screen="soldiers" hidden aria-labelledby="operations-soldiers-title">
      <div class="operations-subhead"><div><h2 id="operations-soldiers-title">Soldados</h2><p>Elige a quién llevarás a la expedición.</p></div></div>
      <div class="operations-soldier-layout">
        <div class="operations-role-cards operations-role-cards-large" aria-label="Elegir soldado">
          <button class="operations-role-card" type="button" data-role="guard" aria-pressed="false"><canvas class="operations-preview-canvas operations-mini-preview" data-role="guard" width="112" height="104" aria-hidden="true"></canvas><span>Guardia</span><small>Sprint</small></button>
          <button class="operations-role-card" type="button" data-role="medic" aria-pressed="false"><canvas class="operations-preview-canvas operations-mini-preview" data-role="medic" width="112" height="104" aria-hidden="true"></canvas><span>Médico</span><small>Primeros auxilios</small></button>
        </div>
        <div class="operations-soldier-detail">
          <div class="operations-detail-stage"><canvas class="operations-preview-canvas operations-soldier-preview" data-role="selected" width="180" height="190" aria-label="Vista del soldado elegido"></canvas><p class="operations-selected-name"></p><p class="operations-selected-ability"></p></div>
          <div class="operations-detail-card"><h3>Habilidad</h3><p class="operations-detail-ability"></p></div>
          <div class="operations-detail-card"><span>Vida base</span><strong class="operations-health"></strong></div>
          <div class="operations-detail-card"><button class="operations-detail-weapon" type="button" data-open-screen="weapons"><span>Arma inicial</span><strong class="operations-weapon-name"></strong><small>Ver catálogo de armas</small></button></div>
        </div>
      </div>
      <div class="operations-footer-actions"><button type="button" class="operations-confirm" data-confirm-soldier>Confirmar Guardia</button></div>
    </section>
    <section class="operations-screen" data-screen="weapons" hidden aria-labelledby="operations-weapons-title">
      <div class="operations-subhead"><div><h2 id="operations-weapons-title">Armas aprobadas</h2><p>Vista previa de diseños y de la fusión F24.</p></div></div>
      <div class="operations-weapon-grid"></div>
    </section>
    <section class="operations-screen" data-screen="guide" hidden aria-labelledby="operations-guide-title">
      <div class="operations-subhead"><div><h2 id="operations-guide-title">Guía de expedición</h2><p>Un solo recorrido por cuatro sectores.</p></div></div>
      <div class="operations-practice-grid">
        <article class="operations-practice-card"><span class="operations-icon" aria-hidden="true">01</span><strong>Complejo Liminal</strong><small>Entra con tu soldado y tu arma. Después recorrerás la Dársena, el Invernadero y el Archivo en orden variable.</small></article>
        <article class="operations-practice-card"><span class="operations-icon" aria-hidden="true">02</span><strong>Avanza por la puerta</strong><small>Derrota al Custodio y cruza cuando se abra la puerta a los cinco minutos. Conservas tu equipo. Las grietas te devuelven a la misma zona.</small></article>
      </div>
      <h3 class="archivo-section-title">Expedientes de entidades</h3>
      <div class="archivo-sectors" role="group" aria-label="Expedientes por sector">
        <button type="button" data-dossier="m01">Liminal</button>
        <button type="button" data-dossier="m02">Dársena</button>
        <button type="button" data-dossier="m03">Invernadero</button>
        <button type="button" data-dossier="m04">Archivo</button>
      </div>
      <div class="archivo-threats" aria-live="polite"></div>
    </section>
    <section class="operations-screen" data-screen="settings" hidden aria-labelledby="operations-settings-title">
      <div class="operations-subhead"><div><h2 id="operations-settings-title">Ajustes</h2><p>Audio, ambiente, rendimiento y controles.</p></div></div>
      <div class="operations-settings-display"></div>
    </section>`;
  }

  function hideLegacy(panel) {
    for (const node of panel.querySelectorAll('#technical-intro, #technical-account-hint, #account-panel, .loadout-editor, #rift-test-note, #map-test-note, #chest-test-note, #b3-test-note, #infinite-test-note, #expanded-test-note, #visual-style-note, #expanded-practices, .map-trial-link')) node.hidden = true;
  }

  function buildApprovedWeaponCards() {
    const host = root.querySelector('.operations-weapon-grid');
    host.innerHTML = '<p class="operations-catalog-status" role="status">Cargando diseños aprobados…</p>';
    loadApprovedWeaponCatalog().then(catalog => {
      if (host.isConnected) host.innerHTML = approvedWeaponCardsMarkup(catalog);
    });
  }

  // Preserve the previous gallery as a fallback if the new armory cannot mount.
  function mountArmory() {
    const screen = root?.querySelector('[data-screen="weapons"]');
    if (!screen || !G.Armory014?.mount) return false;
    const previous = Array.from(screen.children);
    const host = document.createElement('div');
    host.className = 'operations-armory-slot';
    screen.append(host);
    try {
      const controller = G.Armory014.mount(host, { onBack: () => setScreen('home') });
      if (!controller) { host.remove(); return false; }
      previous.forEach(node => { node.hidden = true; });
      return true;
    } catch (error) {
      host.remove();
      console.warn('[SCP Survivor] No se pudo abrir la armería; se conserva la galería anterior.', error);
      return false;
    }
  }

  // The briefing screens share one dock. The home controls stay in place.
  function mountDock() {
    const dock = document.createElement('nav');
    dock.className = 'archivo-dock';
    dock.setAttribute('aria-label','Navegación de archivo');
    const home = root.querySelector('[data-armory-back]') || document.createElement('button');
    home.type = 'button';
    home.className = 'operations-back';
    home.setAttribute('aria-label','Inicio');
    if (!home.hasAttribute('data-armory-back')) home.dataset.openScreen = 'home';
    home.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M3 21 24 4l21 17-5 6-3-3v19H27V30h-6v13H11V24l-3 3Z"/></svg><span>Inicio</span>';
    dock.append(home);
    for (const entry of root.querySelectorAll('.operations-nav button')) dock.append(entry.cloneNode(true));
    root.append(dock);
    return dock;
  }

  function dossiers(key) {
    const data = G.MonstruosUmbral;
    const tips = {
      dash:'Carga en línea recta. Sal de la franja antes del impacto.',
      sector:'Ataque en abanico. Rodea el costado o retrocede.',
      projectile:'Lanza un proyectil. Cambia de dirección al ver el aviso.',
      pulse:'Pulso de proximidad. Sal del círculo de peligro.',
      double:'Dos golpes. Espera el segundo antes de acercarte.',
      lane:'Golpe frontal. Esquiva hacia un costado.',
      arc:'Barrido en arco. Mantén la distancia durante el ataque.'
    };
    return (data?.pools[key] || []).map(id => {
      const enemy = data.defs[id], kind = G.MonstruosUmbralAI?.profiles[id]?.kind;
      return `<article class="archivo-threat"><i aria-hidden="true"><img alt="" src="assets/monstruos-umbral/32/${id}/Attack.png"></i><div><h3>${escapeHtml(enemy.name)}</h3><p>${tips[kind] || 'Observa el aviso de ataque.'}</p></div></article>`;
    }).join('');
  }
  function showDossier(key) {
    const list = root.querySelector('.archivo-threats');
    if (list.dataset.map === key) return;
    list.dataset.map = key;
    list.innerHTML = dossiers(key);
    for (const button of root.querySelectorAll('[data-dossier]'))
      button.setAttribute('aria-pressed',String(button.dataset.dossier === key));
  }

  function setScreen(next) {
    if (!['home', 'soldiers', 'weapons', 'guide', 'settings'].includes(next)) return false;
    if(screen==='settings' && next!=='settings' && G.ArchivoSettings && !G.ArchivoSettings.canLeave(()=>setScreen(next)))return false;
    if(screen!=='settings' && next==='settings')G.ArchivoSettings?.open();
    screen = next;
    for (const node of root.querySelectorAll('.operations-screen')) node.hidden = node.dataset.screen !== screen;
    update(); syncPreview();
    const dock = root.querySelector('.archivo-dock');
    dock.hidden = screen === 'home';
    for (const button of dock.querySelectorAll('[data-open-screen]')) {
      if (button.dataset.openScreen === screen) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    }
    if (screen === 'guide') showDossier(root.querySelector('.archivo-threats').dataset.map || 'm01');
    const visible = root.querySelector(`[data-screen="${screen}"]`);
    visible.scrollTop = 0;
    const heading = visible.querySelector('#f1-terminal-title') || visible.querySelector('#armory-014 h2') || visible.querySelector('h2');
    if (heading && screen !== 'home') {
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    } else if (dock.contains(document.activeElement)) byId('btn-technical-start')?.focus({preventScroll:true});
    return true;
  }

  function update() {
    if (!root) return;
    const shortcut = byId('gacha-trial-open');
    if (shortcut && shortcut.textContent !== 'Gacha') shortcut.textContent = 'Gacha';
    const role = currentRole(), soldier = roleData(role);
    root.dataset.operator=role;
    root.dataset.sticker=String(sticker());
    portrait(root.querySelector('.operations-stage .operations-main-preview'),role);
    const name = soldier.name, ability = abilityName(role);
    for (const node of root.querySelectorAll('.operations-selected-name')) node.textContent = name.toUpperCase();
    for (const node of root.querySelectorAll('.operations-selected-ability')) node.textContent = ability;
    root.querySelector('.operations-detail-ability').textContent = ability === 'Sprint'
      ? 'Aumenta tu velocidad durante 2 s.' : 'Recupera vida durante la expedición.';
    root.querySelector('.operations-health').textContent = statText(role).replace(/^Vida base /, '').split(' · ')[0];
    root.querySelector('.operations-confirm').textContent = `Confirmar ${name}`;
    const catalog = G.Armory014?.getCards?.() || [];
    const equipped = catalog.find(card => card.model === byId('loadout-weapon-0')?.value);
    const loadout = root.querySelector('.operations-weapon-summary');
    loadout.querySelector('b').textContent = equipped?.name || 'Elegir arma';
    const image = loadout.querySelector('img');
    image.hidden = !equipped;
    if (equipped) image.src = G.Armory014.imageFor(equipped);
    const summary = catalog.length ? `${catalog.length} diseños · ${catalog.filter(card => card.selectable).length} equipables` : 'Ver catálogo';
    for (const node of root.querySelectorAll('.operations-weapon-name')) node.textContent = equipped?.name || summary;
    for (const button of root.querySelectorAll('.operations-role-card')) button.setAttribute('aria-pressed', String(button.dataset.role === role));
  }

  // Pixel portrait in three-quarter view. Paint once per role at native resolution.
  function portrait(canvas, role) {
    if(!canvas)return;
    const key=role+':'+sticker();
    if(canvas.dataset.painted===key)return;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    canvas.dataset.painted=key;
    if(sticker()&&rigPortrait(ctx,role))return;
    const medic = role === 'medic';
    const ink='#050e13', seal='#0a1a20', iron='#1c3339', edge='#516768';
    const [dark,lo,mid,hi,rim] = medic ?
      ['#243b47','#506876','#869f9f','#becfc8','#f1fff8'] :
      ['#102329','#1c343a','#2a4247','#4e6a69','#9bbab3'];
    const [deep,glow,hot,white]=medic ?
      ['#07656c','#16c6bd','#3afadc','#d1ffff'] :
      ['#99481d','#f17623','#ff9c36','#fff0aa'];
    const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const slope=(x,y,w,h,sign,c)=>{for(let i=0;i<h;i++)r(x+Math.floor(i*sign),y+i,w,1,c);};
    const plate=(x,y,w,h,cut,c)=>{
      for(let i=0;i<h;i++){
        const inset=Math.max(0,cut-Math.min(i,h-i-1));
        r(x+inset,y+i,w-2*inset,1,c);
      }
    };
    ctx.clearRect(0,0,128,112);
    // Pack, whip antenna, coiled radio lead.
    r(104,17,2,51,ink);r(104,16,1,24,edge);r(103,13,4,8,seal);r(103,13,3,1,hi);
    r(102,48,6,20,ink);r(103,49,2,11,edge);
    plate(70,58,46,58,6,ink);plate(72,60,42,30,5,iron);
    r(83,60,24,1,edge);r(109,63,3,19,seal);
    for(let i=0;i<9;i++)r(92,65+i*2,14,1,ink);
    plate(19,62,66,44,8,ink);plate(20,64,63,38,8,iron);
    slope(20,69,5,16,-.8,hi);slope(22,69,5,18,-.8,seal);
    plate(35,57,50,40,10,ink);plate(47,62,29,20,4,seal);
    for(let i=0;i<6;i++)slope(51+i*4,70,2,12,.33,iron);
    // Segmented carrier and reinforced shoulder.
    plate(8,80,111,53,11,ink);plate(12,82,100,49,10,seal);
    slope(12,94,28,20,-.55,lo);slope(12,94,2,20,-.55,rim);
    slope(22,84,11,30,-.42,ink);slope(23,85,6,30,-.42,iron);
    slope(48,83,39,32,.35,iron);slope(51,85,34,30,.35,seal);
    for(let i=0;i<4;i++){r(33,91+6*i,27,4,ink);r(34,91+6*i,24,1,edge);}
    slope(72,74,16,40,-.5,ink);slope(72,75,13,40,-.5,mid);
    slope(74,77,8,40,-.5,lo);slope(72,75,2,40,-.5,hi);
    for(let i=0;i<6;i++)r(73-i*3,78+i*6,8,2,iron);
    plate(56,91,16,15,2,ink);plate(57,92,14,12,1,edge);r(59,94,10,8,ink);
    r(61,95,6,4,mid);r(64,101,2,2,glow);
    plate(78,78,42,47,10,ink);plate(81,80,38,44,9,mid);
    plate(86,85,32,31,6,lo);plate(88,89,26,22,4,dark);
    slope(82,88,3,20,-.2,hi);slope(108,80,2,10,1,rim);r(91,80,17,1,hi);
    r(91,91,18,13,ink);r(92,92,16,11,iron);
    if(medic){ r(98,92,5,11,'#e75a47');r(94,95,13,5,'#ff6656'); }
    else{for(let i=0;i<3;i++)slope(96+i*4,94,2,7,-.5,hot);}
    // Helmet shell cut from overlapping plates.
    plate(29,8,61,63,15,ink);plate(31,10,57,49,13,mid);
    plate(38,12,51,44,12,lo);plate(61,14,26,43,10,dark);
    r(32,29,54,25,ink);r(36,23,43,4,hi);r(47,10,24,2,rim);
    slope(44,11,2,13,-1,rim);slope(49,12,7,12,-.62,hi);
    slope(66,11,2,12,.55,iron);slope(68,11,2,11,.6,hi);
    slope(76,11,2,13,1,hi);r(87,24,1,16,rim);
    plate(25,26,53,11,3,ink);r(29,27,41,2,hi);r(27,29,37,3,lo);
    plate(40,18,18,14,3,ink);r(42,20,14,10,iron);r(43,21,11,2,edge);
    r(44,24,9,4,seal);r(46,25,4,1,hi);r(46,29,5,1,ink);
    if(medic){r(58,16,10,3,'#cc453d');r(61,13,4,9,'#f36253');}
    else{r(60,19,7,2,hot);r(60,21,7,1,deep);}
    // Amber / cyan visor with stepped hot edges and directional reflections.
    plate(26,34,45,24,5,seal);plate(28,35,40,19,4,ink);
    plate(29,36,37,15,3,deep);plate(30,37,35,12,2,glow);
    r(31,38,28,6,hot);r(31,39,19,4,white);r(34,37,10,2,white);
    slope(44,37,3,11,-.55,white);slope(48,37,1,11,-.55,white);
    slope(59,37,6,11,-.58,deep);r(53,38,11,2,hot);
    r(53,46,4,1,hot);r(36,48,13,1,hot);r(34,51,19,1,glow);
    r(27,39,1,8,white);r(67,40,1,6,glow);
    // Radio headset, rails and filter mask.
    plate(72,30,20,29,4,ink);plate(74,31,16,26,3,lo);
    r(76,32,11,2,hi);r(76,37,11,16,iron);r(78,39,8,12,ink);
    r(77,42,7,5,mid);r(77,42,6,1,rim);r(81,54,4,1,hot);
    r(70,28,13,2,edge);r(69,31,3,21,iron);
    r(90,36,1,15,hi);r(88,46,1,7,rim);
    slope(69,50,6,19,-.85,ink);slope(68,51,4,17,-.85,mid);slope(67,51,1,16,-.85,hi);
    plate(28,50,30,25,6,ink);plate(30,52,26,20,4,iron);
    slope(36,51,8,8,-.5,edge);slope(37,51,2,7,-.5,hot);
    plate(29,58,14,16,3,ink);r(30,60,2,11,hi);
    for(let i=0;i<5;i++)r(32,60+2*i,9,1,edge);
    plate(44,57,19,18,5,ink);plate(45,58,16,15,4,edge);
    plate(47,59,13,13,4,seal);plate(49,61,9,9,2,ink);
    for(let i=0;i<3;i++)r(50,63+i*2,7,1,mid);
    r(47,59,6,1,glow);r(39,74,8,1,iron);
    // Short, broken highlights on the harness and tiny metal rivets.
    for(const [x,y] of [[80,26],[74,35],[88,56],[57,70],[90,85],[112,89],[62,93],[24,89],[33,27],[57,24],[50,56],[103,64]]){
      r(x-1,y,3,2,seal);r(x,y,1,1,rim);
    }
    for(let i=0;i<12;i++){r(23-i,71+i,2,1,hot);r(78+i,76-i,2,1,edge);}
    r(21,70,9,1,glow);r(30,27,9,1,white);
  }

  function canvasVisible(canvas) {
    const page = canvas.closest('.operations-screen');
    return !!page && !page.hidden;
  }

  function drawPreview(canvas) {
    if (!canvasVisible(canvas) || !canvas.offsetWidth) return;
    const role = canvas.dataset.role === 'selected' ? currentRole() : canvas.dataset.role;
    const dex = role === 'medic' ? 'medic01' : 'guard01';
    const animator = animators[role], ctx = canvas.getContext('2d');
    if (!animator || !ctx) return;
    const still = G.OperadoresUmbral?.preview && graphicsMode() !== '16';
    const outlined=sticker(),key=role+':'+outlined+':'+graphicsMode();
    if(still&&canvas.dataset.painted===key)return;
    canvas.dataset.painted=still?key:'';
    const scale = Math.max(1, Math.min(2.4, canvas.height / 68));
    animator.scale = scale;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    const l=outlined?layerFor(canvas):null;
    const body=l?l.body.getContext('2d'):ctx;
    if(!body)return;
    if(l){body.clearRect(0,0,canvas.width,canvas.height);body.imageSmoothingEnabled=false;}
    if (still) {
      const unit = Math.min(canvas.width,canvas.height)/48;
      body.save();
      body.translate((canvas.width-48*unit)/2, (canvas.height-48*unit)/2);
      body.scale(unit,unit);
      G.OperadoresUmbral.preview(body,role==='medic'?'medico':'guardia',7,0,false);
      body.restore();
      if(l)outline(ctx,l.body,l.mask,Math.max(1,Math.round(unit*.6)));
      return;
    }
    const x = Math.round(canvas.width / 2), y = canvas.height - Math.max(10, Math.round(12 * scale));
    G.Sprites.drawShadow(ctx, dex, x, y, scale);
    animator.draw(body, x, y, { color: '#aab5a7' });
    if(l)outline(ctx,l.body,l.mask,2);
  }

  function hostVisible() {
    return !!root && !!ready && !ready.hidden && !root.closest('[hidden]');
  }

  function shouldAnimate() { return hostVisible() && (screen === 'home' || screen === 'soldiers'); }

  function stopPreview() {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0; previousFrame = 0;
  }

  function renderPreview(now) {
    frame = 0;
    if (!shouldAnimate()) return;
    const dt = previousFrame ? Math.min(.08, Math.max(0, (now - previousFrame) / 1000)) : 0;
    previousFrame = now;
    for (const animator of Object.values(animators)) animator.update(dt);
    for (const canvas of root.querySelectorAll('.operations-preview-canvas')) drawPreview(canvas);
    frame = window.requestAnimationFrame(renderPreview);
  }

  function syncPreview() {
    if (!previewReady || !shouldAnimate() || frame) return;
    previousFrame = 0;
    frame = window.requestAnimationFrame(renderPreview);
    if (!shouldAnimate()) stopPreview();
  }

  async function preloadPreviews() {
    for (const role of roles) {
      const dex = role === 'medic' ? 'medic01' : 'guard01';
      animators[role] = new G.Sprites.Animator(dex, 1, false);
      animators[role].loop('Walk');
    }
    await Promise.all([
      G.Sprites.preload(['guard01', 'medic01'], 8000),
      G.PersonajesArt?.preload?.() || Promise.resolve(),
    ]);
    previewReady = true;
    syncPreview();
  }

  function init(operator) {
    if (!isEnabled()) return false;
    if (initialized) return true;
    ready = byId('technical-ready');
    const panel = ready?.querySelector('.panel');
    const host = byId('technical-home') || panel;
    const startButton = byId('btn-technical-start');
    if (!ready || !host || !panel || !startButton) return false;

    initialized = true;
    root = document.createElement('section');
    root.id = 'operations-menu'; root.className = 'operations-menu umbral';
    root.innerHTML = template();
    host.classList.add('operations-host');
    document.body.dataset.operationsMenu='true';
    host.append(root);
    hideLegacy(panel);

    const brand = root.querySelector('.operations-brand');
    for (const selector of ['.eyebrow', 'h1', '.developer-credit']) {
      const node = panel.querySelector(selector);
      if (node && !root.contains(node)) brand.append(node);
    }
    brand.querySelector('h1').textContent = 'SCP SURVIVOR';
    brand.querySelector('.eyebrow').textContent = 'OPERACIÓN UMBRAL';
    const startSlot = root.querySelector('.operations-start-slot');
    startButton.textContent = G.RiftExpedition?.practice ? 'Iniciar práctica de grietas' : G.MapTrial.quick ? 'Iniciar práctica rápida' : G.MapTrial.rewardRiftPractice ? 'Iniciar prueba de grieta' : G.MapTrial.chestPractice ? 'Iniciar prueba de cofres' : 'Iniciar expedición';
    startButton.classList.add('operations-expedition-start');
    startSlot.append(startButton);G.RiftPractice?.initUI();

    const graphics = byId('character-graphics');
    if (graphics) { graphics.hidden = false; root.querySelector('.operations-settings-display').append(graphics); }
    buildApprovedWeaponCards();
    mountArmory();
    mountDock();
    root.addEventListener('keydown', event => {
      if (event.key === 'Escape' && screen !== 'home' && !event.defaultPrevented && event.target.tagName !== 'SELECT') {
        event.preventDefault();
        setScreen('home');
      }
    });

    root.addEventListener('click', event => {
      const dossier = event.target.closest('[data-dossier]');
      if (dossier) { showDossier(dossier.dataset.dossier); return; }
      const role = event.target.closest('[data-role]');
      if (role && root.contains(role)) { selectSoldier(role.dataset.role); return; }
      const confirm = event.target.closest('[data-confirm-soldier]');
      if (confirm) { setScreen('home'); return; }
      const open = event.target.closest('[data-open-screen]');
      if (open && root.contains(open)) setScreen(open.dataset.openScreen);
    });
    byId('field-role')?.addEventListener('change', update);
    // Restore only in the normal launcher, preserving explicit test/loadout URLs.
    if (!new URLSearchParams(location.search).has('prueba')) {
      try {
        const saved = localStorage.getItem('scp-survivor.archivo.role');
        if (roles.includes(saved)) setSelect('field-role', saved, roles);
      } catch {}
    }
    byId('loadout-weapon-0')?.addEventListener('change', update);
    update();
    setScreen('home');
    if (typeof window.MutationObserver === 'function') {
      let wasVisible = hostVisible();
      observer = new window.MutationObserver(() => {
        const visible = hostVisible();
        if (!visible && wasVisible) G.ArchivoSettings?.abandon();
        if (visible && !wasVisible) setScreen('home');
        wasVisible = visible;
        if (!visible) stopPreview(); else syncPreview();
      });
      observer.observe(ready, { attributes: true, attributeFilter: ['hidden'] });
    }
    G.ArchivoLive?.init(root,ready,operator);
    G.ArchivoSettings?.init(root);
    G.Settings?.on?.(key=>{if(key==='sticker'){update();syncPreview();}});
    preloadPreviews().catch(() => { previewReady = false; stopPreview(); });
    return true;
  }

  return { init, isEnabled, approvedWeaponModels, approvedWeaponCardsMarkup, selectSoldier, showScreen: setScreen, render: update, portrait };
})();
