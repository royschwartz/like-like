// Wear in use and the magic weapons (part 07 rules 20, 24 to 29, 81 to 84): a blow of yours that
// lands wears the weapon by its kind; a slow weapon swings in two turns; reach strikes two squares
// off; armour turns blows and wears for it; glass thrown breaks; a battery thrown may lose a
// charge; a magic weapon's power comes with a blow that lands, it does double to its bane's lord,
// half to its own colour's, and broken it is the ordinary weapon it looks like.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { KINDS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { animalsIn } from '../src/sys/animals/api.js';
import { againstLord, lordHarm, wearOnLord, turnBlow, landPower } from '../src/sys/items/api.js';
import { abilityIds } from '../src/core/abilities.js';

const labels = (g) => view(g).event?.options.map((o) => o.label) ?? [];
const choose = (g, label) => act(g, { type: 'choose', index: labels(g).indexOf(label) });
// Beside the golden toad on level 1, awake, tough, with a weapon in your hands.
function besideToad(key, more = {}) {
  const g = newGame({ seed: 21 });
  goToLevel(g, 1, 5, 4, 5);
  const toad = animalsIn(currentRoom(g))[0];
  Object.assign(toad, { x: 5, y: 5, hp: 500, asleep: false, calm: false });
  g.hp = g.maxHp = 500;
  g.items = [{ key, at: 'hand', inHand: true, ...more }];
  return { g, toad };
}
const withRow = (key, over, fn) => {
  const was = { ...KINDS.items[key] };
  Object.assign(KINDS.items[key], over);
  try {
    return fn();
  } finally {
    KINDS.items[key] = was;
  }
};

test('a blow that lands wears the weapon by its use; said when it does; broken, no better than bare hands', () => {
  withRow('dagger', { use: 1 }, () => {
    const { g, toad } = besideToad('dagger');
    const dagger = g.items[0];
    let landed = 0;
    for (let k = 0; k < 20 && (dagger.ruin ?? 0) < 3; k++) {
      const ev = act(g, { type: 'move', dir: 'e' });
      if (ev.some((e) => e.type === 'attack' && e.by === 'player' && e.hit)) landed++;
      g.energy = 8;
      toad.hp = 500;
    }
    assert.equal(dagger.ruin, 3, 'worn to broken');
    assert.ok(landed >= 3);
    assert.ok(g.log.some((l) => l.text === TEXT.items.log.breaks('dagger', 'broken')));
  });
  // with its ordinary chance, a dagger lasts many blows
  const { g } = besideToad('dagger');
  for (let k = 0; k < 20; k++) {
    act(g, { type: 'move', dir: 'e' });
    g.energy = 8;
  }
  assert.ok((g.items[0].ruin ?? 0) <= 1);
});

test('a slow weapon swings in two turns; reach strikes two squares off, the square between open', () => {
  const { g } = besideToad('sledgehammer');
  const turn = g.turn;
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.turn - turn, 2, 'the sledgehammer: two turns');
  const r = besideToad('steelSpear');
  [r.g.x, r.g.y] = [3, 5];
  // the star's list (the row has two places; the thorns beside offer their cut first)
  assert.ok(abilityIds(r.g).includes('strike'), 'two squares off: strike');
  const ev = act(r.g, { type: 'ability', id: 'strike' });
  assert.ok(ev.some((e) => e.type === 'attack' && e.by === 'player'));
  r.g.items = [{ key: 'dagger', at: 'hand', inHand: true }];
  assert.ok(!abilityIds(r.g).includes('strike'), 'no reach, no strike');
});

test('armour turns a blow by its cover, and the piece that turned it may wear', () => {
  const g = newGame({ seed: 3 });
  g.items = [];
  assert.equal(turnBlow(g), false, 'nothing on: nothing turned');
  g.items = [{ key: 'breastplate', at: 'worn', inHand: false }];
  let turned = 0;
  let wore = 0;
  for (let k = 0; k < 400; k++) {
    if (turnBlow(g)) turned++;
    if (g.items[0].ruin) wore++;
    delete g.items[0].ruin;
  }
  assert.ok(Math.abs(turned / 400 - 0.35) < 0.07, `${turned} of 400 at cover 35`);
  assert.ok(wore > 2 && wore < 30, `plate wears a step one turned blow in ten: ${wore}`);
  g.items[0].ruin = 3;
  assert.equal(turnBlow(g), false, 'broken, it turns nothing');
});

test('glass thrown breaks; a battery thrown may lose a charge', () => {
  const g = newGame({ seed: 5 });
  g.items = [{ key: 'vial', at: 'hand', inHand: true, liquid: { what: 'x', color: 'red', doses: 1 } }];
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 0 });
  choose(g, TEXT.items.item.throw);
  act(g, { type: 'travel', x: g.x, y: g.y - 2 });
  const vial = currentRoom(g).loose.find((it) => it.key === 'vial');
  assert.equal(vial.ruin, 3, 'broken at once');
  assert.ok(g.log.some((l) => l.text === TEXT.items.log.breaks('vial', 'broken')));
  // batteries: a quarter of throws lose a charge
  let lost = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const h = newGame({ seed });
    h.items = [{ key: 'battery', at: 'hand', inHand: true, charges: 8 }];
    act(h, { type: 'menu', id: 'inv' });
    act(h, { type: 'choose', index: 0 });
    choose(h, TEXT.items.item.throw);
    act(h, { type: 'travel', x: h.x, y: h.y - 2 });
    if (currentRoom(h).loose.find((it) => it.key === 'battery').charges === 7) lost++;
  }
  assert.ok(lost > 15 && lost < 50, `${lost} of 120`);
});

test('against a lord: double from its bane, half from its own colour or its kin, plain from the rest; nothing ordinary', () => {
  // the levels' three lords (opus-levels 1.1): the Lantern (light yellow), the Shell (black), the Guide (violet)
  assert.equal(againstLord({ key: 'deepGreenStaff' }, 'light-yellow'), 2);
  assert.equal(againstLord({ key: 'lightGreenSickle' }, 'black'), 2);
  assert.equal(againstLord({ key: 'fleshMace' }, 'violet'), 2);
  assert.equal(againstLord({ key: 'lightYellowSword' }, 'light-yellow'), 0.5, 'its own colour');
  assert.equal(againstLord({ key: 'deepYellowSling' }, 'light-yellow'), 0.5, 'its kin');
  assert.equal(againstLord({ key: 'redAxe' }, 'violet'), 1);
  assert.equal(againstLord({ key: 'axe' }, 'violet'), 0, 'an ordinary weapon does nothing');
  assert.equal(againstLord({ key: 'redAxe', ruin: 3 }, 'light-blue'), 0, 'broken, its power is gone');
  const g = newGame({ seed: 1 });
  assert.equal(lordHarm(g, { key: 'redAxe' }, 'light-blue'), 8, '4 at strength 10, doubled');
  assert.equal(lordHarm(g, { key: 'blackKnife' }, 'black'), 1, 'half of 2, never less than 1');
});

test('a magic weapon\'s power comes with the blow: fire one more, sleep a breath, weight a square back', () => {
  const { g, toad } = besideToad('redAxe');
  const before = toad.hp;
  const ev = act(g, { type: 'move', dir: 'e' });
  const blow = ev.find((e) => e.type === 'attack' && e.by === 'player');
  if (blow.hit) assert.equal(before - toad.hp, blow.dmg + 1, 'the red axe burns: one more');
  assert.ok(g.sys.items.powers.red || !blow.hit, 'seen once it lands');
  const room = currentRoom(g);
  toad.energy = 5;
  landPower(g, { key: 'deepGreenStaff' }, room, toad, []);
  assert.equal(toad.energy, 4, 'deep green: a breath');
  withRow('deepBlueHammer', {}, () => {
    const was = { ...KINDS.items.deepBlueHammer };
    const r = besideToad('deepBlueHammer');
    // until it throws back (one blow in three)
    for (let k = 0; k < 30 && r.toad.x === 5; k++) landPower(r.g, { key: 'deepBlueHammer' }, currentRoom(r.g), r.toad, []);
    assert.ok(r.toad.x === 6 || r.toad.hp < 500, 'thrown back a square, or into the wall for one more');
    assert.deepEqual(KINDS.items.deepBlueHammer, was);
  });
});

test('a magic weapon broken loses its power for good: the ordinary weapon of its kind', () => {
  const g = newGame({ seed: 2 });
  const it = { key: 'fleshMace', ruin: 2 };
  let wore = false;
  for (let k = 0; k < 60 && !wore; k++) {
    g.said = 0; // each blow its own action
    wore = wearOnLord(g, it);
  }
  assert.ok(wore, 'a blow on a lord wears it one time in five');
  assert.equal(it.key, 'mace');
  assert.equal(it.was, 'fleshMace');
  assert.equal(it.ruin, 3);
  assert.ok(g.log.some((l) => l.text === TEXT.items.log.powerGone));
  assert.equal(againstLord(it, 'violet'), 0);
});

// the numbers it reads, for the record
test('the numbers: cover at most 60, a lord wears a magic weapon one blow in five', () => {
  assert.equal(CONFIG.items.cover.most, 60);
  assert.equal(CONFIG.items.magic.lordWear, 0.2);
});
