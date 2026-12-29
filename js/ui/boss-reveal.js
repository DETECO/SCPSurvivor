/* Short presentation, synchronized to active expedition time. The world keeps rendering. */
G.BossReveal = (() => {
  'use strict';

  const duration = 3.3;
  const folder = 'assets/ui/boss-reveal/';
  const portraits = ['hambriento', 'custodio', 'esporario', 'larva', 'malla', 'portador', 'huesped'];
  const pending = [];
  const seen = new WeakSet();
  const assets = new Map();
  let current = null, view = null, shown = null, playing = [];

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
  }

  function bind() {
    const root = document.getElementById('boss-reveal');
    view = { root, portrait: root.querySelector('img'), title: root.querySelector('strong'),
      classification: root.querySelector('small'), light: root.querySelector('.boss-reveal-light'),
      left: root.querySelector('.boss-reveal-left'), right: root.querySelector('.boss-reveal-right'),
      banner: root.querySelector('.boss-reveal-banner'), pieces: [...root.querySelectorAll('i')] };
  }

  function tween(element, frames) {
    if (!element.animate) return;
    const animation = element.animate(frames, { duration: duration * 1000, fill: 'both' });
    animation.pause();
    playing.push(animation);
  }

  function animate() {
    tween(view.light, [
      { opacity: 0, transform: 'scale(.12,.8)' },
      { opacity: .85, transform: 'scale(1,1)', offset: .31 },
      { opacity: .52, transform: 'scale(.93,.96)', offset: .67 },
      { opacity: 0, transform: 'scale(.4,.8)' }
    ]);
    for (const [index, edge] of [view.left, view.right].entries()) {
      const side = index ? 1 : -1;
      tween(edge, [
        { opacity: 0, transform: 'scaleX(.25)' },
        { opacity: 1, transform: 'translateX(0) scaleX(.42)', offset: .13 },
        { opacity: 1, transform: 'translateX(' + 17 * side + '%) scaleX(1)', offset: .34 },
        { opacity: .72, transform: 'translate(' + 23 * side + '%, 4%) scaleX(.92)', offset: .7 },
        { opacity: 0, transform: 'translate(' + 34 * side + '%, 9%) scaleX(.55)' }
      ]);
    }
    tween(view.portrait, [
      { opacity: 0, transform: 'translateY(15%) scale(.62)', clipPath: 'inset(23% 46% 0)' },
      { opacity: 1, transform: 'translateY(-2%) scale(1.04)', clipPath: 'inset(0 0 0)', offset: .36 },
      { opacity: 1, transform: 'translateY(0) scale(1)', clipPath: 'inset(0 0 0)', offset: .83 },
      { opacity: 0, transform: 'translate(12%, 9%) scale(.80)', clipPath: 'inset(0 0 0)' }
    ]);
    tween(view.banner, [
      { opacity: 0, transform: 'translateX(9px)', offset: 0 },
      { opacity: 0, transform: 'translateX(9px)', offset: .21 },
      { opacity: 1, transform: 'translateX(0)', offset: .31 },
      { opacity: 1, transform: 'translateX(0)', offset: .87 },
      { opacity: 0, transform: 'translateX(8px)' }
    ]);
    view.pieces.forEach((piece, index) => {
      const angle = index * Math.PI / 4, x = Math.round(Math.cos(angle) * (46 + index % 3 * 11));
      const y = Math.round(Math.sin(angle) * (40 + index % 3 * 13));
      tween(piece, [
        { opacity: 0, transform: 'translate(0,0) rotate(0deg)', offset: .16 },
        { opacity: .9, offset: .29 },
        { opacity: .48, transform: 'translate(' + x + 'px,' + y + 'px) rotate(70deg)', offset: .63 },
        { opacity: 0, transform: 'translate(' + x * 1.5 + 'px,' + (y + 22) + 'px) rotate(105deg)' }
      ]);
    });
  }

  function show(event) {
    const { enemy, kind, calm } = event;
    const id = kind === 'hungry' ? 'hambriento' : enemy.bioId || 'custodio';
    view.root.dataset.kind = kind;
    view.root.toggleAttribute('data-calm', calm);
    view.title.textContent = enemy.name;
    view.classification.textContent = kind === 'hungry' ? 'Amenaza de suministros' :
      kind === 'rift' ? (enemy.profile?.tier ? enemy.profile.tier + ' · ' : '') + 'Brecha anómala' : 'Jefe de sector';
    view.portrait.src = assets.get(id)?.src || folder + id + '.webp';
    view.root.hidden = false;
    if (!calm) animate();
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
    for (const animation of playing) animation.currentTime = current.elapsed * 1000;
  }

  return { preload, start, tick, holds, render, clear, suspend, resume,
    get active() { return !!current; },
    coversName(enemy) { return current?.enemy === enemy; } };
})();
