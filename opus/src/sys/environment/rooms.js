// Room kinds, tendencies and the open passage (ARCHITECTURE.md 4.3; F2): the tables a level is made
// of, so a level file names its rooms' kinds and its tendencies by key. Wave A environment fills
// them out (part 01): what each kind holds, favours and forbids, and the passages beyond the open.
//
// A room kind's row: color, the colour the kind projects (part 01; spec/opus-levels.md gives each
// room's); sense, the slot id of its words on the sense page (TEXT.environment.sense.room): the
// chamber's, the first room's and the toad's room's are his, kept for the kinds they were written
// for, and every other kind has four slots, his to write; levels, where spec/opus-levels.md places
// one; built: a room of the people who came before (tiled, its fixtures).

import { defineKinds } from '../../core/hooks.js';

defineKinds('rooms', [
  { key: 'chamber', color: 'flesh', sense: 'top', levels: [0], built: true },
  { key: 'lanternRoom', color: 'light-yellow', sense: 'lanternRoom', levels: [1, 9] },
  { key: 'hole', color: 'deep-blue', sense: 'hole', levels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { key: 'tower', color: 'deep-blue', sense: 'tower', levels: [1, 2, 3, 5, 6, 8, 10] },
  { key: 'youngRiver', color: 'light-blue', sense: 'youngRiver', levels: [1] },
  { key: 'softGrass', color: 'light-green', sense: 'first', levels: [1, 2, 3, 6] },
  { key: 'wormGround', color: 'deep-green', sense: 'toad', levels: [1, 2] },
  { key: 'darkMirror', color: 'light-blue', sense: 'darkMirror', levels: [1, 2, 3, 6, 10] },
  { key: 'kitchen', color: 'flesh', sense: 'kitchen', levels: [1, 3, 5, 6, 9], built: true },
  { key: 'workshop', color: 'flesh', sense: 'workshop', levels: [2, 5, 7, 9], built: true },
  { key: 'falls', color: 'light-blue', sense: 'falls', levels: [2] },
  { key: 'houseOfDream', color: 'flesh', sense: 'houseOfDream', levels: [2, 5, 7, 8], built: true },
  { key: 'fertileGround', color: 'deep-green', sense: 'fertileGround', levels: [2, 6] },
  { key: 'stagnantMire', color: 'light-green', sense: 'stagnantMire', levels: [3, 10, 12] },
  { key: 'deepWater', color: 'deep-blue', sense: 'deepWater', levels: [3, 6, 10] },
  { key: 'houseOfHealth', color: 'flesh', sense: 'houseOfHealth', levels: [3, 6, 9], built: true },
  { key: 'ruin', color: 'black', sense: 'ruin', levels: [4] },
  { key: 'floorOfBones', color: 'white', sense: 'floorOfBones', levels: [4, 8, 11, 12] },
  { key: 'narrowRoom', color: 'black', sense: 'narrowRoom', levels: [4, 11, 12] },
  { key: 'abyss', color: 'deep-blue', sense: 'abyss', levels: [4] },
  { key: 'snare', color: 'black', sense: 'snare', levels: [4] },
  { key: 'thirstySand', color: 'light-yellow', sense: 'thirstySand', levels: [4, 7, 8] },
  { key: 'whiteField', color: 'white', sense: 'whiteField', levels: [4, 7] },
  { key: 'villi', color: 'violet', sense: 'villi', levels: [4] },
  { key: 'hiddenFire', color: 'red', sense: 'hiddenFire', levels: [5, 8] },
  { key: 'fieldOfAshes', color: 'black', sense: 'fieldOfAshes', levels: [5] },
  { key: 'bath', color: 'flesh', sense: 'bath', levels: [5] },
  { key: 'lakeOfFire', color: 'red', sense: 'lakeOfFire', levels: [5] },
  { key: 'lowRoom', color: 'light-blue', sense: 'lowRoom', levels: [7] },
  { key: 'breathingRift', color: 'deep-yellow', sense: 'breathingRift', levels: [7] },
  { key: 'emptyLake', color: 'light-yellow', sense: 'emptyLake', levels: [7] },
  { key: 'strongWater', color: 'light-yellow', sense: 'strongWater', levels: [7] },
  { key: 'sealedCavern', color: 'violet', sense: 'sealedCavern', levels: [8] },
  { key: 'luminousCave', color: 'white', sense: 'luminousCave', levels: [8, 11, 12] },
  { key: 'wildPrison', color: 'deep-green', sense: 'wildPrison', levels: [9] },
  { key: 'tree', color: 'deep-green', sense: 'tree', levels: [9] },
  { key: 'painfulPath', color: 'deep-green', sense: 'painfulPath', levels: [9] },
  { key: 'fountain', color: 'white', sense: 'fountain', levels: [9] },
  { key: 'deadWater', color: 'violet', sense: 'deadWater', levels: [10, 12] },
  { key: 'hangedTree', color: 'light-green', sense: 'hangedTree', levels: [10] },
  { key: 'throat', color: 'deep-blue', sense: 'throat', levels: [10] },
  { key: 'frozenLake', color: 'white', sense: 'frozenLake', levels: [11, 12] },
  { key: 'echo', color: 'white', sense: 'echo', levels: [11] },
  { key: 'roomOfLight', color: 'light-yellow', sense: 'roomOfLight', levels: [11] },
  { key: 'crossing', color: 'violet', sense: 'crossing', levels: [11] },
  { key: 'throneRoom', color: 'white', sense: 'throneRoom', levels: [12] },
  { key: 'bottom', color: 'black', sense: 'bottom', levels: [12] },
]);

// The twelve tendencies (part 01, rules 82 and 83; 09-levels section 1): what a level as a whole
// leans to. levels: the depths it may be drawn at; peak: its band. What each favours, forbids and
// changes is part 01's table 4.3, for wave A environment to fill.
defineKinds('tendencies', [
  { key: 'softGrass', levels: [1, 7], peak: 'upper', favours: [], forbids: [], changes: {} },
  { key: 'youngRiver', levels: [1, 9], peak: 'upper', favours: [], forbids: [], changes: {} },
  { key: 'darkMirror', levels: [1, 10], peak: 'middle', favours: [], forbids: [], changes: {} },
  { key: 'blackSand', levels: [3, 11], peak: 'middle', favours: [], forbids: [], changes: {} },
  { key: 'lakeOfFire', levels: [4, 11], peak: 'middle', favours: [], forbids: [], changes: {} },
  { key: 'emptyLake', levels: [4, 10], peak: 'middle', favours: [], forbids: [], changes: {} },
  { key: 'goldenGarden', levels: [4, 11], peak: 'deep', favours: [], forbids: [], changes: {} },
  { key: 'deepWater', levels: [4, 12], peak: 'deep', favours: [], forbids: [], changes: {} },
  { key: 'sealedCavern', levels: [5, 12], peak: 'deep', favours: [], forbids: [], changes: {} },
  { key: 'deadWater', levels: [6, 12], peak: 'deep', favours: [], forbids: [], changes: {} },
  { key: 'luminousCave', levels: [5, 12], peak: 'domain', favours: [], forbids: [], changes: {} },
  { key: 'domain', levels: [11, 12], peak: 'domain', favours: [], forbids: [], changes: {} },
]);

// The open passage, the built gap: everything goes through it. A passage of a kind not defined yet
// (narrow, barred, door, thorns, rubble, flooded, secret, fire, thornwall, golden, great) acts as
// this one until environment defines it (core/world.js passageRow).
defineKinds('passages', [
  { key: 'open', lets: { body: 'large', sight: true, light: true, sound: true, gas: true, water: true, fire: true } },
]);
