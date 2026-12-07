// The glyph contract (ARCHITECTURE.md section 5): anything on the map carries a glyph, drawn as
// one of his drawings where it has been cut and as its character otherwise, never an error.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paintEsoteric, glyphInk, glyphMask, inlineGlyph } from '../esoteric/edition.js';
import { drawingMask } from '../esoteric/drawings.js';
import { COLOURS } from '../src/core/hooks.js';

const env = { size: 3, key: 1, cells: Array.from({ length: 9 }, () => ({ t: 'floor', state: 'visible' })) };
const on = (thing, state = 'visible') => ({ t: 'floor', state, thing });

test('a glyph whose drawing is not there is drawn as its character, in its colour', () => {
  assert.equal(drawingMask('no-such-drawing'), null);
  const p = paintEsoteric(on({ kind: 'animal', glyph: { char: 'b', drawing: 'no-such-drawing', color: 'deep-yellow' } }), 1, 1, env);
  assert.equal(p.ch, 'b');
  assert.equal(p.mask, undefined);
  assert.equal(p.fg, 'var(--col-deep-yellow)');
});

test('his new drawings are cut: a glyph that asks for one by number or name is drawn with it', () => {
  for (const drawing of [33, '33', 'ladder', 'lord-3', 'fire', 'water', 'squeezer']) {
    const p = paintEsoteric(on({ kind: 'item', key: 'x', glyph: { char: '/', drawing, ink: 'wood' } }), 1, 1, env);
    assert.equal(p.ch, '', String(drawing));
    assert.ok(p.mask.startsWith('url("data:image/svg+xml'), String(drawing));
  }
});

test('a built drawing by name is his drawing; a char alone is the character', () => {
  assert.ok(glyphMask({ char: '%', drawing: 'corpse' }).startsWith('url('));
  assert.ok(glyphMask({ char: '~', drawing: 'rope' }).startsWith('url('));
  assert.ok(glyphMask({ char: '¤', drawing: 'lantern' }).startsWith('url('));
  assert.equal(glyphMask({ char: '↑' }), null);
  const p = paintEsoteric(on({ kind: 'item', key: 'dagger', glyph: { char: '↑', ink: 'steel' } }), 1, 1, env);
  assert.equal(p.ch, '↑');
});

test('colour first, then ink; neither is the drawing\'s own colour, else chalk; remembered is dimmer', () => {
  assert.equal(glyphInk({ char: 'x', color: 'red', ink: 'steel' }), 'var(--col-red)');
  assert.equal(glyphInk({ char: 'x', ink: 'steel' }), 'var(--ink-steel)');
  assert.equal(glyphInk({ char: 'x', ink: 'toad' }), 'var(--toad)');
  assert.equal(glyphInk({ char: 'x' }), 'var(--ink-chalk)');
  // the join's section 6: fire is red, the crystalline wall white, a ladder in wood
  assert.equal(glyphInk({ char: '^', drawing: 'fire' }), 'var(--col-red)');
  assert.equal(glyphInk({ char: '*', drawing: 37 }), 'var(--col-white)');
  assert.equal(glyphInk({ char: '/', drawing: 'ladder' }), 'var(--ink-wood)');
  assert.equal(glyphInk({ char: '~', drawing: 'rope' }), 'var(--ink-chalk)'); // a built drawing has no colour of its own
  const seen = paintEsoteric(on({ kind: 'item', key: 'x', glyph: { char: 'x', ink: 'wood' } }), 1, 1, env).fg;
  const remembered = paintEsoteric(on({ kind: 'item', key: 'x', glyph: { char: 'x', ink: 'wood' } }, 'remembered'), 1, 1, env).fg;
  assert.notEqual(seen, remembered);
});

test('a square of a kind with no built painting is drawn by the art\'s look, else its glyph, else a plain sign', () => {
  // thorns have a look: his drawing 40, in the system's colour where it gives one
  const thorns = paintEsoteric({ t: 'thorns', state: 'visible', glyph: { char: '"', color: 'light-green' } }, 1, 1, env);
  assert.ok(thorns.mask);
  assert.equal(thorns.fg, 'var(--col-light-green)');
  assert.equal(paintEsoteric({ t: 'thorns', state: 'visible' }, 1, 1, env).fg, 'var(--col-deep-green)');
  // a kind the art has no look for: its glyph
  const odd = paintEsoteric({ t: 'slope', state: 'visible', glyph: { char: '/', color: 'dim-white' } }, 1, 1, env);
  assert.equal(odd.ch, '/');
  assert.equal(paintEsoteric({ t: 'nothingYet', state: 'visible' }, 1, 1, env).ch, '?');
});

test('a dim glyph is drawn dim, a flickering one flickers; a character keeps its size', () => {
  const dim = paintEsoteric(on({ kind: 'lord', glyph: { char: '&', drawing: 'lord-1', color: 'white', dim: true } }), 1, 1, env);
  assert.ok(dim.dim);
  assert.match(dim.fg, /color-mix/);
  assert.ok(paintEsoteric(on({ kind: 'lord', glyph: { char: '&', color: 'white', flicker: true } }), 1, 1, env).flicker);
  assert.equal(paintEsoteric(on({ kind: 'animal', glyph: { char: 'h', color: 'light-yellow', size: 'small' } }), 1, 1, env).size, 'small');
  assert.equal(paintEsoteric(on({ kind: 'animal', glyph: { char: 't', ink: 'toad', size: 'medium' } }), 1, 1, env).size, undefined);
});

test('a glyph in a page line: its drawing and colour, or its character', () => {
  const crown = inlineGlyph({ char: '&', drawing: 'lord-7', cut: 'upper', color: 'light-yellow' });
  assert.ok(crown.mask.startsWith('url('));
  assert.equal(crown.fg, 'var(--col-light-yellow)');
  assert.equal(inlineGlyph({ char: '?', color: 'red' }).ch, '?');
});

test('the screen has a colour for each of the eleven, dim white, and the four inks, in both looks', () => {
  const css = readFileSync(new URL('../esoteric/edition.css', import.meta.url), 'utf8');
  for (const name of [...COLOURS, 'dim-white']) assert.equal(css.match(new RegExp(`--col-${name}:`, 'g'))?.length, 2, name);
  for (const ink of ['steel', 'wood', 'chalk', 'flame']) assert.equal(css.match(new RegExp(`--ink-${ink}:`, 'g'))?.length, 2, ink);
});
