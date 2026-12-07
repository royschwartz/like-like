// Part 03's catalogue as rows of the creature table, and the level files' placement of them (wave B
// creatures): every kind a row with its size, colour, sign, health, blow, temper, senses, nature and
// words; a placement of one, a group, a mixed pair, a cluster, a stock of small things; and how an
// animal stands on the map (its sign's size) and reads when held on.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { KINDS, PLACERS } from '../src/core/hooks.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { goToLevel } from '../src/core/ways.js';
import { idx as IDX } from './helpers.mjs';
import { placeAt, animalsOf, animalsIn, NATURES, smallIn, roomPoints } from '../src/sys/animals/api.js';
import { inTheLight } from './helpers.mjs';

const ELEVEN = ['red', 'deep-yellow', 'light-yellow', 'light-green', 'deep-green', 'violet', 'flesh', 'deep-blue', 'light-blue', 'black', 'white'];
const TEMPERS = ['shy', 'calm', 'curious', 'playful', 'bold', 'fierce'];
const GRADES = ['none', 'dull', 'plain', 'keen'];
const HP = { small: [1, 4], medium: [5, 9], large: [12, 24] };

// The kinds of the catalogue (part 03, 3.0): 1 to 66, less the three passed to part 04 (53, 57, 60),
// the moon's pair two rows under one number.
const NUMBERS = Array.from({ length: 66 }, (_, k) => k + 1).filter((n) => ![53, 57, 60].includes(n));

test('every kind of part 03\'s catalogue is a row: 63 kinds, the moon\'s pair two rows', () => {
  const rows = Object.values(KINDS.creatures).filter((r) => r.no);
  const nos = new Set(rows.map((r) => r.no));
  assert.deepEqual([...nos].sort((a, b) => a - b), NUMBERS);
  assert.equal(rows.filter((r) => r.no === 13).length, 2, 'the blue dog and the flesh dog');
  for (const r of rows) {
    const at = `creatures.${r.key}`;
    assert.ok(['small', 'medium', 'large'].includes(r.size), `${at}.size`);
    assert.ok(ELEVEN.includes(r.color), `${at}.color`);
    assert.ok(typeof r.glyph?.char === 'string' && r.glyph.char.length === 1, `${at}: a sign of the font`);
    assert.ok(r.glyph.color || r.glyph.ink, `${at}: drawn in a colour or an ink`);
    const [lo, hi] = HP[r.size];
    // the catalogue's own numbers where it gives one outside its size's range: the toad, the rooted flower
    assert.ok((r.hp >= lo && r.hp <= hi) || ['goldenToad', 'fleshFlower'].includes(r.key), `${at}.hp ${r.hp} in ${lo}..${hi}`);
    assert.ok(['sharp', 'blunt', 'burning'].includes(r.blow.kind) && r.blow.much >= 0 && r.blow.lands >= 0 && r.blow.lands <= 1, `${at}.blow`);
    assert.ok(TEMPERS.includes(r.temper), `${at}.temper`);
    for (const s of ['sight', 'hearing', 'smell']) assert.ok(GRADES.includes(r.senses[s]), `${at}.senses.${s}`);
    assert.ok(NATURES[r.nature] || r.key === 'goldenToad', `${at}: its nature is defined`);
    assert.ok(TEXT.animals.name[r.key], `${at}: its name`);
    assert.ok(r.levels?.length === 2 && r.levels[0] >= 1 && r.levels[1] <= 12, `${at}.levels`);
    if (r.day) for (const f of ['foods', 'range', 'fill', 'gorge', 'firstHunger', 'hungryEvery', 'roam', 'steps', 'hp']) assert.ok(r.day[f] != null, `${at}.day.${f}`);
  }
});

test('his drawings where one fits, by number: the bird, bats, the urchin, the claw, the knotted loop, the small toad; the phoenix in flame', () => {
  const C = KINDS.creatures;
  for (const k of ['bird', 'blackBird', 'eagle', 'lanternBird', 'eternalBird', 'phoenix']) assert.equal(C[k].glyph.drawing, 48, k);
  assert.equal(C.bats.glyph.drawing, 1);
  assert.equal(C.urchin.glyph.drawing, 4);
  assert.equal(C.crayfish.glyph.drawing, 25);
  for (const k of ['thirstSerpent', 'sleepSerpent', 'bloodSerpent', 'doubleSerpent', 'circularSerpent']) assert.equal(C[k].glyph.drawing, 32, k);
  assert.equal(C.smallToad.glyph.drawing, 45);
  assert.equal(C.phoenix.glyph.ink, 'flame');
  // two kinds share a sign only in different colours or sizes (join section 6)
  const seen = new Map();
  for (const r of Object.values(C)) {
    const key = `${r.glyph.drawing ?? r.glyph.char}|${r.glyph.color ?? r.glyph.ink}|${r.size}`;
    assert.ok(!seen.has(key), `${r.key} and ${seen.get(key)} look alike`);
    seen.set(key, r.key);
  }
});

test('a placement: one, a group led by its first, a mixed pair, a cluster on one square, a den in another room', () => {
  const g = newGame({ seed: 3 });
  g.levels[1].places[1].animals = []; // level 1's own hare is at its form there (a square is one animal's)
  const [hare] = placeAt(g, 1, 'n', { animal: 'hare', at: [4, 2], roam: ['c', 'w', 'nw'] });
  assert.deepEqual([hare.kind, hare.room, hare.x, hare.y, hare.asleep], ['hare', 1, 4, 2, true]);
  assert.deepEqual(hare.roam, [4, 3, 0]);
  const flock = placeAt(g, 2, 'se', { animal: 'sheep', count: 3, at: [3, 3], asleep: false });
  assert.equal(flock.length, 3);
  assert.ok(flock[0].sys.animals.lead && !flock[1].sys.animals.lead, 'the first leads: the ram');
  assert.equal(new Set(flock.map((a) => a.sys.animals.group)).size, 1, 'one flock');
  assert.equal(new Set(flock.map((a) => `${a.x},${a.y}`)).size, 3, 'side by side, a square each');
  assert.ok(flock.every((a) => !a.asleep && a.calm), 'placed awake, it is about its day, not against you');
  const pair = placeAt(g, 2, 'c', { animal: ['blueDog', 'fleshDog'], at: [2, 2] });
  assert.deepEqual(pair.map((a) => a.kind), ['blueDog', 'fleshDog']);
  const bats = placeAt(g, 4, 'n', { animal: 'bats', count: 4, at: [2, 2] });
  assert.ok(bats.every((b) => b.x === 2 && b.y === 2), 'a cluster hangs as one bunch on one square');
  const [mole] = placeAt(g, 1, 'e', { animal: 'blindAnimal', at: [2, 3], home: { place: 'se', at: [2, 2] } });
  assert.deepEqual(mole.home, { room: 8, x: 2, y: 2 });
  const ids = g.levels.flatMap((l) => animalsOf(l)).map((a) => a.id);
  assert.equal(new Set(ids).size, ids.length, 'ids unique in the game');
  assert.throws(() => placeAt(g, 1, 'c', { animal: 'goblin', at: [2, 2] }), /no kind of animal/);
});

test('a room holds animals up to its points; a stock of small things in a room, on a square or over its ground', () => {
  const g = newGame({ seed: 3 });
  const room = g.levels[6].places[4];
  room.animals = []; // the room as if empty: level 6's file places its own there
  placeAt(g, 6, 'c', { animal: 'sheep', count: 3, at: [2, 2] });
  assert.equal(roomPoints(room), 6);
  assert.equal(CONFIG.animals.roomPoints, 6);
  g.levels[2].places[1].stocks = []; // the falls' own fish and leeches out (level 2's file): these alone
  PLACERS.small(g.levels[2], g.levels[2].places[1], { small: 'leeches', n: 3 });
  PLACERS.small(g.levels[2], g.levels[2].places[1], { small: 'hornets', at: [5, 5], n: 5 });
  const list = smallIn(g.levels[2].places[1]);
  // daily life's stocks since the wave B creatures merge: `now` its count, x set only on a square
  assert.deepEqual(list.map((p) => [p.kind, p.x ?? null, p.now, !!p.found]), [['leeches', null, 3, false], ['hornets', 5, 5, false]]);
  assert.throws(() => PLACERS.small(g.levels[2], g.levels[2].places[1], { small: 'dragons' }), /no small thing/);
});

test('on the map: its sign by size (a small one smaller than you); held on, its plain line, by its plain noun until you know it', () => {
  inTheLight(() => {
    const g = newGame({ seed: 4 });
    g.event = null;
    const [mouse] = placeAt(g, 1, 'n', { animal: 'dormouse', at: [4, 4] });
    const [ox] = placeAt(g, 1, 'n', { animal: 'uselessBull', at: [5, 5] });
    goToLevel(g, 1, 1, 1, 5);
    act(g, { type: 'wait' });
    const cells = view(g).cells;
    const h = cells[IDX(mouse.x, mouse.y)].thing;
    assert.equal(h.kind, 'animal');
    assert.equal(h.glyph.size, 'small');
    assert.equal(h.glyph.char, 'r');
    assert.equal(cells[IDX(ox.x, ox.y)].thing.glyph.size, 'large');
    act(g, { type: 'observe', x: mouse.x, y: mouse.y });
    const said = g.log.slice(-2).map((l) => l.text).join(' | ');
    assert.match(said, new RegExp(`${TEXT.animals.noun.dormouse ?? 'dormouse'}, sleeping, (grass|dirt)`), said);
  });
});
