import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../src/rng.js';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { isStep } from '../src/path.js';
import { randomAction, isLegalToadCell, logLines, idx, DIRS, STEP, S, masksOf, toadIn } from './helpers.mjs';
import { animalsIn, pointsOf } from '../src/sys/animals/api.js';
import { CONFIG as C } from '../src/config.js';
import { KINDS } from '../src/core/hooks.js';

const SEEDS = 30;
const STEPS = 3000;

function check(g, v, lastId) {
  const room = currentRoom(g);
  assert.equal(v.cells.length, S * S);
  const c = room.t[idx(g.x, g.y)];
  assert.ok(c !== 'wall' && c !== 'door' && c !== 'void' && c !== 'golddoor', `player on ${c}`);
  assert.ok(g.x > 0 && g.y > 0 && g.x < S - 1 && g.y < S - 1, 'player inside the room');
  // (a game lost ends at no hp, on its last page)
  assert.ok((v.stats.hp > 0 || (g.over === 'lost' && v.event?.id === 'end')) && v.stats.hp <= v.stats.maxHp, `hp ${v.stats.hp}`);
  assert.equal(v.cells.filter((cell) => cell.thing && cell.thing.kind === 'player').length, 1);
  assert.equal(v.cells[idx(v.player.x, v.player.y)].thing.kind, 'player');
  // everything drawn on the map has a character to fall back on (ARCHITECTURE.md 5.1)
  for (const cell of v.cells) if (cell.thing) assert.ok(typeof cell.thing.glyph?.char === 'string' && cell.thing.glyph.char.length > 0, 'a glyph with a char');
  let prev = lastId;
  for (const line of v.log) {
    assert.ok(Number.isInteger(line.id) && line.id > prev, 'log ids increase');
    assert.ok(typeof line.text === 'string' && line.text.length > 0, 'line text');
    prev = line.id;
  }
  assert.ok(Number.isInteger(v.fresh) && v.fresh <= prev, `fresh ${v.fresh}`);
  assert.equal(v.inv, null, 'no inventory screen: the inventory is a page');
  for (const r of g.level.rooms) {
    for (const t of animalsIn(r)) {
      assert.equal(t.room, r.id, 'an animal is listed in the room it is in');
      // open ground: floor, grass, or any ground or water a system defines (core's standable; the
      // level agents put the bird on reeds, the urchin in thorns, December 7)
      const k = KINDS.terrain[r.t[idx(t.x, t.y)]];
      assert.ok(['floor', 'grass'].includes(r.t[idx(t.x, t.y)]) || !!k?.ground || !!k?.env?.water, 'an animal on open ground');
      // (one below the ground, a rabbit in its warren, is under whatever stands at its mouth)
      if (!t.sys?.animals?.below) assert.equal(animalsIn(r).filter((a) => a.x === t.x && a.y === t.y && !a.sys?.animals?.below).length, 1, 'one animal to a square');
      if (t.kind === 'goldenToad') assert.ok(isLegalToadCell(g, r), 'toad on a legal cell, and not on you');
    }
    // each by its size (small 1, medium 2, large 4): the level agents' warrens and pairs of small kinds
    const points = animalsIn(r).reduce((n, a) => n + pointsOf(a), 0);
    assert.ok(points <= C.animals.roomPoints, 'a room holds its points at most');
  }
  // Nothing blinks.
  for (const cell of v.cells) assert.equal(cell.more, false);
  assert.equal(v.context.more, false);
  if (v.event) {
    const opts = v.event.options;
    assert.ok(opts.every((o) => o && typeof o.label === 'string' && o.label.length > 0), 'event options: a plain list');
    // the way back last, once; only the waking and the last page have none
    const backs = opts.filter((o) => o.kind === 'back').length;
    if (['waking', 'end'].includes(v.event.id)) assert.equal(backs, 0);
    else {
      assert.equal(opts[opts.length - 1].kind, 'back', `${v.event.id}: the way back last`);
      assert.equal(backs, 1);
    }
    if (opts.length) assert.ok(Number.isInteger(v.event.cursor) && v.event.cursor >= 0 && v.event.cursor < opts.length, 'event cursor on an option');
    assert.ok(v.event.lines.every((l) => typeof l.text === 'string' && l.text.length > 0));
    // (`now` may be one past the last: a choice that brought nothing new, as equip does)
    if (v.event.lines.length) assert.ok(v.event.now >= 0 && v.event.now <= 1 + Math.max(...v.event.lines.map((l) => l.passage)));
    assert.ok(!v.menu || ['corpse', 'sys'].includes(v.menu.id), 'pages keep the corpse\'s menu or the settings over them');
  }
  if (v.menu) {
    assert.equal(v.menu.options.length, 4);
    assert.equal(v.menu.options[3].kind, 'back');
    const at = v.menu.options[v.menu.cursor];
    assert.ok(at && !at.disabled, 'cursor on a choosable slot');
  }
  assert.equal(typeof v.going, 'boolean');
  if (v.going) assert.ok(!v.menu && !v.event, 'no travel under a menu or a page');
  assert.deepEqual(view(g), v, 'view is pure');
}

test('fuzz: random play never breaks the rules', () => {
  let depthMax = 0;
  let restarts = 0;
  let deaths = 0;
  let observed = 0;
  let events = 0;
  let mostSaid = 0;
  let travelled = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const g = newGame({ seed: seed * 7919 });
    const r = makeRng(seed);
    // Random play rarely finds the toad or gets past its door: start some games there.
    const tr = 5; // level 1's worm ground
    const toad = toadIn(g.level.places[tr]);
    if (seed % 3 === 1) {
      g.room = tr;
      const step = DIRS.map((d) => [toad.x + STEP[d][0], toad.y + STEP[d][1]]).find(([x, y]) =>
        ['floor', 'grass'].includes(currentRoom(g).t[idx(x, y)]),
      );
      if (!step) continue;
      [g.x, g.y] = step;
    } else if (seed % 3 === 2) {
      g.items.push({ key: 'key', inHand: false });
      const st = g.level.stairs.find((s) => s.way === 'down');
      g.room = st.place;
      [g.x, g.y] = [st.x - STEP[st.side][0], st.y - STEP[st.side][1]];
    }
    check(g, view(g), 0);
    for (let k = 0; k < STEPS; k++) {
      const action = randomAction(r);
      const from = g.nextLogId;
      const turn = g.turn;
      const ev = act(g, action);
      assert.ok(Array.isArray(ev));
      // a way shown or left to walk: legal steps over cells you could stand on, as far as
      // you know (a cell never seen is open ground)
      for (const e of ev) {
        // (the menu's change of look is a 'look' event too, with no path)
        if (!(e.type === 'look' && e.path) && e.type !== 'travel') continue;
        if (e.type === 'look') assert.equal(g.turn, turn, 'look is free');
        const room = currentRoom(g);
        const t = room.t.map((c, i) => (room.seen[i] ? c : 'floor'));
        let [x, y] = [g.x, g.y];
        for (const c of e.path) {
          const i = idx(c.x, c.y);
          assert.ok(!['wall', 'void', 'golddoor'].includes(t[i]), `path over ${t[i]}`);
          assert.ok(isStep(masksOf(t).corner, x, y, c.x, c.y), 'path: legal steps');
          [x, y] = [c.x, c.y];
        }
        // going on while there is a way left, or a last step into what it was sent to
        if (e.type === 'travel' && e.path.length) assert.ok(view(g).going);
      }
      // Two wrapped lines in all.
      const said = g.log.filter((l) => l.id >= from);
      assert.ok(said.length <= CONFIG.saysAtMost, `${JSON.stringify(action)} said ${said.length}: ${said.map((l) => l.text).join(' | ')}`);
      const statuses = said;
      const wrapped = statuses.reduce((sum, l) => sum + logLines(l.text), 0);
      // (an ability gained is said with what gained it, though the two run past two lines: as built)
      const gained = statuses.some((l) => l.text === TEXT.life.inspect.purple.gained || l.text.startsWith('gained new ability'));
      assert.ok(gained || wrapped <= CONFIG.saysAtMost, `${JSON.stringify(action)} said ${wrapped} wrapped lines: ${statuses.map((l) => l.text).join(' | ')}`);
      if (said.length > mostSaid) mostSaid = said.length;
      for (const l of said) assert.ok(logLines(l.text) <= 2, `too long for the log: ${l.text}`);
      if (said.length) assert.equal(view(g).fresh, said[0].id, 'fresh is the first line the action said');
      if (ev.some((e) => e.type === 'restart')) restarts++;
      if (ev.some((e) => e.type === 'death')) deaths++;
      if (ev.some((e) => e.type === 'observe')) observed++;
      if (ev.some((e) => e.type === 'travel' && e.path.length)) travelled++;
      if (ev.some((e) => e.type === 'event')) events++;
      check(g, view(g), 0);
      depthMax = Math.max(depthMax, g.depth);
    }
  }
  // The fuzz reached the interesting places.
  assert.ok(depthMax > 1, 'went down stairs');
  assert.ok(restarts > 0, 'restarted');
  assert.ok(deaths > 0, 'died');
  assert.ok(observed > 0, 'observed');
  assert.ok(travelled > 0, 'travelled more than a step');
  assert.ok(events > 0, 'opened an event');
  assert.equal(mostSaid, CONFIG.saysAtMost, 'some action said two lines');
});
