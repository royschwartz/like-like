// The magic system's words (TEXT.magic): part 02's names (its names register, section 7), its
// single words, and plain readouts of what an act does, in the form who, line, what, how much, how
// long (rule 32). PLAIN stand-ins are marked; a line in [brackets] is Roy's to write (part 02's
// slots, rule 33) and is left off pages.

export default {
  // ---- names (part 02 section 7) -----------------------------------------------------------------
  school: { vital: 'vital magic', prayer: 'prayer', divination: 'divination' },
  mark: { vital: 'wand', prayer: 'cup', divination: 'sword' },
  manner: { vital: 'breath', prayer: 'voice', divination: 'gaze' },
  length: { breath: 'a breath', moment: 'a moment', hour: 'an hour', night: 'a night' },
  // the gods are proper names, in capitals (rule 33)
  god: { ophiel: 'OPHIEL', phul: 'PHUL', aratron: 'ARATRON' },
  act: {
    innerFire: 'the inner fire',
    vitalForce: 'the vital force',
    animalStep: 'the animal step',
    longBreath: 'the long breath',
    stableBone: 'the stable bone',
    wholeFlesh: 'the whole flesh',
    birthOfSeed: 'the birth of the seed',
    openEssence: 'the open essence',
    wildHeart: 'the wild heart',
    giftOfWound: 'the gift of the wound',
    deadFace: 'the dead face',
    smallFortune: 'the small fortune',
    openEarth: 'the open earth',
    voiceOfPeace: 'the voice of peace',
    solidWater: 'the solid water',
    purityOfFlesh: 'the purity of the flesh',
    constantKnot: 'the constant knot',
    houseOfReturn: 'the house of return',
    dreamOfHealth: 'the dream of health',
    greatHelp: 'the great help',
    eternalMoment: 'the eternal moment',
    returnOfShadow: 'the return of the shadow',
    awareGaze: 'the aware gaze',
    secretTaste: 'the secret taste',
    meaningOfLetter: 'the meaning of the letter',
    mirrorOfSelf: 'the mirror of the self',
    resultOfUnion: 'the result of the union',
    darkGaze: 'the dark gaze',
    planOfGround: 'the plan of the ground',
    verticalGaze: 'the vertical gaze',
    senseOfLiving: 'the sense of the living',
    truthOfShadow: 'the truth of the shadow',
    gazeOfJustice: 'the gaze of justice',
  },

  // ---- single words (rule 33) -------------------------------------------------------------------
  word: {
    dim: 'dim', clear: 'clear', unread: 'unread', unready: 'unready', hurried: 'hurried', care: 'care',
    last: 'last', lucky: 'lucky', held: 'held', byHeart: 'by heart', inBook: 'in the book',
    left: (n) => `${n} left`, love: (n) => `love ${n}`, energy: (n) => `energy ${n}`,
    stirred: 'stirred', confused: 'confused', winded: 'winded', weak: 'weak', failing: 'failing', will: 'will',
    likes: 'likes', offered: 'offered', degree: (n) => `degree ${n}`, water: 'water', solid: 'solid',
    // a lord's force (rule 37; part 06 has taken them)
    full: 'full', waning: 'waning', low: 'low', gone: 'gone',
  },
  risk: { sure: 'sure', slight: 'slight', plain: 'plain', heavy: 'heavy', grave: 'grave' },

  // ---- what an act does, as a plain readout: who, line, what, how much, how long (rule 32) ------
  does: {
    innerFire: 'you, cold and wet, lift, now',
    vitalForce: 'you, energy, adds 4, now',
    animalStep: 'you, speed, adds 3, 30 turns',
    longBreath: 'you, holding breath, 20 turns',
    stableBone: 'you, an arm or a leg, its hindrance lifts, 150 turns',
    wholeFlesh: 'you, mending, runs faster, 100 turns',
    birthOfSeed: 'what you touch, what it bears, comes now',
    openEssence: 'what is in your hands, its essence, let out, 10 turns',
    wildHeart: 'what you touch, enraged, 50 turns',
    giftOfWound: 'an ill of yours, moves into what you touch',
    deadFace: 'you, as dead, 30 turns',
    smallFortune: 'you, luck, adds 1, 300 turns',
    openEarth: 'you, your next fall, no harm, 100 turns',
    voiceOfPeace: 'an animal, its push, takes 2, 50 turns',
    solidWater: 'water beside you, solid, 30 turns',
    purityOfFlesh: 'food in your hands, its taint, a step weaker, 100 turns',
    constantKnot: 'a rope, wears nothing, 4 climbs',
    houseOfReturn: 'a bed beside you, where you wake',
    dreamOfHealth: 'you, one thing you name, mends in your sleep',
    greatHelp: 'you, your worst trouble, lifts, now',
    eternalMoment: 'a living thing you see, held, 10 turns',
    returnOfShadow: 'a lord you see, its force, gone, now',
    awareGaze: 'you, the next 3 things you look at, a true word more, 50 turns',
    secretTaste: 'you, the next 3 things to eat you look at, what they do, 50 turns',
    meaningOfLetter: 'you, the next act you read, clear, 100 turns',
    mirrorOfSelf: 'you, your hidden counts, shown, 100 turns',
    resultOfUnion: 'what you carry, what it would make, now',
    darkGaze: 'you, the dark, seen as lit, 100 turns',
    planOfGround: 'this level, its plan, 300 turns',
    verticalGaze: 'the levels above and below, their plans, 300 turns',
    senseOfLiving: 'this level, the living, 100 turns',
    truthOfShadow: 'a creature you see, its true line, now',
    gazeOfJustice: 'a living thing you see, marked, 20 turns',
  },
  // a god's share once you know it (rule 35)
  share: {
    ophiel: 'OPHIEL takes, the smallest thing you carry',
    phul: 'PHUL takes, your warmth',
    aratron: 'ARATRON takes, a quarter of a meal',
  },

  // ---- choices (rule 32): PLAIN stand-ins ---------------------------------------------------------
  choice: {
    doIt: 'do it', hurry: 'hurry', care: 'take care', letGo: 'let go', takeBack: 'take by heart',
    read: 'read', study: 'study', offer: (name) => `offer the ${name}`, noOffer: (name) => `keep the ${name}`,
    plan: 'the plan',
  },
  // the gift of the wound's page: which ill
  which: { ill: 'which' },
  ill: { injury: (word) => word, residue: (word) => word },

  // ---- the plan (rule 32.5): a grid of characters and a line for each room with something --------
  plan: {
    title: 'the plan',
    above: 'above', here: 'here', below: 'below',
    place: { 0: 'north-west', 1: 'north', 2: 'north-east', 3: 'west', 4: 'middle', 5: 'east', 6: 'south-west', 7: 'south', 8: 'south-east' },
    // PLAIN: what stands in a room, as the plan lists it
    thing: {
      you: 'you', water: 'water', gas: 'gas', fire: 'fire', down: 'stairs down', up: 'stairs up', hole: 'a hole',
      bed: 'a bed', machine: 'a machine', asleep: 'asleep', awake: 'awake', friendly: 'friendly', hostile: 'hostile',
      neutral: 'neutral', coming: 'a lord is coming',
    },
    line: (place, parts) => `${place}: ${parts.join(', ')}`,
    // the characters of the grid
    char: { rock: '\u00a0', room: '.', you: '@', lord: 'L', animal: 'a', water: '~', fire: '^', gas: '*', down: '>', up: '<', hole: 'O', bed: 'B', machine: 'M', coming: '!' },
  },

  // ---- the attributes page (rule 32.4) -----------------------------------------------------------
  attr: {
    lucky: 'lucky',
    // the mirror of the self: the hidden counts, as numbers (PLAIN)
    counts: (e, b, w) => `energy ${e}, belly ${b}, awake ${w}`,
    luck: (n) => `luck ${n}`,
    residues: (t, gl, v) => `belly ${t}, heart ${gl}, head ${v}`,
    injury: (word, left) => `${word} ${left}`,
  },

  // ---- what the divinations show (rule 3.4): plain words in the readout's form -------------------
  sees: {
    stance: { hostile: 'hostile', friendly: 'friendly', wary: 'wary', neutral: 'neutral' },
    wants: { food: 'wants food', you: 'wants you', rest: 'wants rest', nothing: 'wants nothing' },
    tainted: (c) => `tainted ${c}`,
    hurt: { none: 'unhurt', some: 'hurt', much: 'badly hurt', most: 'near death' },
    yields: (n) => `meat ${n}`,
    hidden: (names) => names.join(' and '),
    nothingHidden: 'nothing hidden',
    color: {
      red: 'red', 'deep-yellow': 'deep yellow', 'light-yellow': 'light yellow', 'light-green': 'light green',
      'deep-green': 'deep green', violet: 'violet', flesh: 'flesh', 'deep-blue': 'deep blue', 'light-blue': 'light blue',
      black: 'black', white: 'white',
    },
    power: (element) => element,
    meals: (n) => `${n} ${n === 1 ? 'meal' : 'meals'}`,
    weight: (color, w) => `${color} ${w}`,
    nothing: 'nothing comes of it',
    // the truth of the shadow, a lord: its words come from the lords
    lord: (parts) => parts.join(', '),
  },

  // ---- the log ---------------------------------------------------------------------------------------
  log: {
    // Roy's (part 02 rule 33): [LOG: AN ACT GOES WELL], [LOG: AN ACT SLIPS], [LOG: AN ACT FINDS
    // NOTHING TO WORK ON], [LOG: AN ACT IS BROKEN OFF], [LOG: LUCK TURNS A HARM], [LOG: A GOD TAKES
    // ITS SHARE], [LOG: A LORD IS COMING]: slots with stand-ins in them.
    well: (name) => `[${name}]`,
    slips: (name) => `[${name} slips]`,
    nothing: (name) => `[${name} finds nothing]`,
    broken: (name) => `[${name} is broken off]`,
    luck: '[luck turns it]',
    share: (god) => `[${god} takes its share]`,
    coming: '[a lord is coming]',
    // PLAIN stand-ins for what this system does that part 02 gave no slot
    cannot: 'you cannot now', // PLAIN stand-in
    where: 'where?', // PLAIN stand-in
    noLight: 'too dark to read', // PLAIN stand-in
    noMind: 'your mind is not quiet', // PLAIN stand-in
    reading: 'you read', // PLAIN stand-in
    read: (name) => `you have read ${name}`, // PLAIN stand-in
    studied: (name) => `${name} is clear`, // PLAIN stand-in
    stopped: 'you stop reading', // PLAIN stand-in
    byHeart: (name) => `${name} by heart`, // PLAIN stand-in
    heartFull: 'your heart is full', // PLAIN stand-in
    letGo: (name) => `you let go ${name}`, // PLAIN stand-in
    ruined: (name) => `the ${name} is ruined`, // PLAIN stand-in
    names: 'its acts show their names', // PLAIN stand-in
    sees: (line) => line, // a divination's word, in the readout's form
    rises: 'you rise', // PLAIN stand-in (the dead face ends)
    warns: 'the water stirs', // PLAIN stand-in (the vertical gaze warns)
  },
};
