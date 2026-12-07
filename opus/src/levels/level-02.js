// Level 2, the young river, as spec/opus-levels.md section 3 draws it and spec/opus-fill/level-02.md
// calibrates it: water and company. A waterfall to land in, its stream running south into the dark
// mirror's pool, whose flooded passage is the dive to the tower and its stairs down (or the bars
// from the hole, raised from the tower's side only); a draught in at the soft grass's nostril and out
// at the hole's; the first bed, squeezer and rope. Seven animals of four kinds: a warren of three
// rabbits, the urchin and a pair of small toads in the fertile ground (six points: full), and the
// thief, which hunts the rabbits, in the dark hole.
//
// The pictures are the design's exactly (no ground changes on this level). Water, the falls' crack,
// the draught, the crystals (small), the lanterns, the dark of the three rooms with none, and the
// sense page's colour follow from the pictures and kinds.
//
// Wave B, second pass (December 7): magic's pamphlet "the inner fire" in the house of dream's
// closet; matter's breath moss and moon milk in the falls, the solar drop in the dark mirror,
// fortune herb and bird flower in the fertile ground, the sling's pebbles. The green wand needs no
// placement: every reed square gives one, cut with a blade (matter's handful).

export default {
  depth: 2,
  tendency: ['youngRiver'],
  rooms: {
    // [0,0] the workshop · flesh · dead end · way down: the hatch (2,4), shut, to level 3's mire
    nw: {
      kind: 'workshop',
      map: [
        'HHHLHHH',
        'H_P__QH',
        'H_____H',
        'H_____+',
        'H_0___H',
        'H_____H',
        'HHHHHHH',
      ],
      put: [
        // the squeezer, with a battery of 3 charges of its own
        { fx: [2, 1], battery: { charges: 3 } },
        // the chest: two vials, a jar with holes in its lid, a pot, tape, a hand net, a box, a hard hat
        { thing: 'vial', in: [5, 1] },
        { thing: 'vial', in: [5, 1] },
        { thing: 'jar', in: [5, 1], holes: true },
        { thing: 'pot', in: [5, 1] },
        { thing: 'tape', in: [5, 1] },
        { thing: 'handNet', in: [5, 1] },
        { thing: 'box', in: [5, 1] },
        { thing: 'hardHat', in: [5, 1] },
      ],
    },
    // [1,0] the falls · light blue · arrival: level 1's hole lands at (3,3), in the pool. Dark; the
    // water pours from the crack (3,0) into a deep pool and leaves by the stream south; the roar
    // drowns every sound
    n: {
      kind: 'falls',
      map: [
        'WWWSWWW',
        'W.===.W',
        'W.===.W',
        '+.===.+',
        'W.===.W',
        'W..~.*W',
        'WWW+WWW',
      ],
      put: [
        // fish (3) and a few leeches (one helping) in the pool
        { small: 'fish', n: 3 },
        { small: 'leeches', n: 1, holds: 1 },
        // breath moss on the wet rock of the west bank; moon milk on the wall by the east bank,
        // scraped from the bank's square beside it
        { plant: 'breathMoss', at: [1, 1] },
        { plant: 'moonMilk', at: [5, 1] },
      ],
    },
    // [2,0] the soft grass · light green · stairs up (6,3) from level 1. The pause: the stairs
    // alone, a lit lawn the rabbits come to graze. The draught comes in at the nostril (4,0)
    ne: {
      kind: 'softGrass',
      map: [
        '###L)##',
        '#"g"""#',
        '#""g""#',
        '+"""".<',
        '#"g""g#',
        '#"""""#',
        '###d###',
      ],
    },
    // [0,1] the tower · deep blue · stairs down (0,3) to level 3 [0,1]: high ground but for the sump
    // where the flooded passage comes up; the bars (3,6) to the hole raised from this side only
    w: {
      kind: 'tower',
      map: [
        '###L###',
        '#*....#',
        '#.....#',
        '>...==f',
        '#.....#',
        '#.....#',
        '###b###',
      ],
      put: [
        { bars: 's' },
        // a sling, with pebbles for it (matter's stones) on the squares beside it
        { thing: 'sling', at: [2, 5] },
        { thing: 'pebble', at: [1, 5] },
        { thing: 'pebble', at: [2, 4] },
      ],
    },
    // [1,1] the dark mirror · light blue: the falls' stream ends in a pool, deep in the middle; the
    // flooded passage (0,3) leaves it under water for the tower's sump. No leeches: the way to the
    // stairs crosses this water
    c: {
      kind: 'darkMirror',
      map: [
        '##L+###',
        '#|.~.|#',
        '#.===.#',
        'f====.#',
        '#.===|#',
        '#|...|#',
        '###+###',
      ],
      put: [
        // fish (3); mosquitoes (4) over the pool; ephemeral flies rise from it every 300 turns
        { small: 'fish', n: 3 },
        { small: 'mosquitoes', n: 4 },
        { stock: 'ephemeralFlies' },
        // the solar drop in the reeds of the south-east bank, where it catches the mosquitoes (the
        // green wand is any reed, cut)
        { plant: 'solarDrop', at: [5, 4] },
        // the life vest that makes a stroke free, and the line for the fish
        { thing: 'lifeVest', at: [5, 1] },
        { thing: 'fishingLine', at: [2, 5] },
      ],
    },
    // [2,1] the house of dream · flesh · dead end: the first bed. Its door (3,0) to the soft grass
    // is a plain door, shut
    e: {
      kind: 'houseOfDream',
      map: [
        'HHHdHHH',
        'H_____H',
        'HB___UH',
        'H_____H',
        'H___Q_H',
        'H_____H',
        'HHHLHHH',
      ],
      put: [
        // the bed, no fleas; you wake below it
        { bed: [1, 2], wake: [1, 3] },
        // the closet: the pamphlet "the inner fire" (vital magic, red: the level's book), the rope
        // (6 yards, fair: 5 climbs), a raincoat, a coat, a shirt, pants, a candle, a jar
        { thing: 'pamphletInnerFire', in: [5, 2] },
        { thing: 'rope', in: [5, 2], ruin: 1, climbs: 5 },
        { thing: 'raincoat', in: [5, 2] },
        { thing: 'coat', in: [5, 2] },
        { thing: 'shirt', in: [5, 2] },
        { thing: 'pants', in: [5, 2] },
        { thing: 'candle', in: [5, 2] },
        { thing: 'jar', in: [5, 2] },
        // the chest: a jar of honey, a can of fish, crackers, chocolate and soda (4 meals that keep),
        // pills, alcohol, a bandage
        { thing: 'jarOfHoney', in: [4, 4] },
        { thing: 'canOfFish', in: [4, 4] },
        { thing: 'crackers', in: [4, 4] },
        { thing: 'chocolate', in: [4, 4] },
        { thing: 'soda', in: [4, 4] },
        { thing: 'pills', in: [4, 4] },
        { thing: 'alcohol', in: [4, 4] },
        { thing: 'bandage', in: [4, 4] },
      ],
    },
    // [0,2] the hole · deep blue · way down: bare hole (3,3) to level 3's lake. Dark; the draught
    // leaves at the nostril (0,4). The cache: one dead traveller's whole kit by the way down
    sw: {
      kind: 'hole',
      map: [
        '###b###',
        '#..;;.#',
        '#.....#',
        '#..O..+',
        ')...."#',
        '#"""..#',
        '#######',
      ],
      put: [
        // the thief: its den at (1,5), with fleas in it
        { animal: 'thief', at: [1, 5] },
        { small: 'fleas', at: [1, 5], n: 4 },
        // a fox's carcass, dead before you came, stale, and the flies on it
        { corpse: 'fox', at: [4, 5], age: 200 },
        { stock: 'flies' },
        // with the remains at (3,1) and (4,1), each a step worse than it came
        { thing: 'lid', at: [1, 1], ruin: 2 },
        { thing: 'club', at: [2, 1], ruin: 1 },
        { thing: 'brassKnuckles', at: [5, 1], ruin: 1 },
        { thing: 'hatchet', at: [1, 2], ruin: 2 },
        { thing: 'crowbar', at: [2, 2], ruin: 1 },
        { thing: 'wineBottle', at: [4, 2] },
        { thing: 'flute', at: [5, 2] },
        // the sack, holding the half-gone torch, the plastic bag, the rubber boots and the sickle
        {
          thing: 'sack', at: [3, 2], ruin: 2,
          inside: [{ key: 'torch', burnt: 200 }, { key: 'plasticBag', ruin: 1 }, { key: 'rubberBoots', ruin: 1 }, { key: 'sickle', ruin: 2 }],
        },
      ],
    },
    // [1,2] the fertile ground · deep green: the level's living room (six points: full)
    s: {
      kind: 'fertileGround',
      map: [
        '###+###',
        '#jjjj"#',
        '#j"j""#',
        '+jjj""t',
        '#""j"^#',
        '#"j""^#',
        '###L###',
      ],
      put: [
        // the warren of three rabbits, its mouths at (1,1), (5,1) and (1,5); they graze the soft
        // grass at the stairs too
        { animal: 'rabbit', count: 3, at: [1, 1], mouths: [[1, 1], [5, 1], [1, 5]], roam: ['ne'] },
        // the urchin: its nest in the thicket, its hoard beside it
        { animal: 'urchin', at: [5, 5] },
        // the small toads, a pair asleep in a heap in the thorns; they feed at the dark mirror's reeds
        { animal: 'smallToad', count: 2, at: [5, 4], roam: ['c'] },
        // leaf worms on the garden plants; cicadas sing here while it is lit and nothing hunts
        { stock: 'leafWorms' },
        { small: 'cicadas', n: 2 },
        // fortune herb in the grass (picked in the lantern's light it comes up dry: put the light
        // out first), bird flower among the garden plants (the king herb taken out: calibration)
        { plant: 'fortuneHerb', at: [2, 2] },
        { plant: 'birdFlower', at: [3, 4] },
        // the snare on the warren's far mouth
        { thing: 'snare', at: [5, 1] },
      ],
    },
    // [2,2] the worm ground · deep green · arrival: level 1's hole lands at (3,3). Dark; food that
    // comes back while the level is healthy, with no toad to share it
    se: {
      kind: 'wormGround',
      map: [
        '#######',
        '#.ppp.#',
        '#ppppp#',
        'tppppp#',
        '#ppppp#',
        '#.ppp*#',
        '#######',
      ],
      put: [
        { stock: 'worms', on: 'grass', now: 4, holds: 4, every: 60 },
        // a hanged spider in the thorn-choked passage
        { small: 'hangedSpiders', at: [0, 3], n: 1 },
        // the satchel, with the rag and the bottle in it
        { thing: 'satchel', at: [1, 1], inside: [{ key: 'rag' }, { key: 'bottle' }] },
      ],
    },
  },
};
