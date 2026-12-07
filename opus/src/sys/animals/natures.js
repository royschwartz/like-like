// Each kind's nature (part 03 rules 7 to 9 and its catalogue, 3.1 to 3.7): the one thing it does
// that no other kind does, as the old books say, turned into a rule. A nature is fixed, it shows
// (its act word on the observe line while it does it), and it can be turned to use.
//
// What a nature needs of a system not built on this branch it asks through a named hook, which
// that system answers when it comes (ARCHITECTURE.md 6.2; listed in NOTES.md, "Wave B creatures"):
//   'animals.fire' (g, room, x, y, turns, ev)   set fire on a square (the useless bull, the phoenix)
//   'animals.douse' (g, room, x, y, ev)         a light there goes out (the green lion)
//   'animals.gas' (g, room, kind, turns, ev)    bad air fills a room (the circular serpent)
//   'animals.saw' (g, room, x, y, ev)           thorns on a square are cut down (the playful beast)
//   'animals.cleanse' (g, room, ev)             a room's water is made clean a day (the flesh animal)
//   'animals.yield' (g, room, x, y, what, ev)   a thing an animal leaves (castor, antlers, a sprig,
//                                               a feather, a spine, a fish): items lays it down
//   'animals.crow', 'animals.scream' (g, room, a, ev)   a lord that hears it goes home, or wakes
//   'animals.ash' (g, room, x, y, ev)           ash with worms in it where the phoenix burned
// Lords call `alarm(g, room, x, y, ev)` (the animals' api) when one is about to appear.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { chebyshev, NEIGHBOURS, isStep } from '../../path.js';
import { chance, int } from '../../rng.js';
import { KINDS, emit, on } from '../../core/hooks.js';
import { sayUnbidden } from '../../core/log.js';
import { currentRoom, mayStand, setTerrain, DIRS, arrivalCells } from '../../core/world.js';
import { stockAt, takeHelping } from '../life/api.js';
import { looseIn, layDown, heldTorch, held, isWeapon, gain, canCarry, removeItem } from '../items/api.js';
import { apply, harm, isHelpless, topHp, weaponInHand, defineLine } from '../body/api.js';
import { isBurning } from '../environment/api.js';
import { st, gs, rs, seeing, forget, defineNature } from './state.js';
import { row, fright, seesSquare, nerveOf, trustMore, isFriend, perception } from './mind.js';
import { strikeYou, strikeAnimal, makeNoise, tell, land, litAt, shownName } from './blows.js';
import { animalsIn, animalsOf, woundAnimal, isHostile, isWater, isDeep, groundAt, roomFor, moveAnimal } from './animal.js';
import { rng, goOn, toward, beside, stepsOpen, seenDoing } from './brain.js';
import { goTo, stepToward, roomsNear } from './move.js';
import { SERPENTS } from './kinds.js';

const C = () => CONFIG.animals;
const T = () => TEXT.animals;
const act = (g, a, word, turns = 1) => {
  const s = st(a);
  s.act = word;
  s.actUntil = g.turn + turns - 1;
};
// In your sight now?
const inSight = (g, room, a) => room === currentRoom(g) && !!seeing(g, room).vis?.[terrainGrid(room.t).idx(a.x, a.y)];
// Its nature done where you can see it: its page notes it, and two natures are learned (rule 9).
function shows(g, room, a, word, turns = 1) {
  act(g, a, word, turns);
  seenDoing(g, room, a, 'does');
}
const yieldThing = (g, room, x, y, what, ev) => {
  emit('animals.yield', g, room, x, y, what, ev);
  if (KINDS.items[what]) layDown(room, { key: what }, x, y);
};
const ownLevel = (g, a) => a.depth === g.depth;
const allIn = (g) => animalsOf(g.level);

// The animals' own lines in the one effect form (2.14): held fast (the crayfish's pinch), and your
// voice gone (the dark dog's look). Prefixed with the system, so they never clash with part 08's.
defineLine('animals.held', {
  apply: (g, who, effect, n) => {
    if (who !== g) {
      st(who).held = g.turn + (n || 1);
      return true;
    }
    gs(g).held = g.turn + (n || 1);
    tell(g, T().log.held, 'bad');
    return true;
  },
});
defineLine('animals.mute', {
  apply: (g, who, effect, n) => {
    if (who !== g) {
      st(who).mute = g.turn + (n || 50);
      return true;
    }
    const G = gs(g);
    const was = G.mute > g.turn;
    G.mute = effect.does === 'lifts' ? 0 : g.turn + (n || 50);
    if (!was && G.mute > g.turn) tell(g, T().log.mute, 'bad');
    return true;
  },
});
// Held fast, you cannot step (the crayfish's pinch, the constant fish).
on('blocks', (g, room, x, y, who) => who === g && gs(g).held > g.turn);
// A step while held is a turn strained against it (core's `struggle`), and its line again.
on('struggle', (g) => (gs(g).held > g.turn ? T().log.held : null));

// The ermine friend goes ahead of you over serpent ground: 8 strikes in 10 meant for you never land.
export const turnsSerpent = (g) => {
  const room = currentRoom(g);
  return animalsIn(room).some((b) => b.kind === 'ermine' && isFriend(b) && chebyshev(b.x, b.y, g.x, g.y) <= 2) && chance(rng(g), 0.8);
};

// ---- dispatch: the natures' moments that come from elsewhere ----------------------------------------
on('animals.struck', (g, room, a, by, dmg, ev) => {
  // struck where it burns: its hide is ruined if it dies of it
  if (isBurning(room, terrainGrid(room.t).idx(a.x, a.y))) st(a).burnt = true;
  const N = NATURE_OF(a);
  N?.struck?.(g, room, a, by, dmg, ev);
});
on('kill', (g, victim, by, ev) => {
  const R = KINDS.creatures[victim.kind];
  // what its carcass gives, where its kind says (bats a meal for two, the phoenix none)
  const c = (victim.room.corpses ?? []).findLast?.((k) => k.x === victim.x && k.y === victim.y && k.kind === victim.kind);
  if (c && R?.meat != null) c.meat = R.meat;
  // the eternal bird's flesh never rots (life's clock reads it)
  if (c && R?.keeps) c.keeps = true;
  if (c && victim.record?.sys?.animals?.twin === 'away') c.poison = 'heavy';
  // what butchering it gives (part 03 rules 46 to 50), for items' `> cut meat` to read: a hide or a
  // pelt graded by how it died, a long bone from a large carcass, and its one part
  if (c && R) c.yields = yieldsOf(R, victim.record, by, g);
  if (c && victim.record?.sys?.animals?.empty) c.empty = true;
  NATURE_OF(victim.record ?? { kind: victim.kind })?.died?.(g, victim.room, victim.record, by, ev);
  // the killer's nature: the beast of tears weeps; the ermine that killed a little king dies of it
  if (by && typeof by === 'object' && by.kind) NATURE_OF(by)?.killed?.(g, victim.room, by, victim, ev);
});
const PELT = new Set(['hare', 'rabbit', 'ermine', 'fox', 'thief', 'dormouse']);
const PARTS = {
  blindAnimal: ['heart'], beaver: ['castor'], greatFish: ['heart', 'liver', 'gall'], seal: ['flipper', 'fat'],
  smallToad: ['coldBone', 'hotBone'], goldenToad: ['coldBone', 'hotBone'], hiddenStag: ['antlers'], beastOfVoice: ['eyeStone'], elk: ['hoof'],
  playfulBeast: ['horns'], uselessBull: ['dung'], beastOfFace: ['spines'], goat: ['blood'],
};
function yieldsOf(R, rec, by, g) {
  const s = rec?.sys?.animals ?? {};
  const you = by === 'g' || by === g;
  let grade = 'good';
  if (s.burnt) grade = 'ruined';
  else if (!you && by && typeof by === 'object') grade = 'poor';
  else if ((s.hits ?? 0) > 6) grade = 'poor';
  else if ((s.hits ?? 0) > 3) grade = 'fair';
  const out = { parts: (PARTS[R.key] ?? []).filter((p) => !(p === 'castor' && s.castor)) };
  // the golden toad grown (its vigour 1 or more: "grown" before its name) has a toad stone in its
  // head, cut out within 150 turns of its death (part 04's table, part 03's golden toad)
  if (R.key === 'goldenToad' && (rec?.vigour ?? 0) >= 1) {
    out.parts.push('toadStone');
    out.stoneUntil = (g?.turn ?? 0) + 150;
  }
  if (R.size !== 'small' && !R.fish && R.nature !== 'serpent') out.hide = { size: R.size, grade, of: R.key };
  else if (PELT.has(R.key)) out.hide = { size: 'small', grade, of: R.key };
  if (R.size === 'large' && !R.fish) out.bone = true;
  return out;
}
const NATURE_OF = (a) => (a?.kind ? NATURES_BY[KINDS.creatures[a.kind]?.nature] : null);
const NATURES_BY = {};
const nature = (key, spec) => {
  NATURES_BY[key] = spec;
  defineNature(key, spec);
};

// ---- 3.1 small neighbours -------------------------------------------------------------------------

// The small toad: thorns do not scratch it; touched bare-handed, it poisons (its page); the pair
// sleep in a heap. It keeps the mosquitoes down where it lives (small.js).
nature('smallToad', {});

// The urchin: roaming, it takes up to three small pieces of food lying loose, yours too, to a hoard
// by its nest; threatened, it rolls into a ball (guard 2), and a bare hand that strikes it is
// scratched; bad air coming, it hurries home.
nature('urchin', {
  stance: (g, room, a, stance) => {
    const s = st(a);
    // threatened close, it rolls; farther off it walks away as any shy thing does
    const near = room === currentRoom(g) && chebyshev(a.x, a.y, g.x, g.y) <= 2;
    if ((stance === 'flee' || stance === 'panic') && near && (s.fear ?? 0) > nerveOf(g, room, a)) {
      s.rolled = g.turn + 6;
      return 'roll';
    }
    if (s.rolled > g.turn) return 'roll';
    return undefined;
  },
  day: (g, room, a) => {
    const s = st(a);
    if (s.rolled > g.turn) return true;
    s.carried ??= [];
    if (a.doing === 'roaming' && s.carried.length < 3) {
      const it = looseIn(room).find((t) => KINDS.items[t.key]?.kind === 'food' && chebyshev(t.x, t.y, a.x, a.y) <= 1);
      if (it) {
        looseIn(room).splice(looseIn(room).indexOf(it), 1);
        s.carried.push({ ...it });
        act(g, a, 'carrying', 30);
        return true;
      }
    }
    if (s.carried.length && (s.carried.length >= 3 || a.doing === 'homing' || a.doing === 'feeding')) {
      const home = g.level.places[a.home.room];
      if (room === home && chebyshev(a.x, a.y, a.home.x, a.home.y) <= 1) {
        for (const it of s.carried) layDown(home, { ...it }, a.home.x, a.home.y);
        s.carried = [];
        return true;
      }
      act(g, a, 'carrying', 2);
      goTo(g, room, a, a.home.room, a.home.x, a.home.y);
      return true;
    }
    return false;
  },
  struck: (g, room, a, by) => {
    if ((by === 'g' || by === g) && st(a).rolled > g.turn && !weaponInHand(g)) {
      land(g, g, { line: 'scratched', does: 'sets', much: 'slight', long: { dose: 50 }, source: 'urchin', else: { line: 'hp', does: 'takes', much: 1 } }, [], a);
    }
  },
});
// Rolled, it does nothing but lie there.

// The blind animal: it goes from room to room under the floor, unseen, and comes up at its
// molehill, where it eats the worms of the toad's ground; with its hill stood on, it cannot find
// the way back down, and can be walked into.
nature('blindAnimal', {
  before: (g, room, a) => {
    const s = st(a);
    const hill = s.sign;
    if (!hill) return false;
    // hungry this turn (life's stirs counts the turn after this): it goes up to its hill before it
    // wakes to forage in its den (the merge of the levels: placed asleep in its den, it never came up)
    const hungry = a.age != null && a.hungryAt != null && a.age + (a.asleep ? 1 : 0) >= a.hungryAt;
    if (a.asleep && !hungry) return false;
    if (hungry && (a.ate ?? 0) < (row(a).day?.fill ?? 1)) {
      // under the floor to its hill
      if (room.id !== hill.room || a.x !== hill.x || a.y !== hill.y) {
        const to = g.level.places[hill.room];
        if (!to || (room !== to && !roomFor(to, a))) return false;
        s.below = true;
        a.asleep = false;
        if (room !== to) moveAnimal(a, room, to);
        if (!(currentRoom(g) === to && g.x === hill.x && g.y === hill.y) && !animalsIn(to).some((b) => b !== a && b.x === hill.x && b.y === hill.y)) {
          [a.x, a.y] = [hill.x, hill.y];
          s.below = false;
          shows(g, to, a, 'digging', 3);
        }
        return true;
      }
      s.below = false;
      if (takeHelping(g, room, 'worms')) {
        a.ate = (a.ate ?? 0) + 1;
        a.eating = true;
        seenDoing(g, room, a, 'eats');
      } else a.ate = row(a).day.fill;
      if (a.ate >= row(a).day.fill) a.doing = 'feeding';
      return true;
    }
    // fed: back under, home to its den, asleep
    if (!a.asleep && (a.ate ?? 0) >= (row(a).day?.fill ?? 1)) {
      const den = g.level.places[a.home.room];
      const onHill = currentRoom(g) === room && g.x === hill.x && g.y === hill.y;
      if (onHill && room.id === hill.room && chebyshev(a.x, a.y, hill.x, hill.y) <= 1) return false; // lost above ground
      if (den && (room === den || roomFor(den, a))) {
        if (room !== den) moveAnimal(a, room, den);
        [a.x, a.y] = [a.home.x, a.home.y];
        a.asleep = true;
        a.ate = 0;
        a.doing = null;
        a.hungryAt = (a.age ?? 0) + int(rng(g), ...row(a).day.hungryEvery);
        s.below = false;
        return true;
      }
    }
    return false;
  },
});

// The hare: it sleeps with its eyes open (never unwary); fleeing, it doubles back on its ring of
// rooms to its form.
nature('hare', {
  stance: (g, room, a, stance) => {
    if (stance === 'flee' || stance === 'panic') act(g, a, 'doubling', 2);
    return undefined;
  },
});

// The rabbits: at any fright all go below for a day, where only the thief follows; driven out, they
// bolt from the mouth farthest from what drove them.
nature('rabbit', {
  stance: (g, room, a, stance) => {
    const s = st(a);
    const mouths = rs(room).signs.filter((k) => k.kind === 'warren');
    if (s.below) return 'below';
    if ((stance === 'flee' || stance === 'panic') && mouths.length) {
      const near = mouths.find((m) => chebyshev(m.x, m.y, a.x, a.y) <= 1);
      if (near) {
        s.below = true;
        s.belowUntil = g.turn + C().day;
        a.asleep = false;
        return 'below';
      }
    }
    return undefined;
  },
  before: (g, room, a) => {
    const s = st(a);
    if (!s.below) return false;
    const thief = animalsIn(room).find((b) => b.kind === 'thief' && !b.asleep);
    if (g.turn < s.belowUntil && !thief) return true;
    // up, by the far mouth from what drove it
    const from = thief ?? (room === currentRoom(g) ? { x: g.x, y: g.y } : null);
    const mouths = rs(room).signs.filter((k) => k.kind === 'warren').sort((m, n) => (from ? chebyshev(n.x, n.y, from.x, from.y) - chebyshev(m.x, m.y, from.x, from.y) : 0));
    for (const m of mouths) {
      if (!mayStand(g, room, m.x, m.y, a)) continue;
      [a.x, a.y] = [m.x, m.y];
      s.below = false;
      shows(g, room, a, 'bolting', 3);
      if (thief) fright(g, a, 2, thief);
      return true;
    }
    return true;
  },
});

// The dormouse: awake some 20 turns a day; each whole day it sleeps undisturbed in the dark, it
// grows a step, up to fat; a light on its square, or a noise, and the day is lost.
nature('dormouse', {
  asleep: (g, room, a) => {
    const s = st(a);
    if (litAt(g, room, a.x, a.y)) {
      s.sleptSince = g.turn;
      return;
    }
    s.sleptSince ??= g.turn;
    if (g.turn - s.sleptSince >= C().day) {
      a.vigour = Math.min(2, (a.vigour ?? 0) + 1);
      a.hp = Math.min(topHp(g, a), a.hp + (row(a).day?.hp ?? 1));
      s.sleptSince = g.turn;
    }
  },
});
on('animals.heard', (g, room, a) => {
  if (a.kind === 'dormouse') st(a).sleptSince = g.turn;
});

// The ermine: it hunts every serpent and the little king (its bite 3 against them); it will not
// step on mire, bones or rot; with no rue on the level, killing the little king kills it too.
nature('ermine', {
  killed: (g, room, a, victim, ev) => {
    if (victim.kind === 'littleKing' && animalsIn(room).includes(a)) woundAnimal(g, room, a, a.hp + 1, ev, 'world');
  },
});

// The thief: it goes into burrows and drives out what hides there (the rabbits bolt by the far
// mouth: their nature).
nature('thief', {
  day: (g, room, a) => {
    if (animalsIn(room).some((b) => b.kind === 'rabbit' && b.sys?.animals?.below)) shows(g, room, a, 'flushing', 2);
    return false;
  },
});

// The bats: they hang as one bunch; a light on them, or a blow on one, drops them all (a loud
// noise, a fright in the room); they scatter to the nearest dark. Kill the one that holds, and
// the rest lie stunned 2 turns.
function batsFall(g, room, a, ev) {
  const bunch = animalsIn(room).filter((b) => b.kind === 'bats' && b.asleep && chebyshev(b.x, b.y, a.x, a.y) <= 1);
  if (!bunch.length && !a.asleep) return;
  for (const b of bunch) {
    b.asleep = false;
    b.calm = true;
    fright(g, b, 3, { x: b.x, y: b.y });
  }
  makeNoise(g, room, a.x, a.y, 2, ev);
  for (const b of animalsIn(room)) if (b.kind !== 'bats' && !b.asleep) fright(g, b, 1, a);
}
nature('bats', {
  asleep: (g, room, a, ev) => {
    if (litAt(g, room, a.x, a.y)) batsFall(g, room, a, ev);
  },
  stance: (g, room, a, stance) => {
    const s = st(a);
    // in the light, away from it: they want the dark
    if (litAt(g, room, a.x, a.y) && room === currentRoom(g)) {
      s.frightFrom = { x: g.x, y: g.y };
      return 'flee';
    }
    return stance === 'flee' || stance === 'panic' ? stance : undefined;
  },
  struck: (g, room, a, by, dmg, ev) => batsFall(g, room, a, ev),
  died: (g, room, a) => {
    if (!a?.sys?.animals?.lead) return;
    for (const b of animalsIn(room)) if (b.kind === 'bats') st(b).stunned = g.turn + 2;
  },
});

// The fox: hungry, it lies as dead (it reads as a carcass unless your perception is 13 or more)
// and takes what comes to the body; the hand that comes to butcher it is scratched, and it is gone
// with one small thing of yours. Seen lying, it teaches you to lie still (rule 9).
nature('fox', {
  day: (g, room, a, ev) => {
    const s = st(a);
    const hungry = a.age != null && a.age >= a.hungryAt;
    if (s.act === 'lying' && s.actUntil >= g.turn) {
      const bird = animalsIn(room).find((b) => row(b).bird && beside(g, room, a, b.x, b.y));
      if (bird) {
        strikeAnimal(g, room, a, bird, ev, 2);
        s.actUntil = g.turn;
      }
      if (inSight(g, room, a) && perception(g) >= C().seeThrough && !gs(g).learned.lieStill) {
        gs(g).learned.lieStill = true;
      }
      return true;
    }
    if (hungry && animalsIn(room).some((b) => row(b).bird) && chance(rng(g), 0.3)) {
      shows(g, room, a, 'lying', 30);
      if (inSight(g, room, a)) gs(g).learned.lieStill = true;
      return true;
    }
    return false;
  },
  bumped: (g, room, a, ev) => {
    if (st(a).act !== 'lying' || st(a).actUntil < g.turn) return false;
    land(g, g, { line: 'scratched', does: 'sets', much: 'slight', long: { dose: 50 }, source: 'fox', else: { line: 'hp', does: 'takes', much: 1 } }, ev, a);
    const small = g.items.find((it) => !it.inHand && it.at !== 'worn' && ['tiny', 'small'].includes(KINDS.items[it.key]?.size));
    if (small) {
      removeItem(g, small);
      st(a).carried = [...(st(a).carried ?? []), small];
      a.carries = [...(a.carries ?? []), { ...small }];
    }
    st(a).actUntil = g.turn;
    fright(g, a, 5, g);
    a.asleep = false;
    return true;
  },
});

// ---- 3.2 the two that keep near you ----------------------------------------------------------------

// The blue animal: a friend from the first; it keeps near you anywhere on its level, and within 10
// turns of seeing you do it, it does the same if it can: eats, takes a small thing, strikes what
// you struck (afterAct below).
nature('blueAnimal', {
  stance: (g, room, a, stance) => (stance === 'flee' || stance === 'panic' ? stance : st(a).wronged != null && g.turn - st(a).wronged < 20 ? 'fight' : 'friend'),
  day: (g, room, a, ev) => {
    const s = st(a);
    const copy = s.copy;
    if (!copy || g.turn - copy.turn > 10) return false;
    if (copy.what === 'strike') {
      const t = animalsIn(room).find((b) => b.id === copy.target);
      if (t && t !== a) {
        shows(g, room, a, 'copying', 2);
        if (beside(g, room, a, t.x, t.y)) {
          strikeAnimal(g, room, a, t, ev);
          s.copy = null;
        } else toward(g, room, a, t.x, t.y);
        return true;
      }
    }
    if (copy.what === 'eat' || copy.what === 'take') {
      const it = looseIn(room).find((t) => (copy.what === 'eat' ? KINDS.items[t.key]?.kind === 'food' : ['tiny', 'small'].includes(KINDS.items[t.key]?.size)));
      if (it) {
        shows(g, room, a, 'copying', 2);
        if (chebyshev(a.x, a.y, it.x, it.y) <= 1) {
          looseIn(room).splice(looseIn(room).indexOf(it), 1);
          if (copy.what === 'take') a.carries = [...(a.carries ?? []), { ...it }];
          else a.eating = true;
          s.copy = null;
        } else toward(g, room, a, it.x, it.y);
        return true;
      }
    }
    s.copy = null;
    return false;
  },
});
on('afterAct', (g, a, ev) => {
  if (!g.level) return;
  const room = currentRoom(g);
  const ape = animalsIn(room).find((b) => b.kind === 'blueAnimal' && !b.asleep);
  if (!ape) return;
  const hit = ev.find((e) => e.type === 'attack' && e.by === 'player');
  const t = hit && animalsIn(room).find((b) => b.x === hit.x && b.y === hit.y);
  if (t && t !== ape) st(ape).copy = { what: 'strike', target: t.id, turn: g.turn };
  else if (ev.some((e) => e.type === 'eat')) st(ape).copy = { what: 'eat', turn: g.turn };
  else if (ev.some((e) => e.type === 'gain' || e.type === 'pickup')) st(ape).copy = { what: 'take', turn: g.turn };
});

// The moon's pair, the blue dog and the flesh dog: whatever one is given, the other must have
// within 20 turns, or it is jealous and turns on its mate until they are parted by a fright or it
// is fed; friends, they keep near you in their rooms and fight beside you.
nature('moonDog', {
  day: (g, room, a, ev) => {
    const s = st(a);
    const mate = animalsOf(g.level).find((b) => b.kind === row(a).mate && st(b).group === s.group);
    if (!mate) return false;
    const ms = st(mate);
    if (ms.fedAt != null && g.turn - ms.fedAt > 20 && (s.fedAt == null || s.fedAt < ms.fedAt)) s.jealous = true;
    if (s.fear > nerveOf(g, room, a) || (s.fedAt != null && s.fedAt >= (ms.fedAt ?? -1))) s.jealous = false;
    if (!s.jealous || mate.room !== a.room) return false;
    s.act = null;
    if (beside(g, room, a, mate.x, mate.y)) strikeAnimal(g, room, a, mate, ev);
    else toward(g, room, a, mate.x, mate.y);
    seenDoing(g, room, a, 'does');
    return true;
  },
});

// ---- 3.3 birds --------------------------------------------------------------------------------------
nature('bird', {});

// The black bird: it comes to every carcass, and follows the bleeding and you once you are at half
// your hp; on a helpless body it has waited by for 5 turns, the eyes first: blind.
nature('blackBird', {
  day: (g, room, a, ev) => {
    const s = st(a);
    const c = (room.corpses ?? []).find((k) => k.meat > 0);
    if (c && a.age < a.hungryAt) {
      shows(g, room, a, 'waiting', 2);
      if (chebyshev(a.x, a.y, c.x, c.y) > 1) toward(g, room, a, c.x, c.y);
      return true;
    }
    if (ownLevel(g, a) && g.hp <= g.maxHp / 2 && roomsNear(g.level, a.home.room, 2, 'small').has(g.room)) {
      shows(g, room, a, 'waiting', 2);
      if (room !== currentRoom(g)) goTo(g, room, a, g.room, g.x, g.y);
      else if (chebyshev(a.x, a.y, g.x, g.y) > 2) toward(g, room, a, g.x, g.y);
      if (room === currentRoom(g) && isHelpless(g, g) && beside(g, room, a, g.x, g.y)) {
        s.waited = (s.waited ?? 0) + 1;
        if (s.waited >= 5) {
          land(g, g, { line: 'blind', does: 'sets', much: 'plain', long: 'healed', source: 'blackBird' }, ev, a);
          s.waited = 0;
        }
      }
      return true;
    }
    return false;
  },
});

// The bird of the branch: each day one of the pair flies to something growing on the level and
// comes back with a sprig, which lies by the nest; one whose mate is killed is bereft for good.
nature('birdOfBranch', {
  day: (g, room, a, ev) => {
    const s = st(a);
    const d = Math.floor(g.turn / C().day);
    if (!s.lead || s.sprigDay === d || a.doing !== 'roaming') return false;
    s.sprigDay = d;
    shows(g, room, a, 'carrying', 20);
    const home = g.level.places[a.home.room];
    // no more while a few lie in its room already (review fixes: a sprig a day, for ever)
    const lying = home ? looseIn(home).filter((it) => it.key === 'sprig').length : 0;
    if (home && lying < C().sprigsAtMost) yieldThing(g, home, a.home.x, a.home.y, 'sprig', ev);
    return false;
  },
});

// The solar bird: the cock crows every 100 turns (loud: it wakes every sleeper in hearing); the
// green lion fears it, the little king that hears it dies, and a lord that hears it goes home
// ('animals.crow'). A friend crows at once at a lord's coming (alarm).
export function crow(g, room, a, ev) {
  shows(g, room, a, 'crowing', 2);
  makeNoise(g, room, a.x, a.y, 3, ev);
  for (const r of g.level.rooms) {
    for (const b of animalsIn(r)) {
      if (b.kind === 'greenLion' && roomsNear(g.level, room.id, 1).has(r.id)) fright(g, b, C().fear.own, a);
      if (b.kind === 'littleKing' && roomsNear(g.level, room.id, 1).has(r.id)) woundAnimal(g, r, b, b.hp + 1, ev, a);
      if (b.asleep && roomsNear(g.level, room.id, 1).has(r.id) && row(b).sleeper !== 'deepest') {
        b.asleep = false;
        b.calm = true;
        b.doing = null;
      }
    }
  }
  emit('animals.crow', g, room, a, ev);
}
nature('solarBird', {
  day: (g, room, a, ev) => {
    const s = st(a);
    if (!s.lead) return false;
    s.crowAt ??= g.turn + int(rng(g), 20, 100);
    if (g.turn < s.crowAt) return false;
    s.crowAt = g.turn + 100;
    crow(g, room, a, ev);
    return true;
  },
  asleep: (g, room, a, ev) => {
    const s = st(a);
    if (!s.lead) return;
    s.crowAt ??= g.turn + int(rng(g), 20, 100);
    if (g.turn >= s.crowAt) {
      a.asleep = false;
      a.calm = true;
      s.crowAt = g.turn + 100;
      crow(g, room, a, ev);
    }
  },
});

// The white bird: when a sick or poisoned body stands still within 2 of it for 3 turns, it looks,
// and the sickness or poison goes from that body into it; or it turns away (from an ill at its
// last grade, and from madness).
const ILLS = ['poisoned', 'sick', 'ague', 'toxic', 'polluted', 'fever'];
nature('whiteBird', {
  day: (g, room, a, ev) => {
    const s = st(a);
    if (room !== currentRoom(g) || chebyshev(a.x, a.y, g.x, g.y) > 2 || g.turn - (gs(g).moved ?? 0) < 1) {
      s.still = 0;
      return false;
    }
    const conds = g.body?.conditions ?? {};
    const ills = ILLS.filter((k) => conds[k] || (g.body?.doses ?? []).some((d) => d.line === k));
    if (!ills.length) return false;
    s.still = (s.still ?? 0) + 1;
    if (s.still < 3) return true;
    s.still = 0;
    const grave = ills.some((k) => conds[k]?.grade === 'last');
    if (grave) {
      shows(g, room, a, 'turnedAway', 5);
      sayUnbidden(g, 'animals.whiteTurns', T().log.whiteTurns);
      return true;
    }
    shows(g, room, a, 'looking', 5);
    for (const k of ills) apply(g, g, { line: k, does: 'lifts' }, { ev, by: a });
    sayUnbidden(g, 'animals.whiteLooks', T().log.whiteLooks);
    s.ill = g.turn + 100;
    return true;
  },
});

// The lantern bird: each bird lights 1.5 squares; a roosting flock lights its room. Frightened,
// they go, and the room is dark. (The lights hook below.)
nature('lanternBird', {
  day: (g, room, a) => {
    act(g, a, 'glowing', 1);
    return false;
  },
});
on('lights', (g, room) => {
  const out = [];
  for (const a of animalsIn(room)) {
    const R = row(a);
    if (R.glows && !a.sys?.animals?.below) out.push({ x: a.x, y: a.y, reach: R.glows });
    if (R.nature === 'phoenix' && !a.asleep) out.push({ x: a.x, y: a.y, reach: 1 });
  }
  return out;
});

// The eagle: hurt below half, it flies to the light, then to water, and after three plunges it is
// whole again. It takes small animals.
nature('eagle', {
  day: (g, room, a) => {
    const s = st(a);
    if (a.hp >= topHp(g, a) / 2 || s.renewed > g.turn) return false;
    const { size, idx } = terrainGrid(room.t);
    let water = null;
    for (let i = 0; i < size * size && !water; i++) if (isWater(room, i)) water = [i % size, Math.floor(i / size)];
    if (water && chebyshev(a.x, a.y, ...water) > 1) {
      toward(g, room, a, ...water);
      return true;
    }
    s.plunges = (s.plunges ?? 0) + 1;
    shows(g, room, a, 'plunging', 1);
    if (s.plunges >= 3) {
      a.hp = topHp(g, a);
      s.plunges = 0;
      s.renewed = g.turn + 500;
    }
    return true;
  },
});

// The bird of the hand: when you walk through reeds or a thicket in its range, it comes and drives
// the small birds down; it takes one and leaves one lying stunned beside you.
const COVER = new Set(['reeds', 'thorns', 'brambles', 'seedlings', 'gardenPlants']);
nature('birdOfHand', {
  day: (g, room, a, ev) => {
    const step = gs(g).lastStep;
    if (!step || step.turn < g.turn - 1 || !ownLevel(g, a)) return false;
    const here = currentRoom(g);
    if (!COVER.has(groundAt(here, terrainGrid(here.t).idx(g.x, g.y)))) return false;
    if (!roomsNear(g.level, a.home.room, 2, 'small').has(g.room)) return false;
    shows(g, room, a, 'stooping', 3);
    if (room !== here) {
      goTo(g, room, a, g.room, g.x, g.y);
      return true;
    }
    const birds = animalsIn(here).filter((b) => b !== a && row(b).bird && row(b).size === 'small' && b.kind !== 'birdOfHand');
    if (birds[0]) strikeAnimal(g, here, a, birds[0], ev, 3);
    if (birds[1]) st(birds[1]).stunned = g.turn + 3;
    return true;
  },
});

// The bird of night: in a lit room every small bird within two rooms comes to mob it; its cry comes
// when a hunt has begun somewhere on the level.
nature('birdOfNight', {
  day: (g, room, a, ev) => {
    const s = st(a);
    if (litAt(g, room, a.x, a.y)) {
      shows(g, room, a, 'mobbed', 2);
      if (!s.mobAt || g.turn - s.mobAt > 10) {
        s.mobAt = g.turn;
        makeNoise(g, room, a.x, a.y, 2, ev);
        for (const r of g.level.rooms) {
          if (!roomsNear(g.level, room.id, 2).has(r.id)) continue;
          for (const b of animalsIn(r)) if (row(b).bird && row(b).size === 'small' && b !== a && !b.asleep) st(b).mob = { room: room.id, x: a.x, y: a.y, until: g.turn + 20 };
        }
      }
    }
    const hunt = allIn(g).find((b) => b !== a && b.sys?.animals?.target != null);
    if (hunt && (!s.criedAt || g.turn - s.criedAt > 40)) {
      s.criedAt = g.turn;
      makeNoise(g, room, a.x, a.y, 2, ev);
    }
    return false;
  },
});
// small birds that come to mob
on('turn.animals', (g) => {
  for (const a of animalsOf(g.level)) {
    const m = a.sys?.animals?.mob;
    if (!m || m.until < g.turn || a.asleep) continue;
    const room = g.level.places[a.room];
    if (room && goTo(g, room, a, m.room, m.x, m.y) !== 'moved') a.sys.animals.mob = null;
  }
}, { order: 5 });

// The green bird: it keeps the last loud sound made in its hearing and gives it again every 50
// turns, until it hears another.
nature('greenBird', {
  day: (g, room, a, ev) => {
    const s = st(a);
    if (!s.sound || g.turn - (s.repeatAt ?? 0) < 50) return false;
    s.repeatAt = g.turn;
    shows(g, room, a, 'repeating', 2);
    makeNoise(g, room, a.x, a.y, 2, ev);
    return false;
  },
});
on('animals.heard', (g, room, a, n) => {
  if (a.kind === 'greenBird' && n.loud >= 3 && !(n.x === a.x && n.y === a.y && n.room === room)) st(a).sound = { turn: g.turn, from: n.room?.id };
});

// The eternal bird: it screams when it notices a hunter, or you with a weapon or a flame in your
// hands (loud; every serpent that hears it is afraid; a lord that hears it wakes); with empty
// hands you pass it in silence. Its flesh never rots.
nature('eternalBird', {
  day: (g, room, a, ev) => {
    const s = st(a);
    if (s.screamAt && g.turn - s.screamAt < 20) return false;
    const armedYou = room === currentRoom(g) && s.noticed != null && (weaponInHand(g) || heldTorch(g)?.lit);
    const hunter = animalsIn(room).find((b) => b !== a && isHostile(b));
    if (!armedYou && !hunter) return false;
    s.screamAt = g.turn;
    shows(g, room, a, 'screaming', 2);
    makeNoise(g, room, a.x, a.y, 3, ev);
    for (const r of g.level.rooms) {
      if (!roomsNear(g.level, room.id, 1).has(r.id)) continue;
      for (const b of animalsIn(r)) if (SERPENTS.includes(b.kind)) fright(g, b, C().fear.own, a);
    }
    emit('animals.scream', g, room, a, ev);
    return true;
  },
});

// The phoenix: hurt below half, it burns itself where it stands, so it dies in fire however it is
// killed: fire on its square and beside it for 20 turns, then ash, and worms in the ash. It does
// not rise again. No meat.
nature('phoenix', {
  struck: (g, room, a, by, dmg, ev) => {
    if (a.hp <= 0 || a.hp >= topHp(g, a) / 2 || !animalsIn(room).includes(a)) return;
    shows(g, room, a, 'burning', 1);
    for (const [dx, dy] of [[0, 0], ...NEIGHBOURS]) emit('animals.fire', g, room, a.x + dx, a.y + dy, 20, ev);
    emit('animals.ash', g, room, a.x, a.y, ev);
    if (room === currentRoom(g) && chebyshev(a.x, a.y, g.x, g.y) <= 1) harm(g, g, { much: 2, kind: 'burning', by: a }, ev);
    woundAnimal(g, room, a, a.hp + 1, ev, by);
  },
});

// ---- 3.4 grazers and herds ---------------------------------------------------------------------------

// The hidden stag: it draws serpents out and eats them, emptying its range of them; hurt below
// half, it eats one, drinks and is whole again (once in 2,000 turns), and sheds its antlers where
// it drank. Eating, it hears nothing.
nature('hiddenStag', {
  day: (g, room, a, ev) => {
    const s = st(a);
    const snake = animalsIn(room).find((b) => SERPENTS.includes(b.kind) && b.kind !== 'circularSerpent');
    if (snake) {
      snake.sys.animals.hidden = false;
      shows(g, room, a, 'drawing', 2);
      if (beside(g, room, a, snake.x, snake.y)) strikeAnimal(g, room, a, snake, ev, 3);
      else toward(g, room, a, snake.x, snake.y);
      return true;
    }
    if (a.hp < topHp(g, a) / 2 && !(s.renewed > g.turn)) {
      a.hp = topHp(g, a);
      s.renewed = g.turn + 2000;
      yieldThing(g, room, a.x, a.y, 'antlers', ev);
      return true;
    }
    return false;
  },
});

// The elk: it cannot lie down; it sleeps leaning against a wall or a fixture.
nature('elk', {
  asleep: (g, room, a) => {
    st(a).act = 'leaning';
    st(a).actUntil = g.turn + 1;
  },
});

// The horse: it knows its master and no other: a friend, it comes to your shout from anywhere in its
// range and fights whatever strikes you (brain's friend), and stands between you and a lord.
nature('horse', {});

// The sheep: the flock goes in file behind its ram, wherever the ram goes; a flock whose ram is
// killed scatters, each alone.
nature('sheep', {
  day: (g, room, a) => {
    const s = st(a);
    if (s.lead || s.solitary) return false;
    const ram = animalsOf(g.level).find((b) => b.sys?.animals?.group === s.group && b.sys.animals.lead);
    if (!ram || ram.asleep) return false;
    act(g, a, 'following', 1);
    if (ram.room !== a.room) goTo(g, room, a, ram.room, ram.x, ram.y);
    else if (chebyshev(a.x, a.y, ram.x, ram.y) > 1) toward(g, room, a, ram.x, ram.y);
    return true;
  },
  stance: (g, room, a, stance) => {
    // where the ram flees, all flee
    const s = st(a);
    if (s.lead || s.solitary) return undefined;
    const ram = animalsIn(room).find((b) => b.sys?.animals?.group === s.group && b.sys.animals.lead);
    if (ram && ['flee', 'panic'].includes(ram.sys.animals.stance) && !['flee', 'panic'].includes(stance)) {
      s.frightFrom = ram.sys.animals.frightFrom;
      return 'flee';
    }
    return undefined;
  },
});

// The goat: no taint takes hold on it, and its milk carries the lightest there is.
nature('goat', {
  day: (g, room, a) => {
    if (a.body?.taint) delete a.body.taint;
    return false;
  },
});

// The earthly pig: roaming, it turns up a square a beat: worm ground gives up its worms, and what
// was buried comes up. Hurt, it squeals (loud), and the beast of the tower fears it.
nature('earthlyPig', {
  day: (g, room, a, ev) => {
    const s = st(a);
    if (a.doing !== 'roaming' || (s.rootAt && g.turn - s.rootAt < 10)) return false;
    s.rootAt = g.turn;
    shows(g, room, a, 'rooting', 3);
    if ((stockAt(room, 'worms')?.now ?? 0) > 0 && takeHelping(g, room, 'worms')) layDown(room, { key: 'worms' }, a.x, a.y);
    emit('animals.root', g, room, a.x, a.y, ev);
    return false;
  },
  struck: (g, room, a, by, dmg, ev) => {
    makeNoise(g, room, a.x, a.y, 3, ev);
    for (const b of animalsIn(room)) if (b.kind === 'beastOfTower') fright(g, b, C().fear.own, a);
  },
});

// The playful beast: every thicket square it walks is cut down; after drinking it plays among the
// bushes, and one time in three it is caught there, crying until it is freed or killed.
nature('playfulBeast', {
  day: (g, room, a, ev) => {
    const s = st(a);
    const ground = groundAt(room, terrainGrid(room.t).idx(a.x, a.y));
    if (COVER.has(ground)) {
      shows(g, room, a, 'sawing', 2);
      emit('animals.saw', g, room, a.x, a.y, ev);
    }
    if (a.doing === 'roaming' && !s.caughtDay && chance(rng(g), 0.01)) {
      s.caughtDay = Math.floor(g.turn / C().day);
      if (chance(rng(g), 1 / 3)) {
        s.caught = true;
        makeNoise(g, room, a.x, a.y, 3, ev);
        return true;
      }
    }
    return false;
  },
  caught: (g, room, a, ev) => {
    if (g.turn % 5 === 0) makeNoise(g, room, a.x, a.y, 3, ev);
  },
});

// The useless bull: fleeing, it leaves fire on each square behind it, up to 6, then has none for a
// day: you choose where the fire goes by where you frighten it from.
nature('uselessBull', {
  stance: (g, room, a, stance) => {
    const s = st(a);
    if (stance !== 'flee' && stance !== 'panic') return undefined;
    const d = Math.floor(g.turn / C().day);
    if (s.dungDay !== d) {
      s.dungDay = d;
      s.dung = 6;
    }
    if (s.dung > 0) {
      s.dungAt = { x: a.x, y: a.y, room: room.id };
      s.dung--;
      shows(g, room, a, 'fouling', 2);
      emit('animals.fire', g, room, a.x, a.y, 30, []);
    }
    return undefined;
  },
});

// The hanged ox: its head hangs to the ground, and it never lifts it unless wronged; then each turn
// you are in its sight and in light its look takes 8. Every animal keeps three squares from it.
nature('hangedOx', {
  before: (g, room, a, ev) => {
    const s = st(a);
    if (s.wronged == null || room !== currentRoom(g)) return false;
    if (seesSquare(g, room, a, g.x, g.y) && litAt(g, room, g.x, g.y)) {
      shows(g, room, a, 'looking', 1);
      sayUnbidden(g, 'animals.ox', T().log.ox);
      harm(g, g, { much: 8, kind: null, by: a }, ev);
      s.struck = true;
      return true;
    }
    return false;
  },
  stance: (g, room, a, stance) => (stance === 'fight' ? 'stand' : undefined),
});
on('blocks', (g, room, x, y, who) => {
  if (!who?.kind || who.kind === 'hangedOx' || who.sys?.animals?.panicked) return false;
  return animalsIn(room).some((b) => b.kind === 'hangedOx' && chebyshev(b.x, b.y, x, y) <= 2 && chebyshev(b.x, b.y, who.x, who.y) > 2);
});

// The ambiguous beast: it takes the colour of whatever is beside it (its view); standing still, it is
// noticed only within 2 squares.
nature('ambiguousBeast', {});

// The beast of the tower: what you do to it, a meal or a wrong, it keeps for the whole game (mind.js).
nature('beastOfTower', {});

// The horse of the river: its tracks lie; fat, it opens a vein on the reeds and is plain again.
nature('horseOfRiver', {
  day: (g, room, a) => {
    if ((a.vigour ?? 0) >= 2 && COVER.has(groundAt(room, terrainGrid(room.t).idx(a.x, a.y)))) a.vigour = 1;
    return false;
  },
});

// The flesh flower: rooted; it eats the grass within one square of its stalk, and weakens without.
nature('fleshFlower', {
  day: (g, room, a) => {
    const s = st(a);
    const d = Math.floor(g.turn / C().day);
    if (s.grazeDay === d) return true;
    s.grazeDay = d;
    const grass = NEIGHBOURS.some(([dx, dy]) => room.t[terrainGrid(room.t).idx(a.x + dx, a.y + dy)] === 'grass');
    a.vigour = Math.max(-2, Math.min(2, (a.vigour ?? 0) + (grass ? 0 : -1)));
    if (grass) {
      a.eating = true;
      s.ateDay = d;
    }
    return true;
  },
});

// The flesh animal: once a day it drinks, and the water it drinks from is clean a day; it neither
// fights nor flees.
nature('fleshAnimal', {
  day: (g, room, a, ev) => {
    const s = st(a);
    const d = Math.floor(g.turn / C().day);
    if (s.cleanDay === d || a.doing !== 'roaming') return false;
    s.cleanDay = d;
    shows(g, room, a, 'cleansing', 5);
    emit('animals.cleanse', g, room, ev);
    return true;
  },
});

// ---- 3.5 hunters and robbers --------------------------------------------------------------------------

// The dark dog: if it notices you before you see it, you lose your voice for 50 turns; two stones
// struck together frighten it and give your voice back (strikeStones, the animals' api). Its eyes
// show in the dark; it bites only along a row or a column.
nature('darkDog', {
  noticed: (g, room, a, ev) => {
    if (room !== currentRoom(g)) return;
    const seen = seeing(g, room).vis?.[terrainGrid(room.t).idx(a.x, a.y)];
    if (!seen) land(g, g, { line: 'animals.mute', does: 'sets', much: 50, source: 'darkDog' }, ev, a);
  },
});
export function strikeStones(g, ev) {
  const room = currentRoom(g);
  makeNoise(g, room, g.x, g.y, 2, ev);
  for (const b of animalsIn(room)) if (b.kind === 'darkDog') fright(g, b, 2, g);
  if (gs(g).mute > g.turn) {
    gs(g).mute = 0;
    tell(g, T().log.voice, 'good');
  }
}

// The great beast: after a gorge it sleeps a whole day, and the first blow does not wake it.
nature('greatBeast', {
  asleep: (g, room, a) => {
    const s = st(a);
    if ((a.ate ?? 0) === 0 && s.gorged && !s.deepSleep) s.deepSleep = g.turn + C().day;
  },
  day: (g, room, a) => {
    if ((a.ate ?? 0) >= (row(a).day?.gorge ?? 8)) st(a).gorged = true;
    return false;
  },
  struck: (g, room, a) => {
    const s = st(a);
    if (s.deepSleep > g.turn && !s.firstBlow) {
      s.firstBlow = true;
      a.asleep = true;
    }
  },
});

// The glutton: at a carcass it eats a gorge, wedges itself in the nearest passage to empty its belly,
// helpless 5 turns, and comes back to eat again until only bones are left.
nature('glutton', {
  day: (g, room, a) => {
    const s = st(a);
    if (s.wedgedUntil > g.turn) return true;
    if (s.wedgedUntil && s.wedgedUntil <= g.turn) {
      s.wedgedUntil = 0;
      if (a.body?.conditions) delete a.body.conditions.knockedOut;
    }
    if ((a.ate ?? 0) >= (row(a).day?.gorge ?? 8)) {
      const cells = arrivalCells(room);
      const near = cells.sort((p, q) => chebyshev(a.x, a.y, ...p) - chebyshev(a.x, a.y, ...q))[0];
      if (near && chebyshev(a.x, a.y, ...near) > 1) {
        toward(g, room, a, ...near);
        return true;
      }
      shows(g, room, a, 'wedged', 5);
      s.wedgedUntil = g.turn + 5;
      (a.body ??= {}).conditions ??= {};
      a.body.conditions.knockedOut = { since: g.turn, until: s.wedgedUntil };
      a.ate = 0;
      a.hungryAt = a.age;
      return true;
    }
    return false;
  },
});

// The jealous cat: it buries its stones and sees you through a wall (its row); seeing you take one,
// it is wronged (the animals' api, `stoneTaken`).
nature('jealousCat', {});
export function stoneTaken(g, room) {
  for (const b of animalsIn(room)) if (b.kind === 'jealousCat' && !b.asleep) st(b).wronged = g.turn;
}
// a stone dug up where it is awake (items' `items.unburied`; it sees through a wall, so its own room
// is enough). Any stone: it cannot tell its own from another's. Claude's.
on('items.unburied', (g, { room, things }) => {
  if ((things ?? []).some((it) => KINDS.items[it.key]?.stone)) stoneTaken(g, room);
});

// The mirror cat: hunting, it stops over still water or a bright thing lying on the ground and
// tends its own image 10 turns, unwary; each image holds it once.
nature('mirrorCat', {
  stance: (g, room, a, stance) => {
    const s = st(a);
    if (s.act === 'tending' && s.actUntil >= g.turn) return 'tend';
    if (!['hunt1', 'hunt2', 'huntLevel', 'drive'].includes(stance)) return undefined;
    s.images ??= [];
    const bright = looseIn(room).find((it) => KINDS.items[it.key]?.glyph?.ink === 'steel' && chebyshev(it.x, it.y, a.x, a.y) <= 1 && !s.images.includes(`${room.id}:${it.x},${it.y}`));
    let water = null;
    if (!bright) {
      for (const [dx, dy] of NEIGHBOURS) {
        const i = terrainGrid(room.t).idx(a.x + dx, a.y + dy);
        if (groundAt(room, i) === 'shallowWater' && !s.images.includes(`${room.id}:${a.x + dx},${a.y + dy}`)) water = [a.x + dx, a.y + dy];
      }
    }
    const at = bright ? [bright.x, bright.y] : water;
    if (!at) return undefined;
    s.images.push(`${room.id}:${at[0]},${at[1]}`);
    shows(g, room, a, 'tending', 10);
    s.unwaryUntil = g.turn + 10;
    return 'tend';
  },
});

// The amorous beast: on waking, once in 400 turns, its breath fills its room and two round it for 30
// turns: every animal that smells it comes and stays near (its push 0), serpents flee, you are no
// longer afraid, and no lord comes into the scent; at the end it takes the weakest of them.
nature('amorousBeast', {
  day: (g, room, a, ev) => {
    const s = st(a);
    if (s.breathUntil > g.turn) {
      act(g, a, 'breathing', 1);
      for (const r of g.level.rooms) {
        if (!roomsNear(g.level, room.id, 2).has(r.id)) continue;
        for (const b of animalsIn(r)) {
          if (b === a) continue;
          if (SERPENTS.includes(b.kind)) {
            fright(g, b, C().fear.own, a);
            continue;
          }
          st(b).breathed = g.turn + 2;
          if (!b.asleep && chance(rng(g), 0.3) && !row(b).rooted) st(b).mob = { room: room.id, x: a.x, y: a.y, until: g.turn + 2 };
        }
      }
      if (ownLevel(g, a) && roomsNear(g.level, room.id, 2).has(g.room)) apply(g, g, { line: 'mood', does: 'sets', much: 0.1 }, { ev, by: a });
      if (s.breathUntil === g.turn + 1) {
        const near = animalsIn(room).filter((b) => b !== a && !SERPENTS.includes(b.kind)).sort((p, q) => p.hp - q.hp)[0];
        if (near) woundAnimal(g, room, near, near.hp + 1, ev, a);
      }
      return true;
    }
    if (!s.breathAt || g.turn - s.breathAt >= 400) {
      s.breathAt = g.turn;
      s.breathUntil = g.turn + 30;
      shows(g, room, a, 'breathing', 30);
      emit('animals.breath', g, room, a, ev);
      return true;
    }
    return false;
  },
});

// The green lion: it goes to the brightest light within two rooms; three turns beside a lantern, a
// lit torch or glowing grass, and that light goes out ('animals.douse'). It attacks whoever carries
// one; fire is no fright to it; it spares a body lying still; the solar bird's crow frightens it.
nature('greenLion', {
  stance: (g, room, a, stance) => (room === currentRoom(g) && heldTorch(g)?.lit && st(a).noticed != null ? 'huntLevel' : undefined),
  day: (g, room, a, ev) => {
    const s = st(a);
    const lamp = (room.lanterns ?? []).find((l) => l.lit !== false);
    if (!lamp) return false;
    shows(g, room, a, 'devouring', 2);
    if (chebyshev(a.x, a.y, lamp.x, lamp.y) > 1) {
      toward(g, room, a, lamp.x, lamp.y);
      s.beside = 0;
      return true;
    }
    s.beside = (s.beside ?? 0) + 1;
    if (s.beside >= 3) {
      s.beside = 0;
      emit('animals.douse', g, room, lamp.x, lamp.y, ev);
      forget(room);
    }
    return true;
  },
});

// The beast of the voice: from the next room it gives the sound of another kind, or a voice: the
// sense page's sound line is then false (`voiceIn`, the animals' api). A dog in its room loses its
// voice.
nature('beastOfVoice', {
  day: (g, room, a) => {
    if (ownLevel(g, a) && roomsNear(g.level, room.id, 1).has(g.room) && room.id !== g.room) {
      act(g, a, 'calling', 2);
      rs(currentRoom(g)).voice = { turn: g.turn, from: room.id };
    }
    for (const b of animalsIn(room)) if (row(b).dog) st(b).mute = g.turn + 50;
    return false;
  },
});
export const voiceIn = (g, room) => {
  const v = room?.sys?.animals?.voice;
  return !!v && g.turn - v.turn <= 2 && perception(g) < C().seeThrough;
};

// The beast of the face: the only animal that strikes from a distance: four spines a day, each along
// a clear line up to 4 squares (2, and poisoned).
nature('beastOfFace', {
  before: (g, room, a, ev) => {
    const s = st(a);
    const R = row(a);
    if (room !== currentRoom(g) || s.noticed == null || a.asleep || !['hunt1', 'hunt2', 'huntLevel', 'drive', 'fight'].includes(s.stance)) return false;
    const d = chebyshev(a.x, a.y, g.x, g.y);
    const line = a.x === g.x || a.y === g.y || Math.abs(a.x - g.x) === Math.abs(a.y - g.y);
    const day = Math.floor(g.turn / C().day);
    if (s.spineDay !== day) {
      s.spineDay = day;
      s.spines = R.spines.a_day;
    }
    if (d < 2 || d > R.spines.reach || !line || !(s.spines > 0) || !seesSquare(g, room, a, g.x, g.y)) return false;
    s.spines--;
    shows(g, room, a, 'shooting', 1);
    const hit = strikeYou(g, room, a, ev, { kind: 'sharp', much: R.spines.much, lands: R.spines.lands, rider: [{ line: 'poisoned', does: 'sets', much: 'slight', long: { dose: 100 }, source: 'spine', else: { line: 'weakness', does: 'adds', much: 1, long: { dose: 100 }, source: 'spine' } }] });
    yieldThing(g, room, g.x, g.y, 'spine', ev);
    s.struck = hit;
    return true;
  },
});

// ---- 3.6 in and beside water ----------------------------------------------------------------------------

// The crayfish: its pinch holds; it always carries one thing (its `carries`, held in its pincers,
// dropped at its death), and offered food it drops it (`fed`: the merge of the levels, December 7,
// for level 8's vial).
nature('crayfish', {
  fed(g, room, a) {
    for (const it of (a.carries ?? []).splice(0)) layDown(room, it, a.x, a.y);
  },
});

// The beaver: cornered, held or hurt, it bites off its castor and leaves it, and is free; whatever
// hunted it stops for the prize. The next time, it shows that it has none.
nature('beaver', {
  struck: (g, room, a, by, dmg, ev) => {
    const s = st(a);
    if (a.hp <= 0) return;
    if (!s.castor) {
      s.castor = true;
      yieldThing(g, room, a.x, a.y, 'castor', ev);
      fright(g, a, 5, by === 'g' ? g : by);
      shows(g, room, a, 'showing', 2);
    } else shows(g, room, a, 'showing', 3);
  },
});

// The otter: it plays, with its mate and with you (a meal of trust, once a day); a friend brings you
// a fish a day while the water holds fish.
nature('otter', {
  day: (g, room, a, ev) => {
    const s = st(a);
    const d = Math.floor(g.turn / C().day);
    if (s.stance === 'play' && s.near && s.playDay !== d) {
      s.playDay = d;
      trustMore(g, a, 1);
    }
    if (isFriend(a) && s.fishDay !== d && room === currentRoom(g) && chebyshev(a.x, a.y, g.x, g.y) <= 2) {
      s.fishDay = d;
      yieldThing(g, room, a.x, a.y, 'fish', ev);
    }
    return false;
  },
});

// The seal: the soundest sleeper: nothing but a blow wakes it (its row's sleeper).
nature('seal', {});

// The great fish: it strikes at a body on a bank square beside deep water, and a hit drags that body
// a square in; when it misses it lies on the bank one turn, and on land it is helpless (`> seize`).
nature('greatFish', {
  before: (g, room, a, ev) => {
    const s = st(a);
    if (s.onBank > g.turn) return true;
    if (room !== currentRoom(g) || a.asleep) return false;
    if (!beside(g, room, a, g.x, g.y)) return false;
    const hit = strikeYou(g, room, a, ev);
    s.struck = hit;
    if (hit) {
      const i = terrainGrid(room.t).idx(a.x, a.y);
      if (isDeep(room, i)) emit('animals.drag', g, room, a.x, a.y, ev);
    } else s.onBank = g.turn + 2;
    return true;
  },
});

// The twin fishes: joined, going opposite ways: one always turns toward a light and the other away.
// Dead, they look the same; the meat of the one that turned away poisons.
nature('twinFish', {
  day: (g, room, a) => {
    const s = st(a);
    const { size, idx } = terrainGrid(room.t);
    const { lit } = seeing(g, room);
    let light = null;
    for (let i = 0; i < size * size && !light; i++) if (lit[i] && isWater(room, i)) light = [i % size, Math.floor(i / size)];
    if (!light) return false;
    if (s.twin === 'toward') toward(g, room, a, ...light);
    else {
      const away = stepsOpen(g, room, a).sort((p, q) => chebyshev(...q, ...light) - chebyshev(...p, ...light))[0];
      if (away) [a.x, a.y] = away;
    }
    return true;
  },
});

// The fish of music: it comes to a shout within 10 turns (the shout, page.js) and carries a held or
// drowning body to the bank; it rips the belly of the beast of tears (its enemy).
nature('fishOfMusic', {
  day: (g, room, a, ev) => {
    const foe = animalsIn(room).find((b) => b.kind === 'beastOfTears');
    if (!foe) return false;
    if (beside(g, room, a, foe.x, foe.y)) strikeAnimal(g, room, a, foe, ev, 5);
    else toward(g, room, a, foe.x, foe.y);
    return true;
  },
});

// The beast of tears: after a kill it stays over the body 20 turns, weeping, unwary, its belly open.
nature('beastOfTears', {
  killed: (g, room, a) => {
    const s = st(a);
    s.weeping = g.turn + 20;
    shows(g, room, a, 'weeping', 20);
    s.unwaryUntil = g.turn + 20;
  },
  stance: (g, room, a) => (st(a).weeping > g.turn ? 'tend' : undefined),
});

// The inner beast: it coats itself in mud three times (guard 1 more for each), waits for a gaping
// mouth (a beast of tears asleep), goes in, and twenty turns later the great body is dead. Watching
// it coat itself teaches you the mud coat (rule 9).
nature('innerBeast', {
  day: (g, room, a, ev) => {
    const s = st(a);
    if (s.inside) {
      if (g.turn >= s.insideUntil) {
        const host = animalsOf(g.level).find((b) => b.id === s.inside);
        if (host) woundAnimal(g, g.level.places[host.room], host, host.hp + 1, ev, a);
        s.inside = null;
        s.below = false;
      }
      return true;
    }
    const mud = groundAt(room, terrainGrid(room.t).idx(a.x, a.y)) === 'mud';
    if (mud && (s.coats ?? 0) < 3 && (!s.coatAt || g.turn - s.coatAt > 20)) {
      s.coats = (s.coats ?? 0) + 1;
      s.coatAt = g.turn;
      shows(g, room, a, 'coating', 3);
      if (inSight(g, room, a)) gs(g).learned.mudCoat = true;
      return true;
    }
    const mouth = animalsIn(room).find((b) => (b.kind === 'beastOfTears' || b.kind === 'greatFish') && b.asleep);
    if (mouth && (s.coats ?? 0) >= 3) {
      if (beside(g, room, a, mouth.x, mouth.y)) {
        s.inside = mouth.id;
        s.insideUntil = g.turn + 20;
        s.below = true;
      } else toward(g, room, a, mouth.x, mouth.y);
      return true;
    }
    return false;
  },
});

// ---- 3.7 serpents --------------------------------------------------------------------------------------
// One model: hidden on their home ground, noticed only from the next square (or 2 with perception
// 13); a serpent strikes what steps beside it and does not hunt you, unless you killed its mate,
// when it follows your tracks to the edge of the level. A friendly ermine turns 8 strikes in 10.
const serpentNature = {
  before: (g, room, a, ev) => {
    const s = st(a);
    if (room !== currentRoom(g)) return false;
    const d = chebyshev(a.x, a.y, g.x, g.y);
    if (s.hidden && !s.found && (d <= 1 || (d <= 2 && perception(g) >= C().seeThrough))) s.found = true;
    if (s.avenger) return false;
    if (row(a).strikesBeside === false || a.asleep && d > 1) return false;
    if (!beside(g, room, a, g.x, g.y)) return false;
    a.asleep = false;
    s.found = true;
    s.noticed ??= g.turn;
    if (turnsSerpent(g)) {
      s.struck = false;
      return true;
    }
    s.struck = strikeYou(g, room, a, ev);
    if (row(a).twoBites) strikeYou(g, room, a, ev);
    return true;
  },
  stance: (g, room, a, stance) => {
    const s = st(a);
    if (s.avenger) return 'huntLevel';
    if (stance === 'flee' || stance === 'panic') return stance;
    return 'goOn';
  },
};
nature('serpent', serpentNature);

// The little king: awake and aware of you, with you in its sight and in light, its look takes 3 a
// turn; in the dark its look does nothing; struck with a thing in your hand, its venom runs up into
// you. Growth withers beside it. The solar bird's crow kills it (crow).
nature('littleKing', {
  before: (g, room, a, ev) => {
    const s = st(a);
    // growth withers in the squares beside it, a square a beat
    if (g.turn % 10 === 0) {
      const { idx } = terrainGrid(room.t);
      const sq = NEIGHBOURS.map(([dx, dy]) => idx(a.x + dx, a.y + dy)).find((i) => room.t[i] === 'grass');
      if (sq != null) setTerrain(room, sq, 'floor');
    }
    if (room !== currentRoom(g) || a.asleep || s.noticed == null) return false;
    if (!seesSquare(g, room, a, g.x, g.y) || !litAt(g, room, g.x, g.y)) return false;
    shows(g, room, a, 'looking', 1);
    sayUnbidden(g, 'animals.littleKing', T().log.littleKing);
    harm(g, g, { much: 3, kind: null, by: a }, ev);
    s.struck = true;
    return true;
  },
  stance: () => 'stand',
  struck: (g, room, a, by, dmg, ev) => {
    if ((by === 'g' || by === g) && weaponInHand(g)) {
      land(g, g, { line: 'poisoned', does: 'sets', much: 'heavy', long: { dose: 300 }, source: 'littleKing', else: { line: 'weakness', does: 'adds', much: 2, long: { dose: 300 }, source: 'littleKing' } }, ev, a);
    }
  },
});
// its body left lying: serpents and small birds will not enter that room
on('blocks', (g, room, x, y, who) => {
  if (!who?.kind || !(room.corpses ?? []).some((c) => c.kind === 'littleKing')) return false;
  const R = row(who);
  return (SERPENTS.includes(who.kind) || (R.bird && R.size === 'small')) && who.room !== room.id;
});

// The circular serpent: it does not move; `> cut meat` takes a meal from it, and the wound closes in
// 100 turns; a fire or a lit torch within 3 squares, and it fills the room with poison air.
nature('circularSerpent', {
  before: (g, room, a, ev) => {
    const s = st(a);
    if (room === currentRoom(g) && heldTorch(g)?.lit && chebyshev(a.x, a.y, g.x, g.y) <= 3 && !(s.gasAt > g.turn)) {
      s.gasAt = g.turn + 50;
      emit('animals.gas', g, room, 'poison', 50, ev);
    }
    if (s.cutAt && g.turn - s.cutAt >= 100) {
      s.cuts = 0;
      s.cutAt = null;
    }
    if (room === currentRoom(g) && !a.asleep && st(a).wronged != null && beside(g, room, a, g.x, g.y)) {
      s.struck = strikeYou(g, room, a, ev);
      return true;
    }
    return true;
  },
});

// ---- the bump of a nature (the fox lying as dead) -----------------------------------------------
export const bumpedNature = (g, room, a, ev) => NATURE_OF(a)?.bumped?.(g, room, a, ev) ?? false;

// ---- lords (part 06 rules 21, 53, 61) -----------------------------------------------------------------
// A lord is about to appear at (x, y) of a room: every animal there and in the next rooms, but the
// seven that do not fear a lord, runs by the far way; the moon's dogs howl; a friendly cock crows.
export function alarm(g, room, x, y, ev) {
  for (const r of g.level.rooms) {
    if (!roomsNear(g.level, room.id, 1).has(r.id)) continue;
    for (const b of animalsIn(r)) {
      const R = row(b);
      if (R.lordProof) continue;
      if (R.dog && R.nature === 'moonDog') {
        act(g, b, 'howling', 2);
        makeNoise(g, r, b.x, b.y, 3, ev);
      }
      if (b.kind === 'solarBird' && isFriend(b)) crow(g, r, b, ev);
      if (R.brave && isFriend(b)) continue;
      // a deep sleeper sleeps through a dim sign (opus-levels: the Guide's crossing on level 5 is
      // beside the sleeping great beast). Claude's.
      if (b.asleep && ['deep', 'deepest'].includes(R.sleeper)) continue;
      b.asleep = false;
      b.calm = true;
      fright(g, b, 5, { x, y });
    }
  }
}

// What an animal does in your place against a lord: the three brave friends stand between, the flesh
// animal gives its love in yours (part 06 rule 65 asks; it answers with the body that takes it).
export function standsBetween(g) {
  const room = currentRoom(g);
  return animalsIn(room).find((b) => row(b).brave && isFriend(b) && chebyshev(b.x, b.y, g.x, g.y) <= 2) ?? null;
}

export { isStep, gain, canCarry, DIRS, stepToward, held, isWeapon, shownName };
