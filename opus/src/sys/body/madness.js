// Madness (part 08 J9, 3.7): the head's residue, by degrees. It never adds a word Roy has not
// written: it moves true words to false places. A phantom never harms. The degrees:
//
//   visionary  an observation now and then carries one word more, half the time true and hidden
//              from the sane, half the time false (extraWord: the creatures' readouts ask it)
//   lunatic    and phantoms: about once in 60 turns a sign stands at the edge of the light, an
//              animal's or a thing's (your own, once the heart is loaded); held on, it reads like any
//              other; it is gone when you come beside it. One page in six carries a choice from
//              another page, which costs a turn and finds nothing.
//   demented   and your own page lies: the state of mind may name a false word, one true condition
//              may be missing and one false one in it.
//   fool       phantoms once in 20 turns; fear does nothing (mind.js); the page reads calm, with
//              nothing listed (conditions.js); no page of speech opens (isFool, for the lords).
//
// What madness shows is drawn from your own sight and the game's own words. Claude's, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { float, pick } from '../../rng.js';
import { terrainGrid } from '../../grid.js';
import { KINDS, PAGES, addChoices, defineRun, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, walkable, blockerAt } from '../../core/world.js';
import { sightFrom } from '../../core/sight.js';
import { readout, one, groundWord } from '../../core/observe.js';
import { residueOf, gradeOf } from './residues.js';
import { frighten } from './skin.js';

const MAD = () => CONFIG.body.madness;
const degree = (g) => (g.body ? gradeOf(residueOf(g, 'vapour')) : 0);
export const madnessOf = degree;

// A number from a few things, the same each time it is asked: so that what madness shows on a page
// stays as it is while you look at it.
function hash(...parts) {
  let h = 2166136261;
  for (const c of parts.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  // mixed, so that the turn after gives as different a number as any
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// ---- phantoms --------------------------------------------------------------------------------------

const phantomsHere = (g) => (g.body?.phantoms ?? []).filter((p) => p.depth === g.depth && p.room === g.room);

// Each turn, lunatic or worse: phantoms go when you come beside them or leave; one may come, on a
// lit square you see at the edge of your sight.
on('turn.you', (g, ev, t) => {
  const b = g.body;
  if (!b || t.died) return;
  const d = degree(g);
  b.phantoms = (b.phantoms ?? []).filter((p) => p.depth === g.depth && p.room === g.room && Math.max(Math.abs(p.x - g.x), Math.abs(p.y - g.y)) > 1);
  if (d < 2) {
    b.phantoms = [];
    return;
  }
  const every = d >= 4 ? MAD().fool : MAD().lunatic;
  const rng = rngOf(g, 'body.phantom');
  if (float(rng) >= 1 / every) return;
  const room = currentRoom(g);
  const vis = sightFrom(g, room);
  const { idx, size } = terrainGrid(room.t);
  const far = [];
  for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) {
    const dist = Math.max(Math.abs(x - g.x), Math.abs(y - g.y));
    if (dist >= 2 && vis[idx(x, y)] && walkable(room.t[idx(x, y)]) && !blockerAt(g, room, x, y)) far.push({ x, y, dist });
  }
  if (!far.length) return;
  const edge = Math.max(...far.map((s) => s.dist));
  const at = pick(rng, far.filter((s) => s.dist === edge));
  const kinds = Object.keys(KINDS.creatures);
  const kind = gradeOf(residueOf(g, 'gall')) >= 2 && float(rng) < 0.25 ? 'you' : pick(rng, kinds);
  b.phantoms.push({ depth: g.depth, room: g.room, x: at.x, y: at.y, kind, since: g.turn });
  frighten(g, CONFIG.body.mood.phantom, null);
}, { order: 40 });

// A phantom is drawn on its square while you see it, as the thing it seems: the sign of an animal,
// or your own. Only the drawing: nothing stands there for the simulation, and holding on it is the
// `readout` below. (`phantom` marks the cell, should the screen ever want to know.)
on('cell', (g, room, i, cell) => {
  if (!g.body?.phantoms?.length || room !== currentRoom(g) || cell.thing || cell.state !== 'visible') return;
  const { idx } = terrainGrid(room.t);
  const p = phantomsHere(g).find((q) => idx(q.x, q.y) === i);
  if (!p) return;
  cell.thing = p.kind === 'you'
    ? { layer: 'phantom', kind: 'player', glyph: { char: '@', drawing: 'player', ink: 'chalk' } }
    : { layer: 'phantom', kind: 'animal', key: p.kind, name: TEXT.animals.name[p.kind] ?? p.kind, asleep: false, glyph: { ...KINDS.creatures[p.kind].glyph, size: KINDS.creatures[p.kind].size } };
  cell.phantom = true;
});

// Held on, it reads like any other: its name, asleep or awake, its ground.
on('readout', (g, room, i) => {
  if (!g.body?.phantoms?.length || room !== currentRoom(g)) return null;
  const { idx } = terrainGrid(room.t);
  const p = phantomsHere(g).find((q) => idx(q.x, q.y) === i);
  if (!p) return null;
  const r = TEXT.readout;
  if (p.kind === 'you') return one('phantom', readout('readout.phantom', [groundWord(room, i)]));
  const doing = hash(g.seed, p.since, p.x) < 0.5 ? r.doing.asleep : r.doing.awake;
  return one('phantom', readout(`readout.phantom.${p.kind}`, [TEXT.animals.name[p.kind] ?? p.kind, doing, groundWord(room, i)]));
});

// ---- false choices -------------------------------------------------------------------------------

// Choices from other pages, for a page to carry falsely: the game's own words.
const POOL = () => [TEXT.hole.jump, TEXT.hole.climb, TEXT.animals.toad.listen, TEXT.animals.toad.attack].filter((l) => typeof l === 'string');
const NOT = new Set(['waking', 'end', 'options', 'sys', 'body.treatment']);

function falseChoice(g, e) {
  if (degree(g) < 2 || !e || NOT.has(e.id)) return [];
  if (hash(g.seed, e.id, g.turn) >= 1 / MAD().falseChoice) return [];
  const pool = POOL();
  const label = pool[Math.floor(hash(e.id, g.turn, g.seed) * pool.length)];
  return label ? [{ label, kind: 'action', run: 'body.nothing' }] : [];
}
defineRun('body.nothing', (g, e, o, ev) => {
  g.event = null;
  say(g, TEXT.body.log.nothing, 'plain');
  endTurn(g, ev);
});

// Every page of choices may carry one: registered once the systems have all defined their pages.
let carried = false;
on('newGame', () => {
  if (carried) return;
  carried = true;
  for (const id of Object.keys(PAGES)) if (!NOT.has(id)) addChoices(id, falseChoice, { order: 900 });
});

// ---- the page lies ------------------------------------------------------------------------------------

const MIND_LIES = ['calm', 'content', 'anxious', 'afraid', 'triumphant', 'depressed'];
const AIL_LIES = ['cold', 'hungry', 'pale', 'wet', 'poisoned'];

// Demented, your own page lies (3.7): `what` 'mind' gives a false word or null; 'ails' gives the
// list with one true line missing and one false one in it, or null. One page in five, the same while
// you look at it.
export function lies(g, what, list = null) {
  if (degree(g) !== 3) return null;
  if (hash(g.seed, what, g.turn) >= 1 / MAD().lies) return null;
  if (what === 'mind') return MIND_LIES[Math.floor(hash(g.turn, g.seed) * MIND_LIES.length)];
  const out = [...(list ?? [])];
  if (out.length) out.splice(Math.floor(hash(g.seed, g.turn, 'drop') * out.length), 1);
  const lie = AIL_LIES[Math.floor(hash('add', g.turn, g.seed) * AIL_LIES.length)];
  if (!out.some((l) => l.text === TEXT.body.condition[lie])) out.push({ text: TEXT.body.condition[lie] });
  return out;
}

// Visionary or lunatic, an observation now and then carries one word more (3.7): half the time a
// true word hidden from the sane (`true` given), half a false one (`false` given). For the
// creatures' readouts to ask: { word, true } or null.
export function extraWord(g, key, { true: truth = null, false: lie = null } = {}) {
  const d = degree(g);
  if (d < 1 || d > 2) return null;
  if (hash(g.seed, key, g.turn, 'extra') >= 1 / 6) return null;
  const real = hash(key, g.turn, g.seed) < 0.5;
  const word = real ? truth : lie;
  return word ? { word, true: real } : null;
}
