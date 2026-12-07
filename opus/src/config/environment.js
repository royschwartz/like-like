// The environment system's numbers (CONFIG.environment): the sense page's colour, and part 01's
// ground, walls, passages, water, gas, fire, light, noise, crystals, dynamite and digging. Every
// number marked `~` in spec/parts/01-environment.md is a guess, kept here as the spec has it;
// where the spec left one open, the choice is Claude's and NOTES.md (Wave A environment) says so.

export default {
  // The colour of a sense page (December 3 and 4). "sensing should also create a screen of
  // different color. rooms project a color which can clue you into things"; then "choose a
  // color for every sense page, or programatically determine it", "you can use jodorowsky's
  // color system". The colours are the eleven of The Way of Tarot (pages 69–73), each with its
  // good face and its bad one. They are names here; the screen has a shade for each.
  //
  // Part 01 rule 72: a room's is worked out when you sense it, from the room as it is then, by the
  // first of these that is true: a lord in it or beside it (its colour, the lords' to give);
  // something hostile awake in it; fire burning in it; a gas thick in it (the gas's colour); an
  // animal in it, asleep or calm; the room kind's own colour; then the built fall-backs below, in
  // their order; else `bare`. What each name tests is PROJECTS in sys/environment/sense.js.
  sense: {
    projects: [
      ['hostile', 'red'], //          an animal in it is hostile: activity, the animal; criminal violence
      ['fire', 'red'], //             fire burning in it (rule 72)
      ['animal', 'deep-yellow'], //   an animal in it, asleep or calm (the golden toad): receptive intelligence; madness
      ['down', 'deep-blue'], //       a way down, stairs or a hole in the floor: open to the earth; tyranny
      ['up', 'light-blue'], //        a way up, stairs or a hole overhead: open to the sky; stillness
      ['grass', 'light-green'], //    plain grass
      ['lantern', 'light-yellow'], // a lantern on its wall: active intelligence, awareness; dryness
    ],
    bare: 'black', //                 none of them, bare rock: the fertile dark, work in the depths
  },

  // ---- water (part 01 rules 23 to 37) -------------------------------------------------------------
  water: {
    // Rule 23: what a room's level makes of each height of square.
    depths: [
      { low: 'dry', floor: 'dry', high: 'dry' }, //               0 dry
      { low: 'shallow', floor: 'dry', high: 'dry' }, //           1 pooled
      { low: 'deep', floor: 'shallow', high: 'dry' }, //          2 awash
      { low: 'deep', floor: 'deep', high: 'shallow' }, //         3 drowned
      { low: 'under', floor: 'under', high: 'under' }, //         4 full
    ],
    stroke: { turns: 2, energy: 1 }, //  rule 26: a stroke in deep water ~
    cold: 2, //                          a stroke in cold water costs this much energy ~ (3.4)
    wet: 60, //                          turns a thing stays wet once soaked ~ (rule 28)
    pockets: 0.5, //                     each stroke, each open pocket loses its live things ~ (rule 28)
    holeTop: 3, //                       a room with an open hole never rises above drowned (rule 31)
    burst: 3, //                         a shut door holds water until the difference is this ~ (rule 30)
    rubbleEvery: 2, //                   rubble lets water through at half the pace: every second beat
    spring: { slow: 200, fast: 50 }, //  a level every so many turns (rule 32) ~
    drain: 50, //                        a drain takes a level every so many turns ~
    mud: 250, //                         ground the water has left is mud for a day (rule 14)
    strong: 5, //                        strong water bites every so many turns ~ (3.4)
    flooded: 2, //                       strokes under water through a flooded passage ~ (rule 27)
    // A room's water level from its picture, where its file gives none: shallow squares only,
    // pooled; any deep, awash (opus-levels: "Water squares are low squares").
  },

  // ---- gas (part 01 rules 38 to 48, table 3.3) ----------------------------------------------------
  gas: {
    most: 8, //                          puffs of one gas a room holds (rule 38)
    thick: 4, //                         4 to 8 puffs is thick
    dose: 4, //                          one dose let go is 4 puffs: thick in one room (rule 47)
    // Rule 45: bad air acts on tiny things at once, on small bodies after ~5 turns, on medium
    // ones (you) after ~10, on large ones after ~20.
    delay: { tiny: 0, small: 5, medium: 10, large: 20 },
    draught: 1, //                       puffs of each level or light gas the draught carries a move
    strong: 2, //                        where the level leans to the empty lake (rule 41)
    // sources, the middle band's (rule 43); 4.2 gives the others by band
    smokePer: 3, //                      1 puff twice a beat for every three squares burning; at least 1
    mire: { every: 30, top: { upper: 3, middle: 6, deep: 8, domain: 8 } },
    low: { every: { upper: 20, middle: 20, deep: 10, domain: 10 }, top: { upper: 3, middle: 6, deep: 8, domain: 8 } },
    rift: { every: 60, puffs: { upper: 2, middle: 4, deep: 6, domain: 6 } },
    sealed: 4, //                        dead air out of a sealed room opened the first time
    hotSteam: 4, //                      a bath's steam: opus-levels has it hide the room, so thick ~
    cough: { thin: 250, thick: 10 }, //  turns breathed before the cough ~
    fume: 10, //                         thick fume is breathed as a plain deep yellow dose every so many turns
    ague: 0.1, //                        thick marsh air: a chance each beat ~
  },

  // ---- fire (part 01 rules 49 to 56, table 3.9) ---------------------------------------------------
  fire: {
    // each fuel: the chance it catches from a burning square beside it each turn, how many turns
    // it burns, what it leaves (a terrain key; null: as it was, bare)
    fuels: {
      straw: { catches: 1, burns: 2, leaves: 'ash' },
      web: { catches: 1, burns: 1, leaves: 'floor' },
      thorns: { catches: 0.75, burns: 6, leaves: 'ash' },
      brambles: { catches: 0.75, burns: 6, leaves: 'ash' },
      thornyWall: { catches: 0.75, burns: 6, leaves: 'wall' },
      grass: { catches: 0.5, burns: 3, leaves: 'ash' },
      reeds: { catches: 0.5, burns: 3, leaves: 'ash', dry: true },
      seedlings: { catches: 0.5, burns: 3, leaves: 'ash' },
      gardenPlants: { catches: 0.5, burns: 3, leaves: 'ash' },
      roots: { catches: 0.25, burns: 10, leaves: 'ash' },
      blackWater: { catches: 1, burns: -1, leaves: 'burningWater' },
    },
    wind: { down: 2, up: 0.5 }, //       downwind doubled, upwind halved (rule 51) ~
    blow: 2, //                          stepping onto a burning square: a burning blow (rule 52)
    beside: 3, //                        standing beside this many burning squares: 1 hp a turn ~
    smother: 2, //                       energy to put out the flames on you, and a turn
    melts: 5, //                         turns beside fire for ice to melt ~ (3.2)
    regrow: 250, //                      a burnt thorny wall's thorns grow back in a day ~ (rule 79)
    thrownLights: 0.5, //                a lit thing thrown onto fuel lights it ~ (rule 50)
    // what lying on a burning square burns: kinds of item, and items by key (part 07's wood,
    // cloth, paper, rope)
    burnsKinds: ['clothing', 'book', 'pack'],
    burnsKeys: ['rope', 'spear', 'torch', 'rag'],
  },

  // ---- light (part 01 rules 19 to 22, table 3.8; the built numbers are CONFIG.light) --------------
  light: {
    fire: 3.5, //                        a burning square ~
    lake: 4.5, //                        burning water ~
    embers: 1, //                        seen only where nothing else lights
    crystal: 1, //                       a crystal's own light
    foolsFire: 1.5, //                   marsh air in the dark, one turn in three ~
    every: 3,
    // how much further any light reaches in a room (rules 70, 80; 3.8): its crystalline walls, a
    // crystal standing in it, salt or ice on its floor. The most is `cap`.
    carry: { crystalWall: 1, crystal: 2, saltIce: 1, cap: 3 },
  },

  // ---- ground (part 01 rules 11 to 14, table 3.2) -------------------------------------------------
  ground: {
    // turns a step onto it takes (a medium body)
    slow: { thorns: 2, brambles: 2, mud: 2, sand: 2, rubble: 2, roots: 2, web: 2, shallowWater: 1 },
    thorns: { in: 0.5, beside: 0.25, wearIn: 0.2, wearBeside: 0.1 }, // rule 12 ~
    brambles: { slight: 'slight', from: 8, deep: 'plain' }, //            a bramble's dose by depth
    mudHeld: 0.1, //                      a medium body is held one step in ten ~
    shards: 0.25, //                      bare feet cut one step in four ~
    embers: 0.25, //                      a shoe wears a step one step in four ~
    warm: 20, //                          turns on ice before cold, on hot ground before hot ~
    regrow: 250, //                       a cleared or charred square grows back in a day ~
  },

  // ---- noise (part 01 rule 57, table 3.10; the join's ruling 40: loudness 2 soft, 3 loud, 4 great)
  noise: { soft: 2, loud: 3, great: 4 },

  // ---- crystals (part 01 rule 70; part 08's breakable things) -----------------------------------
  crystal: {
    hp: { small: 2, plain: 4, great: 8 },
    love: { small: 1, plain: 3, great: 6 },
  },

  // ---- passages (part 01 rule 18, table 3.6) -------------------------------------------------------
  passages: {
    rubble: { turns: 10, energy: 2, pickaxe: 5 }, //  cleared by hand, loudly ~
    bars: 3, //                                        turns to raise them, loudly ~
    door: 1, //                                        turns to open or shut a door
    hatch: 2, //                                       turns to lift a hatch, loudly ~
  },

  // ---- digging (part 01 rule 18) ------------------------------------------------------------------
  dig: {
    winding: 20, cave: 40, thin: 10, energy: 4, //   a pickaxe through a wall between rooms ~
  },

  // ---- the ways (part 01 rules 59 to 66) ----------------------------------------------------------
  ways: {
    slope: { turns: 6, energy: 1 }, //               the slope, down or up, loud
  },

  // ---- dynamite (part 01 rule 81; join 5) ---------------------------------------------------------
  dynamite: {
    fuse: 3, //                          turns from lighting to the blast
    on: 8, //                            a body on its square: grave
    beside: 5, //                        beside it: heavy
    room: 1, //                          the rest of the room
    below: 5, //                         a body under the new hole, struck by the rubble
    dust: 4, //                          puffs of dust it leaves
    dries: 60, //                        turns a wet stick takes to dry
  },

  // ---- temperature (part 01 3.2 and 3.4) ----------------------------------------------------------
  warmth: { hot: 200, cold: 200 }, //   a dose of hot or cold lasts this long ~
};
