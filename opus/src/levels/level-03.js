// Level 3, the dark mirror with the soft grass, as spec/opus-levels.md section 3 draws it and
// spec/opus-fill/level-03.md calibrates it: standing water and a flock. A mire whose thin marsh air
// flashes at a flame, a foul lake with an island, a pool you go round, friends that give, the first
// serpents, a healing machine with no battery; a draught in at the second hole's nostril and out at
// the mire's. Eight animals of four kinds: the flock (a ram and two ewes), the moon's pair (the blue
// dog and the flesh dog), a pair of sleep serpents on the island, and the white bird.
//
// The pictures are the design's with the calibration's four changed squares: the ant heap moved
// from the hole at [2,1] (5,1) into the tower at (1,1); the soft grass's drinking pool at (4,5),
// (5,5) made grass; the island's (4,4) the remains of one who swam to it. Water (the mire pooled,
// the pool and the lake awash, the lake foul, the puddle), the mire's marsh air and its fool's fire,
// the draught, the crystals (small), the lanterns and the sense page's colour follow from the
// pictures and kinds.
//
// Wave B, second pass (December 7): magic's pamphlet "the open earth" in the kitchen's locked chest
// and the first book of divination in the house of health's chest; matter's zinziana and the solar
// drop in the mire, ditimo in the soft grass, the red branch on the lake's bottom. The green wand
// needs no placement: every reed square gives one, cut with a blade (matter's handful).

export default {
  depth: 3,
  tendency: ['darkMirror', 'softGrass'],
  rooms: {
    // [0,0] the stagnant mire · light green · arrival: level 2's hatch lands at (2,4), in the mud.
    // Dark; fool's fire shows the marsh air; the draught leaves at the nostril (2,0)
    nw: {
      kind: 'stagnantMire',
      map: [
        '##)####',
        '#m|-|m#',
        '#m---m#',
        '#|---m+',
        '#mm-|m#',
        '#m|mmm#',
        '###+###',
      ],
      put: [
        // the moon's pair, the blue dog and the flesh dog: their den at the reed bank; they range
        // the pools of the dark mirror and the lake's shore
        { animal: ['blueDog', 'fleshDog'], at: [1, 3], roam: ['w', 'sw'] },
        // leeches (4) and mosquitoes (4) in the shallows; naked snails in the mud
        { small: 'leeches', n: 4 },
        { small: 'mosquitoes', n: 4 },
        { small: 'nakedSnails', n: 2 },
        // a bottle sunk in the mud (three still turns to feel for it)
        { thing: 'bottle', at: [5, 4], hidden: true },
        // zinziana at the mire's edge, the ague's cure beside the leeches and mosquitoes that bring
        // it; the solar drop in the south-west mud
        { plant: 'zinziana', at: [5, 1] },
        { plant: 'solarDrop', at: [1, 5] },
      ],
    },
    // [1,0] the kitchen · flesh · dead end, reached only through the mire
    n: {
      kind: 'kitchen',
      map: [
        'HHHLHHH',
        'HZ____H',
        'H_____H',
        '+__Y__H',
        'H_____H',
        'H____QH',
        'HHHHHHH',
      ],
      put: [
        // the refrigerator on a battery of 6 charges: bread and two sandwiches (3 meals that spoil)
        { fx: [1, 1], battery: { charges: 6 } },
        { thing: 'bread', in: [1, 1] },
        { thing: 'sandwich', in: [1, 1] },
        { thing: 'sandwich', in: [1, 1] },
        // the cooler beside it, empty (calibration, from the dark mirror)
        { thing: 'cooler', at: [2, 1] },
        // the chest, locked: its key is on the lake's island; a crowbar opens it, loudly. The
        // pamphlet "the open earth" (prayer, light blue: ARATRON), a stick of dynamite, matches, a
        // candle, lamp oil, a bag of salt, a whetstone, a cloth mask
        { lock: [5, 5], key: 'kitchenChest3' },
        { thing: 'pamphletOpenEarth', in: [5, 5] },
        { thing: 'dynamite', in: [5, 5] },
        { thing: 'matches', in: [5, 5] },
        { thing: 'candle', in: [5, 5] },
        { thing: 'lampOil', in: [5, 5] },
        { thing: 'salt', in: [5, 5] },
        { thing: 'whetstone', in: [5, 5] },
        { thing: 'clothMask', in: [5, 5] },
      ],
    },
    // [2,0] the tower · deep blue · stairs down (6,3) to level 4 [2,0], behind a door from the hole
    // that shuts but does not lock. The cache: one who went down armed and laden and got no further,
    // and the ants that picked the bones clean
    ne: {
      kind: 'tower',
      map: [
        '###L###',
        '#I....#', // (1,1) the ant heap (calibration, from the hole at [2,1])
        '#.....#',
        '#....;>',
        '#.....#',
        '#.....#',
        '###d###',
      ],
      put: [
        // a small lion in its pit in the loose ground beside the heap, (2,1), hidden (found by digging)
        { stock: 'smallLions', at: [2, 1], now: 1, holds: 1 },
        // with the remains at (5,3), each a step worse than it came: a pile of clothing, the belt +
        // holster and the vest
        { thing: 'belt', at: [5, 2], ruin: 1 },
        { thing: 'vest', at: [5, 2], ruin: 2 },
        { thing: 'woodenShield', at: [4, 2], ruin: 2 },
        { thing: 'sword', at: [4, 3], ruin: 1 },
        { thing: 'leatherArmour', at: [4, 4], ruin: 1 },
        // the backpack, holding the plastic bag, the knife, the rag, the wine bottle and the pouch
        {
          thing: 'backpack', at: [5, 4], ruin: 1,
          inside: [{ key: 'plasticBag', ruin: 1 }, { key: 'knife', ruin: 2 }, { key: 'rag' }, { key: 'wineBottle' }, { key: 'pouch', ruin: 1 }],
        },
        { thing: 'spear', at: [5, 5], ruin: 2 },
      ],
    },
    // [0,1] the dark mirror · light blue · stairs up (0,3) from level 2: a pool, deep throughout,
    // reeds round it; you go round it on the reeds and the grass
    w: {
      kind: 'darkMirror',
      map: [
        '###+###',
        '#"|.|"L',
        '#|===|#',
        '<.===.+',
        '#|===|#',
        '#"|.|"#',
        '###+###',
      ],
      put: [
        // fish (3); mosquitoes over the pool
        { small: 'fish', n: 3 },
        { small: 'mosquitoes', n: 4 },
        // the moon's dogs' ball by their drinking place (calibration); the line for the fish
        { thing: 'ball', at: [1, 1] },
        { thing: 'fishingLine', at: [5, 5] },
      ],
    },
    // [1,1] the soft grass · light green: glowing grass, no lantern
    c: {
      kind: 'softGrass',
      map: [
        '#######',
        '#*"g""#',
        '#"g""g#',
        '+""g""+',
        '#g""g"#',
        '#""g""#', // (4,5), (5,5): the drinking pool made grass (calibration)
        '###+###',
      ],
      put: [
        // the flock, a ram and two ewes, asleep in a heap round the ram; they graze here and on the
        // dark mirror's banks
        { animal: 'sheep', count: 3, at: [2, 2], roam: ['w'] },
        // the wooden ladder (level 3's)
        { thing: 'woodenLadder', at: [1, 4] },
        // ditimo on the east side, where the wounded grazers go to have a cut lifted (the fortune
        // herb taken out: calibration)
        { plant: 'ditimo', at: [5, 2] },
        // the clothing: a jacket and a shirt, the tool belt and the sneakers (calibration), one pile
        // (picked up, one line: the merge of the levels)
        { thing: 'jacket', at: [3, 5] },
        { thing: 'shirt', at: [3, 5] },
        { thing: 'toolBelt', at: [3, 5] },
        { thing: 'sneakers', at: [3, 5], ruin: 1 },
      ],
    },
    // [2,1] the hole · deep blue · way down: bare hole (3,3) to level 4's sand. The pause: a hole and
    // nothing else; the ants still reach its floor through the door
    e: {
      kind: 'hole',
      map: [
        '###d###',
        '#.....#', // (5,1): dirt, the ant heap moved to the tower (calibration)
        '#.....#',
        '+..O..L',
        '#.....#',
        '#"..."#',
        '###+###',
      ],
    },
    // [0,2] the deep water · deep blue · arrival: level 2's hole lands at (3,3), in the lake. Dark;
    // a foul lake to the walls, a shore by the north passage, an island of high ground with roots
    sw: {
      kind: 'deepWater',
      map: [
        '###+###',
        '#u...u#',
        '#uuuuu#',
        '#uuuuu#',
        '#uuu;y#', // (4,4): the remains of one who swam to the island (calibration)
        '#uuuy*#',
        '#######',
      ],
      put: [
        // a drowned ram, an old carcass, on the bottom; the leeches have arisen from it
        { corpse: 'sheep', at: [1, 5], age: 300, arose: { leeches: true } },
        { small: 'leeches', n: 4 },
        // round fish shine faintly in it; fish
        { small: 'roundFish', n: 2 },
        { small: 'fish', n: 3 },
        // the red branch on the bottom by the south wall: dived for, cut soft under water with a
        // blade, red stone in the air (matter's; a stone in deep water lies sunk)
        { thing: 'redBranch', at: [2, 5] },
        // the sleep serpents, a pair, asleep on the island's roots, a square each
        { animal: 'sleepSerpent', at: [[5, 4], [4, 5]] },
        // with the remains, a step worse: the key to the kitchen's chest, the lantern (the first of
        // three), the machete
        { thing: 'steelKey', at: [4, 4], opens: 'kitchenChest3' },
        { thing: 'lantern', at: [5, 4] },
        { thing: 'machete', at: [4, 5], ruin: 2 },
      ],
    },
    // [1,2] the house of health · flesh · dead end
    s: {
      kind: 'houseOfHealth',
      map: [
        'HHH+HHH',
        'H_____H',
        'H_M___H',
        'H_____H',
        'H___Q_H',
        'H_____H',
        'HHHLHHH',
      ],
      put: [
        // the healing machine (2,2), with no battery. The chest: the first book of divination
        // (light yellow: the meaning of the letter, the mirror of the self, the result of the
        // union), two bandages, alcohol, pills, a sewing kit, a jar, a vial
        { thing: 'firstDivinationBook', in: [4, 4] },
        { thing: 'bandage', in: [4, 4] },
        { thing: 'bandage', in: [4, 4] },
        { thing: 'alcohol', in: [4, 4] },
        { thing: 'pills', in: [4, 4] },
        { thing: 'sewingKit', in: [4, 4] },
        { thing: 'jar', in: [4, 4] },
        { thing: 'vial', in: [4, 4] },
        // the white bird, awake, perched in the light under the lantern
        { animal: 'whiteBird', at: [3, 5], asleep: false },
      ],
    },
    // [2,2] the hole · deep blue · way down: bare hole (3,3) to level 4's villi. The draught comes in
    // at the nostril (6,4); a shallow puddle stands round the hole and never goes down it
    se: {
      kind: 'hole',
      map: [
        '###+###',
        '#....*#',
        '#.....#',
        '#..O..#',
        '#.--..)',
        '#.--."#',
        '###L###',
      ],
      put: [
        { thing: 'shovel', at: [1, 1] },
        { thing: 'torch', at: [5, 5] },
      ],
    },
  },
};
