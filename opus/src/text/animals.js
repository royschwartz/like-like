// The animals system's words (TEXT.animals): each kind's name, the plain noun it goes by before you
// know it, and the title of its page; the golden toad's page and its song (his); the words of the
// observe line (what it is doing, its states, its act word); the animal page's labels and choices;
// the small things' names; and the log's lines for what animals do.
//
// Names are part 03's catalogue (its names register, from Roy's words from The Way of Tarot and
// the old books). One-word states and doing words are stand-ins (part 03, 3.12). Lines marked
// PLAIN stand-in are mechanics' lines, plain, for him to replace; a line in [brackets] is his to
// write and is left off a page (isSlot).

// One of a kind whose name is a plural (part 03's bats, a cluster): its log lines speak of one
// (review fixes: "the bats dies"). PLAIN.
const one = (who) => ({ bats: 'bat' })[who] ?? who;

export default {
  // What holding on an animal says it is (decision 386), by its kind (KINDS.creatures): its name
  // once you know it (rule 25: within 2 squares of it in light, or having opened its page).
  // The golden toad: "toad", and its page "golden toad", as he titled it (December 2). `who.toad`
  // is the built key, kept.
  name: {
    goldenToad: 'toad',
    smallToad: 'small toad',
    urchin: 'urchin',
    blindAnimal: 'blind animal',
    hare: 'hare',
    rabbit: 'rabbit',
    dormouse: 'dormouse',
    ermine: 'ermine',
    thief: 'thief',
    bats: 'bats',
    fox: 'fox',
    blueAnimal: 'blue animal',
    blueDog: 'blue dog',
    fleshDog: 'flesh dog',
    bird: 'bird',
    blackBird: 'black bird',
    birdOfBranch: 'bird of the branch',
    solarBird: 'solar bird',
    whiteBird: 'white bird',
    lanternBird: 'lantern bird',
    eagle: 'eagle',
    birdOfHand: 'bird of the hand',
    birdOfNight: 'bird of night',
    greenBird: 'green bird',
    eternalBird: 'eternal bird',
    phoenix: 'phoenix',
    hiddenStag: 'hidden stag',
    elk: 'elk',
    horse: 'horse',
    sheep: 'sheep',
    goat: 'goat',
    earthlyPig: 'earthly pig',
    playfulBeast: 'playful beast',
    uselessBull: 'useless bull',
    hangedOx: 'hanged ox',
    ambiguousBeast: 'ambiguous beast',
    beastOfTower: 'beast of the tower',
    horseOfRiver: 'horse of the river',
    fleshFlower: 'flesh flower',
    fleshAnimal: 'flesh animal',
    darkDog: 'dark dog',
    greatBeast: 'great beast',
    glutton: 'glutton',
    jealousCat: 'jealous cat',
    mirrorCat: 'mirror cat',
    amorousBeast: 'amorous beast',
    greenLion: 'green lion',
    beastOfVoice: 'beast of the voice',
    beastOfFace: 'beast of the face',
    crayfish: 'crayfish',
    beaver: 'beaver',
    otter: 'otter',
    seal: 'seal',
    greatFish: 'great fish',
    twinFish: 'twin fish',
    fishOfMusic: 'fish of music',
    beastOfTears: 'beast of tears',
    innerBeast: 'inner beast',
    thirstSerpent: 'thirst serpent',
    sleepSerpent: 'sleep serpent',
    bloodSerpent: 'blood serpent',
    doubleSerpent: 'double serpent',
    littleKing: 'little king',
    circularSerpent: 'circular serpent',
  },
  // The plain noun before you know it (rule 25, question 10's default): bird, serpent, fish, dog,
  // cat, beast, animal; a kind whose name is already its plain word keeps it.
  noun: {
    smallToad: 'toad',
    blindAnimal: 'animal',
    thief: 'animal',
    blueAnimal: 'animal',
    blueDog: 'dog',
    fleshDog: 'dog',
    blackBird: 'bird',
    birdOfBranch: 'bird',
    solarBird: 'bird',
    whiteBird: 'bird',
    lanternBird: 'bird',
    birdOfHand: 'bird',
    birdOfNight: 'bird',
    greenBird: 'bird',
    eternalBird: 'bird',
    phoenix: 'bird',
    hiddenStag: 'stag',
    earthlyPig: 'pig',
    playfulBeast: 'beast',
    uselessBull: 'bull',
    hangedOx: 'ox',
    ambiguousBeast: 'beast',
    beastOfTower: 'beast',
    horseOfRiver: 'beast',
    fleshFlower: 'animal',
    fleshAnimal: 'animal',
    darkDog: 'dog',
    greatBeast: 'beast',
    glutton: 'animal',
    jealousCat: 'cat',
    mirrorCat: 'cat',
    amorousBeast: 'beast',
    greenLion: 'beast',
    beastOfVoice: 'beast',
    beastOfFace: 'beast',
    greatFish: 'fish',
    twinFish: 'fish',
    fishOfMusic: 'fish',
    beastOfTears: 'beast',
    innerBeast: 'beast',
    thirstSerpent: 'serpent',
    sleepSerpent: 'serpent',
    bloodSerpent: 'serpent',
    doubleSerpent: 'serpent',
    littleKing: 'serpent',
    circularSerpent: 'serpent',
  },
  who: { toad: 'toad' },
  // The title of its page (walking into it), lower case, underlined (decision 653): its name.
  title: { toad: 'golden toad', goldenToad: 'golden toad' },

  // HIS. Its page, opened by walking into it while it sleeps (decision 155). His rewrite
  // (December 2), under GOLDEN TOAD: the opening as one paragraph ("we're going back to a more
  // paragraph oriented style"), then "> listen more" and closer, and after it "the old song", a
  // verse in quotation marks as anything said aloud is, its lines close together (December 3:
  // "include quotes at the beginning and end", "single line it", "capitalize all the Is").
  // "you cannot talk to it": no talk.
  toad: {
    opening: ['it sleeps ruefully, heaving muscles exposed. its rough breath catches and breaks, making strange vocal-like sounds'],
    closer: 'you get closer. you’re sure of it now, the toad is singing!',
    verses: [
      ['"when I was small', 'a mischievous girl did I love', 'who I let open my mouth', 'and she pulled out my tongue"'],
      ['"and she didn\'t care', 'so she never knew', 'that my tongue grew back"'],
      ['"I changed for a long time', 'now I\'m coming back different"'],
    ],
    // "dialogue should have text about it" (decision 187): his line under the second verse, and
    // his line before the third (decision 188); his, for the last "listen more" (decision 189).
    stirs: 'the toad stirs momentarily',
    growls: 'its voice becomes lower, almost like a growl',
    wakes: ['its eyelids flutter, then it sees you', 'immediately you know it is bloodthirsty'],
    // HIS, from "(listen more)"; and "attack the toad".
    listen: 'listen more',
    attack: 'attack the toad',
  },

  // What it is doing, the middle of the observe line (part 05's 3.8, part 03's 3.12). Stand-ins.
  doing: {
    asleep: 'sleeping',
    awake: 'awake',
    hostile: 'hostile',
    eating: 'eating',
    fleeing: 'fleeing',
    watching: 'watching',
    following: 'following',
    leading: 'leading',
    playing: 'playing',
    grooming: 'grooming',
    cuddling: 'cuddling',
    quarrelling: 'quarrelling',
    hunting: 'hunting',
    waiting: 'waiting',
    warning: 'warning',
    hidden: 'hidden',
    rolled: 'rolled',
    perched: 'perched',
    friendly: 'friendly',
    knockedOut: 'knocked out',
    stunned: 'stunned',
    caught: 'caught',
    drinking: 'drinking',
  },
  // Act words, one for each nature that is an act (3.12): while it does its nature, its doing.
  act: {
    carrying: 'carrying',
    digging: 'digging',
    doubling: 'doubling',
    bolting: 'bolting',
    flushing: 'flushing',
    lying: 'lying',
    copying: 'copying',
    crowing: 'crowing',
    looking: 'looking',
    turnedAway: 'turned away',
    glowing: 'glowing',
    plunging: 'plunging',
    stooping: 'stooping',
    mobbed: 'mobbed',
    repeating: 'repeating',
    screaming: 'screaming',
    burning: 'burning',
    drawing: 'drawing',
    leaning: 'leaning',
    guarding: 'guarding',
    following: 'following',
    rooting: 'rooting',
    sawing: 'sawing',
    fouling: 'fouling',
    cleansing: 'cleansing',
    wedged: 'wedged',
    burying: 'burying',
    tending: 'tending',
    breathing: 'breathing',
    devouring: 'devouring',
    calling: 'calling',
    shooting: 'shooting',
    holding: 'holding',
    showing: 'showing',
    leaping: 'leaping',
    weeping: 'weeping',
    coating: 'coating',
    howling: 'howling',
    waiting: 'waiting',
  },
  // States before its name (3.12; part 08's words where they are his, these stand-ins otherwise).
  // The signs animals leave (part 03 rule 23), named on the observe line: "molehill, dirt".
  sign: { molehill: 'molehill', form: 'form', warren: 'warren', hoard: 'hoard', dam: 'dam', deadGround: 'dead ground' },
  state: {
    afraid: 'afraid',
    panicked: 'panicked',
    cowed: 'cowed',
    content: 'content',
    jealous: 'jealous',
    soft: 'soft',
    solitary: 'solitary',
    bereft: 'bereft',
    empty: 'empty',
    fat: 'fat',
    starved: 'starved',
    stray: 'stray',
    enraged: 'enraged',
    rolled: 'rolled',
    friendly: 'friendly',
    wronged: 'hostile',
  },
  // A carcass's word where a corpse's state stands (the fox lying as dead reads as one: rule 25)
  corpse: (name) => `${name} corpse`, // PLAIN stand-in
  fresh: 'fresh',

  // The animal page (rule 57): what you have learned of it, single words under plain labels (his
  // to replace with lines of his own, question 11). PLAIN stand-ins.
  page: {
    seenClose: {}, // [WHAT THIS KIND IS LIKE, SEEN CLOSE], his, by kind: empty slots, left off
    eats: 'eats',
    fears: 'fears',
    keeps: 'keeps with',
    hurt: 'goes to when hurt',
    gives: 'gives',
    does: 'does',
    label: (label, words) => `${label}: ${words}`, // PLAIN stand-in
    list: (words) => words.join(', '),
  },
  // What the labels list, by key (part 03's records, as single words). PLAIN stand-ins.
  foods: {
    graze: 'grass',
    forage: 'what it finds',
    carrion: 'carrion',
    worms: 'worms',
    fish: 'fish',
    wormsLying: 'worms',
    grass: 'grass',
    wormsLying: 'worms',
    worms: 'worms',
    grass: 'grass',
  },
  remedy: { dittany: 'dittany', rue: 'rue', bay: 'bay', ants: 'ants', grass: 'grass' },
  gift: { milk: 'milk', shear: 'fleece', fish: 'fish', hoard: 'what it hoards', help: 'help', peace: 'peace', always: 'company' },

  // Its choices (3.13: plain controls, his to change).
  choice: {
    strike: 'strike',
    feed: 'feed',
    touch: 'touch',
    milk: 'milk',
    shear: 'shear',
    free: 'free',
    take: (thing) => `take ${thing}`, // PLAIN stand-in
    seize: 'seize',
    cutMeat: 'cut meat',
  },
  // Your abilities that come of animals (rule 58). PLAIN stand-ins.
  ability: { shout: 'shout', lieStill: 'lie still', mudCoat: 'mud coat', search: 'search', butcher: 'butcher' },

  // What animals give, as things you carry (sys/animals/things.js: the wave B creatures merge), given
  // over to the items' words at load. Names are PLAIN nouns, part 03's and part 04's; what each is,
  // on its page, is his to write: [...] slots, left off.
  things: {
    thing: {
      pelt: 'pelt', hide: 'hide', heavyHide: 'heavy hide', longBone: 'long bone',
      heart: 'heart', liver: 'liver', gall: 'gall', castor: 'castor', flipper: 'flipper', fat: 'fat',
      coldBone: 'cold bone', hotBone: 'hot bone', antlers: 'antlers', eyeStone: 'eye stone', hoof: 'hoof',
      horns: 'horns', spines: 'spines', spine: 'spine', sprig: 'sprig',
      leeches: 'leeches', mosquitoes: 'mosquitoes', fleas: 'fleas', flies: 'flies', bees: 'bees', hornets: 'hornets',
      beetles: 'beetles', ants: 'ants', scorpions: 'scorpions', lanternWorms: 'lantern worms',
      hangedSpiders: 'hanged spiders', danceSpiders: 'dance spiders', circleWorms: 'circle worms',
      nakedSnails: 'naked snails', cicadas: 'cicadas', roundFish: 'round fish', constantFish: 'constant fish',
      coldWorms: 'cold worms', lovers: 'lovers', poorMoths: 'poor moths',
    },
    slot: {
      pelt: '[PELT]', hide: '[HIDE]', heavyHide: '[HEAVY HIDE]', longBone: '[LONG BONE]',
      heart: '[HEART]', liver: '[LIVER]', gall: '[GALL]', castor: '[CASTOR]', flipper: '[FLIPPER]', fat: '[FAT]',
      coldBone: '[COLD BONE]', hotBone: '[HOT BONE]', antlers: '[ANTLERS]', eyeStone: '[EYE STONE]', hoof: '[HOOF]',
      horns: '[HORNS]', spines: '[SPINES]', spine: '[SPINE]', sprig: '[SPRIG]',
      leeches: '[LEECHES]', mosquitoes: '[MOSQUITOES]', fleas: '[FLEAS]', flies: '[FLIES]', bees: '[BEES]',
      hornets: '[HORNETS]', beetles: '[BEETLES]', ants: '[ANTS]', scorpions: '[SCORPIONS]',
      lanternWorms: '[LANTERN WORMS]', hangedSpiders: '[HANGED SPIDERS]', danceSpiders: '[DANCE SPIDERS]',
      circleWorms: '[CIRCLE WORMS]', nakedSnails: '[NAKED SNAILS]', cicadas: '[CICADAS]',
      roundFish: '[ROUND FISH]', constantFish: '[CONSTANT FISH]', coldWorms: '[COLD WORMS]', lovers: '[LOVERS]',
      poorMoths: '[POOR MOTHS]',
    },
  },

  // The small things (sys/animals/small.js): their names, as part 04 and part 05 have them. Never
  // said by holding on a square (part 05 rule 85): only when they act on you, or are found.
  small: {
    leeches: 'leeches',
    mosquitoes: 'mosquitoes',
    fleas: 'fleas',
    flies: 'flies',
    bees: 'bees',
    hornets: 'hornets',
    beetles: 'beetles',
    ants: 'ants',
    scorpions: 'scorpions',
    lanternWorms: 'lantern worms',
    hangedSpiders: 'hanged spiders',
    danceSpiders: 'dance spiders',
    circleWorms: 'circle worms',
    nakedSnails: 'naked snails',
    cicadas: 'cicadas',
    eels: 'eels',
    fish: 'fish',
    roundFish: 'round fish',
    constantFish: 'constant fish',
    coldWorms: 'cold worms',
    lovers: 'lovers',
    poorMoths: 'poor moths',
  },

  // Lines in the log, for any animal by its name. PLAIN stand-ins unless marked; [...]: his to
  // write. The toad's are the same lines with its name.
  log: {
    hits: (who, n) => `the ${one(who)} hits you for ${n}`, // PLAIN stand-in
    misses: (who) => `the ${one(who)} misses you`, // PLAIN stand-in
    // the same, said right after your blow at it, so the two fit the log's two rows
    itHits: (n) => `it hits you for ${n}`, // PLAIN stand-in
    itMisses: 'it misses you', // PLAIN stand-in
    dies: (who) => `the ${one(who)} dies`, // PLAIN stand-in
    // an animal woken by noise
    wakes: (who) => `[the ${one(who)} wakes]`,
    toadHits: (n) => `the toad hits you for ${n}`,
    toadMisses: 'the toad misses you',
    toadDies: 'the toad dies',
    toadWakes: '[the toad wakes]',
    // PLAIN stand-ins for what animals do that you see
    flees: (who) => `the ${one(who)} flees`, // PLAIN stand-in
    kills: (who, what) => `the ${one(who)} kills the ${what}`, // PLAIN stand-in
    thrown: 'you are thrown back', // PLAIN stand-in
    dragged: 'you are dragged into the water', // PLAIN stand-in
    shout: 'you shout', // PLAIN stand-in
    lieStill: 'you lie still', // PLAIN stand-in
    mudCoat: 'you coat yourself in mud', // PLAIN stand-in
    fed: (who) => `the ${one(who)} eats`, // PLAIN stand-in
    noFood: 'you have nothing it will eat', // PLAIN stand-in
    touched: (who) => `the ${one(who)} lets you`, // PLAIN stand-in
    freed: (who) => `you free the ${one(who)}`, // PLAIN stand-in
    milked: 'you take its milk', // PLAIN stand-in
    sheared: 'you take its fleece', // PLAIN stand-in
    nothingTo: 'you have nothing to keep it in', // PLAIN stand-in
    cutMeat: 'you cut a meal from it', // PLAIN stand-in
    seized: (who) => `you drag the ${one(who)} onto the bank`, // PLAIN stand-in
    took: (thing) => `you take the ${thing}`, // PLAIN stand-in
    spine: (n) => `a spine hits you for ${n}`, // PLAIN stand-in
    look: (n) => `its look takes ${n}`, // PLAIN stand-in
    // his to write (3.13): things that happen to you, each once
    mute: '[your voice is gone]',
    voice: '[your voice comes back]',
    held: '[something in the water holds you]',
    littleKing: '[the little king looks at you]',
    ox: '[the hanged ox lifts its head]',
    spared: '[the green lion passes you by]',
    whiteLooks: '[the white bird looks at you]',
    whiteTurns: '[the white bird turns away]',
    // part 05's and part 04's slots for small things (3.9)
    leech: '[a leech fastens on you]',
    leechGoes: '[a leech lets go, full]',
    mosquito: '[a mosquito bites you]',
    itch: '[you itch]',
    crawlsOut: '[something crawls out of your pocket]',
    stings: { hornets: '[hornets sting you]', bees: '[bees sting you]', scorpions: '[a scorpion stings you]' },
    lovers: '[something clings to you]',
    found: (what) => `you find ${what}`, // PLAIN stand-in
    foundNothing: 'nothing here', // PLAIN stand-in
    noVoice: 'you have no voice', // PLAIN stand-in
  },
};
