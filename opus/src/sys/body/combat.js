// Blows (part 08 E): what you hold, your strength, striking an animal, and harm to any body.
// Your swing lands 85 in a hundred, less for weakness and fear (sheet.js swingOf); a blow costs 1
// energy; spent, it costs nothing, lands half as often and does 1 (B5). A helpless body (an animal
// asleep) is always hit. Harm comes off hp; at none left you die (death.js), an animal dies (its
// `kill` hooks: its corpse, the love it gives). Knocking out, stuns, places and injuries are wave A.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { chance } from '../../rng.js';
import { KINDS } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { checkDeath } from '../../core/turn.js';
import { isWeapon, gone } from '../items/api.js';
import { wakeAnimal, woundAnimal, nameOf } from '../animals/api.js';
import { defineLine, statOf, amountOf } from './effects.js';
import { exert } from './energy.js';
import { isHelpless, isSpent, swingOf, topHp } from './sheet.js';

export const weaponInHand = (g) => g.items.find((it) => isWeapon(it.key) && it.inHand) || null;

// Your strength in a blow: your strength line (doses and all), less with a broken bone.
export function strength(g) {
  const k = g.afflictions?.reduce((m, a) => m * (CONFIG.body.afflictions[a.id]?.strength ?? 1), 1) ?? 1;
  return (g.body ? statOf(g, g, 'strength') : g.str) * k;
}

// What a weapon does in a blow, held or thrown: strength times its row's blow, less as it wears;
// broken, no more than your bare hands.
export function weaponDamage(g, weapon) {
  const per = gone(weapon) ? CONFIG.body.fistDamagePerStr : (KINDS.items[weapon.key]?.blow?.per ?? CONFIG.body.fistDamagePerStr) * CONFIG.items.wears.damage[weapon.ruin ?? 0];
  return Math.max(1, Math.round(strength(g) * per));
}

// What a blow does: the weapon in hand, or bare hands.
export function playerDamage(g) {
  const weapon = weaponInHand(g);
  return weapon ? weaponDamage(g, weapon) : Math.max(1, Math.round(strength(g) * CONFIG.body.fistDamagePerStr));
}

// The kind of your blow (E4): a weapon's row says it, fists are blunt.
export const blowKind = (g) => KINDS.items[weaponInHand(g)?.key]?.blow?.kind ?? 'blunt';

// A blow struck spent does at most this (B5).
export const feebly = (g, who, n) => (isSpent(g, who) ? Math.min(n, CONFIG.body.swing.spentHarm) : n);

// Harm to a body (E6): blow { much, kind, by }. Off your hp, and at none you die; off an animal's,
// and at none it dies by `by` (you: 'g'). Returns { dealt, died }.
export function harm(g, who, blow, ev = []) {
  const n = Math.max(0, Math.round(amountOf({ line: 'hp', much: blow?.much ?? 0 })));
  if (who === g) {
    g.hp = Math.max(0, g.hp - n);
    const died = g.hp <= 0 ? checkDeath(g, ev) : false;
    return { dealt: n, died };
  }
  const room = (g.levels?.[who.depth] ?? g.level).places[who.room];
  const by = blow?.by == null || blow.by === g ? 'g' : blow.by;
  woundAnimal(g, room, who, n, ev, by);
  return { dealt: n, died: who.hp <= 0 };
}

// A treatment (G3, the healing machine's): your hp refilled, and, chosen, one thing that ails you
// mended (a built affliction by its id). Returns true.
export function treat(g, choice = null, ev = []) {
  g.hp = topHp(g, g);
  if (choice) g.afflictions = (g.afflictions ?? []).filter((a) => a.id !== choice);
  return true;
}

// You strike an animal. Asleep, it is always hit, and wakes. The blow costs a breath, unless you
// are spent, when it is feeble.
export function attack(g, room, animal, ev) {
  const feeble = isSpent(g, g);
  const hit = isHelpless(g, animal) || chance(g.rng, swingOf(g));
  if (!feeble) exert(g, g, 'blow');
  wakeAnimal(g, animal);
  const dmg = hit ? (feeble ? Math.min(playerDamage(g), CONFIG.body.swing.spentHarm) : playerDamage(g)) : 0;
  ev.push({ type: 'attack', by: 'player', x: animal.x, y: animal.y, hit, dmg });
  if (!hit) {
    say(g, TEXT.body.log.youMiss(nameOf(animal)), 'plain');
    return;
  }
  say(g, TEXT.body.log.youHit(nameOf(animal), dmg), 'plain');
  harm(g, animal, { much: dmg, kind: blowKind(g), by: g }, ev);
}

// The hp line (5.4): takes is harm; adds heals up to the top; sets.
defineLine('hp', {
  apply: (g, who, effect, n, { ev, by }) => {
    if (effect.does === 'takes') return harm(g, who, { much: n, kind: effect.kind ?? null, by }, ev).dealt > 0;
    const top = topHp(g, who);
    if (effect.does === 'adds') who.hp = Math.min(top, who.hp + n);
    else if (effect.does === 'sets') who.hp = Math.min(top, n);
    if (who === g && g.hp <= 0) checkDeath(g, ev);
    return true;
  },
});
