// Level 0, the chamber: the top room as built (November 28 to December 6), with nothing drawn by
// chance (ARCHITECTURE.md 8, F2.6). You wake in its bed. Tiled, its walls the built line, two
// lanterns, the bed at (1, 1) and its waking square below it, the closet at (3, 1) and the chest at
// (5, 1) against the top wall, and the hole at (3, 4), the one way down, straight over level 1's
// soft grass room.

export default {
  depth: 0,
  tendency: [],
  arrive: { place: 'c', at: [1, 2] },
  rooms: {
    c: {
      kind: 'chamber',
      style: 'tiled',
      sense: { id: 'top' },
      map: [
        'HHHHHHH',
        'HB_U_QH',
        'H_____H',
        'L_____L',
        'H__O__H',
        'H_____H',
        'HHHHHHH',
      ],
      put: [
        { bed: [1, 1], wake: [1, 2] },
        { hole: [3, 4], out: [2, 4] },
        // the chest: "a worn dagger / wooden spear/torch", the dagger in fair condition
        { thing: 'dagger', in: [5, 1], ruin: 1 },
        { thing: 'spear', in: [5, 1] },
        { thing: 'torch', in: [5, 1] },
        // the closet: his stained shirt and the rope always (December 3), and two of his clothes,
        // fixed: pants with three pockets of the plain size, and a belt + holster
        { thing: 'stainedShirt', in: [3, 1], touched: true },
        { thing: 'rope', in: [3, 1] },
        { thing: 'pants', in: [3, 1], pockets: 3 },
        { thing: 'belt', in: [3, 1] },
      ],
    },
  },
};
