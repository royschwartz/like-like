// The daily life system's words (TEXT.life): corpses and meat, food and its keeping, the grass and
// the ground you inspect, digging and searching for small things, the hive, the nest and the ant
// heap, tracks, and the log's lines for eating and for the standing dangers.
//
// Marked as the rest of the game's words are: HIS, his words; PLAIN, a plain stand-in for a
// mechanic (a name, a one-word state, a control, a readout), his to change; [...], an empty slot,
// his to write, which a page leaves off. CLAUDE'S: a generic item's description, following his
// (design principle 18: "a nondescript short blade. fits a holster"), as he allowed on December 3.

export default {
  // HIS: corpse.
  corpse: 'corpse',
  // PLAIN, part 05's stand-in (3.8: "toad corpse, fresh, dirt"): a corpse of a kind, by the
  // animal's name; and what is left of one once its meat has rotted away (3.8: "bones, dirt").
  corpseOf: (name) => `${name} corpse`,
  bones: 'bones',

  // PLAIN, part 05's words (rule 55, 3.8): how far food has gone, on its page and in a corpse's
  // line ("the three words work as good, fair and poor do for a weapon"); spoiled, of ready-made
  // food past its time (table 3.6); frozen, a carcass kept in the ice. Cooked and salted, of a
  // piece of meat kept so (rule 56).
  state: { fresh: 'fresh', stale: 'stale', rotten: 'rotten', spoiled: 'spoiled', frozen: 'frozen' },
  kept: { cooked: 'cooked', salted: 'salted', smoked: 'smoked', honeyed: 'kept in honey', charred: 'charred' },
  // HIS (December 3), how far gone a thing is, after what it is ("half-gone", "almost used up"):
  // food eaten in more than one sitting.
  left: { half: 'half-gone', low: 'almost used up' },
  // PLAIN: a can that needs a blade to open, after what it is.
  sealed: 'sealed',

  // The food the game has (part 07 table K, part 05 table 3.6), as rows of KINDS.items (life's,
  // ARCHITECTURE.md 6.2 rule 1). Their names, PLAIN, part 07's ordinary names; and what each is,
  // CLAUDE'S where part 07 gives none, part 07's own stand-ins otherwise. food.js gives them to the
  // items system's words (TEXT.items.thing and slot) under the same keys, where every item's are.
  food: {
    thing: {
      canOfBeans: 'can of beans', canOfFish: 'can of fish', crackers: 'crackers', chocolate: 'chocolate',
      jarOfHoney: 'jar of honey', driedMeat: 'dried meat', soda: 'soda', bread: 'bread', cheese: 'cheese',
      sandwich: 'sandwich', leftovers: 'leftovers', milk: 'milk',
      meat: 'meat', egg: 'egg', honey: 'honey', fish: 'fish', eel: 'eel', pulp: 'pulp',
    },
    slot: {
      canOfBeans: 'a steel can, a paper label',
      canOfFish: 'a flat can. a key on the lid',
      crackers: 'a paper box, sealed',
      chocolate: 'a bar in foil',
      jarOfHoney: 'glass, a screw lid',
      driedMeat: 'dark strips, hard',
      soda: 'a can, unopened',
      bread: 'a round loaf',
      cheese: 'a wedge in wax',
      sandwich: 'two slices, wrapped in paper',
      leftovers: 'a plastic tub, a lid',
      milk: 'a paper carton',
      meat: 'a piece cut from a carcass',
      egg: 'a small egg, whole',
      honey: 'a handful of comb, dripping',
      fish: 'a small fish, gutted',
      eel: 'long and slick',
      pulp: 'dark, wet dregs',
    },
  },

  // HIS. Inspecting the grass you stand in, by its kind (November 20). The first room's grass
  // glows; the toad's room's is purple-green, with worms underneath. "gained" comes with the
  // first time only, and from then on you can dig for worms.
  inspect: {
    glowing: 'it looks like regular grass, except it is glowing',
    purple: {
      struggles: 'the ground struggles gently beneath your hand',
      gained: 'gained new ability: dig for worms',
      // [...]: the same ground with no worms left in it, dug out or eaten (December 2).
      still: '[the ground, no worms in it]',
      // [...]: the same, on a level gone barren, where nothing comes back (part 05 rule 85, 3.9:
      // it has to say that nothing is coming back, not only that nothing is there).
      barren: '[the ground has gone still: worm ground]',
    },
    // [...]: what inspecting a kind of ground tells you the first time, when something lives in
    // it (part 04 rule 25: "its line is a slot, as the built purple grass's is"), by the search it
    // teaches. His to write.
    ground: {
      digGround: '[something moves under the ground]',
      searchGrass: '[something lives in the grass]',
      turnStone: '[something lives under the stones]',
      lookInWater: '[something moves in the water]',
      searchWood: '[something ticks in the wood]',
      searchCorners: '[something hangs in the corners]',
      searchClothes: '[something lives in the cloth]',
    },
    // PLAIN, following his "gained new ability: dig for worms": a search learned.
    gained: (name) => `gained new ability: ${name}`,
  },

  // PLAIN, part 04's stand-in words (rule 25): the searches, things to do on the row, once
  // inspecting such ground has shown you something lives in it.
  search: {
    digGround: 'dig',
    searchGrass: 'search the grass',
    turnStone: 'turn a stone',
    lookInWater: 'look into the water',
    searchWood: 'search the wood',
    searchCorners: 'search the corners',
    searchClothes: 'search the clothes',
  },

  // PLAIN. Choices on a food's page and the corpse's menu (part 05 3.8: "> cut meat", "> take
  // honey"; the join's ruling 47: one name, cut meat). Eat is the menu's, his (TEXT.menu.eat).
  choice: {
    cutMeat: 'cut meat',
    cook: 'cook',
    keepInHoney: 'keep in honey',
    takeHoney: 'take honey',
    digHeap: 'dig the heap',
  },

  // PLAIN, part 05's stand-ins (3.4, 3.9): the fixtures small things make, their pages' titles and
  // what holding on one says ("hive, humming").
  fixture: { hive: 'hive', nest: 'nest', antHeap: 'ant heap' },
  humming: 'humming',

  // PLAIN, part 05's stand-ins (rule 34): what holding on a passage says of who went through it
  // ("toad tracks, fresh, dirt"; "tracks, old, dirt"; "bloody tracks, fresh, dirt"). `of` is the
  // passer's name; yours are "your tracks".
  tracks: {
    word: 'tracks',
    of: (name) => `${name} tracks`,
    yours: 'your tracks',
    bloody: (word) => `bloody ${word}`,
    age: { fresh: 'fresh', recent: 'recent', old: 'old' },
  },

  // Lines in the log. [...]: his to write. PLAIN: a mechanic's stand-in, his to change.
  log: {
    // eating a corpse
    eat: '[you eat the corpse]',
    // eating a thing you carry, by its name
    eatFood: (name) => `[you eat the ${name}]`,
    // something came into sight while you ate: nothing eaten
    eatStopped: '[you stop eating]',
    // a can with no tab and no blade to open it: PLAIN stand-in
    needBlade: 'you need a blade',
    // cutting meat from a carcass, and cooking a piece
    cutMeat: '[you cut meat]',
    cutStopped: '[you stop cutting]',
    cook: '[you cook the meat]',
    keptInHoney: '[you keep the meat in honey]',
    // part 05 3.9: once at stale, once at rotten
    turned: '[the meat you carry has turned]',
    // digging
    dig: '[you dig]',
    digFound: '[you find worms]',
    // digging where the ground has none left (December 2)
    digNothing: '[you find no worms]',
    digStopped: '[you stop digging]',
    // searching: what you found, by its name; nothing; stopped
    search: '[you search]',
    found: (name) => `[you find ${name}]`,
    foundNothing: '[you find nothing]',
    searchStopped: '[you stop searching]',
    // a search that finds nothing on a barren level (part 05 rule 85, 3.9): the ground gone still
    stillGround: '[the ground has gone still]',
    // the hive: taking honey; the bees sting with no smoke
    takeHoney: '[you take honey]',
    beesSting: '[bees sting you]',
    noHoney: '[the hive has no honey now]',
    // the ant heap dug
    digHeap: '[you dig the heap]',
    // the standing dangers (part 05 3.9)
    hornetsSting: '[hornets sting you]',
    mosquito: '[a mosquito bites you]',
    leechOn: '[a leech fastens on you]',
    leechOff: '[a leech lets go, full]',
    itch: '[you itch]',
  },
};
