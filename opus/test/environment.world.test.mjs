// Wave A environment (spec part 01): the grounds, walls and waters of the level pictures, passages,
// water, the ways the part makes, crystals, noise and the sense page's layers.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { KINDS, LEGEND } from '../src/core/hooks.js';
import { terrainKind, canPass } from '../src/core/world.js';
import { goToLevel } from '../src/core/ways.js';
import { TEXT, isSlot } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { waterAt, setLevel, sunkAt, roomsHearing, lets, landingOf, explode } from '../src/sys/environment/api.js';
import { wallOf } from '../src/sys/environment/walls.js';

const S = 7;
const at = (x, y) => y * S + x;
const P = { nw: 0, n: 1, ne: 2, w: 3, c: 4, e: 5, sw: 6, s: 7, se: 8 };
// To a square of a level, put there (no turn).
function put(g, depth, place, x, y) {
  goToLevel(g, depth, P[place] ?? place, x, y);
  g.event = null;
  return currentRoom(g);
}
const labels = (g) => view(g).event?.options.map((o) => o.label) ?? [];

test('every ground, wall, water and way of the levels\' legend is a terrain kind with a look and a plain readout, or another system\'s', () => {
  // the characters other systems make real: life's hive and ant heap, the lords' computer and great
  // door, items' machines; and the core's built ones
  const others = new Set(['hive', 'antHeap', 'computer', 'greatDoor', 'refrigerator', 'squeezer', 'healingMachine', 'table']);
  for (const [char, entry] of Object.entries(LEGEND)) {
    for (const m of [entry.ring, entry.ground].filter(Boolean)) {
      if (others.has(m.t) || ['windingWall', 'thornyWall', 'crystalWall'].includes(m.t)) continue;
      assert.ok(KINDS.terrain[m.t], `"${char}": ${m.t} is a terrain kind`);
    }
  }
  for (const [key, row] of Object.entries(KINDS.terrain)) {
    if (!row.env) continue;
    assert.ok(typeof row.glyph?.char === 'string' && row.glyph.char.length, `${key}: a glyph char`);
    assert.ok(row.glyph.color || row.glyph.ink, `${key}: a colour or an ink`);
    assert.equal(typeof row.readout, 'function', `${key}: a readout`);
  }
  // the winding, thorny and crystalline walls are walls, their make kept by square
  const g = newGame({ seed: 1 });
  const falls = g.levels[2].places[P.n];
  assert.equal(falls.t[at(0, 1)], 'wall');
  assert.equal(wallOf(falls, at(0, 1)), 'winding');
  const prison = g.levels[9].places[P.nw];
  assert.ok(Object.values(prison.sys.environment.walls).includes('thorny'), 'the wild prison is walled with thorns');
  assert.ok(g.levels[11].rooms.some((r) => Object.values(r.sys.environment.walls).includes('crystal')), 'crystal walls in the domain');
});

test('water: a picture\'s water stands at its level over heights; wading is heard, a stroke soaks you, costs a breath and two turns', () => {
  const g = newGame({ seed: 2 });
  const falls = g.levels[2].places[P.n]; // a deep pool, awash, running
  assert.equal(falls.water.level, 2);
  assert.equal(falls.water.running, true);
  assert.equal(waterAt(falls, at(3, 2)), 'deep');
  assert.equal(falls.height[at(3, 2)], 'low');
  assert.equal(falls.height[at(1, 2)], 'high', 'the banks stay dry at awash');
  const river = g.levels[1].places[P.w];
  assert.equal(river.water.level, 1, 'the young river, pooled');
  assert.equal(waterAt(river, at(3, 3)), 'shallow');
  // wade the young river
  put(g, 1, 'w', 2, 3);
  const turn = g.turn;
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.x, g.y], [3, 3]);
  assert.equal(g.turn - turn, 1, 'a wade is a step');
  // swim in the falls' pool, a lit torch in your hands
  put(g, 2, 'n', 1, 2);
  g.items.push({ key: 'torch', at: 'hand', inHand: true, lit: true });
  g.energy = 8;
  const t2 = g.turn;
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.x, g.y], [2, 2]);
  assert.equal(g.turn - t2, CONFIG.environment.water.stroke.turns, 'a stroke takes two turns');
  assert.ok(g.energy < 8, 'and a breath');
  assert.ok(g.sys.environment.wetUntil > g.turn, 'you are soaked');
  assert.ok(!g.items[0].lit, 'the torch is out');
  assert.equal(landingOf(g), 0, 'deep water breaks a fall');
  // what is put down on deep water sinks, and diving brings it up
  g.items = [];
  falls.loose.push({ key: 'dagger', x: 3, y: 3, ruin: 0 });
  act(g, { type: 'wait' });
  [g.x, g.y] = [3, 3];
  // a turn to let it sink
  act(g, { type: 'wait' });
  assert.equal(sunkAt(falls, at(3, 3)).length, 1, 'it sank');
  assert.ok(!falls.loose.some((it) => it.key === 'dagger'));
  assert.ok(view(g).abilities.some((a) => a.id === 'environment.dive') || view(g).event === null);
  act(g, { type: 'ability', id: 'environment.dive' });
  assert.ok(g.items.some((it) => it.key === 'dagger'), 'brought up');
});

test('water finds its level through a passage that lets it through, a level a beat; never above drowned with a hole; never in a hole', () => {
  const g = newGame({ seed: 3 });
  put(g, 2, 'c', 3, 5);
  const pool = currentRoom(g); // level 2's dark mirror, awash
  const fertile = g.level.places[P.s];
  assert.equal(fertile.water, null);
  setLevel(g, pool, 4);
  assert.equal(pool.water.level, 4);
  for (let k = 0; k < 40; k++) act(g, { type: 'wait' });
  assert.ok((fertile.water?.level ?? 0) >= 1, 'the room below it took some');
  assert.ok(pool.water.level < 4, 'and it went down');
  // a room with a hole is never above drowned, and its hole is never wet
  const hole = g.levels[1].places[P.n];
  setLevel(g, hole, 4);
  assert.equal(hole.water.level, CONFIG.environment.water.holeTop);
  assert.equal(hole.t[at(3, 3)], 'hole');
  assert.equal(waterAt(hole, at(3, 3)), 'dry');
  assert.equal(waterAt(hole, at(3, 2)), 'deep', 'floor squares deep at drowned');
});

test('passages: a shut door opens by walking into it; bars raised from one side only, and stay up; narrow, and you carrying something large', () => {
  const g = newGame({ seed: 4 });
  // level 2's house of dream: its door to the soft grass
  const dream = g.levels[2].places[P.e];
  const pass = dream.pass.n;
  assert.equal(pass.kind, 'door');
  assert.equal(dream.t[at(3, 0)], 'shutDoor');
  assert.ok(!canPass(dream, 'n'), 'nothing goes through a shut door');
  assert.equal(lets(pass, 'gas'), false);
  put(g, 2, 'e', 3, 1);
  act(g, { type: 'move', dir: 'n' });
  assert.equal(g.event?.id, 'environment.door');
  assert.deepEqual(labels(g), [TEXT.environment.choice.open, TEXT.menu.back]);
  act(g, { type: 'choose', index: 0 });
  assert.equal(pass.kind, 'openDoor');
  assert.equal(dream.t[at(3, 0)], 'door');
  act(g, { type: 'move', dir: 'n' });
  assert.equal(g.room, P.ne, 'through it');
  // and shut again from inside
  act(g, { type: 'move', dir: 's' });
  assert.equal(g.room, P.e);
  assert.ok(view(g).abilities.some((a) => a.id === 'environment.door'));
  act(g, { type: 'ability', id: 'environment.door' });
  assert.equal(pass.kind, 'door');
  // the bars between level 2's tower and the hole room
  const tower = g.levels[2].places[P.w];
  const bars = tower.pass.s;
  assert.equal(bars.kind, 'barred');
  assert.ok(canPass(tower, 's', 'small') && !canPass(tower, 's', 'medium'), 'small things through bars');
  put(g, 2, 'w', 3, 5);
  act(g, { type: 'move', dir: 's' });
  assert.equal(g.event?.id, 'environment.bars');
  act(g, { type: 'choose', index: 0 });
  assert.equal(bars.kind, 'raised');
  assert.ok(canPass(tower, 's', 'large'));
  // narrow: carrying a large thing (a rope) you are large, and do not go through
  const narrow = g.levels[4].places[P.ne];
  assert.equal(narrow.pass.s.kind, 'narrow');
  put(g, 4, 'ne', 3, 5);
  g.items = [{ key: 'rope', at: 'hand', inHand: true, yards: 6 }];
  act(g, { type: 'move', dir: 's' });
  assert.equal(g.room, P.ne, 'too large for it');
  g.items = [];
  act(g, { type: 'move', dir: 's' });
  assert.equal(g.room, P.e, 'through it with empty hands');
});

test('rubble in a passage is cleared by hand in ten turns, loudly; a flooded passage is crossed under water; thorns scratch', () => {
  const g = newGame({ seed: 5 });
  // level 4: rubble between the white field and the villi
  const field = g.levels[4].places[P.s];
  assert.equal(field.pass.e.kind, 'rubble');
  put(g, 4, 's', 5, 3);
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.event?.id, 'environment.rubble');
  const turn = g.turn;
  act(g, { type: 'choose', index: 0 });
  assert.equal(field.pass.e.kind, 'open');
  assert.ok(g.turn - turn >= CONFIG.environment.passages.rubble.turns);
  // level 2: the flooded passage from the dark mirror to the tower's sump, a held breath
  put(g, 2, 'c', 1, 3);
  g.energy = 8;
  const t2 = g.turn;
  act(g, { type: 'move', dir: 'w' });
  assert.equal(g.room, P.w, 'through, under water');
  assert.ok(g.turn - t2 >= 2 && g.energy < 8, 'strokes, and breath');
  // thorns: a step in them takes two turns and may scratch
  let scratched = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const h = newGame({ seed });
    put(h, 1, 'n', 4, 2);
    const hp = h.hp;
    const t = h.turn;
    act(h, { type: 'move', dir: 'e' }); // (5, 2): thorns
    assert.equal(h.turn - t, 2, 'two turns in thorns');
    if (h.hp < hp || h.log.some((l) => l.text === TEXT.environment.log.scratched)) scratched++;
  }
  assert.ok(scratched > 5 && scratched < 28, `scratched ${scratched} times in 30`);
});

test('the ways: a hatch lifted and shut; the abyss drops you onto the same square; the slope down and up; looking down a hole', () => {
  const g = newGame({ seed: 6 });
  const shop = g.levels[2].places[P.nw];
  assert.equal(shop.t[at(2, 4)], 'hatch');
  put(g, 2, 'nw', 3, 4);
  act(g, { type: 'move', dir: 'w' });
  assert.equal(g.event?.id, 'hole');
  assert.equal(shop.t[at(2, 4)], 'hole', 'lifted');
  assert.ok(labels(g).includes(TEXT.environment.choice.shutHatch));
  act(g, { type: 'choose', index: labels(g).indexOf(TEXT.environment.choice.shutHatch) });
  assert.equal(shop.t[at(2, 4)], 'hatch');
  // the abyss
  put(g, 4, 'w', 1, 3);
  act(g, { type: 'move', dir: 'e' }); // (2, 3), an abyss square
  assert.equal(g.event?.id, 'hole');
  act(g, { type: 'choose', index: labels(g).indexOf(TEXT.hole.jump) });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [5, P.w, 2, 3], 'the same square below');
  // the slope, down from level 4 and back up
  put(g, 4, 'nw', 2, 3);
  g.energy = 8;
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.depth, 5);
  assert.equal(g.room, P.nw);
  assert.equal(currentRoom(g).t[at(3, 3)], 'slope');
  const [sx, sy] = [g.x, g.y];
  act(g, { type: 'move', dir: sx < 3 ? 'e' : sx > 3 ? 'w' : sy < 3 ? 's' : 'n' });
  assert.equal(g.depth, 4, 'back up the slope');
  // a look down a hole shows what is there, when something is
  const lv2 = g.levels[2].places[P.se];
  lv2.loose.push({ key: 'dagger', x: 3, y: 3, ruin: 0 });
  put(g, 1, 'se', 2, 3);
  act(g, { type: 'move', dir: 'e' });
  assert.ok(labels(g).includes(TEXT.environment.choice.lookDown));
  act(g, { type: 'choose', index: labels(g).indexOf(TEXT.environment.choice.lookDown) });
  assert.equal(g.event?.id, 'environment.below');
  assert.ok(view(g).event.lines.some((l) => l.text.includes('dagger')));
});

test('a crystal struck rings, and broken gives its love and leaves shards', () => {
  const g = newGame({ seed: 7 });
  const tower = g.levels[1].places[P.ne];
  const fx = tower.fx[at(1, 1)];
  assert.equal(fx.kind, 'crystal');
  assert.equal(fx.size, 'small');
  put(g, 1, 'ne', 2, 2);
  const love = g.love;
  for (let k = 0; k < 6 && tower.t[at(1, 1)] === 'crystal'; k++) act(g, { type: 'move', dir: 'w' });
  // a diagonal reaches it only across no corner; stand beside it straight
  if (tower.t[at(1, 1)] === 'crystal') {
    [g.x, g.y] = [2, 1];
    for (let k = 0; k < 6 && tower.t[at(1, 1)] === 'crystal'; k++) act(g, { type: 'move', dir: 'w' });
  }
  assert.equal(tower.t[at(1, 1)], 'shards');
  assert.equal(g.love, love + CONFIG.environment.crystal.love.small);
});

test('noise: soft in its room, loud next door, great through the level; crystal walls carry it a reach further', () => {
  const g = newGame({ seed: 8 });
  put(g, 1, 'c', 3, 3);
  assert.deepEqual(roomsHearing(g, { room: P.c, x: 3, y: 3, loud: 2 }), [P.c]);
  const loud = roomsHearing(g, { room: P.c, x: 3, y: 3, loud: 3 });
  assert.ok(loud.includes(P.n) && loud.includes(P.e) && loud.includes(P.w) && loud.includes(P.s));
  assert.equal(roomsHearing(g, { room: P.c, x: 3, y: 3, loud: 4 }).length, g.level.rooms.length);
  put(g, 11, 'c', 3, 3);
  assert.ok(roomsHearing(g, { room: P.c, x: 3, y: 3, loud: 2 }).length > 1, 'in a crystal-walled room a soft sound is heard next door');
  // villi: a soft sound made on them is not heard at all
  put(g, 4, 'se', 3, 3);
  assert.deepEqual(roomsHearing(g, { room: P.se, x: 3, y: 3, loud: 2 }), []);
});

test('the sense page: every room kind and every tendency has its four slots; what carries in is layered', () => {
  const S2 = TEXT.environment.sense;
  for (const [key, row] of Object.entries(KINDS.rooms)) {
    const own = S2.room[row.sense];
    assert.ok(own, `${key}: its slots`);
    assert.ok(KINDS.rooms[key].color, `${key}: a colour`);
  }
  for (const key of Object.keys(KINDS.tendencies)) {
    for (const line of ['sight', 'silence', 'smell', 'feel']) assert.ok(isSlot(S2.tendency[key][line]), `${key}.${line}: a slot, his to write`);
  }
  assert.equal(Object.keys(KINDS.tendencies).length, 12);
  for (const row of Object.values(KINDS.tendencies)) assert.ok(Array.isArray(row.favours) && row.favours.length, 'what it favours');
});

test('dynamite: lit from a flame, it goes off three turns later; on dry floor it blows a hole to the room below, onto rubble', () => {
  const g = newGame({ seed: 9 });
  assert.ok(KINDS.items.dynamite, 'a thing in items\' table');
  assert.equal(TEXT.items.thing.dynamite, TEXT.environment.thing.dynamite);
  put(g, 1, 'c', 2, 2);
  g.items = [{ key: 'torch', at: 'hand', inHand: true, lit: true }, { key: 'dynamite', at: 'kept' }];
  const offered = () => [...view(g).abilities.map((a) => a.id), ...(g.event ? [] : [])];
  act(g, { type: 'menu', id: 'act' });
  assert.ok(view(g).event.options.some((o) => o.label === TEXT.environment.ability.fuse), 'light the fuse');
  act(g, { type: 'back' });
  act(g, { type: 'ability', id: 'environment.fuse' });
  const stick = g.items.find((it) => it.key === 'dynamite');
  assert.equal(stick.fuse, CONFIG.environment.dynamite.fuse - 1, 'burning');
  // put it down where it lies, and walk off
  g.items = g.items.filter((it) => it !== stick);
  const room = currentRoom(g);
  room.loose.push({ ...stick, at: undefined, x: 2, y: 2 });
  [g.x, g.y] = [5, 5];
  g.hp = 10;
  for (let k = 0; k < 4; k++) act(g, { type: 'wait' });
  assert.equal(room.t[at(2, 2)], 'hole', 'a hole blown through the floor');
  assert.deepEqual([room.hole.x, room.hole.y], [2, 2]);
  const below = g.levels[2].places[P.c];
  assert.equal(below.t[at(2, 2)], 'rubble');
  assert.ok(below.holesAbove.some((h) => h.x === 2 && h.y === 2));
  assert.ok((room.gas?.dust ?? 0) > 0, 'dust');
  assert.ok(g.hp < 10, 'the room took its blow');
  void offered;
  // a second blast in the same room leaves a pit: one hole a room
  explode(g, 1, P.c, 4, 2, []);
  assert.equal(room.t[at(4, 2)], 'rubble');
  assert.equal(room.height[at(4, 2)], 'low');
});

test('the placers a level file may use: doors, bars, springs, drains, rifts, nostrils, the draught, gas, brambles, the hot end', async () => {
  const { PLACERS } = await import('../src/core/hooks.js');
  const g = newGame({ seed: 20 });
  const level = g.levels[2];
  const dream = level.places[P.e];
  PLACERS.door(level, dream, { door: 'n', locked: true, key: 'brassKey', opens: 'inside' });
  assert.deepEqual([dream.pass.n.locked, dream.pass.n.key, dream.pass.n.opensFrom], [true, 'brassKey', P.e]);
  const tower = level.places[P.w];
  PLACERS.bars(level, tower, { bars: 's' });
  assert.equal(tower.pass.s.raisesFrom, P.w);
  PLACERS.spring(level, tower, { spring: [0, 2], top: 3, every: 100 });
  PLACERS.drain(level, tower, { drain: [2, 2] });
  PLACERS.rift(level, tower, { rift: [0, 1], air: 'fume', breath: 3, every: 40 });
  assert.equal(tower.t[at(0, 1)], 'rift');
  PLACERS.nostril(level, tower, { nostril: [0, 5], way: 'out' });
  assert.equal(tower.t[at(0, 5)], 'nostril');
  PLACERS.draught(level, tower, { draught: 'e' });
  PLACERS.gas(level, tower, { gas: 'marshAir', puffs: 3 });
  assert.equal(tower.gas.marshAir, 3);
  PLACERS.brambles(level, tower, { brambles: 'light-green' });
  PLACERS.hotEnd(level, tower, { hotEnd: [2, 2] });
  const E = tower.sys.environment;
  assert.equal(E.springs.at(-1).top, 3);
  assert.equal(E.drains.at(-1).open, true);
  assert.deepEqual([E.rifts[at(0, 1)].air, E.rifts[at(0, 5)].way, E.draughtTo, E.bramble, E.hotEnd], ['fume', 'out', 'e', 'light-green', at(2, 2)]);
  // a locked door opens only with its key
  put(g, 2, 'e', 3, 1);
  // (opened only from inside, which is where you are)
  act(g, { type: 'move', dir: 'n' });
  assert.equal(g.event, null, 'locked, and no key: it does not give');
  assert.equal(g.log.at(-1).text, TEXT.environment.log.locked);
  g.items = [{ key: 'brassKey', at: 'kept' }];
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual(labels(g), [TEXT.environment.choice.unlock, TEXT.menu.back]);
});
