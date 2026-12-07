// Level 11, as spec/opus-levels.md section 3 draws it: its rooms' pictures, exactly. F2's
// placeholder: the terrain only, with no animals or things yet; the level agent fills it.
// A character whose terrain is not built yet stands as plain ground (or wall, in the ring)
// until its system defines it (src/levels/legend.js).

export default {
  depth: 11,
  tendency: ['domain', 'luminousCave'],
  rooms: {
    // [0,0] the frozen lake
    nw: {
      kind: 'frozenLake',
      map: [
        'CCCCCCC',
        'Co*oooC',
        'CoiiioC',
        'Coiiio+',
        'CoiiioC',
        'Coo;ooC',
        'CCC+CCC',
      ],
    },
    // [1,0] the echo · stairs up `(3,0)` from level 10
    n: {
      kind: 'echo',
      map: [
        'CCC<CCC',
        'CoooooC',
        'CoooooC',
        '+ooooo+',
        'CoooooC',
        'CoooooC',
        'CCC+CCC',
      ],
    },
    // [2,0] the hole · way down: bare hole `(3,3)` to level 12's dead water
    ne: {
      kind: 'hole',
      map: [
        'CCCCCCC',
        'CoooooC',
        'CoooooC',
        '+ooOooC',
        'CoooooC',
        'CoooooC',
        'CCCnCCC',
      ],
    },
    // [0,1] the floor of bones
    w: {
      kind: 'floorOfBones',
      map: [
        'CCC+CCC',
        'C;;;;;C',
        'C;;;;;C',
        'C;;;;;+',
        'C;;;;;C',
        'C;;;;;C',
        'CCC+CCC',
      ],
    },
    // [1,1] the luminous cave · over the throne room
    c: {
      kind: 'luminousCave',
      map: [
        'CCC+CCC',
        'C%ooo%C',
        'Coo%ooC',
        '+o%*%o+',
        'Coo%ooC',
        'C%o;o%C',
        'CCC+CCC',
      ],
    },
    // [2,1] the narrow room
    e: {
      kind: 'narrowRoom',
      map: [
        'CCCnCCC',
        'CCCoCCC',
        'CCCoCCC',
        '+oooCCC',
        'CCCoCCC',
        'CCCoCCC',
        'CCC+CCC',
      ],
    },
    // [0,2] the room of light · THE AWARE LANTERN's temple · arrival: level 10's hole, over the Lantern
    sw: {
      kind: 'roomOfLight',
      map: [
        'CCC+CCC',
        'CsooosC',
        'CoooooC',
        'Cooooo+',
        'CoooooC',
        'Csooo*C',
        'CCCCCCC',
      ],
    },
    // [1,2] the hole · way down: bare hole `(3,3)`, onto the Shell's ash
    s: {
      kind: 'hole',
      map: [
        'CCC+CCC',
        'CoooooC',
        'CoooooC',
        '+ooOoo+',
        'CoooooC',
        'CoooooC',
        'CCCCCCC',
      ],
    },
    // [2,2] the crossing · THE IMPERSONAL GUIDE's temple · arrival: level 10's hole, over its middle
    se: {
      kind: 'crossing',
      map: [
        'CCC+CCC',
        'CoooooC',
        'CoooooC',
        '+oooooC',
        'CoooooC',
        'Coooo*C',
        'CCCCCCC',
      ],
    },
  },
};
