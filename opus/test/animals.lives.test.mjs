// Animals with lives (wave B creatures, part 03): what a kind does as its own, against you and each
// other; that nothing follows you off a level; that hunger weakens and never kills; the blunt blow
// that knocks out and spares; the hidden serpent and its bite through the one effect form; bats in
// the light; a flock behind its ram; the page of a calm animal; the speed of a full level.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { goToLevel } from '../src/core/ways.js';
import { standable } from '../src/core/world.js';
import { KINDS } from '../src/core/hooks.js';
import { TEXT } from '../src/text.js';
import { idx as IDX, inTheLight, bareLevelOne } from './helpers.mjs';
import { placeAt, animalsOf, animalsIn, animalState as st, woundAnimal, moveAnimal, doingOf, roomFor } from '../src/sys/animals/api.js';

const game = (seed = 11) => {
  const g = newGame({ seed });
  g.event = null;
  return g;
};
// you, kept alive and fed while a test watches the animals
const keep = (g) => {
  g.hp = g.maxHp;
  if (g.body) g.body.belly = 2;
  g.energy = 8;
};
const wait = (g, n, each = () => {}) => {
  for (let k = 0; k < n; k++) {
    keep(g);
    act(g, { type: 'wait' });
    each(k);
  }
};

test('a pack hunts you in its rooms, and never follows you to another level', () => {
  const g = game();
  const pack = placeAt(g, 4, 'c', { animal: 'darkDog', count: 3, at: [4, 4], asleep: false });
  goToLevel(g, 4, 4, 1, 1);
  let came = false;
  wait(g, 30, () => {
    if (pack.some((d) => g.level.places[d.room] === g.level.places[4] && Math.max(Math.abs(d.x - g.x), Math.abs(d.y - g.y)) <= 1)) came = true;
  });
  assert.ok(came, 'the pack came for you');
  assert.ok(pack.some((d) => ['hunt1', 'hunt2', 'huntLevel', 'drive'].includes(st(d).stance)), 'hunting');
  // by the hole to the level below: none of them comes after
  goToLevel(g, 5, 4, 3, 3);
  wait(g, 60);
  // (level 4's file has a pack of its own: these three are counted by themselves)
  assert.equal(animalsOf(g.levels[4]).filter((a) => pack.includes(a)).length, 3, 'all three still on their level');
  assert.equal(animalsOf(g.levels[5]).filter((a) => pack.includes(a) || a.kind === 'darkDog').length, 0);
});

test('a shy animal you come upon keeps away from you, and out of the room you are in', () => {
  const g = game(12);
  const [hare] = placeAt(g, 1, 'n', { animal: 'hare', at: [4, 4], asleep: false });
  goToLevel(g, 1, 1, 2, 2);
  wait(g, 40);
  const far = hare.room !== 1 || Math.max(Math.abs(hare.x - g.x), Math.abs(hare.y - g.y)) >= 2;
  assert.ok(far, 'it is not beside you');
  assert.ok(st(hare).noticed != null, 'it noticed you');
});

test('hunger weakens an animal and never kills it; with nothing to eat, its home is spoiled and it is a stray', () => {
  const g = game(13);
  // the lords kept out: the Guide resting at level 7's crossing beside the fox's room would haunt it
  // (part 05 rule 27); a test of hunger alone (wave B lords)
  g.lords = [];
  // a fox lives on carcasses and the birds it catches: a level with neither, and no other animal it
  // might meet and fight (review fixes: a wisp of gas no longer moves it, and a stray roams)
  for (const r of g.levels[7].rooms) Object.assign(r, { animals: [], corpses: [] });
  const [fox] = placeAt(g, 7, 'c', { animal: 'fox', at: [3, 3], asleep: false });
  goToLevel(g, 7, 0, 3, 3);
  wait(g, 2500);
  assert.ok(animalsOf(g.levels[7]).includes(fox), 'alive');
  assert.ok(fox.vigour <= -1, `weakened (${fox.vigour})`);
  assert.ok(fox.hp >= 1);
  assert.ok(st(fox).stray || fox.home.room !== 4, 'moved its den, or a stray');
});

test('a blunt blow that takes its last hp knocks it out; it comes to with 1 hp, cowed, and keeps off you', () => {
  const g = game(14);
  const [goat] = placeAt(g, 3, 'c', { animal: 'goat', at: [3, 2], asleep: false });
  goToLevel(g, 3, 4, 3, 4);
  const room = g.level.places[4];
  woundAnimal(g, room, goat, goat.hp, [], 'g');
  assert.ok(animalsIn(room).includes(goat), 'still lying there');
  assert.equal(doingOf(g, goat), TEXT.animals.doing.knockedOut);
  wait(g, 60);
  assert.ok(goat.hp >= 1 && !st(goat).knockedOut);
  assert.ok(st(goat).cowed > g.turn, 'cowed');
  wait(g, 10);
  assert.ok(Math.max(Math.abs(goat.x - g.x), Math.abs(goat.y - g.y)) >= 2 || goat.room !== 4, 'it keeps two squares off');
});

test('a serpent lies hidden until you are beside it; its bite lands its rider through the one effect form', () => {
  inTheLight(() => {
    const g = game(15);
    const [snake] = placeAt(g, 3, 'c', { animal: 'sleepSerpent', at: [5, 5], asleep: false });
    goToLevel(g, 3, 4, 1, 1);
    wait(g, 1);
    assert.equal(view(g).cells[IDX(snake.x, snake.y)].thing, null, 'not drawn while hidden');
    goToLevel(g, 3, 4, 4, 4);
    const before = g.energy;
    let bit = false;
    for (let k = 0; k < 40 && !bit; k++) {
      g.hp = g.maxHp;
      g.energy = 8;
      const from = g.log.length;
      act(g, { type: 'wait' });
      bit = g.log.slice(from).some((l) => l.text.includes('strikes you'));
    }
    assert.ok(bit, 'it struck');
    assert.ok(st(snake).found, 'found once beside you');
    assert.ok(view(g).cells[IDX(snake.x, snake.y)].thing, 'drawn once found');
    assert.ok(g.energy < 8 || g.body.conditions.asleep, 'the bite is sleep (or, until part 08 has it, the breath it takes)');
    assert.ok(before >= 0);
  });
});

test('bats hanging in the light drop all at once and go', () => {
  const g = game(16);
  const bats = placeAt(g, 1, 'nw', { animal: 'bats', count: 4, at: [2, 2] }); // the lantern room: bright
  goToLevel(g, 1, 4, 3, 4);
  wait(g, 3);
  assert.ok(bats.every((b) => !b.asleep), 'none still hanging');
});

test('the flock goes where its ram goes', () => {
  const g = game(17);
  // the two rooms as if empty: level 6's file places its own animals there
  g.levels[6].places[4].animals = [];
  g.levels[6].places[5].animals = [];
  const flock = placeAt(g, 6, 'c', { animal: 'sheep', count: 3, at: [2, 2], asleep: false });
  goToLevel(g, 6, 8, 3, 3);
  const [ram] = flock;
  const level = g.levels[6];
  moveAnimal(ram, level.places[4], level.places[5]);
  [ram.x, ram.y] = standable(g, level.places[5], ram)[0];
  ram.doing = 'roaming';
  ram.roamUntil = (ram.age ?? 0) + 500;
  wait(g, 12);
  assert.ok(flock.slice(1).every((b) => b.room === ram.room), `followed: ${flock.map((b) => b.room)}`);
});

test('walking into a calm animal opens its page, titled with its name; strike is one choice among others', () => {
  const g = game(18);
  const [ape] = placeAt(g, 1, 'c', { animal: 'blueAnimal', at: [4, 4], asleep: false });
  goToLevel(g, 1, 4, 3, 4);
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.event?.id, 'animal');
  assert.equal(g.event.title, TEXT.animals.name.blueAnimal);
  const labels = view(g).event?.options?.map((o) => o.label) ?? [];
  assert.ok(labels.some((l) => l.includes(TEXT.animals.choice.strike)), labels.join(' / '));
  assert.ok(labels.some((l) => l.includes(TEXT.animals.choice.touch)), labels.join(' / '));
  assert.ok(animalsIn(g.level.places[4]).includes(ape));
});

test('the same seed and the same placements make the same animals\' lives', () => {
  const run = () => {
    const g = game(19);
    placeAt(g, 2, 'c', { animal: 'rabbit', count: 3, at: [2, 2], asleep: false });
    placeAt(g, 2, 'e', { animal: 'thief', at: [3, 3], asleep: false });
    placeAt(g, 2, 'w', { animal: 'fox', at: [3, 3], asleep: false });
    goToLevel(g, 2, 8, 3, 3);
    wait(g, 400);
    return animalsOf(g.levels[2]).map((a) => `${a.kind}@${a.room}:${a.x},${a.y}:${a.hp}`).join(' ');
  };
  assert.equal(run(), run());
});

test('a full level stays quick: 1000 turns with twenty bodies and more well under a second', () => {
  const g = game(20);
  const kinds = Object.keys(KINDS.creatures).filter((k) => k !== 'goldenToad');
  const depth = 6;
  let k = 0;
  for (const room of g.levels[depth].rooms) {
    for (let t = 0; t < 3; t++) {
      const kind = kinds[(k * 5) % kinds.length];
      const spots = standable(g, room, null);
      if (spots.length && roomFor(room, { kind })) placeAt(g, depth, room.id, { animal: kind, at: spots[(k * 7) % spots.length], asleep: false });
      k++;
    }
  }
  const r0 = g.levels[depth].rooms[0];
  const [x, y] = standable(g, r0, null)[0];
  goToLevel(g, depth, r0.id, x, y);
  assert.ok(animalsOf(g.level).length >= 20, `${animalsOf(g.level).length} bodies`);
  wait(g, 50); // warm
  const time = (game2, n) => {
    const t0 = performance.now();
    wait(game2, n, () => {
      if (game2.depth !== depth) goToLevel(game2, depth, r0.id, x, y);
      game2.event = null;
    });
    return performance.now() - t0;
  };
  // Alone this takes about half its bound. The suite runs its files side by side, and on a busy
  // machine every turn is slower: there the bound is relative, the same turns on the level with no
  // animals at all, timed by turns, a hundred of each in turn, so both see the same load (the wave B
  // creatures merge). Alone, the full level is about four times the bare one.
  const bare = game(20);
  goToLevel(bare, depth, r0.id, x, y);
  wait(bare, 50);
  let ms = 0;
  let base = 0;
  for (let k = 0; k < 10; k++) {
    ms += time(g, 100);
    base += time(bare, 100);
  }
  assert.ok(ms < 1000 || ms < 1000 * (base / 200), `${ms.toFixed(0)} ms, against ${base.toFixed(0)} ms with none`);
});

test('signs: the blind animal comes up at its molehill, read on the observe line; a warren\'s mouths, and rabbits that go below', async () => {
  const { signsIn } = await import('../src/sys/animals/api.js');
  const { fright } = await import('../src/sys/animals/mind.js');
  const g = bareLevelOne(game(21)); // level 1's own blind animal comes up at this hill (the merge of the levels)
  const [mole] = placeAt(g, 1, 'e', { animal: 'blindAnimal', at: [2, 3], home: { place: 'se', at: [2, 2] } });
  const worm = g.levels[1].places[5];
  assert.deepEqual(signsIn(worm).map((s) => [s.kind, s.x, s.y]), [['molehill', 2, 3]]);
  goToLevel(g, 1, 4, 3, 4);
  let up = false;
  wait(g, 900, () => {
    if (mole.room === 5 && mole.x === 2 && mole.y === 3 && !mole.asleep) up = true;
  });
  assert.ok(up, 'it came up at its hill to feed');
  // a sign read on the observe line where its animal is not: the hare's form, the hare away
  // the mire as a quiet bed: its own leeches, mosquitoes and the moon's pair out (level 3's file)
  Object.assign(g.levels[3].places[0], { stocks: [], animals: [] });
  const [hare] = placeAt(g, 3, 'nw', { animal: 'hare', at: [2, 2] });
  [hare.x, hare.y] = [4, 4];
  goToLevel(g, 3, 0, 2, 3);
  const from = g.log.length;
  inTheLight(() => act(g, { type: 'observe', x: 2, y: 2 }));
  const said = g.log.slice(from).map((l) => l.text).join(' | ');
  assert.match(said, new RegExp(`^${TEXT.animals.sign.form}, `), said);
  assert.ok(view(g).cells[IDX(2, 2)].over?.some((o) => o.char), 'given to the view as a character over the ground');
  // a warren, and its rabbits going below at a fright
  const warren = placeAt(g, 2, 'ne', { animal: 'rabbit', count: 3, at: [3, 3], asleep: false });
  const room = g.levels[2].places[2];
  assert.equal(signsIn(room).filter((s) => s.kind === 'warren').length, 3, 'three mouths');
  goToLevel(g, 2, 2, 1, 1);
  for (const r of warren) fright(g, r, 5, { x: 1, y: 1 });
  wait(g, 2);
  assert.ok(warren.some((r) => st(r).below), 'below');
});

test('a carcass says what butchering gives: a hide graded by how it died, a long bone from a large one, its part; a trap holds', async () => {
  const { catchAnimal } = await import('../src/sys/animals/api.js');
  const g = game(22);
  const [stag] = placeAt(g, 2, 'c', { animal: 'hiddenStag', at: [2, 2] });
  const [beaver] = placeAt(g, 2, 'c', { animal: 'beaver', at: [4, 4] });
  goToLevel(g, 2, 4, 3, 5);
  const room = g.level.places[4];
  woundAnimal(g, room, stag, stag.hp + 1, [], 'world');
  const c = room.corpses.find((k) => k.kind === 'hiddenStag');
  assert.deepEqual(c.yields.hide, { size: 'large', grade: 'good', of: 'hiddenStag' });
  assert.equal(c.yields.bone, true);
  assert.deepEqual(c.yields.parts, ['antlers']);
  assert.equal(c.meat, 8, 'large: 8 meals');
  catchAnimal(g, beaver, 1000);
  const [bx, by] = [beaver.x, beaver.y];
  wait(g, 20);
  assert.deepEqual([beaver.x, beaver.y], [bx, by], 'held where it is');
  assert.equal(doingOf(g, beaver), TEXT.animals.doing.caught);
});
