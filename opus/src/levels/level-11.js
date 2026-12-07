// Level 11, the domain with the luminous cave: spec/opus-levels.md section 3 (the structure, the
// ways and the economy) as spec/opus-fill/level-11.md calibrates it. Crystal that rings: every
// wall crystalline, dark but for the crystals' squares; the room of light where the Aware Lantern
// sleeps and the crossing where the Impersonal Guide rests, and between them the hole onto the
// Nameless Shell's ash. No stairs down: bare holes in [1,2] (onto the Shell) and [2,0] (into level
// 12's dead water). Arrivals: the stairs up from level 10 at the echo (3, 1); level 10's holes in
// the room of light and the crossing (3, 3).
//
// The kinds that live beside the lords: a pack of dark dogs (drained by the Lantern), a pair of black
// birds, the eternal birds in the echo (starved and drained), and the little king, a living gate in
// the corridor to the Guide's door. Four great crystals, lovers thick on each. Things only of those
// who came before, a step worse than they came. Waiting for wave B (NOTES.md, "Level 11"): the two
// lords, the star flower, moly, lunaria, lupana and the nightmare stone.

export default {
  depth: 11,
  tendency: ['domain', 'luminousCave'],
  rooms: {
    // [0,0] the frozen lake: ice over black water (fire melts it to black water); the great
    // crystal, the luminous cave's one more; a dark dog's carcass frozen in the ice.
    nw: {
      kind: 'frozenLake',
      water: { under: 'black' },
      map: [
        'CCCCCCC',
        'Co*oooC',
        'CoiiioC',
        'Coiiio+',
        'CoiiioC',
        'Coo;ooC',
        'CCC+CCC',
      ],
      put: [
        { fx: [2, 1], size: 'great' },
        { small: 'lovers', at: [2, 1], reach: 1, n: 3 },
        // meat in the ice, and a body to let down onto the Shell
        { corpse: 'darkDog', at: [3, 3], frozen: true },
        // with the remains at (3, 5)
        { thing: 'gasMask', at: [2, 5], ruin: 1 },
      ],
    },
    // [1,0] the echo · stairs up (3, 0) from level 10. What is done here is heard in every room
    // that touches it. The eternal birds scream at a weapon or a flame in your hands.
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
      put: [
        // a cock and a hen, awake by day, starved and drained by the Lantern; they range the echo
        // and the hole beside it
        { animal: 'eternalBird', at: [[5, 4], [5, 5]], asleep: false, vigour: -2, empty: true, roam: ['n', 'ne'] },
      ],
    },
    // [2,0] the hole · way down: bare hole (3, 3), smooth-sided in crystal, to level 12's dead
    // water. The pause: its hole alone.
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
    // [0,1] the floor of bones: every step loud, and through the level in crystal. The dark dogs'
    // den, a heap at (3, 3).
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
      put: [
        // a pack of three, asleep at their den; drained by the Lantern next door, worth no love
        { animal: 'darkDog', count: 3, at: [3, 3], empty: true },
        // among the bones
        { thing: 'mailShirt', at: [1, 1], ruin: 1 },
      ],
    },
    // [1,1] the luminous cave, over the throne room: no hole, and its floor cannot be blown. The
    // great crystal, shards round it, lovers thick on it; the black birds roost here.
    c: {
      kind: 'luminousCave',
      map: [
        'CCC+CCC',
        'C%ooo%C',
        'Coo%ooC',
        '+o%*%o+',
        'Coo%ooC',
        'C%ooo%C', // (3, 5): the remains gone to the narrow room (the calibration)
        'CCC+CCC',
      ],
      put: [
        { fx: [3, 3], size: 'great' },
        { small: 'lovers', at: [3, 3], reach: 1, n: 5 },
        // the pair roosting: they follow the dogs to what they kill
        { animal: 'blackBird', count: 2, at: [4, 1] },
      ],
    },
    // [2,1] the narrow room: one square wide, (3, 1..5) and (1..2, 3); nothing large comes in. The
    // little king in its den at the west arm's end (sand), a living gate.
    e: {
      kind: 'narrowRoom',
      map: [
        'CCCnCCC',
        'CCCoCCC',
        'CCC;CCC', // (3, 2): rock to remains (the calibration)
        '+osoCCC', // (2, 3): rock to sand, the little king's den
        'CCCoCCC',
        'CCCoCCC',
        'CCC+CCC',
      ],
      put: [
        // awake in its den, full; it never leaves it; its look kills in light
        { animal: 'littleKing', at: [2, 3], asleep: false },
        // hanged spiders in the strip
        { small: 'hangedSpiders', at: [3, 3], reach: 2, n: 2 },
        // with the remains at (3, 2), one who carried a light down the strip
        { thing: 'mace', at: [3, 1], ruin: 1 },
      ],
    },
    // [0,2] the room of light, THE AWARE LANTERN's temple · arrival: level 10's hole, over the
    // Lantern. Bare rock and sand on high ground, dry; the one lit room of the level (its light is
    // the Lantern's, wave B). Lantern worms thick, gathered to its light.
    sw: {
      kind: 'roomOfLight',
      heights: [
        '.......',
        '.^^^^^.',
        '.^^^^^.',
        '.^^^^^.',
        '.^^^^^.',
        '.^^^^^.',
        '.......',
      ],
      map: [
        'CCC+CCC',
        'CsooosC',
        'CoooooC',
        'Cooooo+',
        'CoooooC',
        'Csooo*C',
        'CCCCCCC',
      ],
      put: [
        { fx: [5, 5], size: 'great' },
        { small: 'lovers', at: [5, 5], reach: 1, n: 3 },
        // gathered where the Lantern lies, its crown (3, 2) and its lower square (3, 3)
        { small: 'lanternWorms', at: [3, 3], reach: 1, n: 5 },
      ],
    },
    // [1,2] the hole · way down: bare hole (3, 3) onto the Shell's ash, one square south of it. The
    // pause: its hole alone.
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
    // [2,2] the crossing, THE IMPERSONAL GUIDE's temple · arrival: level 10's hole, over its middle.
    // Bare rock, swept, and nothing else (the Guide stands at (3, 3) when home: wave B).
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
      put: [
        { fx: [5, 5], size: 'great' },
        { small: 'lovers', at: [5, 5], reach: 1, n: 3 },
      ],
    },
  },
};
