import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paintEsoteric } from '../esoteric/edition.js';
import { newGame, act, view, playerDamage } from '../src/game.js';
import { levelDistances } from '../src/gen.js';
import { los } from '../src/fov.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { putToad, inTheLight } from './helpers.mjs';

const visible = (t, thing = null) => ({ t, thing, state: 'visible' });
// You wake with nothing (November 28); these take the chest's dagger, in hand.
const armed = (g) => {
  g.items.unshift({ key: 'dagger', inHand: true });
  return g;
};
const env = () => ({ size: 3, key: 17, cells: Array.from({ length: 9 }, () => visible('floor')) });
// What stands on a square, as the view gives it: with its glyph (ARCHITECTURE.md 5.1).
const GLYPHS = {
  player: { char: '@', drawing: 'player', ink: 'chalk' },
  corpse: { char: '%', drawing: 'corpse', ink: 'blood-ink' },
  toad: { char: 't', ink: 'toad', size: 'medium' },
};
const being = (kind, extra = {}) => ({ kind, glyph: GLYPHS[kind], ...extra });

test('each drawn object has its own mark and the living toad is the font letter', () => {
  const room = env();
  const tiles = ['stairs', 'entrance', 'golddoor'].map(t => visible(t));
  tiles.push(visible('floor', being('player')), visible('grass', being('corpse')));
  const masks = tiles.map(cell => paintEsoteric(cell, 1, 1, room).mask);
  assert.ok(masks.every(mask => mask.startsWith('url(')));
  assert.equal(new Set(masks).size, masks.length);
  for (const asleep of [false, true]) {
    const toad = paintEsoteric(visible('grass', being('toad', { asleep })), 1, 1, room);
    assert.equal(toad.ch, 't');
    assert.equal(toad.mask, undefined);
  }
});

test('living things hold still from turn to turn', () => {
  for (const kind of ['player', 'toad']) {
    const drawn = new Set();
    for (let turn = 0; turn < 20; turn++) {
      const paint = paintEsoteric(visible('floor', being(kind)), 1, 1, { ...env(), turn });
      assert.equal(paint.pose, undefined);
      drawn.add(`${paint.ch} ${paint.mask}`);
    }
    assert.equal(drawn.size, 1, `${kind} is drawn the same every turn`);
  }
});

test('the spiral is two thirds of the 26 pixels it was traced at, every pixel kept', () => {
  const mask = paintEsoteric(visible('floor', { kind: 'player' }), 1, 1, env()).mask;
  const path = decodeURIComponent(mask).match(/ d="([^"]+)"/)[1];
  const xs = [...path.matchAll(/M([\d.]+) ([\d.]+)h([\d.]+)v([\d.]+)/g)];
  const left = Math.min(...xs.map(m => +m[1]));
  const right = Math.max(...xs.map(m => +m[1] + +m[3]));
  assert.ok(Math.abs(right - left - 26 * 2 / 3) < 0.01, `${right - left} across`);
  assert.ok(Math.abs((left + right) / 2 - 18) < 0.01, 'centred');
  assert.ok(xs.every(m => Math.abs(+m[4] - 2 / 3) < 0.01), 'each pixel two thirds of the square\'s');
});

test('open doors are bare gaps and the locked gate keeps its gold mark', () => {
  const room = env();
  for (const state of ['visible', 'remembered']) {
    for (const t of ['door', 'opendoor']) {
      const gap = paintEsoteric({ t, state }, 1, 1, room);
      assert.equal(gap.ch, '');
      assert.equal(gap.mask, undefined);
      assert.equal(gap.label, 'door');
    }
    const gate = paintEsoteric({ t: 'golddoor', state }, 1, 1, room);
    assert.match(gate.fg, /--sulphur/);
    assert.ok(gate.mask.startsWith('url('));
  }
  const player = paintEsoteric(visible('opendoor', { kind: 'player' }), 1, 1, room);
  assert.equal(player.mask, paintEsoteric(visible('floor', { kind: 'player' }), 1, 1, room).mask);
});

test('only known room exits have a compass direction', () => {
  const room = env();
  for (const [x, y, side] of [[1, 0, 'north'], [2, 1, 'east'], [1, 2, 'south'], [0, 1, 'west']]) {
    for (const state of ['visible', 'remembered']) {
      assert.equal(paintEsoteric({ t: 'door', state }, x, y, room).passage, side);
    }
    assert.equal(paintEsoteric({ t: 'door', state: 'unknown' }, x, y, room).passage, undefined);
    assert.equal(paintEsoteric(visible('wall'), x, y, room).passage, undefined);
  }
  assert.equal(paintEsoteric(visible('opendoor'), 1, 1, room).passage, undefined);
});

test('a wall is shaped by the room as it is, so it never changes as more is seen', () => {
  const room = env();
  room.cells[4] = visible('wall');
  const wall = () => paintEsoteric(room.cells[4], 1, 1, room).mask;
  const pillar = wall();
  room.cells[5] = { t: 'wall', state: 'unknown' };
  const joined = wall();
  assert.notEqual(joined, pillar);
  const unseen = paintEsoteric(room.cells[5], 2, 1, room);
  assert.equal(unseen.mask, undefined);
  assert.equal(unseen.label, undefined);
  for (const state of ['remembered', 'visible']) {
    room.cells[5].state = state;
    assert.equal(wall(), joined);
  }
});

test('grass keeps its sprigs as more of the patch comes into view', () => {
  const room = env();
  room.cells[4] = visible('grass');
  const sprigs = () => paintEsoteric(room.cells[4], 1, 1, room).mask;
  for (const i of [1, 3, 5]) room.cells[i] = { t: 'grass', state: 'unknown' };
  const before = sprigs();
  for (const state of ['remembered', 'visible']) {
    for (const i of [1, 3, 5]) room.cells[i].state = state;
    assert.equal(sprigs(), before);
  }
});

test('grass is the same drawing whatever its kind; the toad room\'s is only coloured purple, with green tips', () => {
  const cells = Array.from({ length: 49 }, () => visible('grass'));
  const look = { size: 7, key: 5, cells };
  for (const [x, y] of [[1, 1], [3, 2], [5, 5]]) {
    const plain = paintEsoteric(visible('grass'), x, y, look);
    const glowing = paintEsoteric({ ...visible('grass'), grass: 'glowing' }, x, y, look);
    const purple = paintEsoteric({ ...visible('grass'), grass: 'purple' }, x, y, look);
    for (const p of [glowing, purple]) assert.deepEqual([p.mask, p.glints], [plain.mask, plain.glints]);
    assert.deepEqual([plain.fg, plain.glintInk], ['var(--shoot)', 'var(--chalk)']);
    assert.deepEqual([glowing.fg, glowing.glintInk], [plain.fg, plain.glintInk]);
    assert.deepEqual([purple.fg, purple.glintInk], ['var(--grass-purple)', 'var(--shoot)']);
    assert.equal(purple.fill, undefined);
  }
});

test('the seven-by-seven first room keeps the drawn grass, where you land under the hole, and two ways out, on every seed and restart', () => {
  const signs = { player: '@', grass: '"', door: '+', floor: '.', wall: '#', upstairs: '^' };
  const drawing = [
    '#######',
    '#""...#',
    '#""...#',
    '+.....+',
    '#..@..#',
    '#.....#',
    '#######',
  ];
  for (const seed of [0, 7, 19]) {
    const g = newGame({ edition: 'esoteric', seed });
    for (let run = 0; run < 2; run++) {
      const v = view(g);
      assert.equal(v.room.size, 7);
      assert.equal(v.cells.length, 49);
      const symbols = v.cells.map(c => signs[c.thing?.kind ?? c.t]).join('');
      assert.equal(symbols, drawing.join(''));
      // you come in under the top room's hole, below the middle, where the hole was before
      // (the intro is gone, November 28); no stairs up ("there is only hole", November 29);
      // the square is floor, no hole drawn without a rope; the grass glows
      assert.ok(!g.level.rooms[0].t.includes('entrance'));
      assert.ok(!g.level.rooms[0].t.includes('upstairs'));
      assert.deepEqual([g.x, g.y], [3, 4]);
      assert.ok(v.cells.filter((c) => c.t === 'grass').every((c) => c.grass === 'glowing'));
      assert.equal(view(newGame({ seed })).room.size, 7);
      if (run === 0) {
        act(g, { type: 'move', dir: 's' });
        act(g, { type: 'move', dir: 'e' });
        act(g, { type: 'menu', id: 'sys' });
        act(g, { type: 'choose', index: 0 });
      }
    }
  }
});

test('the first floor: a plain room one way, the toad\'s room the other, the stairs behind its golden door', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const g = newGame({ edition: 'esoteric', seed });
    const [first, plain, toadRoom] = g.level.rooms;
    assert.equal(g.level.rooms.length, 3);
    assert.ok(g.level.rooms.every((room) => room.t.length === 49));
    assert.deepEqual(first.nb, { n: null, e: 2, s: null, w: 1 });
    assert.ok(!first.t.includes('stairs') && !first.toad);
    // west, a plain shaped room (the mother's, the story taken out: its far gap walled up)
    assert.deepEqual(plain.nb, { n: null, e: 0, s: null, w: null });
    assert.equal(plain.t[3 * 7], 'wall');
    assert.ok(!plain.toad && !plain.t.includes('stairs') && !plain.t.includes('grass'));
    assert.deepEqual(plain.t.flatMap((c, i) => (c === 'door' ? [i] : [])), [3 * 7 + 6], 'its one gap, to the first room');
    // east, the toad asleep with its key, and the stairs behind the golden door
    assert.equal(g.level.toadRoom, 2);
    assert.deepEqual(toadRoom.nb, { n: null, e: null, s: null, w: 0 });
    assert.ok(toadRoom.toad.asleep && toadRoom.toad.key);
    assert.equal(toadRoom.t[toadRoom.toad.y * 7 + toadRoom.toad.x], 'floor', 'the toad sleeps in the dirt');
    assert.equal(toadRoom.grass, 'purple');
    assert.ok(toadRoom.t.includes('grass'));
    const { x, y, room } = g.level.stairs;
    assert.equal(room, 2);
    assert.equal(levelDistances(g.level, g.level.entrance, { locked: true })[room][y * 7 + x], -1);
    assert.ok(levelDistances(g.level)[room][y * 7 + x] > 0);
    // every open cell of the floor can be reached
    const dist = levelDistances(g.level);
    g.level.rooms.forEach((r, k) => r.t.forEach((c, i) => {
      if (OPEN.includes(c)) assert.ok(dist[k][i] >= 0, `seed ${seed} room ${k} cell ${i}`);
    }));
  }
});

const eventLabels = (g) => view(g).event.options.map((o) => o.label);
// what a page says under its title (a thing you walk into titles its page: top.test.mjs)
const eventLines = (g) => view(g).event.lines.filter((l) => !l.title).map((l) => l.text);

function chooseLabel(g, label) {
  const index = eventLabels(g).indexOf(label);
  assert.notEqual(index, -1, `option available: ${label}`);
  return act(g, { type: 'choose', index });
}

const STEPS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const OPEN = ['floor', 'grass', 'entrance'];

// Start one ordinary move from the encounter in the generated room.
function besideEncounter(kind = 'toad') {
  const g = armed(newGame({ edition: 'esoteric', seed: 7 }));
  g.room = g.level.toadRoom;
  const room = g.level.rooms[g.room];
  const target = room[kind];
  for (const [dir, [dx, dy]] of Object.entries(STEPS)) {
    const x = target.x - dx;
    const y = target.y - dy;
    if (!OPEN.includes(room.t[y * 7 + x]) || (x === room.toad.x && y === room.toad.y)) continue;
    [g.x, g.y] = [x, y];
    return { g, bump: () => act(g, { type: 'move', dir }), target };
  }
  assert.fail(`no clear step into ${kind}`);
}

test('holding on the toad observes it; one tap from across the room walks into its page', () => inTheLight(() => {
  for (const [kind, seed, firstLine] of [
    ['toad', 3, 'it sleeps ruefully, heaving muscles exposed. its rough breath catches and breaks, making strange vocal-like sounds'],
  ]) {
    const g = newGame({ edition: 'esoteric', seed });
    for (const dir of ['n', 'e', 'e', 'e']) act(g, { type: 'move', dir });
    const { x, y } = g.level.rooms[g.room][kind];
    const { player, turn } = view(g);
    assert.ok(Math.max(Math.abs(x - player.x), Math.abs(y - player.y)) > 2);
    act(g, { type: 'observe', x, y });
    assert.equal(view(g).event, null);
    assert.deepEqual(view(g).player, player);
    assert.equal(g.turn, turn + 1);

    act(g, { type: 'travel', x, y });
    for (let i = 0; i < 7 && view(g).going; i++) act(g, { type: 'continue' });
    assert.equal(eventLines(g)[0], firstLine);
    assert.equal(Math.max(Math.abs(x - g.x), Math.abs(y - g.y)), 1);
    assert.equal(view(g).going, false);
  }
}));

// Decisions 386 to 391: holding on a thing says one plain line, "entity, activity, kind of
// terrain its on", and the line changes as the thing does and as you learn.
function readoutGame() {
  const g = newGame({ edition: 'esoteric', seed: 7 });
  const room = g.level.rooms[g.room];
  [g.x, g.y] = [1, 3];
  const said = (x, y) => {
    act(g, { type: 'observe', x, y });
    return g.log.at(-1);
  };
  return { g, room, said };
}

test('the toad says one plain line: who, doing what, on what; never its locket, near or far', () => {
  const { g, room, said } = readoutGame();
  const toad = putToad(g, 5, 3, true);
  room.t[3 * 7 + 5] = 'floor';
  const observe = () => said(toad.x, toad.y).text;
  assert.equal(observe(), 'toad, sleeping, dirt');
  assert.equal(observe(), 'toad, sleeping, dirt');
  assert.deepEqual([view(g).log.at(-1).text, view(g).log.at(-1).count], ['toad, sleeping, dirt', 2], 'the same line again is counted');
  // "you only see the locket on the toad when you walk into it, never through observation"
  for (const x of [4, 3, 1]) {
    g.x = x;
    assert.equal(observe(), 'toad, sleeping, dirt', `from ${5 - x} steps`);
  }
  g.sensitivity = CONFIG.body.player.sensitivity + 10;
  assert.equal(observe(), 'toad, sleeping, dirt', 'whatever your sensitivity');
  assert.equal(said(toad.x, toad.y).kind, 'observe');
  assert.equal(view(g).stats.sensitivity, undefined, 'sensitivity is never shown');
  assert.equal(view(g).stats.speed, undefined, 'nor speed');
  assert.equal(view(g).event, null, 'observing never opens its page');
});

test('the toad’s line changes as it does: wounded, hostile once it is up, and the ground under it', () => inTheLight(() => {
  const { g, room, said } = readoutGame();
  const toad = putToad(g, 5, 3, true);
  toad.key = false;
  const observe = () => said(toad.x, toad.y).text;
  room.t[3 * 7 + 5] = 'grass';
  room.grass = 'glowing';
  assert.equal(observe(), 'toad, sleeping, grass');
  room.grass = 'purple';
  assert.equal(observe(), 'toad, sleeping, purplish grass');
  room.t[3 * 7 + 5] = 'floor';
  toad.hp -= 1;
  assert.equal(observe(), 'wounded toad, sleeping, dirt');
  toad.asleep = false; // awake, it attacks on sight: "toad, hostile, dirt" (decision 395)
  assert.match(observe(), /^wounded toad, hostile(, |$)/); // it has had its turn, and may have moved
  toad.hp = CONFIG.animals.toad.hp;
  assert.match(observe(), /^toad, hostile(, |$)/);
  room.t[toad.y * 7 + toad.x] = 'entrance'; // ground with no word of his: no ground part
  toad.asleep = true;
  assert.equal(observe(), 'toad, sleeping');
}));

test('the ground, a corpse and an item on the floor each say one plain line; a gap is the ground beside it; walls keep their slot', () => {
  const { g, room, said } = readoutGame();
  room.toad = null;
  room.t[3 * 7 + 3] = 'floor';
  room.t[3 * 7 + 4] = 'floor';
  room.t[3 * 7 + 5] = 'grass';
  assert.deepEqual([said(3, 3).text, said(3, 3).kind], ['dirt', 'observe']);
  assert.equal(said(5, 3).text, 'grass');
  room.corpses.push({ x: 3, y: 3, items: [] });
  assert.equal(said(3, 3).text, 'corpse, dirt');
  room.loose.push({ key: 'sword', x: 4, y: 3 });
  assert.equal(said(4, 3).text, 'sword, dirt');
  room.loose.push({ key: 'sword', x: 5, y: 3 });
  assert.equal(said(5, 3).text, 'sword, grass');
  assert.equal(said(g.x, g.y).text, TEXT.observe.you);
  const wall = room.t.findIndex((c, i) => c === 'wall' && view(g).cells[i].state === 'visible');
  assert.deepEqual([said(wall % 7, Math.floor(wall / 7)).text, g.log.at(-1).kind], [TEXT.observe.wall, 'slot']);
  // "gap in the wall will always be the same terrain it is adjacent to" (decision 393)
  [g.x, g.y] = [3, 3];
  room.loose.length = 0;
  room.corpses.length = 0;
  for (const [x, ground, word] of [[0, 'floor', 'dirt'], [6, 'grass', 'grass']]) {
    assert.equal(room.t[3 * 7 + x], 'door', 'the first room has a gap on each side');
    room.t[3 * 7 + (x ? x - 1 : 1)] = ground;
    assert.equal(said(x, 3).text, word);
  }
});

test('the golden door says its name', () => {
  const g = newGame({ edition: 'esoteric', seed: 7 });
  const { room: id, x, y } = g.level.golddoor;
  const room = g.level.rooms[id];
  g.room = id;
  room.toad = null;
  // stand on open ground beside it
  const side = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => [x + dx, y + dy]).find(([nx, ny]) => ['floor', 'grass'].includes(room.t[ny * 7 + nx]));
  [g.x, g.y] = side;
  act(g, { type: 'observe', x, y });
  assert.deepEqual([g.log.at(-1).text, g.log.at(-1).kind], ['golden door', 'observe']);
});

test('choosing to attack the sleeping toad strikes it and spends a turn', () => {
  const { g, target: toad, bump } = besideEncounter('toad');
  const hp = toad.hp, turn = g.turn;
  bump();
  const events = chooseLabel(g, 'attack the toad');
  assert.ok(events.some((e) => e.type === 'attack' && e.by === 'player' && e.hit));
  assert.equal(toad.hp, hp - playerDamage(g));
  assert.equal(toad.asleep, false);
  assert.equal(g.turn, turn + 1);
  assert.equal(view(g).event, null);
});

// December 2: his page under GOLDEN TOAD, "> listen more", then "bring back the old song".
// "the toad no longer has the locket. the locket is inside, when you kill it".
test('walking into the sleeping toad opens its page; listening brings its song a verse at a time, and the last listen wakes it', () => {
  const { g, target: toad, bump } = besideEncounter('toad');
  const turn = g.turn;
  bump();
  assert.equal(view(g).event.lines[0].text, 'golden toad');
  assert.ok(view(g).event.lines[0].title);
  assert.deepEqual(eventLines(g), ['it sleeps ruefully, heaving muscles exposed. its rough breath catches and breaks, making strange vocal-like sounds']);
  // "you cannot talk to it"; no choice here is said aloud; nothing of its locket
  assert.deepEqual(eventLabels(g), ['listen more', 'attack the toad', 'back']);
  assert.ok(view(g).event.options.every((o) => !o.said));
  chooseLabel(g, 'back');
  assert.equal(view(g).event, null);
  bump();
  // closer, and the first verse: one paragraph, in quotation marks
  chooseLabel(g, 'listen more');
  assert.deepEqual(view(g).event.lines.filter((l) => !l.title).map((l) => [l.text, l.passage]), [
    ['you get closer. you’re sure of it now, the toad is singing!', 1],
    ['"when I was small', 2],
    ['a mischievous girl did I love', 2],
    ['who I let open my mouth', 2],
    ['and she pulled out my tongue"', 2],
  ]);
  assert.ok(view(g).event.lines.every((l) => !l.song));
  assert.deepEqual(eventLabels(g), ['listen more', 'attack the toad', 'back']);
  chooseLabel(g, 'listen more');
  assert.deepEqual(eventLines(g), ['"and she didn\'t care', 'so she never knew', 'that my tongue grew back"', 'the toad stirs momentarily']);
  assert.equal(toad.stirred, true);
  chooseLabel(g, 'listen more');
  assert.deepEqual(eventLines(g), ['its voice becomes lower, almost like a growl', '"I changed for a long time', 'now I\'m coming back different"']);
  assert.equal(toad.asleep, true);
  chooseLabel(g, 'listen more');
  assert.deepEqual(eventLines(g), ['its eyelids flutter, then it sees you', 'immediately you know it is bloodthirsty']);
  assert.equal(toad.asleep, false);
  assert.deepEqual(eventLabels(g), ['back']);
  assert.equal(g.turn, turn, 'listening takes no turn');
  assert.equal(toad.key, true, 'its locket is still inside it');
});

// November 23: "the key should be in a locket, a locket that opens when you inspect it", and
// "objects that you gain that are noted in the status should be underlined and this opens up
// to their inventory page showing automatic inspect".
test('the toad killed leaves its golden key on its corpse (join ruling 31)', () => {
  const { g, target: toad, bump } = besideEncounter('toad');
  toad.hp = playerDamage(g);
  bump();
  chooseLabel(g, 'attack the toad');
  const room = g.level.rooms[g.room];
  assert.equal(room.toad, null);
  assert.deepEqual(room.corpses.at(-1).items, [{ key: 'key' }]);
});

// Walk into the floor's stairs down from just inside them.
function goDown(g) {
  const { room, x, y, side } = g.level.stairs;
  const [dx, dy] = STEPS[side];
  g.room = room;
  g.level.rooms[room].toad = null;
  [g.x, g.y] = [x - dx, y - dy];
  return act(g, { type: 'move', dir: side });
}

test('the esoteric stairs are always at the edge of the map, facing out of it, and walked into', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const g = newGame({ edition: 'esoteric', seed });
    for (let floor = 1; floor <= 4; floor++) {
      const { room, x, y, side } = g.level.stairs;
      const t = g.level.rooms[room].t;
      const size = Math.sqrt(t.length);
      const at = (cx, cy) => (cx < 0 || cy < 0 || cx >= size || cy >= size ? null : t[cy * size + cx]);
      const [dx, dy] = STEPS[side];
      assert.equal(at(x, y), 'stairs');
      assert.ok(OPEN.includes(at(x - dx, y - dy)), `seed ${seed} floor ${floor}: open ground inside`);
      assert.equal(at(x + dx, y + dy), null, 'at the edge of the map, facing out of it');
      for (const [px, py] of dx ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]) assert.equal(at(x + px, y + py), 'wall', 'walls either side');
      if (floor === 1) assert.equal(levelDistances(g.level, g.level.entrance, { locked: true })[room][y * size + x], -1);
      assert.ok(levelDistances(g.level)[room][y * size + x] > 0);
      const depth = g.depth;
      assert.ok(goDown(g).some((e) => e.type === 'descend'));
      assert.equal(g.depth, depth + 1);
    }
  }
  const look = { size: 7, key: 3, cells: Array.from({ length: 49 }, () => visible('wall')) };
  const marks = [[3, 6], [3, 0], [0, 3], [6, 3]].map(([x, y]) => paintEsoteric(visible('stairs'), x, y, look).mask);
  assert.equal(new Set(marks).size, 4, 'each side turns the treads to narrow toward its own edge');
});

// The ways into a cell from the four squares beside it: those that are open ground.
const waysIn = (t, size, x, y) =>
  Object.values(STEPS).filter(([sx, sy]) => {
    const [nx, ny] = [x + sx, y + sy];
    return nx >= 0 && ny >= 0 && nx < size && ny < size && OPEN.includes(t[ny * size + nx]);
  }).length;

test('going down, you arrive just inside stairs up on the other side of the screen, going the same way; up takes you back', () => {
  let mirrored = 0;
  let floors = 0;
  for (let seed = 1; seed <= 25; seed++) {
    const g = newGame({ edition: 'esoteric', seed });
    for (let floor = 1; floor <= 4; floor++) {
      const above = g.level;
      const { room, x, y, side } = above.stairs;
      const [dx, dy] = STEPS[side];
      const [ix, iy] = [x - dx, y - dy];
      assert.equal(waysIn(above.rooms[room].t, Math.sqrt(above.rooms[room].t.length), x, y), 1, `seed ${seed} floor ${floor}: stairs down have one way in`);
      goDown(g);
      assert.equal(g.depth, floor + 1);
      const size = Math.sqrt(g.level.rooms[g.room].t.length);
      const here = g.level.rooms[g.room].t;
      const up = here.indexOf('upstairs');
      assert.ok(up >= 0);
      const [upx, upy] = [up % size, Math.floor(up / size)];
      assert.ok(upx === 0 || upy === 0 || upx === size - 1 || upy === size - 1, 'stairs up at the edge of the map');
      assert.ok(!(upx === 0 || upx === size - 1) || !(upy === 0 || upy === size - 1), 'never in a corner');
      assert.equal(waysIn(here, size, upx, upy), 1, `seed ${seed} floor ${floor + 1}: stairs up have one way in`);
      // you arrive on that one way in
      assert.equal(Math.abs(g.x - upx) + Math.abs(g.y - upy), 1, 'you arrive just inside the stairs up');
      assert.ok(OPEN.includes(here[g.y * size + g.x]));
      // across the screen from the stairs down above, in the same row or column, and you
      // come out going the way you went in (decision 340)
      const across = side === 'e' || side === 'w';
      floors++;
      if (upx === (across ? size - 1 - x : x) && upy === (across ? y : size - 1 - y)) {
        mirrored++;
        assert.deepEqual([g.x, g.y], [upx + dx, upy + dy], `seed ${seed} floor ${floor + 1}: going the same way`);
      }
      // every open cell of the floor can be reached
      const dist = levelDistances(g.level);
      g.level.rooms.forEach((r, k) => r.t.forEach((c, i) => {
        if (OPEN.includes(c)) assert.ok(dist[k][i] >= 0, `seed ${seed} floor ${floor + 1} room ${k} cell ${i}`);
      }));
      // back up, to just inside the stairs down above, the floor as it was; and down again
      const below = g.level;
      const s2 = Object.entries(STEPS).find(([, [sx, sy]]) => g.x + sx === upx && g.y + sy === upy)[0];
      assert.ok(act(g, { type: 'move', dir: s2 }).some((e) => e.type === 'ascend'));
      assert.equal(g.depth, floor);
      assert.equal(g.level, above);
      assert.deepEqual([g.room, g.x, g.y], [room, ix, iy]);
      goDown(g);
      assert.equal(g.level, below, 'the floor below is kept');
      assert.deepEqual([g.x, g.y], [g.level.entrance.x, g.level.entrance.y], 'down again, just inside the same stairs up');
    }
  }
  assert.ok(mirrored >= floors * 0.95, `the stairs up across from the stairs down on ${mirrored} of ${floors} floors`);
  const look = { size: 7, key: 3, cells: Array.from({ length: 49 }, () => visible('wall')) };
  const down = paintEsoteric(visible('stairs'), 3, 6, look).mask;
  const up = paintEsoteric(visible('upstairs'), 3, 6, look).mask;
  assert.notEqual(up, down);
  assert.equal(up, paintEsoteric(visible('stairs'), 3, 0, look).mask, 'up widens toward its edge');
});

// The ink of a stair mark, in the square as drawn on the screen: each rectangle as its
// depth in from the map's edge on that side and its span across.
function stairInk(mask, side) {
  const svg = decodeURIComponent(mask.slice('url("data:image/svg+xml,'.length, -2));
  const transform = svg.match(/transform="([^"]*)"/)[1];
  const turn = ([x, y]) => transform.startsWith('matrix') ? [x, 36 - y]
    : transform.startsWith('rotate(90') ? [36 - y, x]
      : transform.startsWith('rotate(-90') ? [y, 36 - x] : [x, y];
  const depth = { n: ([, y]) => y, s: ([, y]) => 36 - y, w: ([x]) => x, e: ([x]) => 36 - x }[side];
  const across = { n: ([x]) => x, s: ([x]) => x, w: ([, y]) => y, e: ([, y]) => y }[side];
  return [...svg.matchAll(/M([\d.]+) ([\d.]+)h([\d.]+)v([\d.]+)/g)].map((m) => {
    const [x, y, w, h] = m.slice(1).map(Number);
    const corners = [[x, y], [x + w, y + h]].map(turn);
    const ds = corners.map(depth), as = corners.map(across);
    return { near: Math.min(...ds), far: Math.max(...ds), from: Math.min(...as), to: Math.max(...as) };
  });
}

test('stairs shrink across and down, centred in the square: narrower at the edge going down, wider going up', () => {
  const look = { size: 7, key: 3, cells: Array.from({ length: 49 }, () => visible('wall')) };
  const span = (ink) => Math.max(...ink.map((r) => r.to)) - Math.min(...ink.map((r) => r.from));
  for (const [x, y, side] of [[3, 6, 's'], [3, 0, 'n'], [0, 3, 'w'], [6, 3, 'e']]) {
    for (const kind of ['stairs', 'upstairs']) {
      const ink = stairInk(paintEsoteric(visible(kind), x, y, look).mask, side);
      const nearest = Math.min(...ink.map((r) => r.near));
      const farthest = Math.max(...ink.map((r) => r.far));
      assert.ok(Math.abs(nearest - (36 - farthest)) < 0.01, `${kind} on ${side}: centred, as far from the edge as from the room`);
      assert.ok(farthest - nearest < 23, `${kind} on ${side}: shorter than the 25 rows drawn`);
      const from = Math.min(...ink.map((r) => r.from)), to = Math.max(...ink.map((r) => r.to));
      assert.ok(Math.abs(from - (36 - to)) < 0.01, `${kind} on ${side}: centred across`);
      const edgeTread = span(ink.filter((r) => r.far < nearest + 6));
      const roomTread = span(ink.filter((r) => r.near > farthest - 6));
      if (kind === 'stairs') assert.ok(edgeTread < roomTread, `stairs down on ${side} narrow toward the edge`);
      else assert.ok(edgeTread > roomTread, `stairs up on ${side} widen toward the edge`);
    }
  }
});

test('esoteric rooms come in many shapes, all whole, with walls round what is open', () => {
  const sizes = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const g = newGame({ edition: 'esoteric', seed });
    for (let floor = 1; floor <= 3; floor++) {
      goDown(g);
      for (const r of g.level.rooms) {
        const t = r.t;
        const size = Math.sqrt(t.length);
        const open = t.filter((c) => OPEN.includes(c)).length;
        sizes.add(open);
        t.forEach((c, i) => {
          const x = i % size;
          const y = Math.floor(i / size);
          // nothing open touches the void, and every void cell is away from open ground
          if (c !== 'void') return;
          for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
            const n = t[(y + dy) * size + x + dx];
            if (x + dx >= 0 && y + dy >= 0 && x + dx < size && y + dy < size) assert.ok(!OPEN.includes(n) && n !== 'door');
          }
        });
      }
    }
  }
  assert.ok([...sizes].some((n) => n <= 7), 'narrow rooms');
  assert.ok([...sizes].some((n) => n >= 20), 'wide rooms');
});
