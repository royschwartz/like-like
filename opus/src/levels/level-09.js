// Level 9, the golden garden, as spec/opus-levels.md section 3 draws it and spec/opus-fill/level-09.md
// calibrates it: lit, lush and poisonous. Every thorn is a bramble that doses you deep green (the
// Lantern's bane), the last machines are all empty, the last battery lies in a sleeping panther's
// cave, and friends give: the goats their milk, the flesh animal a clean pool and its body between
// you and a lord, the ermine its hunt over serpent ground. No stairs down: the hanged tree's root
// (both ways), a bare hole, and the workshop's hatch. The kitchen is locked; its key lies in the
// fountain's third spout.
//
// Wave B's things, placed in the second pass: the third book of prayer beside the lantern room's
// table (a table holds nothing: it lies on the floor at its side, where reading is half the time);
// the garden's plants in the tree (fortune herb in its dark corner, tedorixe, the high branch beside
// the trunk, cut from a ladder), the guardian stone buried among its roots, its glowing grass, and
// its small life tainted heavy, deep green (part 05 rule 58: everything that grows in the deep
// carries a heavy weight; the matter rows keep each plant's own strength). The fountain's three
// waters are matter's, read from the picture's 1, 2, 3. The lords: the Lantern's place is pinned to
// the north wall of the villi cave (spec/opus-levels.md 3.13); the Guide's crossing is the foot of
// the stairs in the fountain (CONFIG.lords.crossings).

export default {
  depth: 9,
  tendency: ['goldenGarden'],
  rooms: {
    // [0,0] the wild prison · arrival: level 8's hole lands at `(3,3)`, the poor rope hanging to it:
    // thorny walls all round; only the middle nine squares are safe
    nw: {
      kind: 'wildPrison',
      map: [
        'TTTTTTT',
        'T*....T',
        'T.....T',
        'T.....t',
        'T.;;..T',
        'T.....T',
        'TTT+TTT',
      ],
      put: [
        { fx: [1, 1], size: 'plain' },
        // the blood serpents, a pair, hidden in the thorns along the south wall
        { animal: 'bloodSerpent', at: [[1, 5], [5, 5]] },
        // the one who bled in the thorns, the remains at (2, 4) and (3, 4), a step worse than it came,
        // and what the serpents' bite asks for; the landing (3, 3) stays clear
        { thing: 'machete', at: [1, 3], ruin: 1 },
        { thing: 'greatSword', at: [4, 4], ruin: 1 },
        { thing: 'breastplate', at: [2, 5], ruin: 1 },
        { thing: 'pants', at: [3, 5], ruin: 1 },
        { thing: 'wineBottle', at: [4, 5] },
        { thing: 'bandage', at: [2, 3], ruin: 1 },
        { thing: 'alcohol', at: [4, 3] },
      ],
    },
    // [1,0] the lantern room · arrival: level 8's hole lands at `(3,3)`: five lanterns, bright; you
    // are seen from every passage
    n: {
      kind: 'lanternRoom',
      map: [
        '###L###',
        '#.....#',
        'L..Y..L',
        't.....d',
        '#.....#',
        '#.....#',
        '#L#+#L#',
      ],
      put: [
        // the door to the kitchen is locked: its key lies in the fountain's third spout
        { lock: [6, 3], key: 'kitchen9' },
        // the eternal birds, a cock and a hen: they range here and through the garden, and scream
        // at a hunter, or at you with a weapon or a flame in your hands
        { animal: 'eternalBird', count: 2, at: [1, 5], asleep: false, roam: ['n', 'c', 'w'] },
        // the lantern, the last of three
        { thing: 'lantern', at: [5, 5] },
        // the third book of prayer (the great help, the eternal moment, the return of the shadow;
        // degree 2), at the table's side (the table holds nothing), off the landing (3, 3)
        { thing: 'largePrayerBook', at: [4, 2] },
      ],
    },
    // [2,0] the kitchen · dead end: the last larder, for whoever brings it charge
    ne: {
      kind: 'kitchen',
      map: [
        'HHHHHHH',
        'HZ____H',
        'H_____H',
        'd__Y__H',
        'H_____H',
        'H____QH',
        'HHHLHHH',
      ],
      put: [
        // the refrigerator has no battery: a can of fish, the last ready-made food in the dungeon
        { thing: 'canOfFish', in: [1, 1] },
        // the chest: a jar, a vial; pills, a vial and a flask
        { thing: 'jar', in: [5, 5] },
        { thing: 'vial', in: [5, 5] },
        { thing: 'pills', in: [5, 5] },
        { thing: 'vial', in: [5, 5] },
        { thing: 'flask', in: [5, 5] },
      ],
    },
    // [0,1] the tree · way down: the hanged tree's root `(3,3)` to level 10: the level's ecosystem
    w: {
      kind: 'tree',
      map: [
        '###+###',
        '#jjjjX#',
        '#jjJjj#',
        '#jjOjj+',
        '#j"jgj#',
        '#--jgjL',
        '###d###',
      ],
      put: [
        // the hanged tree's root, down the hole beside the trunk: it never wears (way 25)
        { hole: [3, 3], rope: { root: true } },
        // the hive's bees; the shallow pool's leeches and mosquitoes
        { small: 'bees', at: [5, 1], reach: 1, n: 4 },
        { small: 'leeches', n: 3 },
        { small: 'mosquitoes', n: 3 },
        // the tree's small life: worms in its wood and on its leaves (heavy, deep green, as all that
        // grows here), beetles on its flowers
        { stock: 'treeWorms', taint: { color: 'deep-green', weight: 'heavy' } },
        { stock: 'leafWorms', taint: { color: 'deep-green', weight: 'heavy' } },
        { stock: 'amorousBeetles' },
        // the garden's plants: fortune herb in the dark corner the lantern and the passages leave,
        // tedorixe by the east passage, the high branch up in the tree beside the trunk (cut from a
        // ladder carried there; seen from the room, where over the trunk the trunk would hide it), the guardian stone buried among the roots (dig)
        { plant: 'fortuneHerb', at: [1, 2], strength: 'heavy' },
        { plant: 'tedorixe', at: [5, 3], strength: 'heavy' },
        { plant: 'highBranch', at: [2, 2], strength: 'heavy' },
        { thing: 'guardianStone', at: [2, 3], hidden: true },
        // the flesh animal asleep in the garden: once a day it drinks at the pool and cleans it
        { animal: 'fleshAnimal', at: [4, 4] },
        // the birds of the branch, a pair for life, nesting high in the tree over (4, 2); each day
        // one brings back a sprig from a growing thing on the level
        { animal: 'birdOfBranch', count: 2, at: [4, 2], asleep: false },
      ],
    },
    // [1,1] the painful path: brambles, deep green, with a way cut along the middle row and the
    // north column; the deep green staff a step off it
    c: {
      kind: 'painfulPath',
      map: [
        '###+###',
        '#&&.&&#',
        '#&&.&&#',
        '+.....n',
        '#&&&&&#',
        '#&&&&&#',
        '#######',
      ],
      put: [
        { brambles: 'deep-green' },
        { thing: 'deepGreenStaff', at: [2, 4] },
        // the goats, sleeping together in the thicket; friendly, one lets you milk it once a day
        { animal: 'goat', count: 2, at: [5, 1] },
        { small: 'fleas', at: [5, 1], n: 2 },
        // the ermine in the thicket: it hunts the blood serpents of the wild prison
        { animal: 'ermine', at: [1, 5] },
      ],
    },
    // [2,1] the hole · way down: bare hole `(3,3)` to level 10's foul pool: a cave of villi, where
    // no step is heard
    e: {
      kind: 'hole',
      map: [
        '#######',
        '#vvvvv#',
        '#v*vvv#',
        'nvvOvv#',
        '#vvvvv#',
        '#vvvvv#',
        '###+###',
      ],
      put: [
        { fx: [2, 2], size: 'plain' },
        // the Lantern's place, against the north wall of this dark cave
        { 'lords.place': 'awareLantern', at: [4, 1] },
        { 'lords.place': 'awareLantern', at: [5, 1] },
        // the amorous beast: it has fed, and sleeps deep, on the last battery in the dungeon
        { animal: 'amorousBeast', at: [5, 5] },
        { small: 'fleas', at: [5, 5], n: 2 },
        { thing: 'battery', at: [5, 5], charges: 8 },
      ],
    },
    // [0,2] the house of health · dead end: the level's pause, a machine and no charge for it (its
    // chest taken out by the calibration)
    sw: {
      kind: 'houseOfHealth',
      map: [
        'HHHdHHH',
        'H_____H',
        'H_M___H',
        'H_____H',
        'H_____H',
        'H_____H',
        'HHHLHHH',
      ],
    },
    // [1,2] the workshop · dead end · way down: the hatch `(3,3)` to level 10's throat
    s: {
      kind: 'workshop',
      map: [
        'HHHHHHH',
        'H_P___H',
        'H____QH',
        'H__0__d',
        'H_____H',
        'H_____H',
        'HHHLHHH',
      ],
      put: [
        // the squeezer has no battery; the hatch is shut. The chest: a stick of dynamite, a
        // canister, a flask, two vials, lamp oil, a whetstone
        { thing: 'dynamite', in: [5, 2] },
        { thing: 'canister', in: [5, 2] },
        { thing: 'flask', in: [5, 2] },
        { thing: 'vial', in: [5, 2] },
        { thing: 'vial', in: [5, 2] },
        { thing: 'lampOil', in: [5, 2] },
        { thing: 'whetstone', in: [5, 2] },
      ],
    },
    // [2,2] the fountain · stairs up `(6,4)` from level 8: three spouts, the same in every game
    se: {
      kind: 'fountain',
      map: [
        'HHH+HHH',
        'H_____L',
        'H1_2_3H',
        'd_____H',
        'H_____<',
        'H_____H',
        'HHHLHHH',
      ],
      put: [
        // the key to the kitchen, in the third spout's pool
        { thing: 'steelKey', at: [5, 2], opens: 'kitchen9' },
        // the ladder and the rope that go down with you
        { thing: 'aluminiumLadder', at: [1, 4] },
        { thing: 'rope', at: [2, 5], yards: 6 },
      ],
    },
  },
};
