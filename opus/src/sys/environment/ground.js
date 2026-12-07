// What the ground does to whoever crosses it (part 01 rules 11 to 14, 79, table 3.2), and what
// crossing a passage costs. One thing each: thorns scratch in them and beside them (a thorny wall is
// thorns beside every square along it); brambles scratch with a dose of their colour; mud, sand,
// roots, rubble and webs are slow (mud and webs may hold you a step); rubble and bones are loud and
// straw is heard; villi and ash keep every step quiet; embers burn bare feet; shards cut them; ice
// slides you a square further and chills you; hot ground warms you; salt slows an open wound.
//
// A scratch is part 08's slight sharp injury on the arm or the leg on that side, whichever is bare
// (through the body's api; where it has no line for that place yet, a point of hp). A covered
// place is not scratched, and its covering may wear a step.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, on, emit, definePlacer } from '../../core/hooks.js';
import { currentRoom, noise, blockerAt, blockedAt, terrainKind } from '../../core/world.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { float } from '../../rng.js';
import { apply, afflict } from '../body/api.js';
import { atOf, wearWorn, worn } from '../items/api.js';
import { you, idx, EIGHT, onGrid, envOf } from './state.js';
import { hurt, soak, youAreWet, waterAt } from './water.js';
import { burnYou, catchFire } from './fire.js';
import { wallOf } from './walls.js';

const GR = () => CONFIG.environment.ground;
const T = TEXT.environment;
const rng = (g) => rngOf(g, 'environment.ground');

// What you wear on a place of the body: the places items' clothing goes on ('body' covers the arms,
// 'legs' the legs, 'feet' the feet).
const covered = (g, place) => {
  const ons = g.items.filter((it) => atOf(it) === 'worn').map((it) => KINDS.items[it.key]?.on);
  if (place === 'leg') return ons.includes('legs');
  if (place === 'arm') return ons.includes('body') || ons.includes('arms');
  if (place === 'feet') return worn(g).some((w) => w.feet);
  return false;
};
const WEARS = { leg: ['legs'], arm: ['body', 'arms'] };

// A scratch on a place, at chance `p`: bare, a slight sharp injury; covered, its covering may wear.
function scratch(g, places, p, wear, ev, bramble = null) {
  if (float(rng(g)) >= p) return false;
  const bare = places.find((pl) => !covered(g, pl));
  if (!bare) {
    wearWorn(g, wear, places.flatMap((pl) => WEARS[pl] ?? []));
    return false;
  }
  hurt(g, bare, 'sharp', ev, 'environment.thorns');
  if (bramble) apply(g, g, { line: 'taint', does: 'adds', much: bramble.much, color: bramble.color, source: 'environment.brambles' }, { ev });
  if (canSay(g, T.log.scratched)) say(g, T.log.scratched, 'bad');
  return true;
}

// A bramble's dose: its colour (the level picks it: the room's `bramble` colour, else deep green),
// slight in the middle band, plain from level 8 (rule 12).
function brambleOf(room) {
  const B = GR().brambles;
  return { color: room.sys?.environment?.bramble ?? 'deep-green', much: room.depth >= B.from ? B.deep : B.slight };
}

// { brambles: 'light-green' }: the colour of this room's brambles, the essence their scratch carries
// (part 04 says what each does; deep green where a level names none).
definePlacer('brambles', (level, room, put) => {
  room.sys ??= {};
  (room.sys.environment ??= { mudSince: {}, sunk: [], rifts: {}, springs: [], drains: [], regrow: {}, flash: 0 }).bramble = put.brambles;
});

// Thorns beside a square, the eight ways: any thorny ground or thorny wall, and whether any is
// brambles.
function thornsBeside(room, x, y) {
  let any = false;
  let bramble = false;
  for (const [dx, dy] of EIGHT) {
    if (!onGrid(x + dx, y + dy)) continue;
    const e = envOf(room.t[idx(x + dx, y + dy)]);
    if (e.thorny || wallOf(room, idx(x + dx, y + dy)) === 'thorny') any = true;
    if (e.bramble) bramble = true;
  }
  return { any, bramble };
}

// A step onto a square (after you have moved onto it): what its ground does to you.
on('stepped', (g, room, x, y, ev) => {
  const Y = you(g);
  const t = room.t[idx(x, y)];
  const e = envOf(t);
  const r = GR();
  Y.turns = Math.max(Y.turns ?? 1, r.slow[t] ?? 1);
  // in thorns: the leg, one step in two; beside them: the arm or the leg, one step in four
  if (e.thorny) scratch(g, ['leg'], r.thorns.in, r.thorns.wearIn, ev, e.bramble ? brambleOf(room) : null);
  else {
    const near = thornsBeside(room, x, y);
    if (near.any) scratch(g, ['arm', 'leg'], r.thorns.beside, r.thorns.wearBeside, ev, near.bramble ? brambleOf(room) : null);
  }
  // held a step in mud, a turn in a web
  if (t === 'mud' && float(rng(g)) < r.mudHeld) Y.turns += 1;
  if (t === 'web') Y.turns += 1;
  if ((t === 'mud' && Y.turns > r.slow.mud) || t === 'web') {
    if (canSay(g, T.log.stuck)) say(g, T.log.stuck, 'plain');
  }
  // noise: rubble and bones loud, straw soft; villi and ash silent
  if (e.loud) noise(g, { room: room.id, x, y, loud: e.loud }, ev);
  // bare feet: embers burn them, shards cut them
  if (e.embers || t === 'shards') {
    if (covered(g, 'feet')) wearWorn(g, r.embers, ['feet']);
    else if (e.embers) {
      hurt(g, 'leg', 'burning', ev, 'environment.embers');
      if (canSay(g, T.log.burned)) say(g, T.log.burned, 'bad');
    } else if (float(rng(g)) < r.shards) afflict(g, 'feet');
  }
  // salt stings an open wound: a step on it is slow while your feet bleed
  if (t === 'saltCrust' && g.afflictions?.some((a) => a.id === 'feet')) Y.turns = Math.max(Y.turns, 2);
  // ice: a square further the same way, unless something stops you
  if (e.ice && !Y.sliding) slide(g, room, x, y, ev);
  Y.at = { room: room.id, depth: room.depth, x: g.x, y: g.y };
}, { order: 4 });

function slide(g, room, x, y, ev) {
  const Y = you(g);
  const from = Y.at && Y.at.room === room.id && Y.at.depth === room.depth ? Y.at : null;
  if (!from) return;
  const [dx, dy] = [x - from.x, y - from.y];
  if (!dx && !dy) return;
  const [nx, ny] = [x + dx, y + dy];
  if (!onGrid(nx, ny)) return;
  const k = terrainKind(room.t[idx(nx, ny)]);
  if (!k.walk || k.bump || k.passage || blockerAt(g, room, nx, ny) || blockedAt(g, room, nx, ny, g)) return;
  Y.sliding = true;
  Y.at = { room: room.id, depth: room.depth, x, y };
  g.x = nx;
  g.y = ny;
  if (canSay(g, T.log.slide)) say(g, T.log.slide, 'plain');
  ev.push({ type: 'slide' });
  // the square you slide onto does what it does, as a step
  emit('stepped', g, room, nx, ny, ev);
  Y.sliding = false;
}

// How many turns this step takes: the slowest ground's, or what the crossing cost.
on('stepTurns', (g) => {
  const Y = you(g);
  const n = Y.turns ?? 1;
  Y.turns = 1;
  return n;
});

// A hard step for the body's energy (part 08 B2: through water, mud, sand or scree, up a slope):
// ground that slows a step, water you wade, the slope (wave A merge: the body asks, this answers).
on('body.hardStep', (g, room, x, y) => {
  const t = room?.t?.[idx(x, y)];
  if (!t) return null;
  if ((GR().slow[t] ?? 1) > 1 || t === 'slope' || waterAt(room, idx(x, y)) === 'shallow') return true;
  return null;
});

// Where you stand when put somewhere other than by a step, kept for ice.
on('placed', (g) => {
  you(g).at = { room: g.room, depth: g.depth, x: g.x, y: g.y };
});

// Crossing a passage: thorns are a step in thorns, a thorny wall's gap a step beside them, a wall
// of fire a burn (a wet body crosses once unburnt, and is dry after), a flooded passage strokes
// under water (rule 27).
on('enterRoom', (g, room, from, ev) => {
  const Y = you(g);
  const pass = room.pass?.[from];
  const r = GR();
  Y.at = { room: room.id, depth: room.depth, x: g.x, y: g.y };
  if (!pass) return;
  if (pass.kind === 'thorns') {
    Y.turns = Math.max(Y.turns ?? 1, r.slow.thorns);
    scratch(g, ['leg'], r.thorns.in, r.thorns.wearIn, ev, null);
  } else if (pass.kind === 'thornwall') scratch(g, ['arm', 'leg'], r.thorns.beside, r.thorns.wearBeside, ev, null);
  else if (pass.kind === 'fire') {
    if (youAreWet(g)) Y.wetUntil = g.turn;
    else {
      burnYou(g, CONFIG.environment.fire.blow, ev);
      catchFire(g, ev);
    }
  } else if (pass.kind === 'flooded') {
    const W = CONFIG.environment.water;
    soak(g, ev);
    Y.under = true;
    Y.flooded = W.flooded;
    Y.turns = Math.max(Y.turns ?? 1, W.flooded * W.stroke.turns);
  }
}, { order: 4 });

// Under water through a flooded passage for its strokes, then up.
on('turn.after', (g) => {
  const Y = you(g);
  if (!Y.flooded) return;
  Y.flooded -= 1;
  if (Y.flooded <= 0) {
    Y.flooded = 0;
    Y.under = false;
  }
});

// Warmth (3.2, 3.4): standing on ice a while, cold; on hot ground a while, hot (and cold ends).
on('turn.you', (g, ev) => {
  const Y = you(g);
  const room = currentRoom(g);
  const e = envOf(room.t[idx(g.x, g.y)]);
  const W = CONFIG.environment.warmth;
  Y.onIce = e.ice ? (Y.onIce ?? 0) + 1 : 0;
  Y.onHot = e.hot ? (Y.onHot ?? 0) + 1 : 0;
  if (Y.onIce === GR().warm) apply(g, g, { line: 'cold', does: 'adds', long: { dose: W.cold }, source: 'environment.ice' }, { ev });
  if (Y.onHot === GR().warm) {
    apply(g, g, { line: 'hot', does: 'adds', long: { dose: W.hot }, source: 'environment.hotGround' }, { ev });
    apply(g, g, { line: 'cold', does: 'lifts' }, { ev });
  }
  // wet things dry twice as fast on hot ground
  if (e.hot && Y.wetUntil > g.turn) Y.wetUntil -= 1;
}, { order: 14 });
