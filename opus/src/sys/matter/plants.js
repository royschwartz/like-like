// Plants and fungi where they grow, and gathering them (part 04 rules 10, 31 to 34; catalogue 3.2).
// A plant on the map is a record on its square (`mr(room).plants`: { key, x, y, pickedAt, dugAt,
// moon, color }), drawn over the ground as its shape in its colour (rule 31: the sign names the
// plant) and read on the observe line ("lunaria, full, scree"; "fortune herb, picked, dirt"). You
// gather it standing on its square: pick, dig, cut or scrape, by its row, each an effort (rule 32).
// What you gather is a thing you carry, fresh, then wilted, then dry (a fungus rots), its clock
// running only where you are. A picked plant bears again in 300 turns, a dug one comes up again in
// 1,000, only while its level is healthy (rule 34, part 05's measure).
//
// The grounds give handfuls (3.2): glowing and purplish grass, straw, villi, brambles' shoots and
// seedlings; reeds give the green wand, cut. Each square gives once until it grows back.
//
// Placement: `{ plant: 'fortuneHerb', at: [x, y] }`; lunaria may say `moon: 'full'`; a mirror cap
// its `color`. Hidden fruit is an item buried (`{ thing: 'hiddenFruit', at, hidden: true }`), found
// as every buried thing is. Claude's, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, defineAbility, definePlacer, on } from '../../core/hooks.js';
import { say, makeRoom } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { readout, one, groundWord } from '../../core/observe.js';
import { currentRoom, grassOf } from '../../core/world.js';
import { roomLight } from '../../core/sight.js';
import { awakeInSight } from '../../core/sight.js';
import { canCarry, gain, looseIn, everything, worn, addStateWords } from '../items/api.js';
import { exert, spend, frighten, harm, hasCondition, energyOf } from '../body/api.js';
import { animalsIn, wakeAnimal, fright } from '../animals/api.js';
import { isHealthy, carriesBlade, quietTurns } from '../life/api.js';
import { hurt } from '../environment/api.js';
import { material, SHAPE, colourThing } from './catalogue.js';
import { mr, idx } from './state.js';
import { tell } from './tell.js';
import { dose } from './dose.js';

const C = () => CONFIG.matter;
const T = () => TEXT.matter;
const name = (key) => TEXT.items.thing[key] ?? T().name[key];

// ---- placing and seeing ------------------------------------------------------------------------------

definePlacer('plant', (level, room, put) => {
  const row = material(put.plant);
  if (!row || !(['plant', 'fungus'].includes(row.sort) || put.plant === 'moonMilk')) throw new Error(`level ${level.depth}: no plant "${put.plant}"`);
  const [x, y] = put.at;
  const rec = { key: put.plant, x, y };
  if (put.moon) rec.moon = put.moon;
  if (put.color) rec.color = put.color;
  // a strength of its own (opus-levels' tree garden on level 9: "all heavy")
  if (put.strength) rec.strength = put.strength;
  mr(room).plants.push(rec);
});
// Things of matter a level is made with are drawn in their colours from the first.
on('levelBuilt', (g, level) => {
  for (const room of level.rooms) {
    for (const it of room.loose ?? []) colourThing(it);
    for (const fx of Object.values(room.fx ?? {})) for (const it of fx.items ?? []) colourThing(it);
  }
});
export const plantsIn = (room) => room?.sys?.matter?.plants ?? [];
export const plantAt = (room, x, y) => plantsIn(room).find((p) => p.x === x && p.y === y && p.dugAt == null) ?? null;

// Lunaria's own clock of four moons (3.2): new and waning black, waxing and full white; plain at
// full and at new, slight between. On levels 11 and 12 it stands always at new.
const MOONS = ['new', 'waxing', 'full', 'waning'];
export function moonOf(g, room, p) {
  if (room.depth >= 11) return 'new';
  if (p.moon && !g) return p.moon;
  const clock = g?.levels?.[room.depth]?.clock ?? 0;
  const start = MOONS.indexOf(p.moon ?? 'new');
  return MOONS[(start + Math.floor((clock + p.x * 7 + p.y * 13) / C().moon)) % 4];
}
// A plant's essence where it stands (a mirror cap's colour, lunaria's moon).
export function plantEssence(g, room, p) {
  const row = material(p.key);
  if (p.key === 'lunaria') {
    const moon = moonOf(g, room, p);
    return { color: ['new', 'waning'].includes(moon) ? 'black' : 'white', strength: ['full', 'new'].includes(moon) ? 'plain' : 'slight', moon };
  }
  return { color: p.color ?? row.color ?? 'deep-green', strength: p.strength ?? row.strength };
}

// Is a square lit now (the dark plants, rule 32)?
function lit(g, room, x, y) {
  const light = roomLight(room, [], g);
  return !!light[idx(x, y)];
}
// The star flower is seen only where no light falls (3.2).
const seen = (g, room, p) => p.key !== 'starFlower' || !lit(g, room, p.x, p.y);

on('cell', (g, room, i, cell) => {
  if (!room.sys?.matter?.plants?.length || cell.state === 'unknown') return;
  const p = plantAt(room, i % 7, Math.floor(i / 7));
  if (!p || !seen(g, room, p)) return;
  const row = material(p.key);
  const color = plantEssence(g, room, p).color;
  // hidden under what stands on its square (`hides`: the art leaves it off; review fixes)
  (cell.over ??= []).push({ ...SHAPE[row.shape], color, hides: true, ...(p.pickedAt != null && { dim: true }) });
});
on('readout', (g, room, i) => {
  const p = plantAt(room, i % 7, Math.floor(i / 7));
  if (!p || !seen(g, room, p)) return null;
  const row = material(p.key);
  const doing = p.key === 'lunaria' ? T().moon[moonOf(g, room, p)] : p.pickedAt != null ? T().doing.picked : row.flowers ? T().doing.flowering : null;
  return one(`matter.plant.${p.key}`, readout(`readout.matter.${p.key}`, [name(p.key), doing, groundWord(room, i)]));
});

// ---- freshness (rule 10) ---------------------------------------------------------------------------------

// How fresh a gathered thing is: 'fresh', 'wilted', 'dry' (a fungus 'rotten'), or null if it keeps.
export function freshOf(it) {
  const row = material(it?.key);
  if (!row || !['plant', 'fungus', 'ground'].includes(row.sort)) return null;
  if (row.dry || it.dry) return 'dry';
  if (row.neverWilts || !row.keeps) return 'fresh';
  const age = it.age ?? 0;
  if (age < row.keeps) return 'fresh';
  if (age < row.keeps * 2) return 'wilted';
  return row.fungus ? 'rotten' : 'dry';
}
addStateWords((it) => {
  const f = freshOf(it);
  return f && f !== 'fresh' ? T().fresh[f] : null;
});
// What a gathered thing gives now: its essence a step weaker wilted, nothing dry (a rotten fungus is
// black and slight, whatever it was).
export function gatheredEssence(it, gas = false) {
  const row = material(it.key);
  if (!row) return null;
  const f = freshOf(it);
  if (f === 'rotten') return { color: 'black', strength: 'slight' };
  let color = gas ? row.vapour : row.color;
  let strength = gas && row.vapourStrength ? row.vapourStrength : row.strength;
  if (it.color && (!gas || row.mirror || row.ground === 'brambles')) color = it.color;
  if (it.moon) {
    color = ['new', 'waning'].includes(it.moon) ? 'black' : 'white';
    strength = ['full', 'new'].includes(it.moon) ? 'plain' : 'slight';
  }
  if (it.strength) strength = it.strength;
  if (!color || !strength) return null;
  if (f === 'dry') return null;
  const S = C().strengths;
  if (f === 'wilted' || it.weaker) {
    const k = S.indexOf(strength);
    if (k <= 0) return null;
    strength = S[k - 1];
  }
  return { color, strength };
}

// The clock of what you carry and of what lies on the level you are on runs (rule 45).
on('turn.you', (g) => {
  if (!g.level) return;
  for (const it of everything(g)) {
    colourThing(it);
    if (material(it.key)?.keeps) it.age = (it.age ?? 0) + 1;
  }
  for (const room of g.level.rooms) {
    if (room.sys?.matter?.fronds) room.sys.matter.fronds = [];
    for (const it of looseIn(room)) {
      colourThing(it);
      if (it.key === 'tedorixe' && freshOf(it) === 'fresh') (mr(room).fronds ??= []).push(idx(it.x, it.y));
      const row = material(it.key);
      if (!row?.keeps) continue;
      it.age = (it.age ?? 0) + 1;
      // never the ground: laid down, it is dry at once (rule 32)
      if (row.needs?.includes('neverGround')) it.dry = true;
    }
  }
}, { order: 40 });

// ---- coming back (rule 34) ---------------------------------------------------------------------------

on('turn.world', (g, ev, t) => {
  if (!t.beat || !g.level || !isHealthy(g, g.level)) return;
  const clock = g.level.clock;
  for (const room of g.level.rooms) {
    const M = room.sys?.matter;
    if (!M) continue;
    for (const p of M.plants) {
      if (p.pickedAt != null && clock - p.pickedAt >= C().bears) delete p.pickedAt;
      if (p.dugAt != null && clock - p.dugAt >= C().comesUp) delete p.dugAt;
      if (p.sownAt != null && clock - p.sownAt >= C().sown) delete p.sownAt;
    }
    for (const [i, at] of Object.entries(M.taken ?? {})) if (clock - at >= C().bears) delete M.taken[i];
  }
});

// ---- gathering (rule 32) ---------------------------------------------------------------------------------

const here = (g) => {
  const room = currentRoom(g);
  return { room, i: idx(g.x, g.y) };
};
const gloved = (g) => worn(g).some((w) => w?.key === 'workGloves');
const LADDERS = ['woodenLadder', 'aluminiumLadder', 'ropeLadder'];
const ladderNear = (g) => g.items.some((it) => LADDERS.includes(it.key)) || !!currentRoom(g)?.hole?.ladder;

// The plant you stand on, ready to be gathered by `how`.
function readyPlant(g, how) {
  const { room } = here(g);
  const p = plantAt(room, g.x, g.y);
  if (!p || p.sownAt != null) return null;
  const row = material(p.key);
  if ((row.gather ?? 'scrape') !== how || !seen(g, room, p)) return null;
  if (p.pickedAt != null) return null;
  if (row.needs?.includes('ladder') && !ladderNear(g)) return null;
  if (how === 'cut' && !carriesBlade(g)) return null;
  return p;
}

// Gather the plant you stand on: its turns (stopped by something awake coming), its effort, then
// the thing, into your hands or a pocket or onto the ground.
function gather(g, ev, how) {
  const p = readyPlant(g, how);
  if (!p) return;
  const { room } = here(g);
  const row = material(p.key);
  const G = C().gather[how];
  if (!canCarry(g, p.key)) return say(g, T().log.nowhere, 'plain');
  const turns = row.turns ?? G.turns;
  if (row.needs?.includes('effort')) {
    if (energyOf(g, g) < 3) return say(g, TEXT.body.log.tooSpent, 'plain');
    spend(g, g, 3, 'dig');
  } else if (G.effort) exert(g, g, 'dig');
  if (turns > 1 && !quietTurns(g, turns - 1, T().log.stopped, ev)) return;
  if (plantAt(room, g.x, g.y) !== p) return;
  const essence = plantEssence(g, room, p);
  const it = { key: p.key, age: 0, ...(essence.color && { color: essence.color }) };
  if (p.key === 'lunaria') it.moon = essence.moon;
  if (p.color) it.color = p.color;
  if (p.strength) it.strength = p.strength;
  // in the dark: gathered where light falls, it comes up dry; unseen: an animal awake in the room,
  // a step weaker (rule 32)
  if (row.needs?.includes('dark') && lit(g, room, g.x, g.y)) it.dry = true;
  if (row.needs?.includes('unseen') && animalsIn(room).some((a) => !a.asleep)) it.weaker = true;
  if (how === 'dig') p.dugAt = g.level.clock;
  else p.pickedAt = g.level.clock;
  const line = T().log[how](name(p.key));
  makeRoom(g, line);
  gain(g, it, line, 'plain');
  // covered hands: the bare hand takes a slight dose through the skin
  if (row.needs?.includes('covered') && !gloved(g)) dose(g, g, { color: essence.color, strength: 'slight' }, ev);
  // night eye scratches the bare hand that picks it
  if (row.scratches && how === 'pick' && !gloved(g)) hurt(g, 'arm', 'sharp', ev, 'matter.scratch');
  // the hanged root shrieks
  if (row.needs?.includes('shriek') && !hasCondition(g, g, 'repressed')) shriek(g, room, ev);
  if (row.loud) ev.push({ type: 'noise' });
  endTurn(g, ev);
}

// The hanged root's shriek (rule 32): every sleeper in the room wakes; every body there takes a
// fright; the one who pulled takes more, and a blow to the head.
function shriek(g, room, ev) {
  const S = C().shriek;
  tell(g, T().log.shriek, 'bad');
  for (const a of animalsIn(room)) {
    if (a.asleep) wakeAnimal(g, a);
    fright(g, a, 3);
  }
  frighten(g, S.fright + S.puller, 'hangedRoot');
  harm(g, g, { much: S.head, kind: 'blunt', place: 'head', by: 'world' }, ev);
  ev.push({ type: 'shriek' });
}

const ability = (how, color, order) =>
  defineAbility({
    id: `matter.${how}`,
    color,
    order,
    offered: (g) => !!g.level && !!readyPlant(g, how) && !awakeInSight(g),
    label: (g) => T().ability[how](name(readyPlant(g, how)?.key ?? '')),
    run: (g, ev) => gather(g, ev, how),
  });
ability('pick', 'light-green', 72);
ability('dig', 'deep-green', 73);
ability('cut', 'flesh', 74);
ability('scrape', 'deep-blue', 75);

// ---- the grounds' handfuls (3.2) --------------------------------------------------------------------

// What the ground you stand on gives by the handful, or null: a key of this part's catalogue.
function handfulHere(g) {
  const { room, i } = here(g);
  if (room.sys?.matter?.taken?.[i] != null) return null;
  const t = room.t[i];
  // glowing grass, once inspecting it has shown you it glows (life's inspect); the toad's purplish
  // grass is its graze and gives you no handful (3.2: "none for you")
  if (t === 'grass') {
    const grass = grassOf(room, i);
    return grass === 'glowing' && Object.keys(g.observed ?? {}).some((id) => id.startsWith('inspect.glowing')) ? 'glowingGrass' : null;
  }
  return { straw: 'straw', villi: 'villi', brambles: 'brambleShoots', seedlings: 'seedlings', reeds: carriesBlade(g) ? 'greenWand' : null, saltCrust: 'salt' }[t] ?? null;
}
// Salt by the handful (3.3; opus-levels' white field): into a bag you carry that is not full,
// else a bag of one handful. Claude's.
const saltBag = (g) => g.items.find((it) => it.key === 'salt' && (it.count ?? KINDS.items.salt.count) < KINDS.items.salt.count);
defineAbility({
  id: 'matter.handful',
  color: 'light-green',
  order: 76,
  // the star's list only: the grounds are everywhere, and their handful is no news (Claude's)
  row: false,
  offered: (g) => {
    if (!g.level || awakeInSight(g)) return false;
    const key = handfulHere(g);
    return !!key && !!KINDS.items[key] && (canCarry(g, key) || (key === 'salt' && !!saltBag(g)));
  },
  label: (g) => T().ability.handful(name(handfulHere(g) ?? '')),
  run: (g, ev) => {
    const key = handfulHere(g);
    const bag = key === 'salt' ? saltBag(g) : null;
    if (!key || (!bag && !canCarry(g, key))) return;
    const { room, i } = here(g);
    (mr(room).taken ??= {})[i] = g.level.clock;
    if (bag || key === 'salt') {
      const line = T().log.pick(name(key));
      makeRoom(g, line);
      if (bag) {
        bag.count = (bag.count ?? KINDS.items.salt.count) + 1;
        say(g, line, 'plain');
      } else gain(g, { key, count: 1 }, line, 'plain');
      return endTurn(g, ev);
    }
    const it = { key, age: 0 };
    if (key === 'brambleShoots') it.color = room.sys?.environment?.bramble ?? 'deep-green';
    colourThing(it);
    const line = T().log.pick(name(key));
    makeRoom(g, line);
    gain(g, it, line, 'plain');
    if (key === 'brambleShoots' && !gloved(g)) hurt(g, 'arm', 'sharp', ev, 'matter.scratch');
    endTurn(g, ev);
  },
});

// Tedorixe (3.2): no hostile animal steps onto a square where a fresh frond lies.
on('blocks', (g, room, x, y, who) => {
  const f = room?.sys?.matter?.fronds;
  if (!f?.length || !who || who === g || who.calm) return false;
  return f.includes(idx(x, y));
});

// A fresh handful of glowing grass lights the squares beside you (1.5).
// So does a jar of lantern worms, while they live (3.1: light with no fuel).
const glowsOn = (it) => (it.key === 'glowingGrass' && freshOf(it) === 'fresh') || (it.key === 'lanternWorms' && !it.dead) || (it.key === 'jar' && (it.inside ?? []).some((t) => t.key === 'lanternWorms' && !t.dead));
on('lights', (g, room) => {
  if (!g?.level || room !== currentRoom(g) || !g.items) return [];
  return g.items.some(glowsOn) ? [{ x: g.x, y: g.y, reach: 1.5 }] : [];
});

export { lit };
