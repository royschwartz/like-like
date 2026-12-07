// Level 1, the soft grass, as spec/opus-levels.md section 3 draws it and spec/opus-fill/level-01.md
// calibrates it: nine rooms, a lantern in every one, glowing grass where you land, a stream from a
// slow spring in the young river to a shallow pool in the dark mirror, a draught in at the second
// hole's nostril and out at the lantern room's, and the stairs to level 2 behind the golden door,
// whose key is inside the golden toad. Five animals of five kinds: the golden toad at its worms, the
// blind animal under the same worms, the hare at its form in the first hole's thicket, the blue
// animal, a friend from the first, in the kitchen, and the bird roosting in the young river's reeds.
//
// The pictures are the design's exactly (no ground changes on this level). The water, the spring,
// the draught (in at the nostril farther east), the crystals (small), the lanterns and the sense
// page's colour (by the room's kind) all follow from the pictures and kinds.
//
// Wave B's matter, second pass (December 7): the pebbles over the circle worms on the dark mirror's
// bank. Not placeable from here: the golden toad's hot and cold bones and its toad stone (the
// creatures' parts give the golden toad none, and the frozen levels test holds what it carries to
// the golden key: NOTES.md, Level 1).

export default {
  depth: 1,
  tendency: ['softGrass'],
  // a game made without the waking (the tests) begins here: under the chamber's hole
  arrive: { place: 'c', at: [3, 4] },
  rooms: {
    // [2,1] the worm ground · deep green: the golden door north to the tower. First in this file,
    // so the golden toad is the dungeon's first animal (a1), as built: an animal's own chances are
    // drawn by its id, and the toad's are the built game's
    e: {
      kind: 'wormGround',
      map: [
        '###D###',
        '#.ppp.#',
        '#ppppp#',
        '+pppppL',
        '#ppppp#',
        '#.ppp.#',
        '###t###',
      ],
      put: [
        // the golden toad: asleep on the dirt in its corner, the golden key inside it
        { animal: 'goldenToad', at: [5, 5], asleep: true, carries: [{ key: 'key' }] },
        // the worms under its purplish grass: 4 helpings, one back in 60 turns (built)
        { stock: 'worms', on: 'grass', now: 4, holds: 4, every: 60 },
        // the blind animal: it comes up at its molehill (2,3) for the same worms, and dens in the
        // second hole's bare dirt at (1,2), where it sleeps as the game begins (the placer puts an
        // animal whose den is in another room there: the merge of the levels)
        { animal: 'blindAnimal', at: [2, 3], home: { place: 'se', at: [1, 2] } },
      ],
    },
    // [0,0] the lantern room · light yellow: four lanterns, seen from both passages; the draught
    // leaves by the nostril at (0,2); a table to read at; a small crystal; one bag to find
    nw: {
      kind: 'lanternRoom',
      map: [
        '###L###',
        '#.....#',
        ')..Y..L',
        'L.....+',
        '#.....#',
        '#..*..#',
        '##L+###',
      ],
      put: [
        // the satchel, with the sneakers and the empty plastic bag in it (calibration)
        { thing: 'satchel', at: [1, 1], inside: [{ key: 'sneakers' }, { key: 'plasticBag' }] },
        // the blue animal's ball
        { thing: 'ball', at: [4, 5] },
      ],
    },
    // [1,0] the hole · deep blue · way down: bare hole (3,3) to level 2's falls
    n: {
      kind: 'hole',
      map: [
        '###L###',
        '#"".^^#',
        '#""""^#',
        '+..O..#',
        '#"..""#',
        '#"""""#',
        '###+###',
      ],
      put: [
        // the hare: its form at the thicket's edge; it grazes here and in the soft grass
        { animal: 'hare', at: [4, 2], roam: ['c'] },
        // the wooden ladder (level 1's), lying; a snare, lying
        { thing: 'woodenLadder', at: [1, 5] },
        { thing: 'snare', at: [2, 1] },
      ],
    },
    // [2,0] the tower · deep blue · stairs down (6,3) to level 2 [2,0], behind the golden door
    ne: {
      kind: 'tower',
      map: [
        '#######',
        '#*....#',
        '#.....#',
        'L.....>',
        '#.....#',
        '#.;;..#',
        '###D###',
      ],
      put: [
        // a hanged spider in the corner
        { small: 'hangedSpiders', at: [5, 1], n: 1 },
        // what the first who came before carried, lying by their remains (the bones at (2,5), (3,5)),
        // each a step worse than it came
        { thing: 'club', at: [2, 4], ruin: 2 },
        { thing: 'hardHat', at: [3, 4], ruin: 1 },
        { thing: 'torch', at: [1, 5], burnt: 200, ruin: 1 },
        // a pile of clothing: a belt + holster, a shirt and the boots (the design's one pile of three:
        // picked up, one line: the merge of the levels)
        { thing: 'belt', at: [4, 5], ruin: 1 },
        { thing: 'shirt', at: [4, 5], ruin: 1 },
        { thing: 'boots', at: [4, 5], ruin: 1 },
      ],
    },
    // [0,1] the young river · light blue: a slow spring at (0,1), the stream running south to the
    // dark mirror
    w: {
      kind: 'youngRiver',
      map: [
        '###+###',
        'S~~~"|#',
        '#|"~"g#',
        '#""~""+',
        '#"|~|"#',
        '#""~""L',
        '###+###',
      ],
      put: [
        // the bird (calibration): asleep at its roost in the reeds; it roams the reeds and the grass
        // of the river, the dark mirror and the soft grass
        { animal: 'bird', at: [5, 1], roam: ['sw', 'c'] },
        // naked snails in the reeds
        { small: 'nakedSnails', n: 2 },
        // the staff on the east bank (calibration, from the lantern room); the bucket with the
        // bottle in it
        { thing: 'staff', at: [4, 2], ruin: 1 },
        { thing: 'bucket', at: [5, 4], inside: [{ key: 'bottle' }] },
      ],
    },
    // [1,1] the soft grass · light green · arrival: the chamber's hole lands at (3,4). The pause: a
    // rag alone
    c: {
      kind: 'softGrass',
      // what carries in, as he wrote it for the first room (December 3): a rumble to the west (the
      // young river), other smells, faint, and a breeze from the east (the draught comes in there)
      sense: { id: 'first', rumble: 'w', faint: true, breeze: 'e' },
      map: [
        '#L#+###',
        '#g"g"g#',
        '#"ggg"#',
        '+g"g"g+',
        '#"g.g"#',
        '#g"g"g#',
        '###+###',
      ],
      put: [
        { thing: 'rag', at: [5, 5] },
      ],
    },
    // [0,2] the dark mirror · light blue · dead end: the stream ends in a shallow pool
    sw: {
      kind: 'darkMirror',
      map: [
        '###+###',
        '#"|~|"#',
        '#|---|#',
        '#|---|L',
        '#|---|#',
        '#*"|""#',
        '#######',
      ],
      put: [
        // naked snails in the reeds
        { small: 'nakedSnails', n: 2 },
        // pebbles on the bank (matter's stones), with circle worms under the first of them, hidden:
        // found by turning the stones (calibration, from the first hole). A stone lies a square of
        // its own, so the second is beside it on the bank
        { thing: 'pebble', at: [5, 5] },
        { thing: 'pebble', at: [4, 5] },
        { small: 'circleWorms', at: [5, 5], n: 2 },
        // a knife at the water's edge
        { thing: 'knife', at: [5, 1] },
      ],
    },
    // [1,2] the kitchen · flesh · dead end: the larder and its battery
    s: {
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
        // the refrigerator runs on a battery of 5 charges: milk, a sandwich, cheese and leftovers
        // (3 meals that spoil)
        { fx: [1, 2], battery: { charges: 5 } },
        { thing: 'milk', in: [1, 2] },
        { thing: 'sandwich', in: [1, 2] },
        { thing: 'cheese', in: [1, 2] },
        { thing: 'leftovers', in: [1, 2] },
        // the chest
        { thing: 'canOfBeans', in: [5, 2] },
        { thing: 'matches', in: [5, 2] },
        { thing: 'candle', in: [5, 2] },
        { thing: 'jar', in: [5, 2], holes: true },
        { thing: 'bandage', in: [5, 2] },
        { thing: 'pouch', in: [5, 2] },
        { thing: 'sewingKit', in: [5, 2] },
        { thing: 'clothMask', in: [5, 2] },
        // the blue animal: a friend from the first, its den by the refrigerator; by day it ranges the
        // lantern room's light, and keeps near you anywhere on the level. Asleep in its den when the
        // game begins (it wakes hungry within its first 160 turns, or at a noise), not awake and
        // coming to you at once: levels.test.mjs (frozen) walks from the landing to the toad and
        // counts the worm ground empty when the toad is dead, which a friend at your side is not
        { animal: 'blueAnimal', at: [1, 3], friendly: true, roam: ['nw'] },
      ],
    },
    // [2,2] the hole · deep blue · way down: bare hole (3,3) to level 2's worm ground. The draught
    // comes in at the nostril (6,4)
    se: {
      kind: 'hole',
      map: [
        '###t###',
        '#"...^#',
        '#...^^#',
        '#..O..#',
        '#""..")',
        '#"""""#',
        '##L####',
      ],
      put: [
        // a hanged spider in the thorn-choked passage
        { small: 'hangedSpiders', at: [3, 0], n: 1 },
        // the camp of one who went down the hole (calibration): the sack holding the hatchet, pants,
        // the blanket, the jacket and the work gloves; the shovel and the lid beside it
        {
          thing: 'sack', at: [1, 4], ruin: 1,
          inside: [{ key: 'hatchet', ruin: 1 }, { key: 'pants', ruin: 1 }, { key: 'blanket' }, { key: 'jacket', ruin: 1 }, { key: 'workGloves', ruin: 1 }],
        },
        { thing: 'shovel', at: [1, 5] },
        { thing: 'lid', at: [2, 5], ruin: 2 },
      ],
    },
  },
};
