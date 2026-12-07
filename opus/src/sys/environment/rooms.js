// Room kinds, tendencies and the open passage (ARCHITECTURE.md 4.3; F2): the tables a level is made
// of, so a level file names its rooms' kinds and its tendencies by key. Wave A environment fills
// them out (part 01): what each kind holds, favours and forbids, and the passages beyond the open.
//
// A room kind's row: color, the colour the kind projects (part 01; spec/opus-levels.md gives each
// room's); sense, the slot id of its words on the sense page (TEXT.environment.sense.room): the
// chamber's, the first room's and the toad's room's are his, kept for the kinds they were written
// for, and every other kind has four slots, his to write; levels, where spec/opus-levels.md places
// one; built: a room of the people who came before (tiled, its fixtures). Wave A environment adds
// part 01's record (3.1): range, the levels a kind may be drawn on; peak, the band where it is
// commonest ('even' all through its range, 'placed' where a rule puts it); sign, which of light,
// sound, smell, sight and feel carry its variable to the room next door (rule 73); habitats (part
// 05's patches); and what this system reads of a kind: heard (what is heard of it next door),
// smells (what the draught carries from it), air (the bad air it makes), drowns (the falls' roar
// hides sound), sealed (shut since before you came), temple (a lord's room, part 06).

import { KINDS, defineKinds } from '../../core/hooks.js';

defineKinds('rooms', [
  { key: 'chamber', color: 'flesh', sense: 'top', levels: [0], built: true, range: [0, 0], peak: 'placed', sign: [] },
  { key: 'lanternRoom', color: 'light-yellow', sense: 'lanternRoom', levels: [1, 9], built: true, range: [1, 9], peak: 'upper', sign: ['light'], habitats: ['lantern light'] },
  { key: 'hole', color: 'deep-blue', sense: 'hole', levels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], range: [0, 11], peak: 'placed', sign: ['sound', 'sight'], habitats: ['short grass', 'bare dirt', 'ledge'] },
  { key: 'tower', color: 'deep-blue', sense: 'tower', levels: [1, 2, 3, 5, 6, 8, 10], range: [1, 11], peak: 'placed', sign: ['sound'] },
  { key: 'youngRiver', color: 'light-blue', sense: 'youngRiver', levels: [1], range: [1, 9], peak: 'upper', sign: ['sound'], habitats: ['running water', 'reed bank'], heard: 'youngRiver' },
  { key: 'softGrass', color: 'light-green', sense: 'softGrass', levels: [1, 2, 3, 6], range: [1, 7], peak: 'upper', sign: ['light', 'sight'], habitats: ['short grass'] },
  { key: 'wormGround', color: 'deep-green', sense: 'toad', levels: [1, 2], range: [1, 4], peak: 'upper', sign: ['feel'], habitats: ['worm ground', 'bare dirt'] },
  { key: 'darkMirror', color: 'light-blue', sense: 'darkMirror', levels: [1, 2, 3, 6, 10], range: [1, 10], peak: 'upper', sign: ['sight'], habitats: ['still water', 'reed bank'] },
  { key: 'kitchen', color: 'flesh', sense: 'kitchen', levels: [1, 3, 5, 6, 9], built: true, range: [1, 10], peak: 'placed', sign: ['sound'], habitats: ['built rooms'], heard: 'machine' },
  { key: 'workshop', color: 'flesh', sense: 'workshop', levels: [2, 5, 7, 9], built: true, range: [1, 10], peak: 'placed', sign: ['smell'], habitats: ['built rooms'] },
  { key: 'falls', color: 'light-blue', sense: 'falls', levels: [2], range: [1, 9], peak: 'upper', sign: ['sound'], habitats: ['running water', 'deep water'], heard: 'falls', drowns: true },
  { key: 'houseOfDream', color: 'flesh', sense: 'houseOfDream', levels: [2, 5, 7, 8], built: true, range: [2, 10], peak: 'placed', sign: ['smell'], habitats: ['built rooms', 'lantern light'] },
  { key: 'fertileGround', color: 'deep-green', sense: 'fertileGround', levels: [2, 6], range: [2, 10], peak: 'upper', sign: ['smell'], habitats: ['garden', 'short grass'], smells: 'garden' },
  { key: 'stagnantMire', color: 'light-green', sense: 'stagnantMire', levels: [3, 10, 12], range: [3, 11], peak: 'middle', sign: ['light', 'sound'], habitats: ['mire', 'reed bank'], air: 'marshAir' },
  { key: 'deepWater', color: 'deep-blue', sense: 'deepWater', levels: [3, 6, 10], range: [2, 12], peak: 'deep', sign: ['sound', 'feel'], habitats: ['deep water'] },
  { key: 'houseOfHealth', color: 'flesh', sense: 'houseOfHealth', levels: [3, 6, 9], built: true, range: [1, 10], peak: 'placed', sign: ['sound'], habitats: ['built rooms'], heard: 'machine' },
  { key: 'ruin', color: 'black', sense: 'ruin', levels: [4], range: [4, 10], peak: 'placed', sign: ['sound'], habitats: ['scree'] },
  { key: 'floorOfBones', color: 'white', sense: 'floorOfBones', levels: [4, 8, 11, 12], range: [3, 12], peak: 'deep', sign: ['sound'], habitats: ['bones'] },
  { key: 'narrowRoom', color: 'black', sense: 'narrowRoom', levels: [4, 11, 12], range: [3, 12], peak: 'deep', sign: ['feel'], habitats: ['the dark'] },
  { key: 'abyss', color: 'deep-blue', sense: 'abyss', levels: [4], range: [4, 11], peak: 'middle', sign: ['sound', 'feel'], habitats: ['ledge', 'the dark'] },
  { key: 'snare', color: 'black', sense: 'snare', levels: [4], range: [2, 11], peak: 'middle', sign: ['feel'], habitats: ['the dark'] },
  { key: 'thirstySand', color: 'light-yellow', sense: 'thirstySand', levels: [4, 7, 8], range: [3, 11], peak: 'middle', sign: ['feel'], habitats: ['sand'] },
  { key: 'whiteField', color: 'white', sense: 'whiteField', levels: [4, 7], range: [4, 10], peak: 'middle', sign: ['sight'], habitats: ['salt'] },
  { key: 'villi', color: 'violet', sense: 'villi', levels: [4], range: [2, 9], peak: 'middle', sign: ['sound'], habitats: ['moss'] },
  { key: 'hiddenFire', color: 'red', sense: 'hiddenFire', levels: [5, 8], range: [4, 11], peak: 'middle', sign: ['feel', 'sight'], habitats: ['ash', 'warm ground'] },
  { key: 'fieldOfAshes', color: 'black', sense: 'fieldOfAshes', levels: [5], range: [3, 11], peak: 'middle', sign: ['smell'], habitats: ['ash'] },
  { key: 'bath', color: 'flesh', sense: 'bath', levels: [5], range: [3, 9], peak: 'middle', sign: ['feel'], habitats: ['hot water', 'warm ground'] },
  { key: 'lakeOfFire', color: 'red', sense: 'lakeOfFire', levels: [5], range: [5, 11], peak: 'middle', sign: ['light'], habitats: ['fire', 'warm ground'] },
  { key: 'lowRoom', color: 'light-blue', sense: 'lowRoom', levels: [7], range: [3, 11], peak: 'middle', sign: ['feel'], habitats: ['dead air', 'the dark'], air: 'deadAir', low: true },
  { key: 'breathingRift', color: 'deep-yellow', sense: 'breathingRift', levels: [7], range: [3, 11], peak: 'middle', sign: ['sound', 'smell'], habitats: ['fume'], heard: 'rift' },
  { key: 'emptyLake', color: 'light-yellow', sense: 'emptyLake', levels: [7], range: [4, 10], peak: 'middle', sign: ['sight'], habitats: ['bare dirt', 'mire'], crust: 'marshAir' },
  { key: 'strongWater', color: 'light-yellow', sense: 'strongWater', levels: [7], range: [4, 11], peak: 'middle', sign: ['smell'], habitats: ['fume'] },
  { key: 'sealedCavern', color: 'violet', sense: 'sealedCavern', levels: [8], range: [5, 12], peak: 'deep', sign: ['sound'], sealed: true },
  { key: 'luminousCave', color: 'white', sense: 'luminousCave', levels: [8, 11, 12], range: [1, 12], peak: 'domain', sign: ['light'], habitats: ['crystal'] },
  { key: 'wildPrison', color: 'deep-green', sense: 'wildPrison', levels: [9], range: [2, 11], peak: 'middle', sign: ['sight', 'sound'], habitats: ['thicket', 'bare dirt'] },
  { key: 'tree', color: 'deep-green', sense: 'tree', levels: [9], range: [2, 9], peak: 'placed', sign: ['sight'], habitats: ['garden', 'roots'] },
  { key: 'painfulPath', color: 'deep-green', sense: 'painfulPath', levels: [9], range: [1, 10], peak: 'middle', sign: ['sight'], habitats: ['thicket'] },
  { key: 'fountain', color: 'white', sense: 'fountain', levels: [9], range: [3, 10], peak: 'middle', sign: ['sound'], habitats: ['built rooms'] },
  { key: 'deadWater', color: 'violet', sense: 'deadWater', levels: [10, 12], range: [4, 12], peak: 'deep', sign: ['smell'], habitats: ['foul water', 'bones'], smells: 'deadWater' },
  { key: 'hangedTree', color: 'light-green', sense: 'hangedTree', levels: [10], range: [3, 10], peak: 'placed', sign: ['sight'], habitats: ['roots'] },
  { key: 'throat', color: 'deep-blue', sense: 'throat', levels: [10], range: [3, 12], peak: 'deep', sign: ['feel'], habitats: ['deep water', 'the dark'] },
  { key: 'frozenLake', color: 'white', sense: 'frozenLake', levels: [11, 12], range: [6, 12], peak: 'deep', sign: ['feel'], habitats: ['ice'] },
  { key: 'echo', color: 'white', sense: 'echo', levels: [11], range: [6, 12], peak: 'domain', sign: ['sound'], habitats: ['bare rock'], heard: 'echo' },
  { key: 'roomOfLight', color: 'light-yellow', sense: 'roomOfLight', levels: [11], range: [11, 12], peak: 'placed', sign: ['light'], temple: true },
  { key: 'crossing', color: 'violet', sense: 'crossing', levels: [11], range: [11, 12], peak: 'placed', sign: ['sight'], temple: true },
  { key: 'throneRoom', color: 'white', sense: 'throneRoom', levels: [12], range: [12, 12], peak: 'placed', sign: ['sight'], habitats: ['bare rock'] },
  { key: 'bottom', color: 'black', sense: 'bottom', levels: [12], range: [11, 12], peak: 'placed', sign: ['sight'], temple: true },
  // part 01's kinds no level of the opus fork holds yet (3.1), so a generator, or a level agent's
  // own choice, has their colours and slots ready
  { key: 'strawField', color: 'light-yellow', sense: 'strawField', levels: [], range: [1, 9], peak: 'middle', sign: ['sound'], habitats: ['straw'] },
  { key: 'home', color: 'deep-yellow', sense: 'home', levels: [], range: [1, 10], peak: 'even', sign: ['smell', 'sound'] },
  { key: 'constantSource', color: 'light-blue', sense: 'constantSource', levels: [], range: [2, 10], peak: 'upper', sign: ['sound'], habitats: ['still water'] },
  { key: 'greatVessel', color: 'flesh', sense: 'greatVessel', levels: [], built: true, range: [3, 10], peak: 'middle', sign: ['sound'], habitats: ['built rooms', 'deep water'] },
  { key: 'roomOfWind', color: 'light-blue', sense: 'roomOfWind', levels: [], range: [1, 10], peak: 'upper', sign: ['feel'], habitats: ['bare dirt'] },
  { key: 'athanor', color: 'red', sense: 'athanor', levels: [], range: [4, 9], peak: 'middle', sign: ['light', 'sound'], habitats: ['fire', 'warm ground'], heard: 'athanor' },
  { key: 'blackWater', color: 'black', sense: 'blackWater', levels: [], range: [4, 11], peak: 'middle', sign: ['smell'], habitats: ['the dark'] },
  { key: 'wallOfFire', color: 'red', sense: 'wallOfFire', levels: [], range: [5, 11], peak: 'middle', sign: ['light', 'sound'], habitats: ['warm ground'] },
  { key: 'cage', color: 'deep-blue', sense: 'cage', levels: [], range: [2, 10], peak: 'middle', sign: ['sight'] },
  { key: 'wheel', color: 'deep-blue', sense: 'wheel', levels: [], built: true, range: [4, 9], peak: 'placed', sign: ['sound'], habitats: ['built rooms'] },
  { key: 'temple', color: 'white', sense: 'temple', levels: [], range: [11, 12], peak: 'placed', sign: ['sight', 'sound', 'smell'], temple: true },
]);

// The twelve tendencies (part 01, rules 82 and 83, table 4.3): what a level as a whole leans to.
// levels: the depths it may be drawn at; peak: its band; favours: the room kinds whose weight it
// triples; forbids: kinds it never has ('water': every water kind; 'built': every built kind);
// changes: what it does across the level, read by this system (tendency.js): lanterns a step
// commoner (1) or rarer (-1) or none; the draught none, or strong; mires dried to a crust; all
// thorns brambles; a pool foul one time in two; crystalline walls everywhere; one crystal more.
defineKinds('tendencies', [
  { key: 'softGrass', levels: [1, 7], peak: 'upper', favours: ['softGrass', 'wormGround', 'fertileGround', 'home', 'strawField', 'lanternRoom'], forbids: [], changes: { lanterns: 1 } },
  { key: 'youngRiver', levels: [1, 9], peak: 'upper', favours: ['constantSource', 'youngRiver', 'falls', 'darkMirror', 'fertileGround'], forbids: ['thirstySand', 'whiteField'], changes: { stream: true, water: 2, flooded: 1 } },
  { key: 'darkMirror', levels: [1, 10], peak: 'middle', favours: ['darkMirror', 'deepWater', 'stagnantMire', 'throat', 'bath'], forbids: ['thirstySand'], changes: { water: 2 } },
  { key: 'blackSand', levels: [3, 11], peak: 'middle', favours: ['thirstySand', 'floorOfBones', 'narrowRoom', 'abyss', 'snare', 'villi'], forbids: ['water', 'lanternRoom'], changes: { lanterns: 'none', glow: false, draught: 'none' } },
  { key: 'lakeOfFire', levels: [4, 11], peak: 'middle', favours: ['athanor', 'lakeOfFire', 'hiddenFire', 'blackWater', 'wallOfFire', 'fieldOfAshes', 'strawField', 'bath'], forbids: ['frozenLake', 'deepWater'], changes: { lanterns: -1, waterRooms: 1 } },
  { key: 'emptyLake', levels: [4, 10], peak: 'middle', favours: ['emptyLake', 'whiteField', 'strongWater', 'breathingRift', 'thirstySand', 'lowRoom'], forbids: ['waterAbovePooled'], changes: { draught: 'strong', mireCrust: true } },
  { key: 'goldenGarden', levels: [4, 11], peak: 'deep', favours: ['fertileGround', 'painfulPath', 'wildPrison', 'fountain', 'lanternRoom'], forbids: [], changes: { lanterns: 1, brambles: 'all', root: true } },
  { key: 'deepWater', levels: [4, 12], peak: 'deep', favours: ['deepWater', 'throat', 'greatVessel', 'darkMirror', 'constantSource'], forbids: ['thirstySand', 'whiteField', 'fieldOfAshes'], changes: { water: 'half', flooded: 2, lanterns: -1 } },
  { key: 'sealedCavern', levels: [5, 12], peak: 'deep', favours: ['sealedCavern', 'frozenLake', 'lowRoom', 'narrowRoom', 'cage', 'echo'], forbids: ['roomOfWind'], changes: { lanterns: 'none', draught: 'none', doors: 0.5 } },
  { key: 'deadWater', levels: [6, 12], peak: 'deep', favours: ['deadWater', 'floorOfBones', 'stagnantMire', 'throat', 'deepWater'], forbids: [], changes: { draught: 'none', water: 2, fouls: 0.5 } },
  { key: 'luminousCave', levels: [5, 12], peak: 'domain', favours: ['luminousCave', 'echo', 'frozenLake'], forbids: [], changes: { crystals: 1 } },
  { key: 'domain', levels: [11, 12], peak: 'domain', favours: ['echo', 'luminousCave', 'floorOfBones', 'narrowRoom'], forbids: ['built', 'roomOfWind'], changes: { crystalWalls: true, lanterns: 'none', draught: 'none', passages: ['open', 'narrow'] } },
]);

// The passages are defined in passages.js, with what each lets through (table 3.6).


// A level's tendencies, first first; and whether a level leans to one (part 01 rule 83).
export const tendencyOf = (level) => level?.tendency ?? [];
export const leans = (level, key) => tendencyOf(level).includes(key);
// What a level's tendencies change across it, the first's winning where they disagree (rule 83).
export function changesOf(level) {
  const out = {};
  for (const k of tendencyOf(level).slice().reverse()) Object.assign(out, KINDS.tendencies[k]?.changes ?? {});
  return out;
}
