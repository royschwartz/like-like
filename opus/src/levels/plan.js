// The fixed dungeon plan (ARCHITECTURE.md 4.2 and section 10), as data: spec/opus-levels.md
// sections 1 and 2, every choice the spec left to chance made once. The levels test checks every
// level file against it; level agents conform to it. Changing it is F2's or the architect's call
// only.
//
// Places are named nw n ne / w c e / sw s se (place = gy * 3 + gx); squares are [x, y], 0 to 6,
// the ring included. Kinds are lowerCamelCase keys of KINDS.rooms and KINDS.passages.

// ---- section 1: the game's choices --------------------------------------------------------------

// The three lords, in their slots on the great door (1.1).
export const LORDS = [
  { slot: 1, lord: 'awareLantern', color: 'light-yellow', sleeps: { depth: 11, place: 'sw' }, reach: 8, bane: 'deepGreenStaff', resists: ['deep-yellow', 'light-yellow'] },
  { slot: 2, lord: 'namelessShell', color: 'black', sleeps: { depth: 12, place: 's' }, reach: 11, bane: 'lightGreenSickle', resists: ['black'] },
  { slot: 3, lord: 'impersonalGuide', color: 'violet', sleeps: { depth: 11, place: 'se' }, reach: 4, bane: 'fleshMace', resists: ['violet'] },
];

// The five magic weapons (1.2): where each lies, on the square of its room's danger.
export const WEAPONS = [
  { weapon: 'fleshMace', color: 'flesh', depth: 5, place: 'c', at: [4, 4] },
  { weapon: 'lightBlueBow', color: 'light-blue', depth: 7, place: 'n', at: [3, 3] },
  { weapon: 'redAxe', color: 'red', depth: 8, place: 's', at: [3, 3] },
  { weapon: 'deepGreenStaff', color: 'deep-green', depth: 9, place: 'c', at: [2, 4] },
  { weapon: 'lightGreenSickle', color: 'light-green', depth: 10, place: 'ne', at: [4, 2] },
];

// Each level's tendency, first and second (1.3); the chamber has none.
export const TENDENCIES = {
  0: [], 1: ['softGrass'], 2: ['youngRiver'], 3: ['darkMirror', 'softGrass'], 4: ['blackSand'], 5: ['lakeOfFire'],
  6: ['softGrass', 'darkMirror'], 7: ['emptyLake'], 8: ['sealedCavern', 'luminousCave'], 9: ['goldenGarden'],
  10: ['deepWater', 'deadWater'], 11: ['domain', 'luminousCave'], 12: ['domain', 'deadWater'],
};

// ---- section 2: the block -----------------------------------------------------------------------

// Every way down (2.2), from level `from`, at a square of a place; each lands on the same place and
// square of the level below (stairs: on the stairs up there, stepping in). kind: stairs, hole (a
// bare hole), hatch (a hole under a lid), slope, abyss (a 3 by 3 hole: `at` is its middle), root
// (the hanged tree's, down a hole beside the trunk). rope: a short rope already hanging in the hole,
// its condition. built: whether the game has built that kind of way yet, so the levels test asks
// for it (a hatch stands as a bare hole until it is built; the slope and the abyss as plain ground;
// the root as a rope that cannot be taken).
export const WAYS = [
  { n: 1, from: 0, kind: 'hole', place: 'c', at: [3, 4] },
  { n: 2, from: 1, kind: 'stairs', place: 'ne', at: [6, 3] },
  { n: 3, from: 1, kind: 'hole', place: 'n', at: [3, 3] },
  { n: 4, from: 1, kind: 'hole', place: 'se', at: [3, 3] },
  { n: 5, from: 2, kind: 'stairs', place: 'w', at: [0, 3] },
  { n: 6, from: 2, kind: 'hole', place: 'sw', at: [3, 3] },
  { n: 7, from: 2, kind: 'hatch', place: 'nw', at: [2, 4] },
  { n: 8, from: 3, kind: 'stairs', place: 'ne', at: [6, 3] },
  { n: 9, from: 3, kind: 'hole', place: 'e', at: [3, 3] },
  { n: 10, from: 3, kind: 'hole', place: 'se', at: [3, 3] },
  { n: 11, from: 4, kind: 'slope', place: 'nw', at: [3, 3] },
  { n: 12, from: 4, kind: 'abyss', place: 'w', at: [3, 3] },
  { n: 13, from: 4, kind: 'hole', place: 'sw', at: [2, 2], rope: { ruin: 1, yards: 3 } },
  { n: 14, from: 5, kind: 'stairs', place: 'ne', at: [4, 0] },
  { n: 15, from: 5, kind: 'hole', place: 'e', at: [3, 3] },
  { n: 16, from: 5, kind: 'hatch', place: 'n', at: [3, 2] },
  { n: 17, from: 6, kind: 'stairs', place: 's', at: [3, 6] },
  { n: 18, from: 6, kind: 'hole', place: 'nw', at: [3, 3] },
  { n: 19, from: 6, kind: 'hole', place: 'w', at: [3, 3] },
  { n: 20, from: 7, kind: 'hole', place: 'ne', at: [3, 3] },
  { n: 21, from: 7, kind: 'hatch', place: 'sw', at: [3, 3] },
  { n: 22, from: 8, kind: 'stairs', place: 'se', at: [6, 4] },
  { n: 23, from: 8, kind: 'hole', place: 'nw', at: [3, 3], rope: { ruin: 2, yards: 3 } },
  { n: 24, from: 8, kind: 'hole', place: 'n', at: [3, 3] },
  { n: 25, from: 9, kind: 'root', place: 'w', at: [3, 3] },
  { n: 26, from: 9, kind: 'hole', place: 'e', at: [3, 3] },
  { n: 27, from: 9, kind: 'hatch', place: 's', at: [3, 3] },
  { n: 28, from: 10, kind: 'stairs', place: 'n', at: [3, 0] },
  { n: 29, from: 10, kind: 'hole', place: 'sw', at: [3, 3] },
  { n: 30, from: 10, kind: 'hole', place: 'se', at: [3, 3] },
  { n: 31, from: 11, kind: 'hole', place: 's', at: [3, 3] },
  { n: 32, from: 11, kind: 'hole', place: 'ne', at: [3, 3] },
];

// Which kinds of way are built now: the levels test asks the level files for these. A hatch is a
// bare hole until environment builds the hatch, and the root a rope hanging that cannot be taken.
export const BUILT_WAYS = ['stairs', 'hole', 'hatch', 'root'];

// Batteries as found (opus-levels 4.2): the charges in a machine, or lying loose. Loose ones wait
// for the battery item.
export const BATTERIES = [
  { depth: 1, place: 's', in: 'refrigerator', charges: 5 },
  { depth: 2, place: 'nw', in: 'squeezer', charges: 3 },
  { depth: 3, place: 'n', in: 'refrigerator', charges: 6 },
  { depth: 4, place: 'n', loose: true, charges: 8 },
  { depth: 5, place: 's', in: 'refrigerator', charges: 2 },
  { depth: 5, place: 'n', in: 'squeezer', charges: 3 },
  { depth: 6, place: 'sw', in: 'refrigerator', charges: 3 },
  { depth: 6, place: 'se', in: 'healingMachine', charges: 4 },
  { depth: 9, place: 'e', loose: true, charges: 8 },
];

// Each level's block (2.1): the room kind at each place in order (null: solid rock), its passages
// as [place, place, kind], and the fixtures its pictures hold.
export const BLOCK = {
  0: {
    block: [null, null, null, null, 'chamber', null, null, null, null],
    passages: [],
    fixtures: [
      { what: 'bed', place: 'c', at: [1, 1] },
      { what: 'closet', place: 'c', at: [3, 1] },
      { what: 'chest', place: 'c', at: [5, 1] },
    ],
  },
  1: {
    block: ['lanternRoom', 'hole', 'tower', 'youngRiver', 'softGrass', 'wormGround', 'darkMirror', 'kitchen', 'hole'],
    passages: [
      ['n', 'c', 'open'],
      ['ne', 'e', 'golden'],
      ['nw', 'n', 'open'],
      ['nw', 'w', 'open'],
      ['w', 'c', 'open'],
      ['w', 'sw', 'open'],
      ['c', 'e', 'open'],
      ['c', 's', 'open'],
      ['e', 'se', 'thorns'],
    ],
    fixtures: [
      { what: 'table', place: 'nw', at: [3, 2] },
      { what: 'refrigerator', place: 's', at: [1, 2] },
      { what: 'table', place: 's', at: [3, 3] },
    ],
  },
  2: {
    block: ['workshop', 'falls', 'softGrass', 'tower', 'darkMirror', 'houseOfDream', 'hole', 'fertileGround', 'wormGround'],
    passages: [
      ['nw', 'n', 'open'],
      ['n', 'ne', 'open'],
      ['n', 'c', 'open'],
      ['ne', 'e', 'door'],
      ['w', 'c', 'flooded'],
      ['w', 'sw', 'barred'],
      ['c', 's', 'open'],
      ['sw', 's', 'open'],
      ['s', 'se', 'thorns'],
    ],
    fixtures: [
      { what: 'squeezer', place: 'nw', at: [2, 1] },
      { what: 'bed', place: 'e', at: [1, 2] },
    ],
  },
  3: {
    block: ['stagnantMire', 'kitchen', 'tower', 'darkMirror', 'softGrass', 'hole', 'deepWater', 'houseOfHealth', 'hole'],
    passages: [
      ['nw', 'n', 'open'],
      ['nw', 'w', 'open'],
      ['ne', 'e', 'door'],
      ['w', 'c', 'open'],
      ['w', 'sw', 'open'],
      ['c', 'e', 'open'],
      ['c', 's', 'open'],
      ['e', 'se', 'open'],
    ],
    fixtures: [
      { what: 'refrigerator', place: 'n', at: [1, 1] },
      { what: 'table', place: 'n', at: [3, 3] },
      { what: 'healingMachine', place: 's', at: [2, 2] },
    ],
  },
  4: {
    block: ['ruin', 'floorOfBones', 'narrowRoom', 'abyss', 'snare', 'thirstySand', 'hole', 'whiteField', 'villi'],
    passages: [
      ['nw', 'n', 'open'],
      ['nw', 'w', 'narrow'],
      ['n', 'ne', 'open'],
      ['n', 'c', 'secret'],
      ['ne', 'e', 'narrow'],
      ['w', 'c', 'open'],
      ['c', 'e', 'open'],
      ['c', 's', 'open'],
      ['e', 'se', 'open'],
      ['sw', 's', 'open'],
      ['s', 'se', 'rubble'],
    ],
    fixtures: [],
  },
  5: {
    block: ['hiddenFire', 'workshop', 'tower', 'fieldOfAshes', 'bath', 'hole', 'lakeOfFire', 'kitchen', 'houseOfDream'],
    passages: [
      ['nw', 'n', 'open'],
      ['nw', 'w', 'open'],
      ['ne', 'e', 'fire'],
      ['w', 'c', 'open'],
      ['w', 'sw', 'rubble'],
      ['c', 'e', 'open'],
      ['c', 's', 'open'],
      ['e', 'se', 'door'],
    ],
    fixtures: [
      { what: 'squeezer', place: 'n', at: [2, 1] },
      { what: 'refrigerator', place: 's', at: [1, 2] },
      { what: 'table', place: 's', at: [3, 3] },
      { what: 'bed', place: 'se', at: [2, 2] },
    ],
  },
  6: {
    block: ['hole', 'deepWater', 'softGrass', 'hole', 'darkMirror', 'fertileGround', 'kitchen', 'tower', 'houseOfHealth'],
    passages: [
      ['nw', 'n', 'open'],
      ['nw', 'w', 'open'],
      ['n', 'ne', 'open'],
      ['n', 'c', 'open'],
      ['ne', 'e', 'open'],
      ['w', 'c', 'open'],
      ['w', 'sw', 'open'],
      ['c', 'e', 'open'],
      ['c', 's', 'open'],
      ['e', 'se', 'door'],
    ],
    fixtures: [
      { what: 'refrigerator', place: 'sw', at: [1, 2] },
      { what: 'table', place: 'sw', at: [3, 3] },
      { what: 'healingMachine', place: 'se', at: [2, 2] },
    ],
  },
  7: {
    block: ['thirstySand', 'lowRoom', 'hole', 'breathingRift', 'emptyLake', 'houseOfDream', 'workshop', 'strongWater', 'whiteField'],
    passages: [
      ['n', 'ne', 'narrow'],
      ['n', 'c', 'open'],
      ['ne', 'e', 'door'],
      ['nw', 'n', 'open'],
      ['nw', 'w', 'open'],
      ['w', 'c', 'open'],
      ['w', 'sw', 'door'],
      ['c', 's', 'open'],
      ['s', 'se', 'open'],
    ],
    fixtures: [
      { what: 'bed', place: 'e', at: [2, 2] },
      { what: 'squeezer', place: 'sw', at: [2, 1] },
    ],
  },
  8: {
    block: ['hole', 'hole', 'floorOfBones', 'sealedCavern', 'luminousCave', 'houseOfDream', 'thirstySand', 'hiddenFire', 'tower'],
    passages: [
      ['nw', 'n', 'open'],
      ['nw', 'w', 'secret'],
      ['n', 'ne', 'open'],
      ['n', 'c', 'door'],
      ['w', 'c', 'door'],
      ['c', 'e', 'door'],
      ['c', 's', 'open'],
      ['sw', 's', 'open'],
      ['s', 'se', 'door'],
    ],
    fixtures: [
      { what: 'bed', place: 'e', at: [2, 2] },
    ],
  },
  9: {
    block: ['wildPrison', 'lanternRoom', 'kitchen', 'tree', 'painfulPath', 'hole', 'houseOfHealth', 'workshop', 'fountain'],
    passages: [
      ['nw', 'n', 'thorns'],
      ['nw', 'w', 'thornwall'],
      ['n', 'ne', 'door'],
      ['n', 'c', 'open'],
      ['w', 'c', 'open'],
      ['w', 'sw', 'door'],
      ['c', 'e', 'narrow'],
      ['e', 'se', 'open'],
      ['s', 'se', 'door'],
    ],
    fixtures: [
      { what: 'table', place: 'n', at: [3, 2] },
      { what: 'refrigerator', place: 'ne', at: [1, 1] },
      { what: 'table', place: 'ne', at: [3, 3] },
      { what: 'healingMachine', place: 'sw', at: [2, 2] },
      { what: 'squeezer', place: 's', at: [2, 1] },
    ],
  },
  10: {
    block: ['deadWater', 'tower', 'stagnantMire', 'hangedTree', 'deepWater', 'darkMirror', 'hole', 'throat', 'hole'],
    passages: [
      ['nw', 'n', 'barred'],
      ['nw', 'w', 'open'],
      ['n', 'c', 'flooded'],
      ['ne', 'e', 'open'],
      ['w', 'c', 'open'],
      ['w', 'sw', 'narrow'],
      ['c', 'e', 'open'],
      ['c', 's', 'flooded'],
      ['e', 'se', 'open'],
    ],
    fixtures: [],
  },
  11: {
    block: ['frozenLake', 'echo', 'hole', 'floorOfBones', 'luminousCave', 'narrowRoom', 'roomOfLight', 'hole', 'crossing'],
    passages: [
      ['nw', 'n', 'open'],
      ['nw', 'w', 'open'],
      ['n', 'ne', 'open'],
      ['n', 'c', 'open'],
      ['ne', 'e', 'narrow'],
      ['w', 'c', 'open'],
      ['w', 'sw', 'open'],
      ['c', 'e', 'open'],
      ['c', 's', 'open'],
      ['e', 'se', 'open'],
      ['sw', 's', 'open'],
      ['s', 'se', 'open'],
    ],
    fixtures: [],
  },
  12: {
    block: [null, 'frozenLake', 'deadWater', 'narrowRoom', 'throneRoom', 'floorOfBones', 'stagnantMire', 'bottom', 'luminousCave'],
    passages: [
      ['n', 'ne', 'open'],
      ['ne', 'e', 'open'],
      ['w', 'sw', 'open'],
      ['c', 's', 'great'],
      ['e', 'se', 'open'],
      ['sw', 's', 'open'],
      ['s', 'se', 'open'],
    ],
    fixtures: [
      { what: 'computer', place: 'c', at: [3, 1] },
    ],
  },
};
