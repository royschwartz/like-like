// The polish of the log (December 7): its two lines are two real rows, and nothing is told twice.
// The log holds 31 of Crooked Hand's letters a row on his phone and on a computer (measured in
// headless Chrome at 412x783 and 1440x900), not 41: a blow and its answer fit two rows, the answer
// "it" right after your blow; a blow that hurts you is told over your own blow; what you ask to see
// is said over what came by itself; the fleas are one record and the hornets one sting.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { goToLevel } from '../src/core/ways.js';
import { say, sayAnyway, statusLines, canSay, makeRoom, sayAnswer, markBlow, logView } from '../src/core/log.js';
import { sickWith, cure, hasCondition } from '../src/sys/body/api.js';
import { stockAt } from '../src/sys/life/api.js';
import { logLines } from './helpers.mjs';

// An action under way, as act has it: nothing said yet.
const acting = (g) => {
  g.acting = true;
  g.said = 0;
  return g;
};

test('a row is 31 letters; a slot is counted as the screen shows it; a line said again is counted with its ×2', () => {
  assert.equal(CONFIG.logWidth, 31);
  assert.equal(statusLines('a'.repeat(31)), 1);
  assert.equal(statusLines('a'.repeat(32)), 2);
  // "[you put the candle in the chest]": 33 with its brackets, 31 as shown
  assert.equal(statusLines(TEXT.items.log.putIn('candle', 'chest')), 1);
  assert.equal(logLines(TEXT.items.log.putIn('candle', 'chest')), 1);
  const g = acting(newGame({ seed: 3 }));
  const line = 'x'.repeat(29);
  say(g, line, 'plain');
  assert.equal(g.said, 1);
  g.said = 0;
  // the same line again shares its row, "×2" after it: 32 letters, two rows
  assert.equal(say(g, line, 'plain').rows, 2);
  assert.deepEqual(logView(g).filter((r) => r.text === line).map((r) => r.count), [2]);
  assert.ok(logView(g).every((r) => r.rows === undefined && r.blow === undefined));
});

test('every animal of thirteen letters or fewer: your blow and its answer, by name or "it", fit two rows', () => {
  const T = { body: TEXT.body.log, animals: TEXT.animals.log };
  const names = [...new Set([...Object.values(TEXT.animals.name), ...Object.values(TEXT.animals.noun ?? {})])].filter((n) => typeof n === 'string');
  let fits = 0;
  for (const name of names) {
    const rows = (a, b) => statusLines(a) + statusLines(b);
    // after your blow, "it"; after any other line, its name: either way, within two rows
    assert.ok(rows(T.body.youHit(name, 9), T.animals.itHits(9)) <= 2 || name.length > 13, name);
    assert.ok(rows(T.body.youMiss(name), T.animals.itMisses) <= 2 || name.length > 13, name);
    assert.ok(statusLines(T.animals.hits(name, 9)) <= 2 && statusLines(T.body.youHit(name, 9)) <= 2, name);
    if (name.length <= 13) fits++;
  }
  assert.ok(fits >= 40, `${fits} of ${names.length}`);
  // the toad, as he first had it: one row each
  assert.equal(statusLines(TEXT.body.log.youHitToad(2)) + statusLines(TEXT.animals.log.toadHits(1)), 2);
});

test('an answer right after your blow at the same one is "it"; after anything else, or at another, its name', () => {
  const g = acting(newGame({ seed: 3 }));
  markBlow(say(g, TEXT.body.log.youHit('fox', 2), 'plain'), 'a1');
  assert.equal(sayAnswer(g, 'a1', TEXT.animals.log.hits('fox', 1), TEXT.animals.log.itHits(1), 'bad', true).text, 'it hits you for 1');
  const h = acting(newGame({ seed: 3 }));
  markBlow(say(h, TEXT.body.log.youHit('fox', 2), 'plain'), 'a1');
  assert.equal(sayAnswer(h, 'a2', TEXT.animals.log.misses('dog'), TEXT.animals.log.itMisses, 'plain').text, 'the dog misses you');
  const k = acting(newGame({ seed: 3 }));
  say(k, TEXT.animals.log.thrown, 'bad');
  assert.equal(sayAnswer(k, 'a1', TEXT.animals.log.misses('fox'), TEXT.animals.log.itMisses, 'plain').text, 'the fox misses you');
});

test('a long name: its blow that hurts you is told in place of your blow; its miss goes unsaid; never over another line', () => {
  const long = 'bird of the branch';
  const g = acting(newGame({ seed: 3 }));
  markBlow(say(g, TEXT.body.log.youHit(long, 3), 'plain'), 'a1');
  assert.equal(g.said, 2);
  assert.equal(sayAnswer(g, 'a1', TEXT.animals.log.misses(long), TEXT.animals.log.itMisses, 'plain'), null, 'a miss: your blow stays');
  const line = sayAnswer(g, 'a1', TEXT.animals.log.hits(long, 2), TEXT.animals.log.itHits(2), 'bad', true);
  assert.equal(line.text, `the ${long} hits you for 2`);
  const now = g.log.filter((l) => l.actionId === g.fresh).map((l) => l.text);
  assert.deepEqual(now, [line.text]);
  assert.equal(g.fresh, line.id, 'the action begins where its lines begin');
  // another's blow at you, over your blow at the first
  const h = acting(newGame({ seed: 3 }));
  markBlow(say(h, TEXT.body.log.youHit(long, 3), 'plain'), 'a1');
  assert.equal(sayAnswer(h, 'a2', TEXT.animals.log.hits('inner beast', 2), null, 'bad', true).text, 'the inner beast hits you for 2');
  // never over a line that is not your blow
  const k = acting(newGame({ seed: 3 }));
  say(k, 'a line of the turn, two rows long, about something else entirely', 'plain');
  assert.equal(sayAnswer(k, 'a1', TEXT.animals.log.hits('fox', 2), TEXT.animals.log.itHits(2), 'bad', true), null);
});

test('room is made only within the action under way; the next line left becomes its first', () => {
  const g = newGame({ seed: 3 });
  acting(g);
  say(g, 'the last action said this', 'plain');
  const before = g.log.length;
  acting(g);
  // nothing said yet: a three-row line takes nothing of the action before
  makeRoom(g, 'w'.repeat(80));
  assert.equal(g.log.length, before);
  const first = say(g, 'first', 'plain');
  const second = say(g, 'second', 'plain');
  assert.equal(g.fresh, first.id);
  // a line that must be said lets the first go: the second is the action's first now
  g.log.splice(g.log.indexOf(second), 1);
  g.said = 1;
  say(g, 'second', 'plain');
  sayAnyway(g, 'y'.repeat(40), 'bad');
  const now = g.log.filter((l) => l.actionId === g.fresh);
  assert.deepEqual(now.map((l) => l.text), ['y'.repeat(40)]);
  assert.equal(g.fresh, now[0].id);
  assert.ok(!canSay(g, 'more'));
});

test('every answer "it" gives is one row (the toad\'s fight itself is in log.test.mjs)', () => {
  for (const n of [1, 2, 9]) assert.equal(statusLines(TEXT.animals.log.itHits(n)), 1);
  assert.equal(statusLines(TEXT.animals.log.itMisses), 1);
  assert.equal(statusLines(TEXT.lords.log.itHits(12)), 1);
});

test('fleas: a den passes the body\'s sickness, one record, "[you itch]" once a game; drowned, the den can pass them again', () => {
  const g = newGame({ seed: 4 });
  // level 2's dark hole: the thief's den at (1,5), with fleas in it
  const room = g.levels[2].rooms.find((r) => stockAt(r, 'fleas'));
  const den = stockAt(room, 'fleas');
  goToLevel(g, 2, room.id, den.x, den.y);
  room.animals = [];
  const wait = () => {
    g.hp = g.maxHp;
    if (g.body) g.body.belly = 2;
    act(g, { type: 'wait' });
  };
  for (let k = 0; k < 40 && !sickWith(g, g, 'fleas'); k++) wait();
  assert.ok(sickWith(g, g, 'fleas'), 'lousy: the body\'s sickness');
  assert.ok(!hasCondition(g, g, 'lousy'), 'no condition of its own beside it');
  assert.ok(!(g.sys.animals?.on ?? []).some((o) => o.kind === 'fleas'), 'no mark of the creatures\' beside it');
  assert.equal(g.log.filter((l) => l.text === TEXT.animals.log.itch).length, 1);
  cure(g, g, 'fleas'); // five turns in water drown them
  for (let k = 0; k < 60 && !sickWith(g, g, 'fleas'); k++) wait();
  assert.ok(sickWith(g, g, 'fleas'), 'caught again at the den');
  assert.equal(g.log.filter((l) => l.text === TEXT.animals.log.itch).length, 1, 'the itch is told once a game');
});
