// Weapons (part 07 rules 20, 24 to 26, 84). Body makes your blow (its `attack`); this system
// wears what struck it, gives a magic weapon's power, and makes the tags work that are its own:
// - a blow of yours that lands wears the weapon in your hands a step with its row's `use` (three
//   times as likely on something hard, a creature whose row says `hard`), and a magic weapon's
//   power comes with it (magic.js);
// - slow (the sledgehammer, the pickaxe): a swing takes a second turn;
// - reach (spears, the staff): strike an animal two squares off in a straight line, the square
//   between open ("strike", on the row);
// - ranged (the bow, the sling): shoot what is at hand outside a pack, an arrow or a stone, at a
//   tapped square; it lands some of the time (bow 75, sling 70 in a hundred), an arrow lies where it
//   stops or breaks; a magic bow's or sling's shot carries its power.
// Which blows stun and knock out is part 08's (blunt, by weight of the blow): the rows' tags say
// which weapons are blunt.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { float } from '../../rng.js';
import { terrainGrid } from '../../grid.js';
import { KINDS, defineAbility, defineAim, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, terrainKind, blockerAt } from '../../core/world.js';
import { sightFrom } from '../../core/sight.js';
import { holeBelow } from '../../core/ways.js';
import { attack, exert, harm, isSpent, strength, weaponInHand } from '../body/api.js';
import { animalAt, animalsIn, wakeAnimal, nameOf as animalName } from '../animals/api.js';
import { atOf, held, hasTag, nameOf, removeItem, rowOf } from './carry.js';
import { gone, wearStep } from './condition.js';
import { layDown } from './ground.js';
import { landPower } from './magic.js';
import { throwLine } from './throw.js';
import { coatLands } from './vessels.js';

// ---- a blow that lands ------------------------------------------------------------------------

// Each blow of yours that landed this action (body's attack events): the weapon in your hands
// wears by its use, its power comes, and a slow one takes a second turn.
on('afterAct', (g, a, ev) => {
  const blows = ev.filter((e) => e.type === 'attack' && e.by === 'player' && e.hit && !e.thrown && !e.shot && !e.done);
  for (const e of blows) {
    e.done = true;
    const w = weaponInHand(g);
    if (!w) continue;
    const room = currentRoom(g);
    const struck = animalAt(room, e.x, e.y);
    landPower(g, w, room, struck, ev);
    coatLands(g, w, room, struck, ev);
    wearByUse(g, w, struck);
    if (hasTag(w.key, 'slow')) endTurn(g, ev);
  }
}, { order: 5 });

// A weapon used in a blow that landed wears a step with its row's chance, three times as likely
// on something hard (rule 20). Said when it does.
export function wearByUse(g, w, struck = null) {
  let p = rowOf(w.key)?.use ?? 0;
  if (!p || gone(w)) return false;
  if (struck && KINDS.creatures[struck.kind]?.hard) p *= CONFIG.items.wears.onHard;
  if (float(rngOf(g, 'items.use')) >= p) return false;
  return wearStep(g, w, 1, false);
}

// ---- reach -------------------------------------------------------------------------------------

// An animal you see two squares off in a straight line, the square between open, with a reach
// weapon in your hands: the first, or null.
export function reachTarget(g) {
  const w = weaponInHand(g);
  if (!w || !hasTag(w.key, 'reach') || gone(w)) return null;
  const room = currentRoom(g);
  const { idx, size } = terrainGrid(room.t);
  const vis = sightFrom(g, room);
  for (const a of animalsIn(room)) {
    const [dx, dy] = [a.x - g.x, a.y - g.y];
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== 2 || (dx && dy && Math.abs(dx) !== Math.abs(dy)) || (dx % 2) || (dy % 2)) continue;
    const [mx, my] = [g.x + dx / 2, g.y + dy / 2];
    if (mx < 0 || my < 0 || mx >= size || my >= size) continue;
    const between = terrainKind(room.t[idx(mx, my)]);
    if (!between.walk || between.bump || between.passage || blockerAt(g, room, mx, my)) continue;
    if (!vis[idx(a.x, a.y)]) continue;
    return a;
  }
  return null;
}
defineAbility({
  id: 'strike',
  color: 'red', // activity, the animal
  order: 65,
  offered: (g) => !!reachTarget(g),
  label: () => TEXT.items.ability.strike,
  run: (g, ev) => {
    const a = reachTarget(g);
    if (!a) return;
    attack(g, currentRoom(g), a, ev);
    endTurn(g, ev);
  },
});

// ---- shooting ----------------------------------------------------------------------------------

// The launcher in your hands, if it shoots: its row's `shot`, or null.
const launcher = (g) => {
  const w = held(g);
  return w && rowOf(w.key)?.shot && !gone(w) ? w : null;
};
// What you would shoot from it: an arrow (a bundle), or a stone, somewhere on you outside a pack.
export function missileFor(g) {
  const w = launcher(g);
  if (!w) return null;
  const kind = rowOf(w.key).shot.missile;
  return g.items.find((it) => it !== w && atOf(it) !== 'pack' && atOf(it) !== 'worn' && (rowOf(it.key)?.missile === kind || (kind === 'stone' && rowOf(it.key)?.stone))) ?? null;
}

defineAbility({
  id: 'shoot',
  color: 'red',
  order: 905,
  row: false,
  offered: (g) => !!missileFor(g),
  label: () => TEXT.items.ability.shoot,
  run: (g) => {
    g.event = null;
    g.aiming = { by: 'shoot' };
    say(g, TEXT.items.log.shootWhere, 'plain');
  },
});

function shootAt(g, tx, ty, ev) {
  g.aiming = null;
  const w = launcher(g);
  const m = missileFor(g);
  if (!w || !m || (tx === g.x && ty === g.y)) return;
  const shot = rowOf(w.key).shot;
  if (!isSpent(g, g)) exert(g, g, 'throw');
  // one arrow from the bundle, or the stone
  let one;
  if (rowOf(m.key).count) {
    m.count = (m.count ?? rowOf(m.key).count) - 1;
    one = { key: m.key, count: 1 };
    if (m.count <= 0) removeItem(g, m);
  } else {
    removeItem(g, m);
    const { inHand, at, lit, ...rest } = m;
    one = rest;
  }
  const room = currentRoom(g);
  const line = throwLine(g, tx, ty);
  const breaks = rowOf(one.key)?.missile === 'arrow' && float(rngOf(g, 'items.shoot')) < CONFIG.items.shoot.arrowBreaks;
  let lies = line.land;
  // at an animal, the shot's line says it (the polish of the log: "you shoot" and the shot's line
  // took the action's two rows, and the animal's answer went unsaid)
  if (!line.animal) say(g, TEXT.items.log.shoots, 'plain');
  if (line.animal) {
    const t = line.animal;
    lies = { x: t.x, y: t.y };
    wakeAnimal(g, t);
    const lands = float(rngOf(g, 'items.shoot')) < shot.lands * (isSpent(g, g) ? CONFIG.body.swing.spent : 1);
    if (lands) {
      const dmg = Math.max(1, Math.round(strength(g) * shot.per * CONFIG.items.wears.damage[w.ruin ?? 0]));
      ev.push({ type: 'attack', by: 'player', x: t.x, y: t.y, hit: true, dmg, shot: true });
      say(g, TEXT.items.log.shotHits(nameOf(one), dmg, animalName(t)), 'plain');
      harm(g, t, { much: dmg, kind: shot.kind ?? 'sharp', by: g }, ev);
      landPower(g, w, room, t, ev);
      wearByUse(g, w, t);
    } else {
      ev.push({ type: 'attack', by: 'player', x: t.x, y: t.y, hit: false, dmg: 0, shot: true });
      say(g, TEXT.items.log.shotMisses(animalName(t)), 'plain');
    }
  }
  if (!breaks) {
    if (line.down) {
      const b = holeBelow(g, room.hole);
      if (b) layDown(b.room, one, room.hole.below.x, room.hole.below.y);
    } else layDown(room, one, lies.x, lies.y);
  }
  ev.push({ type: 'throw', x: lies.x, y: lies.y });
  endTurn(g, ev);
}
defineAim('shoot', {
  path: (g, x, y) => throwLine(g, x, y).path,
  at: (g, x, y, ev) => shootAt(g, x, y, ev),
});
