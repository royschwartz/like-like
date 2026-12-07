// Travel: a fast move, as Brogue's. Tap a square to go there, or drag to see the way there and
// let go to go. Each step is a real turn, taken as a step by arrow is. A square you have never
// seen is taken to be open ground until you see otherwise, so the way can go into the dark and to
// a dark square; it is planned again at each step, from what you know then. It never goes through
// a wall or anything you walk into, never through a gap (one can only be its end), and around
// anything you can see that stands in the way. Into what you bump rather than step on, it never
// steps: it stops beside it, and from there a travel to it is the bump.

import { terrainGrid } from '../grid.js';
import { NEIGHBOURS, isStep, stepsFrom, walkDown } from '../path.js';
import { OCCUPANTS } from './hooks.js';
import { currentRoom, terrainKind, terrainMasks, blockerAt } from './world.js';
import { sight, awakeInSight, occupantInView } from './sight.js';
import { thingAt } from './observe.js';
import { endTurn } from './turn.js';
import { step } from './act.js';

const blocking = (thing) => !!thing && !!OCCUPANTS.find((o) => o.layer === thing.layer)?.blocks;

// The way to (tx, ty): { bump, encounter, path }. bump: (tx, ty) is a bump one legal step away.
// encounter: walking into it opens what it is (a page; sleep), so a travel takes its last step.
// path: [{ x, y }] from the first step to where it stops; [] if there is no way, or you are
// already there; for a square that can't be stood on, it stops at the nearest square beside it
// (by a legal step, for a bump).
export function plan(g, tx, ty) {
  const { room, vis, shown } = sight(g);
  const { size, idx } = terrainGrid(room.t);
  // the room as you know it: what you have never seen is open ground (void, outside a room's
  // shape, is never seen or drawn, but never walked on)
  const t = room.t.map((c, i) => (room.seen[i] || shown[i] || c === 'void' ? c : 'floor'));
  const m = terrainMasks(t);
  const there = idx(tx, ty);
  if (tx === g.x && ty === g.y) return { bump: false, path: [] };
  const drawn = (i) => thingAt(g, room, i, vis, shown);
  const K = (i) => terrainKind(t[i]);
  const pass = (i) => K(i).walk && !K(i).bump && !K(i).passage && !blocking(drawn(i));
  const target = drawn(there);
  const targetBlocks = blocking(target);
  const isBump = (K(there).bump && !K(there).enter) || targetBlocks;
  const occ = targetBlocks ? OCCUPANTS.find((o) => o.layer === target.layer) : null;
  const encounter = !!K(there).meet || (targetBlocks && !!occ?.meet?.(g, room, occ.at(g, room, tx, ty)));
  if (isBump && isStep(m.corner, g.x, g.y, tx, ty)) return { bump: true, encounter, path: [] };
  let goals;
  if (pass(there) || K(there).enter) {
    goals = [there];
  } else {
    // beside it: one legal step from it for a bump, any of the eight round a wall
    goals = [];
    for (const [dx, dy] of NEIGHBOURS) {
      const [x, y] = [tx + dx, ty + dy];
      if (x < 0 || y < 0 || x >= size || y >= size) continue;
      if (!pass(idx(x, y)) && !(x === g.x && y === g.y)) continue;
      if (isBump && !isStep(m.corner, x, y, tx, ty)) continue;
      goals.push(idx(x, y));
    }
  }
  const dist = stepsFrom(m.corner, goals, (i) => pass(i) || i === idx(g.x, g.y));
  return { bump: false, encounter, path: walkDown(m.corner, dist, g.x, g.y, tx, ty) ?? [] };
}

// One step of a travel to (tx, ty). `first`: the press that starts it, which may wait (your own
// square) or bump. A tap on an encounter takes its final step into it.
export function travel(g, tx, ty, ev, first) {
  g.going = null;
  if (first && tx === g.x && ty === g.y) {
    endTurn(g, ev); // a wait
    return;
  }
  const way = plan(g, tx, ty);
  if (way.bump) {
    if (first || way.encounter) step(g, tx - g.x, ty - g.y, ev);
    return;
  }
  const next = way.path[0];
  const room = currentRoom(g);
  // never into what stands in the way, seen or not: travel only bumps what it was sent to
  if (!next || blockerAt(g, room, next.x, next.y)) return;
  const before = { hp: g.hp, room: g.room, turn: g.turn, saw: occupantInView(g) };
  step(g, next.x - g.x, next.y - g.y, ev);
  const stopped =
    g.turn === before.turn ||
    g.hp < before.hp ||
    ev.some((e) => e.type === 'death') ||
    g.room !== before.room ||
    !!g.event ||
    (g.said > 0 && !(way.encounter && g.log.at(-1)?.about === 'toad')) ||
    (!before.saw && occupantInView(g) && !way.encounter) ||
    awakeInSight(g);
  const onward = stopped ? null : plan(g, tx, ty);
  const path = onward?.path ?? [];
  ev.push({ type: 'travel', x: tx, y: ty, path });
  if (path.length || (onward?.bump && onward.encounter)) g.going = { x: tx, y: ty };
}

// Looking at a square: the way a travel there would walk. Free.
export function look(g, x, y) {
  return [{ type: 'look', x, y, path: plan(g, x, y).path }];
}
