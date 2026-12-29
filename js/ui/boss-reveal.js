/* Short presentation, synchronized to active expedition time. The world keeps rendering. */
G.BossReveal = (() => {
  'use strict';

  const duration = 3.65;
  const folder = 'assets/ui/boss-reveal/';
  const portraits = ['hambriento', 'custodio', 'esporario', 'larva', 'malla', 'portador', 'huesped'];
  const pending = [];
  const seen = new WeakSet();
  const assets = new Map();
  let current = null, view = null, shown = null, playing = [], renderedAt = -1;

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
    shown = null;
    renderedAt = -1;
  }

  function bind() {
    const root = document.getElementById('boss-reveal');
    const layer = name => root.querySelector('.boss-reveal-' + name);
    view = { root, image: layer('image'), portrait: layer('portrait'), art: root.querySelector('img'),
      title: root.querySelector('strong'), classification: root.querySelector('small'),
      light: layer('light'), channel: layer('channel'), scan: layer('scan'),
      leaves: [...root.querySelectorAll('.boss-reveal-leaf')], banner: layer('banner'),
      pieces: [...root.querySelectorAll('i')] };
  }

  function tween(element, frames) {
    if (!element?.animate) return;
    const animation = element.animate(frames, { duration: duration * 1000, fill: 'both' });
    animation.pause();
    playing.push(animation);
  }

  function fragments() {
    view.pieces.forEach((piece, index) => {
      const side = index % 2 ? 1 : -1, x = side * (35 + index * 8), y = -29 - index * 5;
      tween(piece, [
        { opacity: 0, transform: 'translate(0,0)', offset: .19 },
        { opacity: .84, offset: .25 },
        { opacity: .5, transform: `translate(${x}px,${y}px) rotate(75deg)`, offset: .44 },
        { opacity: 0, transform: `translate(${x * 1.85}px,${24 + index * 12}px) rotate(125deg)`, offset: .72 }
      ]);
    });
  }

  function container() {
    tween(view.portrait, [
      { transform: 'translateY(13%) scale(.87)', offset: .16 },
      { transform: 'translateY(-2%) scale(1.06)', easing: 'ease-out', offset: .38 },
      { transform: 'translateY(0) scale(1)', offset: .85 },
      { transform: 'translateY(4%) scale(.91)' }
    ]);
    view.leaves.forEach((leaf, index) => {
      const direction = index ? 1 : -1;
      tween(leaf, [
        { transform: 'translateX(0)', offset: .13 },
        { transform: `translateX(${direction * 3}%) rotate(${direction}deg)`, easing: 'ease-in', offset: .21 },
        { transform: `translateX(${direction * 77}%) rotate(${direction * 11}deg)`, easing: 'ease-out', offset: .36 },
        { transform: `translateX(${direction * 83}%) rotate(${direction * 14}deg)`, offset: .83 },
        { transform: `translate(${direction * 108}%,12%) rotate(${direction * 24}deg)` }
      ]);
    });
    fragments();
  }

  function scan() {
    tween(view.portrait, [
      { clipPath: 'inset(0 0 100%)', offset: .10 },
      { clipPath: 'inset(0 0 0)', easing: 'ease-out', offset: .35 },
      { clipPath: 'inset(0 0 0)', offset: .85 },
      { clipPath: 'inset(49% 0 49%)' }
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
    const terrain = document.getElementById('game');
    tween(terrain, [
      { translate: '0', offset: .09 },
      { translate: '2px -1px', offset: .19 },
      { translate: '-2px 1px', offset: .25 },
      { translate: '0', offset: .34 },
      { translate: '0' }
    ]);
    fragments();
  }

  function animate(style) {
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
      return;
    }
    if (!view) bind();
    if (shown !== current) {
      hide();
      show(current);
    }
    view.root.hidden = false;
    if (renderedAt !== current.elapsed) {
      renderedAt = current.elapsed;
      for (const animation of playing) animation.currentTime = renderedAt * 1000;
    }
  }

  return { preload, start, tick, holds, render, clear, suspend, resume,
    get active() { return !!current; },
    coversName(enemy) { return current?.enemy === enemy; } };
})();
