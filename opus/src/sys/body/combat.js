// Blows (part 08 E): what you hold, your strength, striking an animal, and harm to any body.
// Your swing lands 85 in a hundred, less for weakness, fear, rage, blindness and a hurt arm
// (sheet.js swingOf); a blow costs 1 energy (2 with a heavy chest injury); spent, it costs nothing,
// lands half as often and does 1 (B5). A helpless body is always hit. A blow that would land may
// be turned by cover (E3): what you wear, an animal's hide. Harm comes off hp, on one place (E5),
// and a wound deep enough leaves an injury there (F2). Sharp and burning blows kill; a blunt blow
// that takes the last hp knocks out, and a blunt blow on the head or of a quarter of the top hp
// stuns (E7, E11: knock.js); never a lord. The blow that kills you marks your body (M5). A magic
// weapon's element rides on its blow (E12: elements.js).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { chance, float } from '../../rng.js';
import { KINDS, first } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay, markBlow } from '../../core/log.js';
import { checkDeath } from '../../core/turn.js';
import { NEIGHBOURS } from '../../path.js';
import { isWeapon, gone, wearWorn } from '../items/api.js';
import { wakeAnimal, woundAnimal, nameOf, rowOf, animalAt } from '../animals/api.js';
import { defineLine, statOf, amountOf } from './effects.js';
import { exert, spend } from './energy.js';
import { isHelpless, isSpent, isEnraged, swingOf, topHp } from './sheet.js';
import { placeOf, woundSize, leftBy, injure, hurtsOf } from './injuries.js';
import { knockOut, stun, isKnockedOut, wakeFromSleep } from './knock.js';
import { rider } from './elements.js';
import { mayStrike } from './mind.js';
import { has } from './skin.js';

export const weaponInHand = (g) => g.items.find((it) => isWeapon(it.key) && it.inHand) || null;

// Your strength in a blow: your strength line, doses, injuries and blood lost all read through it.
export function strength(g) {
  return g.body ? statOf(g, g, 'strength') : g.str;
}

// What a weapon does in a blow, held or thrown: strength times its row's blow, less as it wears;
// broken, no more than your bare hands.
export function weaponDamage(g, weapon) {
  const per = gone(weapon) ? CONFIG.body.fistDamagePerStr : (KINDS.items[weapon.key]?.blow?.per ?? CONFIG.body.fistDamagePerStr) * CONFIG.items.wears.damage[weapon.ruin ?? 0];
  return Math.max(1, Math.round(strength(g) * per));
}

// What a blow does: the weapon in hand, or bare hands; enraged, 1 more (J3).
export function playerDamage(g) {
  const weapon = weaponInHand(g);
  const n = weapon ? weaponDamage(g, weapon) : Math.max(1, Math.round(strength(g) * CONFIG.body.fistDamagePerStr));
  return g.body && isEnraged(g) ? n + CONFIG.body.mind.enragedBlow : n;
}

// The kind of your blow (E4): a weapon's row says it, fists are blunt.
export const blowKind = (g) => KINDS.items[weaponInHand(g)?.key]?.blow?.kind ?? 'blunt';

// A blow struck spent does at most this (B5).
export const feebly = (g, who, n) => (isSpent(g, who) ? Math.min(n, CONFIG.body.swing.spentHarm) : n);

// ---- cover (E3) ------------------------------------------------------------------------------------

// A body's cover, in a hundred: what you wear (each piece's row `cover`) and hold (`coverInHand`),
// never more than 60; an animal's hide or shell (its row's `cover`).
export function coverOf(g, who) {
  if (who !== g) return Math.min(CONFIG.body.cover.most, rowOf(who)?.cover ?? 0);
  let c = 0;
  for (const it of g.items) {
    const row = KINDS.items[it.key];
    if (!row || gone(it)) continue;
    if (it.at === 'worn') c += row.cover ?? 0;
    else if (it.at === 'hand') c += row.coverInHand ?? 0;
  }
  return Math.min(CONFIG.body.cover.most, c);
}

// Is a blow that would land turned aside (E3)? A blow from a body (not the world's harm, not a
// fall); a lord's cover is the lords' part. A turned blow may wear the piece that turned it.
export function turned(g, who, blow = {}) {
  if (blow.by == null || blow.by === 'world' || blow.cover === false) return false;
  const c = coverOf(g, who);
  if (c <= 0 || float(rngOf(g, 'body.cover')) * 100 >= c) return false;
  if (who === g) wearWorn(g, CONFIG.body.cover.wears, null);
  return true;
}

// ---- harm --------------------------------------------------------------------------------------------

// Harm to a body (E6): blow { much, kind, by, place, low, element, cover }. Turned by cover, or
// off hp on a place, leaving an injury by its size (F2), the kill always one. On a knocked-out body
// any blow kills; asleep where you fell, a blow wakes you. A sharp or burning last blow kills; a
// blunt one knocks out (not a lord, not a body that says `noKnock`); a blunt blow on the head or of
// a quarter of the top hp stuns. Returns { dealt, died, turned, out, stunned, place }.
export function harm(g, who, blow, ev = []) {
  const n = Math.max(0, Math.round(amountOf({ line: 'hp', much: blow?.much ?? 0 })));
  const kind = blow?.kind ?? null;
  const by = blow?.by == null || blow.by === g ? 'g' : blow.by;
  if (n > 0 && kind && turned(g, who, { ...blow, by })) {
    if (who === g && canSay(g, TEXT.body.log.turned)) say(g, TEXT.body.log.turned, 'plain');
    return { dealt: 0, died: false, turned: true };
  }
  const place = kind ? placeOf(g, who, blow) : null;
  const lord = !!who?.lord || (g.lords ?? []).includes(who);
  if (who === g) {
    // a blow by a creature that would kill or fell you may be turned whole by luck (part 02 rule
    // 22: magic answers `magic.spare`; the wave B merge)
    const fells = (isKnockedOut(g, g) && (n > 0 || kind)) || (n > 0 && g.hp - n <= 0);
    if (fells && by !== 'g' && by !== 'world' && first('magic.spare', g, blow)) return { dealt: 0, died: false, turned: true };
    if (g.body?.out?.why === 'asleep' && n > 0) wakeFromSleep(g);
    // knocked out, any blow kills (E7)
    if (isKnockedOut(g, g) && (n > 0 || kind)) {
      g.hp = 0;
      return { dealt: n, died: checkDeath(g, ev), place };
    }
    const last = g.hp - n <= 0;
    // the blow that kills or knocks out marks the body (M5, F2)
    const grade = kind ? leftBy(g, woundSize(g, g, n), last && n > 0) : null;
    if (grade) injure(g, g, { place, kind, grade, by }, ev);
    if (last && n > 0 && kind === 'blunt' && !blow?.kills) {
      // knocked out you lie at the edge of it: core counts no hp as death, so it is held at 1
      g.hp = 1;
      knockOut(g, g, ev);
      return { dealt: n, died: false, out: true, place };
    }
    g.hp = Math.max(0, g.hp - n);
    if (g.hp <= 0) return { dealt: n, died: checkDeath(g, ev), place };
    const stunned = kind === 'blunt' && n > 0 && (place === 'head' || n >= topHp(g, g) * CONFIG.body.blunt.stun) && stun(g, g, ev);
    if (blow?.element) rider(g, g, blow.element, ev);
    return { dealt: n, died: false, stunned, place };
  }
  const room = (g.levels?.[who.depth] ?? g.level).places[who.room];
  if (isKnockedOut(g, who)) {
    woundAnimal(g, room, who, Math.max(n, who.hp), ev, by);
    return { dealt: n, died: true, place };
  }
  const last = who.hp - n <= 0;
  const grade = kind ? leftBy(g, woundSize(g, who, n), last && n > 0) : null;
  if (grade && !last) injure(g, who, { place, kind, grade, by }, ev);
  if (last && n > 0 && kind === 'blunt' && !lord && !rowOf(who)?.noKnock) {
    if (grade) injure(g, who, { place, kind, grade, by }, ev);
    knockOut(g, who, ev, by);
    return { dealt: n, died: false, out: true, place };
  }
  woundAnimal(g, room, who, n, ev, by, kind);
  if (who.hp <= 0) return { dealt: n, died: true, place };
  const stunned = kind === 'blunt' && n > 0 && !lord && (place === 'head' || n >= topHp(g, who) * CONFIG.body.blunt.stun) && stun(g, who, ev);
  if (blow?.element) rider(g, who, blow.element, ev, by);
  return { dealt: n, died: false, stunned, place };
}

// ---- your blow ------------------------------------------------------------------------------------------

// Confused, one swing in four falls on another body beside you, or on nothing (J8).
function astray(g, room, animal) {
  if (!has(g, g, 'confused') || float(rngOf(g, 'body.astray')) >= 0.25) return animal;
  const others = NEIGHBOURS.map(([dx, dy]) => animalAt(room, g.x + dx, g.y + dy)).filter((a) => a && a !== animal);
  return others[0] ?? null;
}

// You strike an animal. Asleep, it is always hit, and wakes. The blow costs a breath (2 with a
// heavy chest injury), unless you are spent, when it is feeble. Its hide may turn it. In crisis,
// or barred by a dread, you cannot strike what you fear (J5, J6).
export function attack(g, room, animal, ev) {
  if (g.body && !mayStrike(g, animal)) {
    say(g, TEXT.body.log.cannot, 'plain');
    return;
  }
  const target = g.body ? astray(g, room, animal) : animal;
  const feeble = isSpent(g, g);
  // 5 in a hundred less for each point of the target's speed over 10, more under (E1)
  const quick = target ? 0.05 * ((statOf(g, target, 'speed') ?? 10) - 10) : 0;
  const swing = Math.max(CONFIG.body.swing.least, Math.min(CONFIG.body.swing.most, swingOf(g) - quick));
  const hit = !!target && (isHelpless(g, target) || chance(g.rng, quick ? swing : swingOf(g)));
  if (!feeble) {
    const extra = g.body ? (hurtsOf(g, g).blow ?? 1) - 1 : 0;
    exert(g, g, 'blow');
    if (extra > 0) spend(g, g, extra, 'blow');
  }
  if (!target) {
    ev.push({ type: 'attack', by: 'player', x: animal.x, y: animal.y, hit: false, dmg: 0 });
    markBlow(say(g, TEXT.body.log.youMiss(nameOf(animal)), 'plain'), animal.id ?? animal.kind);
    return;
  }
  wakeAnimal(g, target);
  const dmg = hit ? (feeble ? Math.min(playerDamage(g), CONFIG.body.swing.spentHarm) : playerDamage(g)) : 0;
  ev.push({ type: 'attack', by: 'player', x: target.x, y: target.y, hit, dmg });
  // your blow at it: its answer in the same action calls it "it" (log.js sayAnswer)
  const about = target.id ?? target.kind;
  if (!hit) {
    markBlow(say(g, TEXT.body.log.youMiss(nameOf(target)), 'plain'), about);
    return;
  }
  if (turned(g, target, { by: g })) {
    markBlow(say(g, TEXT.body.log.youMiss(nameOf(target)), 'plain'), about);
    return;
  }
  markBlow(say(g, TEXT.body.log.youHit(nameOf(target), dmg), 'plain'), about);
  const element = KINDS.items[weaponInHand(g)?.key]?.element ?? null;
  harm(g, target, { much: dmg, kind: blowKind(g), by: g, cover: false, ...(element && { element }) }, ev);
}

// The hp line (5.4): takes is harm; adds heals up to the top; sets.
defineLine('hp', {
  apply: (g, who, effect, n, { ev, by }) => {
    if (effect.does === 'takes') return harm(g, who, { much: n, kind: effect.kind ?? null, by, place: effect.place, low: effect.low, cover: false }, ev).dealt > 0;
    const top = topHp(g, who);
    if (effect.does === 'adds') who.hp = Math.min(top, who.hp + n);
    else if (effect.does === 'sets') who.hp = Math.min(top, n);
    if (who === g && g.hp <= 0) checkDeath(g, ev);
    return true;
  },
});
