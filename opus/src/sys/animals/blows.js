// Blows between animals and you, and between animals (part 03 rules 4, 6, 62; part 08 E): an
// animal's bite or blow at you with its rider, a large animal's blow that throws you, a blow at
// another animal, a noise. Chance from the animals' own streams, so a new kind changes none of
// the built game's luck.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { chance } from '../../rng.js';
import { rngOf } from '../../core/state.js';
import { say, canSay, sayAnswer } from '../../core/log.js';
import { noise, currentRoom, terrainKind, mayStand, blockerAt } from '../../core/world.js';
import { apply, harm, spend, isSpent, isHelpless } from '../body/api.js';
import { wearWorn } from '../items/api.js';
import { row, fright } from './mind.js';
import { st, gs, seeing } from './state.js';

const rng = (g) => rngOf(g, 'animals.blow');

// The name an animal goes by to you now: its name once you know it, else its plain noun.
export function shownName(g, a) {
  const T = TEXT.animals;
  if (a.kind === 'goldenToad' || gs(g).known[a.kind]) return T.name[a.kind] ?? T.name.goldenToad;
  return T.noun[a.kind] ?? T.name[a.kind] ?? T.name.goldenToad;
}

// A line said if the action has room for it and you are not lying helpless (two lines an action).
export function tell(g, line, kind = 'plain') {
  if (!line || isHelpless(g, g) || !canSay(g, line)) return false;
  say(g, line, kind);
  return true;
}

// An animal's blow at you, or its miss (log.js sayAnswer): "it" right after your blow at it, so the
// two fit the log's two rows; one that hurts you is said over your blow where they do not. Not while
// you lie helpless.
export function answer(g, a, named, it, kind) {
  if (isHelpless(g, g)) return null;
  return sayAnswer(g, a.id ?? a.kind, named, it, kind, kind === 'bad');
}

// An effect lands, and where it does not take (a line part 08 has not defined yet), its `else`.
export function land(g, who, effect, ev, by) {
  if (!effect) return false;
  const { else: instead, ...e } = effect;
  const { took } = apply(g, who, e, { ev, by });
  if (!took && instead) return apply(g, who, instead, { ev, by }).took;
  return took;
}

// A noise on the level you are on (loud 1 to 3: part 03 rule 14), from (x, y) of a room.
export function makeNoise(g, room, x, y, loud, ev) {
  if (room?.depth !== g.depth) return;
  const s = (room.sys ??= {}).animals;
  if (s && loud >= 3) s.sound = { turn: g.turn, x, y };
  noise(g, { room, x, y, loud }, ev);
}

// Its cover (guard 1 is 15 in a hundred, guard 2 is 30: the join's ruling 22) and what its state
// takes off it: a crayfish just shed, a rolled urchin.
export function coverOf(g, a) {
  const s = st(a);
  if (s.soft > g.turn) return 0;
  let c = row(a).guard ?? 0;
  if (s.rolled > g.turn) c = Math.max(c, 30);
  if (s.coats) c += 15 * s.coats;
  if (s.weeping > g.turn) c = 0; // the beast of tears' open belly
  return c;
}

// A large animal's blow that does harm throws you one square straight back (rule 4.3): into a
// wall, 1 more harm; onto what stands there, nothing.
function throwBack(g, room, a, ev) {
  const dx = Math.sign(g.x - a.x);
  const dy = Math.sign(g.y - a.y);
  const [x, y] = [g.x + dx, g.y + dy];
  const { size, idx } = terrainGrid(room.t);
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const k = terrainKind(room.t[idx(x, y)]);
  if (!k.walk || k.bump || k.passage) {
    if (!k.passage && !k.walk) harm(g, g, { much: CONFIG.animals.throwWall, kind: 'blunt', by: a }, ev);
    return;
  }
  if (blockerAt(g, room, x, y)) return;
  [g.x, g.y] = [x, y];
  tell(g, TEXT.animals.log.thrown, 'bad');
  ev.push({ type: 'thrown', x, y });
}

// An animal strikes you: it lands by its chance (half when it is spent, always on you lying
// helpless), does its blow's harm and costs it a breath (part 08 B2, B5); a hit lands its rider
// (2.14), and a large one's throws you. Returns whether it hit.
export function strikeYou(g, room, a, ev, blow = row(a).blow) {
  const feeble = isSpent(g, a);
  const lands = (blow.lands ?? 0.5) + (a.vigour ?? 0) * (row(a).day?.hits ?? 0);
  // the gaze of justice's slip: it reads you, its blows land without fail (part 02; the wave B merge)
  const sure = (st(a).sure ?? -1) > g.turn;
  const hit = isHelpless(g, g) || sure || chance(rng(g), feeble ? lands * CONFIG.body.swing.spent : lands);
  if (!feeble) spend(g, a, CONFIG.body.effort.blow, 'blow');
  else (a.body ??= {}).actedAt = g.turn;
  const much = blow.much ?? 1;
  const dmg = hit ? (feeble ? Math.min(much, CONFIG.body.swing.spentHarm) : much) : 0;
  const name = shownName(g, a);
  ev.push({ type: 'attack', by: a.kind, x: g.x, y: g.y, hit, dmg });
  st(a).struckAt = g.turn;
  if (!hit) {
    if (!blow.unfelt) answer(g, a, TEXT.animals.log.misses(name), TEXT.animals.log.itMisses, 'plain');
    return false;
  }
  if (dmg > 0 && g.hp - dmg > 0 && !blow.unfelt) answer(g, a, TEXT.animals.log.hits(name, dmg), TEXT.animals.log.itHits(dmg), 'bad');
  if (dmg > 0) wearWorn(g, CONFIG.items.wears.struck);
  if (dmg > 0) harm(g, g, { much: dmg, kind: blow.kind, by: a }, ev);
  if (g.hp <= 0) return true;
  for (const r of blow.rider ?? []) land(g, g, r, ev, a);
  if (dmg > 0 && row(a).size === 'large' && room === currentRoom(g)) throwBack(g, room, a, ev);
  return true;
}

// An animal strikes another: its chance against the other's cover, its harm (more against its own
// prey where its row says so), a fright to the struck, and the noise of a fight. Returns whether it
// hit. A kill is the `kill` hooks' (its corpse, part 05's share of it).
export function strikeAnimal(g, room, a, b, ev, much = null) {
  const R = row(a);
  const blow = R.blow ?? {};
  const lands = (blow.lands ?? 0.5) * (1 - coverOf(g, b) / 100);
  const hit = isHelpless(g, b) || chance(rng(g), lands);
  spend(g, a, CONFIG.body.effort.blow, 'blow');
  st(a).struckAt = g.turn;
  makeNoise(g, room, b.x, b.y, CONFIG.animals.blowLoud, ev);
  if (!hit) return false;
  const n = much ?? ((R.prey ?? []).includes(b.kind) && R.preyMuch ? R.preyMuch : blow.much ?? 1);
  fright(g, b, CONFIG.animals.fear.fright, a);
  st(b).attacker = a.id;
  harm(g, b, { much: Math.max(1, n), kind: blow.kind ?? 'sharp', by: a }, ev);
  return true;
}

// Is square (x, y) one an animal may stand on (and not a hazard it goes round)?
export const free = (g, room, x, y, a) => mayStand(g, room, x, y, a);

// Its square lit now, for those that shun the light.
export const litAt = (g, room, x, y) => {
  const { lit, idx } = seeing(g, room);
  return !!lit[idx(x, y)];
};
