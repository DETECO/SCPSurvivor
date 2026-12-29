/* Offscreen navigation during the directed expedition. World positions stay authoritative. */
G.FieldGuides = (() => {
  'use strict';

  const arrows = {};
  const sidePadding = 48;
  const minimumSeparation = 94;

  function indicator(kind) {
    if (arrows[kind]) return arrows[kind];
    const node = document.getElementById('field-guide-' + kind);
    return arrows[kind] = {
      node, arrow: node.querySelector('i'), range: node.querySelector('b'), position: null
    };
  }

  function position(dx, dy, width, height) {
    const tall = height > width;
    const top = Math.min(height * .44, tall ? 151 : 135);
    const bottom = Math.max(top + 20, height - (tall ? 164 : 107));
    const midX = width / 2, midY = (top + bottom) / 2;
    const spanX = Math.max(14, midX - sidePadding);
    const spanY = Math.max(10, (bottom - top) / 2);
    const ratio = 1 / Math.max(Math.abs(dx) / spanX, Math.abs(dy) / spanY);
    return {x: midX + dx * ratio, y: midY + dy * ratio};
  }

  function locate(player, target, camera) {
    if (!target || camera.sees(target.x, target.y - (target.visualBodyH || 0) / 2, 0)) return null;
    const dx = target.x - player.x, dy = target.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (!distance) return null;
    const point = position(dx, dy, camera.cssW, camera.cssH);
    return {...point, angle: Math.atan2(dy, dx), distance: Math.round(distance)};
  }

  function draw(kind, point, useMotion) {
    if (!point && !arrows[kind]) return;
    const view = indicator(kind);
    if(view.node.hidden===!!point)view.node.hidden=!point;
    if (!point) {
      view.position = null;
      return;
    }
    const old = view.position;
    const blend = old && useMotion ? .36 : 1;
    const position = old ? {
      x: old.x + (point.x - old.x) * blend,
      y: old.y + (point.y - old.y) * blend,
      angle: old.angle + Math.atan2(Math.sin(point.angle - old.angle), Math.cos(point.angle - old.angle)) * blend
    } : point;
    view.position = position;
    const transform=`translate3d(${position.x.toFixed(1)}px,${position.y.toFixed(1)}px,0) translate(-50%,-50%)`;
    const rotation=`rotate(${position.angle.toFixed(3)}rad)`;
    if(transform!==view.transform){view.node.style.transform=transform;view.transform=transform;}
    if(rotation!==view.rotation){view.arrow.style.transform=rotation;view.rotation=rotation;}
    const value = point.distance + ' u';
    if (view.range.textContent !== value) view.range.textContent = value;
  }

  function tick(player, phase, camera) {
    if (!G.MapTrial?.directed || !player || !phase || G.BossReveal?.active ||
        !['combat','boss'].includes(phase) || !camera.cssW || !camera.cssH) {
      draw('boss', null); draw('rift', null);
      return;
    }
    const room = G.RiftExpedition?.active;
    const enemies = G.EnemyMgr.all();
    const boss = enemies.find(e => e.boss && !e.dead) ||
      enemies.find(e => e.behavior === 'hungry' && !e.dead);
    const portal = room ? null : G.RiftExpedition?.portal;
    const bossPoint = locate(player, boss, camera);
    const riftPoint = locate(player, portal?.status === 'open' ? portal : null, camera);
    const clash = bossPoint && riftPoint &&
      Math.abs(bossPoint.x - riftPoint.x) < minimumSeparation &&
      Math.abs(bossPoint.y - riftPoint.y) < 48;
    const useMotion = !G.Settings?.get?.('calm') &&
      !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    draw('boss', bossPoint, useMotion);
    draw('rift', clash ? null : riftPoint, useMotion);
  }

  return {tick};
})();
