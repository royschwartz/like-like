// Spells that last (part 02 rule 5): what each does while it stands, and what comes when it ends.
// An act on you runs with you (g.turn); an act on a place keeps that level's time (its clock, which
// stands still while you are away).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { on } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { currentRoom } from '../../core/world.js';
import { readout, one } from '../../core/observe.js';
import { levelAt } from '../../core/ways.js';
import { apply, injuriesOf } from '../body/api.js';
import { noAir } from '../environment/api.js';
import { climbsOf, ropeCarried } from '../items/api.js';
import { ms, own, standing, liftOn } from './state.js';
import { solidGives, dreamMends, roomTime, isSolid } from './works.js';

const T = () => TEXT.magic;

// ---- what comes when an act on you ends ------------------------------------------------------------

function ends(g, act, s, ev, quiet = false) {
  const then = s.then;
  liftOn(g, act);
  if (!then) return;
  if (then.line === 'slowed') apply(g, g, { line: 'slowed', does: 'adds', long: { dose: then.turns }, source: `magic.${act}` }, { ev });
  else if (then.line === 'energy') apply(g, g, { line: 'energy', does: 'takes', much: then.takes, source: `magic.${act}` }, { ev });
  else if (then.line === 'weakness') apply(g, g, { line: 'weakness', does: 'adds', much: then.much, long: { dose: then.turns }, source: `magic.${act}` }, { ev });
  else if (then.line === 'cold') {
    apply(g, g, { line: 'unnoticed', does: 'lifts' }, { ev });
    apply(g, g, { line: 'cold', does: 'adds', long: { dose: then.turns }, source: `magic.${act}` }, { ev });
    if (quiet) ms(g).rose = true;
    else if (canSay(g, T().log.rises)) say(g, T().log.rises, 'plain');
  }
}
on('turn.after', (g, ev) => {
  const s = ms(g);
  for (const [act, rec] of Object.entries(s.on)) {
    if (rec.until != null && rec.until <= g.turn) ends(g, act, rec, ev);
  }
  // the stable bone: its injury's mending does not run while it holds
  const bone = s.on.stableBone;
  if (bone) {
    const inj = injuriesOf(g, g)[bone.place];
    if (inj && bone.left != null) inj.left = bone.left;
  }
}, { order: 30 });

// The dead face ends as you move or act (you lie still while it holds): what you rise to.
const STILL = new Set(['wait', 'observe', 'look', 'continue', 'stop', 'fullscreen', 'next', 'menu', 'back']);
on('beforeAct', (g, a) => {
  const s = ms(g).on.deadFace;
  if (!s || !a || STILL.has(a.type) || g.event) return;
  if (a.type === 'ability' && a.id === 'wait') return;
  // said after the action begins, within its two lines
  ends(g, 'deadFace', s, [], true);
});
on('afterAct', (g) => {
  const m = ms(g);
  if (!m.rose) return;
  m.rose = false;
  if (canSay(g, T().log.rises)) say(g, T().log.rises, 'plain');
});

// ---- the eternal moment: held as stone ------------------------------------------------------------

// Before the brains run (after the body's helpless at -20): a held animal lies as the helpless do
// (asleep to the built brains), and when the hold ends it is as it was.
on('turn.animals', (g) => {
  for (const room of g.level.rooms ?? []) {
    for (const a of room.animals ?? []) {
      const o = a.sys?.magic;
      if (!o?.held) continue;
      if (g.turn < o.held) a.asleep = true;
      else {
        if (o.heldWas && !a.body?.out) {
          a.asleep = o.heldWas.asleep;
          a.calm = o.heldWas.calm;
        }
        delete o.held;
        delete o.heldWas;
      }
    }
  }
}, { order: -15 });

// ---- the long breath: no air does not choke you -----------------------------------------------------

// Holding your breath (the long breath): the environment and matter ask before air or gas reaches
// you (`breath.held`; the wave B merge).
on('breath.held', (g) => (standing(g, 'longBreath') ? true : null));

// What no air took of your breath this turn is given back while you hold it.
on('turn.you', (g) => {
  const s = ms(g);
  s.held = standing(g, 'longBreath') && g.body && noAir(g) ? g.energy : null;
}, { order: -100 });
on('turn.you', (g, ev) => {
  const s = ms(g);
  if (s.held == null) return;
  if ((g.energy ?? 0) < s.held) apply(g, g, { line: 'energy', does: 'adds', much: s.held - g.energy }, { ev });
  s.held = null;
}, { order: 100 });

// ---- the open earth: the next fall does no harm (part 04's light, which the body's fall reads) -------

on('fell', (g) => {
  if (!standing(g, 'openEarth')) return null;
  liftOn(g, 'openEarth');
  if (g.body?.conditions?.light?.source === 'magic.openEarth') apply(g, g, { line: 'light', does: 'lifts' });
  return null;
}, { order: 40 });

// ---- the constant knot: a climb wears nothing -------------------------------------------------------

// The rope a climb will use, as the items find it (rope.js): the one hanging where you climb, or the
// one you carry.
const hangingAt = (hole) => (hole?.rope === 'down' && hole.tiedTo && !hole.tiedTo.fixed ? hole.tiedTo : null);
function climbing(g, how) {
  const room = currentRoom(g);
  if (how === 'ropeDown') return hangingAt(room.hole) ?? ropeCarried(g);
  if (how === 'rope') {
    const up = room.ropeUp;
    const above = up ? levelAt(g, up.depth)?.places[up.room] : null;
    return hangingAt(above?.hole);
  }
  return null;
}
on('leaveLevel', (g, level, how) => {
  const s = ms(g);
  s.knotted = null;
  const k = standing(g, 'constantKnot');
  if (!k || k.left <= 0 || (how !== 'ropeDown' && how !== 'rope')) return;
  const rope = climbing(g, how);
  if (rope) s.knotted = { rope, climbs: climbsOf(rope), ruin: rope.ruin ?? 0 };
}, { order: -10 });
on('enterLevel', (g, level, how) => {
  const s = ms(g);
  const kn = s.knotted;
  s.knotted = null;
  const k = standing(g, 'constantKnot');
  if (!kn || !k) return;
  // a rope that parted is not given back: a blade or a fall still undoes it
  if ((kn.rope.ruin ?? 0) > kn.ruin + 1 || kn.rope.climbs === 0) return;
  kn.rope.climbs = kn.climbs;
  if (kn.ruin) kn.rope.ruin = kn.ruin;
  else delete kn.rope.ruin;
  k.left--;
  if (k.left <= 0) liftOn(g, 'constantKnot');
}, { order: 30 });

// ---- the solid water: it gives way when its time is up (that level's time) -----------------------------

// While it holds its squares are the environment's ice (his tile, in white): the water drawing in
// white filled each square solid. Holding on one reads "water, solid".
on('readout', (g, room, i) => (isSolid(room, i) ? one('magic.solidWater', readout('readout.magic.solidWater', [T().word.water, T().word.solid])) : null));
on('turn.world', (g) => {
  for (const room of g.level.rooms ?? []) {
    const s = room.sys?.magic?.solid;
    if (s && roomTime(g, room) >= s.until) solidGives(g, room);
  }
});

// ---- the purity of the flesh: if not eaten in its time, the helping is as it was -----------------------

on('turn.after', (g) => {
  for (const it of g.items) {
    const p = it.sys?.magic?.pure;
    if (!p || p.until > g.turn) continue;
    if (p.was) it.taint = p.was;
    else delete it.taint;
    delete own(it).pure;
  }
}, { order: 31 });

// ---- the dream of health: what the sleep mends -----------------------------------------------------

on('afterAct', (g, a, ev) => {
  if (ev?.some((e) => e.type === 'sleep')) dreamMends(g, ev);
});

export { CONFIG };
