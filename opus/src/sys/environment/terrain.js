// The terrain kinds of part 01 (ARCHITECTURE.md 2.9): every ground, wall, water and fixture of
// the level pictures' legend (spec/opus-levels.md section 0, src/levels/legend.js) that the core
// does not build. Defining a kind here makes every square of it in every level that kind, with no
// change to the legend or a level file (F2).
//
// Each row: the core's flags (walk, sight, corner, solid, lie, fly, bump, creature, ...), its look
// (`glyph`, by the drawings join section 6 and part 01 rule 78 give, with a character of the font
// until art cuts them), what holding on it says (`readout`), and `env`, this system's data:
//   water: { depth: 'shallow' | 'deep', kind, running }   a square of water (rules 23 to 37)
//   loud: a step on it is a noise of this grade (2 soft, 3 loud; rule 57, join ruling 40)
//   quiet: no step on it is heard (villi, ash)
//   landing: 'soft' | 'hard', what a fall onto it does (rule 13; body reads landingOf)
//   thorny: it scratches in it and beside it (rule 12)
//   carries: light reaches this much further in a room that has it (salt, ice: 3.8)
// How slow a step is, what burns and how is in CONFIG.environment (ground.slow, fire.fuels).

import { TEXT } from '../../text.js';
import { defineTerrain, on, KINDS } from '../../core/hooks.js';
import { readout, one } from '../../core/observe.js';
import { roomEnv, idx } from './state.js';

const OPEN = { walk: true, sight: true, corner: false, solid: false, lie: true, fly: true, bump: false, creature: true };
const WALL = { walk: false, sight: false, corner: true, solid: true, lie: false, fly: false, bump: false, creature: false };

// A readout of plain parts, kept by its terrain key.
export const plain = (key, parts) => one(`environment.${key}`, readout(`readout.environment.${key}.${parts.join(',')}`, parts));
const named = (key, word) => () => plain(key, [word]);

// ---- grounds (table 3.2) --------------------------------------------------------------------------
const G = TEXT.environment.ground;
const ground = (key, glyph, env = {}, flags = {}) => defineTerrain(key, { ...OPEN, ground: key, glyph, env, readout: named(key, G[key]), ...flags });

ground('straw', { char: '"', drawing: 'grass', color: 'light-yellow' }, { loud: 2, landing: 'soft' });
ground('villi', { char: '"', drawing: 'grass', cut: 'lower', color: 'violet' }, { quiet: true, landing: 'soft' });
ground('sand', { char: '.', drawing: 'dirt', color: 'light-yellow' }, { landing: 'soft' });
ground('saltCrust', { char: '.', drawing: 'dirt', color: 'white' }, { carries: 1 });
// thorns and brambles: no animal of the built game's paths goes into them ("thorns are the refuge
// of the small": creatures, part 03, may let their small kinds through)
// (wave B creatures merge: open to animals here; the creatures let in only the small, and what
// lives in them or cuts them: animals' barredGround)
ground('thorns', { char: '^', drawing: 40, color: 'deep-green' }, { thorny: true });
ground('brambles', { char: '^', drawing: 40, color: 'deep-green' }, { thorny: true, bramble: true });
ground('mud', { char: '~', color: 'deep-green' }, { landing: 'soft' });
ground('crackedMud', { char: ':', color: 'light-yellow' }, {});
ground('rubble', { char: ',', color: 'dim-white' }, { loud: 3, landing: 'hard' });
ground('bones', { char: ';', color: 'white' }, { loud: 3, landing: 'hard' });
ground('ash', { char: '.', drawing: 'dirt', color: 'dim-white' }, { quiet: true, landing: 'soft' });
ground('embers', { char: '.', drawing: 'dirt', color: 'dim-white' }, { quiet: true, embers: true });
ground('shards', { char: "'", color: 'light-blue' }, { landing: 'hard' });
ground('ice', { char: '_', drawing: 19, color: 'white' }, { landing: 'hard', carries: 1, ice: true });
ground('reeds', { char: '|', drawing: 9, color: 'light-green' }, {});
ground('roots', { char: '|', drawing: 36, color: 'deep-green' }, {});
ground('web', { char: 'x', color: 'dim-white' }, {});
ground('bareRock', { char: '.', ink: 'stone' }, {});
ground('hotGround', { char: '.', drawing: 'dirt', color: 'flesh' }, { hot: true });
ground('seedlings', { char: '"', drawing: 43, color: 'light-green' }, {});
ground('gardenPlants', { char: '"', drawing: 5, color: 'deep-green' }, {});

// ---- water (rules 23 to 37, table 3.4) -------------------------------------------------------------
// A square's water: how deep, of what kind, running or not. The room's level and kind decide which
// of these a square is when the water rises or falls (water.js: waterTerrain).
const W = TEXT.environment.water;
const WATER_COLOR = {
  plain: { shallow: 'light-blue', deep: 'deep-blue' },
  foul: { shallow: 'violet', deep: 'violet' },
  strong: { shallow: 'light-yellow', deep: 'light-yellow' },
  hot: { shallow: 'light-blue', deep: 'light-blue' },
  cold: { shallow: 'white', deep: 'white' },
  black: { shallow: 'dim-white', deep: 'dim-white' },
  burning: { shallow: 'red', deep: 'red' },
};
// Every square of water: its terrain key by kind, depth and running.
export const WATERS = {
  shallowWater: { depth: 'shallow', kind: 'plain' },
  deepWater: { depth: 'deep', kind: 'plain' },
  runningWater: { depth: 'shallow', kind: 'plain', running: true },
  deepRunning: { depth: 'deep', kind: 'plain', running: true },
  shallowFoul: { depth: 'shallow', kind: 'foul' },
  foulWater: { depth: 'deep', kind: 'foul' },
  strongWater: { depth: 'shallow', kind: 'strong' },
  deepStrong: { depth: 'deep', kind: 'strong' },
  shallowHot: { depth: 'shallow', kind: 'hot' },
  hotWater: { depth: 'deep', kind: 'hot' },
  shallowCold: { depth: 'shallow', kind: 'cold' },
  coldWater: { depth: 'deep', kind: 'cold' },
  blackWater: { depth: 'shallow', kind: 'black' },
  burningWater: { depth: 'deep', kind: 'burning' },
};
// The terrain key of water of a kind and depth ('shallow', 'deep'), running or not.
export function waterTerrain(kind, depth, running = false) {
  const d = depth === 'under' ? 'deep' : depth;
  const found = Object.entries(WATERS).find(([, w]) => w.kind === kind && w.depth === d && !!w.running === !!running)
    ?? Object.entries(WATERS).find(([, w]) => w.kind === kind && w.depth === d)
    ?? Object.entries(WATERS).find(([, w]) => w.kind === kind);
  return found ? found[0] : d === 'deep' ? 'deepWater' : 'shallowWater';
}

// What holding on water says: "shallow water" or "deep water", its kind where it has one, and how
// it moves: still, running, rising or falling (rule 24).
function waterReadout(key) {
  const w = WATERS[key];
  return (g, room, i) => {
    const water = room.water;
    const under = water?.level >= 4 && w.kind !== 'burning';
    const parts = [];
    if (w.kind === 'black' || w.kind === 'burning') parts.push(W.kind[w.kind]);
    else parts.push(W.depth[under ? 'under' : w.depth]);
    if (W.kind[w.kind] && w.kind !== 'black' && w.kind !== 'burning') parts.push(W.kind[w.kind]);
    const motion = water?.trend ?? (w.running || water?.running ? 'running' : 'still');
    if (w.kind !== 'burning') parts.push(W.motion[motion]);
    // what lies on the bottom, seen from beside it (rule 27: what sank), in the readout's form:
    // the thing first, the water its ground ("key, deep water"); the water's own line after it
    // (review fixes: it read "deep water, hot, still, key")
    const sunk = (roomEnv(room).sunk ?? []).filter((it) => idx(it.x, it.y) === i);
    const own = plain(key, parts);
    if (sunk.length && room === g.level.places[g.room] && Math.max(Math.abs(g.x - (i % 7)), Math.abs(g.y - Math.floor(i / 7))) <= 1) {
      const lines = sunk.map((it) => plain(key, [TEXT.items.thing[it.key] ?? it.key, parts[0]]).list[0]);
      return { ...own, list: [...lines, ...own.list] };
    }
    return own;
  };
}
// Deep water is no animal's ground but a swimmer's (rule 26): open here, and the creatures bar it to
// what neither swims nor flies (animals' barredGround: the wave B creatures merge).
for (const [key, w] of Object.entries(WATERS)) {
  defineTerrain(key, {
    ...OPEN,
    creature: true,
    glyph: { char: '~', drawing: 'water', color: WATER_COLOR[w.kind][w.depth] },
    env: { water: w, landing: w.depth === 'deep' ? 'water' : null, loud: w.depth === 'shallow' ? 2 : null },
    readout: waterReadout(key),
  });
}
// a spout of the fountain: a pool of one square (3.1, the fountain; part 04 says what each runs)
defineTerrain('spout', { ...OPEN, glyph: { char: '~', drawing: 'water', color: 'light-blue' }, env: { water: { depth: 'shallow', kind: 'plain' }, spout: true }, readout: named('spout', W.spout) });

// ---- walls (rules 15, 79, 80, table 3.7) -----------------------------------------------------------
// The winding, thorny and crystalline walls stay the core's `wall` terrain, so every wall a picture
// draws is a wall as the levels test has it (a corner is wall or rock): what each is made of is kept
// by square from the room's picture (walls.js), and drawn and read from there.
const L = TEXT.environment.wall;
const S = TEXT.environment.state;
// a rift in a wall: it breathes its air into the room (rule 43); stopped, it says so
const riftReadout = (key) => (g, room, i) => {
  const r = roomEnv(room).rifts?.[i];
  const parts = [L[key]];
  if (r?.stopped) parts.push(S.stopped);
  else if (key === 'nostril') parts.push(S.draught);
  else if (r?.breath) parts.push(S.breathing);
  return plain(key, parts);
};
defineTerrain('rift', { ...WALL, glyph: { char: ')', drawing: 36, color: 'deep-yellow' }, env: { wall: 'rift' }, readout: riftReadout('rift') });
defineTerrain('nostril', { ...WALL, glyph: { char: ')', drawing: 36, color: 'white' }, env: { wall: 'rift' }, readout: riftReadout('nostril') });
defineTerrain('spring', { ...WALL, glyph: { char: ')', drawing: 35, color: 'light-blue' }, env: { wall: 'winding' }, readout: named('spring', L.spring) });
// the hanged tree's trunk, standing in its room (level 9): nothing passes it
defineTerrain('treeTrunk', { ...WALL, solid: false, glyph: { char: '#', color: 'deep-green' }, env: {}, readout: named('treeTrunk', L.treeTrunk) });

// ---- the ground's word on another thing's readout ------------------------------------------------
// "entity, activity, kind of terrain its on" (decision 386): what an animal, a sign, a track or a
// thing lying here is on, when it is one of this system's grounds or waters ("hare, awake, mud";
// "form, shallow water"). The core's grass, dirt and tile are its own. The wave B creatures merge.
on('groundWord', (room, i) => {
  const key = room.t[i];
  const kind = KINDS.terrain[key];
  if (kind?.ground && G[key]) return G[key];
  const w = WATERS[key];
  if (w) return w.kind === 'black' || w.kind === 'burning' ? W.kind[w.kind] : W.depth[w.depth];
  if (key === 'spout') return W.depth.shallow;
  return null;
});
