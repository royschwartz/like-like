// What lights a room by itself (December 2: "I want you to program in light sources"; part 01
// rules 19 to 22, table 3.8): its lit lanterns, its glowing grass, its fires and burning water, its
// crystals, embers where nothing else lights, fool's fire over marsh air in the dark, and its
// passages, which give light only from a room that has light in it (rule 22: "a dark passage now
// means a dark room"; the built game lit every passage), in the colour of what lights it.
//
// Crystalline walls carry any light in their room a square further, a crystal standing in it two,
// salt or ice on its floor one (rules 70, 80; 3.8), the most `carry.cap`; so the torch in your
// hands reaches further there too. Other systems' lights may ask `lightBonus` for theirs.

import { CONFIG } from '../../config.js';
import { KINDS, on } from '../../core/hooks.js';
import { currentRoom, grassOf, DIRS, OPP } from '../../core/world.js';
import { heldTorch } from '../items/api.js';
import { idx, xy, gapOf, arrivalOf, beyond, levelOf, SIZE } from './state.js';
import { lets } from './passages.js';
import { hasWallOf } from './walls.js';

const L = () => CONFIG.environment.light;
const LIT_GAPS = new Set(['door', 'opendoor', 'bars', 'thornGap', 'fireGap']);

// How much further any light in a room reaches.
export function lightBonus(g, room) {
  // what it is made of changes only with its terrain (room.rev), so it is kept by that
  const E = (room.sys ??= {}).environment ??= {};
  if (E.bonus && E.bonus.rev === (room.rev ?? 0) && E.bonus.t === room.t) return E.bonus.n;
  const C = L().carry;
  let n = 0;
  if (hasWallOf(room, 'crystal')) n += C.crystalWall;
  if (Object.values(room.fx ?? {}).some((f) => f.kind === 'crystal')) n += C.crystal;
  if (room.t.some((t) => KINDS.terrain[t]?.env?.carries)) n += C.saltIce;
  E.bonus = { rev: room.rev ?? 0, t: room.t, n: Math.min(C.cap, n) };
  return E.bonus.n;
}

const burning = (room) => Object.keys(room.fire ?? {}).map(Number);
// The squares of glowing grass, kept by the room's terrain (room.rev).
function glowing(room) {
  const E = (room.sys ??= {}).environment ??= {};
  if (E.glow && E.glow.rev === (room.rev ?? 0) && E.glow.at === room.grassAt && E.glow.t === room.t) return E.glow.squares;
  const squares = [];
  room.t.forEach((t, i) => {
    if (t === 'grass' && grassOf(room, i) === 'glowing') squares.push(i);
  });
  E.glow = { rev: room.rev ?? 0, at: room.grassAt, t: room.t, squares };
  return squares;
}

// What a room's own things light, before its passages: [{ x, y, reach, tint? }].
function ownSources(g, room, bonus = 0) {
  const B = CONFIG.light;
  const out = [];
  for (const l of room.lanterns ?? []) if (l.lit !== false) out.push({ x: l.x, y: l.y, reach: B.lantern + bonus });
  for (const i of glowing(room)) out.push({ x: i % SIZE, y: Math.floor(i / SIZE), reach: B.grass + bonus });
  for (const i of burning(room)) {
    const [x, y] = xy(i);
    out.push({ x, y, reach: (room.t[i] === 'burningWater' ? L().lake : L().fire) + bonus, tint: 'red' });
  }
  for (const f of Object.values(room.fx ?? {})) if (f.kind === 'crystal') out.push({ x: f.x, y: f.y, reach: L().crystal, tint: 'white' });
  return out;
}

// Does a room have light in it now, of its own or in your hands, and of what colour? With `side`,
// light that reaches its gap on that side: what a passage lets through to the room beyond.
export function roomLit(g, room, side = null) {
  const own = ownSources(g, room, lightBonus(g, room));
  if (g && room === currentRoom(g) && heldTorch(g)?.lit) own.push({ x: g.x, y: g.y, reach: CONFIG.light.torch + lightBonus(g, room) });
  if (!own.length) return null;
  const tint = own.find((s) => s.tint === 'red') ? 'red' : null;
  if (!side) return { tint };
  // a source within its reach of the gap, or of the square just inside it (rooms are small: what
  // stands between is not weighed here)
  const near = (sx, sy, x, y, reach) => (sx - x) ** 2 + (sy - y) ** 2 <= reach * reach;
  const [gx, gy] = gapOf(side);
  const [ax, ay] = arrivalOf(side);
  return own.some((s) => near(s.x, s.y, gx, gy, s.reach) || near(s.x, s.y, ax, ay, s.reach)) ? { tint } : null;
}

on('lights', (g, room) => {
  const bonus = lightBonus(g, room);
  const sources = ownSources(g, room, bonus);
  // the passages: light only from a lit room beyond, in its colour
  const level = g ? levelOf(g, room) : null;
  for (const d of DIRS) {
    const [x, y] = gapOf(d);
    if (!LIT_GAPS.has(room.t[idx(x, y)])) continue;
    const pass = room.pass?.[d];
    if (pass && !lets(pass, 'light') && room.t[idx(x, y)] !== 'opendoor') continue;
    const other = level ? beyond(level, room, d) : null;
    // a room asked of alone (a test) lets light in at every gap, as built
    const lit = level ? (other ? roomLit(g, other, OPP[d]) : null) : { tint: null };
    if (!lit) continue;
    sources.push({ x, y, reach: CONFIG.light.passage + bonus, ...(lit.tint && { tint: lit.tint }) });
  }
  // embers glow where nothing else lights (3.8)
  const dark = !sources.length && !(g && room === currentRoom(g) && heldTorch(g)?.lit);
  if (dark) {
    room.t.forEach((t, i) => {
      if (t === 'embers') out(sources, i, L().embers, 'red');
    });
    // fool's fire: marsh air in the dark, one turn in three (rule 44)
    if ((room.gas?.marshAir ?? 0) > 0 && g && g.turn % L().every === 0) {
      const wet = room.t.map((t, i) => [t, i]).filter(([t]) => t === 'mud' || KINDS.terrain[t]?.env?.water);
      if (wet.length) out(sources, wet[g.turn % wet.length][1], L().foolsFire, 'light-green');
    }
  }
  // the torch in your hands reaches further where the room carries light
  if (bonus && g && room === currentRoom(g) && heldTorch(g)?.lit) sources.push({ x: g.x, y: g.y, reach: CONFIG.light.torch + bonus });
  return sources;
});
// Fool's fire drawn where it shows (drawing 28, light green), one turn in three.
on('cell', (g, room, i, cell) => {
  if (!g || (room.gas?.marshAir ?? 0) <= 0 || g.turn % L().every !== 0) return;
  const own = ownSources(g, room);
  if (own.length || (room === currentRoom(g) && heldTorch(g)?.lit)) return;
  const wet = room.t.map((t, k) => [t, k]).filter(([t]) => t === 'mud' || KINDS.terrain[t]?.env?.water);
  if (wet.length && wet[g.turn % wet.length][1] === i) (cell.over ??= []).push({ char: '*', drawing: 28, color: 'light-green' });
});
function out(sources, i, reach, tint) {
  const [x, y] = xy(i);
  sources.push({ x, y, reach, tint });
}
