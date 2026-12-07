// The contract every agent builds to (ARCHITECTURE.md): the registries, the kind tables, the
// text and the numbers gathered per system, and the line between the simulation and the screen.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { SYSTEMS as TEXT_SYSTEMS } from '../src/text/index.js';
import { SYSTEMS as CONFIG_SYSTEMS } from '../src/config/index.js';
import core from '../src/text/core.js';
import coreConfig from '../src/config/core.js';
import { KINDS, ABILITIES, PAGES, RUNS, OCCUPANTS, COLOURS, BUMPS, defineAbility, definePage, defineRun, defineKinds, defineTerrain, on, emit, ask } from '../src/core/hooks.js';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const SYSTEMS = ['waking', 'items', 'body', 'environment', 'life', 'animals', 'matter', 'lords', 'magic'];

// Every .js file under a folder of src/.
function files(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...files(p));
    else if (name.endsWith('.js')) out.push(p);
  }
  return out;
}
const SIM = [...['core', 'sys', 'text', 'config', 'levels'].flatMap((d) => files(join(SRC, d))), ...['game.js', 'grid.js', 'rng.js', 'fov.js', 'path.js', 'text.js', 'config.js'].map((f) => join(SRC, f))];

test('every system has its folder, api, text file, config file and test, listed once in the fixed index files', () => {
  assert.deepEqual(Object.keys(TEXT_SYSTEMS), SYSTEMS);
  assert.deepEqual(Object.keys(CONFIG_SYSTEMS), SYSTEMS);
  const index = readFileSync(join(SRC, 'sys/index.js'), 'utf8');
  const order = [...index.matchAll(/import '\.\/([a-z]+)\/index\.js'/g)].map((m) => m[1]);
  assert.deepEqual(order, SYSTEMS, 'sys/index.js imports every system in the fixed order');
  const tests = readdirSync(fileURLToPath(new URL('.', import.meta.url)));
  for (const s of SYSTEMS) {
    for (const f of ['index.js', 'api.js']) assert.ok(statSync(join(SRC, 'sys', s, f)).isFile(), `sys/${s}/${f}`);
    assert.ok(statSync(join(SRC, 'text', `${s}.js`)).isFile(), `text/${s}.js`);
    assert.ok(statSync(join(SRC, 'config', `${s}.js`)).isFile(), `config/${s}.js`);
    assert.ok(tests.some((t) => t.startsWith(`${s}.`) && t.endsWith('.test.mjs')), `a test/${s}.*.test.mjs`);
  }
});

test('TEXT and CONFIG: the engine\'s keys and the systems\' never clash', () => {
  for (const s of SYSTEMS) {
    assert.ok(!(s in core), `TEXT core has no key ${s}`);
    assert.ok(!(s in coreConfig), `CONFIG core has no key ${s}`);
    assert.equal(TEXT[s], TEXT_SYSTEMS[s]);
    assert.equal(CONFIG[s], CONFIG_SYSTEMS[s]);
  }
});

test('every ability has one of the eleven colours, a label and a run', () => {
  assert.equal(COLOURS.length, 11);
  assert.ok(Object.keys(ABILITIES).length >= 10);
  for (const [id, a] of Object.entries(ABILITIES)) {
    assert.ok(COLOURS.includes(a.color), `${id}: ${a.color}`);
    assert.equal(typeof a.label, 'function', `${id}: a label`);
    assert.equal(typeof a.run, 'function', `${id}: a run`);
  }
  assert.throws(() => defineAbility({ id: 'wait', color: 'red', run() {} }), /twice/);
  assert.throws(() => defineAbility({ id: 'contract.nocolour', color: 'magenta', run() {} }), /eleven/);
});

test('every kind row has its required fields and a glyph with a character; its words are in its owner\'s text', () => {
  for (const [key, row] of Object.entries(KINDS.terrain)) {
    for (const f of ['walk', 'sight', 'corner', 'lie', 'fly', 'bump']) assert.equal(typeof row[f], 'boolean', `terrain.${key}.${f}`);
    if (row.bump) assert.equal(typeof BUMPS[key], 'function', `terrain.${key}: walked into, so it has a bump`);
    if (row.glyph) assert.ok(typeof row.glyph.char === 'string' && row.glyph.char.length, `terrain.${key}: a glyph char`);
  }
  const KIND = ['weapon', 'clothing', 'armor', 'pack', 'vessel', 'food', 'book', 'tool', 'light', 'battery', 'material', 'none'];
  for (const [key, row] of Object.entries(KINDS.items)) {
    assert.ok(KIND.includes(row.kind), `items.${key}.kind`);
    assert.ok(['tiny', 'small', 'medium', 'large', 'extra large'].includes(row.size), `items.${key}.size`);
    assert.ok(typeof row.glyph?.char === 'string' && row.glyph.char.length, `items.${key}: a glyph char`);
    assert.ok(row.glyph.color || row.glyph.ink, `items.${key}: a colour or an ink`);
    assert.ok(TEXT.items.thing[key] != null, `items.${key}: its name in TEXT.items.thing`);
    assert.ok(TEXT.items.slot[key] != null || ['shirt', 'pants'].includes(key), `items.${key}: what it is in TEXT.items.slot`);
  }
  for (const table of ['creatures', 'materials', 'lords', 'acts', 'conditions', 'gases', 'waters', 'passages', 'rooms', 'tendencies']) {
    assert.equal(typeof KINDS[table], 'object', `KINDS.${table} exists`);
  }
  for (const [key, row] of Object.entries(KINDS.creatures)) assert.ok(row.glyph?.char, `creatures.${key}: a glyph char`);
  assert.throws(() => defineKinds('items', [{ key: 'dagger' }]), /twice/);
  assert.throws(() => defineTerrain('floor', {}), /twice/);
});

test('everything drawn on the map in a game has a glyph with a character', () => {
  for (const occ of OCCUPANTS) assert.equal(typeof occ.view, 'function', `${occ.layer}: a view`);
  const layers = OCCUPANTS.map((o) => o.layer);
  // ARCHITECTURE.md 2.8 and 3.7: the lords' layer stands between you and the animals (wave B lords)
  assert.deepEqual(layers, ['you', 'lord', 'animal', 'item', 'corpse'], 'in order: you, lords, animals, items, corpses');
});

test('pages and runs: registered once; a page\'s choices name runs that exist', async () => {
  assert.throws(() => definePage('hole', {}), /twice/);
  assert.throws(() => defineRun('back', () => {}), /twice/);
  for (const id of ['waking', 'psyche', 'stats', 'options', 'abilities', 'hole', 'sense', 'toad', 'chest', 'closet', 'putBack', 'inventory', 'item', 'throw', 'loot']) {
    assert.ok(PAGES[id], `page ${id}`);
  }
  // play a while and look at every choice offered
  const { newGame, act, view } = await import('../src/game.js');
  const { randomActions } = await import('./helpers.mjs');
  for (const seed of [1, 2, 3]) {
    const g = newGame({ seed, opening: seed === 1 });
    for (const a of randomActions(seed, 600)) {
      act(g, a);
      if (!g.event) continue;
      const { eventOptions } = await import('../src/core/pages.js');
      for (const o of eventOptions(g)) assert.equal(typeof RUNS[o.run], 'function', `${g.event.id}: run ${o.run}`);
      assert.ok(view(g));
    }
  }
});

test('hooks run in order; ask and emit', () => {
  const seen = [];
  on('contract.test', () => seen.push('b'), { order: 2 });
  on('contract.test', () => seen.push('a'), { order: 1 });
  on('contract.test', () => seen.push('c'), { order: 2 });
  emit('contract.test');
  assert.deepEqual(seen, ['a', 'b', 'c']);
  assert.equal(ask('contract.test').length, 3);
});

test('the simulation never touches the screen', () => {
  const screen = /from ['"][^'"]*(render|input|main|marks|palette)\.js['"]|from ['"][^'"]*esoteric\//;
  for (const f of SIM) assert.ok(!screen.test(readFileSync(f, 'utf8')), `${relative(SRC, f)} imports the screen`);
});

test('every terrain write goes through setTerrain (core/world.js)', () => {
  const write = /\.t\[[^\]]+\]\s*=(?!=)/;
  for (const f of SIM) {
    const name = relative(SRC, f);
    if (name === 'core/world.js') continue;
    const lines = readFileSync(f, 'utf8').split('\n').filter((l) => !l.trim().startsWith('//'));
    for (const l of lines) assert.ok(!write.test(l), `${name}: ${l.trim()}`);
  }
});

test('no words inside the logic: no quoted phrase of the player\'s in core or the systems', () => {
  // a crude net: a string literal of three or more words with spaces, outside text/
  const phrase = /'[a-z]+ [a-z]+ [a-z]+[^']*'/;
  for (const f of SIM.filter((p) => !p.includes('/text/') && !p.endsWith('text.js'))) {
    const name = relative(SRC, f);
    if (name.startsWith('levels/')) continue; // the level files' comments and pictures
    const lines = readFileSync(f, 'utf8').split('\n').filter((l) => !l.trim().startsWith('//') && !l.includes('throw new Error'));
    for (const l of lines) assert.ok(!phrase.test(l), `${name}: ${l.trim()}`);
  }
});
