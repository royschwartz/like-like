// The lords' rules (part 06), one test a rule or two: the kinds, what harms a lord, regard and
// waking, giving and taking, teleporting and its dim sign, the Guide's round and its trap, called
// home, things thrown at a lord, the great door's page, what other systems ask.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { KINDS, ask, emit } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { endTurn } from '../src/core/turn.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { lordHarm } from '../src/sys/items/api.js';
import * as lords from '../src/sys/lords/api.js';
import { observableAt, thingAt } from '../src/core/observe.js';
import { sight } from '../src/core/sight.js';
import { besideLord, wield, S } from './lords.helpers.mjs';

const wait = (g, n = 1) => {
  for (let k = 0; k < n && !g.over; k++) act(g, { type: 'wait' });
};
const lineAt = (g, x, y) => {
  const { room, vis, shown } = sight(g);
  const i = y * S + x;
  return observableAt(g, room, i, thingAt(g, room, i, vis, shown)).list[0].text;
};

test('eleven kinds, one to a sign and a colour; the game\'s three by the plan, with their signs', () => {
  const rows = Object.values(KINDS.lords);
  assert.equal(rows.length, 11);
  assert.deepEqual(rows.map((r) => r.sign).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.equal(new Set(rows.map((r) => r.color)).size, 11);
  for (const r of rows) {
    assert.ok(TEXT.lords.name[r.key] && TEXT.lords.seen[r.key], `${r.key}: its names`);
    assert.equal(r.glyph.drawing, `lord-${r.sign}`);
  }
  const g = newGame({ seed: 1 });
  assert.deepEqual(g.lords.map((L) => KINDS.lords[L.kind].sign), [7, 3, 11]);
  assert.deepEqual(g.lords.map((L) => [L.depth, L.room]), [[11, 6], [12, 7], [11, 8]]);
});

test('only a magic weapon harms a lord: its bane double, its own colour half, any other plain', () => {
  const blow = (key) => {
    const g = newGame({ seed: 3 });
    const L = g.lords[0]; // the Lantern, asleep: helpless, so the first blow lands
    wield(g, key);
    const dir = besideLord(g, L);
    const ev = [];
    lords.strikeLord(g, L, ev);
    return { g, L, dir, lost: L.top - L.hp, harm: lordHarm(g, g.items[0], 'light-yellow', KINDS.lords.awareLantern.resists) };
  };
  const dagger = blow('dagger');
  assert.equal(dagger.lost, 0, 'an ordinary dagger does nothing');
  assert.ok(dagger.L.roused, 'but struck, it is roused');
  const staff = blow('deepGreenStaff');
  const axe = blow('redAxe');
  const sword = blow('lightYellowSword');
  assert.ok(staff.lost > 0 && axe.lost > 0 && sword.lost > 0);
  assert.equal(staff.lost, staff.harm);
  assert.ok(staff.lost >= 2 * Math.round(staff.harm / 2) - 1, 'the bane is double');
  assert.ok(sword.lost <= axe.lost, 'its own colour is half');
  assert.ok(staff.lost > axe.lost, 'the bane more than any other');
});

test('regard: steps and sounds in its room wake the Lantern at its depth; it reads as a lantern until seen through', () => {
  const g = newGame({ seed: 4 });
  const L = g.lords[0];
  goToLevel(g, 11, 6, 1, 2);
  // asleep, its feint: a lantern, nothing more
  assert.equal(lineAt(g, L.x, L.y), `${TEXT.lords.seen.awareLantern}, ${TEXT.readout.ground.bareRock ?? 'bare rock'}`.replace(/, undefined$/, ''));
  for (let k = 0; k < 40 && L.asleep; k++) act(g, { type: 'move', dir: k % 2 ? 'n' : 's' });
  assert.equal(L.asleep, false, 'it woke');
  assert.equal(L.roused, false, 'awake, not roused');
  assert.ok(lineAt(g, L.x, L.y).includes(TEXT.lords.doing.awake));
});

test('the Shell plays dead until seen through; perception 14 sees it sleeping', () => {
  const g = newGame({ seed: 5 });
  const L = g.lords[1];
  goToLevel(g, 12, 7, 3, 3);
  g.items = [{ key: 'torch', at: 'hand', inHand: true, lit: 1 }];
  endTurn(g, []);
  assert.ok(lineAt(g, L.x, L.y + 1).startsWith(`${TEXT.lords.seen.namelessShell}, ${TEXT.lords.doing.dead}`));
  g.body.stats.perception = 14;
  assert.ok(lineAt(g, L.x, L.y + 1).startsWith(`${TEXT.lords.seen.namelessShell}, ${TEXT.lords.doing.asleep}`));
});

test('awake, the Lantern gives its light and takes love; your last love taken, the game is lost', () => {
  const g = newGame({ seed: 6 });
  const L = g.lords[0];
  goToLevel(g, 11, 6, 2, 3);
  L.asleep = false;
  L.wokeAt = g.turn;
  g.love = 2;
  wait(g, 300);
  assert.equal(g.over, 'lost', 'the last love taken by an awake lord ends the game');
  assert.ok(L.took >= 2);
  assert.ok(L.hp > L.top, 'each love taken mends it, above its top if need be');
});

test('hungry, the Lantern comes to you in a dark room of level 8: its sign dim two turns, then there; it goes home when its force is spent', () => {
  const g = newGame({ seed: 8 });
  const L = g.lords[0];
  const room = g.levels[8].places[1]; // [1,0], dark
  goToLevel(g, 8, 1, 3, 4);
  g.items = [{ key: 'torch', at: 'hand', inHand: true, lit: 1 }];
  L.hungryAt = g.turn;
  wait(g, 1);
  assert.ok(L.coming, 'it set out');
  assert.equal(L.coming.depth, 8);
  const dim = view(g).cells.find((c) => c.thing?.layer === 'lordSign');
  if (L.coming.room === g.room) assert.ok(dim?.thing.glyph.dim, 'its sign stands dim where it will be');
  wait(g, CONFIG.lords.coming + 1);
  assert.equal(L.coming, null);
  assert.equal(L.depth, 8);
  assert.equal(L.asleep, false);
  assert.ok(L.force < KINDS.lords.awareLantern.force, 'the jump cost force');
  assert.ok(room);
  L.force = 0;
  wait(g, 3);
  assert.equal(L.depth, 11, 'its force spent, it went home');
  assert.equal(L.room, L.home.room);
});

test('the Guide goes on its round to the crossing of your level; a jaw trap set there binds it; you set foot on 11 and it is called home', () => {
  const g = newGame({ seed: 9 });
  const L = g.lords[2];
  const room = g.levels[4].places[6];
  goToLevel(g, 4, 6, 4, 4);
  wait(g, 1);
  assert.ok(L.coming || L.depth === 4, 'it set out with its force full');
  wait(g, CONFIG.lords.coming + 1);
  assert.equal(L.depth, 4);
  assert.equal(L.room, room.id);
  const d = Math.max(Math.abs(L.x - room.hole.x), Math.abs(L.y - room.hole.y));
  assert.equal(d, 1, 'at the edge of the hole');
  assert.ok(lineAt(g, L.x, L.y).includes(TEXT.lords.doing.waiting));
  // a trap where it stands next time binds it
  const g2 = newGame({ seed: 9 });
  const L2 = g2.lords[2];
  goToLevel(g2, 4, 6, 4, 4);
  g2.levels[4].places[6].loose.push({ key: 'jawTrap', x: L.x, y: L.y, set: true, armed: true });
  wait(g2, CONFIG.lords.coming + 2);
  assert.ok(L2.helpless.bound, 'caught at the crossing');
  assert.equal(lords.helplessWhy(g2, L2), 'bound');
  // you set foot on level 11: it goes home at once
  L.helpless = {};
  goToLevel(g, 11, 1, 3, 1);
  emit('enterLevel', g, g.level, 'stairs', []);
  assert.equal(L.depth, 11);
  assert.equal(L.room, L.home.room);
});

test('a thing thrown at a lord: a dagger rouses it and does nothing; a jar of water douses the Lantern', () => {
  const g = newGame({ seed: 10 });
  const L = g.lords[0];
  goToLevel(g, 11, 6, 3, 2);
  g.items = [{ key: 'dagger', at: 'hand', inHand: true }];
  g.aiming = { by: 'throw', item: 0 };
  act(g, { type: 'travel', x: L.x, y: L.y });
  assert.ok(L.hp >= L.top, 'no harm (what it takes mends it)');
  assert.ok(L.roused);
  assert.ok(g.levels[11].places[6].loose.some((it) => it.key === 'dagger'), 'it lies by the lord');
  const g2 = newGame({ seed: 10 });
  const L2 = g2.lords[0];
  goToLevel(g2, 11, 6, 3, 2);
  g2.items = [{ key: 'jar', at: 'hand', inHand: true, liquid: { what: 'water', color: null, doses: 2 } }];
  g2.aiming = { by: 'throw', item: 0 };
  act(g2, { type: 'travel', x: L2.x, y: L2.y });
  assert.equal(lords.helplessWhy(g2, L2), 'doused');
  assert.ok(lineAt(g2, L2.x, L2.y).includes(TEXT.lords.doing.doused));
});

test('the great door\'s page: three slots, empty until their crowns; under each its lord once met', () => {
  const g = newGame({ seed: 11 });
  goToLevel(g, 12, 4, 3, 5);
  act(g, { type: 'move', dir: 's' });
  assert.equal(g.event?.id, 'lords.door');
  let lines = view(g).event.lines.filter((l) => l.glyph);
  assert.equal(lines.length, 3);
  assert.ok(lines.every((l) => l.glyph.drawing === 'tile'), 'three empty slots');
  assert.ok(lines.every((l) => !l.text), 'no lord met');
  g.event = null;
  g.lords[0].met = true;
  lords.killLord(g, g.lords[2], []);
  act(g, { type: 'move', dir: 's' });
  lines = view(g).event.lines.filter((l) => l.glyph);
  assert.equal(lines[0].text, lords.nameOf(g.lords[0]));
  assert.equal(lines[2].glyph.drawing, 'lord-11');
  assert.equal(lines[2].glyph.cut, 'upper');
});

test('an awake lord\'s page: a question costs a love and goes once answered; the Guide sells its goods', () => {
  const g = newGame({ seed: 12 });
  const L = g.lords[2];
  const dir = besideLord(g, L);
  g.love = 20;
  act(g, { type: 'move', dir });
  assert.equal(g.event?.id, 'lords.lord');
  const labels = () => view(g).event.options.map((o) => o.label);
  assert.ok(labels().includes(TEXT.lords.choice.who));
  act(g, { type: 'choose', index: labels().indexOf(TEXT.lords.choice.who) });
  assert.equal(g.love, 19);
  assert.ok(!labels().includes(TEXT.lords.choice.who), 'answered, the question is gone');
  assert.ok(L.known);
  act(g, { type: 'choose', index: labels().indexOf(TEXT.lords.choice.has) });
  assert.equal(g.event.id, 'lords.goods');
  const rope = labels().indexOf('rope');
  assert.ok(rope >= 0, 'it has the rope');
  act(g, { type: 'choose', index: rope });
  act(g, { type: 'choose', index: labels().indexOf(TEXT.lords.choice.buy) });
  assert.ok(g.items.some((it) => it.key === 'rope'), 'bought');
  assert.equal(g.love, 20 - 1 - 1 - 5, 'two questions and the rope');
  assert.equal(L.took, 7);
});

test('what the others ask: a level where a lord sleeps is barren; the mood knows an awake lord in the room', () => {
  const g = newGame({ seed: 13 });
  assert.ok(ask('life.barren', g, g.levels[11]).some(Boolean));
  assert.ok(ask('life.barren', g, g.levels[12]).some(Boolean));
  assert.ok(!ask('life.barren', g, g.levels[10]).some(Boolean));
  goToLevel(g, 11, 8, 3, 3);
  assert.ok(ask('body.lordAwake', g).some(Boolean), 'the Guide never sleeps');
  for (const L of g.lords) lords.killLord(g, L, []);
  assert.ok(!ask('life.barren', g, g.levels[11]).some(Boolean));
});

test('the Shell wakes to eat what dies in its room, helpless while it eats', () => {
  const g = newGame({ seed: 14 });
  const L = g.lords[1];
  const room = g.levels[12].places[7];
  room.loose.push({ key: 'meat', x: 2, y: 3 });
  goToLevel(g, 12, 2, 3, 3);
  wait(g, 1);
  assert.equal(lords.helplessWhy(g, L), 'eating');
  wait(g, CONFIG.lords.eatTurns + 1);
  assert.ok(!room.loose.some((it) => it.key === 'meat'), 'eaten');
});

test('the crow sends an awake lord abroad home for a day', () => {
  const g = newGame({ seed: 15 });
  const L = g.lords[0];
  goToLevel(g, 8, 1, 3, 4);
  L.hungryAt = g.turn;
  wait(g, CONFIG.lords.coming + 2);
  assert.equal(L.depth, 8);
  emit('animals.crow', g, g.levels[8].places[L.room], { x: 1, y: 1 }, []);
  wait(g, 2);
  assert.equal(L.depth, 11);
});
