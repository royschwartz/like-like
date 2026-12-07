// Level 4, as spec/opus-levels.md section 3 draws it: its rooms' pictures, exactly. F2's
// placeholder: the terrain only, with no animals or things yet; the level agent fills it.
// A character whose terrain is not built yet stands as plain ground (or wall, in the ring)
// until its system defines it (src/levels/legend.js).

export default {
  depth: 4,
  tendency: ['blackSand'],
  rooms: {
    // [0,0] the ruin · way down: the slope `(3,3)` to level 5's hidden fire
    nw: {
      kind: 'ruin',
      map: [
        '#######',
        '#,,.,,#',
        '#,.,.,#',
        '#,./.,+',
        '#.,,,.#',
        '#,.,.,#',
        '###n###',
      ],
    },
    // [1,0] the floor of bones
    n: {
      kind: 'floorOfBones',
      map: [
        '#######',
        '#;;;;;#',
        '#;;;;;#',
        '+;;;;;+',
        '#;;;;;#',
        '#;;;;;#',
        '###x###',
      ],
    },
    // [2,0] the narrow room · stairs up `(6,3)` from level 3
    ne: {
      kind: 'narrowRoom',
      map: [
        '#######',
        '#######',
        '#######',
        '+.....<',
        '###.###',
        '###.###',
        '###n###',
      ],
    },
    // [0,1] the abyss · way down: the abyss `(2..4, 2..4)` to level 5's field of ashes
    w: {
      kind: 'abyss',
      map: [
        '###n###',
        '#.....#',
        '#.AAA.#',
        '#.AAA.+',
        '#.AAA.#',
        '#*....#',
        '#######',
      ],
    },
    // [1,1] the snare
    c: {
      kind: 'snare',
      map: [
        '###x###',
        '#ww.ww#',
        '#w.w.w#',
        '+.www.+',
        '#w.w.w#',
        '#ww.ww#',
        '###+###',
      ],
    },
    // [2,1] the thirsty sand · arrival: level 3's hole lands at `(3,3)`
    e: {
      kind: 'thirstySand',
      map: [
        '###n###',
        '#sssss#',
        '#sssss#',
        '+sssss#',
        '#sssss#',
        '#sssss#',
        '###+###',
      ],
    },
    // [0,2] the hole · way down: bare hole `(2,2)`, the short rope hanging, to level 5's lake of fire
    sw: {
      kind: 'hole',
      map: [
        '#######',
        '#.....#',
        '#.O...#',
        '#.....+',
        '#..I..#',
        '#.....#',
        '#######',
      ],
      put: [
        // a short rope already hanging down the hole, fair (opus-levels 2.2, way 13)
        { hole: [2, 2], rope: { ruin: 1, yards: 3 } },
      ],
    },
    // [1,2] the white field
    s: {
      kind: 'whiteField',
      map: [
        '###+###',
        '#aaaaa#',
        '#aaaaa#',
        '+aa;aar',
        '#aaaaa#',
        '#aaaaa#',
        '#######',
      ],
    },
    // [2,2] the villi · arrival: level 3's hole lands at `(3,3)`
    se: {
      kind: 'villi',
      map: [
        '###+###',
        '#vvvvv#',
        '#vvvvv#',
        'rvvvvv#',
        '#vvvvv#',
        '#vvvv*#',
        '#######',
      ],
    },
  },
};
