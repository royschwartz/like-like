// The daily life system's numbers (CONFIG.life): the three speeds, stocks and how they come back, a
// level's health, food and how it keeps, meat and carcasses, eating, searching, what arises from
// what, the hive and the ant heap, spoiled homes, tracks and the standing dangers. The day of each
// kind of animal is in its row of KINDS.creatures (sys/animals/kinds.js); the golden toad's numbers
// moved there from here in F2. Every number is part 05's, part 04's or part 07's guess (their `~`),
// or Claude's where they give none: provisional.

export default {
  // The three speeds (part 05 rule 3): a turn, a beat of 10 turns, a day of 250. They run only on
  // the level you are on, on its own count of turns (rule 47); a sleep's hundred turns count too.
  beat: 10,
  day: 250,

  // Stocks as a rule, by kind (part 05 rules 1 and 16, table 3.4; part 04 3.1): what a level file
  // leaves out. on: the ground it lives under (terrain keys; 'grass' is any grass, 'purple' the
  // purplish grass); holds: helpings its patch holds; every: turns a helping takes to come back
  // while the level is healthy; empty: turns before one comes back from nothing (rule 17: most
  // after a day, worms after 60 as built); spreads: a crawling stock that seeds the next room
  // (rule 18). The worms are the built ones: 4, one back in 60.
  stocks: {
    worms: { on: ['purple', 'ash'], holds: 4, every: 60, empty: 60, spreads: true },
    leeches: { on: ['shallowWater', 'deepWater', 'foulWater', 'mud', 'reeds'], holds: 4, every: 100, spreads: false },
    mosquitoes: { on: ['shallowWater', 'deepWater', 'mud', 'reeds'], holds: 4, every: 60, spreads: false },
    fleas: { on: ['bed', 'den'], holds: 4, every: 100, spreads: false },
    flies: { on: ['carcass'], holds: 4, every: 30, spreads: false },
    beetles: { on: ['bones', 'carcass'], holds: 4, every: 100, spreads: false },
    ants: { on: ['antHeap'], holds: 8, every: 50, spreads: false },
    scorpions: { on: ['sand', 'scree', 'bareRock', 'rubble'], holds: 2, every: 300, spreads: false },
    livingSparks: { on: ['fire', 'embers'], holds: 3, every: 100, spreads: false },
    eels: { on: ['shallowWater', 'deepWater'], holds: 2, every: 250, spreads: false },
    fish: { on: ['shallowWater', 'deepWater', 'runningWater'], holds: 3, every: 250, spreads: false },
    lanternWorms: { on: ['grass', 'moss', 'gardenPlants'], holds: 3, every: 100, spreads: true },
    amorousBeetles: { on: ['gardenPlants'], holds: 2, every: 200, spreads: false },
    leafWorms: { on: ['gardenPlants', 'roots'], holds: 3, every: 150, spreads: true },
    cicadas: { on: ['grass', 'gardenPlants', 'hotGround'], holds: 2, every: 300, spreads: false },
    ephemeralFlies: { on: ['shallowWater', 'deepWater', 'runningWater'], holds: 3, every: 300, spreads: false },
    nakedSnails: { on: ['moss', 'mud', 'roots', 'reeds'], holds: 3, every: 150, spreads: true },
    poorMoths: { on: ['closet', 'chest'], holds: 2, every: 200, spreads: false },
    treeWorms: { on: ['roots', 'treeTrunk'], holds: 2, every: 200, spreads: false },
    // not on a passage: they spread to every room through its doorways (review fixes)
    hangedSpiders: { on: ['roots', 'web'], holds: 1, every: 300, spreads: true },
    danceSpiders: { on: ['sand', 'saltCrust', 'hotGround'], holds: 1, every: 600, spreads: false },
    circleWorms: { on: ['under', 'rubble', 'floor'], holds: 2, every: 200, spreads: false },
    roundFish: { on: ['deepWater', 'foulWater'], holds: 2, every: 400, spreads: false },
    constantFish: { on: ['runningWater', 'deepWater'], holds: 2, every: 600, spreads: false },
    coldWorms: { on: ['ash', 'embers', 'hotGround'], holds: 2, every: 600, spreads: false },
    smallLions: { on: ['sand', 'floor'], holds: 1, every: 600, spreads: false },
    lovers: { on: ['crystal', 'crystalWall'], holds: 3, every: 300, spreads: false },
    honey: { on: ['hive'], holds: 8, every: 60, spreads: false },
  },
  // A stock left out of this table comes back as this.
  stockRule: { on: [], holds: 1, every: 60, spreads: false },

  // Grass (December 3: "toad may eat grass which doesn't grow back, or grows back very slowly").
  // back: one eaten square is grass again every this many turns, beside grass that is left, while
  // the level is healthy; 0, and none ever does. fromNothing: a room's grass eaten to its last
  // square comes back from the edge of the bare patch a square in this many, on a healthy level
  // only (part 05 rule 17); 0, never. lastSquares: what a grazer that is not starved leaves of a
  // patch (rule 19).
  grass: { back: 400, fromNothing: 1600, lastSquares: 2 },

  // Spreading (part 05 rule 18): once a day on a healthy level, a crawling stock at half what its
  // patch holds or more puts a helping into a fit room next door with none of it, this often.
  spread: { chance: 1 / 3, atLeast: 0.5 },

  // A level's health (part 05 rule 86): healthy while at least this share of its whole lives on it
  // and no living lord sleeps on it.
  healthy: 0.5,

  // Digging for worms takes this many turns (built).
  digTurns: 3,

  // The meat on a corpse, in meals, by the animal's size (part 05; the join's section 5): small 1,
  // medium 3 (the golden toad), large 8; a quarter less or more for each step of its vigour (rule
  // 55). Eaten as the belly has room (part 08 D5); it gives no hp (Roy, December 6: "eating only
  // relieves hunger").
  meat: { small: 1, medium: 3, large: 8 },
  vigourMeat: 0.25,

  // How food keeps (part 05 rules 55 and 56, table 3.6; part 07 table K): turns of age at which a
  // food of each sort goes stale, then rotten or spoiled, and for meat, gone. Meat that is gone
  // leaves a helping of worms for each meal that was left, and bones. Never: it keeps for good.
  spoil: {
    meat: { stale: 150, rotten: 300, gone: 600 },
    slow: { stale: 900, rotten: 1800 },
    fast: { stale: 300, rotten: 600 },
    milk: { stale: 150, rotten: 300 },
    egg: { stale: 600, rotten: 1200 },
  },
  // How fast food ages where it is (rule 56): a running refrigerator, ice and honey stop it; salt
  // and smoke make it a quarter as fast, cooking half; flies in the room twice as fast.
  keep: { fridge: 0, ice: 0, honey: 0, salt: 0.25, smoke: 0.25, cooked: 0.5, flies: 2 },
  // Meat is smoked after this many turns within two squares of a fire; meat lying on worm ground is
  // gone into the worms after this many (rule 56).
  smokeTurns: 100,
  wormGround: 20,
  // A refrigerator with charge draws this much a day, counted on its level's own turns, only while
  // you are on its level (part 05 rule 54, part 07 rule 45).
  fridgeDraw: 1,

  // Eating (part 05 rule 55, part 08 D5): a meal of carried food takes `meal` turns, and a smaller
  // food its share, at least one; a meal at a carcass `carcass` turns (torn at, or cut and eaten).
  // A sitting is at most `sitting` meals: bread is two sittings. What you eat goes in at the end;
  // something awake coming into sight stops you, and nothing is eaten.
  eat: { meal: 5, carcass: 10, sitting: 1 },
  // Cutting meat from a carcass with a blade: a piece (a meal) in this many turns (rule 55).
  cut: 5,
  // Cooking (rule 56): this many turns at a fire, and a stale piece eats as fresh.
  cook: 3,
  // What part 08's D7 does with stale and rotten food: a surfeit one time in `staleSurfeit` for
  // stale; rotten, half its meals, always a surfeit, its taint doubled, and the flux one time in
  // `rottenFlux`. The lines are the body's; one it has not made yet does nothing.
  stale: { surfeit: 1 / 3 },
  rotten: { meals: 0.5, taint: 2, flux: 1 / 4 },
  // How long a surfeit and the flux last, if the body has them (part 08 3.5: queasy 200, flux 600).
  surfeitFor: 200,
  fluxFor: 600,
  // Ready-made food leaves the least of anything (join ruling 12): half a slight weight a meal,
  // spread a third to each seat, as white is.
  readyTaint: { color: 'white', weight: 0.5 },
  // What a blade is, for cutting meat and opening a can (part 07: "the rest need a blade").
  blades: ['dagger', 'sword', 'knife', 'machete', 'axe', 'hatchet', 'sickle', 'throwingKnife', 'longSword', 'redAxe', 'lightGreenSickle'],

  // Carcasses (part 05 rule 5 and table 3.5): at most this many lie on a level, the oldest turning
  // to bones when another falls; flies come to one in the open after `flies` turns of its age.
  carcasses: 12,
  flies: 100,

  // Searching (part 04 rule 25): turns each search takes. The built dig is `digTurns`.
  search: {
    searchGrass: 2, turnStone: 2, lookInWater: 2, searchWood: 2, searchCorners: 2, searchClothes: 2,
    digGround: 3,
  },

  // A helping of a small thing let loose (part 04 rule 29): on ground fit for its kind it goes back
  // into a stock after `settle` turns, founding one if there is none; on any other it is gone after
  // `gone` turns.
  loose: { settle: 200, gone: 20 },

  // What arises from what (part 05 table 3.5), in turns. Each is checked on the beat.
  // A carcass left whole: beetles, a stock of 4. A grazer's carcass killed without blood: a hive, 8
  // helpings of honey in all. A hunter's carcass left whole: a hornets nest. Still water standing a
  // day: mosquitoes come, then 1 in 60. Ash a day after a fire: worms, a stock of 2. A carcass a day
  // in still water: leeches. Worms a day in still water: an eel for every 4 helpings (at least 1).
  // A fire 100 turns old: living sparks.
  arise: { beetles: 320, hive: 320, nest: 320, stillWater: 250, ash: 250, leeches: 250, eels: 250, sparks: 100 },

  // The hive (part 05 3.4): 8 helpings of honey in all, one back in 60 turns with flowers in the
  // room or the next, a quarter as fast without. Taken with no smoke (no lit torch in your hand, no
  // fire in the room), the bees sting the hand that takes it: 1 hp.
  hive: { total: 8, every: 60, noFlowers: 4, sting: 1 },
  // The ant heap (3.4): every `every` turns the ants carry off a helping of food left on the ground
  // in its room or the next; dug, it gives back `back` of what they took.
  ants: { every: 20, back: 0.25, dig: 3 },
  // The hornets' nest (3.4): its hornets are a stock of the creatures' small things on its square,
  // `helpings` of them, which sting what comes within one square unless smoke keeps them off (their
  // chance and sting are the creatures' row, KINDS.small.hornets: one owner since the polish of the
  // log); and a fright.
  hornets: { helpings: 6, fright: 0.15 },

  // Standing dangers (part 05 table 3.4), each turn in their room: a mosquito bites `bite` of the
  // turns, and one bite in `ague` gives the ague; a leech fastens `fasten` of the turns you stand
  // in its water (half with your legs covered), three at most, holding `holds` turns; fleas pass to
  // whoever sleeps where they are. Fire in your hand or in the room keeps the fliers off.
  mosquitoes: { bite: 0.1, ague: 0.1 },
  leeches: { fasten: 1 / 6, most: 3, holds: 150 },

  // Spoiled homes (part 05 rules 26 to 29): judged on the beat for alarms (flood, gas, fire) and on
  // the day for the slow ones. Crowded: over the room's points for a whole day. Eaten out: two days
  // at its lowest vigour. Fouled: more than `rot` helpings of rot in the room, or a hornets' nest.
  // An animal goes to a fit room within `near` passages first. It does not take a way you took in
  // the last `yourWay` turns.
  spoiled: { eatenOut: 2, crowded: 1, rot: 8, near: 3, yourWay: 50, staysOnLevel: ['goldenToad'] },

  // Tracks (part 05 rules 33 and 34): each passage keeps its last `keep` passers. Ages: fresh, then
  // recent, then old, then gone, in turns; half as long on tile, twice as long when bloody. A body
  // of perception under `read` makes out only "tracks", and only their age.
  tracks: { keep: 3, fresh: 50, recent: 250, old: 1000, read: 10 },

  // Ready-made food by band (part 05 rule 53; the join's section 5): meals in each band, and the
  // least on each of its levels. For the level agents, and the test that checks a level's food.
  readyMade: {
    upper: { levels: [1, 2, 3], meals: 11, least: 3 },
    middle: { levels: [4, 5, 6, 7], meals: 11, least: 2 },
    deep: { levels: [8, 9, 10], meals: 2, least: 0 },
    domain: { levels: [11, 12], meals: 0, least: 0 },
  },
};
