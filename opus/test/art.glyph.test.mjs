// The glyph contract (ARCHITECTURE.md section 5): anything on the map carries a glyph, drawn as
// one of his drawings where it has been cut and as its character until then, never an error.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paintEsoteric, glyphInk, glyphMask } from '../esoteric/edition.js';
import { DRAWINGS, drawingMask } from '../esoteric/drawings.js';
import { COLOURS } from '../src/core/hooks.js';

const env = { size: 3, key: 1, cells: Array.from({ length: 9 }, () => ({ t: 'floor', state: 'visible' })) };
const on = (thing, state = 'visible') => ({ t: 'floor', state, thing });

test('his new drawings are not cut yet: a glyph that asks for one is drawn as its character', () => {
  assert.deepEqual(DRAWINGS, {});
  assert.equal(drawingMask(33), null);
  const p = paintEsoteric(on({ kind: 'animal', glyph: { char: 'b', drawing: 33, color: 'deep-yellow' } }), 1, 1, env);
  assert.equal(p.ch, 'b');
  assert.equal(p.mask, undefined);
  assert.equal(p.fg, 'var(--col-deep-yellow)');
});

test('a built drawing by name is his drawing; a char alone is the character', () => {
  assert.ok(glyphMask({ char: '%', drawing: 'corpse' }).startsWith('url('));
  assert.ok(glyphMask({ char: '~', drawing: 'rope' }).startsWith('url('));
  assert.equal(glyphMask({ char: '↑' }), null);
  const p = paintEsoteric(on({ kind: 'item', key: 'dagger', glyph: { char: '↑', ink: 'steel' } }), 1, 1, env);
  assert.equal(p.ch, '↑');
});

test('colour first, then ink; neither is chalk; remembered is dimmer', () => {
  assert.equal(glyphInk({ char: 'x', color: 'red', ink: 'steel' }), 'var(--col-red)');
  assert.equal(glyphInk({ char: 'x', ink: 'steel' }), 'var(--ink-steel)');
  assert.equal(glyphInk({ char: 'x', ink: 'toad' }), 'var(--toad)');
  assert.equal(glyphInk({ char: 'x' }), 'var(--ink-chalk)');
  const seen = paintEsoteric(on({ kind: 'item', key: 'x', glyph: { char: 'x', ink: 'wood' } }), 1, 1, env).fg;
  const remembered = paintEsoteric(on({ kind: 'item', key: 'x', glyph: { char: 'x', ink: 'wood' } }, 'remembered'), 1, 1, env).fg;
  assert.notEqual(seen, remembered);
});

test('a square of a kind with no built painting is drawn by its glyph; with none, a plain sign', () => {
  const p = paintEsoteric({ t: 'thorns', state: 'visible', glyph: { char: '"', color: 'deep-green' } }, 1, 1, env);
  assert.equal(p.ch, '"');
  assert.equal(paintEsoteric({ t: 'nothingYet', state: 'visible' }, 1, 1, env).ch, '?');
});

test('the screen has a colour for each of the eleven, dim white, and the four inks, in both looks', () => {
  const css = readFileSync(new URL('../esoteric/edition.css', import.meta.url), 'utf8');
  for (const name of [...COLOURS, 'dim-white']) assert.equal(css.match(new RegExp(`--col-${name}:`, 'g'))?.length, 2, name);
  for (const ink of ['steel', 'wood', 'chalk', 'flame']) assert.equal(css.match(new RegExp(`--ink-${ink}:`, 'g'))?.length, 2, ink);
});
