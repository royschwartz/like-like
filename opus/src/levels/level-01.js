// Level 1, the soft grass, as spec/opus-levels.md section 3 draws it: its nine rooms' pictures,
// exactly, and of what it places there what the game has built so far (F2). You land in the soft
// grass room under the chamber's hole; the golden toad sleeps on the worm ground with the golden
// key inside it; the tower's stairs to level 2 stand behind the golden door; two bare holes, in
// the two rooms of holes, neither the room you land in; the kitchen, its refrigerator running on a
// battery of 5. A character whose terrain is not built yet (water, reeds, thorns, crystals, bones)
// stands as plain ground, or wall on the ring, until its system defines it (src/levels/legend.js).
// Left out until their systems are built (NOTES.md, F2): the hare, the blind animal, the blue
// animal; the hanged spiders, circle worms and naked snails; and the things part 07 has not made.

export default {
  depth: 1,
  tendency: ['softGrass'],
  // a game made without the waking (the tests) begins here: under the chamber's hole
  arrive: { place: 'c', at: [3, 4] },
  rooms: {
    // [0,0] the lantern room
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
        { thing: 'sneakers', at: [1, 5] },
      ],
    },
    // [1,0] the hole · way down: bare hole `(3,3)` to level 2's falls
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
    },
    // [2,0] the tower · stairs down `(6,3)` to level 2 `[2,0]`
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
        // with the remains of one who came before: a step worse than they came
        { thing: 'torch', at: [1, 5], burnt: 200, ruin: 1 },
        { thing: 'belt', at: [4, 5], ruin: 1 },
        { thing: 'shirt', at: [4, 5], ruin: 1 },
      ],
    },
    // [0,1] the young river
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
    },
    // [1,1] the soft grass · arrival: the chamber's hole lands at `(3,4)`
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
    },
    // [2,1] the worm ground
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
      ],
    },
    // [0,2] the dark mirror · dead end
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
    },
    // [1,2] the kitchen · dead end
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
        // the refrigerator runs on a battery of 5 charges
        { fx: [1, 2], battery: { charges: 5 } },
      ],
    },
    // [2,2] the hole · way down: bare hole `(3,3)` to level 2's worm ground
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
        { thing: 'pants', at: [2, 5] },
      ],
    },
  },
};
