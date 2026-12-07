// What lies on the ground (December 4): "clothing can be dropped on the ground, where it will
// form pile of clothing. clothes can be dropped on top of clothes", "only clothing stacks when
// dropped thrown - other items get their own squares". A thing put down, thrown, or fallen out of
// a pocket comes to lie where it lands if nothing lies there, or, clothing, if only clothing
// does; else on the nearest open square that will have it, going round the ground from there.
// Claude's: nearest is by steps over open ground, the eight ways. Stepping onto things picks them
// up, as part of the step; a trap set on the ground (`set`) is not picked up, but taken up by
// choosing to (traps.js).
//
// How a thing on the ground is drawn is its kind's glyph (part 07 rule 1), but: a set trap "^"; a
// light or a stick of dynamite alight in flame ink; a vessel in the colour of what it holds, a book
// in its cover's (rule 4). Holding on it says its name, broken or ruined before it, what it is
// doing (rule 5's words: lit, set, sprung), and the ground under it.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS } from '../../path.js';
import { defineOccupant, emit, on } from '../../core/hooks.js';
import { say, canSay, makeRoom, statusLines } from '../../core/log.js';
import { currentRoom, terrainKind } from '../../core/world.js';
import { readout, one, groundWord } from '../../core/observe.js';
import { rowOf, kindOf, isClothing, canCarry, gain, nameOf } from './carry.js';
import { brokenWord } from './condition.js';
import { GROUND_WORDS } from './registry.js';

export const looseIn = (room) => (room.loose ??= []);
// What lies on a square that can be seen: the first that is not buried or sunk.
export const looseAt = (room, x, y) => looseIn(room).find((it) => it.x === x && it.y === y && !it.hidden) ?? null;

function mayLie(room, key, x, y) {
  const there = looseIn(room).filter((it) => it.x === x && it.y === y);
  return !there.length || (isClothing(key) && there.every((it) => isClothing(it.key) && !it.set));
}

function lieAt(room, key, x, y) {
  if (mayLie(room, key, x, y)) return { x, y };
  const { idx, size } = terrainGrid(room.t);
  const seen = new Set([idx(x, y)]);
  let ring = [{ x, y }];
  while (ring.length) {
    const next = [];
    for (const c of ring) {
      // the straight ways first, then the corners
      for (const [dx, dy] of NEIGHBOURS) {
        const [nx, ny] = [c.x + dx, c.y + dy];
        if (nx < 0 || ny < 0 || nx >= size || ny >= size || seen.has(idx(nx, ny))) continue;
        seen.add(idx(nx, ny));
        if (!terrainKind(room.t[idx(nx, ny)]).lie) continue;
        if (mayLie(room, key, nx, ny)) return { x: nx, y: ny };
        next.push({ x: nx, y: ny });
      }
    }
    ring = next;
  }
  return { x, y }; // nowhere else: where it landed after all
}

// Lay it down at (x, y), or as near as it may lie: where it lies.
export function layDown(room, it, x, y) {
  const at = lieAt(room, it.key, x, y);
  looseIn(room).push({ ...it, x: at.x, y: at.y });
  return at;
}

// Stepping onto things on the ground picks them up. What is too large to carry with what you
// have stays where it is, and so does a set trap.
export function pickUp(g, room) {
  // swimming, a large thing is not taken up: deep water takes it from your hands at every stroke
  // (review fixes: a floating spear let go and picked up again in one step)
  const swimming = terrainKind(room.t[terrainGrid(room.t).idx(g.x, g.y)])?.env?.water?.depth === 'deep';
  const tooBig = (it) => swimming && ['large', 'extra large'].includes(rowOf(it.key)?.size);
  const here = looseIn(room).filter((it) => it.x === g.x && it.y === g.y && !it.set && !it.hidden && !tooBig(it));
  if (!here.length) return;
  let refused = false;
  const took = [];
  for (const it of here) {
    // what fits is taken as it comes (what the first took up leaves room for the next, or not)
    if (!canCarry(g, it.key)) {
      refused = true;
      continue;
    }
    room.loose.splice(room.loose.indexOf(it), 1);
    const { x, y, ...rest } = it;
    took.push(it);
    gain(g, rest, null);
  }
  // a pile is one line, whatever is in it (two lines an action: the merge of the levels, December
  // 7; a line a thing ran a pile of three past two); too long for two, "the pile"
  if (took.length) {
    const names = took.map((it) => nameOf(it));
    let line = took.length === 1 ? TEXT.items.log.pickUp(names[0]) : TEXT.items.log.pickUpAll(names);
    if (statusLines(line) > CONFIG.saysAtMost) line = TEXT.items.log.pickUp(TEXT.items.log.pile);
    makeRoom(g, line);
    const said = say(g, line, 'plain');
    if (took.length === 1) said.item = took[0].key;
  }
  if (refused && canSay(g, TEXT.items.log.handsFull)) say(g, TEXT.items.log.handsFull, 'plain');
}
on('stepped', (g, room) => pickUp(g, room), { order: 10 });
// landing down a hole, or climbing down its rope: what lies on the square you come to
on('enterLevel', (g, level, how) => {
  if (how === 'hole' || how === 'ropeDown' || how === 'ladderDown') pickUp(g, currentRoom(g));
}, { order: 10 });

// How a thing lying there is drawn (ARCHITECTURE.md 5.1).
export function glyphOf(it) {
  const row = rowOf(it.key);
  const glyph = row?.glyph ?? { char: '?', ink: 'chalk' };
  if (it.set) return { char: '^', ink: 'steel' };
  if (it.lit && (row?.light || row?.fuse)) return { char: glyph.char, ...(glyph.drawing && { drawing: glyph.drawing }), ink: 'flame' };
  const color = it.liquid?.doses ? it.liquid.color : it.color;
  if (color) return { char: glyph.char, color };
  return glyph;
}

// What a thing lying there is doing, by rule 5's words, or null.
export function doingOf(it) {
  const D = TEXT.items.doing;
  if (it.set) return it.sprung ? D.sprung : D.set;
  if (it.lit) return D.lit;
  return null;
}

// What lies on a square: drawn by its kind, his drawing or its character (`sort` is its kind,
// which the map draws it by: a weapon the up arrow, clothing "c", a pile: `pile` is how many
// pieces), remembered as you last saw it.
defineOccupant({
  layer: 'item',
  order: 30,
  at: (g, room, x, y) => looseAt(room, x, y),
  seen: (g, room, i, vis, shown, rec) => !!rec,
  view: (g, room, item) => {
    const sort = ['weapon', 'clothing', 'armor'].includes(kindOf(item.key)) && !item.set ? kindOf(item.key) : null;
    const pile = sort === 'clothing' ? looseIn(room).filter((it) => it.x === item.x && it.y === item.y).length : 0;
    return {
      kind: 'item',
      key: item.key,
      glyph: glyphOf(item),
      ...(item.ruin && { ruin: item.ruin }),
      ...(sort && { sort }),
      ...(sort === 'clothing' && { pile }),
      ...(item.set && { set: true }),
      ...(item.lit && { lit: true }),
    };
  },
  // clothing on the ground is a pile of clothing, one piece or many (December 4); anything else
  // its name, broken before it if it is, as a modifier goes, and what it is doing
  readout: (g, room, i, thing) => {
    const r = TEXT.readout;
    const ground = groundWord(room, i);
    if (thing.sort === 'clothing') return one('item', readout('readout.pile', [r.who.pile, ground]));
    const { size } = terrainGrid(room.t);
    const rec = looseAt(room, i % size, Math.floor(i / size)) ?? thing;
    const broken = brokenWord(rec) ?? GROUND_WORDS.map((fn) => fn(rec)).find(Boolean);
    const doing = doingOf(rec);
    return one('item', readout(`readout.item.${thing.key}${doing ? `.${doing}` : ''}`, [broken ? r.modified(broken, nameOf(thing)) : nameOf(thing), doing, ground]));
  },
});

// Things buried or sunk (a level file's `hidden: true`: opus-levels' "buried in the sand, 3 turns a
// square", "sunk in the mud, 3 turns to feel for it"): not drawn, not picked up, until you feel for
// them where you stand: three turns of standing still on the square (one with a shovel in your
// hands) bring them up, to lie there and be taken. Claude's reading of the design's numbers.
const DIG = { turns: 3, shovel: 1 };
on('turn.you', (g, ev) => {
  const room = currentRoom(g);
  const hidden = looseIn(room).filter((it) => it.hidden && it.x === g.x && it.y === g.y);
  const S = (g.sys.items ??= {});
  if (!hidden.length || g.going || g.body?.still === false) {
    S.feeling = null;
    return;
  }
  const here = `${g.depth}.${g.room}.${g.x}.${g.y}`;
  if (S.feeling?.at !== here || S.feeling.turn !== g.turn - 1) S.feeling = { at: here, n: 0 };
  S.feeling.n += 1;
  S.feeling.turn = g.turn;
  const inHand = g.items.find((it) => it.at === 'hand');
  const need = rowOf(inHand?.key)?.work?.includes('dig') ? DIG.shovel : DIG.turns;
  if (S.feeling.n < need) return;
  for (const it of hidden) delete it.hidden;
  S.feeling = null;
  pickUp(g, room);
  // what was buried, taken up before the eyes of the room (the jealous cat is wronged: animals)
  emit('items.unburied', g, { room, x: g.x, y: g.y, things: hidden }, ev);
});

// Fire (part 07 rule 20: a turn in fire wears every thing that burns a step, but a magic weapon):
// what lies on a burning square of the level you are on (environment's `room.fire`, by square).
on('turn.world', (g) => {
  for (const room of g.level.rooms) {
    if (!room.fire) continue;
    const { idx } = terrainGrid(room.t);
    for (const it of looseIn(room)) {
      if (!room.fire[idx(it.x, it.y)] || !rowOf(it.key)?.burns || rowOf(it.key)?.magic) continue;
      it.ruin = Math.min(3, (it.ruin ?? 0) + 1);
    }
  }
});
