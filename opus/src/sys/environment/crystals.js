// Crystals (part 01 rule 70; part 08's breakable things, its E9 and L3): a crystal stands on a floor
// square and fills it, small, plain or great (the level file says: `{ fx: [x, y], size: 'plain' }`;
// small where it says none). It gives a light of its own that reaches a square, and carries any other
// light in its room two squares further (light.js). Walked into, it is struck with what is in your
// hands: it rings (a loud noise, rule 57), and takes the blow off its hp (2, 4, 8 by size). Broken,
// it gives love (1, 3, 6, through the body's ledger) and leaves shards on its square and one beside.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { defineTerrain, defineBump, on } from '../../core/hooks.js';
import { noise, setTerrain, terrainKind, arrivalCells, moveFx } from '../../core/world.js';
import { looseIn } from '../items/api.js';
import { say, canSay } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { playerDamage, gainLove, exert } from '../body/api.js';
import { idx, xy, FOUR, onGrid } from './state.js';
import { plain } from './terrain.js';

const C = () => CONFIG.environment.crystal;
const T = TEXT.environment;

defineTerrain('crystal', {
  walk: false, sight: true, corner: true, solid: false, lie: false, fly: false, bump: true, creature: false, fixture: true,
  fx: { size: 'small' },
  glyph: { char: '*', drawing: 37, cut: 'tooth1', color: 'white' },
  readout: (g, room, i) => {
    const f = room.fx?.[i];
    const parts = [T.fixture.crystal];
    if (f && f.hp != null && f.hp < (C().hp[f.size] ?? f.hp)) parts.push(T.state.cracked);
    return plain('crystal', parts);
  },
});

// Each crystal's hp, by its size, as the level is made. A crystal drawn just inside a passage, where
// you come into the room, would stand where you must step: it stands on the nearest open square
// instead (level 1's lantern room has one at (3, 5), inside its south passage).
on('levelBuilt', (g, level) => {
  for (const room of level.rooms) {
    for (const f of Object.values(room.fx ?? {}).slice()) {
      if (f.kind !== 'crystal') continue;
      f.size = C().hp[f.size] ? f.size : 'small';
      f.hp ??= C().hp[f.size];
      const arrivals = arrivalCells(room);
      if (!arrivals.some(([x, y]) => x === f.x && y === f.y)) continue;
      const free = (x, y) => {
        const k = terrainKind(room.t[idx(x, y)]);
        return k.walk && !k.bump && !k.passage && !arrivals.some(([ax, ay]) => ax === x && ay === y) && !looseIn(room).some((it) => it.x === x && it.y === y);
      };
      const to = [[0, -1], [-1, 0], [1, 0], [-1, -1], [1, -1], [0, 1], [-1, 1], [1, 1], [0, -2], [-2, 0], [2, 0]]
        .map(([dx, dy]) => [f.x + dx, f.y + dy]).find(([x, y]) => onGrid(x, y) && x > 0 && y > 0 && x < 6 && y < 6 && free(x, y));
      if (to) moveFx(room, f, to[0], to[1]);
    }
  }
});

// Its drawing by size: one tooth of the zigzag for a small one, two for a plain, three for a great.
const TEETH = { small: 'tooth1', plain: 'tooth2', great: 'tooth3' };
on('cell', (g, room, i, cell) => {
  const f = room.fx?.[i];
  if (f?.kind === 'crystal') cell.glyph = { ...cell.glyph, cut: TEETH[f.size] ?? 'tooth1' };
});

// Struck: it rings; at no hp it breaks, gives its love and leaves shards.
defineBump('crystal', (g, room, x, y, ev) => {
  const i = idx(x, y);
  const f = room.fx?.[i];
  if (!f) return;
  exert(g, g, 'blow');
  const dmg = Math.max(1, playerDamage(g));
  f.hp = (f.hp ?? C().hp[f.size]) - dmg;
  ev.push({ type: 'attack', by: 'player', x, y, hit: true, dmg });
  noise(g, { room: room.id, x, y, loud: CONFIG.environment.noise.loud }, ev);
  if (f.hp > 0) {
    if (canSay(g, T.log.rings)) say(g, T.log.rings, 'plain');
    endTurn(g, ev);
    return;
  }
  breakCrystal(g, room, i, ev);
  endTurn(g, ev);
});

// A crystal broken (a blow, dynamite beside it): its love to you, if you broke it, and shards.
export function breakCrystal(g, room, i, ev = [], byYou = true) {
  const f = room.fx?.[i];
  if (!f || f.kind !== 'crystal') return false;
  delete room.fx[i];
  setTerrain(room, i, 'shards');
  const [x, y] = xy(i);
  const beside = FOUR.map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => onGrid(a, b) && terrainKind(room.t[idx(a, b)]).walk && !terrainKind(room.t[idx(a, b)]).passage && room.t[idx(a, b)] !== 'shards');
  if (beside) setTerrain(room, idx(...beside), 'shards');
  if (byYou) gainLove(g, C().love[f.size] ?? 1, 'crystal', ev);
  if (canSay(g, T.log.breaks)) say(g, T.log.breaks, 'good');
  return true;
}
