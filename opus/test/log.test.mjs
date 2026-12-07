import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { putToad, openRoom, findSpot, plainFloor, logLines, saidSince, TOAD, toadIn } from './helpers.mjs';

// Down the level's stairs, from just inside them, with nothing said on the way (level 1's are in
// the tower, behind the golden door).
function downStairs(g) {
  const { place, x, y, side } = g.level.stairs.find((s) => s.way === 'down');
  const [dx, dy] = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }[side];
  [g.room, g.x, g.y] = [place, x - dx, y - dy];
  currentRoom(g).animals = [];
  return act(g, { type: 'move', dir: side });
}

// Down level 1's hole in the south-east room, onto the worm ground of level 2, in its grass.
function downHole(g) {
  [g.room, g.x, g.y] = [8, 2, 3];
  act(g, { type: 'move', dir: 'e' });
  return act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.hole.jump) });
}

function tough(g) {
  g.hp = g.maxHp = 100000;
  // a blade: a fist's blunt blow may stun the toad, which then makes no answer (part 08 E11)
  g.items.push({ key: 'dagger', at: 'hand', inHand: true });
}

test('consecutive matching esoteric arrivals share a row and keep both floor transitions', () => {
  const g = newGame({ edition: 'esoteric', seed: 7 });
  const start = view(g).log;
  // his opening is a screen of its own, so the log begins with where you land
  assert.deepEqual(start.map((l) => l.text), [TEXT.log.descend.dirt]);
  const events = downStairs(g);
  assert.equal(events.filter((e) => e.type === 'descend').length, 1);
  assert.equal(g.depth, 2);
  const v = view(g);
  assert.equal(v.log.length, 1);
  const arrival = v.log[0];
  assert.equal(arrival.text, TEXT.log.descend.dirt);
  assert.equal(arrival.count, 2);
  assert.equal(arrival.id, v.fresh);
  assert.equal(arrival.actionId, arrival.id);
  assert.deepEqual(g.log.filter((l) => l.arrival).map((l) => l.text), Array(2).fill(arrival.text));
  assert.deepEqual(view(g).log, v.log);
});

// Since December 5 the grass is inspected once ("make sure extraneous abilities aren't shown"),
// so holding on it, which can repeat, is what repeats here.
test('holding on grass counts consecutive repeats and starts over after another message', () => {
  const g = newGame({ edition: 'esoteric', seed: 7 });
  [g.x, g.y] = [1, 1];
  const look = () => act(g, { type: 'observe', x: 2, y: 2 });
  look();
  const grass = g.log.at(-1).text;
  const grassRows = () => view(g).log.filter((line) => line.text === grass);
  assert.deepEqual(grassRows().map((line) => line.count), [undefined]);
  for (let count = 2; count <= 11; count++) {
    look();
    const rows = grassRows();
    assert.deepEqual(rows.map((line) => line.count), [count]);
    assert.equal(rows[0].id, g.fresh);
  }
  assert.equal(g.log.filter((line) => line.text === grass).length, 11);
  assert.equal(TEXT.repeated(grass, 9), `${grass} ×9`);
  assert.equal(TEXT.repeated(grass, 10), `${grass} ×?`);
  assert.equal(TEXT.repeated(grass, 11), `${grass} ×?`);

  act(g, { type: 'observe', x: g.x, y: g.y });
  look();
  assert.deepEqual(grassRows().map((line) => line.count), [11, undefined]);
  look();
  assert.deepEqual(grassRows().map((line) => line.count), [11, 2]);
});

test('different arrivals and arrivals separated by another message keep their own rows', () => {
  // dirt, then grass: down the hole onto level 2's worm ground (a seed that lands unhurt, so the
  // grass's line has room)
  let different = 0;
  for (let seed = 1; seed <= 40 && !different; seed++) {
    const g = newGame({ edition: 'esoteric', seed });
    downHole(g);
    assert.equal(g.depth, 2);
    if (Object.keys(g.body.injuries).length) continue;
    const rows = view(g).log.filter((l) => l.arrival);
    assert.deepEqual(rows.map((l) => l.text), [TEXT.log.descend.dirt, TEXT.log.descend.grass]);
    assert.ok(rows.every((l) => l.count === undefined));
    different++;
  }
  // dirt and dirt, with a message between: observing yourself
  const g = newGame({ edition: 'esoteric', seed: 3 });
  act(g, { type: 'observe', x: g.x, y: g.y });
  downStairs(g);
  const rows = view(g).log.filter((l) => l.arrival);
  assert.deepEqual(rows.map((l) => l.text), [TEXT.log.descend.dirt, TEXT.log.descend.dirt]);
  assert.ok(rows.every((l) => l.count === undefined));
  assert.ok(different);
});

test('a new game: the descend line, which is the status; one line on each descend', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const g = newGame({ seed });
    tough(g);
    let v = view(g);
    assert.deepEqual(v.log.map((l) => l.text), [TEXT.log.descend.dirt], 'you land on the dirt under the chamber\'s hole');
    assert.equal(v.fresh, v.log[0].id, 'what you arrive in is the status');
    for (let k = 0; k < 3; k++) {
      const from = g.nextLogId;
      downStairs(g);
      v = view(g);
      assert.deepEqual(saidSince(g, from), [TEXT.log.descend.dirt]);
      assert.equal(v.fresh, from);
    }
    assert.equal(g.depth, 4);
  }
  // in grass, his line for it
  for (let seed = 1; seed <= 40; seed++) {
    const g = newGame({ seed });
    const from = g.nextLogId;
    downHole(g);
    if (Object.keys(g.body.injuries).length) {
      // hurt, and no room for both: the hurt alone
      assert.equal(saidSince(g, from).length, 1);
      continue;
    }
    assert.deepEqual(saidSince(g, from), [TEXT.log.descend.grass]);
    return;
  }
  assert.fail('no unhurt landing in 40 seeds');
});

test('fresh moves only when something is said', () => {
  const g = newGame({ seed: 41 });
  const start = view(g).fresh;
  act(g, { type: 'wait' }); //           time passes, nothing said
  act(g, { type: 'menu', id: 'psy' }); // nothing said
  act(g, { type: 'back' });
  assert.equal(view(g).fresh, start);
  const from = g.nextLogId;
  act(g, { type: 'observe', x: g.x, y: g.y }); // looking at yourself says a line
  assert.equal(view(g).fresh, from);
  assert.ok(g.log.some((l) => l.id === from));
});

test('a fight: your strike, then the toad answer, in order, with damage numbers', () => {
  const g = newGame({ seed: 42 });
  tough(g);
  const at = findSpot(g, (x, y, r) => plainFloor(r, x, y) && plainFloor(r, x + 1, y));
  [g.x, g.y] = at;
  const toad = putToad(g, at[0] + 1, at[1], true);
  toad.hp = 1000;
  // Into it asleep: its song. Its attack! is a sure hit.
  const attack = () => {
    act(g, { type: 'move', dir: 'e' });
    const i = view(g).event.options.findIndex((o) => o.label === TEXT.animals.toad.attack);
    return act(g, { type: 'choose', index: i });
  };
  const from = g.nextLogId;
  attack();
  const texts = saidSince(g, from);
  assert.equal(texts.length, 2);
  assert.deepEqual(view(g).log.slice(-2).map((l) => l.actionId), [from, from]);
  // the toad's answer right after your blow calls it "it", so the two fit two rows (the polish of the log)
  assert.equal(texts[0], `you hit the toad for ${1000 - toad.hp}`);
  assert.ok([`it hits you for ${TOAD().blow.much}`, TEXT.animals.log.itMisses].includes(texts[1]), texts[1]);
  assert.equal(view(g).fresh, from);

  // Then a kill: the strike and the death, and no answer.
  toad.hp = 1;
  toad.asleep = true;
  const k = g.nextLogId;
  const ev = attack();
  const dmg = ev.find((e) => e.type === 'attack').dmg;
  assert.deepEqual(saidSince(g, k), [TEXT.body.log.youHitToad(dmg), TEXT.animals.log.toadDies]);
  assert.equal(currentRoom(g).corpses.length, 1);
  assert.equal(toadIn(currentRoom(g)), null);
});

test('the blow that kills you says only that you die, so a fight never says three lines', () => {
  let died = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const g = newGame({ seed });
    const at = findSpot(g, (x, y, r) => plainFloor(r, x, y) && plainFloor(r, x + 1, y));
    [g.x, g.y] = at;
    const toad = putToad(g, at[0] + 1, at[1], false);
    toad.hp = 1000;
    for (let k = 0; k < 50; k++) {
      const from = g.nextLogId;
      const ev = act(g, { type: 'move', dir: 'e' }); // strike it; it answers
      const texts = saidSince(g, from);
      assert.ok(texts.length <= CONFIG.saysAtMost, texts.join(' | '));
      if (ev.some((e) => e.type === 'death')) {
        died++;
        // you die, and you wake (the polish of the log: the waking is said with the death)
        assert.deepEqual(texts.slice(-2), [TEXT.body.log.youDie, TEXT.body.log.woke]);
        const strikes = [TEXT.animals.log.toadHits(TOAD().blow.much), TEXT.animals.log.itHits(TOAD().blow.much)];
        assert.ok(!texts.some((t) => strikes.includes(t)), 'no strike line with the death');
        break;
      }
    }
  }
  assert.ok(died > 0);
});

// Every string the log can be given, with stand-in values for the ones that take any.
function statuses() {
  const out = [];
  const add = (v) => {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach(add);
    else if (typeof v === 'function') {
      // a damage number, or the longest name a thing has
      const names = Object.values(TEXT.items.thing);
      const longest = names.reduce((a, b) => (b.length > a.length ? b : a));
      out.push(v(99), v(longest));
    } else if (v && typeof v === 'object') Object.values(v).forEach(add);
  };
  add(TEXT.log);
  for (const system of ['items', 'body', 'animals', 'life']) add(TEXT[system].log);
  add(TEXT.observe);
  // (a thing's description, TEXT.items.slot, is on its page, never in the log: design principle 18)
  add(TEXT.life.inspect);
  add(TEXT.body.affliction);
  // a readout, the longest it can be: a modified name, a doing, a ground
  const r = TEXT.readout;
  for (const ground of Object.values(r.ground)) add(r.line([r.modified(r.modifier.weakened, r.modified(r.modifier.wounded, TEXT.animals.who.toad)), r.doing.hostile, ground]));
  return out;
}

test('no status runs past two lines of the log', () => {
  const all = statuses();
  assert.ok(all.length > 30);
  for (const text of all) assert.ok(logLines(text) <= 2, `${logLines(text)} lines: ${text}`);
  // The long texts are only ever on a page.
  assert.ok(logLines(TEXT.animals.toad.opening[0]) > 2);
  assert.ok(!all.includes(TEXT.animals.toad.opening[0]));
});

test('logLines wraps as the page does', () => {
  // 31 of Crooked Hand's letters a row, measured on his phone and on a computer (the polish of the log)
  assert.equal(CONFIG.logWidth, 31);
  assert.equal(logLines('a'.repeat(31)), 1);
  assert.equal(logLines('a'.repeat(32)), 2);
  assert.equal(logLines('you descend and find yourself in low, soft grass'), 2);
  assert.equal(logLines('the worms look normal, but you cannot help but imagine them as limbless people'), 3);
  assert.equal(logLines('aaaa bbbb', 4), 2);
  assert.equal(logLines('aaaa bbbb cc', 7), 2);
});
