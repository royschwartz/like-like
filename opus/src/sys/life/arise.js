// Arising (part 05 rule 21, table 3.5): small life comes from matter, as the old books say. Every
// arising has one form: what it comes from, where and how, how long, what arises, how much. It
// happens wherever its matter is, on a barren level too; only small things arise, never a full
// animal. The same in every game. What comes of a carcass (worms from rot, flies, beetles, a hive, a
// nest, leeches) is corpses.js's; these are the rest:
//
//   3. still water standing a day: mosquitoes, then a helping in 60 turns, up to 4 (from level 2:
//      none on level 1, part 05 rule 69)
//   4. the mud left when water goes: gnats, at once (environment calls `arise(g, room, 'gnats')`)
//   9. ash a day after a fire: worms, a stock of 2, a helping in 100 turns
//  10. worms put or crawled into still water: after a day, an eel for every 4 helpings
//  11. a fire that has burned 100 turns: living sparks, up to 3
//  12. king herb with a stone on it (matter calls `arise(g, room, 'scorpions')`)
//
// Each kind of ground is the environment system's (water, mud, ash, fire): until it builds them the
// level pictures' water and ash stand as plain ground, and nothing here arises.

import { CONFIG } from '../../config.js';
import { terrainGrid } from '../../grid.js';
import { KINDS } from '../../core/hooks.js';
import { looseIn } from '../items/api.js';
import { job, lifeOf } from './clock.js';
import { addHelpings, stockAt } from './stocks.js';

const A = () => CONFIG.life.arise;
export const STILL = new Set(['shallowWater', 'deepWater', 'foulWater', 'mud']);
const roomLife = (room) => (room.sys.life ??= {});

// Something arises in a room now, by what it is: 'gnats' (a mosquito stock that lasts two days),
// 'scorpions', or any stock kind: a helping or `n`.
export function arise(g, room, what, n = 1) {
  if (what === 'gnats') {
    const s = addHelpings(room, 'mosquitoes', 4, { on: ['mud', 'crackedMud', 'floor'] });
    roomLife(room).gnatsUntil = lifeOf(g.levels?.[room.depth] ?? g.level).time + 2 * CONFIG.life.day;
    return s;
  }
  return addHelpings(room, what, n);
}

// How long a room has had something: counted on, or back to nothing when it has none.
function hold(room, key, has, turns) {
  const L = roomLife(room);
  L[key] = has ? (L[key] ?? 0) + turns : 0;
  return L[key];
}

job('arise', (g, level, turns) => {
  for (const room of level.rooms) {
    const { size } = terrainGrid(room.t);
    // 3. still water standing a day: mosquitoes, from level 2 down
    const still = room.t.some((t) => STILL.has(t) && t !== 'mud');
    if (hold(room, 'stillFor', still, turns) >= A().stillWater && room.depth >= 2 && !stockAt(room, 'mosquitoes')) addHelpings(room, 'mosquitoes', 1);
    // 4's gnats go after two days
    const L = roomLife(room);
    if (L.gnatsUntil != null && lifeOf(level).time >= L.gnatsUntil) {
      const s = stockAt(room, 'mosquitoes');
      if (s && !still) room.stocks.splice(room.stocks.indexOf(s), 1);
      delete L.gnatsUntil;
    }
    // 9. ash a day after a fire: worms
    const ash = room.t.some((t) => t === 'ash');
    if (hold(room, 'ashFor', ash, turns) >= A().ash && !stockAt(room, 'worms')) addHelpings(room, 'worms', 2, { on: ['ash'], holds: 2, every: 100 });
    // 11. a fire 100 turns old: living sparks
    const fire = Object.values(room.fire ?? {}).some((n) => n > 0) || room.t.some((t) => t === 'embers' || t === 'burningWater');
    if (hold(room, 'fireFor', fire, turns) >= A().sparks && !stockAt(room, 'livingSparks')) addHelpings(room, 'livingSparks', 1);
    if (!fire) {
      const s = stockAt(room, 'livingSparks');
      if (s) room.stocks.splice(room.stocks.indexOf(s), 1); // they die away from flame
    }
    // 10. worms lying in still water: after a day, eels, one for every four helpings
    const loose = looseIn(room);
    for (const it of loose.slice()) {
      if (it.key !== 'worms' || !STILL.has(room.t[it.y * size + it.x]) || room.t[it.y * size + it.x] === 'mud') continue;
      it.soaking = (it.soaking ?? 0) + turns;
      if (it.soaking < A().eels) continue;
      loose.splice(loose.indexOf(it), 1);
      L.wormsSoaked = (L.wormsSoaked ?? 0) + 1;
      if (L.wormsSoaked >= 4 || !stockAt(room, 'eels')) {
        L.wormsSoaked = L.wormsSoaked >= 4 ? L.wormsSoaked - 4 : 0;
        addHelpings(room, 'eels', 1);
      }
    }
  }
}, { every: 'turn', order: 70 });

// For the stocks' own job: worms lying in still water are soaking toward eels, not gone.
export const soaking = (room, it) => {
  const { size } = terrainGrid(room.t);
  const t = room.t[it.y * size + it.x];
  return it.key === 'worms' && STILL.has(t) && t !== 'mud' && !!KINDS.terrain[t];
};
