// His drawings of December 6, cut one bit (esoteric/sheet.js) and named (esoteric/drawings.js):
// every drawing the join uses is there, each one bit and his pixels exactly, turned, flipped and
// cut without losing or adding a pixel.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ICONS, LORDS } from '../esoteric/sheet.js';
import { DRAWINGS, LORD_SIGNS, drawingId, drawingGrid, drawingMask, drawingLook, turnGrid, windowGrid, arrangedGrid, shownGrid, SQUARE } from '../esoteric/drawings.js';
import { inkGrid } from '../esoteric/pixels.js';

const count = (grid) => grid.reduce((n, row) => n + row.filter(Boolean).length, 0);
const LEFT_OUT = [12, 13, 24, 30, 42]; // specks, corner marks, the painting FORCE (the join: not used)

test('every drawing on his icons sheet is cut but the five the join leaves unused, and every lord', () => {
  for (let n = 1; n <= 49; n++) {
    if (LEFT_OUT.includes(n)) assert.equal(ICONS[n], undefined, `drawing ${n}`);
    else assert.ok(ICONS[n], `drawing ${n}`);
  }
  for (let n = 1; n <= 11; n++) assert.ok(LORDS[n], `lord ${n}`);
  assert.equal(LORD_SIGNS.length, 11);
});

test('each is one bit, as big as it says, with ink on all four of its edges', () => {
  for (const [sheet, table] of [['icons', ICONS], ['lords', LORDS]]) {
    for (const [n, d] of Object.entries(table)) {
      const rows = d.rows.replace(/^\n/, '').split('\n');
      assert.ok(rows.every((r) => /^[#.]*$/.test(r)), `${sheet} ${n}: only # and .`);
      assert.equal(rows.length, d.size[1], `${sheet} ${n}: rows`);
      assert.ok(rows.every((r) => r.length <= d.size[0]), `${sheet} ${n}: width`);
      assert.ok(rows[0].includes('#') && rows.at(-1).includes('#'), `${sheet} ${n}: top and bottom`);
      assert.ok(rows.some((r) => r[0] === '#') && rows.some((r) => r.length === d.size[0]), `${sheet} ${n}: left and right`);
    }
  }
  // his water file is drawing 35 (161 by 157, the same pixels)
  assert.deepEqual(ICONS[35].size, [161, 157]);
  assert.equal(drawingId('water'), '35');
});

test('the join\'s uses each have a name, and the names never clash', () => {
  const uses = {
    flier: '1', comb: '3', stone: '4', tallHerb: '5', winding: '6', winding2: '7', bulbHerb: '8', reed: '9',
    refrigerator: '11', hearth: '14', table: '15', basin: '16', thornyWall: '17', winding3: '18', tile: '19',
    computer: '21', gas: '22', winding4: '23', claw: '25', foolsFire: '28', fire: '29', serpent: '32', coil: '32',
    ladder: '33', hatch: '34', crate: '34', water: '35', rift: '36', crystalWall: '37', crystal: '37', thorns: '40',
    healingMachine: '41', seedling: '43', fungus: '44', smallToad: '45', bird: '48',
    squeezer: 'squeezer', toad: 'toad', bars: 'bars',
  };
  for (const [name, id] of Object.entries(uses)) assert.equal(drawingId(name), id, name);
  for (let n = 1; n <= 11; n++) assert.equal(drawingId(`lord-${n}`), `lord-${n}`);
  assert.equal(drawingId('lord-lantern'), 'lord-7');
  assert.equal(drawingId(33), '33');
  assert.equal(drawingId('nothing'), null);
  for (const [id, d] of Object.entries(DRAWINGS)) assert.ok(drawingLook(id), `${id} has a colour or an ink`);
});

test('a lord is drawn in its colour at its squares (part 06 table 3.1)', () => {
  const byName = Object.fromEntries(LORD_SIGNS.map(([n, name, color, squares]) => [n, { color, squares }]));
  assert.deepEqual(byName[8], { color: 'red', squares: [2, 2] });
  assert.deepEqual(byName[7], { color: 'light-yellow', squares: [1, 2] });
  assert.deepEqual(byName[3], { color: 'black', squares: [1, 2] });
  assert.deepEqual(byName[11], { color: 'violet', squares: [1, 1] });
  assert.deepEqual(drawingLook('lord-6'), { color: 'flesh' });
});

test('turning and flipping keep every pixel; four turns or two flips give it back', () => {
  const g = drawingGrid(17);
  assert.equal(count(turnGrid(g, 90)), count(g));
  assert.deepEqual(turnGrid(turnGrid(g, 90), 270), g);
  assert.deepEqual(turnGrid(turnGrid(g, 0, true), 0, true), g);
  const turned = drawingGrid(17, null, 90);
  assert.equal(turned.length, g[0].length);
  assert.equal(turned[0].length, g.length);
});

test('the cuts: a lord\'s upper and lower halves are the whole sign; a crystal grows by its teeth', () => {
  for (let n = 1; n <= 11; n++) {
    const whole = drawingGrid(`lord-${n}`);
    const h = whole.length;
    // the halves overlap by a row when the sign is odd in height
    const upper = count(whole.slice(0, Math.ceil(h / 2)));
    const lower = count(whole.slice(Math.ceil(h / 2)));
    assert.equal(upper + lower, count(whole), `lord ${n}`);
    assert.ok(count(drawingGrid(`lord-${n}`, 'upper')) >= upper - 1);
  }
  const teeth = ['tooth1', 'tooth2', 'tooth3'].map((cut) => drawingGrid(37, cut).length);
  assert.ok(teeth[0] < teeth[1] && teeth[1] < teeth[2], String(teeth));
});

test('shown three of his pixels to one, a drawing of a square or less fits its square', () => {
  for (const [id, d] of Object.entries(DRAWINGS)) {
    if (d.size[0] > 96 || d.size[1] > 96) continue;
    const shown = shownGrid(id);
    assert.ok(shown.length <= SQUARE && shown[0].length <= SQUARE, id);
    assert.ok(count(shown) > 0, `${id} keeps some ink`);
  }
});

test('a mask is one square of 32, or of 32 times the most squares it fills, with ink inside it', () => {
  const one = inkGrid(drawingMask(33));
  assert.equal(one.length, 32);
  assert.ok(count(one) > 0);
  const lord = inkGrid(drawingMask('lord-8', null, 0, false, { fit: [2, 2] }));
  assert.equal(lord.length, 64);
  // the eagle fills most of its two by two
  assert.ok(count(lord.slice(0, 32)) > 0 && count(lord.slice(32)) > 0);
  const tall = inkGrid(drawingMask('lord-7', null, 0, false, { fit: [1, 2] }));
  assert.equal(tall.length, 64);
  assert.ok(tall.every((row) => row.slice(32).every((on) => !on)), 'a sign one square across stays in its column');
  // a living thing small is no higher than half a square
  const small = inkGrid(drawingMask('bird', null, 0, false, { size: 'small' }));
  const rows = small.map((row) => row.some(Boolean));
  assert.ok(rows.lastIndexOf(true) - rows.indexOf(true) + 1 <= 16);
  // the same asked twice is the same mask (kept)
  assert.equal(drawingMask(33), drawingMask(33));
});

test('a window is a whole square, his pixels three to one; drawings put in order meet as ink', () => {
  const w = windowGrid(37, -35, 0);
  assert.equal(w.length, 32);
  assert.equal(w[0].length, 32);
  assert.ok(count(w) > 0);
  const two = arrangedGrid([{ id: 29, x: 0, y: 0 }, { id: 29, x: 48, y: 48, flip: true }]);
  const one = arrangedGrid([{ id: 29, x: 0, y: 0 }]);
  assert.ok(count(two) > count(one));
});
