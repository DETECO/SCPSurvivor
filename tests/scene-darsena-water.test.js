'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const scene = require('../js/world/scene-p1-maps.js');
const water = require('../js/world/scene-darsena-water.js');
const catalog = require('../assets/scenarios/m02-p1/atlas-p1-001.json');

test('las fugas de M02 quedan junto a sus muros y fuera de las colisiones', () => {
  for (const seed of [...Array(40).keys(), 525676201]) {
    const {fixture} = scene.generate('m02', seed, catalog);
    const map = fixture.p1full;
    assert.ok(map.leaks.length >= 2 && map.leaks.length <= 3, 'semilla ' + seed);
    for (const leak of map.leaks) {
      assert.ok(map.blocks.includes(leak.wall));
      assert.equal(leak.y, leak.wallBase + 48);
      for (let x = leak.x - 58; x <= leak.x + 58; x += 4) {
        for (let y = leak.y - 30; y <= leak.y + 35; y += 4) {
          if (water.contains(leak, x, y)) {
            assert.equal(scene.blocked(map, x, y, 4), false, 'suelo anegado transitable');
          }
        }
      }
    }
  }
});

test('pisadas húmedas, pausa y secado se rigen por el reloj activo del mapa', () => {
  const leak = {x: 60, y: 80};
  const map = {leaks:[leak]};
  water.update(map, {x: 0, y: 80}, 1);
  const wet = water.update(map, {x: 35, y: 80}, 1.2);
  assert.equal(wet.marks[0].leak, leak);
  const dry = water.update(map, {x: 140, y: 80}, 1.8);
  assert.equal(dry.marks.length, 2);
  assert.equal(dry.marks[1].leak, undefined);
  assert.equal(water.update(map, {x: 150, y: 80}, 1.8).marks.length, 2);
  assert.equal(water.update(map, {x: 150, y: 80}, 3).marks.length, 0);
  assert.equal(water.update(map, {x: 150, y: 80}, 0).wetUntil, 0);
});
