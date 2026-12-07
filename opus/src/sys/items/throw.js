// Throwing (November 28): "there is a throw action in the abilities menu. you select an item to
// throw then where to throw it. down the hole means it shows up there". Choosing an item to throw
// (from the abilities, or its own page) leaves you aiming: the next tap on the map is where. It
// flies in a straight line: it stops at an animal in the way, and wakes and wounds it; short of a
// wall or anything else in the way; and a hole it is thrown at, it goes down, and shows up on the
// square under it. Tapping yourself, or doing anything else, puts it away. A weapon may wear where
// it lands, more likely down a hole; it never goes (December 2: "thrown weapons and items don't
// gone, just go to ruined or diminished").

import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { KINDS, defineAbility, defineAim, definePage, defineRun } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, terrainKind, blockerAt } from '../../core/world.js';
import { openEvent, paragraphs } from '../../core/pages.js';
import { holeBelow } from '../../core/ways.js';
import { weaponDamage, exert, feebly, harm, isSpent } from '../body/api.js';
import { wakeAnimal } from '../animals/api.js';
import { atOf, isWeapon, nameOf } from './carry.js';
import { LAST, wearing, sayWorn } from './condition.js';
import { layDown } from './ground.js';
import { stateWords } from './pages.js';

export function startAim(g, i) {
  if (!g.items[i]) return;
  g.event = null;
  g.aiming = { by: 'throw', item: i };
  say(g, TEXT.items.log.throwWhere, 'plain');
}

// The squares from (ax, ay) to (bx, by), the first left out (Bresenham).
function lineFrom(ax, ay, bx, by) {
  const out = [];
  const dx = Math.abs(bx - ax);
  const dy = -Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1;
  const sy = ay < by ? 1 : -1;
  let err = dx + dy;
  let [x, y] = [ax, ay];
  while (x !== bx || y !== by) {
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
    out.push({ x, y });
  }
  return out;
}

// Where a throw at (tx, ty) goes: { path, land, animal, down }. path: the squares it crosses, to
// show while aiming.
export function throwLine(g, tx, ty) {
  const room = currentRoom(g);
  const { idx } = terrainGrid(room.t);
  const path = [];
  let land = { x: g.x, y: g.y };
  for (const c of lineFrom(g.x, g.y, tx, ty)) {
    const t = room.t[idx(c.x, c.y)];
    if (!terrainKind(t).fly) break;
    path.push(c);
    const blocker = blockerAt(g, room, c.x, c.y);
    if (blocker) return { path, land: c, animal: blocker.rec, down: false };
    if (t === 'hole') {
      if (c.x === tx && c.y === ty) return { path, land: c, animal: null, down: true };
      continue; // over it, not into it
    }
    land = c;
  }
  return { path, land, animal: null, down: false };
}

function throwAt(g, tx, ty, ev) {
  const i = g.aiming.item;
  g.aiming = null;
  const it = g.items[i];
  if (!it || (tx === g.x && ty === g.y)) return;
  // a throw costs a breath; spent, it costs nothing and does at most 1 (part 08 B2, B5)
  const feeble = isSpent(g, g);
  if (!feeble) exert(g, g, 'throw');
  const room = currentRoom(g);
  const name = nameOf(it);
  const { inHand, at, lit, ...rest } = it;
  const line = throwLine(g, tx, ty);
  g.items.splice(i, 1);
  const was = it.ruin ?? 0;
  const ruin = Math.min(LAST, was + wearing(g, it.key, line.down));
  const landed = ruin ? { ...rest, ruin } : rest;
  let lies = line.land;
  if (line.animal) {
    const t = line.animal;
    lies = layDown(room, landed, t.x, t.y);
    const dmg = isWeapon(it.key) ? (feeble ? feebly(g, g, weaponDamage(g, it)) : weaponDamage(g, it)) : 0;
    wakeAnimal(g, t);
    ev.push({ type: 'attack', by: 'player', x: t.x, y: t.y, hit: true, dmg });
    say(g, TEXT.items.log.thrownHits(name, dmg), 'plain');
    if (dmg) harm(g, t, { much: dmg, kind: KINDS.items[it.key]?.blow?.kind ?? 'blunt', by: g }, ev);
  } else if (line.down) {
    const b = holeBelow(g, room.hole);
    if (b) layDown(b.room, landed, room.hole.below.x, room.hole.below.y);
    say(g, TEXT.items.log.throwsDown(name), 'plain');
  } else {
    lies = layDown(room, landed, line.land.x, line.land.y);
    say(g, TEXT.items.log.throws(name), 'plain');
  }
  // what wore where you can see it is said; down the hole, you find out when you get there
  if (ruin > was && !line.down) sayWorn(g, landed);
  ev.push({ type: 'throw', x: lies.x, y: lies.y });
  endTurn(g, ev);
}

defineAim('throw', {
  path: (g, x, y) => throwLine(g, x, y).path,
  at: (g, x, y, ev) => throwAt(g, x, y, ev),
});

// In the star's list while you carry anything: a page of what you carry, to choose one; then
// where (startAim). What you wear is not thrown.
defineAbility({
  id: 'throw',
  color: 'red', // activity; violence
  order: 900,
  row: false,
  offered: (g) => g.items.length > 0,
  label: () => TEXT.items.item.throw,
  run: (g, ev) => openEvent(g, { id: 'throw', passages: paragraphs([TEXT.items.item.throw]) }, ev),
});
definePage('throw', {
  options: (g) => g.items.flatMap((it, i) => (atOf(it) !== 'worn' ? [{ label: nameOf(it), kind: 'item', run: 'aim', arg: i, place: stateWords(it) }] : [])),
});
defineRun('aim', (g, e, o) => startAim(g, o.arg));
