// Level 3, as spec/opus-levels.md section 3 draws it: its rooms' pictures, exactly. F2's
// placeholder: the terrain only, with no animals or things yet; the level agent fills it.
// A character whose terrain is not built yet stands as plain ground (or wall, in the ring)
// until its system defines it (src/levels/legend.js).

export default {
  depth: 3,
  tendency: ['darkMirror', 'softGrass'],
  rooms: {
    // [0,0] the stagnant mire · arrival: level 2's hatch lands at `(2,4)`, in the mud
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
    },
    // [1,0] the kitchen · dead end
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
    },
    // [2,0] the tower · stairs down `(6,3)` to level 4 `[2,0]`
    ne: {
      kind: 'tower',
      map: [
        '###L###',
        '#.....#',
        '#.....#',
        '#....;>',
        '#.....#',
        '#.....#',
        '###d###',
      ],
    },
    // [0,1] the dark mirror · stairs up `(0,3)` from level 2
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
    },
    // [1,1] the soft grass
    c: {
      kind: 'softGrass',
      map: [
        '#######',
        '#*"g""#',
        '#"g""g#',
        '+""g""+',
        '#g""g"#',
        '#""g--#',
        '###+###',
      ],
    },
    // [2,1] the hole · way down: bare hole `(3,3)` to level 4's sand
    e: {
      kind: 'hole',
      map: [
        '###d###',
        '#....I#',
        '#.....#',
        '+..O..L',
        '#.....#',
        '#"..."#',
        '###+###',
      ],
    },
    // [0,2] the deep water · arrival: level 2's hole lands at `(3,3)`, in the lake
    sw: {
      kind: 'deepWater',
      map: [
        '###+###',
        '#u...u#',
        '#uuuuu#',
        '#uuuuu#',
        '#uuuyy#',
        '#uuuy*#',
        '#######',
      ],
    },
    // [1,2] the house of health · dead end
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
    },
    // [2,2] the hole · way down: bare hole `(3,3)` to level 4's villi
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
    },
  },
};
