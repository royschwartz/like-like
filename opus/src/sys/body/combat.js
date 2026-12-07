// Your blows: what you hold, your strength, and striking an animal.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { chance } from '../../rng.js';
import { KINDS } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { isWeapon, gone } from '../items/api.js';
import { wakeAnimal, woundAnimal, nameOf } from '../animals/api.js';

export const weaponInHand = (g) => g.items.find((it) => isWeapon(it.key) && it.inHand) || null;

// Your strength in a blow: less with a broken bone.
export function strength(g) {
  const k = g.afflictions?.reduce((m, a) => m * (CONFIG.body.afflictions[a.id]?.strength ?? 1), 1) ?? 1;
  return g.str * k;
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

// You strike an animal. Asleep, it is always hit, and wakes.
export function attack(g, room, animal, ev) {
  const hit = animal.asleep || chance(g.rng, CONFIG.body.playerHits);
  wakeAnimal(g, animal);
  const dmg = hit ? playerDamage(g) : 0;
  ev.push({ type: 'attack', by: 'player', x: animal.x, y: animal.y, hit, dmg });
  if (!hit) {
    say(g, TEXT.body.log.youMiss(nameOf(animal)), 'plain');
    return;
  }
  say(g, TEXT.body.log.youHit(nameOf(animal), dmg), 'plain');
  woundAnimal(g, room, animal, dmg, ev);
}
