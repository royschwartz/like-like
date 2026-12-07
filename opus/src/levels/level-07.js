// Level 7, the empty lake, as spec/opus-levels.md section 3 draws it and spec/opus-fill/level-07.md
// calibrates it: the water drunk. A crust that breathes marsh air, a rift that breathes fume, dead
// air round the light blue bow, the little king on salt, a bed behind a locked door whose key lies in
// the strong water, and hunters the level cannot feed (its rabbits are weakened). No stairs down:
// a bare hole reached only through the low room and a narrow passage, and the workshop's hatch.
//
// The strong draught comes in at the white field's nostril (6, 4) and goes through the strong water,
// the empty lake and the rift, out at the thirsty sand's nostril (0, 2): the tendency makes it strong.
// The low room's dead air and the empty lake's marsh air under its crust are the room kinds' own
// (environment). Every room's sense page takes its kind's colour; its four lines are Roy's slots.
//
// Wave B's things, placed in the second pass: the books (the pamphlet the vital force and the second
// book of prayer in the house of dream, the pamphlet the secret taste in the workshop's chest), the
// plants (desert herb on the sand and on the salt, illioris and lunaria at the hanged ox's pasture).
// The Guide, which can reach this level, is the lords': its crossing is the foot of the stairs in
// the strong water (CONFIG.lords.crossings), and it carries this level's loose battery (6 charges)
// and its rope (fair) among its goods. The salt of the white field by the handful is matter's
// ground (part 04, 3.2), not a placement: its handfuls have no salt crust yet.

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
      put: [
        // the warren: three rabbits, weakened (there is little for them here), its mouths in three
        // corners; the landing (3, 3) stays clear
        { animal: 'rabbit', count: 3, at: [1, 1], mouths: [[1, 1], [5, 1], [1, 5]], vigour: -1 },
        { small: 'fleas', at: [1, 1], n: 2 },
        // a dance spider's hole, its last level
        { small: 'danceSpiders', at: [5, 5], n: 1 },
        // desert herb, light yellow, heavy: thrown into the strong water it lowers it a step
        { plant: 'desertHerb', at: [2, 2] },
        // buried in the sand, three still turns a square to find
        { thing: 'dynamite', at: [2, 4], hidden: true },
        { thing: 'arrows', at: [4, 4], count: 6, hidden: true },
      ],
    },
    // [1,0] the low room: dead air (its kind's), the light blue bow on the lowest square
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
      put: [
        { thing: 'lightBlueBow', at: [3, 3] },
        // the warning, in plain sight: a bird the air killed
        { corpse: 'bird', at: [2, 2], age: 20 },
        // small dead things on the floor, found by feeling for them where they lie (the dead air's
        // signs, not elements: the merge of the levels puts them back)
        { thing: 'beetles', at: [4, 4], dead: true, hidden: true },
        { thing: 'poorMoths', at: [1, 4], dead: true, hidden: true },
      ],
    },
    // [2,0] the hole · way down: bare hole `(3,3)` to level 8's floor of bones (the level's cache)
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
      put: [
        // the beast of the face in its den, and the glutton that eats what it kills; the glutton goes
        // out by the narrow passage after food, over the level
        { animal: 'beastOfFace', at: [5, 5] },
        { animal: 'glutton', at: [1, 5], roam: ['ne', 'n', 'c', 'w', 'nw', 's', 'se'] },
        { small: 'fleas', at: [1, 5], n: 2 },
        // the armoury of one who came before, round the remains at (2, 2) and (3, 2): a step worse
        // than it came
        { thing: 'crowbar', at: [4, 1], ruin: 1 },
        { thing: 'longSword', at: [4, 2], ruin: 1 },
        { thing: 'steelShield', at: [1, 3], ruin: 1 },
        { thing: 'gauntlets', at: [2, 3], ruin: 1 },
        { thing: 'boots', at: [4, 3], ruin: 2 },
        { thing: 'wineBottle', at: [1, 2] },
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
      put: [
        // the rift breathes fume, four puffs every sixty turns: cross between breaths, or stop it
        { rift: [0, 3], air: 'fume', breath: 4, every: 60 },
        // the hanged ox at its pasture, its head hanging; spared the fume
        { animal: 'hangedOx', at: [4, 4] },
        { small: 'fleas', at: [4, 4], n: 2 },
        // the rag that stops the rift
        { thing: 'rag', at: [1, 1] },
        // the potent plants of the fume, the ox's pasture: illioris beside its den, lunaria by the
        // west wall
        { plant: 'illioris', at: [5, 5] },
        { plant: 'lunaria', at: [1, 5] },
      ],
    },
    // [1,1] the empty lake: the level's pause, a dry basin of cracked mud over marsh air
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
      put: [
        // the draught goes on west, to the rift, not north
        { draught: 'w' },
      ],
    },
    // [2,1] the house of dream · dead end: a bed you earn the way into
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
      put: [
        // the door from the hole is locked: its key lies in the strong water; a crowbar forces it
        { lock: [3, 0], key: 'dreamDoor7' },
        // the closet: the pamphlet the vital force, a vest, a candle, matches, lamp oil, a pouch
        { thing: 'pamphletVitalForce', in: [5, 2] },
        { thing: 'vest', in: [5, 2] },
        { thing: 'candle', in: [5, 2] },
        { thing: 'matches', in: [5, 2] },
        { thing: 'lampOil', in: [5, 2] },
        { thing: 'pouch', in: [5, 2] },
        // the chest: the second book of prayer (the constant knot, the house of return, the dream of
        // health; degree 1), the jar of honey (2 meals), a throwing knife, a whetstone
        { thing: 'secondPrayerBook', in: [4, 4] },
        { thing: 'jarOfHoney', in: [4, 4] },
        { thing: 'throwingKnife', in: [4, 4] },
        { thing: 'whetstone', in: [4, 4] },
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
      put: [
        // the squeezer has no battery; the hatch is shut. The chest: the pamphlet the secret taste,
        // a canister, a flask, two vials, a jar, work gloves, a bag of salt
        { thing: 'pamphletSecretTaste', in: [5, 2] },
        { thing: 'canister', in: [5, 2] },
        { thing: 'flask', in: [5, 2] },
        { thing: 'vial', in: [5, 2] },
        { thing: 'vial', in: [5, 2] },
        { thing: 'jar', in: [5, 2] },
        { thing: 'workGloves', in: [5, 2] },
        { thing: 'salt', in: [5, 2] },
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
      put: [
        // thin fume over the pool
        { gas: 'fume', puffs: 1 },
        // the key to the house of dream, on the bottom of the water that eats (a key does not wear)
        { thing: 'steelKey', at: [3, 2], opens: 'dreamDoor7' },
        // level 7's wooden ladder: stood at the workshop's hatch, the way back up from level 8
        { thing: 'woodenLadder', at: [1, 5] },
        { thing: 'bucket', at: [5, 5] },
      ],
    },
    // [2,2] the white field: salt, a plain crystal, the little king, the thirst serpents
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
      put: [
        { fx: [2, 2], size: 'plain' },
        // desert herb in the far corner of the salt
        { plant: 'desertHerb', at: [1, 1] },
        // the little king at its den, the ground dead round it
        { animal: 'littleKing', at: [4, 4] },
        // the thirst serpents, a pair, hidden at the far corners
        { animal: 'thirstSerpent', at: [[1, 5], [5, 1]] },
      ],
    },
  },
};
