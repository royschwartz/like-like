// Level 5, the lake of fire: spec/opus-levels.md section 3 (the structure and the economy) as
// spec/opus-fill/level-05.md calibrates it (who lives where, what lies where). Fire as tool and
// danger: a lake that burns for ever, embers under ash, a wall of fire across the way to the stairs
// crossed wet from the bath next door, a keeper you can pay, and voices that are not voices.
// Lanterns only in the three built rooms; the draught comes in at the hole room's nostril and
// leaves by the lake's.
//
// Animals (10 of 5 kinds, whole 18): the great beast asleep before the stairs and the hole, the two
// beasts of the voice and the pair of sleep serpents in the bath, the useless bull on the ash, a
// cluster of 4 bats in the tower. Economy: bread (2 meals) in the kitchen's refrigerator on a
// battery of 2; the squeezer's battery of 3; the good rope in the workshop's locked chest, its key on
// the bath's bottom; the wooden ladder; the flesh mace in the bath's hot end; the bed (fleas);
// crystals plain and small (4 love). Magic's: the pamphlet "the small fortune" in the bed's closet,
// the first book of vital magic in the kitchen's chest. Part 04's: the fire stone in the hidden
// fire's rubble, the lion herb and the perpetual stone on the lake's warm rock. The Guide's crossing
// is the hole's edge, beside the sleeping great beast (lords).

export default {
  depth: 5,
  tendency: ['lakeOfFire'],
  rooms: {
    // [0,0] the hidden fire · arrival: level 4's slope comes down to `(3,3)`. What lies under ash:
    // the embers, the cold worms that put them out, the living sparks, and the slope up.
    nw: {
      kind: 'hiddenFire',
      map: [
        '#######',
        "#'e''e#",
        "#''e''#",
        "#'e/,'+", // the slope's foot, rubble beside it
        "#e'''e#",
        "#''e''#",
        '###+###',
      ],
      put: [
        // cold worms (2) in the ash of the corner: they crawl to a fire, a square in 5 turns, and
        // put out each burning square they come to (part 04, record 60: they need a square)
        { small: 'coldWorms', at: [1, 5], n: 2 },
        { stock: 'livingSparks', on: ['embers'], now: 3 },
        // still; thin smoke
        { gas: 'smoke', puffs: 1 },
        // the fire stone in the rubble beside the slope's foot: felt for
        { thing: 'fireStone', at: [4, 3], hidden: true },
      ],
    },
    // [1,0] the workshop · dead end · way down: the hatch `(3,2)` to level 6's lake. The squeezer, the
    // hatch, the locked chest; a torch inside the door from the embers.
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
      put: [
        { fx: [2, 1], battery: { charges: 3 } },
        // the chest is locked: its key lies on the bath's bottom (a crowbar opens it too)
        { lock: [4, 1], key: 'workshopChest5' },
        { thing: 'rope', in: [4, 1] },
        { thing: 'safetyLamp', in: [4, 1] },
        { thing: 'canister', in: [4, 1] },
        { thing: 'flask', in: [4, 1] },
        { thing: 'vial', in: [4, 1] },
        { thing: 'vial', in: [4, 1] },
        { thing: 'tape', in: [4, 1] },
        { thing: 'clothMask', in: [4, 1] },
        { thing: 'torch', at: [1, 3], ruin: 1 },
      ],
    },
    // [2,0] the tower · stairs down `(4,0)` to level 6 `[2,0]`. The one way in is through the wall
    // of fire. Bats hanging; a fighter's remains at the stairs it never went down.
    ne: {
      kind: 'tower',
      map: [
        '####>##',
        '#*....#', // the plain crystal
        '#.....#',
        '#.....#',
        '#;....#',
        '#.....#',
        '###F###', // the wall of fire, fed by the rift in the hole room
      ],
      put: [
        { fx: [1, 1], size: 'plain' },
        // a cluster of 4 bats, each holding the next
        { animal: 'bats', count: 4, at: [5, 1] },
        { corpse: null, at: [1, 4], bones: true },
        { thing: 'mace', at: [2, 4], ruin: 1 },
        { thing: 'crowbar', at: [1, 5], ruin: 1 },
        { thing: 'brassKnuckles', at: [1, 3], ruin: 1 },
        { thing: 'woodenLadder', at: [5, 5] },
      ],
    },
    // [0,1] the field of ashes · arrival: the abyss above lands on `(2..4, 2..4)`. Ash that grows
    // back fourfold; the bull whose fire is yours to aim; one the fire caught.
    w: {
      kind: 'fieldOfAshes',
      map: [
        '###+###',
        "#'z\"'\"#",
        "#'''''#",
        "#'''''+",
        "#;''''#", // (1,4): burnt remains (calibration), off the nine squares under the abyss
        "#z\"'*'#", // the small crystal
        '###r###',
      ],
      put: [
        { fx: [4, 5], size: 'small' },
        // the useless bull sleeps here and grazes the new grass
        { animal: 'uselessBull', at: [1, 2] },
        { thing: 'shovel', at: [5, 2] },
        { corpse: null, at: [1, 4], bones: true, burnt: true },
        { thing: 'snare', at: [1, 3], ruin: 1 },
        { thing: 'jacket', at: [1, 4], ruin: 1 },
        { thing: 'leatherArmour', at: [2, 5], ruin: 2 },
        { thing: 'bottle', at: [1, 5] },
      ],
    },
    // [1,1] the bath: get wet here and cross the wall of fire once unburnt. A warm pool with a hot
    // end that scalds; voices out of the steam.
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
      put: [
        { hotEnd: [4, 4] },
        // the pair of sleep serpents, hidden on the warm ground
        { animal: 'sleepSerpent', at: [[1, 1], [5, 5]] },
        // the beasts of the voice: their dug hole in the warm ground; they range the level after
        // carcasses, calling from the rooms beside the bath
        { animal: 'beastOfVoice', count: 2, at: [5, 1], roam: ['c', 'w', 'e', 's'] },
        { small: 'fleas', at: [5, 1], n: 2 },
        // on the bottom: the flesh mace in the hot end, the key to the workshop's chest
        { thing: 'fleshMace', at: [4, 4] },
        { thing: 'steelKey', at: [2, 2], opens: 'workshopChest5' },
        // a bucket: filled here, it puts out a square of fire
        { thing: 'bucket', at: [1, 5] },
      ],
    },
    // [2,1] the hole · way down: bare hole `(3,3)` to level 6's garden. The keeper's room: the hole,
    // the sleeper across it, the wall of fire and the rag for its rift.
    e: {
      kind: 'hole',
      map: [
        '###F###',
        '#.....#',
        '#.....#',
        '+..O..)', // the draught comes in at the nostril
        '#.....#',
        '#;...;#', // bones of its meals
        '###d###',
      ],
      put: [
        // the Guide's crossing on this level (opus-levels 3.13): the edge of the hole, beside the
        // sleeping great beast; never north of the hole (its sign would rise over it) nor west
        // (where you come up a rope)
        { 'lords.place': 'impersonalGuide', at: [4, 4] },
        { 'lords.place': 'impersonalGuide', at: [2, 4] },
        { 'lords.place': 'impersonalGuide', at: [4, 3] },
        { 'lords.place': 'impersonalGuide', at: [4, 2] },
        { 'lords.place': 'impersonalGuide', at: [2, 2] },
        // the rift beside the north passage feeds the wall of fire; a rag stuffed in stops it
        { rift: [2, 0], air: 'marshAir', feeds: 'n' },
        // the great beast, a deep sleeper, keeper of the stairs and the hole
        { animal: 'greatBeast', at: [3, 5] },
        { small: 'fleas', at: [3, 5], n: 2 },
        { thing: 'rag', at: [5, 1] },
      ],
    },
    // [0,2] the lake of fire · arrival: level 4's rope hole lands at `(2,2)`, the rope hanging there.
    // A fire that is never put out, the rope and the rubble as the ways out.
    sw: {
      kind: 'lakeOfFire',
      map: [
        '###r###',
        '#ooooo#',
        '#ooooo#',
        '#oooFF#',
        ')ooFFF#', // the lake's smoke leaves by its own nostril
        '#oFFFF#',
        '#######',
      ],
      put: [
        // living sparks in the lake's flame
        { stock: 'livingSparks', on: ['fire'], now: 3 },
        // burnt remains: one who landed and walked the wrong way
        { corpse: null, at: [1, 2], bones: true, burnt: true },
        { thing: 'wineBottle', at: [2, 1] },
        { thing: 'axe', at: [1, 3], ruin: 2 },
        { thing: 'sword', at: [2, 3], ruin: 1 },
        // on the warm rock: lion herb in the corner, the perpetual stone by the north wall
        { plant: 'lionHerb', at: [1, 1] },
        { thing: 'perpetualStone', at: [5, 1] },
      ],
    },
    // [1,2] the kitchen · dead end. Two days of cold left: eat it here, or take the battery.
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
      put: [
        // the refrigerator, running low on a battery of 2: bread, 2 meals that spoil slowly
        { fx: [1, 2], battery: { charges: 2 } },
        { thing: 'bread', in: [1, 2] },
        // the chest: the first book of vital magic (the animal step, the long breath, the stable
        // bone) first, then a pot, a jar, a vial, a candle, a plastic bag, a pouch
        { thing: 'firstVitalBook', in: [5, 2] },
        { thing: 'pot', in: [5, 2] },
        { thing: 'jar', in: [5, 2] },
        { thing: 'vial', in: [5, 2] },
        { thing: 'candle', in: [5, 2] },
        { thing: 'plasticBag', in: [5, 2] },
        { thing: 'pouch', in: [5, 2] },
      ],
    },
    // [2,2] the house of dream · dead end. The middle band's first bed, with fleas: search a bed
    // before you sleep in it. The door opens on the great beast's room.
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
      put: [
        // fleas in the bed (the body's, as you sleep), and found by searching it (daily life's)
        { fx: [2, 2], fleas: true },
        { stock: 'fleas', on: ['bed'], now: 4 },
        // the closet: the pamphlet "the small fortune" (prayer: OPHIEL), a backpack, a helmet, a
        // shirt, sneakers, a blanket
        { thing: 'pamphletSmallFortune', in: [4, 2] },
        { thing: 'backpack', in: [4, 2] },
        { thing: 'helmet', in: [4, 2] },
        { thing: 'shirt', in: [4, 2] },
        { thing: 'sneakers', in: [4, 2] },
        { thing: 'blanket', in: [4, 2] },
      ],
    },
  },
};
