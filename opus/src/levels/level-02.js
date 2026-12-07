// Level 2, as spec/opus-levels.md section 3 draws it: its rooms' pictures, exactly. F2's
// placeholder: the terrain only, with no animals or things yet; the level agent fills it.
// A character whose terrain is not built yet stands as plain ground (or wall, in the ring)
// until its system defines it (src/levels/legend.js).

export default {
  depth: 2,
  tendency: ['youngRiver'],
  rooms: {
    // [0,0] the workshop · dead end · way down: the hatch `(2,4)` to level 3's mire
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
    },
    // [1,0] the falls · arrival: level 1's hole lands at `(3,3)`, in the pool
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
    },
    // [2,0] the soft grass · stairs up `(6,3)` from level 1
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
    // [0,1] the tower · stairs down `(0,3)` to level 3 `[0,1]`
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
    },
    // [1,1] the dark mirror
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
    },
    // [2,1] the house of dream · dead end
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
    },
    // [0,2] the hole · way down: bare hole `(3,3)` to level 3's lake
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
    },
    // [1,2] the fertile ground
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
    },
    // [2,2] the worm ground · arrival: level 1's hole lands at `(3,3)`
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
    },
  },
};
