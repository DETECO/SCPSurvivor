/* MEN-008-C. The simulation owns the clocks, loadout, ability and radar. */
G.CornerHUD = (() => {
  const el = id => document.getElementById(id);
  let initialized = false;
  function node(tag, id, text) {
    const value = document.createElement(tag); value.id = id;
    if (text) value.textContent = text;
    return value;
  }
  function meter(id, label) {
    const group = node('span', id + '-group'), text = node('span', id + '-text');
    const bar = node('progress', id); bar.setAttribute('aria-label', label);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 44 44'); svg.setAttribute('aria-hidden', 'true'); svg.classList.add('corner-meter-dial');
    for (const suffix of ['track', 'ring']) {
      const circle = document.createElementNS(svg.namespaceURI, 'circle');
      circle.id = id + '-' + suffix; circle.setAttribute('cx', '22'); circle.setAttribute('cy', '22'); circle.setAttribute('r', '18');
      circle.setAttribute('pathLength', '100');
      circle.setAttribute('stroke-dasharray', '42 100'); svg.append(circle);
    }
    group.className = 'corner-meter'; group.append(svg, text, bar); return group;
  }
  function init() {
    if (initialized || !G.MapTrial?.enabled || !el('hud-summary')) return;
    initialized = true; document.body.dataset.cornerHud = 'men-008-c';
    const hud = el('scene-hud'), vitals = node('div', 'corner-vitals');
    const face = node('div','corner-face'), portrait = node('img','corner-portrait');
    portrait.alt = '';
    face.append(portrait);
    vitals.append(face, el('scene-soldier'), meter('corner-hp', 'Vida del soldado'),
      meter('corner-xp', 'Experiencia del nivel'), node('b', 'corner-level'));
    const timer = node('div', 'corner-timer'), pause = el('btn-technical-pause');
    pause.textContent = '';
    timer.append(el('scene-time'), pause);
    hud.replaceChildren(vitals, timer);
    const objective = node('div', 'corner-objectives'); objective.append(node('strong', 'corner-context'));
    for (const id of ['map-locator', 'rift-locator', 'map-alert', 'rift-alert', 'art-resource-status']) objective.append(el(id));
    el('hud-summary').append(objective);
    const hints = node('div', 'corner-hints');
    for (const id of ['tactical-status', 'terminal-prompt', 'chest-status']) hints.append(el(id));
    el('viewport').append(hints);
    const powers=node('div','corner-powers');powers.setAttribute('aria-label','Poderes automáticos');
    const powerNotice=node('div','corner-power-notice');powerNotice.setAttribute('role','status');hints.append(powers,powerNotice);
    const hint = node('div', 'corner-stick'); hint.setAttribute('aria-hidden', 'true');
    hint.append(node('span', 'corner-stick-knob'), node('small', 'corner-stick-label', 'MOVER'));
    el('viewport').append(hint);
    const ability = el('btn-ability');
    const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ring.setAttribute('viewBox', '0 0 100 100'); ring.setAttribute('aria-hidden', 'true');
    for (const id of ['corner-ability-track', 'corner-ability-ring']) {
      const circle = document.createElementNS(ring.namespaceURI, 'circle');
      circle.id = id; circle.setAttribute('cx', '50'); circle.setAttribute('cy', '50'); circle.setAttribute('r', '46'); ring.append(circle);
    }
    const symbol = node('i', 'corner-ability-symbol');
    symbol.setAttribute('aria-hidden','true');
    ability.replaceChildren(ring, symbol, node('span', 'corner-ability-label', 'Sprint'));
    ability.setAttribute('aria-label', 'Habilidad del soldado');
    el('field-status').classList.add('corner-accessible-status');
  }
  // Draw once when the loadout changes. This defensive power has no rift atlas.
  function wardIcon(id) {
    const icon=node('canvas','corner-icon-'+id);
    icon.width=icon.height=16;
    icon.setAttribute('aria-hidden','true');
    icon.style.imageRendering='pixelated';
    const ctx=icon.getContext('2d');
    const palette={g:'#f7a532',h:'#ffe6a1',b:'#a85419',s:'#503322',d:'#121c24'};
    const rows=[
      '......hhhh......','...hhhggggggg...','.hhgggggggggggb.',
      '.hggssssddddggb.','.hgsghsdddgddgb.','.hgsshsddghddgb.',
      '.hgsdhhddhhdsgb.','.hgssdhhhhdssgb.','..ggssdhhdssgb..',
      '..ggssdhhdssgb..','...ggssssssgb...','...hggssssggb...',
      '....hggssggb....','.....hggggb.....','......hggb......','.......gb.......'
    ];
    rows.forEach((row,y)=>{for(let x=0;x<row.length;x++){
      const color=palette[row[x]];
      if(color){ctx.fillStyle=color;ctx.fillRect(x,y,1,1);}
    }});
    return icon;
  }
  function renderPowers(powerState) {
    const bar = el('corner-powers'), list = powerState?.owned || [];
    const signature = list.map(p=>p.id).join('|');
    if (bar.dataset.powers !== signature) {
      bar.dataset.powers = signature;
      bar.replaceChildren();
      for (const power of list) {
        const box = node('span','corner-power-'+power.id);
        const art = G.RiftPowerAssets?.find(a=>a.bioId===power.id && a.resolution===32);
        if (power.id==='hambriento_resguardo') box.append(wardIcon(power.id));
        else if (art) {
          const icon = node('canvas','corner-icon-'+power.id);
          icon.width = icon.height = 32;
          icon.setAttribute('aria-hidden','true');
          const image = new Image();
          image.onload = () => {
            const frame = art.nonemptyFrames[Math.floor(art.nonemptyFrames.length / 2)];
            icon.getContext('2d').drawImage(image, frame*art.cellWidth, 0, art.cellWidth, art.cellHeight, 0, 0, 32, 32);
          };
          image.src = art.path;
          box.append(icon);
        }
        box.append(node('strong','corner-power-name-'+power.id,power.name),node('small','corner-power-state-'+power.id));
        bar.append(box);
      }
    }
    bar.hidden = !list.length;
    for (const power of list) {
      const ward = power.id==='hambriento_resguardo';
      const active = ward && power.active>0;
      const phase = active ? '+'+String(Math.ceil(power.active*2)/2).replace('.',',')+' s' :
        powerState.cycles.some(c=>c.id===power.id) ? 'Activo' :
        power.remaining > 0 ? Math.ceil(power.remaining)+' s' : 'Listo';
      const label = 'NV '+(power.rank===6?'MAX':power.rank)+' · '+phase;
      const status = el('corner-power-state-'+power.id);
      if (status.textContent !== label) {
        status.textContent = label;
        if (ward) {
          const detail = active ? 'Protección activa, quedan '+phase.slice(1) :
            power.remaining>0 ? 'Recarga, quedan '+phase : 'Listo';
          status.setAttribute('aria-label','Nivel '+(power.rank===6?'MAX':power.rank)+'. '+detail);
          status.title=detail;
          status.style.color=active?'#8affd0':'';
        }
      }
    }
  }
  function text(node, value) { if (node.textContent !== value) node.textContent = value; }
  function attr(node, name, value) { if (node.getAttribute(name) !== value) node.setAttribute(name, value); }
  function progress(node, max, value) {
    max = Math.max(1, max);
    value = Math.min(max, Math.max(0, value));
    if (node.max !== max) node.max = max;
    if (node.value !== value) node.value = value;
  }
  function tick(player, state, weapons) {
    if (!initialized) return;
    const hp = el('corner-hp'), xp = el('corner-xp');
    progress(hp, player.maxHp, player.hp);
    const face = el('corner-portrait'), role = player.soldierId === 'medic' ? 'medico' : 'guardia';
    const portraitStyle=String(G.Settings?.get?.('sticker')===true);
    if (face.dataset.role !== role || face.dataset.portraitStyle!==portraitStyle) {
      face.dataset.role = role;face.dataset.portraitStyle=portraitStyle;
      if (G.OperationsMenu?.portrait) {
        const tile = document.createElement('canvas');
        tile.width = 128; tile.height = 112;
        G.OperationsMenu.portrait(tile, role === 'medico' ? 'medic' : 'guard');
        face.src = tile.toDataURL();
        face.classList.add('umbral-face');
      } else face.src = 'assets/proporciones-personajes-20261025/32/'+role+'/Idle.png';
    }
    text(el('corner-hp-text'), Math.ceil(hp.value)+'/'+Math.ceil(hp.max));
    progress(xp, player.xpNext, player.xp);
    for (const [id, progress] of [['corner-hp-ring', hp], ['corner-xp-ring', xp]]) {
      const fraction = Math.max(0, Math.min(1, progress.value / progress.max));
      attr(el(id),'stroke-dasharray',(42*fraction)+' 100');
    }
    text(el('corner-level'), 'NV '+player.level);
    text(el('corner-xp-text'), `XP ${Math.floor(player.xp)}/${player.xpNext}${state.pending ? ' +' + state.pending : ''}`);
    const a = weapons.currentability || G.FieldAbilities.state(player);
    const name = a.kind === 'heal' ? 'Primeros auxilios' : 'Sprint';
    el('corner-ability-symbol').className = a.kind === 'heal' ? 'heal' : 'sprint';
    text(el('corner-ability-label'), a.cooldown > 0 ? `${name}\n${Math.ceil(a.cooldown)} s` : name);
    attr(el('btn-ability'), 'aria-label', el('corner-ability-label').textContent);
    const fraction = a.maxCooldown > 0 ? Math.max(0, Math.min(1, 1 - a.cooldown / a.maxCooldown)) : 1;
    attr(el('corner-ability-ring'), 'stroke-dasharray', String(2 * Math.PI * 46));
    attr(el('corner-ability-ring'), 'stroke-dashoffset', String(2 * Math.PI * 46 * (1 - fraction)));
    el('corner-stick').hidden = !G.Touch.active || !!G.Touch.stick || state.phase === 'finished';
    // The body may contain a modal outside #viewport. Its existing game state owns input/pausing.
    document.body.toggleAttribute('data-corner-choice', ['levelup', 'armament', 'terminal'].includes(state.phase) || !!state.dimension?.reward);
    attr(el('corner-objectives'), 'aria-label', state.dimension ? 'Recinto dimensional y avisos' : `Mapa ${state.sector} y avisos`);
    const powerState=G.RiftPowers?.state;
    renderPowers(powerState);
    el('corner-power-notice').textContent=powerState?.notice||'';el('corner-power-notice').hidden=!powerState?.notice||!el('rift-alert').hidden||!el('map-alert').hidden;
    const room = state.dimension;
    const map = G.World?.fixture?.p1full;
    const sector = map?.id?.toUpperCase() || `MAPA ${state.sector}`;
    const fog = !room?.active && G.SceneFog?.contains(map,player);
    const context = el('corner-context');
    context.toggleAttribute('data-fog', !!fog);
    text(context, room?.active ? `${room.tier} · ${room.name}` :
      fog ? `${sector} · NIEBLA · Radar ${G.SceneFog.sensorRange} u` : sector);
  }
  function state(value) {
    if (!initialized) return;
    el('corner-objectives').hidden = value !== 'playing';
    el('corner-hints').hidden = value !== 'playing';
    el('corner-stick').hidden = value !== 'playing' || !G.Touch.active;
    if (value !== 'playing') document.body.removeAttribute('data-corner-choice');
  }
  const overlaps = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  // Screen-space fit, shared by native NPC text; never move the actor or resize the camera.
  function fitBubble(preferred, occupied, viewport) {
    const gap = 8, w = preferred.width, h = preferred.height;
    if (w + gap * 2 > viewport.width || h + gap * 2 > viewport.height) return null;
    const clamp = p => ({x: Math.max(viewport.x + gap, Math.min(p.x, viewport.x + viewport.width - w - gap)), y: Math.max(viewport.y + gap, Math.min(p.y, viewport.y + viewport.height - h - gap)), width: w, height: h});
    const candidates = [preferred];
    for (const b of occupied) candidates.push({x: preferred.x, y: b.y + b.height + gap}, {x: preferred.x, y: b.y - h - gap}, {x: b.x - w - gap, y: preferred.y}, {x: b.x + b.width + gap, y: preferred.y});
    for (const candidate of candidates) {
      const p = clamp(candidate);
      if (!occupied.some(b => overlaps(p, {x: b.x - gap, y: b.y - gap, width: b.width + 2 * gap, height: b.height + 2 * gap}))) return p;
    }
    return null;
  }
  function placeBubble(x, y, width, height, camera) {
    if (!initialized) return {x, y};
    const visible = id => {
      const n = el(id); if (!n || n.hidden || !n.getClientRects().length) return null;
      const b = n.getBoundingClientRect(); return b.width && b.height ? {x: b.left, y: b.top, width: b.width, height: b.height} : null;
    };
    if (visible('rift-alert') || visible('map-alert')) return null;
    const bounds = el('game').getBoundingClientRect(), scale = camera.scale;
    const occupied = ['scene-hud', 'corner-objectives', 'corner-hints', 'rift-boss-health', 'radar-wrap', 'field-weapons', 'btn-ability', 'btn-terminal', 'chest-status', 'terminal-prompt', 'tactical-status', 'corner-stick'].map(visible).filter(Boolean);
    const p = fitBubble({x: bounds.left + (x - camera.left()) * scale, y: bounds.top + (y - camera.top()) * scale, width: width * scale, height: height * scale}, occupied, {x: bounds.left, y: bounds.top, width: bounds.width, height: bounds.height});
    return p ? {x: camera.left() + (p.x - bounds.left) / scale, y: camera.top() + (p.y - bounds.top) / scale} : null;
  }
  return {init, tick, state, fitBubble, placeBubble};
})();
