// Level 6, as spec/opus-levels.md section 3 draws it: its rooms' pictures, exactly. F2's
// placeholder: the terrain only, with no animals or things yet; the level agent fills it.
// A character whose terrain is not built yet stands as plain ground (or wall, in the ring)
// until its system defines it (src/levels/legend.js).

export default {
  depth: 6,
  tendency: ['softGrass', 'darkMirror'],
  rooms: {
    // [0,0] the hole · way down: bare hole `(3,3)` to level 7's sand
    nw: {
      kind: 'hole',
      map: [
        '#######',
        '#"""""#',
        ')"".""#',
        '#..O..+',
        '#"".""#',
        '#"""""#',
        '###+###',
      ],
    },
    // [1,0] the deep water · arrival: level 5's hatch lands at `(3,2)`, on the island
    n: {
      kind: 'deepWater',
      map: [
        '#######',
        '#==.==#',
        '#=...=#',
        '+.=*=.+',
        '#=====#',
        '#==.==#',
        '###+###',
      ],
    },
    // [2,0] the soft grass · stairs up `(4,0)` from level 5
    ne: {
      kind: 'softGrass',
      map: [
        '####<##',
        '#"g".g#',
        '#g"g"")',
        '+""g""#',
        '#g"""gL',
        '#"g""g#',
        '###+###',
      ],
    },
    // [0,1] the hole · way down: bare hole `(3,3)` to level 7's rift
    w: {
      kind: 'hole',
      map: [
        '###+###',
        '#.....#',
        '#.."..#',
        '#..O..+',
        '#.....#',
        '#;....#',
        '###+###',
      ],
    },
    // [1,1] the dark mirror
    c: {
      kind: 'darkMirror',
      map: [
        '##L+###',
        '#|...|#',
        '#.---.#',
        '+.-=-.+',
        '#.---.#',
        '#|.|.|#',
        '###+###',
      ],
    },
    // [2,1] the fertile ground · arrival: level 5's hole lands at `(3,3)`
    e: {
      kind: 'fertileGround',
      map: [
        '###+###',
        '#jjjjX#',
        '#j"j"j#',
        '+jj"jjL',
        '#j"jjj#',
        '#--jj"#',
        '###d###',
      ],
    },
    // [0,2] the kitchen · dead end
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
    },
    // [1,2] the tower · stairs down `(3,6)` to level 7 `[1,2]`
    s: {
      kind: 'tower',
      map: [
        '###+###',
        '#.....#',
        '#.....#',
        'L.....#',
        '#.;...#',
        '#.....#',
        '###>###',
      ],
    },
    // [2,2] the house of health · dead end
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
    },
  },
};
