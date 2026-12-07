// Level 8, as spec/opus-levels.md section 3 draws it: its rooms' pictures, exactly. F2's
// placeholder: the terrain only, with no animals or things yet; the level agent fills it.
// A character whose terrain is not built yet stands as plain ground (or wall, in the ring)
// until its system defines it (src/levels/legend.js).

export default {
  depth: 8,
  tendency: ['sealedCavern', 'luminousCave'],
  rooms: {
    // [0,0] the hole · way down: bare hole `(3,3)`, the poor rope hanging, to level 9's wild prison
    nw: {
      kind: 'hole',
      map: [
        '#######',
        '#.;.;.#',
        '#.....#',
        '#..O..+',
        '#.;...#',
        '#.....#',
        '###x###',
      ],
      put: [
        // a short rope already hanging down the hole, poor (opus-levels 2.2, way 23)
        { hole: [3, 3], rope: { ruin: 2, yards: 3 } },
      ],
    },
    // [1,0] the hole · way down: bare hole `(3,3)` to level 9's lantern room
    n: {
      kind: 'hole',
      map: [
        '#######',
        '#--...#',
        '#-....#',
        '+..O..+',
        '#.;;..#',
        '#.....#',
        '###d###',
      ],
    },
    // [2,0] the floor of bones · arrival: level 7's hole lands at `(3,3)`
    ne: {
      kind: 'floorOfBones',
      map: [
        '#######',
        '#;;;;;#',
        '#;;;;;#',
        '+;;;;;#',
        '#;;;;;#',
        '#;;;;;#',
        '#######',
      ],
    },
    // [0,1] the sealed cavern
    w: {
      kind: 'sealedCavern',
      map: [
        '###x###',
        '#;;..*#',
        '#.iii.#',
        '#.iii.d',
        '#.iii.#',
        '#;...;#',
        '#######',
      ],
    },
    // [1,1] the luminous cave
    c: {
      kind: 'luminousCave',
      map: [
        'CCCdCCC',
        'C*%.%.C',
        'C.o.o%C',
        'd.o*o.d',
        'C%o.o.C',
        'C.%.%.C',
        'CCC+CCC',
      ],
    },
    // [2,1] the house of dream · dead end
    e: {
      kind: 'houseOfDream',
      map: [
        'HHHHHHH',
        'H_____H',
        'H_B_U_H',
        'd_____H',
        'H___Q_H',
        'H_____H',
        'HHHHHHH',
      ],
    },
    // [0,2] the thirsty sand · arrival: level 7's hatch lands at `(3,3)`
    sw: {
      kind: 'thirstySand',
      map: [
        '#######',
        '#sssss#',
        '#sssss#',
        '#sssss+',
        '#sssss#',
        '#sssss#',
        '#######',
      ],
    },
    // [1,2] the hidden fire
    s: {
      kind: 'hiddenFire',
      map: [
        '###+###',
        "#'e'e'#",
        "#e'''e#",
        "+''e''d",
        "#e'''e#",
        "#'e'e'#",
        '#######',
      ],
    },
    // [2,2] the tower · stairs down `(6,4)` to level 9 `[2,2]`
    se: {
      kind: 'tower',
      map: [
        '#######',
        '#....*#',
        '#.....#',
        'd.....#',
        '#.;...>',
        '#.....#',
        '#######',
      ],
    },
  },
};
