// Level 8, the sealed cavern with the luminous cave, as spec/opus-levels.md section 3 draws it and
// spec/opus-fill/level-08.md calibrates it: shut and stale, and dark but for crystal and embers.
// Doors on dead air, a hoard the cold has kept, crystal that rings, the phoenix over the embers that
// hide the red axe, the deep's bed, and the Lantern's first dark rooms. No lantern anywhere, no
// draught (the tendency's). The sealed cavern lets out its dead air when its door first opens (the
// environment's, by the room's kind). Its key lies among the bones where level 7's hole lands.
//
// The way back up to level 7 is yours to make: the poor short rope hanging in the north-west hole
// and the hook beside it, or level 7's wooden ladder stood under the workshop's hatch.
//
// Wave B's things, placed in the second pass: the third book of vital magic with the frozen
// traveller; star flower among the white bones, moly in the luminous cave's shards, lion herb on the
// hidden fire's ash; the jealous cat's stones buried in the shards, the wine stone among them. The
// lords: the Lantern's first level, its places pinned to the three dark walls spec/opus-levels.md
// 3.13 names (the north wall of [1,0], the east wall of [2,0], the west wall of [2,2]; every other
// dark room's walls stay its own to find); the Guide's crossing is the edge of the hole with the poor
// rope in [0,0] (CONFIG.lords.crossings), where the second jaw trap, carried there and set, holds it.

export default {
  depth: 8,
  tendency: ['sealedCavern', 'luminousCave'],
  rooms: {
    // [0,0] the hole · way down: bare hole `(3,3)`, the poor rope hanging, to level 9's wild prison
    nw: {
      kind: 'hole',
      map: [
        '#######',
        '#.;.;.#',
        '#.....#',
        '#..O..+',
        '#.;...#',
        '#.....#',
        '###x###',
      ],
      put: [
        // a short rope already hanging down the hole, poor (opus-levels 2.2, way 23)
        { hole: [3, 3], rope: { ruin: 2, yards: 3 } },
        // the dark dogs, a pack of three, starved: they eat earth; their den a heap in the corner
        // one a stray (part 05: its push is a stray's)
        { animal: 'darkDog', count: 3, at: [1, 5], vigour: -2, stray: [2] },
        { small: 'fleas', at: [1, 5], n: 2 },
        // the hook, for throwing a rope up a hole
        { thing: 'hook', at: [5, 1] },
      ],
    },
    // [1,0] the hole · way down: bare hole `(3,3)` to level 9's lantern room
    n: {
      kind: 'hole',
      map: [
        '#######',
        '#--...#',
        '#-....#',
        '+..O..+',
        '#.;;..#',
        '#.....#',
        '###d###',
      ],
      put: [
        // the small dark pool: leeches and mosquitoes
        { small: 'leeches', n: 3 },
        { small: 'mosquitoes', n: 3 },
        // the beasts of the voice in their dug hole: what you hear through a door may be them
        { animal: 'beastOfVoice', count: 2, at: [5, 5] },
        { small: 'fleas', at: [5, 5], n: 2 },
        // the Lantern stands against the north wall, which the calibration leaves clear
        { 'lords.place': 'awareLantern', at: [4, 1] },
        { 'lords.place': 'awareLantern', at: [5, 1] },
        { 'lords.place': 'awareLantern', at: [3, 1] },
        // the crayfish in its pool, awake, holding the vial it took; its hole in the bank
        { animal: 'crayfish', at: [1, 1], home: [2, 2], asleep: false, carries: [{ key: 'vial' }] },
        // one who came before, the remains at (2, 4) and (3, 4): a step worse than it came
        { thing: 'axe', at: [4, 4], ruin: 1 },
        { thing: 'dagger', at: [2, 5], ruin: 2 },
        { thing: 'throwingKnife', at: [1, 5], ruin: 1 },
      ],
    },
    // [2,0] the floor of bones · arrival: level 7's hole lands at `(3,3)`: a hard landing, a loud floor
    ne: {
      kind: 'floorOfBones',
      map: [
        '#######',
        '#;;;;;#',
        '#;;;;;#',
        '+;;;;;#',
        '#;;;;;#',
        '#;;;;;#',
        '#######',
      ],
      put: [
        // the key to the sealed cavern, among the bones
        { thing: 'steelKey', at: [5, 1], opens: 'sealedCavern8' },
        // star flower, white among the white bones, seen and gathered only where no light falls
        { plant: 'starFlower', at: [1, 1] },
        // the Lantern against the east wall, off the landing and the key
        { 'lords.place': 'awareLantern', at: [5, 3] },
        { 'lords.place': 'awareLantern', at: [5, 4] },
      ],
    },
    // [0,1] the sealed cavern: the level's cache, what a shut room keeps
    w: {
      kind: 'sealedCavern',
      map: [
        '###x###',
        '#;;..*#',
        '#.iii.#',
        '#.iii.d',
        '#.iii.#',
        '#;...;#',
        '#######',
      ],
      put: [
        // the seal: the door to the luminous cave is locked (its dead air goes out when it opens)
        { lock: [6, 3], key: 'sealedCavern8' },
        { fx: [5, 1], size: 'plain' },
        // an elk frozen in the ice, its meat kept for ever (cut out of the ice)
        { corpse: 'elk', at: [3, 3], frozen: true },
        // the double serpents, a pair, at the ice's edge
        { animal: 'doubleSerpent', at: [[1, 3], [5, 3]] },
        // three who came before, frozen, each with what they carried, a step worse than it came:
        // by the bones at (1, 1) and (2, 1), a bow, a mail shirt, a pickaxe
        { thing: 'bow', at: [2, 1], ruin: 1 },
        { thing: 'mailShirt', at: [1, 2], ruin: 1 },
        { thing: 'pickaxe', at: [3, 1], ruin: 1 },
        // by the bones at (5, 5), a helmet, a tank, a coat
        { thing: 'helmet', at: [4, 5], ruin: 1 },
        { thing: 'tank', at: [5, 4], ruin: 1 },
        { thing: 'coat', at: [5, 5], ruin: 2 },
        // the traveller at (1, 5): the third book of vital magic (the wild heart, the gift of the
        // wound, the dead face; degree 2) at (1, 4), on dry ground, and the large backpack, with all in
        // it (the level's one meal: dried meat, chocolate and soda)
        { thing: 'largeVitalBook', at: [1, 4] },
        {
          thing: 'largeBackpack', at: [2, 5], ruin: 1,
          inside: [
            { key: 'arrows', count: 6 }, { key: 'filter' }, { key: 'flask' }, { key: 'jar' }, { key: 'salt' },
            { key: 'driedMeat' }, { key: 'chocolate' }, { key: 'soda' },
          ],
        },
      ],
    },
    // [1,1] the luminous cave: crystal that rings, light carried further, sound carried further
    c: {
      kind: 'luminousCave',
      map: [
        'CCCdCCC',
        'C*%.%.C',
        'C.o.o%C',
        'd.o*o.d',
        'C%o.o.C',
        'C.%.%.C',
        'CCC+CCC',
      ],
      put: [
        { fx: [3, 3], size: 'great' },
        { fx: [1, 1], size: 'plain' },
        // the jealous cat, which sees through walls, in its den by the shards
        { animal: 'jealousCat', at: [5, 5] },
        { small: 'fleas', at: [5, 5], n: 2 },
        // lovers, rarely, clinging on the shards
        { small: 'lovers', at: [1, 4], n: 1 },
        // moly in the shards, dug for 3 energy
        { plant: 'moly', at: [5, 2] },
        // the jealous cat's stones, buried in the shards round its den: the wine stone among them,
        // and a moon stone (its range holds 1 to 3: part 03, record 43)
        { thing: 'wineStone', at: [4, 5], hidden: true },
        { thing: 'moonStone', at: [2, 5], hidden: true },
      ],
    },
    // [2,1] the house of dream · dead end: the deep's bed, dark (bring a candle to read by)
    e: {
      kind: 'houseOfDream',
      map: [
        'HHHHHHH',
        'H_____H',
        'H_B_U_H',
        'd_____H',
        'H___Q_H',
        'H_____H',
        'HHHHHHH',
      ],
      put: [
        // the closet: a shirt, two candles, lamp oil, tape, a torch
        { thing: 'shirt', in: [4, 2] },
        { thing: 'candle', in: [4, 2] },
        { thing: 'candle', in: [4, 2] },
        { thing: 'lampOil', in: [4, 2] },
        { thing: 'tape', in: [4, 2] },
        { thing: 'torch', in: [4, 2] },
        // the chest: alcohol, a bandage, a vial, a box, a wine bottle
        { thing: 'alcohol', in: [4, 4] },
        { thing: 'bandage', in: [4, 4] },
        { thing: 'vial', in: [4, 4] },
        { thing: 'box', in: [4, 4] },
        { thing: 'wineBottle', in: [4, 4] },
      ],
    },
    // [0,2] the thirsty sand · arrival: level 7's hatch lands at `(3,3)`: the soft way down, the pause
    sw: {
      kind: 'thirstySand',
      map: [
        '#######',
        '#sssss#',
        '#sssss#',
        '#sssss+',
        '#sssss#',
        '#sssss#',
        '#######',
      ],
    },
    // [1,2] the hidden fire: embers under ash, the red axe on them, the phoenix's roost
    s: {
      kind: 'hiddenFire',
      map: [
        '###+###',
        "#'e'e'#",
        "#e'''e#",
        "+''e''d",
        "#e'''e#",
        "#'e'e'#",
        '#######',
      ],
      put: [
        // thin smoke
        { gas: 'smoke', puffs: 1 },
        { thing: 'redAxe', at: [3, 3] },
        { animal: 'phoenix', at: [2, 2] },
        // a cold worm on the ash of the corner, crawling to any fire the embers catch; living sparks
        // in them
        { small: 'coldWorms', at: [1, 1], n: 1 },
        { stock: 'livingSparks' },
        // lion herb on the ash by the north-east corner
        { plant: 'lionHerb', at: [5, 1] },
      ],
    },
    // [2,2] the tower · stairs down `(6,4)` to level 9 `[2,2]`: the sure way, under an owl's cry
    se: {
      kind: 'tower',
      map: [
        '#######',
        '#....*#',
        '#.....#',
        'd.....#',
        '#.;...>',
        '#.....#',
        '#######',
      ],
      put: [
        { fx: [5, 1], size: 'plain' },
        { animal: 'birdOfNight', at: [1, 1] },
        // the Lantern against the west wall, below the door (the square inside it kept clear), or at
        // the owl's roost when the owl is out
        { 'lords.place': 'awareLantern', at: [1, 4] },
        { 'lords.place': 'awareLantern', at: [1, 1] },
        // one who came before, the remains at (2, 4): a sword, the second jaw trap
        { thing: 'sword', at: [1, 5], ruin: 1 },
        { thing: 'jawTrap', at: [3, 5], ruin: 1 },
      ],
    },
  },
};
