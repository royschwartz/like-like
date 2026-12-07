// Level 10, as spec/opus-levels.md section 3 draws it: its rooms' pictures, exactly. F2's
// placeholder: the terrain only, with no animals or things yet; the level agent fills it.
// A character whose terrain is not built yet stands as plain ground (or wall, in the ring)
// until its system defines it (src/levels/legend.js).

export default {
  depth: 10,
  tendency: ['deepWater', 'deadWater'],
  rooms: {
    // [0,0] the dead water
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
    },
    // [1,0] the tower · stairs down `(3,0)` to level 11 `[1,0]`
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
    },
    // [2,0] the stagnant mire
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
    },
    // [0,1] the hanged tree · arrival: level 9's root comes down to `(3,3)`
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
    },
    // [1,1] the deep water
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
    },
    // [2,1] the dark mirror · arrival: level 9's hole lands at `(3,3)`, in the pool
    e: {
      kind: 'darkMirror',
      map: [
        '###+###',
        '#|..||#',
        '#|uuu|#',
        '+.uuu.#',
        '#|uuu|#',
        '#||.||#',
        '###+###',
      ],
    },
    // [0,2] the hole · way down: bare hole `(3,3)`, straight over the Lantern
    sw: {
      kind: 'hole',
      map: [
        '###n###',
        '#*....#',
        '#.....#',
        '#..O..#',
        '#.....#',
        '#.....#',
        '#######',
      ],
    },
    // [1,2] the throat · arrival: level 9's hatch lands at `(3,3)`, on the island of air
    s: {
      kind: 'throat',
      map: [
        '###f###',
        '#=====#',
        '#=...=#',
        '#=...=#',
        '#=...=#',
        '#=====#',
        '#######',
      ],
    },
    // [2,2] the hole · way down: bare hole `(3,3)`, straight over the crossing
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
