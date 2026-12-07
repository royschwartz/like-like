// The wave B merge (ARCHITECTURE.md section 18): what matter, magic and the lords answer of each
// other and of the body, the environment, daily life and the animals.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act } from '../src/game.js';
import { KINDS, ask, first, on as onHook, HOOKS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { currentRoom } from '../src/core/world.js';
import { harm, apply } from '../src/sys/body/api.js';
import { noAir } from '../src/sys/environment/api.js';
import { stanceOf, bySpell } from '../src/sys/animals/api.js';
import { lordHarm } from '../src/sys/items/api.js';
import * as magic from '../src/sys/magic/api.js';
import { setOn } from '../src/sys/magic/state.js';
import { mr } from '../src/sys/matter/state.js';
import { plantAt } from '../src/sys/matter/api.js';
import { helplessWhy, strikeLord, jump, depthNow } from '../src/sys/lords/api.js';

const besideToad = () => {
  const g = newGame({ seed: 11 });
  const room = g.levels[1].rooms.find((r) => r.animals?.some((a) => a.kind === 'goldenToad'));
  const toad = room.animals.find((a) => a.kind === 'goldenToad');
  goToLevel(g, 1, room.id, toad.x - 1, toad.y);
  g.event = null;
  return { g, toad, room };
};
const wait = (g, n = 1) => {
  for (let k = 0; k < n; k++) act(g, { type: 'wait' });
};

test('luck turns a blow that would kill you whole (the body asks `magic.spare`)', () => {
  const { g, toad } = besideToad();
  magic.addLuck(g, 1);
  const hp = g.hp;
  const r = harm(g, g, { much: 99, kind: 'sharp', by: toad });
  assert.equal(r.turned, true);
  assert.equal(g.hp, hp);
  assert.equal(magic.luckOf(g), 0, 'a point spent');
  const r2 = harm(g, g, { much: 99, kind: 'sharp', by: toad });
  assert.equal(r2.died, true, 'with no luck it kills');
});

test('the long breath: dead air does not choke you while it stands (`breath.held`)', () => {
  const run = (held) => {
    const { g } = besideToad();
    const room = currentRoom(g);
    if (held) setOn(g, 'longBreath', { until: g.turn + 50 });
    let airless = false;
    for (let k = 0; k < 16; k++) {
      room.gas = { ...(room.gas ?? {}), deadAir: 8 };
      wait(g);
      airless ||= noAir(g);
    }
    return airless;
  };
  assert.equal(run(false), true, 'without it, no air');
  assert.equal(run(true), false, 'held, the air does not matter');
});

test('the kinds that live beside the lords keep a home a lord haunts (`life.spoiled`)', () => {
  const g = newGame({ seed: 3 });
  const dog = g.levels[11].rooms.flatMap((r) => r.animals ?? []).find((a) => a.kind === 'darkDog');
  const hare = g.levels[1].rooms.flatMap((r) => r.animals ?? []).find((a) => a.kind === 'hare');
  const room = g.levels[11].places[dog.room];
  assert.ok(ask('life.spoiled', g, dog, room, 'haunted', []).some(Boolean));
  assert.ok(!ask('life.spoiled', g, hare, room, 'haunted', []).some(Boolean));
  assert.ok(!ask('life.spoiled', g, dog, room, 'flooded', []).some(Boolean));
});

test('matter answers magic: a plant bears now and is spent; an essence let out as gas; the union worked out', () => {
  const { g } = besideToad();
  const room = currentRoom(g);
  mr(room).plants.push({ key: 'fortuneHerb', x: g.x, y: g.y });
  g.items = [];
  assert.equal(first('magic.bear', g, { room, x: g.x, y: g.y, animal: null, ask: true }, []), true);
  assert.equal(first('magic.bear', g, { room, x: g.x, y: g.y, animal: null, taint: { color: 'deep-green', weight: 'plain' } }, []), true);
  assert.ok(g.items.some((it) => it.key === 'fortuneHerb' && it.taint?.color === 'deep-green'), 'what it bore, in your hands');
  assert.equal(plantAt(room, g.x, g.y), null, 'the plant spent');
  assert.equal(first('magic.essence', g, { room, x: g.x, y: g.y, color: 'red', much: 'slight', turns: 10 }, []), true);
  assert.ok((room.gas?.essenceRed ?? 0) > 0, 'red gas in the room');
  const herb = (key) => ({ key, age: 0 });
  const u = first('magic.union', g, [herb('fortuneHerb'), herb('fortuneHerb')]);
  assert.ok(u?.color && u.word, JSON.stringify(u));
  assert.equal(g.log.filter((l) => /quench/.test(l.text)).length, 0, 'worked out, nothing said');
});

test('the wild heart: the toad, enraged, fights you, the nearest', () => {
  const { g, toad, room } = besideToad();
  toad.asleep = false;
  toad.calm = true;
  const ev = [];
  for (const h of HOOKS['magic.enraged'] ?? []) h.fn(g, toad, 50, ev);
  assert.equal(stanceOf(g, room, toad), 'fight');
});

test('the animals: the voice of peace\'s slip riles, the gaze of justice\'s makes its blows sure', () => {
  const { g, toad } = besideToad();
  bySpell(g, 'rile', toad, 50);
  bySpell(g, 'sure', toad, 20);
  assert.ok(toad.sys.animals.riled > g.turn);
  assert.ok(toad.sys.animals.sure > g.turn);
});

test('the lords answer magic: held, read, marked; a coming is told; love is not felt on the unnoticed', () => {
  const g = newGame({ seed: 7 });
  const guide = g.lords.find((L) => L.kind === 'impersonalGuide');
  goToLevel(g, guide.depth, guide.room, 4, 4);
  g.event = null;
  assert.equal(first('magic.holdLord', g, guide, 3, []), true);
  assert.equal(helplessWhy(g, guide), 'held');
  const words = first('magic.readLord', g, guide);
  assert.equal(words.length, 4, words.join(', '));
  assert.ok(guide.seenThrough);
  // the gaze of justice: the blow lands, a magic weapon's does 1 more
  guide.helpless = {};
  guide.asleep = false;
  assert.equal(first('magic.markLord', g, guide, 20, []), true);
  g.items = [{ key: 'fleshMace', at: 'hand', inHand: true }];
  const before = guide.hp;
  strikeLord(g, guide, []);
  const n = lordHarm(g, g.items[0], KINDS.lords.impersonalGuide.color, KINDS.lords.impersonalGuide.resists);
  assert.equal(before - guide.hp, n + 1);
  // a lord coming onto your level is told (the vertical gaze listens)
  const heard = [];
  onHook('lords.coming', (gg, info) => heard.push(info));
  const lantern = g.lords.find((L) => L.kind === 'awareLantern');
  lantern.force = 8;
  jump(g, lantern, { depth: g.depth, room: g.room, x: 2, y: 2 }, []);
  assert.ok(heard.some((h) => h.lord === lantern && h.depth === g.depth));
  // unnoticed, your love is not felt: its sleep is as deep as with none
  const shell = g.lords.find((L) => L.kind === 'namelessShell');
  goToLevel(g, shell.depth, shell.room === 1 ? 2 : 1, 3, 3);
  g.event = null;
  g.love = 0;
  const none = depthNow(g, shell);
  g.love = 60;
  const loved = depthNow(g, shell);
  apply(g, g, { line: 'unnoticed', does: 'adds', long: { dose: 50 }, source: 'test' });
  const hidden = depthNow(g, shell);
  assert.ok(loved < none, 'love felt makes it lighter');
  assert.equal(hidden, none, 'unnoticed, none felt');
});

test('a live thing that crawls out of a pocket goes back to its stock in the room (`items.crawledOut`)', async () => {
  const { crawlOut } = await import('../src/sys/items/live.js');
  const { stockAt } = await import('../src/sys/life/api.js');
  const { g } = besideToad();
  const room = currentRoom(g);
  const s0 = stockAt(room, 'worms');
  if (s0) s0.now = 0;
  const it = { key: 'worms', at: 'pocket' };
  g.items.push(it);
  crawlOut(g, it, g.items, []);
  assert.ok(!g.items.includes(it));
  assert.equal(stockAt(room, 'worms').now, 1, 'one helping, hidden in the room');
});
