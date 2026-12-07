// Level 4, the black sand: spec/opus-levels.md section 3 (the structure and the economy) as
// spec/opus-fill/level-04.md calibrates it (who lives where, what lies where). The desert in the
// dark: no lantern, no water, no draught, no stairs down. Sound, touch and two crystals do the work
// of sight, a carried light is a beacon, and the dead keep in sand and salt. Three ways down: the
// slope in the ruin, the abyss, and the bare hole with the short rope (fair) left hanging.
//
// Animals (9 of 5 kinds, whole 15): a pack of 3 dark dogs on the floor of bones, 2 earthly pigs in
// the hole room, a pair of thirst serpents in the sand, the jealous cat in the ruin, the dormouse in
// the villi. Economy: 3 ready-made meals in the sack on the salt, the loose battery (8) in the dogs'
// den, the hanging rope, the hook, a stick of dynamite in the snare's box, crystals plain and small
// (4 love). Remains of those who came before: "with remains" things are a step worse (fair).
// Part 04's: the cat's buried stones (moon and magnetic), dead flower and black cap on the bones,
// illioris on the ledge, the full root in the sand (the dungeon's one), desert herb on the salt;
// villi by the handful from the villi themselves. No books: no square of the level is lit. The
// Guide's crossing is the rope hole's edge (lords).

export default {
  depth: 4,
  tendency: ['blackSand'],
  rooms: {
    // [0,0] the ruin · way down: the slope `(3,3)` to level 5's hidden fire. The slope, the cat with
    // its buried stones, the scorpions in the rubble, and one miner's kit by his remains.
    nw: {
      kind: 'ruin',
      map: [
        '#######',
        '#,,.,,#',
        '#,.,.,#',
        '#;./.,+', // (1,3): the remains of one who came down with the floor (calibration)
        '#.,,,.#',
        '#,.,.,#',
        '###n###',
      ],
      put: [
        // the jealous cat: its den on the rubble; it sees you through a wall
        { animal: 'jealousCat', at: [5, 1] },
        { small: 'fleas', at: [5, 1], n: 2 },
        // scorpions under the loose stones of the rubble
        { small: 'scorpions', n: 2 },
        // the miner's remains, and his kit beside them
        { corpse: null, at: [1, 3], bones: true },
        { thing: 'jawTrap', at: [1, 2], ruin: 1 },
        { thing: 'hardHat', at: [2, 2], ruin: 1 },
        { thing: 'pickaxe', at: [1, 4], ruin: 1 },
        // the cat's stones, buried in the rubble (part 04's): felt for, or turned up by the pigs
        { thing: 'moonStone', at: [1, 5], hidden: true },
        { thing: 'magneticStone', at: [5, 5], hidden: true },
      ],
    },
    // [1,0] the floor of bones: the level's cache. Every step loud; the dark dogs' den; the battery
    // they lie by, and the kit of the two they killed.
    n: {
      kind: 'floorOfBones',
      map: [
        '#######',
        '#;;;;;#',
        '#;;;;;#',
        '+;;;;;+',
        '#;;;;;#',
        '#;;;;;#',
        '###x###', // the secret passage to the snare: a thin wall
      ],
      put: [
        // a pack of 3 dark dogs, asleep on their heap by the battery, a square each (the battery's
        // own square left clear: the merge of the levels)
        { animal: 'darkDog', at: [[3, 2], [3, 1], [4, 2]] },
        { small: 'fleas', at: [3, 2], n: 4 },
        // beetles and flies among the bones
        { small: 'beetles', n: 4 },
        { stock: 'flies', on: ['bones'], now: 4 },
        // the loose battery, 8 charges
        { thing: 'battery', at: [2, 1], charges: 8 },
        // a fighter's remains, with his weapons
        { corpse: null, at: [3, 5], bones: true },
        { thing: 'dagger', at: [3, 4], ruin: 1 },
        { thing: 'throwingKnife', at: [2, 5], ruin: 1 },
        { thing: 'throwingKnife', at: [4, 5], ruin: 1 },
        { thing: 'steelSpear', at: [2, 4], ruin: 1 },
        { thing: 'club', at: [4, 4], ruin: 1 },
        // a second's remains, with a flask, a hammer and what kept out the air
        { corpse: null, at: [1, 3], bones: true },
        { thing: 'flask', at: [1, 2] },
        { thing: 'sledgehammer', at: [1, 4], ruin: 1 },
        { thing: 'filter', at: [2, 2] },
        { thing: 'gasMask', at: [2, 3], ruin: 1 },
        // among the bones, away from the den: dead flower (dug) and black cap (scraped)
        { plant: 'deadFlower', at: [5, 4] },
        { plant: 'blackCap', at: [1, 1] },
      ],
    },
    // [2,0] the narrow room · stairs up `(6,3)` from level 3. The pause: the foot of the stairs left
    // empty, so the dark begins with nothing in it.
    ne: {
      kind: 'narrowRoom',
      map: [
        '#######',
        '#######',
        '#######',
        '+.....<',
        '###.###',
        '###.###',
        '###n###',
      ],
    },
    // [0,1] the abyss · way down: the abyss `(2..4, 2..4)` to level 5's field of ashes. The ledge, a
    // light-bearer's leavings on it, the plain crystal lighting its own square.
    w: {
      kind: 'abyss',
      map: [
        '###n###',
        '#.....#',
        '#.AAA;#', // (5,2): the remains of one who walked the ledge with a light (calibration)
        '#.AAA.+',
        '#.AAA.#',
        '#*....#',
        '#######',
      ],
      put: [
        { fx: [1, 5], size: 'plain' },
        { corpse: null, at: [5, 2], bones: true },
        { thing: 'torch', at: [4, 1], burnt: 200, ruin: 1 },
        { thing: 'boots', at: [5, 3], ruin: 1 },
        { thing: 'lampOil', at: [5, 1] },
        // illioris by the crystal, the dark's cure: dug, and whole only while nothing awake sees
        { plant: 'illioris', at: [1, 4] },
      ],
    },
    // [1,1] the snare: webs that hold what comes in, and burn in a turn. Things caught in them.
    c: {
      kind: 'snare',
      map: [
        '###x###',
        '#ww.ww#',
        '#w.w.w#',
        '+.www.+',
        '#w.w.w#',
        '#ww.ww#',
        '###+###',
      ],
      put: [
        // hanged spiders, and flies and moths held alive in the webs
        { small: 'hangedSpiders', n: 2 },
        { stock: 'flies', on: ['web'], now: 4 },
        { stock: 'poorMoths', on: ['web'], now: 2 },
        { thing: 'candle', at: [1, 1] },
        { thing: 'box', at: [3, 2], inside: [{ key: 'dynamite' }] },
        { thing: 'workGloves', at: [5, 3] },
      ],
    },
    // [2,1] the thirsty sand · arrival: level 3's hole lands at `(3,3)`. Sand that swallows, a bite
    // you do not feel, and what the sand has swallowed.
    e: {
      kind: 'thirstySand',
      map: [
        '###n###',
        '#sssss#',
        '#sssss#',
        '+sssss#',
        '#sssss#',
        '#sssss#',
        '###+###',
      ],
      put: [
        // the pair of thirst serpents, hidden in the sand; they hunt the salt next door
        { animal: 'thirstSerpent', at: [[1, 5], [5, 1]], roam: ['e', 's'] },
        // a dance spider's hole
        { small: 'danceSpiders', at: [4, 4], n: 1 },
        // buried: 3 turns a square to dig
        { thing: 'lid', at: [4, 2], hidden: true },
        { thing: 'matches', at: [2, 4], hidden: true },
        // the full root, the dungeon's one, in the corner of the sand
        { plant: 'fullRoot', at: [1, 1] },
      ],
    },
    // [0,2] the hole · way down: bare hole `(2,2)`, the short rope hanging, to level 5's lake of
    // fire. The pigs' room: the rope, the hook, the pigs and the ants.
    sw: {
      kind: 'hole',
      map: [
        '#######',
        '#.....#',
        '#.O...#',
        '#.....+',
        '#..I..#',
        '#.....#',
        '#######',
      ],
      put: [
        // the Guide's crossing on this level (opus-levels 3.13): the edge of the hole with the
        // hanging rope, east of it first; never south of it (its sign rises over the square behind,
        // and would stand over the hole) nor west (where you come up the rope)
        { 'lords.place': 'impersonalGuide', at: [3, 2] },
        { 'lords.place': 'impersonalGuide', at: [2, 1] },
        { 'lords.place': 'impersonalGuide', at: [3, 3] },
        { 'lords.place': 'impersonalGuide', at: [3, 1] },
        { 'lords.place': 'impersonalGuide', at: [1, 1] },
        // a short rope already hanging down the hole, fair (opus-levels 2.2, way 13)
        { hole: [2, 2], rope: { ruin: 1, yards: 3 } },
        // the earthly pigs: their den, a heap in the corner
        { animal: 'earthlyPig', count: 2, at: [5, 5] },
        { small: 'fleas', at: [5, 5], n: 2 },
        // the ant heap, and a small lion beside it
        { small: 'ants', at: [3, 4], n: 8 },
        { stock: 'smallLions', on: ['floor'], now: 1, holds: 1 },
        { thing: 'hook', at: [4, 1] },
        // smoke from the lake of fire below rises through the hole
        { gas: 'smoke', puffs: 1 },
      ],
    },
    // [1,2] the white field: salt that keeps meat. The remains it kept, with their food in a sack,
    // and vessels to carry salt in.
    s: {
      kind: 'whiteField',
      map: [
        '###+###',
        '#aaaaa#',
        '#aaaaa#',
        '+aa;aar', // the rubble-choked passage to the villi
        '#aaaaa#',
        '#aaaaa#',
        '#######',
      ],
      put: [
        { corpse: null, at: [3, 3], bones: true },
        // the sack: 3 meals that keep
        {
          thing: 'sack',
          at: [3, 4],
          ruin: 1,
          inside: [
            { key: 'canOfBeans' },
            { key: 'crackers' },
            { key: 'crackers' },
            { key: 'chocolate' },
            { key: 'soda' },
            { key: 'driedMeat' },
          ],
        },
        { thing: 'bottle', at: [2, 2] },
        { thing: 'pants', at: [4, 3], ruin: 1 },
        { thing: 'rag', at: [2, 4] },
        { thing: 'plasticBag', at: [3, 2], ruin: 1 },
        { thing: 'jar', at: [4, 2] },
        { thing: 'vial', at: [2, 3] },
        // desert herb in the corner of the salt, seen (picked). The salt itself gives no handful:
        // part 04's grounds' handfuls have no salt crust, and the deal puts no bag of salt here
        { plant: 'desertHerb', at: [1, 5] },
      ],
    },
    // [2,2] the villi · arrival: level 3's hole lands at `(3,3)`. Silence, a way past sleepers;
    // where a sleeper fattens.
    se: {
      kind: 'villi',
      map: [
        '###+###',
        '#vvvvv#',
        '#vvvvv#',
        'rvvvvv#',
        '#vvvvv#',
        '#vvvv*#', // the small crystal
        '#######',
      ],
      put: [
        // the dormouse, asleep at its nest; it never leaves the room
        { animal: 'dormouse', at: [5, 1], roam: ['se'] },
        { thing: 'bow', at: [1, 1] },
        { thing: 'arrows', at: [2, 1], count: 6 },
      ],
    },
  },
};
