// Level 10, the deep water with the dead water: spec/opus-levels.md section 3 (the structure, the
// ways and the economy) as spec/opus-fill/level-10.md calibrates it (who lives where, what lies
// where). The last ordinary level, drowned and dark: no lantern and no glowing plant; the stairs to
// level 11 behind a held breath through the flooded passage, or the bars raised from inside the
// tower, with the circular serpent coiled by them; the great fish in the dead water; a mire where a
// flame is a blast, the light green sickle in its shallows; and two bare holes that look down on
// the lords' rooms. Arrivals: level 9's root at the hanged tree (3, 3), its hole in the foul pool
// (3, 3), its hatch on the throat's island (3, 3).
//
// Things lying "with remains" lie beside the bones of one who came before (the picture's `;`), a
// step worse than they came (`ruin`). Wave B's: the third book of divination in the tower, the tear
// stone on the dead water's bottom, the red branch on the lake's, the green wand in the foul pool's
// reeds; the Lantern's place on the hanged tree's north wall and the Guide's crossing at the foot of
// its root (spec/opus-levels.md 3.13). The large backpack is the Guide's to sell (CONFIG.lords).

export default {
  depth: 10,
  tendency: ['deepWater', 'deadWater'],
  rooms: {
    // [0,0] the dead water: deep foul water with the drowned adrift, a shore of bones along the
    // south; the bars (6, 3) to the tower rise from the tower's side only. Thin fume; no draught.
    nw: {
      kind: 'deadWater',
      map: [
        '#######',
        '#uuuuu#',
        '#uuuuu#',
        '#uuuuub',
        '#uuuuu#',
        '#;;;;;#',
        '###+###',
      ],
      put: [
        // the great fish: awake in the deep, it strikes at a body on the bank beside the water
        { animal: 'greatFish', at: [2, 3], asleep: false },
        // what the drowned carried, sunk to the bottom (things on deep water sink): dive for them
        { thing: 'longSword', at: [2, 2], ruin: 1 },
        { thing: 'gauntlets', at: [4, 1], ruin: 1 },
        // on the bottom, the tear stone (it sinks: dived for)
        { thing: 'tearStone', at: [3, 4] },
        // leeches thick in the water; beetles on the shore of bones; flies on the shore
        { small: 'leeches', n: 6 },
        { small: 'beetles', n: 4 },
        { stock: 'flies', on: ['bones'], now: 4, holds: 4 },
        // thin fume over the dead (under the 4 puffs that are thick)
        { gas: 'fume', puffs: 2 },
      ],
    },
    // [1,0] the tower · stairs down (3, 0) to level 11 [1,0]. In only by the flooded passage (3, 6)
    // from the lake, surfacing in the sump (3, 5), or through the bars (0, 3), raised from here.
    n: {
      kind: 'tower',
      map: [
        '###>###',
        '#;....#',
        '#.....#',
        'b.....#',
        '#.....#',
        '#..=..#',
        '###f###',
      ],
      put: [
        { bars: 'w' },
        // the circular serpent coiled by the stairs: it does not move; it sees only light
        { animal: 'circularSerpent', at: [4, 2] },
        // with the remains at (1, 1): the third book of divination (large: the sense of the living,
        // the truth of the shadow, the gaze of justice), and a candle half burnt down to read it by
        { thing: 'largeDivinationBook', at: [2, 1], ruin: 1 },
        { thing: 'candle', at: [2, 2], burnt: 150 },
      ],
    },
    // [2,0] the stagnant mire: mud, shallows and reeds; marsh air seeping up to 8 puffs (the room
    // kind keeps it coming), already thick; fool's fire its only light but the crystal's.
    ne: {
      kind: 'stagnantMire',
      map: [
        '#######',
        '#m|-|m#',
        '#m-|-m#',
        '#|---|#',
        '#m-m-*#',
        '#mm|mm#',
        '###+###',
      ],
      put: [
        { gas: 'marshAir', puffs: 4 },
        // the light green sickle, in the shallows among the reeds (the Shell's bane)
        { thing: 'lightGreenSickle', at: [4, 2] },
        { fx: [5, 4], size: 'plain' },
        // the beast of tears asleep in the reeds; the inner beast awake, rolling in the mud
        { animal: 'beastOfTears', at: [1, 3] },
        { animal: 'innerBeast', at: [2, 5], asleep: false },
      ],
    },
    // [0,1] the hanged tree · arrival: level 9's root comes down to (3, 3). Great roots hang and lie
    // through the room (a step among them is slow).
    w: {
      kind: 'hangedTree',
      map: [
        '###+###',
        '#y...y#',
        '#.y.y.#',
        '#..y..+',
        '#.y.y.#',
        '#y.;.y#',
        '###n###',
      ],
      put: [
        // with the remains at (3, 5)
        { thing: 'dynamite', at: [2, 5] },
        { thing: 'steelSpear', at: [4, 5], ruin: 1 },
        // where the Lantern may appear, hungry, on this level: against the north wall, either side
        // of the passage (3.13); and the Guide's crossing, at the foot of the root (CONFIG.lords
        // crossings 10), beside it east and west, never on the root's own square
        { 'lords.place': 'awareLantern', at: [2, 1] },
        { 'lords.place': 'awareLantern', at: [4, 1] },
        { 'lords.place': 'impersonalGuide', at: [4, 3] },
        { 'lords.place': 'impersonalGuide', at: [2, 3] },
      ],
    },
    // [1,1] the deep water: a lake to the walls, a bank at each side passage; flooded passages
    // north to the tower and south to the throat.
    c: {
      kind: 'deepWater',
      map: [
        '###f###',
        '#=====#',
        '#=====#',
        '+.===.+',
        '#=====#',
        '#=====#',
        '###f###',
      ],
      put: [
        // the fish of music: it comes to a shout and carries the drowning to a bank
        { animal: 'fishOfMusic', at: [3, 2], asleep: false },
        // constant fish, round fish, and the lake's few plain fish, tainted by the dead water
        { small: 'constantFish', n: 2 },
        { small: 'roundFish', n: 2 },
        { stock: 'fish', on: ['deepWater'], now: 2, holds: 3, taint: { color: 'violet', weight: 'slight' } },
        // the red branch on the bottom (it sinks: dived for)
        { thing: 'redBranch', at: [2, 5] },
      ],
    },
    // [2,1] the dark mirror · arrival: level 9's hole lands at (3, 3), in the pool. A pool deep and
    // foul (the dead water's), reeds round it; the kit of one who landed before on the east bank.
    e: {
      kind: 'darkMirror',
      map: [
        '###+###',
        '#|..||#',
        '#|uuu|#',
        '+.uuu.#',
        '#|uuu;#', // (5, 4): reeds to remains (the calibration)
        '#||.||#',
        '###+###',
      ],
      put: [
        { small: 'leeches', n: 4 },
        { small: 'mosquitoes', n: 4 },
        // the green wand in the reeds by the west bank, cut with a blade (any reed gives a length;
        // this one is seen)
        { plant: 'greenWand', at: [1, 2] },
        // with the remains at (5, 4)
        { thing: 'filter', at: [5, 3], ruin: 1 },
        { thing: 'steelShield', at: [5, 5], ruin: 1 },
        { thing: 'gasMask', at: [4, 5], ruin: 1 },
        // a bandage for what the leeches leave
        { thing: 'bandage', at: [3, 5] },
      ],
    },
    // [0,2] the hole · way down: bare hole (3, 3), straight over the Lantern. The tools for what can
    // fall on it, beside one who came to use them.
    sw: {
      kind: 'hole',
      map: [
        '###n###',
        '#*....#',
        '#....;#', // (5, 2): dirt to remains (the calibration)
        '#..O..#',
        '#.....#',
        '#.....#',
        '#######',
      ],
      put: [
        { fx: [1, 1], size: 'plain' },
        // with the remains at (5, 2)
        { thing: 'canister', at: [5, 1], ruin: 1 },
        { thing: 'vial', at: [4, 1] },
        { thing: 'flask', at: [4, 2] },
        { thing: 'vial', at: [5, 3] },
        { thing: 'vial', at: [4, 3] },
      ],
    },
    // [1,2] the throat · arrival: level 9's hatch lands at (3, 3), on the island of air. Its one way
    // out is the flooded passage north into the lake.
    s: {
      kind: 'throat',
      map: [
        '###f###',
        '#=====#',
        '#=...=#',
        '#=...=#',
        '#=..;=#', // (4, 4): rock to remains (the calibration)
        '#=====#',
        '#######',
      ],
      put: [
        // the seals hauled out on the island, asleep, the deepest sleepers; weakened (the lake's
        // fish are few and tainted); they range the lake through the flooded passage
        { animal: 'seal', at: [[2, 2], [4, 2], [2, 4]], vigour: -1, roam: ['s', 'c'] },
        // the throat's own water holds few fish (its seals' food is the lake's)
        { stock: 'fish', on: ['deepWater'], now: 1, holds: 1, taint: { color: 'violet', weight: 'slight' } },
        // with the remains at (4, 4), one who came down the hatch and never dived out
        { thing: 'mace', at: [4, 3], ruin: 1 },
      ],
    },
    // [2,2] the hole · way down: bare hole (3, 3), straight over the crossing. The pause: its hole
    // alone.
    se: {
      kind: 'hole',
      map: [
        '###+###',
        '#.....#',
        '#.....#',
        '#..O..#',
        '#.....#',
        '#.....#',
        '#######',
      ],
    },
  },
};
