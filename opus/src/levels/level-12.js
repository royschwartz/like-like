// Level 12, as spec/opus-levels.md section 3 draws it: its rooms' pictures, exactly. F2's
// placeholder: the terrain only, with no animals or things yet; the level agent fills it.
// A character whose terrain is not built yet stands as plain ground (or wall, in the ring)
// until its system defines it (src/levels/legend.js).

export default {
  depth: 12,
  tendency: ['domain', 'deadWater'],
  rooms: {
    // [1,0] the frozen lake · dead end
    n: {
      kind: 'frozenLake',
      map: [
        'CCCCCCC',
        'CoiiioC',
        'CoiiioC',
        'Coiiio+',
        'CoiiioC',
        'CoooooC',
        'CCCCCCC',
      ],
    },
    // [2,0] the dead water · arrival: level 11's hole lands at `(3,3)`, in the water
    ne: {
      kind: 'deadWater',
      map: [
        'CCCCCCC',
        'C;uuuuC',
        'C;uuuuC',
        '+;uuuuC',
        'C;uuuuC',
        'C;;;;;C',
        'CCC+CCC',
      ],
    },
    // [0,1] the narrow room · dead end
    w: {
      kind: 'narrowRoom',
      map: [
        'CCCCCCC',
        'CCCoCCC',
        'CCCoCCC',
        'CCCoCCC',
        'CCCoCCC',
        'CCCoCCC',
        'CCC+CCC',
      ],
    },
    // [1,1] THE THRONE ROOM
    c: {
      kind: 'throneRoom',
      map: [
        'CCCCCCC',
        'Coo$ooC',
        'CoooooC',
        'CoooooC',
        'CoooooC',
        'CoooooC',
        'CCCGCCC',
      ],
    },
    // [2,1] the floor of bones
    e: {
      kind: 'floorOfBones',
      map: [
        'CCC+CCC',
        'C;;;;;C',
        'C;;;;;C',
        'C;;;;;C',
        'C;;;;;C',
        'C;;;;;C',
        'CCC+CCC',
      ],
    },
    // [0,2] the stagnant mire
    sw: {
      kind: 'stagnantMire',
      map: [
        'CCC+CCC',
        'Cm|-|mC',
        'Cm---mC',
        'C|---|+',
        'Cm-|-mC',
        'Cmm|mmC',
        'CCCCCCC',
      ],
    },
    // [1,2] THE BOTTOM · THE NAMELESS SHELL's temple · arrival: level 11's hole lands at `(3,3)`
    s: {
      kind: 'bottom',
      map: [
        'CCCGCCC',
        "C'''';C",
        "C'''''C",
        "+'''''+",
        "C'''''C",
        "C''''*C",
        'CCCCCCC',
      ],
    },
    // [2,2] the luminous cave
    se: {
      kind: 'luminousCave',
      map: [
        'CCC+CCC',
        'C%ooo%C',
        'Coo%ooC',
        '+o%*%oC',
        'Coo%ooC',
        'C%o;o%C',
        'CCCCCCC',
      ],
    },
  },
};
