/* Water dressing for M02. The map footprint, collision and combat stay in SceneP1Full. */
(function (root, create) {
  const water = create();
  if (typeof module === 'object' && module.exports) module.exports = water;
  if (root.G) root.G.SceneDarsenaWater = water;
})(globalThis, () => {
  const rows = [
    [-18, 20], [-32, 32], [-48, 34], [-50, 48], [-58, 56],
    [-54, 52], [-48, 58], [-37, 54], [-28, 44], [-21, 28], [-8, 20]
  ];
  const stripeHeight = 6;
  const firstRowY = -30;
  const movement = new WeakMap();
  const stepDistance = 17;
  const wetDuration = 1.1;
  const markDuration = 1.05;

  function placeLeaks(blocks, rooms, tileSize, clear) {
    const leaks = [];
    for (const room of rooms) {
      const center = (room.x + room.w / 2) * tileSize;
      const candidates = [];
      for (const wall of blocks) {
        if (wall.y !== room.y || wall.h !== 1 || !wall.id.startsWith(room.id + '-n')) continue;
        for (let tx = wall.x + 2; tx <= wall.x + wall.w - 2; tx++) {
          candidates.push({x: tx * tileSize, wall});
        }
      }
      candidates.sort((a, b) => Math.abs(a.x - center) - Math.abs(b.x - center));
      const site = candidates.find(({x}) => clear({
        x: x - 62, y: (room.y + 1) * tileSize + 12, w: 124, h: 67
      }));
      if (site) {
        const wallBase = (room.y + 1) * tileSize;
        leaks.push({...site, wallBase, y: wallBase + 48});
      }
    }
    return leaks;
  }

  function contains(leak, x, y) {
    const row = rows[Math.floor((y - leak.y - firstRowY) / stripeHeight)];
    return Boolean(row && x >= leak.x + row[0] && x < leak.x + row[1]);
  }

  function update(fixture, player, time) {
    let state = movement.get(fixture);
    if (!state || time < state.time) {
      state = {x: player.x, y: player.y, time, distance: 0, wetUntil: 0, marks: [], foot: 1};
      movement.set(fixture, state);
      return state;
    }
    if (time === state.time) return state;
    const dx = player.x - state.x, dy = player.y - state.y;
    const traveled = Math.hypot(dx, dy);
    state.x = player.x;
    state.y = player.y;
    state.time = time;
    state.marks = state.marks.filter(mark => time - mark.time < markDuration);
    if (traveled > 120) {
      state.wetUntil = 0;
      state.distance = 0;
      return state;
    }
    if (!traveled) return state;

    const leak = fixture.leaks.find(item => contains(item, player.x, player.y));
    if (leak) state.wetUntil = time + wetDuration;
    state.distance += traveled;
    if (state.distance < stepDistance) return state;
    state.distance %= stepDistance;
    if (time >= state.wetUntil) return state;

    const offset = state.foot * 4 / traveled;
    state.foot = -state.foot;
    state.marks.push({
      x: player.x - dy * offset, y: player.y + dx * offset, angle: Math.atan2(dy, dx), time, leak
    });
    return state;
  }

  function drawPipe(ctx, leak) {
    const {x, wallBase: y} = leak;
    ctx.save();
    ctx.translate(x, y - 18);
    ctx.fillStyle = '#15272b';
    ctx.fillRect(-33, -7, 43, 11);
    ctx.fillRect(-4, -3, 12, 13);
    ctx.fillStyle = '#62797a';
    ctx.fillRect(-32, -6, 41, 6);
    ctx.fillRect(0, -2, 6, 11);
    ctx.fillStyle = '#a3b7b1';
    ctx.fillRect(-30, -6, 34, 2);
    ctx.fillStyle = '#297b88';
    ctx.fillRect(-26, -8, 4, 11);
    ctx.fillStyle = '#9aeaff';
    ctx.fillRect(-3, 8, 10, 2);
    ctx.restore();
  }

  function outline(ctx, leak) {
    const {x, y} = leak;
    const top = y + firstRowY;
    ctx.beginPath();
    for (let i = 0; i < rows.length; i++) {
      const [left, right] = rows[i];
      ctx.rect(x + left, top + i * stripeHeight, right - left, stripeHeight);
    }
  }

  function ring(ctx, x, y, age, width) {
    if (age >= 1) return;
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + age * width, 1 + age * width * .34, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#a1e9f2';
    ctx.globalAlpha = (1 - age) * .69;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawPuddle(ctx, leak, time, marks) {
    const {x, y} = leak;
    const phase = (time + x / 241) % 1.18;
    ctx.save();
    outline(ctx, leak);
    ctx.fillStyle = '#255364';
    ctx.globalAlpha = .49;
    ctx.fill();
    ctx.clip();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#153740';
    ctx.globalAlpha = .25;
    ctx.fillRect(x - 45, y - 30, 91, 60);
    ctx.globalAlpha = 1;
    for (let i = 0; i < 12; i++) {
      const wave = Math.sin(time * 3.3 + i * 1.4);
      const width = 8 + (i % 4) * 5;
      ctx.fillStyle = i % 3 === 0 ? '#93d9e1' : '#508d9c';
      ctx.globalAlpha = .33 + wave * .17;
      ctx.fillRect(Math.round(x + 3 + wave * 7 - width / 2), y - 28 + i * 5, width, i % 3 === 0 ? 3 : 2);
      if (i % 3 === 0) ctx.fillRect(Math.round(x + wave * 8 + 16), y - 29 + i * 5, 4, 1);
    }
    ctx.globalAlpha = 1;
    if (phase >= .55) ring(ctx, x + 3, y, (phase - .55) / .58, 26);
    for (const mark of marks) {
      if (mark.leak === leak) ring(ctx, mark.x, mark.y, (time - mark.time) / .55, 24);
    }
    ctx.restore();
    if (phase < .55) {
      ctx.fillStyle = '#b8eaf2';
      const start = leak.wallBase - 8;
      const dy = Math.round((y - start) * (phase / .55) ** 2);
      ctx.fillRect(x + 2, start + dy, 2, 4);
    }
  }

  function drawGround(ctx, cam, fixture, player, time) {
    if (!fixture.leaks?.length || !player) return;
    const state = update(fixture, player, time);
    ctx.save();
    for (const leak of fixture.leaks) {
      if (cam.sees(leak.x, leak.y, 100)) drawPuddle(ctx, leak, time, state.marks);
    }
    for (const mark of state.marks) {
      if (mark.leak || !cam.sees(mark.x, mark.y, 12)) continue;
      ctx.save();
      ctx.translate(Math.round(mark.x), Math.round(mark.y));
      ctx.rotate(mark.angle);
      ctx.globalAlpha = .65 * (1 - (time - mark.time) / markDuration);
      ctx.fillStyle = '#233c42';
      ctx.fillRect(-5, -2, 9, 4);
      ctx.fillStyle = '#6a979b';
      ctx.fillRect(-1, -2, 3, 1);
      ctx.restore();
    }
    ctx.restore();
  }

  return {placeLeaks, contains, update, drawGround, drawPipe};
});
