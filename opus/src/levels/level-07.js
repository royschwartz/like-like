// Level 7, as spec/opus-levels.md section 3 draws it: its rooms' pictures, exactly. F2's
// placeholder: the terrain only, with no animals or things yet; the level agent fills it.
// A character whose terrain is not built yet stands as plain ground (or wall, in the ring)
// until its system defines it (src/levels/legend.js).

export default {
  depth: 7,
  tendency: ['emptyLake'],
  rooms: {
    // [0,0] the thirsty sand · arrival: level 6's hole lands at `(3,3)`
    nw: {
      kind: 'thirstySand',
      map: [
        '###L###',
        '#sssss#',
        ')sssss#',
        '#sssss+',
        '#sssss#',
        '#sssss#',
        '###+###',
      ],
    },
    // [1,0] the low room
    n: {
      kind: 'lowRoom',
      map: [
        '#######',
        '#.....#',
        '#.....#',
        '+.....n',
        '#.....#',
        '#.....#',
        '###+###',
      ],
    },
    // [2,0] the hole · way down: bare hole `(3,3)` to level 8's floor of bones
    ne: {
      kind: 'hole',
      map: [
        '#######',
        '#,.,.,#',
        '#.;;..#',
        'n..O..#',
        '#.,..,#',
        '#,.,.,#',
        '###d###',
      ],
    },
    // [0,1] the breathing rift · arrival: level 6's hole lands at `(3,3)`
    w: {
      kind: 'breathingRift',
      map: [
        '###+###',
        '#ooooo#',
        '#ooooo#',
        'Rooooo+',
        '#ooooo#',
        '#ooooo#',
        '###d###',
      ],
    },
    // [1,1] the empty lake
    c: {
      kind: 'emptyLake',
      map: [
        '###+###',
        '#kkkkk#',
        '#kk.kk#',
        '+k...k#',
        '#kk.kk#',
        '#kkkkk#',
        '###+###',
      ],
    },
    // [2,1] the house of dream · dead end
    e: {
      kind: 'houseOfDream',
      map: [
        'HHHdHHH',
        'H_____H',
        'H_B__UH',
        'H_____H',
        'H___Q_H',
        'H_____H',
        'HHHLHHH',
      ],
    },
    // [0,2] the workshop · dead end · way down: the hatch `(3,3)` to level 8's sand
    sw: {
      kind: 'workshop',
      map: [
        'HHHdHHH',
        'H_P___H',
        'H____QH',
        'H__0__H',
        'H_____H',
        'H_____H',
        'HHHLHHH',
      ],
    },
    // [1,2] the strong water · stairs up `(3,6)` from level 6
    s: {
      kind: 'strongWater',
      map: [
        '###+###',
        '#oqqqo#',
        '#oqqqo#',
        '#oqqqo+',
        '#ooooo#',
        '#ooooo#',
        '#L#<###',
      ],
    },
    // [2,2] the white field
    se: {
      kind: 'whiteField',
      map: [
        '#######',
        '#aaaaa#',
        '#a*aaa#',
        '+aaaaa#',
        '#aaaaa)',
        '#aaaaa#',
        '#######',
      ],
    },
  },
};
