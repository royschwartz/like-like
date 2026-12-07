// The creature kind table (ARCHITECTURE.md 4.3): one row a kind of full animal (part 03), the same
// in every game. Its words are in text/animals.js under the same key: its name in `name`, the
// plain noun it goes by before you know it in `noun`, its page's title in `title`.
//
// A row (the frame's record, 5.7, and part 03's fields):
//   no: its number in part 03's catalogue
//   size: 'small' | 'medium' | 'large' (rule 3): its room points, its love, its meat, how high its
//     sign is drawn
//   color: its own colour, one of the eleven (its slight taint, part 05 rule 15)
//   glyph: how it is drawn (5.1): his drawing where one fits (48 a bird, 1 bats, 4 the urchin, 25
//     the claw, 32 the knotted loop of the serpents, 45 the small toad), else its letter
//   hp, blow { kind, much, lands, rider?, cornered?, reach? }: its health; its bite or blow (a
//     rider is an effect in the one form, 2.14, that lands with it; cornered: it strikes only when
//     cornered; reach: it strikes from that far along a clear line)
//   guard: cover in a hundred (guard 1 is 15, guard 2 is 30: the join's reading, ruling 22)
//   stats: strength, speed, perception, will (part 08 A1)
//   brain: what it does on its turn: 'beast' (sys/animals/brain.js), 'toad' (the built one)
//   page: the page walking into it opens: 'animal' (rule 57), 'toad' (his), or null (a blow)
//   temper: shy, calm, curious, playful, bold, fierce (part 03 rule 16)
//   sleeper: light, plain, deep (rule 12); senses { sight, hearing, smell }: none, dull, plain, keen
//   moves: walks, climbs, flies, swims, burrows, crawls, rooted; speed: slow, plain, quick, fast
//   levels: [first, last]; home: part 01's habitats; niche: grazer, forager, hunter, scavenger,
//     omnivore, parasite
//   lives: alone, pair, pack, herd, flock, cluster, warren; friend: what it gives or does as a
//     friend ('milk', 'shear', 'fish', 'hoard', 'help', 'peace', 'always') or null (never)
//   favourite: the food that brings it; remedy: what it goes to hurt; fears: kinds it flees;
//     prey: kinds it hunts ('small', 'medium': anything up to that size); enemies: kinds it
//     attacks on sight; plays, cuddles: kinds it keeps company with (3.11)
//   fire: false where fire is no fright to it; nature: its nature in natures.js; act: its act word
//   meat: meals its carcass gives, where not by its size; never: states it never shows
//   hostile: { sleepsAfter, wander } (the built toad's: awake against you, it sleeps again once it
//     has not seen you this long)
//   day: its day (part 05 rules 6 to 10), read by life's day.js; made by dayOf below where the row
//     does not give its own
//
// Numbers are part 03's records where they have one, the rest by size (CONFIG.animals.size).
// Claude's, provisional.

import { defineKinds } from '../../core/hooks.js';

// ---- the day, by what it eats and its size -----------------------------------------------------
// Foods are keys of life's food table (defineFood): the toad's built three, and the animals
// system's own: 'graze' (grass), 'forage' (what its ground gives: seeds, roots,
// insects, fruit, bark), 'carrion' (a carcass). A hunter's kills are its brain's business
// (brain.js); what it eats of them counts toward its meal.
const FILL = { small: 1, medium: 2, large: 4 };
const STEP_HP = { small: 1, medium: 2, large: 4 };
const FOODS = {
  grazer: ['graze', 'forage'],
  forager: ['forage', 'graze'],
  omnivore: ['carrion', 'forage', 'graze'],
  scavenger: ['carrion', 'forage'],
  hunter: ['carrion'],
  filter: ['forage'],
  none: [],
};
function dayOf(size, niche, over = {}) {
  const fill = FILL[size];
  return {
    foods: FOODS[niche] ?? FOODS.forager,
    range: niche === 'hunter' ? 3 : size === 'small' ? 1 : 2,
    fill,
    gorge: fill * 2,
    firstHunger: [40, 160],
    hungryEvery: [160, 280],
    roam: [80, 180],
    stroll: 0.6,
    away: 0.3,
    toGrass: niche === 'grazer' ? 0.8 : 0.3,
    lost: 60,
    steps: 2,
    hp: STEP_HP[size],
    hits: 0.05,
    ...over,
  };
}

// A row from the record, with what its size gives where it says nothing.
const SIZE = {
  small: { hp: 2, much: 1, strength: 6 },
  medium: { hp: 6, much: 2, strength: 10 },
  large: { hp: 14, much: 4, strength: 16 },
};
const SPEED = { slow: 6, plain: 10, quick: 13, fast: 16 };
const SEE = { none: 2, dull: 6, plain: 10, keen: 14 };
function beast(key, no, size, color, glyph, rec) {
  const {
    hp = SIZE[size].hp, blow = {}, guard = 0, temper = 'calm', sleeper = 'plain', senses = {}, moves = ['walks'],
    speed = 'plain', niche = 'forager', day = {}, stats = {}, size: _size, ...rest
  } = rec;
  const sense = { sight: 'plain', hearing: 'plain', smell: 'plain', ...senses };
  return {
    key,
    no,
    size,
    color,
    glyph: typeof glyph === 'string' ? { char: glyph, color } : { color, ...glyph },
    hp,
    blow: { kind: 'sharp', much: SIZE[size].much, lands: 0.5, ...blow },
    guard,
    stats: { strength: SIZE[size].strength, speed: SPEED[speed], perception: SEE[sense.sight], will: 10, ...stats },
    brain: 'beast',
    page: 'animal',
    temper,
    sleeper,
    senses: sense,
    moves,
    speed,
    niche,
    lives: 'alone',
    friend: null,
    fears: [],
    prey: [],
    enemies: [],
    plays: [],
    cuddles: [],
    fire: true,
    hostile: { sleepsAfter: 200, wander: 0.5 },
    ...rest,
    day: day === null ? null : dayOf(size, niche, day),
  };
}

// The serpents' one model (3.7): small, crawling, calm, hidden on their home ground, a bite with
// its rider.
const serpent = (key, no, color, rec) =>
  beast(key, no, rec.size ?? 'small', color, rec.glyph ?? { char: 's', drawing: 32 }, {
    hp: 2,
    temper: 'calm',
    senses: { sight: 'dull', hearing: 'plain', smell: 'plain' },
    moves: ['crawls'],
    speed: 'plain',
    niche: 'hunter',
    lives: 'pair',
    hidden: true,
    fears: ['hiddenStag', 'ermine', 'eternalBird', 'amorousBeast'],
    prey: [],
    never: ['lame'],
    strikesBeside: true,
    nature: 'serpent',
    day: { range: 1, hungryEvery: [800, 1200], firstHunger: [400, 900], foods: ['forage'] },
    ...rec,
  });

// A bird's sign: his bird (sheet 48); a two-thirds bird for the eagle and the eternal bird.
const BIRD = { char: 'v', drawing: 48 };

defineKinds('creatures', [
  // ---- 3.1 small neighbours ----------------------------------------------------------------------
  {
    // the built one, as built: its day's numbers moved here from CONFIG (F2), its page his song
    key: 'goldenToad',
    no: 1,
    size: 'medium',
    color: 'deep-yellow',
    glyph: { char: 't', ink: 'toad' }, // the built look: the font's t, "a deep olive green"
    hp: 8,
    blow: { kind: 'sharp', much: 2, lands: 0.6 },
    guard: 0,
    stats: { strength: 13, speed: 10, perception: 8, will: 12 },
    brain: 'toad',
    page: 'toad',
    temper: 'calm',
    sleeper: 'plain',
    senses: { sight: 'plain', hearing: 'plain', smell: 'plain' },
    moves: ['walks'],
    speed: 'plain',
    niche: 'forager',
    lives: 'alone',
    friend: 'peace',
    favourite: 'worms',
    fears: [],
    prey: [],
    enemies: [],
    plays: [],
    cuddles: [],
    fire: true,
    levels: [1, 1],
    home: ['wormGround'],
    one: true, // the only one in a dungeon
    hostile: { sleepsAfter: 200, wander: 0.5 },
    day: {
      homeStock: 'worms',
      foods: ['wormsLying', 'worms', 'grass'],
      range: 1,
      fill: 2,
      gorge: 4,
      firstHunger: [80, 160],
      hungryEvery: [220, 280],
      roam: [40, 80],
      stroll: 0.6,
      away: 0.4,
      toGrass: 0.5,
      lost: 60,
      steps: 2,
      hp: 2,
      hits: 0.1,
    },
  },
  beast('smallToad', 2, 'small', 'deep-green', { char: 't', drawing: 45 }, {
    hp: 2, blow: { much: 0, lands: 0 }, temper: 'shy', senses: { sight: 'dull' }, moves: ['walks', 'swims'], speed: 'slow',
    levels: [1, 7], home: ['thicket', 'reedBank', 'mire'], niche: 'forager', lives: 'pair', fears: ['serpent'], cuddles: ['smallToad'],
    nature: 'smallToad', meat: 0, touch: [{ line: 'poisoned', does: 'sets', much: 'slight', long: { dose: 100 }, source: 'smallToad', else: { line: 'weakness', does: 'adds', much: 1, long: { dose: 100 }, source: 'smallToad' } }],
    thornProof: true, eatsInsects: true,
  }),
  beast('urchin', 3, 'small', 'light-green', { char: 'u', drawing: 4 }, {
    hp: 3, blow: { much: 0, lands: 0 }, temper: 'shy', senses: { smell: 'keen' }, speed: 'slow',
    levels: [1, 6], home: ['thicket', 'garden'], niche: 'forager', friend: 'hoard', favourite: 'fruit', fears: ['fox', 'blueDog', 'fleshDog', 'darkDog'],
    nature: 'urchin', act: 'carrying', sign: 'hoard', eatsInsects: true,
  }),
  beast('blindAnimal', 4, 'small', 'deep-blue', 'm', {
    hp: 2, blow: { much: 1, lands: 0.4 }, temper: 'shy', senses: { sight: 'none', hearing: 'keen' }, moves: ['burrows', 'walks'], speed: 'slow',
    levels: [1, 6], home: ['wormGround', 'bareDirt', 'garden', 'roots'], niche: 'forager',
    nature: 'blindAnimal', act: 'digging', sign: 'molehill', day: { foods: ['worms', 'forage'] },
  }),
  beast('hare', 5, 'small', 'light-yellow', 'h', {
    hp: 2, blow: { kind: 'blunt', much: 1, lands: 0.3, cornered: true }, temper: 'shy', sleeper: 'light', senses: { sight: 'keen', hearing: 'keen' }, speed: 'fast',
    levels: [1, 8], home: ['shortGrass', 'garden'], niche: 'grazer', favourite: 'garden', fears: ['eagle', 'fox'],
    nature: 'hare', act: 'doubling', sign: 'form', neverUnwary: true,
  }),
  beast('rabbit', 6, 'small', 'flesh', 'r', {
    hp: 1, blow: { much: 0, lands: 0 }, temper: 'shy', sleeper: 'light', senses: { hearing: 'keen' }, moves: ['walks', 'burrows'], speed: 'quick',
    levels: [2, 7], home: ['shortGrass', 'garden', 'sand'], niche: 'grazer', lives: 'warren', fears: ['thief', 'fox'], plays: ['rabbit'], cuddles: ['rabbit'],
    nature: 'rabbit', act: 'bolting', sign: 'warren',
  }),
  beast('dormouse', 7, 'small', 'light-blue', 'r', {
    hp: 1, blow: { much: 0, lands: 0 }, temper: 'shy', sleeper: 'deep', senses: { sight: 'dull', hearing: 'dull', smell: 'dull' }, moves: ['walks', 'climbs'],
    levels: [2, 8], home: ['roots', 'moss', 'dark'], niche: 'forager', favourite: 'seeds',
    nature: 'dormouse', day: { roam: [10, 20], hungryEvery: [230, 250], firstHunger: [200, 240] },
  }),
  beast('ermine', 8, 'small', 'white', 'e', {
    hp: 3, blow: { much: 1, lands: 0.7 }, temper: 'bold', senses: { hearing: 'keen', smell: 'keen' }, moves: ['walks', 'climbs'], speed: 'quick',
    levels: [2, 9], home: ['moss', 'scree', 'thicket', 'roots'], niche: 'hunter', friend: 'help', fears: ['eagle'],
    prey: ['thirstSerpent', 'sleepSerpent', 'bloodSerpent', 'doubleSerpent', 'littleKing'], preyMuch: 3, remedy: 'rue',
    nature: 'ermine', avoids: ['mud', 'bones', 'foulWater', 'shallowFoul'], day: { foods: ['carrion', 'forage'] },
  }),
  beast('thief', 9, 'small', 'black', 'e', {
    hp: 2, blow: { much: 1, lands: 0.6 }, temper: 'curious', senses: { sight: 'dull', hearing: 'keen', smell: 'keen' }, moves: ['walks', 'burrows'], speed: 'quick',
    levels: [2, 8], home: ['bareDirt', 'scree', 'roots'], niche: 'hunter', prey: ['rabbit', 'dormouse', 'blindAnimal'], fears: ['eagle'],
    nature: 'thief', act: 'flushing', day: { foods: ['carrion', 'forage'] },
  }),
  beast('bats', 10, 'small', 'black', { char: 'w', drawing: 1 }, {
    hp: 1, blow: { much: 1, lands: 0.3 }, temper: 'shy', senses: { sight: 'none', hearing: 'keen' }, moves: ['flies'], speed: 'fast',
    levels: [2, 12], home: ['dark', 'roots'], niche: 'forager', lives: 'cluster', meat: 0.5, cuddles: ['bats'],
    nature: 'bats', cluster: true, eatsInsects: true, lightShy: true,
  }),
  beast('fox', 11, 'small', 'red', 'v', {
    hp: 4, blow: { much: 1, lands: 0.6 }, temper: 'curious', senses: { sight: 'keen', hearing: 'keen', smell: 'keen' }, speed: 'quick',
    levels: [2, 8], home: ['thicket', 'scree', 'bones'], niche: 'hunter', fears: ['blueDog', 'fleshDog', 'darkDog'],
    prey: ['bird', 'blackBird', 'birdOfBranch', 'solarBird', 'whiteBird', 'lanternBird', 'birdOfNight', 'greenBird', 'hare', 'rabbit', 'dormouse', 'smallToad'],
    nature: 'fox', act: 'lying', dodges: 0.5, day: { foods: ['carrion'] },
  }),

  // ---- 3.2 the two that keep near you -------------------------------------------------------------
  beast('blueAnimal', 12, 'medium', 'light-blue', 'a', {
    hp: 6, blow: { kind: 'blunt', much: 1, lands: 0.5 }, temper: 'curious', senses: { sight: 'keen' }, moves: ['walks', 'climbs'], speed: 'quick',
    levels: [1, 6], home: ['lanternLight', 'built'], niche: 'omnivore', friend: 'always', one: true, fears: ['greenLion'], plays: ['blueDog', 'fleshDog'],
    nature: 'blueAnimal', act: 'copying', everywhere: true,
  }),
  beast('blueDog', 13, 'medium', 'light-blue', 'd', {
    hp: 6, blow: { much: 2, lands: 0.55 }, temper: 'curious', senses: { hearing: 'keen', smell: 'keen' }, moves: ['walks', 'swims'], speed: 'quick',
    levels: [2, 6], home: ['reedBank', 'stillWater'], niche: 'omnivore', lives: 'pair', friend: 'help', favourite: 'bones', remedy: 'grass',
    fears: ['beastOfVoice', 'greenLion'], plays: ['fleshDog', 'blueAnimal'], cuddles: ['fleshDog'], prey: ['small'], enemies: ['crayfish'],
    nature: 'moonDog', mate: 'fleshDog', dog: true,
  }),
  beast('fleshDog', 13, 'medium', 'flesh', 'd', {
    hp: 6, blow: { much: 2, lands: 0.55 }, temper: 'curious', senses: { hearing: 'keen', smell: 'keen' }, moves: ['walks', 'swims'], speed: 'quick',
    levels: [2, 6], home: ['reedBank', 'stillWater'], niche: 'omnivore', lives: 'pair', friend: 'help', favourite: 'bones', remedy: 'grass',
    fears: ['beastOfVoice', 'greenLion'], plays: ['blueDog', 'blueAnimal'], cuddles: ['blueDog'], prey: ['small'], enemies: ['crayfish'],
    nature: 'moonDog', mate: 'blueDog', dog: true,
  }),

  // ---- 3.3 birds ----------------------------------------------------------------------------------
  beast('bird', 14, 'small', 'light-blue', BIRD, {
    hp: 1, blow: { much: 1, lands: 0.3 }, temper: 'shy', senses: { sight: 'keen' }, moves: ['flies'], speed: 'fast',
    levels: [1, 9], home: ['roots', 'reedBank'], niche: 'forager', lives: 'pair', favourite: 'bread', fears: ['birdOfHand', 'eagle', 'fox'],
    nature: 'bird', bird: true, eatsInsects: true,
  }),
  beast('blackBird', 15, 'small', 'black', BIRD, {
    hp: 2, blow: { much: 1, lands: 0.5 }, temper: 'curious', senses: { sight: 'keen', smell: 'keen' }, moves: ['flies'], speed: 'fast',
    levels: [2, 12], home: ['bones'], niche: 'scavenger', lives: 'pair', remedy: 'bay', cuddles: ['blackBird'], fire: true,
    nature: 'blackBird', act: 'waiting', bird: true, lordProof: true, day: { foods: ['carrion', 'forage'] },
  }),
  beast('birdOfBranch', 16, 'small', 'light-green', BIRD, {
    hp: 1, blow: { much: 0, lands: 0 }, temper: 'shy', moves: ['flies'], speed: 'fast',
    levels: [2, 9], home: ['garden', 'roots'], niche: 'forager', lives: 'pair', fears: ['birdOfHand'], cuddles: ['birdOfBranch'],
    nature: 'birdOfBranch', act: 'carrying', bird: true,
  }),
  beast('solarBird', 17, 'small', 'deep-yellow', BIRD, {
    hp: 2, blow: { much: 1, lands: 0.5 }, temper: 'bold', moves: ['walks', 'flies'], speed: 'plain',
    levels: [2, 9], home: ['built', 'garden', 'lanternLight'], niche: 'forager', lives: 'flock', friend: 'help', fears: ['fox', 'eagle'], plays: ['solarBird'],
    nature: 'solarBird', act: 'crowing', bird: true, eatsInsects: true,
  }),
  beast('whiteBird', 18, 'small', 'white', BIRD, {
    hp: 2, blow: { much: 0, lands: 0 }, temper: 'shy', moves: ['flies'], speed: 'fast',
    levels: [3, 10], home: ['lanternLight', 'built'], niche: 'forager', nature: 'whiteBird', act: 'looking', bird: true,
  }),
  beast('lanternBird', 19, 'small', 'light-yellow', BIRD, {
    hp: 1, blow: { much: 0, lands: 0 }, temper: 'shy', moves: ['flies'], speed: 'fast',
    levels: [3, 10], home: ['dark', 'roots', 'moss'], niche: 'forager', lives: 'flock', friend: 'help', fears: ['greenLion'], cuddles: ['lanternBird'],
    nature: 'lanternBird', act: 'glowing', bird: true, glows: 1.5, eatsInsects: true,
  }),
  beast('eagle', 20, 'medium', 'red', BIRD, {
    hp: 7, blow: { much: 2, lands: 0.65 }, temper: 'bold', senses: { sight: 'keen' }, moves: ['flies'], speed: 'fast',
    levels: [3, 9], home: ['scree', 'ledge', 'deepWater'], niche: 'hunter', lives: 'pair', cuddles: ['eagle'],
    prey: ['small'], nature: 'eagle', act: 'plunging', bird: true, day: { foods: ['carrion'] },
  }),
  beast('birdOfHand', 21, 'small', 'flesh', BIRD, {
    hp: 3, blow: { much: 2, lands: 0.75 }, temper: 'bold', senses: { sight: 'keen' }, moves: ['flies'], speed: 'fast',
    levels: [3, 9], home: ['scree', 'roots', 'reedBank'], niche: 'hunter', prey: ['bird', 'birdOfBranch', 'lanternBird', 'whiteBird', 'greenBird', 'hare', 'rabbit', 'dormouse'],
    nature: 'birdOfHand', act: 'stooping', bird: true, day: { foods: ['carrion'] },
  }),
  beast('birdOfNight', 22, 'small', 'violet', BIRD, {
    hp: 3, blow: { much: 1, lands: 0.6 }, temper: 'calm', senses: { sight: 'keen' }, moves: ['flies'], speed: 'fast',
    levels: [3, 10], home: ['dark', 'bones', 'roots'], niche: 'hunter', prey: ['dormouse', 'blindAnimal', 'rabbit', 'bird'],
    nature: 'birdOfNight', act: 'mobbed', bird: true, darkSight: true, lightShy: true, day: { foods: ['carrion'] },
  }),
  beast('greenBird', 23, 'small', 'deep-green', BIRD, {
    hp: 2, blow: { kind: 'blunt', much: 1, lands: 0.5 }, temper: 'curious', senses: { hearing: 'keen' }, moves: ['flies'], speed: 'fast',
    levels: [4, 10], home: ['garden', 'roots', 'built'], niche: 'forager', lives: 'pair', cuddles: ['greenBird'],
    nature: 'greenBird', act: 'repeating', bird: true,
  }),
  beast('eternalBird', 24, 'medium', 'deep-blue', BIRD, {
    hp: 5, blow: { much: 1, lands: 0.5 }, temper: 'bold', senses: { sight: 'keen' }, moves: ['walks', 'flies'],
    levels: [6, 12], home: ['garden', 'lanternLight'], niche: 'forager', lives: 'pair', prey: ['thirstSerpent', 'sleepSerpent', 'bloodSerpent'],
    nature: 'eternalBird', act: 'screaming', bird: true, neverUnwary: true, lordProof: true, keeps: true,
  }),
  beast('phoenix', 25, 'medium', 'red', { ...BIRD, ink: 'flame', color: undefined }, {
    hp: 6, blow: { kind: 'burning', much: 2, lands: 0.5 }, temper: 'calm', moves: ['flies'], speed: 'plain',
    levels: [6, 10], home: ['warmGround', 'ash'], niche: 'none', one: true, fire: false, meat: 0,
    nature: 'phoenix', act: 'burning', bird: true, day: null,
  }),

  // ---- 3.4 grazers and herds ----------------------------------------------------------------------
  beast('hiddenStag', 26, 'large', 'light-green', 'y', {
    hp: 12, blow: { much: 3, lands: 0.5, cornered: true }, temper: 'shy', sleeper: 'light', senses: { hearing: 'keen' }, moves: ['walks', 'swims'], speed: 'quick',
    levels: [2, 9], home: ['shortGrass', 'garden', 'runningWater'], niche: 'grazer', lives: 'herd', remedy: 'dittany', fears: ['darkDog'], plays: ['hiddenStag'], cuddles: ['fleshAnimal'],
    prey: ['thirstSerpent', 'sleepSerpent', 'bloodSerpent', 'doubleSerpent'], nature: 'hiddenStag', act: 'drawing', deafEating: true,
  }),
  beast('elk', 27, 'large', 'deep-green', 'y', {
    hp: 16, blow: { kind: 'blunt', much: 4, lands: 0.5 }, temper: 'shy', senses: { hearing: 'keen' }, moves: ['walks', 'swims'], speed: 'quick',
    levels: [4, 8], home: ['moss', 'roots', 'reedBank'], niche: 'grazer', lives: 'pair', fears: ['darkDog'],
    nature: 'elk', act: 'leaning',
  }),
  beast('horse', 28, 'large', 'light-blue', 'u', {
    hp: 14, blow: { kind: 'blunt', much: 3, lands: 0.5 }, temper: 'shy', senses: { sight: 'keen', hearing: 'keen' }, speed: 'fast',
    levels: [3, 9], home: ['shortGrass', 'garden'], niche: 'grazer', lives: 'herd', friend: 'help', favourite: 'bread', fears: ['greenLion'], plays: ['horse'], cuddles: ['horse'],
    nature: 'horse', act: 'guarding', brave: true,
  }),
  beast('sheep', 29, 'medium', 'white', 'w', {
    hp: 5, blow: { kind: 'blunt', much: 2, lands: 0.5, cornered: true }, temper: 'shy',
    levels: [2, 8], home: ['shortGrass', 'garden'], niche: 'grazer', lives: 'flock', friend: 'shear', fears: ['darkDog', 'fox', 'greenLion', 'mirrorCat', 'beastOfFace'], cuddles: ['sheep'],
    nature: 'sheep', act: 'following',
  }),
  beast('goat', 30, 'medium', 'light-yellow', 'g', {
    hp: 6, blow: { kind: 'blunt', much: 2, lands: 0.5 }, temper: 'curious', senses: { sight: 'keen' }, moves: ['walks', 'climbs'], speed: 'quick',
    levels: [3, 10], home: ['scree', 'thicket', 'garden'], niche: 'grazer', lives: 'herd', friend: 'milk', remedy: 'dittany', plays: ['goat'],
    nature: 'goat', taintProof: true,
  }),
  beast('earthlyPig', 31, 'medium', 'flesh', 'p', {
    hp: 8, blow: { much: 2, lands: 0.5 }, temper: 'calm', senses: { smell: 'keen' },
    levels: [3, 9], home: ['mire', 'garden', 'bareDirt', 'bones'], niche: 'omnivore', lives: 'herd', plays: ['earthlyPig'], cuddles: ['earthlyPig'],
    nature: 'earthlyPig', act: 'rooting', day: { foods: ['carrion', 'worms', 'forage'] },
  }),
  beast('playfulBeast', 32, 'large', 'deep-yellow', 't', {
    hp: 12, blow: { much: 3, lands: 0.5 }, temper: 'playful', speed: 'quick',
    levels: [4, 9], home: ['thicket', 'runningWater', 'shortGrass'], niche: 'grazer', friend: 'help',
    nature: 'playfulBeast', act: 'sawing',
  }),
  beast('uselessBull', 33, 'large', 'red', 'o', {
    hp: 14, blow: { kind: 'blunt', much: 2, lands: 0.5, cornered: true }, temper: 'shy', speed: 'quick',
    levels: [3, 8], home: ['shortGrass', 'sand'], niche: 'grazer', lives: 'pair',
    nature: 'uselessBull', act: 'fouling',
  }),
  beast('hangedOx', 34, 'large', 'violet', 'o', {
    hp: 16, blow: { kind: 'blunt', much: 3, lands: 0.4 }, guard: 15, temper: 'calm', senses: { sight: 'dull' }, speed: 'slow',
    levels: [4, 10], home: ['mire', 'fume', 'reedBank'], niche: 'grazer', nature: 'hangedOx', act: 'looking', gasProof: true,
  }),
  beast('ambiguousBeast', 35, 'large', 'black', 'q', {
    hp: 12, blow: { much: 3, lands: 0.4, cornered: true }, temper: 'shy',
    levels: [4, 10], home: ['roots', 'thicket', 'garden'], niche: 'grazer', friend: 'help', nature: 'ambiguousBeast', still: true,
  }),
  beast('beastOfTower', 36, 'large', 'deep-yellow', 'n', {
    hp: 24, blow: { kind: 'blunt', much: 5, lands: 0.5 }, guard: 30, temper: 'calm',
    levels: [6, 10], home: ['garden', 'shortGrass', 'reedBank'], niche: 'grazer', lives: 'pair', friend: 'peace', one: true, fears: ['earthlyPig'], plays: ['beastOfTower'], cuddles: ['beastOfTower'],
    nature: 'beastOfTower', day: { fill: 8, gorge: 12 },
  }),
  beast('horseOfRiver', 37, 'large', 'deep-blue', 'u', {
    hp: 20, blow: { much: 5, lands: 0.6 }, guard: 30, temper: 'calm', moves: ['swims', 'walks'], speed: 'slow',
    levels: [6, 10], home: ['reedBank', 'stillWater', 'mire'], niche: 'grazer', lives: 'pair', nature: 'horseOfRiver', swimmer: true,
  }),
  beast('fleshFlower', 38, 'medium', 'flesh', 'w', {
    hp: 4, blow: { much: 0, lands: 0 }, temper: 'shy', moves: ['rooted'], speed: 'slow',
    levels: [6, 9], home: ['garden'], niche: 'grazer', nature: 'fleshFlower', rooted: true, day: { range: 0, roam: [1, 1], stroll: 0 },
  }),
  beast('fleshAnimal', 39, 'large', 'flesh', 'o', {
    hp: 14, blow: { much: 0, lands: 0 }, temper: 'calm',
    levels: [8, 10], home: ['shortGrass', 'garden', 'reedBank'], niche: 'grazer', friend: 'help', cuddles: ['hiddenStag'],
    nature: 'fleshAnimal', act: 'cleansing', neverFlees: true, brave: true, never: ['afraid', 'enraged'],
  }),

  // ---- 3.5 hunters and robbers ----------------------------------------------------------------------
  beast('darkDog', 40, 'medium', 'red', 'd', {
    hp: 7, blow: { much: 2, lands: 0.65 }, temper: 'bold', senses: { sight: 'keen', hearing: 'keen', smell: 'keen' }, moves: ['walks', 'swims'], speed: 'quick',
    levels: [4, 12], home: ['scree', 'bones', 'dark'], niche: 'hunter', lives: 'pack', fears: ['greenLion'], plays: ['darkDog'], cuddles: ['darkDog'],
    prey: ['small', 'earthlyPig', 'sheep', 'goat'], nature: 'darkDog', darkSight: true, eyes: true, straightBite: true, lordProof: true, dog: true,
    day: { foods: ['carrion', 'forage'] },
  }),
  beast('greatBeast', 41, 'large', 'deep-green', 'b', {
    hp: 16, blow: { kind: 'blunt', much: 4, lands: 0.6 }, guard: 15, temper: 'calm', sleeper: 'deep', senses: { smell: 'keen' }, moves: ['walks', 'climbs'],
    levels: [4, 9], home: ['dark', 'moss', 'roots'], niche: 'omnivore', favourite: 'honey', remedy: 'ants', prey: ['small'],
    nature: 'greatBeast',
  }),
  beast('glutton', 42, 'medium', 'black', 'g', {
    hp: 9, blow: { much: 3, lands: 0.6 }, temper: 'bold', senses: { smell: 'keen' }, moves: ['walks', 'climbs'],
    levels: [5, 10], home: ['bones', 'scree', 'dark'], niche: 'scavenger', prey: ['small'], nature: 'glutton', act: 'wedged',
    day: { gorge: 8 },
  }),
  beast('jealousCat', 43, 'medium', 'light-yellow', 'x', {
    hp: 6, blow: { much: 2, lands: 0.6 }, temper: 'curious', senses: { sight: 'keen' }, moves: ['walks', 'climbs'], speed: 'quick',
    levels: [4, 9], home: ['crystal', 'scree', 'rubble', 'shards'], niche: 'hunter', prey: ['bird', 'blackBird', 'birdOfBranch', 'small'],
    nature: 'jealousCat', act: 'burying', wallSight: true, neverUnwary: true, day: { foods: ['carrion'] },
  }),
  beast('mirrorCat', 44, 'large', 'deep-yellow', 'x', {
    hp: 14, blow: { much: 4, lands: 0.75 }, temper: 'fierce', senses: { sight: 'keen' }, speed: 'fast',
    levels: [7, 10], home: ['dark', 'roots', 'reedBank'], niche: 'hunter', prey: ['medium'], fire: false,
    nature: 'mirrorCat', act: 'tending', day: { foods: ['carrion'] },
  }),
  beast('amorousBeast', 45, 'large', 'light-green', 'x', {
    hp: 14, blow: { much: 4, lands: 0.6 }, temper: 'calm', sleeper: 'deep', senses: { smell: 'keen' }, speed: 'quick',
    levels: [5, 9], home: ['moss', 'garden'], niche: 'hunter', prey: ['medium'], nature: 'amorousBeast', act: 'breathing',
    day: { foods: ['carrion'], hungryEvery: [700, 900], firstHunger: [300, 600] },
  }),
  beast('greenLion', 46, 'large', 'deep-green', 'l', {
    hp: 18, blow: { much: 5, lands: 0.65 }, temper: 'fierce', speed: 'quick',
    levels: [5, 10], home: ['warmGround', 'sand', 'garden'], niche: 'hunter', lives: 'pair', fears: ['solarBird'], fire: false, plays: ['greenLion'], cuddles: ['greenLion'],
    prey: ['medium', 'lanternBird', 'blueAnimal'], nature: 'greenLion', act: 'devouring', neverUnwary: true, sparesStill: true, day: { foods: ['carrion'] },
  }),
  beast('beastOfVoice', 47, 'medium', 'deep-yellow', 'v', {
    hp: 8, blow: { much: 3, lands: 0.55 }, temper: 'curious', senses: { hearing: 'keen' }, speed: 'fast',
    levels: [5, 10], home: ['bones', 'dark'], niche: 'scavenger', lives: 'pack', fears: ['greenLion'], prey: ['blueDog', 'fleshDog', 'darkDog', 'greenBird', 'small'],
    nature: 'beastOfVoice', act: 'calling', day: { foods: ['carrion'] },
  }),
  beast('beastOfFace', 48, 'large', 'red', 'l', {
    hp: 14, blow: { much: 4, lands: 0.6 }, temper: 'fierce', speed: 'quick',
    levels: [7, 10], home: ['dark', 'sand', 'scree'], niche: 'hunter', prey: ['medium'],
    nature: 'beastOfFace', act: 'shooting', spines: { much: 2, lands: 0.6, reach: 4, a_day: 4 }, day: { foods: ['carrion'] },
  }),

  // ---- 3.6 in and beside water --------------------------------------------------------------------
  beast('crayfish', 49, 'medium', 'light-blue', { char: 'k', drawing: 25 }, {
    hp: 8, blow: { much: 2, lands: 0.6, rider: [{ line: 'held', does: 'sets', long: { dose: 2 }, source: 'crayfish' }] }, guard: 15, temper: 'bold', moves: ['swims', 'walks'], speed: 'slow',
    levels: [2, 10], home: ['stillWater', 'reedBank'], niche: 'scavenger', fears: ['otter', 'blueDog', 'fleshDog'], nature: 'crayfish', act: 'holding', swimmer: true,
  }),
  beast('beaver', 50, 'medium', 'deep-blue', 'b', {
    hp: 6, blow: { much: 2, lands: 0.5 }, temper: 'shy', moves: ['swims', 'walks'],
    levels: [2, 8], home: ['runningWater', 'reedBank'], niche: 'grazer', lives: 'pair', cuddles: ['beaver'], nature: 'beaver', act: 'showing', sign: 'dam', swimmer: true,
  }),
  beast('otter', 51, 'medium', 'light-blue', 'j', {
    hp: 5, blow: { much: 1, lands: 0.6 }, temper: 'playful', moves: ['swims', 'walks'], speed: 'quick',
    levels: [3, 9], home: ['runningWater', 'stillWater', 'reedBank'], niche: 'hunter', lives: 'pair', friend: 'fish', plays: ['otter'], cuddles: ['otter'], prey: ['crayfish'],
    nature: 'otter', swimmer: true, day: { foods: ['fish', 'carrion'] },
  }),
  beast('seal', 52, 'medium', 'white', 's', {
    hp: 8, blow: { much: 2, lands: 0.5 }, temper: 'calm', sleeper: 'deepest', moves: ['swims', 'walks'], speed: 'slow',
    levels: [6, 10], home: ['deepWater', 'reedBank', 'ice'], niche: 'hunter', lives: 'herd', fears: ['greatFish'], plays: ['seal'],
    nature: 'seal', swimmer: true, day: { foods: ['fish'] },
  }),
  beast('greatFish', 54, 'large', 'deep-green', 'f', {
    hp: 16, blow: { much: 5, lands: 0.6 }, temper: 'fierce', senses: { smell: 'keen' }, moves: ['swims'], speed: 'fast',
    levels: [6, 10], home: ['deepWater'], niche: 'hunter', prey: ['medium', 'small'], nature: 'greatFish', act: 'leaping', fish: true, swimmer: true, waterOnly: true,
    day: { foods: ['fish', 'carrion'] }, never: ['wet', 'burning', 'lame'],
  }),
  beast('twinFish', 55, 'medium', 'violet', 'f', {
    hp: 5, blow: { much: 0, lands: 0 }, temper: 'shy', moves: ['swims'],
    levels: [6, 10], home: ['deepWater', 'runningWater'], niche: 'forager', lives: 'pair', fears: ['greatFish'],
    nature: 'twinFish', fish: true, swimmer: true, waterOnly: true, never: ['wet', 'burning', 'lame'],
  }),
  beast('fishOfMusic', 56, 'large', 'flesh', 'f', {
    hp: 14, blow: { kind: 'blunt', much: 3, lands: 0.6 }, temper: 'playful', senses: { hearing: 'keen' }, moves: ['swims'], speed: 'fast',
    levels: [6, 10], home: ['deepWater'], niche: 'hunter', lives: 'herd', plays: ['fishOfMusic'], enemies: ['beastOfTears'],
    nature: 'fishOfMusic', act: 'carrying', fish: true, swimmer: true, waterOnly: true, day: { foods: ['fish'] }, never: ['wet', 'burning', 'lame'],
  }),
  beast('beastOfTears', 58, 'large', 'deep-green', 'z', {
    hp: 18, blow: { much: 5, lands: 0.6 }, guard: 30, temper: 'bold', moves: ['swims', 'walks'], speed: 'slow',
    levels: [6, 10], home: ['reedBank', 'stillWater', 'mire'], niche: 'hunter', prey: ['medium', 'small'],
    nature: 'beastOfTears', act: 'weeping', swimmer: true, day: { foods: ['carrion'] },
  }),
  beast('innerBeast', 59, 'small', 'deep-blue', 'i', {
    hp: 4, blow: { much: 1, lands: 0.6 }, temper: 'bold', moves: ['swims', 'walks'], speed: 'quick',
    levels: [6, 10], home: ['mire', 'reedBank'], niche: 'hunter', prey: ['beastOfTears', 'greatFish'], nature: 'innerBeast', act: 'coating', swimmer: true,
    day: { foods: ['fish', 'forage'] },
  }),

  // ---- 3.7 serpents ---------------------------------------------------------------------------------
  // their bites, each with its rider: what does not take yet (a line part 08 has not defined) falls
  // back on its `else`
  serpent('thirstSerpent', 61, 'light-yellow', {
    levels: [4, 8], home: ['sand', 'saltCrust'],
    blow: { kind: 'sharp', much: 1, lands: 0.6, unfelt: true, rider: [{ line: 'belly', does: 'takes', much: 1 }, { line: 'thirst', does: 'sets', long: { dose: 100 }, source: 'thirstSerpent' }] },
  }),
  serpent('sleepSerpent', 62, 'light-blue', {
    levels: [3, 9], home: ['moss', 'roots', 'warmGround'], deafToCalm: true,
    blow: { kind: 'sharp', much: 1, lands: 0.6, rider: [{ line: 'asleep', does: 'sets', long: { dose: 30 }, source: 'sleepSerpent', else: { line: 'energy', does: 'takes', much: 8 } }] },
  }),
  serpent('bloodSerpent', 63, 'red', {
    levels: [4, 10], home: ['thicket', 'scree', 'thorns', 'brambles'],
    blow: { kind: 'sharp', much: 1, lands: 0.6, rider: [{ line: 'bleeding', does: 'sets', much: 'plain', long: 'healed', source: 'bloodSerpent', else: { line: 'weakness', does: 'adds', much: 1, long: { dose: 300 }, source: 'bloodSerpent' } }] },
  }),
  serpent('doubleSerpent', 64, 'white', {
    levels: [8, 12], home: ['dark', 'ice'], neverUnwary: true, eyes: true, twoBites: true, lordProof: true, never: ['cold'],
    blow: { kind: 'sharp', much: 1, lands: 0.6 },
  }),
  beast('littleKing', 65, 'small', 'deep-blue', 'k', {
    hp: 3, blow: { much: 0, lands: 0 }, temper: 'fierce', moves: ['crawls'], speed: 'slow',
    levels: [7, 12], home: ['sand', 'saltCrust', 'ash'], niche: 'scavenger', nature: 'littleKing', act: 'looking', sign: 'deadGround', lordProof: true,
    fears: ['solarBird', 'ermine'], day: { range: 0, foods: ['carrion'] },
  }),
  serpent('circularSerpent', 66, 'black', {
    size: 'large', hp: 20, moves: ['rooted'], speed: 'slow', sleeper: 'deep', lives: 'alone', one: true,
    levels: [10, 12], home: ['dark', 'fume'], niche: 'none', senses: { sight: 'dull', hearing: 'none', smell: 'none' }, hidden: false, rooted: true,
    blow: { kind: 'blunt', much: 5, lands: 0.5 }, nature: 'circularSerpent', lordProof: true, never: ['starved'], day: null, strikesBeside: false,
  }),
]);

// The serpents, as a family: what the stag, the ermine and the eternal bird hunt, and what flees
// the amorous beast's breath.
export const SERPENTS = ['thirstSerpent', 'sleepSerpent', 'bloodSerpent', 'doubleSerpent', 'circularSerpent'];
// The seven that do not fear a lord (rule 54).
export const BESIDE_LORDS = ['blackBird', 'eternalBird', 'littleKing', 'doubleSerpent', 'darkDog', 'circularSerpent', 'bats'];
