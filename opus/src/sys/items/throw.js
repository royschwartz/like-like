// Throwing (November 28): "there is a throw action in the abilities menu. you select an item to
// throw then where to throw it. down the hole means it shows up there". Choosing an item to throw
// (from the abilities, or its own page) leaves you aiming: the next tap on the map is where. It
// flies in a straight line: it stops at an animal in the way, and wakes and wounds it; short of a
// wall or anything else in the way; and a hole it is thrown at, it goes down, and shows up on the
// square under it. Tapping yourself, or doing anything else, puts it away. A thing may wear where
// it lands, more likely down a hole; it never goes (December 2: "thrown weapons and items don't
// gone, just go to ruined or diminished"). Part 07 rule 26: a weapon with a thrown blow (a
// throwing knife) does that; glass breaks at once and splashes what it holds on what it hits (rule
// 55: the `items.splash` hook, matter's); a battery may lose a charge; a ball bounces a square on;
// a magic weapon thrown is still magic (weapons.js gives the power); a lit stick of dynamite keeps
// burning where it lands, and goes out in water.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { float } from '../../rng.js';
import { KINDS, defineAbility, defineAim, definePage, defineRun, emit } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, terrainKind, blockerAt } from '../../core/world.js';
import { openEvent, paragraphs } from '../../core/pages.js';
import { holeBelow } from '../../core/ways.js';
import { exert, feebly, harm, isSpent, strength } from '../body/api.js';
import { wakeAnimal, nameOf as animalName } from '../animals/api.js';
import { atOf, isWeapon, nameOf, rowOf } from './carry.js';
import { LAST, wearing, sayWorn, gone, powerGone } from './condition.js';
import { layDown } from './ground.js';
import { stateWords } from './pages.js';
import { STARTS } from './registry.js';
import { wetAt } from './light.js';
import { landPower } from './magic.js';

export function startAim(g, i) {
  if (!g.items[i]) return;
  g.event = null;
  g.aiming = { by: 'throw', item: i };
  say(g, TEXT.items.log.throwWhere, 'plain');
}
STARTS.throw = startAim;

// The squares from (ax, ay) to (bx, by), the first left out (Bresenham).
export function lineFrom(ax, ay, bx, by) {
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

// What a thing does thrown: its thrown blow (a throwing knife), else its blow in the hand, less as
// it wears; broken, no more than bare hands; what is no weapon does nothing.
export function thrownDamage(g, it) {
  const row = rowOf(it.key);
  if (!isWeapon(it.key) || !row?.blow) return 0;
  const per = gone(it) ? CONFIG.body.fistDamagePerStr : (row.throwBlow?.per ?? row.blow.per) * CONFIG.items.wears.damage[it.ruin ?? 0];
  return Math.max(1, Math.round(strength(g) * per));
}

// A ball bounces a square on, past where it lands, if the square is open (rule 46's ball).
function bounced(room, from, to) {
  const { idx, size } = terrainGrid(room.t);
  const [dx, dy] = [Math.sign(to.x - from.x), Math.sign(to.y - from.y)];
  const [x, y] = [to.x + dx, to.y + dy];
  if (x < 0 || y < 0 || x >= size || y >= size || !terrainKind(room.t[idx(x, y)]).lie) return to;
  return { x, y };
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
  const row = rowOf(it.key);
  const was = it.ruin ?? 0;
  const ruin = Math.min(LAST, was + wearing(g, it.key, line.down));
  const landed = ruin ? { ...rest, ruin } : { ...rest };
  if (ruin >= LAST && !gone(it)) powerGone(null, landed);
  // a battery may lose a charge (rule 20); a lit fuse keeps burning, a lit light goes out
  if (it.key === 'battery' && (landed.charges ?? row.charges) > 0 && float(rngOf(g, 'items.battery')) < CONFIG.items.wears.batteryThrown) {
    landed.charges = (landed.charges ?? row.charges) - 1;
  }
  if (lit && row?.fuse) landed.lit = lit;
  const glassBroke = row?.glass && ruin >= LAST && was < LAST;
  let lies = line.land;
  if (line.animal) {
    const t = line.animal;
    lies = layDown(room, landed, t.x, t.y);
    const dmg = thrownDamage(g, it) ? (feeble ? feebly(g, g, thrownDamage(g, it)) : thrownDamage(g, it)) : 0;
    wakeAnimal(g, t);
    ev.push({ type: 'attack', by: 'player', x: t.x, y: t.y, hit: true, dmg, thrown: true });
    say(g, TEXT.items.log.thrownHits(name, dmg, animalName(t)), 'plain');
    if (dmg) {
      harm(g, t, { much: dmg, kind: KINDS.items[it.key]?.blow?.kind ?? 'blunt', by: g }, ev);
      landPower(g, it, room, t, ev);
    }
    if (glassBroke && it.liquid?.doses) emit('items.splash', g, { room, x: t.x, y: t.y, animal: t, liquid: it.liquid }, ev);
  } else if (line.down) {
    const b = holeBelow(g, room.hole);
    if (b) layDown(b.room, landed, room.hole.below.x, room.hole.below.y);
    say(g, TEXT.items.log.throwsDown(name), 'plain');
  } else {
    const to = row?.bounce ? bounced(room, { x: g.x, y: g.y }, line.land) : line.land;
    lies = layDown(room, landed, to.x, to.y);
    say(g, TEXT.items.log.throws(name), 'plain');
    if (glassBroke && it.liquid?.doses) emit('items.splash', g, { room, x: lies.x, y: lies.y, animal: null, liquid: it.liquid }, ev);
  }
  // a lit stick of dynamite that lands in water goes out (rule 87)
  if (!line.down && landed.lit && wetAt(room, lies.x, lies.y)) {
    const lying = room.loose.find((l) => l.x === lies.x && l.y === lies.y && l.key === landed.key && l.lit);
    if (lying) delete lying.lit;
  }
  // what wore where you can see it is said; down the hole, you find out when you get there
  if (ruin > was && !line.down) sayWorn(g, landed, !line.animal);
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
