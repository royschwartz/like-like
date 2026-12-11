import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newGame, act, view, currentRoom, senseColor } from '../src/game.js';
import { ABILITIES, KINDS } from '../src/core/hooks.js';
import { buildDungeon } from '../src/levels/load.js';
import { worthSensing } from '../src/sys/environment/api.js';
import { TOP_FLOOR, setFurniture, putToad, toadIn, fxOf, bareLevelOne } from './helpers.mjs';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';

// level 1 as these tests were written on: the toad alone, nothing lying where you land
const start = () => bareLevelOne(newGame({ seed: 7, edition: 'esoteric' }));
// You wake with nothing (November 28); these take the chest's dagger, in hand.
const armed = (g) => {
  g.items.unshift({ key: 'dagger', inHand: true });
  return g;
};
const menu = (g, id) => act(g, { type: 'menu', id });
const back = (g) => act(g, { type: 'back' });
const lines = (g) => view(g).event.lines.map((line) => line.text);
const labels = (g) => view(g).event.options.map((o) => o.label);
const chooseLabel = (g, label, nth = 0) => act(g, { type: 'choose', index: labels(g).map((l, i) => (l === label ? i : -1)).filter((i) => i >= 0)[nth] });
// You perceive yourself, which observing yourself does (and so str and will, which the stat row
// does not show).
const selfSeen = (g) => act(g, { type: 'observe', x: g.x, y: g.y });

test('the esoteric attributes page shows the same masked or perceived stats as the player sees', () => {
  const g = start();
  g.hp = 2;
  for (const sensed of [false, true]) {
    // no sense in this edition: observing yourself shows your numbers
    if (sensed) selfSeen(g);
    const { turn, stats, log } = view(g);
    assert.deepEqual(menu(g, 'psy'), [{ type: 'event', id: 'psyche' }]);
    const wanted = (stat) => sensed ? g[stat] : TEXT.stat.unknown;
    // the stats on the stat row; titled attributes (December 4: "change psyche to attributes")
    assert.equal(TEXT.button.psyche, 'attributes');
    // then how tired you are and your state of mind, in words (part 08 B12, J11)
    assert.deepEqual(lines(g), [
      TEXT.button.psyche,
      `${TEXT.stat.love} ${wanted('love')}`,
      `${TEXT.stat.hp} ${stats.hp}/${stats.maxHp}`,
      TEXT.body.condition.rested,
      // calm, fed, rested and nothing worse than slight: content (part 08 J12)
      TEXT.body.condition.content,
      // the price of your next waking, under love, read when love is (O3)
      TEXT.body.waking(sensed ? 1 : TEXT.stat.unknown),
    ]);
    // more only while there is more to see: str and will, once you perceive yourself
    assert.deepEqual(labels(g), sensed ? [TEXT.menu.more, TEXT.menu.back] : [TEXT.menu.back]);
    assert.equal(view(g).event.out, false, 'its back is shown, even alone');
    if (sensed) {
      // all of them, on the page of all of them, under the same title
      chooseLabel(g, TEXT.menu.more);
      assert.equal(g.event.id, 'stats');
      assert.deepEqual(lines(g), [
        TEXT.button.psyche,
        `${TEXT.stat.str} ${wanted('str')}`,
        `${TEXT.stat.will} ${wanted('will')}`,
        `${TEXT.stat.love} ${wanted('love')}`,
        `${TEXT.stat.hp} ${stats.hp}/${stats.maxHp}`,
        TEXT.body.condition.rested,
        TEXT.body.condition.content,
        TEXT.body.waking(sensed ? 1 : TEXT.stat.unknown),
      ]);
      back(g);
      assert.equal(g.event.id, 'psyche');
    }
    act(g, { type: 'wait' });
    back(g);
    assert.equal(g.turn, turn);
    assert.equal(g.event, null);
    assert.equal(g.menu, null);
    assert.deepEqual(view(g).log, log);
  }
});

// December 4: "clicking on this entire bar will lead you to psyche", "we should only have more
// be there if there is indeed more to see", "change psyche to attributes". (Its memories half went
// with the story layer, December 6.)
test('the attributes: its stats and what ails you, a more only where there is more, then back', () => {
  const g = start();
  const parts = () => view(g).event.options.map((o) => [o.label, o.kind, o.part ?? null]);
  // with nothing more to see: only back, and it is shown
  menu(g, 'psy');
  assert.deepEqual(parts(), [[TEXT.menu.back, 'back', null]]);
  assert.equal(view(g).event.out, false);
  assert.equal(view(g).event.lines[0].text, TEXT.button.psyche);
  assert.equal(view(g).event.halves, undefined, 'one page, not in halves');
  // what ails you goes under the stats, on both pages
  g.body.injuries.leg = { kind: 'blunt', grade: 'plain', since: g.turn, left: 300, tended: {}, bled: 0, name: 'sprain' };
  back(g);
  menu(g, 'psy');
  assert.ok(lines(g).includes(TEXT.body.affliction.sprain));
  assert.deepEqual(labels(g), [TEXT.menu.back], 'an ailment is on the page already: no more for it');
  // the attributes' more: only while you perceive one the page does not show
  back(g);
  selfSeen(g);
  const seenAt = g.turn;
  menu(g, 'psy');
  assert.deepEqual(parts(), [[TEXT.menu.more, 'action', 1], [TEXT.menu.back, 'back', null]]);
  chooseLabel(g, TEXT.menu.more);
  assert.equal(g.event.id, 'stats');
  assert.equal(lines(g)[0], TEXT.button.psyche, 'the same title');
  assert.ok(lines(g).includes(`${TEXT.stat.str} ${g.str}`));
  assert.ok(lines(g).includes(`${TEXT.stat.will} ${g.will}`));
  assert.ok(lines(g).includes(TEXT.body.affliction.sprain));
  assert.equal(view(g).event.out, true, 'the page of all of them: only back, so none shown; a press takes it');
  act(g, { type: 'choose', index: 0 });
  assert.equal(g.event.id, 'psyche');
  assert.equal(g.event.cursor, 0, 'on the more it left by');
  back(g);
  g.body.injuries = {};
  // once you no longer perceive yourself, that more is gone
  while (g.turn < g.selfUntil) act(g, { type: 'wait' });
  assert.ok(g.turn > seenAt);
  menu(g, 'psy');
  assert.deepEqual(labels(g), [TEXT.menu.back]);
  back(g);
  assert.equal(g.event, null);
});

test('the options: from the square, the only options screen; return to the game, and the square again closes it', () => {
  const g = start();
  const turn = g.turn;
  assert.deepEqual(menu(g, 'options'), [{ type: 'event', id: 'options' }]);
  // the menu (December 5: "make the menu box, say menu")
  assert.deepEqual(lines(g), [TEXT.button.sys]);
  assert.deepEqual(labels(g), [TEXT.menu.restart, TEXT.menu.lookDark, TEXT.menu.outlines(g.outlines), TEXT.menu.return]);
  assert.equal(view(g).event.out, false);
  // a setting keeps the page open
  chooseLabel(g, TEXT.menu.lookDark);
  assert.equal(g.event.id, 'options');
  chooseLabel(g, TEXT.menu.return);
  assert.equal(g.event, null, 'return is to the game');
  menu(g, 'options');
  back(g); // Escape: return
  assert.equal(g.event, null);
  menu(g, 'options');
  menu(g, 'options');
  assert.equal(g.event, null, 'the square again closes it');
  assert.equal(g.turn, turn);
  // nothing from the map opens the memories by themselves any more
  assert.deepEqual(menu(g, 'memories'), []);
  assert.equal(g.event, null);
  // where the browser has full screen, the options offer it
  const f = newGame({ seed: 7, edition: 'esoteric', fullscreen: true });
  menu(f, 'options');
  assert.ok(labels(f).includes(TEXT.menu.fullScreen));
  assert.deepEqual(chooseLabel(f, TEXT.menu.fullScreen), [{ type: 'fullscreen', on: true }]);
});

// "return is ONLY in when options menu is clicked / otherwise >back is used" (December 4), and
// the menu's page is gone: no choice in the main game says menu.
test('no choice in the main game says menu, and only the options say return', () => {
  const g = armed(start());
  // yourself perceived, so the attributes' more is there
  selfSeen(g);
  const seen = [];
  const look = () => seen.push([g.event.id, labels(g)]);
  menu(g, 'psy');
  look();
  chooseLabel(g, TEXT.menu.more);
  look();
  back(g);
  back(g);
  menu(g, 'inv');
  look();
  act(g, { type: 'choose', index: 0 });
  look();
  back(g);
  back(g);
  assert.equal(g.event, null);
  menu(g, 'options');
  look();
  for (const [id, list] of seen) {
    assert.ok(!list.includes(TEXT.button.sys), `${id}: ${list}`);
    assert.equal(list.includes(TEXT.menu.return), id === 'options', `${id}: ${list}`);
  }
  // the inventory from the map: back is to the game
  back(g);
  menu(g, 'inv');
  chooseLabel(g, TEXT.menu.back);
  assert.equal(g.event, null);
});

test('psyche preserves a menu cursor through its own system menu', () => {
  // (The inventory is a page of its own now, with no stat row to open the psyche from.)
  for (const id of ['sys']) {
    const g = start();
    g.items.push({ key: 'key', inHand: false });
    menu(g, id);
    act(g, id === 'inv' ? { type: 'pick', index: 1 } : { type: 'move', dir: 'e' });
    const origin = view(g);
    assert.equal((origin.inv ?? origin.menu).cursor, 1);
    menu(g, 'psy');
    assert.equal(g.event.id, 'psyche');
    assert.equal(g.inv, null);
    assert.equal(g.menu, null);
    menu(g, 'sys');
    assert.equal(g.menu.cursor, 0, 'the system menu on this page starts fresh');
    back(g);
    assert.equal(g.event.id, 'psyche');
    back(g); // return
    assert.deepEqual(view(g), origin);
  }
});

test('restarting from psyche discards its originating inventory', () => {
  const g = start();
  menu(g, 'inv');
  menu(g, 'psy');
  menu(g, 'sys');
  act(g, { type: 'choose', index: 0 });
  assert.equal(g.inv, null);
  assert.equal(g.menu, null);
  assert.equal(g.event, null);
  menu(g, 'psy');
  back(g);
  assert.equal(g.inv, null);
});

test('the attributes have only back, shown, and can be reopened without taking a turn', () => {
  const g = start();
  const before = view(g);
  for (let i = 0; i < 2; i++) {
    menu(g, 'psy');
    assert.equal(g.event.id, 'psyche');
    assert.deepEqual(labels(g), [TEXT.menu.back], 'no more: there is no more to see');
    assert.equal(view(g).event.out, false, 'its back is shown');
    back(g);
    assert.deepEqual(view(g), before);
  }
});

// On to the next screen, on one with no choices.
const next = (g) => act(g, { type: 'next' });
// The waking up to where you open your eyes.
const wakeUp = (g) => ['title', 'stir', 'voice', 'open'].forEach(() => next(g));

test('the game begins in bed at the top, a screen at a time: rise, or sleep a little longer and dream', () => {
  const w = TEXT.waking;
  for (const seed of [7, 19, 39]) {
    for (const way of ['rise', 'escape', 'fight', 'accept']) {
      const g = newGame({ seed, edition: 'esoteric', opening: true });
      const { turn } = g;
      const at = [g.x, g.y];
      // A screen: its words, its choices, and no way back. Nothing moves you while it is up.
      const screen = (page, labels = [], lowered = false, words = w[page]) => {
        const v = view(g);
        assert.equal(v.event.id, 'waking');
        assert.deepEqual(lines(g), words);
        assert.equal(v.event.lowered, lowered);
        assert.ok(!('notes' in v.event), 'no music notes');
        assert.deepEqual(v.event.options.map((o) => o.label), labels);
        // its paragraphs as he wrote them; only the song is sung
        assert.deepEqual(v.event.lines.map((l) => l.passage), words.map((_, n) => n));
        assert.ok(v.event.lines.every((l) => l.song === (page === 'lines')));
        assert.deepEqual(back(g), []);
        act(g, { type: 'move', dir: 's' });
        act(g, { type: 'move', dir: 'n' });
        assert.deepEqual([g.x, g.y], at);
        if (labels.length) assert.deepEqual(next(g), [], 'a screen with choices waits for one');
        else {
          act(g, { type: 'context' });
          act(g, { type: 'choose', index: 0 });
        }
        assert.deepEqual(lines(g), words, 'still there');
      };
      // his song, with no notes over it, standing where it stood under them ("remove the notes
      // but keep the lines where they are vertically"); then the waking a screen at a time
      screen('lines', [], true);
      // plain words, as he chose them in the song study, with his "!"
      assert.deepEqual(w.lines, ['awake! sleeper', 'descend descend', 'find the crowns', 'spell them well']);
      // it comes a line at a time, each after the first at a press (December 1); the screen
      // after it fades in, slower
      assert.equal(view(g).event.song, true);
      assert.equal(view(g).event.fades, false);
      assert.equal(CONFIG.waking.song.goes, 0, 'black at once after "spell them well"');
      const { fast, rest, restAfter, paragraph, paragraphAfter } = CONFIG.waking.song;
      assert.ok(restAfter + rest > fast, '"you stir" all there first');
      assert.deepEqual([restAfter, rest, paragraphAfter, paragraph], [0, 2.4, 0, 2.4], 'the rest from 0, over 2.4');
      // the top floor, its one room, and nothing in the log
      assert.equal(g.depth, 0);
      assert.equal(currentRoom(g).style, 'tiled');
      assert.deepEqual(view(g).log, []);
      next(g);
      // the title, where the blank black screen was (December 2): LIKE LIKE in big letters,
      // the version smaller a space below, then the instructions, verbatim
      // ("it could be lower case, but still big"; "instructions: / tap to move, hold to observe")
      // (the fork's second line reads "opus", so the two games can be told apart)
      assert.deepEqual(w.title, ['like like', 'opus', 'instructions:', 'tap to move, hold to observe']);
      assert.deepEqual(lines(g), w.title);
      assert.deepEqual(view(g).event.options, []);
      assert.equal(view(g).event.page, 'title');
      assert.deepEqual(view(g).event.lines.map((l) => l.look), ['name', 'version', 'instructions', 'instructions']);
      assert.deepEqual(view(g).event.lines.map((l) => l.passage), [0, 1, 2, 2], 'the instructions together');
      assert.equal(view(g).event.fades, false);
      next(g);
      assert.equal(view(g).event.fades, true, 'the paragraph fades in');
      assert.equal(view(g).event.fast, 'you stir', 'just the words you stir fast');
      screen('stir');
      next(g);
      screen('voice');
      next(g);
      screen('open', [w.rise, w.sleep]);
      assert.deepEqual(w.open, ['you open your eyes, the dream receding momentarily']);
      // rising is a screen of its own: "your body feels exceedingly heavy >rise!" ("you resist
      // rising from your bed and get rise! instead", December 5), and the dream, being
      // interrupted, can still be had from it ("you should still get the sleep a little longer
      // option with rise! if the dream is been interrupted")
      const heavy = () => {
        act(g, { type: 'choose', index: 0 });
        assert.deepEqual(w.heavy, ['your body feels too heavy']);
        assert.equal(w.riseUp, 'rise!');
        screen('heavy', [w.riseUp, w.sleep]);
      };
      if (way === 'rise') {
        heavy();
        act(g, { type: 'choose', index: 0 });
      } else {
        // to the dream at once, or (fighting back) by the heavy body first
        if (way === 'fight') heavy();
        act(g, { type: 'choose', index: 1 });
        screen('dream', [w.escape, w.fight, w.accept]);
        // whichever you choose, it goes on the same; but if you tried to escape, "so you can't
        // escape" ("switch the intro text ... if you try to take that option", November 30)
        act(g, { type: 'choose', index: ['escape', 'fight', 'accept'].indexOf(way) });
        assert.equal(w.figure.length, 2);
        assert.match(w.figure[0], /so you don't try to escape or fight back\. the figure pushes/);
        // "remove - the form - replace with there is a wound, it is growing, so all may enter"
        // (December 1)
        assert.equal(w.figure[1], 'there is a wound, it is growing, all may enter', 'below "ribbonlike"'); // "remove so before 'all may enter'"
        assert.equal(w.escaped, w.figure[0].replace("so you don't try to escape or fight back", 'so you can’t escape or fight back'));
        // and fighting back too: "use can't instead of don't for fight back" (December 2)
        screen('figure', [], false, way === 'accept' ? w.figure : [w.escaped, w.figure[1]]);
        next(g);
        // "--- (next page)": the form entering your wound, then awake, on one screen
        assert.deepEqual(w.awake, ['as the form enters your wound you gasp with the weight', 'you are awake']);
        // the last screen has one choice: "when the dream is over you also get -- rise!"
        // (December 5; December 4 it was "> rise from your bed")
        screen('awake', [w.riseUp]);
        act(g, { type: 'choose', index: 0 });
      }
      // beside the bed ("you should start next to the bed not on it", December 3), with no
      // turn gone
      assert.equal(view(g).event, null);
      assert.equal(g.turn, turn);
      // and the first line in the log: "the initial event when you come out should be / you
      // stumble out of bed" (December 5)
      assert.equal(w.stumble, 'you step out of bed'); // December 11, was "stumble"
      assert.deepEqual(view(g).log.map((l) => l.text), [w.stumble]);
      const bed = fxOf(currentRoom(g), 'bed');
      assert.deepEqual([g.x, g.y], [bed.wake.x, bed.wake.y], 'beside the bed');
      assert.deepEqual(at, [bed.wake.x, bed.wake.y], 'and there all through the waking');
      assert.deepEqual(g.bed, { depth: 0, room: 4, x: 1, y: 1 });
      assert.deepEqual(g.items, []);
      // and there, there is no next screen
      assert.deepEqual(next(g), []);
      assert.equal(g.turn, turn);
    }
  }
});

test('the opening comes back on a restart, and never without being asked for', () => {
  const g = newGame({ seed: 7, edition: 'esoteric', opening: true });
  wakeUp(g);
  act(g, { type: 'context' }); // the keys' choice: rise from your bed
  act(g, { type: 'context' }); // and rise!
  assert.equal(view(g).event, null);
  menu(g, 'sys');
  const restart = view(g).menu.options.findIndex((o) => o && o.label === TEXT.menu.restart);
  act(g, { type: 'choose', index: restart });
  assert.equal(view(g).event?.id, 'waking');
  assert.equal(g.depth, 0);
  // a game made without it starts on the first floor, and so does its restart
  const plain = start();
  assert.equal(view(plain).event, null);
  assert.equal(plain.depth, 1);
  menu(plain, 'sys');
  act(plain, { type: 'choose', index: restart });
  assert.equal(view(plain).event, null);
});

test('the inventory is a page: its items listed, each its own page of choices', () => {
  const g = armed(start());
  const turn = g.turn;
  g.items.push({ key: 'worms', inHand: false });
  assert.deepEqual(menu(g, 'inv'), [{ type: 'event', id: 'inventory' }]);
  assert.equal(view(g).inv, null, 'not in the map any more');
  assert.deepEqual(lines(g), [TEXT.button.inventory]);
  const options = () => view(g).event.options.map((o) => [o.label, o.kind]);
  // items are things listed, not choices; back, to the game, is a choice
  assert.deepEqual(options(), [[TEXT.items.thing.dagger, 'item'], [TEXT.items.thing.worms, 'item'], [TEXT.menu.back, 'back']]);
  // the dagger's page: its name, how it is and what it is, at once; throw, drop, back, and
  // no inspect (December 3: "we are going to remove inspect option for items, they
  // automatically get inspected"). With nowhere to put it away, it stays in your hands: no
  // unequip (December 1)
  act(g, { type: 'choose', index: 0 });
  assert.equal(view(g).event.id, 'item');
  assert.deepEqual(lines(g), [TEXT.items.thing.dagger, TEXT.menu.at.hand, TEXT.items.slot.dagger, TEXT.items.inCondition(TEXT.items.condition.good)]);
  assert.equal(view(g).event.lines[1].bracket, true, 'in brackets: [in hand]');
  const labels = () => view(g).event.options.map((o) => o.label);
  assert.deepEqual(labels(), [TEXT.items.item.throw, TEXT.items.item.drop, TEXT.menu.back]);
  assert.ok(view(g).event.options.every((o) => o.kind !== 'item'), 'all choices');
  // back to the inventory, on the dagger; the worms cannot be held; their page says what they are
  back(g);
  assert.equal(view(g).event.id, 'inventory');
  assert.equal(view(g).event.cursor, 0);
  act(g, { type: 'choose', index: 1 });
  // worms are food (part 05 table 3.2: a quarter of a meal a helping): eat, after the item's own
  assert.deepEqual(labels(), [TEXT.items.item.throw, TEXT.items.item.drop, TEXT.menu.eat, TEXT.menu.back]);
  assert.deepEqual(lines(g), [TEXT.items.thing.worms, TEXT.items.slot.worms]);
  back(g);
  back(g);
  assert.equal(view(g).event, null);
  assert.equal(g.turn, turn, 'none of it takes a turn');
});

// Open the item page of item i, choose throw, and tap where (November 28: "you select an
// item to throw then where to throw it").
function throwIt(g, i, x, y) {
  menu(g, 'inv');
  act(g, { type: 'choose', index: i });
  const k = view(g).event.options.findIndex((o) => o.label === TEXT.items.item.throw);
  act(g, { type: 'choose', index: k });
  assert.equal(view(g).event, null, 'the map, to say where');
  assert.equal(view(g).aiming, true);
  return act(g, { type: 'travel', x, y });
}

// No weapon breaks while `fn` runs.
function unbreakable(fn) {
  const was = Object.fromEntries(Object.entries(KINDS.items).map(([k, row]) => [k, row.thrown]));
  for (const row of Object.values(KINDS.items)) row.thrown = 0;
  try {
    fn();
  } finally {
    for (const [k, p] of Object.entries(was)) KINDS.items[k].thrown = p;
  }
}

test('a thrown item lands where you tap, takes the turn, closes the pages, and is picked up by stepping on it', () => unbreakable(() => {
  for (const seed of [7, 19, 39]) {
    const g = armed(bareLevelOne(newGame({ seed, edition: 'esoteric' })));
    const turn = g.turn;
    throwIt(g, 0, g.x, g.y - 2);
    assert.equal(view(g).event, null);
    assert.equal(g.turn, turn + 1);
    assert.equal(g.items.length, 0);
    assert.equal(view(g).log.at(-1).text, TEXT.items.log.throws(TEXT.items.thing.dagger));
    const room = currentRoom(g);
    const [it] = room.loose;
    assert.equal(it.key, 'dagger');
    assert.deepEqual([it.x, it.y], [g.x, g.y - 2], `${seed}: where it was thrown`);
    const i = it.y * Math.sqrt(room.t.length) + it.x;
    const { kind, key, sort, glyph } = view(g).cells[i].thing;
    assert.deepEqual({ kind, key, sort }, { kind: 'item', key: 'dagger', sort: 'weapon' });
    assert.equal(glyph.char, '↑', 'his up arrow');
    // walk there and it is yours again, not in hand
    act(g, { type: 'travel', x: it.x, y: it.y });
    for (let k = 0; k < 10 && view(g).going; k++) act(g, { type: 'continue' });
    assert.deepEqual([g.x, g.y], [it.x, it.y]);
    assert.equal(room.loose.length, 0);
    assert.deepEqual(g.items, [{ key: 'dagger', at: 'hand', inHand: true }], 'into your hands');
    assert.ok(view(g).log.some((l) => l.text === TEXT.items.log.pickUp(TEXT.items.thing.dagger)));
  }
}));

test('thrown at the toad in sight: it wakes, the dagger wounds it, and lands where it is', () => unbreakable(() => {
  const g = armed(start());
  const room = currentRoom(g);
  const { size } = { size: Math.sqrt(room.t.length) };
  // a toad two squares away in the open
  const open = (x, y) => ['floor', 'grass'].includes(room.t[y * size + x]);
  let spot = null;
  for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!spot && open(g.x + dx, g.y + dy) && open(g.x + dx / 2, g.y + dy / 2)) spot = [g.x + dx, g.y + dy];
  const toad = putToad(g, spot[0], spot[1], true);
  Object.assign(toad, { hp: 20, carries: [] });
  throwIt(g, 0, spot[0], spot[1]);
  assert.equal(toad.asleep, false);
  assert.ok(toad.hp < 20, 'wounded');
  assert.deepEqual(room.loose.map((it) => [it.key, it.x, it.y]), [['dagger', spot[0], spot[1]]]);
  assert.ok(view(g).log.some((l) => l.text.startsWith(`the ${TEXT.items.thing.dagger} hits the toad`)));
}));

// December 3: "I want to have a sense ability that opens up a subpage when you use it", four
// paragraphs, "sight / sounds / smell / feel of air"; "yes the slashes change", "4 paragraphs go
// on one page", "build it how you can we'll fill in as it goes". Later that day: "we should
// change things when you sense you get ambient details not so much descriptions of what is the
// room", with the chamber's four lines, and "sensing should also create a screen of different
// color. rooms project a color which can clue you into things".
const sensed = (g) => {
  act(g, { type: 'ability', id: 'sense' });
  return view(g).event.lines.map((l) => l.text);
};
const awake = (seed = 7) => {
  const g = newGame({ seed, edition: 'esoteric', opening: true });
  for (let k = 0; k < 4; k++) act(g, { type: 'next' });
  act(g, { type: 'choose', index: 0 }); // rise from your bed
  act(g, { type: 'choose', index: 0 }); // rise!
  return g;
};

test('sense: a page of four paragraphs, the top chamber as he wrote it, ambient; a turn; a press anywhere goes back', () => {
  const g = awake();
  const room = currentRoom(g);
  setFurniture(room, { chest: TOP_FLOOR.chest, closet: TOP_FLOOR.closet });
  // offered on the map until you have sensed the room, in a place of its own, not one of the
  // two beside wait
  assert.deepEqual(view(g).sense, { id: 'sense', label: TEXT.context.sense, color: ABILITIES.sense.color });
  assert.ok(!view(g).abilities.some((a) => a.id === 'sense'));
  [g.x, g.y] = [3, 3];
  const turn = g.turn;
  const chamber = [
    'the chamber is plain',
    'the silence is heavy',
    'the smell is one of an inhabited room. people leave trails',
    'the air is warm, thick, uncomfortable',
  ];
  assert.deepEqual(sensed(g), chamber);
  assert.equal(g.turn, turn + 1, 'a turn');
  const v = view(g);
  assert.equal(v.event.id, 'sense');
  assert.deepEqual(v.event.lines.map((l) => l.passage), [0, 1, 2, 3], 'a paragraph each, no title');
  assert.ok(!v.event.lines.some((l) => l.slot), 'what he has not written is left off');
  assert.equal(v.event.out, true, 'nothing at its foot: a press anywhere goes back');
  assert.equal(v.sense, null, 'not offered on a page');
  act(g, { type: 'back' });
  assert.equal(view(g).event, null);
  // sensed, the room has nothing new to show, so sense is not offered, on the map or in the
  // list, and not done (December 5: "hide sense if sense would reveal nothing new")
  assert.equal(view(g).sense, null);
  act(g, { type: 'menu', id: 'act' });
  assert.ok(!view(g).event.options.some((o) => o.label === TEXT.context.sense));
  act(g, { type: 'back' });
  const after = g.turn;
  assert.deepEqual(act(g, { type: 'ability', id: 'sense' }), []);
  assert.equal(g.turn, after);
  // ambient: nothing of what stands in the room, wherever you stand and whatever you can see,
  // so it is not offered again for any of it
  setFurniture(room, { chest: { x: 5, y: 1 }, closet: { x: 4, y: 2 } });
  for (const [x, y] of [[3, 3], [5, 2], [1, 5]]) {
    [g.x, g.y] = [x, y];
    assert.equal(view(g).sense, null, `${x},${y}`);
  }
  // and what it shows is the same
  delete room.sensedAs;
  assert.deepEqual(sensed(g), chamber);
  act(g, { type: 'back' });
  for (const word of ['bed', 'closet', 'chest', 'hole', 'lit']) assert.ok(!chamber.join(' ').includes(word), word);
});

test('sense: the room below, his lines, ambient; the slash changes with the room; the unwritten rooms show what is written', () => {
  const g = bareLevelOne(newGame({ seed: 7, edition: 'esoteric' }));
  const first = [
    'the room seems blasted out of rock. the walls and floor are uninteresting',
    'to the west you hear an undulating rumble',
    'the smell is sweet and alive. there are other smells too, but they are faint',
    'the air is a fresh. a breeze comes from the east',
  ];
  assert.deepEqual(sensed(g), first);
  act(g, { type: 'back' });
  // nothing of its grass, there or gone
  const room = currentRoom(g);
  for (const i of [8, 9, 15, 16]) room.t[i] = 'floor';
  delete room.sensedAs;
  assert.deepEqual(sensed(g), first);
  act(g, { type: 'back' });
  room.t[3 * 7 + 3] = 'grass';
  delete room.sensedAs;
  assert.deepEqual(sensed(g), first);
  act(g, { type: 'back' });
  // the young river to the west: nothing of its own written yet, its four slots, and his rock line
  // is a plain cave's, not a kind's with its own slots (review fixes): nothing to sense there
  g.room = 3;
  const west = currentRoom(g);
  [g.x, g.y] = [2, 3];
  assert.ok(!view(g).abilities.some((a) => a.id === 'sense') && !worthSensing(g), 'a blank page is not offered');
  assert.equal(senseColor(west), 'light-blue', 'the young river: its kind’s own colour (part 01 rule 72, wave A environment)');
  // a plain cave (no kind of its own) has his rock line, room or passage by its shape (one square
  // wide all along is a passage)
  west.sense = { id: null };
  assert.deepEqual(sensed(g), ['the room seems blasted out of rock. the walls and floor are uninteresting']);
  act(g, { type: 'back' });
  // a narrow room below, a passage by its shape
  g.room = 3;
  west.t = west.t.map((c, i) => (i % 7 === 3 || Math.floor(i / 7) === 3 || c === 'wall' || c === 'door' ? c : 'wall'));
  west.t = west.t.map((c, i) => (Math.floor(i / 7) === 3 && i % 7 !== 3 && c !== 'door' && c !== 'wall' ? 'wall' : c));
  delete west.sensedAs;
  assert.deepEqual(sensed(g), ['the passage seems blasted out of rock. the walls and floor are uninteresting']);
  act(g, { type: 'back' });
  // the toad's room, the toad away: what is written of it
  g.room = 5;
  const toad = currentRoom(g);
  toad.animals = [];
  const open = toad.t.findIndex((c, i) => (c === 'floor' || c === 'grass') && i % 7 > 0 && i % 7 < 6 && i > 7 && i < 42);
  [g.x, g.y] = [open % 7, Math.floor(open / 7)];
  // the level's draught comes into it from the south (part 01 rule 41; his breeze, wave A environment)
  assert.deepEqual(sensed(g), ['a breeze comes from the south']);
});

// The names the screen has a shade for (edition.css): the eleven colours of The Way of Tarot
// and his magenta.
const SHADES = [...readFileSync(new URL('../esoteric/edition.css', import.meta.url), 'utf8').matchAll(/#event\[data-color="([a-z-]+)"\]/g)].map((m) => m[1]);

test('sense: every room’s page has a colour, worked out from the room as it is', () => {
  // "sensing should also create a screen of different color. rooms project a color which can
  // clue you into things", "you get this when you sense" (December 3); "choose a color for
  // every sense page, or programatically determine it", "you can use jodorowsky's color
  // system" (December 4)
  assert.deepEqual([...SHADES].sort(), ['black', 'deep-blue', 'deep-green', 'deep-yellow', 'flesh', 'light-blue',
    'light-green', 'light-yellow', 'magenta', 'red', 'violet', 'white']);
  for (const [what, color] of [...CONFIG.environment.sense.projects, ['bare', CONFIG.environment.sense.bare]]) {
    assert.ok(SHADES.includes(color), `${what}: the screen has a shade for ${color}`);
  }
  const paged = (g) => {
    sensed(g);
    const c = view(g).event.color;
    act(g, { type: 'back' });
    return c;
  };
  // the top chamber, built and lived in
  const top = awake();
  [top.x, top.y] = [3, 3];
  assert.equal(paged(top), 'flesh');
  // the room you land in, its grass glowing; the room of the hole to the north, a way down
  const g = bareLevelOne(newGame({ seed: 7, edition: 'esoteric' }));
  [g.x, g.y] = [3, 3];
  assert.equal(paged(g), 'light-green');
  g.room = 1;
  assert.equal(paged(g), 'deep-blue');
  // the toad's room changes as it does: the toad asleep or calm, hostile, away; its worms
  // eaten; and then what else is there, one thing at a time
  g.room = 5;
  const room = currentRoom(g);
  const toad = toadIn(room);
  const open = room.t.findIndex((c, i) => (c === 'floor' || c === 'grass') && !(i % 7 === toad.x && Math.floor(i / 7) === toad.y) && i % 7 > 0 && i % 7 < 6 && i > 7 && i < 42);
  [g.x, g.y] = [open % 7, Math.floor(open / 7)];
  assert.equal(toad.asleep, true);
  assert.equal(paged(g), 'deep-yellow', 'the page says what the rule does');
  Object.assign(toad, { asleep: false, calm: true });
  assert.equal(senseColor(room), 'deep-yellow', 'awake by itself');
  toad.calm = false;
  assert.equal(senseColor(room), 'red', 'hostile');
  room.animals = [];
  assert.equal(senseColor(room), 'deep-green', 'away: the worm ground’s own colour (part 01 rule 72)');
  assert.equal(paged(g), 'deep-green');
  // a room of no kind falls back on what is in it, as built
  room.kind = null;
  room.stocks[0].now = 0;
  assert.equal(senseColor(room), 'light-green', 'its grass, with no worms left');
  room.t[3 * 7 + 6] = 'stairs';
  assert.equal(senseColor(room), 'deep-blue', 'a way down');
  room.t = room.t.map((c) => (c === 'stairs' ? 'upstairs' : c));
  assert.equal(senseColor(room), 'light-blue', 'a way up');
  room.t = room.t.map((c) => (c === 'upstairs' ? 'wall' : c));
  assert.equal(senseColor(room), 'light-green', 'grass');
  room.holesAbove = [{ x: 3, y: 3 }];
  assert.equal(senseColor(room), 'light-blue', 'a hole overhead');
  room.holesAbove = [];
  room.t = room.t.map((c) => (c === 'grass' ? 'floor' : c));
  assert.ok(room.lanterns.length);
  assert.equal(senseColor(room), 'light-yellow', 'a lantern');
  room.lanterns = [];
  assert.equal(senseColor(room), 'black', 'bare rock');
  assert.equal(paged(g), 'black');
  // the toad gone into the room you land in: that room is the toad's colour while it is there
  const first = g.level.places[4];
  first.animals = [toad];
  assert.equal(senseColor(first), 'red');
  toad.calm = true;
  assert.equal(senseColor(first), 'deep-yellow');
  first.animals = [];
  // every room of every level has one the screen has a shade for
  const seen = new Set();
  for (const level of buildDungeon()) {
    for (const made of level.rooms) {
      const c = senseColor(made);
      assert.ok(SHADES.includes(c), c);
      seen.add(c);
    }
  }
  assert.ok(seen.size >= 5, [...seen].join());
});

// December 4: "different abilities should have different colors. use jodos color guide to
// determine".
test('every ability has a colour, one of the eleven; those side by side on the map differ', () => {
  const eleven = ['violet', 'white', 'light-blue', 'deep-blue', 'light-yellow', 'deep-yellow', 'flesh', 'red', 'light-green', 'deep-green'];
  const colors = Object.fromEntries(Object.entries(ABILITIES).map(([id, a]) => [id, a.color]));
  for (const id of ['sense', 'wait', 'stairs', 'corpse', 'inspect', 'climb', 'light', 'push', 'pull', 'dig', 'throw']) {
    assert.ok(eleven.includes(colors[id]), `${id}: ${colors[id]}`);
  }
  // sense and wait are always there, beside whatever else is. An act of magic is in the star's
  // list only, in the colour part 02 gives it (a prayer's is its god's): it may share theirs (wave B magic)
  for (const id of Object.keys(colors).filter((k) => !k.startsWith('magic.'))) {
    if (id !== 'sense') assert.notEqual(colors[id], colors.sense, id);
    if (id !== 'wait') assert.notEqual(colors[id], colors.wait, id);
  }
  assert.notEqual(colors.push, colors.pull);
  // the view says them: sense, wait, what you can do where you stand, and the star's list
  const g = awake();
  const v = view(g);
  assert.equal(v.sense.color, colors.sense);
  assert.equal(v.waitColor, colors.wait);
  const room = currentRoom(g);
  setFurniture(room, { chest: TOP_FLOOR.chest, closet: { x: 3, y: 3 } });
  [g.x, g.y] = [3, 4];
  const beside = view(g).abilities;
  assert.ok(beside.length > 0, 'beside the closet there is something to do');
  for (const a of beside) assert.equal(a.color, colors[a.id.split(':')[0]], a.id);
  assert.equal(new Set(beside.map((a) => a.color)).size, beside.length, 'no two alike');
  menu(g, 'act');
  for (const o of view(g).event.options.filter((o) => o.kind === 'action')) assert.ok(eleven.includes(o.color), o.label);
});
