// Every square of every level drawn (wave A art). The levels are the design's pictures; the
// terrain kinds their characters stand for are the environment's and items' to define. Here, in
// this test's own process only, every kind the legend names is defined with plain flags, as those
// systems will, so the loader writes the real kinds and each is drawn as the art draws it: a
// demonstration on the real levels that nothing in them is drawn as a bare '?'.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, LEGEND, defineTerrain } from '../src/core/hooks.js';
import { newGame } from '../src/game.js';
import { paintEsoteric } from '../esoteric/edition.js';
import { lookOf } from '../esoteric/looks.js';

const WALL = { walk: false, sight: false, corner: true, lie: false, fly: false, bump: false, solid: true, creature: false };
const GROUND = { walk: true, sight: true, corner: false, lie: true, fly: true, bump: false };
const RING = new Set(['windingWall', 'thornyWall', 'crystalWall', 'nostril', 'rift', 'spring', 'treeTrunk', 'greatDoor']);
for (const spec of Object.values(LEGEND)) {
  for (const meaning of [spec.ring, spec.ground]) {
    const t = meaning?.t;
    if (t && !KINDS.terrain[t]) defineTerrain(t, RING.has(t) ? WALL : GROUND);
  }
}

test('every square of every level is drawn: a drawing or a character, never a bare sign', () => {
  const g = newGame({ seed: 3 });
  let squares = 0;
  const kinds = new Set();
  for (const level of g.levels) {
    for (const room of level.rooms) {
      // each square as the view gives it: its kind's glyph where it has one (core/view.js)
      const cells = room.t.map((t) => ({ t, state: 'visible', ...(t === 'grass' && { grass: null }), ...(KINDS.terrain[t]?.glyph && { glyph: KINDS.terrain[t].glyph }) }));
      const env = { size: 7, key: room.key, style: room.style ?? null, cells, turn: 0 };
      cells.forEach((cell, i) => {
        if (cell.t === 'void') return;
        const p = paintEsoteric(cell, i % 7, Math.floor(i / 7), env);
        // the built kinds are drawn as built (a gap is empty; the top room's corner has no line)
        const built = ['wall', 'floor', 'door', 'opendoor'].includes(cell.t);
        const drawn = built || !!p.mask || (p.ch && p.ch !== '?');
        assert.ok(drawn, `level ${level.depth} room ${room.id} (${i % 7}, ${Math.floor(i / 7)}) ${cell.t}`);
        squares++;
        kinds.add(cell.t);
      });
    }
  }
  assert.ok(squares > 1000);
  // the design's walls, waters and grounds are there, and the art has a look for each
  for (const t of ['windingWall', 'thornyWall', 'crystalWall', 'deepWater', 'shallowWater', 'runningWater', 'sand', 'thorns', 'brambles', 'ice']) {
    assert.ok(kinds.has(t), `${t} is in the levels`);
    assert.ok(lookOf(t), `${t} has a look`);
  }
});
