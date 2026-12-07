// Level 5, as spec/opus-levels.md section 3 draws it: its rooms' pictures, exactly. F2's
// placeholder: the terrain only, with no animals or things yet; the level agent fills it.
// A character whose terrain is not built yet stands as plain ground (or wall, in the ring)
// until its system defines it (src/levels/legend.js).

export default {
  depth: 5,
  tendency: ['lakeOfFire'],
  rooms: {
    // [0,0] the hidden fire · arrival: level 4's slope comes down to `(3,3)`
    nw: {
      kind: 'hiddenFire',
      map: [
        '#######',
        "#'e''e#",
        "#''e''#",
        "#'e/,'+",
        "#e'''e#",
        "#''e''#",
        '###+###',
      ],
    },
    // [1,0] the workshop · dead end · way down: the hatch `(3,2)` to level 6's lake
    n: {
      kind: 'workshop',
      map: [
        'HHHHHHH',
        'H_P_Q_H',
        'H__0__H',
        '+_____H',
        'H_____H',
        'H_____H',
        'HHHLHHH',
      ],
    },
    // [2,0] the tower · stairs down `(4,0)` to level 6 `[2,0]`
    ne: {
      kind: 'tower',
      map: [
        '####>##',
        '#*....#',
        '#.....#',
        '#.....#',
        '#;....#',
        '#.....#',
        '###F###',
      ],
    },
    // [0,1] the field of ashes · arrival: the abyss above lands on `(2..4, 2..4)`
    w: {
      kind: 'fieldOfAshes',
      map: [
        '###+###',
        `#'z"'"#`,
        "#'''''#",
        "#'''''+",
        "#'''''#",
        `#z"'*'#`,
        '###r###',
      ],
    },
    // [1,1] the bath
    c: {
      kind: 'bath',
      map: [
        '#######',
        '#hhhhh#',
        '#hccch#',
        '+hccch+',
        '#hccch#',
        '#hhhhh#',
        '###+###',
      ],
    },
    // [2,1] the hole · way down: bare hole `(3,3)` to level 6's garden
    e: {
      kind: 'hole',
      map: [
        '###F###',
        '#.....#',
        '#.....#',
        '+..O..)',
        '#.....#',
        '#;...;#',
        '###d###',
      ],
    },
    // [0,2] the lake of fire · arrival: level 4's rope hole lands at `(2,2)`, the rope hanging there
    sw: {
      kind: 'lakeOfFire',
      map: [
        '###r###',
        '#ooooo#',
        '#ooooo#',
        '#oooFF#',
        ')ooFFF#',
        '#oFFFF#',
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
    },
    // [2,2] the house of dream · dead end
    se: {
      kind: 'houseOfDream',
      map: [
        'HHHdHHH',
        'H_____H',
        'H_B_U_H',
        'H_____H',
        'H_____H',
        'H_____H',
        'HHHLHHH',
      ],
    },
  },
};
