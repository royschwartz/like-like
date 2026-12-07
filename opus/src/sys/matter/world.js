// Matter in the world, beyond a body (part 04 rules 23, 34, 44, 45; catalogue 3.2 to 3.4):
//
// - A magic weapon's element where its blow lands (rule 44, the items' `items.power`): fire lights
//   what burns on the square; venom kills the small life there; blood leaves a scent that draws
//   hunters; and what the colour did goes in the record, under the colour, on a weapon.
// - A dose poured on food taints it (rule 23): whoever eats it takes it as food is taken (bait).
// - The desert herb thrown whole into water: the water falls a step, once (3.2).
// - A star drop lies on the square under a hole in a ceiling, one hole in ten, each visit, levels 2
//   to 12, and dries away in 300 turns (3.4).
// - A mirror cap comes up 200 turns after a dose was poured on the ground, in that dose's colour
//   (3.2, rule 45). Claude's, provisional.

import { on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { float } from '../../rng.js';
import { removeItem, everything, looseIn, layDown } from '../items/api.js';
import { isFood } from '../life/api.js';
import { setLevel, waterAt } from '../environment/api.js';
import { placeDoes } from './potions.js';
import { doseStocks } from './small.js';
import { learn } from './record.js';
import { mr, idx } from './state.js';


// A magic weapon's element where its blow lands.
on('items.power', (g, { color, room, x, y }, ev) => {
  if (!color) return;
  learn(g, 'colour', color, 'weapon', color, ev);
  if (!room || x == null) return;
  if (color === 'red' || color === 'flesh') placeDoes(g, room, x, y, color, ev);
  if (color === 'violet') doseStocks(g, room, idx(x, y), 'violet', ev);
});

// Poured on food, a dose taints it (bait): the food's taint is the dose's.
on('items.pour', (g, { room, x, y, liquid }) => {
  if (!liquid?.what?.startsWith('essence:')) return;
  const [, color, strength] = liquid.what.split(':');
  for (const it of looseIn(room)) if (it.x === x && it.y === y && isFood(it)) it.taint = { color, weight: strength === 'grave' ? 'heavy' : strength };
});

on('turn.world', (g, ev, t) => {
  if (!g.level) return;
  const clock = g.level.clock;
  for (const room of g.level.rooms) {
    // the desert herb in water: the water falls a step, once
    for (const it of looseIn(room).slice()) {
      if (it.key === 'desertHerb' && waterAt(room, idx(it.x, it.y)) !== 'dry' && room.water) {
        setLevel(g, room, Math.max(0, (room.water.level ?? 0) - 1), ev);
        room.loose.splice(room.loose.indexOf(it), 1);
      }
      // a star drop dries away
      if (it.key === 'starDrop' && (it.age = (it.age ?? 0) + 1) >= 300) room.loose.splice(room.loose.indexOf(it), 1);
    }
    // a mirror cap where a dose was poured, 200 turns after
    const M = room.sys?.matter;
    for (const [i, m] of Object.entries(M?.mirrors ?? {})) {
      if (clock < m.at) continue;
      delete M.mirrors[i];
      const [x, y] = [Number(i) % 7, Math.floor(Number(i) / 7)];
      if (!M.plants.some((p) => p.x === x && p.y === y)) M.plants.push({ key: 'mirrorCap', x, y, color: m.color });
    }
  }
});
// A star drop carried dries away too.
on('turn.you', (g) => {
  for (const it of everything(g)) if (it.key === 'starDrop' && (it.age = (it.age ?? 0) + 1) >= 300) removeItem(g, it);
});
// Poured on dry ground: a mirror cap in time.
on('items.pour', (g, { room, x, y, liquid }) => {
  if (!liquid?.what?.startsWith('essence:') || waterAt(room, idx(x, y)) !== 'dry') return;
  const color = liquid.what.split(':')[1];
  ((mr(room).mirrors ??= {})[idx(x, y)] = { color, at: (g.levels?.[room.depth]?.clock ?? 0) + 200 });
});

// Star drops under holes in the ceiling, one hole in ten, each time you come to a level (2 to 12).
on('enterLevel', (g, level) => {
  if (!level || level.depth < 2) return;
  const r = rngOf(g, 'matter.star');
  for (const room of level.rooms) {
    for (const h of room.holesAbove ?? []) {
      if (float(r) >= 0.1) continue;
      if ((room.loose ?? []).some((it) => it.key === 'starDrop' && it.x === h.x && it.y === h.y)) continue;
      layDown(room, { key: 'starDrop', age: 0, color: 'white' }, h.x, h.y);
    }
  }
});
