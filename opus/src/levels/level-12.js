// Level 12, the domain with the dead water: spec/opus-levels.md section 3 (the structure, the ways
// and the economy) as spec/opus-fill/level-12.md calibrates it. The bottom: eight rooms round the
// throne room ([0,0] is solid rock); every wall crystalline; dark but for the crystals' squares and
// fool's fire in the mire. Arrivals: level 11's holes into the dead water (3, 3) and onto the
// Nameless Shell's ash in the bottom (3, 3). Nothing lies below: no way down.
//
// The throne room's one opening is the great door in its south wall, facing the bottom, where the
// Shell lies before it; behind it the computer. Things only of those who came before, a step worse
// than they came. Wave B's: the Nameless Shell lying before the great door, its crown at (3, 1);
// the great door (the legend's `G`, the lords' from the first turn: its three slots in the plan's
// order, open on the third crown) and the computer behind it (the win); the last stem frozen in the
// ice, the mirror cap on the drowned dog, the black cap on the luminous cave's remains.

export default {
  depth: 12,
  tendency: ['domain', 'deadWater'],
  rooms: {
    // [1,0] the frozen lake · dead end: ice over cold water (fire melts it); the last stem frozen
    // at (3, 3); the double serpents at the ice's edge.
    n: {
      kind: 'frozenLake',
      water: { under: 'cold' },
      map: [
        'CCCCCCC',
        'CoiiioC',
        'CoiiioC',
        'Coiiio+',
        'CoiiioC',
        'C;ooooC', // (1, 5): rock to remains (the calibration)
        'CCCCCCC',
      ],
      put: [
        // a pair, white, hidden at the ice's edge: kill one and the other follows you
        { animal: 'doubleSerpent', at: [[1, 2], [5, 4]] },
        // with the remains at (1, 5), one who came for the last stem: the shield the cutting needs
        { thing: 'steelShield', at: [2, 5], ruin: 1 },
        // the last stem, frozen in the ice: cut out in 20 turns. One in the dungeon
        { plant: 'lastStem', at: [3, 3] },
      ],
    },
    // [2,0] the dead water · arrival: level 11's hole lands at (3, 3), in the water. Deep foul water
    // with the drowned adrift, a shore of bones along the west and the south. Thin fume.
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
      put: [
        // the bottom's food that never runs out, paid in madness: coiled on the shore
        { animal: 'circularSerpent', at: [1, 1] },
        // the black birds, awake, roosting together on the south shore by the drowned dog; they range
        // the dead water, the floor of bones and the luminous cave
        { animal: 'blackBird', at: [[4, 5], [5, 5]], asleep: false, roam: ['ne', 'e', 'se'] },
        // a dark dog drowned and washed up whole, some 200 turns dead: stale
        { corpse: 'darkDog', at: [2, 5], age: 200 },
        // a mirror cap grown on it, the colour of the body it grew on (part 04 rule 11): a dark
        // dog's red. Scraped
        { plant: 'mirrorCap', at: [2, 5], color: 'red' },
        { small: 'leeches', n: 6 },
        { small: 'flies', n: 4 },
        { gas: 'fume', puffs: 2 },
      ],
    },
    // [0,1] the narrow room · dead end: a strip one square wide, (3, 1..5). The dark dogs' den, and a
    // web across the strip's mouth at (3, 5), inside the room.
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
      put: [
        // a pack of three, asleep in the strip (3, 2) to (3, 4)
        { animal: 'darkDog', count: 3, at: [3, 3] },
        // the web: found by searching the square; whole, the dogs have not come out since
        { small: 'hangedSpiders', at: [3, 5], n: 1, every: 100 },
      ],
    },
    // [1,1] THE THRONE ROOM: shut behind the great door (3, 6) until the third crown; the computer
    // (3, 1) against the wall across from the door, its screen the room's only light.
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
    // [2,1] the floor of bones: every step loud, and through the level in crystal; its west wall is
    // the throne room's. The pause: the noise of your own steps and nothing else.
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
    // [0,2] the stagnant mire: mud, foul shallows and reeds; marsh air at 8 puffs, thick, and any
    // flame is a blast. Fool's fire.
    sw: {
      kind: 'stagnantMire',
      water: { kind: 'foul', level: 1 },
      heights: [
        '.......',
        '..._...',
        '..___..',
        '..___..',
        '.._._..',
        '.......',
        '.......',
      ],
      map: [
        'CCC+CCC',
        'Cm|-|mC',
        'Cm---mC',
        'C|---|+',
        'Cm-|-mC',
        'Cmm|mmC',
        'CCCCCCC',
      ],
      put: [
        { gas: 'marshAir', puffs: 8 },
        // leeches in the foul shallows: no flame may burn them off here
        { small: 'leeches', n: 4 },
        { thing: 'whetstone', at: [1, 4], ruin: 1 },
      ],
    },
    // [1,2] THE BOTTOM, THE NAMELESS SHELL's temple · arrival: level 11's hole lands at (3, 3), on
    // its ash. Ash that keeps no sound and no tracks; the great door (3, 0) in its north wall; at
    // (5, 1) the heap of what the Shell has gathered, where flies, worms and beetles thrive.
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
      put: [
        // THE NAMELESS SHELL, lying as if dead before the great door: its crown (3, 1), its lower
        // square (3, 2); level 11's hole lands one square south of it, on the ash
        { lord: 'namelessShell', at: [3, 1] },
        { fx: [5, 5], size: 'great' },
        // the heap (5, 1), the room's one square of bones
        { stock: 'flies', on: ['bones'], now: 4, holds: 4 },
        { stock: 'worms', on: ['bones'], now: 3, holds: 3 },
        { small: 'beetles', n: 4 },
      ],
    },
    // [2,2] the luminous cave: the great crystal, shards round it, lovers thick; the last love
    // before the door.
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
      put: [
        { fx: [3, 3], size: 'great' },
        { small: 'lovers', at: [3, 3], reach: 1, n: 5 },
        // with the remains at (3, 5)
        { thing: 'flask', at: [2, 5] },
        // black cap on the bones of the remains: the Shell's black grows thick beside its room
        { plant: 'blackCap', at: [3, 5] },
      ],
    },
  },
};
