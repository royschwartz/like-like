// What animals give, as things you carry (the wave B creatures merge; part 03 rules 46 to 50, part 04
// rules 24 to 30): rows of KINDS.items for a hide or a pelt, a long bone, the one part a kind has,
// what an animal leaves (antlers, castor, a sprig, a spine), and a helping of each small thing (alive,
// so it goes into a jar, a pouch or a pocket by the items' rules, and crawls out of what is open).
// Their names and slots are written in text/animals.js and given over to the items' words here, as
// daily life gives over its food's. Matter (wave B) may give the parts what they do; nothing here
// does anything but be carried.
//
// Butchering: standing on a carcass with a blade, `butcher` (on the row, as cut meat is) takes its
// yields one at a time, the hide first, then the long bone, then its part, each a few turns of work
// that stops when something awake comes into sight. A hide's grade (how it died: good, fair, poor,
// ruined in fire) is its condition. Claude's, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, defineAbility, defineKinds } from '../../core/hooks.js';
import { say, canSay, makeRoom } from '../../core/log.js';
import { currentRoom } from '../../core/world.js';
import { awakeInSight } from '../../core/sight.js';
import { canCarry, gain, layDown } from '../items/api.js';
import { corpseAt, carriesBlade, quietTurns } from '../life/api.js';

const ink = (char, i) => ({ char, ink: i });
const PART = { kind: 'none', generic: true, size: 'small', glyph: ink('*', 'blood-ink') };
const HARD = { kind: 'none', generic: true, size: 'small', glyph: ink(')', 'chalk') };
const LIVE = { kind: 'none', generic: true, alive: true, size: 'tiny', glyph: ink(',', 'worm') };

defineKinds('items', [
  // a hide by the size of what it came off; it wears, and ends ruined (part 07's condition)
  { key: 'pelt', kind: 'none', generic: true, size: 'small', wears: true, ends: 'ruined', burns: true, glyph: ink('&', 'wood') },
  { key: 'hide', kind: 'none', generic: true, size: 'medium', wears: true, ends: 'ruined', burns: true, glyph: ink('&', 'wood') },
  { key: 'heavyHide', kind: 'none', generic: true, size: 'large', wears: true, ends: 'ruined', burns: true, weight: 2, glyph: ink('&', 'wood') },
  { key: 'longBone', ...HARD, size: 'medium', glyph: ink(')', 'chalk') },
  // the one part (rule 50), and what an animal leaves
  { key: 'heart', ...PART }, { key: 'liver', ...PART }, { key: 'gall', ...PART, size: 'tiny' },
  { key: 'castor', ...PART, size: 'tiny' }, { key: 'flipper', ...PART }, { key: 'fat', ...PART },
  { key: 'coldBone', ...HARD, size: 'tiny' }, { key: 'hotBone', ...HARD, size: 'tiny' },
  { key: 'antlers', ...HARD, size: 'large' }, { key: 'eyeStone', ...HARD, size: 'tiny', glyph: ink('*', 'chalk') },
  { key: 'hoof', ...HARD }, { key: 'horns', ...HARD, size: 'medium' }, { key: 'spines', ...HARD },
  { key: 'spine', ...HARD, size: 'tiny' },
  { key: 'sprig', kind: 'none', generic: true, size: 'tiny', burns: true, glyph: ink('"', 'wood') },
  // a helping of each small thing (KINDS.small's `item`; the fish and the eel are daily life's food)
  ...['leeches', 'mosquitoes', 'fleas', 'flies', 'bees', 'hornets', 'beetles', 'ants', 'scorpions', 'lanternWorms',
    'hangedSpiders', 'danceSpiders', 'circleWorms', 'nakedSnails', 'cicadas', 'coldWorms', 'lovers', 'poorMoths']
    .map((key) => ({ key, ...LIVE })),
  { key: 'roundFish', ...LIVE, size: 'small' },
  { key: 'constantFish', ...LIVE, size: 'small' },
]);

// Their words: the items' (where every item's name and description are read).
for (const [part, words] of Object.entries(TEXT.animals.things)) {
  for (const [key, text] of Object.entries(words)) {
    if (TEXT.items[part][key] != null && TEXT.items[part][key] !== text) throw new Error(`items.${part}.${key} is worded twice`);
    TEXT.items[part][key] = text;
  }
}

// ---- butchering ----------------------------------------------------------------------------------

const HIDE = { small: 'pelt', medium: 'hide', large: 'heavyHide' };
const GRADE = { good: 0, fair: 1, poor: 2, ruined: 3 };

// What is left to take from a carcass, first first: [{ what: 'hide' | 'bone' | 'part', thing }].
function yieldsLeft(c, g) {
  const y = c?.yields;
  if (!y || c.bones) return [];
  // the toad stone is cut out within its time, or not at all
  if (y.stoneUntil != null && g && g.turn > y.stoneUntil) y.parts = (y.parts ?? []).filter((p) => p !== 'toadStone');
  const out = [];
  if (y.hide && KINDS.items[HIDE[y.hide.size]]) out.push({ what: 'hide', thing: { key: HIDE[y.hide.size], of: y.hide.of, ruin: GRADE[y.hide.grade] ?? 0 } });
  if (y.bone && KINDS.items.longBone) out.push({ what: 'bone', thing: { key: 'longBone', of: c.kind } });
  for (const p of y.parts ?? []) if (KINDS.items[p]) out.push({ what: 'part', part: p, thing: { key: p, of: c.kind } });
  return out;
}
const carcassHere = (g) => corpseAt(currentRoom(g), g.x, g.y);

defineAbility({
  id: 'animals.butcher',
  color: 'flesh', // the body opened
  order: 22,
  offered: (g) => !!g.level && yieldsLeft(carcassHere(g), g).length > 0 && carriesBlade(g) && !awakeInSight(g),
  label: () => TEXT.animals.ability.butcher,
  run: (g, ev) => {
    const c = carcassHere(g);
    const [next] = yieldsLeft(c, g);
    if (!next || !carriesBlade(g)) return;
    if (!quietTurns(g, CONFIG.animals.butcher[next.what] ?? 4, TEXT.life.log.cutStopped, ev)) return;
    if (carcassHere(g) !== c) return;
    const y = c.yields;
    if (next.what === 'hide') delete y.hide;
    else if (next.what === 'bone') delete y.bone;
    else y.parts = y.parts.filter((p) => p !== next.part);
    const line = TEXT.items.log.take(TEXT.items.thing[next.thing.key]);
    makeRoom(g, line);
    if (canCarry(g, next.thing.key)) gain(g, next.thing, line, 'plain');
    else {
      layDown(currentRoom(g), next.thing, g.x, g.y);
      say(g, line, 'plain');
      if (canSay(g, TEXT.items.log.handsFull)) say(g, TEXT.items.log.handsFull, 'plain');
    }
    ev.push({ type: 'cut', x: g.x, y: g.y });
  },
});
