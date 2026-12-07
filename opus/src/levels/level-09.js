// Level 9, as spec/opus-levels.md section 3 draws it: its rooms' pictures, exactly. F2's
// placeholder: the terrain only, with no animals or things yet; the level agent fills it.
// A character whose terrain is not built yet stands as plain ground (or wall, in the ring)
// until its system defines it (src/levels/legend.js).

export default {
  depth: 9,
  tendency: ['goldenGarden'],
  rooms: {
    // [0,0] the wild prison · arrival: level 8's hole lands at `(3,3)`, the poor rope hanging to it
    nw: {
      kind: 'wildPrison',
      map: [
        'TTTTTTT',
        'T*....T',
        'T.....T',
        'T.....t',
        'T.;;..T',
        'T.....T',
        'TTT+TTT',
      ],
    },
    // [1,0] the lantern room · arrival: level 8's hole lands at `(3,3)`
    n: {
      kind: 'lanternRoom',
      map: [
        '###L###',
        '#.....#',
        'L..Y..L',
        't.....d',
        '#.....#',
        '#.....#',
        '#L#+#L#',
      ],
    },
    // [2,0] the kitchen · dead end
    ne: {
      kind: 'kitchen',
      map: [
        'HHHHHHH',
        'HZ____H',
        'H_____H',
        'd__Y__H',
        'H_____H',
        'H____QH',
        'HHHLHHH',
      ],
    },
    // [0,1] the tree · way down: the hanged tree's root `(3,3)` to level 10
    w: {
      kind: 'tree',
      map: [
        '###+###',
        '#jjjjX#',
        '#jjJjj#',
        '#jjOjj+',
        '#j"j"j#',
        '#--j"jL',
        '###d###',
      ],
      put: [
        // the hanged tree's root, down the hole beside the trunk: until it is built, a rope that hangs there and cannot be taken (way 25)
        { hole: [3, 3], rope: { root: true } },
      ],
    },
    // [1,1] the painful path
    c: {
      kind: 'painfulPath',
      map: [
        '###+###',
        '#&&.&&#',
        '#&&.&&#',
        '+.....n',
        '#&&&&&#',
        '#&&&&&#',
        '#######',
      ],
    },
    // [2,1] the hole · way down: bare hole `(3,3)` to level 10's foul pool
    e: {
      kind: 'hole',
      map: [
        '#######',
        '#vvvvv#',
        '#v*vvv#',
        'nvvOvv#',
        '#vvvvv#',
        '#vvvvv#',
        '###+###',
      ],
    },
    // [0,2] the house of health · dead end
    sw: {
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
    // [1,2] the workshop · dead end · way down: the hatch `(3,3)` to level 10's throat
    s: {
      kind: 'workshop',
      map: [
        'HHHHHHH',
        'H_P___H',
        'H____QH',
        'H__0__d',
        'H_____H',
        'H_____H',
        'HHHLHHH',
      ],
    },
    // [2,2] the fountain · stairs up `(6,4)` from level 8
    se: {
      kind: 'fountain',
      map: [
        'HHH+HHH',
        'H_____L',
        'H1_2_3H',
        'd_____H',
        'H_____<',
        'H_____H',
        'HHHLHHH',
      ],
    },
  },
};
