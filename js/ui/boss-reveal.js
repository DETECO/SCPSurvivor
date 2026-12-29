/* Short presentation, synchronized to active expedition time. The world keeps rendering. */
G.BossReveal = (() => {
  'use strict';

  const duration = 3.65;
  const folder = 'assets/ui/boss-reveal/';
  const portraits = ['hambriento', 'custodio', 'esporario', 'larva', 'malla', 'portador', 'huesped'];
  const pending = [];
  const seen = new WeakSet();
  const assets = new Map();
  let current = null, view = null, shown = null, playing = [], renderedAt = -1, cameraMotion = null;

  function preload() {
    for (const id of portraits) {
      if (assets.has(id)) continue;
      const image = new Image();
      image.src = folder + id + '.webp';
      assets.set(id, image);
    }
  }

  function start(enemy, kind) {
    if (!enemy || seen.has(enemy)) return;
    seen.add(enemy);
    pending.push({ enemy, kind, elapsed: 0, calm: G.Settings?.get?.('calm') === true ||
      !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches });
    if (!current) current = pending.shift();
  }

  function holds(enemy) {
    if (enemy.dead) return false;
    if (pending.some(event => event.enemy === enemy)) return true;
    // The mimic already has a 1.55 s emergence. The legacy dimensional Custodio
    // likewise owns its arrival clock. The new presentation runs alongside them.
    return !!current && current.enemy === enemy &&
      current.kind !== 'hungry' && !(enemy.dimensionalArrival > 0);
  }

  function tick(dt) {
    if (!current || !(dt > 0) || G.Game.state !== 'playing') return;
    current.elapsed += dt;
    if (current.enemy.dead || current.elapsed >= duration - 1e-8) current = pending.shift() || null;
  }

  function clear() {
    current = null;
    pending.length = 0;
    hide();
  }

  function suspend() {
    const token = { current, pending: pending.slice() };
    clear();
    return token;
  }

  function resume(token) {
    clear();
    current = token.current;
    pending.push(...token.pending);
  }

  function hide() {
    if (view) view.root.hidden = true;
    for (const animation of playing) animation.cancel();
    playing = [];
    cameraMotion = null;
    shown = null;
    renderedAt = -1;
  }

  function bind() {
    const root = document.getElementById('boss-reveal');
    const layer = name => root.querySelector('.boss-reveal-' + name);
    view = { root, terrain: document.getElementById('game'), image: layer('image'), portrait: layer('portrait'), art: root.querySelector('img'),
      title: root.querySelector('strong'), classification: root.querySelector('small'),
      light: layer('light'), depth: layer('depth'), channel: layer('channel'), scan: layer('scan'),
      leaves: [...root.querySelectorAll('.boss-reveal-leaf')], banner: layer('banner'),
      pieces: [...root.querySelectorAll('i')] };
  }

  function tween(element, frames) {
    if (!element?.animate) return;
    const animation = element.animate(frames, { duration: duration * 1000, fill: 'both' });
    animation.pause();
    playing.push(animation);
    return animation;
  }

  function fragments(breach) {
    view.pieces.forEach((piece, index) => {
      const side = index % 2 ? 1 : -1;
      const x = side * (35 + index * 8), y = -29 - index * 5;
      const release = .195 + (index % 3) * .018;
      tween(piece, [
        { opacity: 0, transform: 'translate(0,0)', offset: release },
        { opacity: .78, offset: release + .07 },
        { opacity: .53, transform: `translate(${x}px,${y}px) rotate(75deg)`, offset: .45 },
        { opacity: 0, transform: `translate(${x * 1.8}px,${breach ? y * 2 : 24 + index * 12}px) rotate(125deg)`, offset: .73 }
      ]);
    });
  }

  function container() {
    tween(view.portrait, [
      { transform: 'translateY(9%) scale(.88)', offset: .12 },
      { transform: 'translateY(5%) scale(.94)', easing: 'cubic-bezier(.16,.8,.25,1)', offset: .21 },
      { transform: 'translateY(-2%) scale(1.045)', easing: 'ease-out', offset: .39 },
      { transform: 'translateY(0) scale(1)', offset: .63 },
      { transform: 'translateY(-1%) scale(1.012)', offset: .85 },
      { transform: 'translateY(4%) scale(.91)' }
    ]);
    view.leaves.forEach((leaf, index) => {
      const direction = index ? 1 : -1;
      tween(leaf, [
        { transform: 'translateX(0)', offset: .13 },
        { transform: `translateX(${direction * -2}%) rotate(${-direction * 1.5}deg)`, easing: 'ease-in', offset: .19 },
        { transform: `translateX(${direction * 9}%) rotate(${direction * 3}deg)`, easing: 'cubic-bezier(.13,.7,.21,1)', offset: .23 },
        { transform: `translateX(${direction * 77}%) rotate(${direction * 11}deg)`, easing: 'ease-out', offset: .36 },
        { transform: `translateX(${direction * 83}%) rotate(${direction * 14}deg)`, offset: .83 },
        { transform: `translate(${direction * 108}%,12%) rotate(${direction * 24}deg)` }
      ]);
    });
    tween(view.depth, [
      { opacity: .15, transform: 'scaleX(.24)', offset: .11 },
      { opacity: .8, transform: 'scaleX(.85)', offset: .23 },
      { opacity: .35, transform: 'scaleX(1.2)', offset: .51 },
      { opacity: 0, transform: 'scaleX(1.32)' }
    ]);
    fragments(false);
  }

  function scan() {
    tween(view.portrait, [
      { clipPath: 'inset(0 0 100%)', offset: .10 },
      { clipPath: 'inset(0 0 0)', easing: 'ease-out', offset: .35 },
      { clipPath: 'inset(0 0 0)', offset: .85 },
      { clipPath: 'inset(49% 0 49%)' }
    ]);
    tween(view.depth, [
      { opacity: 0, transform: 'translateY(-28%)', offset: .06 },
      { opacity: .63, transform: 'translateY(-5%)', offset: .22 },
      { opacity: .27, transform: 'translateY(19%)', offset: .39 },
      { opacity: .13, transform: 'translateY(33%)', offset: .83 },
      { opacity: .55, transform: 'translateY(-4%)', offset: .92 },
      { opacity: 0, transform: 'translateY(20%)' }
    ]);
    tween(view.art, [
      { transform: 'translateX(-2%) scale(.94)', offset: .11 },
      { transform: 'translateX(.7%) scale(1.025)', easing: 'ease-out', offset: .34 },
      { transform: 'translateX(0) scale(1)', offset: .76 },
      { transform: 'translateX(1.3%) scale(.985)' }
    ]);
    tween(view.scan, [
      { opacity: 0, top: '10%', offset: .08 },
      { opacity: .8, top: '10%', offset: .10 },
      { opacity: .8, top: '91%', offset: .33 },
      { opacity: 0, top: '94%', offset: .36 },
      { opacity: 0, top: '13%', offset: .84 },
      { opacity: .6, top: '15%', offset: .86 },
      { opacity: 0, top: '54%' }
    ]);
  }

  function breach() {
    tween(view.image, [
      { opacity: 0, clipPath: 'inset(0 49% 0 49%)' },
      { opacity: .82, clipPath: 'inset(0 47% 0 47%)', easing: 'ease-in', offset: .13 },
      { opacity: 1, clipPath: 'inset(0 0 0 0)', easing: 'ease-out', offset: .33 },
      { opacity: 1, clipPath: 'inset(0 0 0 0)', offset: .84 },
      { opacity: 0, clipPath: 'inset(0 48% 0 48%)' }
    ]);
    tween(view.portrait, [
      { opacity: .36, transform: 'translateY(12%) scale(.72)', offset: .14 },
      { opacity: 1, transform: 'translateY(0) scale(1.06)', easing: 'ease-out', offset: .36 },
      { opacity: 1, transform: 'translateY(-1%) scale(1)', offset: .84 },
      { opacity: .1, transform: 'translateY(4%) scale(.84)' }
    ]);
    view.leaves.forEach((leaf, index) => {
      const side = index ? 1 : -1;
      tween(leaf, [
        { opacity: 0, transform: 'scaleX(.18)' },
        { opacity: .83, transform: `translateX(${side * 9}%) scaleX(1)`, offset: .34 },
        { opacity: .48, transform: `translateX(${side * 19}%) scaleX(.8)`, offset: .81 },
        { opacity: 0, transform: 'translateX(0) scaleX(.1)' }
      ]);
    });
    tween(view.depth, [
      { opacity: 0, transform: 'skewY(-7deg) scaleX(.3)', offset: .08 },
      { opacity: .77, transform: 'skewY(4deg) scaleX(1)', offset: .31 },
      { opacity: .35, transform: 'skewY(-2deg) scaleX(.97)', offset: .72 },
      { opacity: 0, transform: 'skewY(3deg) scaleX(.35)' }
    ]);
    fragments(true);
  }

  // Compositor-only camera movement. The simulation and HUD keep their own coordinates.
  function camera(style) {
    const drift = style === 'breach' ? -2 : style === 'container' ? 1 : 0;
    cameraMotion = tween(view.terrain, [
      { scale: 1, translate: '0 0', easing: 'ease-out' },
      { scale: 1.012, translate: `${drift}px -1px`, easing: 'ease-in-out', offset: .26 },
      { scale: 1.008, translate: '0 -1px', offset: .56 },
      { scale: 1.005, translate: '0 0', easing: 'ease-in-out', offset: .83 },
      { scale: 1, translate: '0 0' }
    ]);
  }

  function animate(style) {
    camera(style);
    tween(view.root, [
      { opacity: 0 }, { opacity: 1, offset: .075 }, { opacity: 1, offset: .85 }, { opacity: 0 }
    ]);
    tween(view.light, [
      { opacity: .12, transform: 'scale(.65)' },
      { opacity: .85, transform: 'scale(1.06)', offset: .32 },
      { opacity: .48, transform: 'scale(1)', offset: .83 },
      { opacity: 0, transform: 'scale(.72)' }
    ]);
    tween(view.banner, [
      { opacity: 0, transform: 'translateY(9px)', offset: .25 },
      { opacity: 1, transform: 'translateY(0)', offset: .37 },
      { opacity: 1, transform: 'translateY(0)', offset: .85 },
      { opacity: 0, transform: 'translateY(5px)' }
    ]);
    if (style === 'container') container();
    else if (style === 'scan') scan();
    else breach();
  }

  function show(event) {
    const { enemy, kind, calm } = event;
    const id = kind === 'hungry' ? 'hambriento' : enemy.bioId || 'custodio';
    const style = id === 'hambriento' ? 'container' : id === 'custodio' ? 'scan' : 'breach';
    view.root.dataset.kind = kind;
    view.root.dataset.style = style;
    view.channel.textContent = style === 'container' ? 'CONTENEDOR / CIERRE DE EMERGENCIA' :
      style === 'scan' ? 'FUNDACIÓN / RECONOCIMIENTO DE AMENAZA' : 'RUPTURA DIMENSIONAL';
    view.root.toggleAttribute('data-calm', calm);
    view.title.textContent = enemy.name;
    view.classification.textContent = kind === 'hungry' ? 'Amenaza de suministros' :
      kind === 'rift' ? (enemy.profile?.tier ? enemy.profile.tier + ' · ' : '') + 'Brecha anómala' : 'Jefe de sector';
    view.art.src = assets.get(id)?.src || folder + id + '.webp';
    view.root.hidden = false;
    if (!calm) animate(style);
    shown = event;
  }

  function render(visible) {
    if (!current) {
      if (shown) hide();
      return;
    }
    if (!visible) {
      if (view) view.root.hidden = true;
      if (renderedAt !== -1 && cameraMotion) cameraMotion.effect.target = null;
      renderedAt = -1;
      return;
    }
    if (!view) bind();
    if (shown !== current) {
      hide();
      show(current);
    }
    view.root.hidden = false;
    if (renderedAt !== current.elapsed) {
      if (renderedAt === -1 && cameraMotion) cameraMotion.effect.target = view.terrain;
      renderedAt = current.elapsed;
      for (const animation of playing) animation.currentTime = renderedAt * 1000;
    }
  }

  return { preload, start, tick, holds, render, clear, suspend, resume,
    get active() { return !!current; },
    coversName(enemy) { return current?.enemy === enemy; } };
})();
