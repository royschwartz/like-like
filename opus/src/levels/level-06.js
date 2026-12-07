// Level 6, the soft grass with the dark mirror: spec/opus-levels.md section 3 (the structure and
// the economy) as spec/opus-fill/level-06.md calibrates it (who lives where, what lies where). The
// last green, and wet: grass and glowing grass, a lake with seals on its island, a pool with reeds
// where a beast that never forgets sleeps across the way to the stairs, and a garden with its hive.
// Lanterns in the soft grass, the pool, the garden, the tower and the two built rooms; the draught
// comes in at the soft grass's nostril and leaves by the first hole room's.
//
// Animals (10 of 5 kinds, whole 20): 3 seals on the island, the pair of beasts of the tower (one at
// the reed bank, its mate asleep in the passage to the stairs), the flesh flower in the garden, the
// solar bird (a cock and two hens), and the fox, which hunts the hens. Economy: cheese and leftovers
// (2 meals) in the kitchen's refrigerator on a battery of 3; the healing machine's battery of 4; the
// rope ladder; a stick of dynamite in a box by the remains over the rift; the plain crystal on the
// island (3 love); the hive's 8 helpings of honey.
// Left for wave B (NOTES.md, Level 6): the books, the plants, the red branch.

export default {
  depth: 6,
  tendency: ['softGrass', 'darkMirror'],
  rooms: {
    // [0,0] the hole · way down: bare hole `(3,3)` to level 7's sand. The pause: a dark room where
    // the draught goes out and a hole goes down to the sand.
    nw: {
      kind: 'hole',
      // dry, but its water stands at 1 (over floor, no square wet) so the deep water next door
      // keeps its level: rule 30 would drain it into this room in a beat (NOTES.md, Level 6)
      water: { level: 1, kind: 'plain' },
      map: [
        '#######',
        '#"""""#',
        ')"".""#', // the draught leaves at the nostril
        '#..O..+',
        '#"".""#',
        '#"""""#',
        '###+###',
      ],
    },
    // [1,0] the deep water · arrival: level 5's hatch lands at `(3,2)`, on the island. The hunt of
    // the sleepers on the bank; the dive for the red branch.
    n: {
      kind: 'deepWater',
      map: [
        '#######',
        '#==.==#',
        '#=...=#', // the island: (3,1), (2,2), (3,2), (4,2)
        '+.=*=.+', // the plain crystal at the island's foot
        '#=====#',
        '#==.==#',
        '###+###',
      ],
      put: [
        { fx: [3, 3], size: 'plain' },
        // the seals, hauled out on the island: nothing but a blow wakes them
        { animal: 'seal', at: [3, 1] },
        { animal: 'seal', at: [2, 2] },
        { animal: 'seal', at: [4, 2] },
        // fish (6) and constant fish in the lake
        { small: 'fish', n: 6 },
        { small: 'constantFish', n: 2 },
        { thing: 'lifeVest', at: [5, 3] },
      ],
    },
    // [2,0] the soft grass · stairs up `(4,0)` from level 5. A cock that crows the hours, and crows a
    // lord away; a pack and a lantern by the stairs. The foot of the stairs stays clear.
    ne: {
      kind: 'softGrass',
      // dry, but its water stands at 1 (over floor, no square wet) so the deep water next door
      // keeps its level: rule 30 would drain it into this room in a beat (NOTES.md, Level 6)
      water: { level: 1, kind: 'plain' },
      map: [
        '####<##',
        '#"g".g#',
        '#g"g"")', // the draught comes in at the nostril
        '+""g""#',
        '#g"""gL',
        '#"g""g#',
        '###+###',
      ],
      put: [
        // the solar bird: a cock and two hens, roosting in the corner
        { animal: 'solarBird', count: 3, at: [1, 5] },
        { thing: 'backpack', at: [1, 1] },
        // the lantern, the second of three
        { thing: 'lantern', at: [5, 5] },
      ],
    },
    // [0,1] the hole · way down: bare hole `(3,3)` to level 7's rift. One who came before, dressed
    // for the wet, over the rift; and a hunter for the hens.
    w: {
      kind: 'hole',
      // dry, but its water stands at 1 (over floor, no square wet) so the deep water next door
      // keeps its level: rule 30 would drain it into this room in a beat (NOTES.md, Level 6)
      water: { level: 1, kind: 'plain' },
      map: [
        '###+###',
        '#.....#',
        '#.."..#',
        '#..O..+',
        '#.....#',
        '#;....#',
        '###+###',
      ],
      put: [
        // the fox, asleep at its earth; it roams to the hens and to any carcass on the level
        { animal: 'fox', at: [5, 1], roam: ['w', 'nw', 'c', 'n', 'ne'] },
        { small: 'fleas', at: [5, 1], n: 2 },
        { corpse: null, at: [1, 5], bones: true },
        // one pile of clothing beside the remains
        { thing: 'pants', at: [1, 4], ruin: 1 },
        { thing: 'raincoat', at: [1, 4], ruin: 1 },
        { thing: 'rubberBoots', at: [1, 4], ruin: 1 },
        { thing: 'hatchet', at: [2, 4], ruin: 1 },
        { thing: 'box', at: [2, 5], inside: [{ key: 'dynamite' }] },
        { thing: 'torch', at: [1, 1], ruin: 1 },
      ],
    },
    // [1,1] the dark mirror: a sleeper across the way, the pool's dangers, and the line and net that
    // fish it.
    c: {
      kind: 'darkMirror',
      map: [
        '##L+###',
        '#|...|#',
        '#.---.#',
        '+.-=-.+', // the pool: shallow, deep at the middle
        '#.---.#',
        '#|.|.|#',
        '###+###', // the south passage, where the mate sleeps
      ],
      put: [
        // the beasts of the tower: one asleep at the reed bank, its mate asleep in the mouth of the
        // south passage (the square inside it: an animal may not stand in the gap itself), across
        // the one way to the stairs
        { animal: 'beastOfTower', at: [1, 4] },
        { animal: 'beastOfTower', at: [3, 5] },
        // fish, leeches and mosquitoes in the pool; ephemeral flies over it
        { small: 'fish', n: 3 },
        { small: 'leeches', n: 4 },
        { small: 'mosquitoes', n: 4 },
        { stock: 'ephemeralFlies', now: 3 },
        { thing: 'fishingLine', at: [1, 2] },
        { thing: 'handNet', at: [5, 2] },
      ],
    },
    // [2,1] the fertile ground · arrival: level 5's hole lands at `(3,3)`. The last garden: honey,
    // and food that is plant matter. The level's rich room.
    e: {
      kind: 'fertileGround',
      map: [
        '###+###',
        '#jjjjX#', // the hive
        '#j"j"j#',
        '+jj"jjL',
        '#j"jjj#',
        '#--jj"#', // a small shallow pool
        '###d###',
      ],
      put: [
        // the hive: 8 helpings of honey in all, 2 now; the bees at it
        { fx: [5, 1], honey: 2, left: 6 },
        { small: 'bees', at: [5, 1], n: 4 },
        // the flesh flower, rooted, eating the grass within a square of its stalk
        { animal: 'fleshFlower', at: [4, 4] },
        // amorous beetles on the flowers, leaf worms, cicadas singing
        { stock: 'amorousBeetles', now: 2 },
        { stock: 'leafWorms', now: 3 },
        { small: 'cicadas', n: 2 },
        { thing: 'sickle', at: [2, 1] },
      ],
    },
    // [0,2] the kitchen · dead end. The last running larder.
    sw: {
      kind: 'kitchen',
      map: [
        'HHH+HHH',
        'H_____H',
        'HZ___QH',
        'H__Y__H',
        'H_____H',
        'H_____H',
        'HHHLHHH',
      ],
      put: [
        // the refrigerator, running low on a battery of 3: cheese and leftovers, 2 meals that spoil
        { fx: [1, 2], battery: { charges: 3 } },
        { thing: 'cheese', in: [1, 2] },
        { thing: 'leftovers', in: [1, 2] },
        { thing: 'cooler', in: [5, 2] },
        { thing: 'knife', in: [5, 2] },
        { thing: 'matches', in: [5, 2] },
        { thing: 'vial', in: [5, 2] },
        { thing: 'plasticBag', in: [5, 2] },
        { thing: 'pot', at: [4, 3] },
      ],
    },
    // [1,2] the tower · stairs down `(3,6)` to level 7 `[1,2]`. One who got past the sleeper and
    // died at the stairs; the rope ladder, a way back you set from above. The step-in stays clear.
    s: {
      kind: 'tower',
      // dry, but its water stands at 1 (over floor, no square wet) so the deep water next door
      // keeps its level: rule 30 would drain it into this room in a beat (NOTES.md, Level 6)
      water: { level: 1, kind: 'plain' },
      map: [
        '###+###',
        '#.....#',
        '#.....#',
        'L.....#',
        '#.;...#',
        '#.....#',
        '###>###',
      ],
      put: [
        { corpse: null, at: [2, 4], bones: true },
        { thing: 'woodenShield', at: [1, 4], ruin: 1 },
        { thing: 'mailShirt', at: [2, 5], ruin: 1 },
        { thing: 'staff', at: [1, 5], ruin: 1 },
        { thing: 'belt', at: [1, 3], ruin: 1 },
        { thing: 'bottle', at: [2, 3] },
        // the rope ladder, rolled: it hangs from above only and bears 16 climbs
        { thing: 'ropeLadder', at: [5, 5] },
      ],
    },
    // [2,2] the house of health · dead end. The last machine with charge already in it.
    se: {
      kind: 'houseOfHealth',
      map: [
        'HHHdHHH',
        'H_____H',
        'H_M___H',
        'H_____H',
        'H___Q_H',
        'H_____H',
        'HHHLHHH',
      ],
      put: [
        // the healing machine: one treatment (3 charges) and a charge over
        { fx: [2, 2], battery: { charges: 4 } },
        { thing: 'bandage', in: [4, 4] },
        { thing: 'pills', in: [4, 4] },
        { thing: 'sewingKit', in: [4, 4] },
        { thing: 'jar', in: [4, 4], holes: true },
        { thing: 'flask', in: [4, 4] },
        { thing: 'candle', in: [4, 4] },
        { thing: 'vial', in: [4, 4] },
        { thing: 'flute', at: [4, 2] },
      ],
    },
  },
};
