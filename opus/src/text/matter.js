// The matter system's words (TEXT.matter): part 04's plants, fungi, stones and special things, the
// essences of the eleven colours, the squeezer, potions, and the record of what you have found out.
//
// Marked as the rest of the game's words are: PLAIN, a plain stand-in for a mechanic (a name, a
// one-word state, a control, a readout), his to change; [...], an empty slot, his to write, which a
// page leaves off and the log shows as it is. The names are part 04's register (its section 7):
// his words from The Way of Tarot, the pool's, and the old books' own names. Every description of
// a thing is a slot: part 04 rule 41, "the few plain words of each thing", are his.

// Three of part 04's names carry a colour (red grass, black cap, red branch); no ordinary thing may
// (the items' rule: a colour is read from the sign, and learned): they take a word of his or the
// pool's in its place, for what each is (fire, dark, blood).
const NAMES = {
  // plants and fungi (3.2)
  glowingGrass: 'glowing grass', purplishGrass: 'purplish grass', redGrass: 'fire grass', fortuneHerb: 'fortune herb',
  solarDrop: 'solar drop', ditimo: 'ditimo', desertHerb: 'desert herb', deadFlower: 'dead flower', lastStem: 'last stem',
  birdFlower: 'bird flower', foolsSeed: "fool's seed", lupana: 'lupana', lunaria: 'lunaria', zinziana: 'zinziana',
  illioris: 'illioris', fullRoot: 'full root', hangedRoot: 'hanged root', lionHerb: 'lion herb', moly: 'moly',
  kingHerb: 'king herb', tedorixe: 'tedorixe', nightEye: 'night eye', starFlower: 'star flower', caspetres: 'caspetres',
  breathMoss: 'breath moss', greenWand: 'green wand', highBranch: 'high branch', luminousCap: 'luminous cap',
  kingCap: 'king cap', falseKing: 'king cap', hiddenFruit: 'hidden fruit', mirrorCap: 'mirror cap', blackCap: 'dark cap',
  // what the grounds give by the handful (3.2)
  straw: 'straw', villi: 'villi', brambleShoots: 'bramble shoots', seedlings: 'seedlings',
  // stones (3.3)
  pebble: 'pebble', moonMilk: 'moon milk', fireStone: 'fire stone', moonStone: 'moon stone', perpetualStone: 'perpetual stone',
  magneticStone: 'magnetic stone', darkStone: 'dark stone', wineStone: 'wine stone', tearStone: 'tear stone',
  nightmareStone: 'nightmare stone', pregnantStone: 'pregnant stone', guardianStone: 'guardian stone', redBranch: 'blood branch',
  toadStone: 'toad stone',
  // special things (3.4)
  cobweb: 'cobweb', thread: 'thread', starDrop: 'star drop', slough: 'slough', crystalShard: 'crystal shard', ash: 'ash',
  // small creatures part 05 keeps as stocks and the creatures had no row for (3.1)
  livingSparks: 'living sparks', amorousBeetles: 'amorous beetles', leafWorms: 'leaf worms', ephemeralFlies: 'ephemeral flies',
  treeWorms: 'tree worms', smallLions: 'small lions', cocoon: 'cocoon',
};

// [...]: what each thing is, in a few plain words (design principle 18; part 04 rule 41). His.
const SLOTS = Object.fromEntries(Object.entries(NAMES).map(([key, name]) => [key, `[${name.toUpperCase()}]`]));

export default {
  name: NAMES,
  slot: SLOTS,

  // PLAIN (part 04 rule 37): the colours by name, as the record lists them.
  color: {
    red: 'red', flesh: 'flesh', 'deep-green': 'deep green', 'light-green': 'light green', 'light-yellow': 'light yellow',
    'deep-yellow': 'deep yellow', 'deep-blue': 'deep blue', 'light-blue': 'light blue', violet: 'violet', black: 'black', white: 'white',
  },
  // PLAIN (rule 2): a dose's strength; `whole`, the last stem's.
  strength: { slight: 'slight', plain: 'plain', heavy: 'heavy', grave: 'grave', whole: 'whole' },
  // PLAIN (rule 10): how fresh a picked plant is; a fungus rots. Lunaria's moons (3.2).
  fresh: { fresh: 'fresh', wilted: 'wilted', dry: 'dry', rotten: 'rotten' },
  moon: { new: 'new', waxing: 'waxing', full: 'full', waning: 'waning' },
  // PLAIN (rule 31, 3.2): a plant's middle word on the observe line ("lunaria, full, scree").
  doing: { flowering: 'flowering', picked: 'picked', glowing: 'glowing', growing: null },
  // PLAIN (rules 15, 16): what is steeped or added, in a vessel's brackets; a helping's (rule 28).
  state: { steeped: (name) => `${name} in it`, added: (name) => `${name} added`, torpid: 'torpid', still: 'still', thirsty: 'thirsty', pulled: 'pulled' },
  // PLAIN: a puddle on the ground, and tainted water, on the observe line.
  puddle: 'puddle',

  // The record (rule 37). [THE TITLE OF WHAT IS KNOWN]: one word over it; the stand-in is part 04's.
  known: 'known',
  // PLAIN: its lines' names, and `?` for what is not found yet ("as the stat row shows a number not
  // yet known").
  line: { measure: 'in measure', excess: 'in excess', place: 'on a place', bane: 'its bane', weapon: 'on a weapon', liquid: 'liquid', vapour: 'vapour', strength: 'strength', manner: 'manner' },
  unknown: '?',
  // PLAIN: what a colour does to a place (rule 1's place column), one or two words a colour.
  placeWord: {
    red: 'hot', flesh: 'scent', 'deep-green': 'fertile', 'light-green': 'growth', 'light-yellow': 'dry', 'deep-yellow': 'none',
    'deep-blue': 'heavy', 'light-blue': 'light', violet: 'death to small life', black: 'dark and rot', white: 'cold',
  },
  // PLAIN: a weapon's element, as the record names it (rule 44: a label, read as what it did).
  weaponWord: {
    red: 'burns', flesh: 'bleeds', 'deep-green': 'tires', 'light-green': 'holds', 'light-yellow': 'blinds', 'deep-yellow': 'confuses',
    'deep-blue': 'throws back', 'light-blue': 'stuns', violet: 'poisons', black: 'festers', white: 'chills',
  },
  // PLAIN: a stone's manner (rule 15), as the record names it.
  manner: {
    fireStone: 'bursts', moonStone: 'late', perpetualStone: 'lasting', magneticStone: 'draws', darkStone: 'smokes', wineStone: 'sober',
    tearStone: 'weeps', nightmareStone: 'turned', pregnantStone: 'carried', guardianStone: 'spares', redBranch: 'none',
    starDrop: 'stronger', honey: 'sweet', salt: 'fixed', crystalShard: 'love',
  },

  // PLAIN: abilities where you stand (rule 39), lower case.
  ability: {
    pick: (name) => `pick the ${name}`,
    dig: (name) => `dig up the ${name}`,
    cut: (name) => `cut the ${name}`,
    scrape: (name) => `scrape the ${name}`,
    handful: (name) => `take a handful of ${name}`,
    drink: 'drink',
    sow: 'sow the ash',
    takeBack: (name) => `take the ${name}`,
  },
  // PLAIN: choices on a page; each page shows them with `> `.
  choice: {
    chew: 'chew', burn: 'burn', boil: 'boil', rub: 'rub on a stick', steep: 'steep a stone', unsteep: 'take the stone out',
    add: 'add', thin: 'thin with water', touch: 'touch to', putOn: 'put on', press: 'press on a wound', mend: 'mend',
    eyes: 'put in the eyes', unwind: 'unwind', squeezeLiquid: 'squeeze to liquid', squeezeGas: 'squeeze to gas', mouth: 'hold in the mouth',
    known: 'known', sow: 'sow',
  },
  // PLAIN: what a "which" page asks.
  which: { stone: 'which stone', special: 'which', vessel: 'into which', touch: 'touch it to what', rub: 'on which', mend: 'which' },

  // The log. PLAIN stand-ins unless marked; [...]: his to write (rule 41).
  log: {
    // [LOG: <COLOUR>, IN MEASURE] and [LOG: <COLOUR>, IN EXCESS]: twenty-two lines of his
    measure: (color) => `[${color}, in measure]`,
    excess: (color) => `[${color}, in excess]`,
    // [LOG: NOTHING COMES OUT]: the squeezer ran and gave nothing
    nothing: '[nothing comes out]',
    // [LOG: YOUR <CREATURES> GO <STATE>]: what a helping you carry has just done
    creaturesGo: (name, state) => `[your ${name} go ${state}]`,
    // [LOG: YOU LEARN SOMETHING OF <THING>]: the record has a new line
    learn: (name) => `[you learn something of the ${name}]`,
    // [THE HANGED ROOT'S SHRIEK]
    shriek: "[the hanged root's shriek]",
    // PLAIN stand-ins
    pick: (name) => `you pick the ${name}`, // PLAIN stand-in
    dig: (name) => `you dig up the ${name}`, // PLAIN stand-in
    cut: (name) => `you cut the ${name}`, // PLAIN stand-in
    scrape: (name) => `you scrape the ${name}`, // PLAIN stand-in
    nowhere: 'your hands are full', // PLAIN stand-in (as the built dig says)
    stopped: 'you stop', // PLAIN stand-in
    chew: (name) => `you chew the ${name}`, // PLAIN stand-in
    squeeze: 'the squeezer runs', // PLAIN stand-in
    pools: 'it pools on the floor', // PLAIN stand-in
    fills: 'it fills the room', // PLAIN stand-in
    burns: (name) => `the ${name} burns`, // PLAIN stand-in
    boiled: 'the pot boils', // PLAIN stand-in
    steeped: (name) => `you drop the ${name} in`, // PLAIN stand-in
    unsteeped: (name) => `you take the ${name} out`, // PLAIN stand-in
    added: (name) => `you add the ${name}`, // PLAIN stand-in
    thinned: 'you thin it with water', // PLAIN stand-in
    quenched: 'they cancel out', // PLAIN stand-in: a dose and its bane in one vessel
    holds: (what) => `it holds ${what}`, // PLAIN stand-in: the toad stone's telling
    nothingIn: 'nothing in it', // PLAIN stand-in
    rubbed: 'the stick shines', // PLAIN stand-in
    mended: (name) => `the ${name} is mended`, // PLAIN stand-in
    pressed: 'the bleeding stops', // PLAIN stand-in
    sown: 'you sow the ash', // PLAIN stand-in
    drinks: 'you drink', // PLAIN stand-in
    weeps: (name) => `the ${name} fills a little`, // PLAIN stand-in: the tear stone
    pulledOff: 'you pull it off', // PLAIN stand-in: the constant fish
    lowers: 'the water falls', // PLAIN stand-in: the desert herb thrown in
  },
};
