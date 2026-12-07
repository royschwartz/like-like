// The toad's life in the main game (December 2): "program in the ability for entities like
// the toad to wander between rooms. though the toad should have a home area. the purplish
// grass. it eats worms there. if that ground is affected it will change, grow weaken etc."
// The rules and numbers are Claude's, provisional (the golden toad's `day` in KINDS.creatures,
// its worms a stock of its room).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom, mayStand } from '../src/game.js';
import { terrainGrid } from '../src/grid.js';
import { makeRng } from '../src/rng.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { arrivalCells, terrainKind } from '../src/core/world.js';
import { animalsIn } from '../src/sys/animals/api.js';
import { inTheLight, randomAction, TOP_FLOOR, TOAD, toadIn, toadOn, bareLevelOne } from './helpers.mjs';

const SIZE = 7;
const HOME = 5; // the toad's room on level 1: the worm ground, east of where you land (4)
const FIRST = 4;
const L = TOAD().day;

// level 1 as these tests were written on: the golden toad alone at its worms (December 7)
const game = (seed = 7) => bareLevelOne(newGame({ edition: 'esoteric', seed }));
const home = (g) => g.level.places[HOME];
const toadOf = (g) => toadOn(g);
const roomOf = (g) => g.level.rooms.find((r) => toadIn(r)) ?? null;
const worms = (room) => room.stocks.find((s) => s.kind === 'worms');
const wait = (g, n = 1) => {
  for (let k = 0; k < n; k++) act(g, { type: 'wait' });
};
const said = (g, from) => g.log.filter((l) => l.id >= from).map((l) => l.text);

// A number changed for one test: the toad's day ('life'), or the grass's coming back.
function withConfig(group, changes, fn) {
  const target = { life: L, grass: CONFIG.life.grass }[group] ?? CONFIG[group];
  const before = { ...target, foods: target.foods?.slice() };
  Object.assign(target, changes);
  try {
    return fn();
  } finally {
    Object.assign(target, before);
    if (!before.foods) delete target.foods;
  }
}
// Its grass left out of what it eats (December 3: "so toad may eat grass"): worms only.
const NO_GRASS = { foods: ['wormsLying', 'worms'] };
// The worms under its grass never coming back while a test runs.
const noRegrow = (g) => {
  worms(home(g)).every = 1e9;
};

// Grass squares of a room the toad could stand on.
function grassOf(g, room) {
  const out = [];
  room.t.forEach((c, i) => {
    const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
    if (c === 'grass' && mayStand(g, room, x, y, toadIn(room) ?? toadOn(g))) out.push([x, y]);
  });
  return out;
}

// Is the toad where an animal may be: open ground, never a gap, the square just inside one,
// or yours?
function legal(g) {
  const room = roomOf(g);
  if (!room) return true;
  const t = toadIn(room);
  // open ground an animal may stand on: dirt and grass, and wave A environment's grounds (reeds,
  // shallow water, sand...)
  const k = terrainKind(room.t[t.y * SIZE + t.x]);
  if (!(k.creature ?? k.walk) || k.passage || k.bump) return false;
  if (arrivalCells(room).some(([x, y]) => x === t.x && y === t.y)) return false;
  return !(room === currentRoom(g) && t.x === g.x && t.y === g.y);
}

// A game; every seed has the same worm ground, with grass to spare.
function grassy(n) {
  const g = game(1);
  assert.ok(grassOf(g, home(g)).length >= n);
  return g;
}

// Make it hungry now, and wait out its meal: until it is roaming again. Returns the toad.
function meal(g) {
  const toad = toadOf(g);
  if (toad.age === undefined) wait(g);
  toad.hungryAt = toad.age;
  for (let k = 0; k < 400 && !(toad.doing === 'roaming' && toad.ate === 0 && toad.hungryAt > toad.age); k++) wait(g);
  assert.equal(toad.doing, 'roaming', 'its meal is over');
  return toad;
}

test('level 1’s toad has a home, and worms under its purplish grass', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const g = game(seed);
    const room = home(g);
    const toad = toadIn(room);
    assert.equal(room.grass, 'purple');
    assert.equal(toad.home.room, HOME);
    assert.deepEqual(toad.home, { room: HOME, x: toad.x, y: toad.y });
    assert.deepEqual(worms(room), { kind: 'worms', on: 'grass', now: 4, holds: 4, every: 60, since: 0 });
    assert.ok(grassOf(g, room).length > 0, `seed ${seed}: grass it can stand on`);
    assert.ok(g.level.rooms.every((r) => r.id === HOME || !worms(r)), 'only its grass keeps count of its worms');
  }
});

test('hungry, it wakes by itself, eats its fill in its grass, roams and goes home to sleep, and leaves you alone', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const g = game(seed);
    const toad = toadOf(g);
    const room = home(g);
    let wokeAt = null;
    let ate = 0;
    let sleptAgain = null;
    for (let turn = 1; turn <= 500 && sleptAgain === null; turn++) {
      wait(g);
      assert.equal(g.hp, g.maxHp, `seed ${seed}: it never strikes you`);
      assert.ok(legal(g), `seed ${seed}, turn ${turn}: on a square it may be on`);
      assert.equal(g.level.rooms.filter((r) => toadIn(r)).length, 1, 'in one room at a time');
      if (wokeAt === null && !toad.asleep) {
        wokeAt = turn;
        assert.ok(toad.calm, 'awake by itself, it is calm');
        assert.equal(toad.doing, 'feeding');
      }
      if (toad.eating) {
        ate++;
        assert.equal(roomOf(g), room, 'it eats at home');
        assert.equal(room.t[toad.y * SIZE + toad.x], 'grass', 'in its grass');
      }
      if (wokeAt !== null && toad.asleep) sleptAgain = turn;
    }
    assert.ok(wokeAt >= L.firstHunger[0] && wokeAt <= L.firstHunger[1], `seed ${seed}: woke at ${wokeAt}`);
    assert.equal(ate, L.fill, `seed ${seed}: its fill from the ground, no more`);
    assert.equal(toad.vigour, 0, 'a usual meal leaves it as it was');
    assert.equal(toad.hp, TOAD().hp);
    assert.ok(sleptAgain !== null, `seed ${seed}: asleep again`);
    assert.ok(sleptAgain - wokeAt >= L.roam[0], 'after its walk');
    assert.equal(roomOf(g), room, 'at home');
    assert.deepEqual([toad.x, toad.y], [toad.home.x, toad.home.y], 'where it sleeps');
    assert.ok(toad.hungryAt > toad.age + L.hungryEvery[0] - L.roam[1] - L.lost, 'and not hungry again for a long time');
  }
});

test('the worms it eats come back, one at a time, up to what the ground holds', () => {
  const g = game(3);
  const room = home(g);
  const toad = meal(g);
  const W = worms(room);
  assert.equal(W.now, W.holds - L.fill);
  toad.hungryAt = Infinity;
  wait(g, W.every);
  assert.equal(W.now, W.holds - L.fill + 1);
  wait(g, W.every * 5);
  assert.equal(W.now, W.holds, 'never more than its ground holds');
});

test('it wanders into the room beside its own and comes back, and never farther than its range', () => {
  const visited = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const g = game(seed);
    [g.x, g.y] = [1, 1]; // out of the way, in the grass of the room you land in
    for (let turn = 0; turn < 1200; turn++) {
      wait(g);
      visited.add(roomOf(g).id);
      assert.ok(legal(g));
    }
  }
  assert.ok(visited.has(HOME) && visited.has(FIRST), 'it went into the room you land in in some game');
  assert.ok(!visited.has(2), 'never through the golden door into the tower');
  assert.ok(![1, 3, 7].some((r) => visited.has(r)), 'the rooms past the one you land in are two from its own: out of range');

  // with a longer range it goes on through the room you land in into the ones beyond
  withConfig('life', { range: 2, away: 0.9, roam: [300, 300] }, () => {
    const far = new Set();
    for (let seed = 1; seed <= 12; seed++) {
      const g = game(seed);
      [g.x, g.y] = [1, 1];
      for (let turn = 0; turn < 1200; turn++) {
        wait(g);
        far.add(roomOf(g).id);
        assert.ok(legal(g));
      }
      const toad = toadOf(g);
      // and still finds its way home through two rooms to eat and to sleep
      toad.hungryAt = toad.age;
      for (let turn = 0; turn < 300 && !toad.eating; turn++) wait(g);
      assert.equal(roomOf(g).id, HOME, `seed ${seed}: home to eat`);
    }
    assert.ok([1, 3, 7].some((r) => far.has(r)), 'into a room beyond');
    assert.ok(!far.has(2), 'and never through the golden door');
  });
});

test('standing just inside a gap, you are in its way; step aside and it goes through', () => {
  withConfig('life', { stroll: 1 }, () => {
    const g = game(5);
    const toad = toadOf(g);
    const room = home(g);
    g.room = HOME;
    [g.x, g.y] = terrainGrid(room.t).arrivals.w; // just inside its room's gap to the room you land in
    Object.assign(toad, { asleep: false, calm: true, doing: 'roaming', age: 1, hungryAt: Infinity, roamUntil: Infinity });
    // the thorns to the south out of its way, so the west gap is its one way out
    room.nb.s = null;
    for (let turn = 0; turn < 60; turn++) {
      toad.goal = { room: FIRST, x: 3, y: 3 };
      wait(g);
      assert.equal(roomOf(g), room, 'it cannot get past you');
      assert.equal(g.hp, g.maxHp);
    }
    // from the other end too: just inside the room you land in
    g.room = FIRST;
    [g.x, g.y] = terrainGrid(g.level.places[FIRST].t).arrivals.e;
    for (let turn = 0; turn < 60; turn++) {
      toad.goal = { room: FIRST, x: 3, y: 3 };
      wait(g);
      assert.equal(roomOf(g), room);
    }
    [g.x, g.y] = [1, 1];
    let crossed = false;
    for (let turn = 0; turn < 30 && !crossed; turn++) {
      toad.goal = { room: FIRST, x: 3, y: 3 };
      wait(g);
      crossed = roomOf(g).id === FIRST;
    }
    assert.ok(crossed, 'with the gap clear it comes through');
    assert.ok(legal(g));
    assert.equal(toadIn(room), null);
    assert.equal(toad.room, FIRST);
  });
});

test('kept from its grass, it waits, then gives the meal up and goes hungry', () => {
  // its den walled in but for one square of dirt, and you on it
  const g = game(3);
  const room = home(g);
  const toad = toadOf(g);
  g.room = HOME;
  assert.deepEqual([toad.x, toad.y], [5, 5]);
  room.t[4 * SIZE + 4] = 'wall';
  room.t[5 * SIZE + 4] = 'wall';
  room.t[4 * SIZE + 5] = 'floor';
  [g.x, g.y] = [5, 4];
  wait(g);
  toad.hungryAt = toad.age;
  wait(g, L.lost - 1);
  assert.equal(toad.doing, 'feeding', 'still trying');
  assert.equal(toad.vigour ?? 0, 0);
  wait(g, 12);
  assert.equal(toad.doing, 'roaming', 'it gives up');
  assert.equal(toad.vigour, -1, 'and has gone hungry');
  assert.equal(worms(room).now, worms(room).holds, 'the worms still in the ground');
  assert.equal(g.hp, g.maxHp, 'it never turns on you for it');
});

test('with its worms gone and no grass to eat it goes hungry and weakens, a step a meal, and never dies of it; fed again, it comes back', () => inTheLight(() => {
  withConfig('life', NO_GRASS, () => {
    const g = game(9);
    const room = home(g);
    const toad = toadOf(g);
    noRegrow(g);
    g.room = HOME;
    [g.x, g.y] = terrainGrid(room.t).arrivals.w;
    worms(room).now = 0;
    meal(g);
    assert.equal(toad.vigour, -1);
    assert.equal(toad.hp, TOAD().hp - L.hp);
    toad.doing = 'homing'; // straight home to sleep, to be looked at
    toad.homingSince = toad.age;
    toad.hungryAt = Infinity;
    for (let turn = 0; turn < 80 && !toad.asleep; turn++) wait(g);
    act(g, { type: 'observe', x: toad.x, y: toad.y });
    assert.equal(g.log.at(-1).text, 'weakened toad, sleeping, dirt');
    toad.hp -= 1;
    act(g, { type: 'observe', x: toad.x, y: toad.y });
    assert.equal(g.log.at(-1).text, 'wounded weakened toad, sleeping, dirt');
    toad.hp += 1;

    meal(g);
    assert.equal(toad.vigour, -2);
    assert.equal(toad.hp, TOAD().hp - 2 * L.hp);
    meal(g);
    assert.equal(toad.vigour, -L.steps, 'no weaker than that');
    assert.equal(toad.hp, TOAD().hp - L.steps * L.hp);

    // one helping is still less than its fill
    worms(room).now = L.fill - 1;
    meal(g);
    assert.equal(toad.vigour, -L.steps);
    assert.equal(worms(room).now, 0, 'it ate what there was');

    // its fill again: a step back each meal, and no further than it began
    for (const now of [-1, 0, 0]) {
      worms(room).now = worms(room).holds;
      meal(g);
      assert.equal(toad.vigour, now);
      assert.equal(toad.hp, TOAD().hp + now * L.hp);
    }

    // "creatures starving should just become weakened, not die" (December 3): wounded to its
    // last hp and starved meal after meal, it is still there
    toad.hp = 1;
    for (let k = 0; k < 6; k++) {
      worms(room).now = 0;
      meal(g);
      assert.ok(toad.hp >= 1 && roomOf(g), 'weakened, never dead of hunger');
    }
    assert.equal(toad.vigour, -L.steps);
  });
}));

test('worms left lying on its grass are a feast: it eats them where they lie, and grows', () => inTheLight(() => withConfig('life', NO_GRASS, () => {
  const g = game(4);
  const room = home(g);
  const toad = toadOf(g);
  g.room = HOME;
  [g.x, g.y] = terrainGrid(room.t).arrivals.w;
  const [gx, gy] = grassOf(g, room)[0];
  const lay = (n, x = gx, y = gy) => {
    for (let k = 0; k < n; k++) room.loose.push({ key: 'worms', x, y });
  };
  const lying = () => room.loose.filter((it) => it.key === 'worms').length;

  // fewer than a gorge: eaten, and with them only what makes up its fill; it stays as it is
  lay(1);
  meal(g);
  assert.equal(lying(), 0, 'the worm on its grass is gone');
  assert.equal(worms(room).now, worms(room).holds - (L.fill - 1));
  assert.equal(toad.vigour ?? 0, 0);

  // a gorge of them: it grows, and takes none from the ground
  worms(room).now = worms(room).holds;
  lay(L.gorge + 1);
  meal(g);
  assert.equal(lying(), 1, 'it eats a gorge of them and leaves the rest');
  assert.equal(worms(room).now, worms(room).holds);
  assert.equal(toad.vigour, 1);
  assert.equal(toad.hp, TOAD().hp + L.hp);
  room.loose.length = 0;

  toad.doing = 'homing';
  toad.homingSince = toad.age;
  toad.hungryAt = Infinity;
  for (let turn = 0; turn < 80 && !toad.asleep; turn++) wait(g);
  act(g, { type: 'observe', x: toad.x, y: toad.y });
  assert.equal(g.log.at(-1).text, 'grown toad, sleeping, dirt');

  // a usual meal does not shrink it; another feast grows it again, and then no more
  meal(g);
  assert.equal(toad.vigour, 1);
  for (const now of [2, 2]) {
    lay(L.gorge);
    meal(g);
    assert.equal(toad.vigour, Math.min(L.steps, now));
  }
  assert.equal(toad.hp, TOAD().hp + L.steps * L.hp);

  // worms lying off its grass, or in another room, are none of its food
  const dirt = [];
  room.t.forEach((c, i) => c === 'floor' && mayStand(g, room, i % SIZE, Math.floor(i / SIZE), toad) && dirt.push([i % SIZE, Math.floor(i / SIZE)]));
  lay(3, ...dirt[0]);
  g.level.places[FIRST].loose.push({ key: 'worms', x: 1, y: 1 });
  worms(room).now = 0;
  meal(g);
  assert.equal(lying(), 3);
  assert.equal(g.level.places[FIRST].loose.length, 1);
  assert.equal(toad.vigour, L.steps - 1, 'it went hungry beside them');
})));

test('a grown toad hits more often, a weakened one less', () => {
  const hits = (vigour) => {
    const g = game(11);
    const room = home(g);
    const toad = toadOf(g);
    g.room = HOME;
    const [x, y] = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [toad.x + dx, toad.y + dy]).find(([x, y]) => ['floor', 'grass'].includes(room.t[y * SIZE + x]));
    [g.x, g.y] = [x, y];
    Object.assign(toad, { asleep: false, calm: false, vigour, age: 1, hungryAt: Infinity });
    g.maxHp = g.hp = 1e6;
    let n = 0;
    for (let k = 0; k < 600; k++) {
      const before = g.hp;
      toad.sawAt = g.turn;
      toad.energy = 8; // its breath kept whole: spent, it would bite feebly (part 08 B5)
      // a test of the toad's bite, not of your blood: nothing bleeds you out (part 08 F6)
      g.body.injuries = {};
      g.body.pale = 0;
      wait(g);
      if (g.hp < before) n++;
    }
    return n / 600;
  };
  const [weak, usual, grown] = [-2, 0, 2].map(hits);
  assert.ok(Math.abs(usual - TOAD().blow.lands) < 0.07, `as it began: ${usual}`);
  assert.ok(Math.abs(weak - (TOAD().blow.lands - 2 * L.hits)) < 0.07, `weakened: ${weak}`);
  assert.ok(Math.abs(grown - (TOAD().blow.lands + 2 * L.hits)) < 0.07, `grown: ${grown}`);
});

test('holding on it: awake when it is going about its day, eating on a turn it eats, hostile once you strike it', () => inTheLight(() => {
  withConfig('life', { stroll: 0 }, () => {
    const g = game(6);
    const room = home(g);
    const toad = toadOf(g);
    g.room = HOME;
    [g.x, g.y] = terrainGrid(room.t).arrivals.w;
    const observe = () => {
      act(g, { type: 'observe', x: toad.x, y: toad.y });
      return g.log.at(-1).text;
    };
    Object.assign(toad, { asleep: false, calm: true, doing: 'roaming', age: 1, hungryAt: Infinity, roamUntil: Infinity });
    assert.equal(observe(), 'toad, awake, dirt');

    // on its grass, hungry: the turn after it eats, it reads eating
    [toad.x, toad.y] = grassOf(g, room)[0];
    Object.assign(toad, { doing: 'feeding', ate: 0, hungryAt: toad.age });
    wait(g);
    assert.ok(toad.eating);
    assert.equal(observe(), 'toad, eating, purplish grass');

    // nothing awake that would come for you: you can rest and dig with it in sight
    Object.assign(toad, { doing: 'roaming', hungryAt: Infinity, roamUntil: Infinity });
    g.known.worms = true;
    [g.x, g.y] = grassOf(g, room).find(([x, y]) => x !== toad.x || y !== toad.y);
    const from = g.nextLogId;
    assert.ok(act(g, { type: 'ability', id: 'dig' }).some((e) => e.type === 'dig'));
    assert.deepEqual(said(g, from), [TEXT.life.log.dig, TEXT.life.log.digFound]);
    assert.equal(g.hp, g.maxHp);

    // struck, it is hostile, and comes for you
    g.items.unshift({ key: 'dagger', inHand: true });
    g.maxHp = g.hp = 1000;
    [g.x, g.y] = [toad.x, toad.y + (room.t[(toad.y + 1) * SIZE + toad.x] === 'wall' ? -1 : 1)];
    assert.ok(mayStand(g, room, toad.x, toad.y, toad));
    act(g, { type: 'move', dir: g.y > toad.y ? 'n' : 's' });
    assert.equal(toad.calm, false);
    assert.match(observe(), /toad, hostile/);
    const stops = g.nextLogId;
    act(g, { type: 'ability', id: 'dig' });
    assert.ok(!said(g, stops).includes(TEXT.life.log.digFound), 'no digging with it on you');
  });
}));

test('digging takes a helping from the ground; dug out, it gives none until they come back, and the ground is still', () => {
  const g = game(8);
  const room = home(g);
  const toad = toadOf(g);
  g.room = HOME;
  [g.x, g.y] = grassOf(g, room)[0];
  wait(g);
  toad.hungryAt = Infinity; // asleep the whole while
  g.known.worms = true;
  const dig = () => {
    const from = g.nextLogId;
    act(g, { type: 'ability', id: 'dig' });
    return said(g, from);
  };
  const dug = () => g.items.filter((it) => it.key === 'worms').length + room.loose.filter((it) => it.key === 'worms').length;
  for (let k = 1; k <= worms(room).holds; k++) {
    // the first goes in your hand; with no pocket the rest lie where you dug, and you are told
    assert.deepEqual(dig(), k === 1 ? [TEXT.life.log.dig, TEXT.life.log.digFound] : [TEXT.life.log.digFound, TEXT.items.log.handsFull]);
    assert.equal(dug(), k);
  }
  assert.equal(worms(room).now, 0);
  const offered = () => view(g).abilities.map(({ id }) => id);
  assert.ok(offered().includes('dig'), 'you do not know yet that it is empty');
  assert.deepEqual(dig(), [TEXT.life.log.dig, TEXT.life.log.digNothing], 'none left');
  assert.equal(dug(), worms(room).holds);
  // told it is empty, you are not offered to dig it again while it is (December 5: "make sure
  // extraneous abilities aren't shown"), nor to inspect it, which you have
  assert.deepEqual(offered(), []);
  assert.deepEqual(dig(), [], 'not done');

  wait(g, worms(room).every);
  assert.equal(worms(room).now, 1);
  assert.deepEqual(offered(), ['dig'], 'they are back');
  assert.deepEqual(dig(), [TEXT.life.log.digFound, TEXT.items.log.handsFull]);

  // inspected for the first time with none in it, the ground is still, and you can dig
  const h = game(8);
  h.room = HOME;
  [h.x, h.y] = grassOf(h, home(h))[0];
  toadOf(h).hungryAt = Infinity;
  worms(home(h)).now = 0;
  const from = h.nextLogId;
  act(h, { type: 'ability', id: 'inspect' });
  assert.deepEqual(said(h, from), [TEXT.life.inspect.purple.still, TEXT.life.inspect.purple.gained], 'the ground with no worms in it');
  assert.deepEqual(h.log.at(-1).text, TEXT.life.inspect.purple.gained);
  // and knowing it is empty, no dig until they come back
  assert.deepEqual(view(h).abilities.map(({ id }) => id), []);
});

// December 3: "with the worms sometimes you may not have pockets to put them in. so you wouldn't
// be able to take them with you and it will give you that message", "you may need to put your
// primary down and then you can hold them in your hand".
test('worms and what you can carry: a pocket, or a free hand; with neither they lie where you dug and the log says so', () => {
  const setup = (items) => {
    const g = game(8);
    const room = home(g);
    g.room = HOME;
    [g.x, g.y] = grassOf(g, room)[0];
    wait(g);
    toadOf(g).hungryAt = Infinity;
    g.known.worms = true;
    g.items.push(...items);
    const dig = () => {
      const from = g.nextLogId;
      act(g, { type: 'ability', id: 'dig' });
      return said(g, from);
    };
    const drop = (key) => {
      act(g, { type: 'menu', id: 'inv' });
      act(g, { type: 'choose', index: g.items.findIndex((it) => it.key === key) });
      act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.items.item.drop) });
    };
    const lying = () => room.loose.filter((it) => it.key === 'worms' && it.x === g.x && it.y === g.y).length;
    const where = (key) => g.items.find((it) => it.key === key)?.at;
    return { g, room, dig, drop, lying, where };
  };
  const dagger = { key: 'dagger', at: 'hand', inHand: true };

  // your primary in your hand and no pockets: found, not taken, and you are told
  {
    const { g, room, dig, lying, where } = setup([{ ...dagger }]);
    assert.deepEqual(dig(), [TEXT.life.log.digFound, TEXT.items.log.handsFull]);
    assert.equal(lying(), 1, 'they lie where you dug');
    assert.equal(where('worms'), undefined);
    assert.equal(where('dagger'), 'hand');
    assert.equal(worms(room).now, worms(room).holds - 1, 'out of the ground all the same');
    assert.ok(said(g, 0).every((text) => typeof text === 'string'));
  }
  // put your primary down first, and they go in your hand
  {
    const { dig, drop, lying, where } = setup([{ ...dagger }]);
    drop('dagger');
    assert.deepEqual(dig(), [TEXT.life.log.dig, TEXT.life.log.digFound]);
    assert.equal(where('worms'), 'hand');
    assert.equal(lying(), 0);
  }
  // or dig, put it down, and step back onto them: the worms are in your hand. The dagger lies
  // on a square of its own beside them (December 4: "other items get their own squares")
  {
    const { g, room, dig, drop, lying, where } = setup([{ ...dagger }]);
    dig();
    drop('dagger');
    const [x, y] = [g.x, g.y];
    const down = room.loose.find((it) => it.key === 'dagger');
    assert.ok(Math.max(Math.abs(down.x - x), Math.abs(down.y - y)) === 1, 'beside where you stood');
    const dir = ['n', 'e', 's', 'w'].find((d) => {
      const [dx, dy] = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }[d];
      if (x + dx === down.x && y + dy === down.y) return false;
      return ['floor', 'grass'].includes(room.t[(y + dy) * SIZE + x + dx]) && mayStand(g, room, x + dx, y + dy);
    });
    const back = { n: 's', e: 'w', s: 'n', w: 'e' }[dir];
    act(g, { type: 'move', dir });
    const from = g.nextLogId;
    act(g, { type: 'move', dir: back });
    assert.deepEqual([g.x, g.y], [x, y]);
    assert.equal(where('worms'), 'hand');
    assert.equal(where('dagger'), undefined);
    assert.equal(lying(), 0);
    assert.ok(room.loose.some((it) => it === down));
    assert.deepEqual(said(g, from), [TEXT.items.log.pickUp(TEXT.items.thing.worms)]);
  }
  // with pockets they go in a pocket, your primary still in your hand; a full pocket, and no more
  {
    const { g, dig, lying, where } = setup([{ ...dagger }, { key: 'shirt', pockets: 1, at: 'worn', inHand: false }]);
    assert.deepEqual(dig(), [TEXT.life.log.dig, TEXT.life.log.digFound]);
    assert.equal(where('worms'), 'pocket');
    assert.equal(where('dagger'), 'hand');
    assert.equal(lying(), 0);
    assert.deepEqual(dig(), [TEXT.life.log.digFound, TEXT.items.log.handsFull], 'one small thing a pocket');
    assert.equal(g.items.filter((it) => it.key === 'worms').length, 1);
    assert.equal(lying(), 1);
  }
});

// December 3: "entities may do stuff like eat fine environment rather than rewewables like
// worms. so toad may eat grass which doesn't grow back, or grows back very slowly".
test('short of worms, it eats its grass, a square a helping: the square is dirt; with no grass left it goes hungry', () => {
  withConfig('grass', { back: 0 }, () => {
    const g = grassy(6);
    const room = home(g);
    const toad = toadOf(g);
    noRegrow(g);
    g.room = HOME;
    [g.x, g.y] = terrainGrid(room.t).arrivals.w;
    // its grass, but for the squares just inside the gaps, where no animal stands
    const inside = (i) => arrivalCells(room).some(([x, y]) => y * SIZE + x === i);
    const grass = () => room.t.filter((c, i) => c === 'grass' && !inside(i)).length;
    const whole = grass();

    // its fill of worms: no grass is touched
    meal(g);
    assert.equal(grass(), whole);
    assert.equal(room.eaten, undefined);

    // one worm left: it leaves the last one for seed (part 05 rule 19), and its grass makes up its
    // fill, a square a helping
    worms(room).now = 1;
    meal(g);
    assert.equal(worms(room).now, 1, 'the last helping left in the ground');
    assert.equal(grass(), whole - L.fill);
    assert.equal(room.eaten.length, L.fill);
    assert.equal(room.t[room.eaten[0]], 'floor', 'where it ate is dirt');
    assert.equal(toad.vigour ?? 0, 0, 'fed, it stays as it is');
    worms(room).now = 0;

    // no worms at all: a square a helping, until the grass is gone
    let meals = 0;
    while (grass() >= L.fill) {
      const before = grass();
      meal(g);
      assert.equal(grass(), before - L.fill);
      assert.equal(toad.vigour ?? 0, 0);
      assert.ok(legal(g));
      assert.ok(++meals < 20);
    }
    // the last of it is not a fill: it eats it and goes hungry; then nothing is left to eat
    const last = grass();
    meal(g);
    assert.equal(grass(), 0);
    assert.equal(toad.vigour, -1, last ? 'a square short of its fill' : 'nothing to eat');
    meal(g);
    assert.equal(toad.vigour, -2);
    assert.equal(room.eaten.length, whole);
    // and nowhere left to dig
    g.known.worms = true;
    for (const i of room.eaten) {
      const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
      if (!mayStand(g, room, x, y, toad)) continue;
      [g.x, g.y] = [x, y];
      assert.deepEqual(act(g, { type: 'ability', id: 'dig' }), []);
    }
  });
});

test('eaten grass comes back very slowly, a square at a time, beside grass that is left; eaten to the last, it never does', () => {
  {
    const g = grassy(6);
    const room = home(g);
    // long waits: you are kept fed through them, or you would starve and wake at the top; and
    // rested, or you would fall asleep where you stand, many turns a wait (body's sleep ladder)
    const fed = (n) => {
      for (let k = 0; k < n; k++) {
        Object.assign(g.body, { belly: 2, vigour: 0 });
        g.wokeAt = g.turn;
        wait(g);
      }
      assert.equal(g.depth, 1, 'still on the level');
    };
    const toad = toadOf(g);
    noRegrow(g);
    g.room = HOME;
    [g.x, g.y] = terrainGrid(room.t).arrivals.w;
    const grass = () => room.t.filter((c) => c === 'grass').length;
    const whole = grass();
    worms(room).now = 0;
    meal(g);
    assert.equal(grass(), whole - L.fill);
    toad.hungryAt = Infinity;
    const eaten = [...room.eaten];
    room.grassSince = 0;
    fed(CONFIG.life.grass.back - 1);
    assert.equal(grass(), whole - L.fill, 'not yet');
    wait(g, 1);
    assert.equal(grass(), whole - L.fill + 1, 'one square');
    fed(CONFIG.life.grass.back * 3);
    assert.equal(grass(), whole, 'all of it, in time');
    assert.ok(eaten.every((i) => room.t[i] === 'grass'), 'where it was');
    assert.equal(room.eaten.length, 0);
    fed(CONFIG.life.grass.back * 2);
    assert.equal(grass(), whole, 'and no more than there was');

    // every square eaten: nothing beside it to come back from; from the edge of the bare patch it
    // comes back far more slowly (part 05 rule 17), and with that at 0, never
    room.eaten = [];
    room.t.forEach((c, i) => {
      if (c !== 'grass') return;
      room.t[i] = 'floor';
      room.eaten.push(i);
    });
    room.grassSince = 0;
    fed(CONFIG.life.grass.fromNothing - 1);
    assert.equal(grass(), 0, 'not yet');
    fed(1);
    assert.equal(grass(), 1, 'one square, from the edge, on a healthy level');
    withConfig('grass', { fromNothing: 0 }, () => {
      room.t[room.eaten.at(-1)] = 'floor';
      room.t.forEach((c, i) => c === 'grass' && room.eaten.push(i) && (room.t[i] = 'floor'));
      fed(CONFIG.life.grass.back * 4);
      assert.equal(grass(), 0, 'never, with no coming back from nothing');
    });

    // and with CONFIG.life.grass.back at 0, none ever does
    withConfig('grass', { back: 0 }, () => {
      room.t[room.eaten[0]] = 'grass';
      room.eaten.shift();
      fed(2000);
      assert.equal(grass(), 1);
    });
  }
});

test('when you die, a toad that came for you in another room is back where it slept, still awake', () => {
  const g = game(2);
  const toad = toadOf(g);
  const first = g.level.places[FIRST];
  home(g).animals = [];
  first.animals = [toad];
  toad.room = FIRST;
  [toad.x, toad.y] = [3, 3];
  [g.x, g.y] = [3, 4];
  Object.assign(toad, { asleep: false, calm: false, age: 1, hungryAt: Infinity });
  g.hp = 1;
  let died = false;
  for (let k = 0; k < 60 && !died; k++) {
    toad.sawAt = g.turn;
    died = act(g, { type: 'wait' }).some((e) => e.type === 'death');
  }
  assert.ok(died);
  assert.equal(g.depth, 0, 'you wake in your bed at the top');
  const floor = g.levels[1];
  assert.equal(toadIn(floor.places[FIRST]), null);
  assert.equal(toadIn(floor.places[HOME]), toad);
  assert.deepEqual([toad.x, toad.y], [toad.home.x, toad.home.y]);
  assert.ok(!toad.asleep && !toad.calm, 'awake and bloodthirsty when you come back');
});

test('coming down onto the square it stands on, it moves aside', () => {
  const g = newGame({ seed: 7, edition: 'esoteric', opening: true });
  for (let k = 0; k < 4; k++) act(g, { type: 'next' });
  act(g, { type: 'choose', index: 0 }); // rise from your bed
  act(g, { type: 'choose', index: 0 }); // rise!
  const below = g.levels[1];
  const toad = toadIn(below.places[HOME]);
  below.places[HOME].animals = [];
  below.places[FIRST].animals = [toad];
  toad.room = FIRST;
  [toad.x, toad.y] = [TOP_FLOOR.hole.x, TOP_FLOOR.hole.y]; // under the hole
  [g.x, g.y] = [TOP_FLOOR.hole.out.x, TOP_FLOOR.hole.out.y];
  act(g, { type: 'move', dir: 'e' });
  const options = view(g).event.options.map((o) => o.label);
  act(g, { type: 'choose', index: options.indexOf(TEXT.hole.jump) });
  assert.equal(g.depth, 1);
  assert.deepEqual([g.x, g.y], [TOP_FLOOR.hole.x, TOP_FLOOR.hole.y]);
  assert.ok(toad.x !== g.x || toad.y !== g.y, 'not under you');
  assert.ok(legal(g));
});

test('random play with a toad that wanders never breaks the rules, and is the same for the same seed', () => {
  const play = (seed) => {
    const g = game(seed * 31);
    const r = makeRng(seed);
    const trace = [];
    for (let k = 0; k < 2500; k++) {
      const a = randomAction(r);
      act(g, k % 3 ? a : { type: 'wait' });
      const toad = g.depth === 1 ? toadOf(g) : null;
      if (g.depth === 1) {
        assert.ok(g.level.rooms.filter((room) => toadIn(room)).length <= 1);
        assert.ok(legal(g), `seed ${seed}, step ${k}`);
        if (toad) {
          assert.ok(toad.hp >= 1 && toad.hp <= TOAD().hp + L.steps * L.hp);
          assert.ok(Math.abs(toad.vigour ?? 0) <= L.steps);
          const w = worms(g.level.places[HOME]);
          assert.ok(w.now >= 0 && w.now <= w.holds);
        }
      }
      assert.ok(g.hp > 0 && g.hp <= g.maxHp);
      view(g);
      if (k % 50 === 0) trace.push([g.depth, g.room, g.x, g.y, g.turn, toad && [roomOf(g).id, toad.x, toad.y, toad.asleep, toad.vigour ?? 0]]);
    }
    return trace;
  };
  for (let seed = 1; seed <= 10; seed++) assert.deepEqual(play(seed), play(seed), `seed ${seed}`);
});
