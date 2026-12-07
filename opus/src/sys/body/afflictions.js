// What ails you (December 1): "jumping down holes can lead you to sprains or breaking bones
// (afflictions)", "afflictions carry on past death". Landing from a jump, you may break a bone, or
// else sprain your ankle; with nothing on your feet, a step onto bare ground may cut them
// (December 3). Each heals after its own number of turns, through sleep and death alike; one you
// have again before it heals starts over. Each slows your steps; a broken bone also weakens your
// blows (CONFIG.body.afflictions). And energy comes back with time. Claude's, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { float } from '../../rng.js';
import { terrainGrid } from '../../grid.js';
import { defineAttribute, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { wearWorn, worn } from '../items/api.js';

export function afflict(g, id) {
  g.afflictions ??= [];
  const until = g.turn + CONFIG.body.afflictions[id].heals;
  const had = g.afflictions.find((a) => a.id === id);
  if (had) had.until = Math.max(had.until, until);
  else g.afflictions.push({ id, until });
}

// Down a hole, not by a rope: what is on your legs and feet may wear, and you may break a bone or
// sprain your ankle. What you wear may soften it (nothing does now: the sneakers guard your feet).
// The line it says is its answer: the way down says it, after what you land in if both fit.
on('fell', (g) => {
  const f = CONFIG.body.fall;
  wearWorn(g, CONFIG.items.wears.landing, ['legs', 'feet']);
  const soft = worn(g).reduce((m, w) => m * (w.falls ?? 1), 1);
  const r = float(rngOf(g, 'fate'));
  const id = r < f.broken * soft ? 'broken' : r < (f.broken + f.sprain) * soft ? 'sprain' : null;
  if (!id) return null;
  afflict(g, id);
  return id === 'broken' ? TEXT.body.affliction.gotBroken : TEXT.body.affliction.gotSprain;
});

// With nothing on your feet, a step onto bare ground may cut them (December 3: "your feet will
// just start to bleed and stuff without them", the sneakers). Never on grass, nor on the top
// room's tiles. Its own chances ('feet'). Claude's rule.
on('stepped', (g, room, x, y) => {
  const c = room.t[terrainGrid(room.t).idx(x, y)];
  if (c !== 'floor' || room.style === 'tiled') return;
  if (worn(g).some((w) => w.feet)) return;
  if (float(rngOf(g, 'feet')) >= CONFIG.body.feet.cut) return;
  const had = g.afflictions?.some((a) => a.id === 'feet');
  afflict(g, 'feet');
  if (!had) say(g, TEXT.body.affliction.gotFeet, 'bad');
}, { order: 20 });

// How many turns a step takes: the slowest affliction's, or one.
on('stepTurns', (g) => Math.max(1, ...(g.afflictions ?? []).map((a) => CONFIG.body.afflictions[a.id]?.slow ?? 1)));

// What has healed by now goes, and the log says so.
on('turn.you', (g) => {
  if (!g.afflictions?.length) return;
  for (const a of g.afflictions.filter((x) => g.turn >= x.until)) {
    g.afflictions.splice(g.afflictions.indexOf(a), 1);
    const A = TEXT.body.affliction;
    const line = a.id === 'feet' ? A.healsFeet : A.heals(A[a.id]);
    // said where the action has room for it: two lines an action at most (decision 83)
    if (canSay(g, line)) say(g, line, 'good');
  }
}, { order: 10 });

// Energy comes back with time: one every CONFIG.body.energy.back turns (December 3). Hidden.
on('turn.you', (g) => {
  const { max, back } = CONFIG.body.energy;
  if (g.energy != null && g.energy < max && g.turn % back === 0) g.energy++;
}, { order: 20 });

// What ails you, by name, on the attributes page under hp ("sprains or breaking bones
// (afflictions)").
defineAttribute({ order: 40, lines: (g) => (g.afflictions ?? []).map((a) => ({ text: TEXT.body.affliction[a.id] })) });

// Energy: how much a body has, and spending it. Hidden (December 3).
export const energyOf = (g, who) => who.energy ?? CONFIG.body.energy.max;
export function spend(g, who, n) {
  who.energy = Math.max(0, energyOf(g, who) - n);
}
