// The lords system's words (TEXT.lords): part 06's names register (section 7: the proper names in
// capitals, made from his lists; what each is seen as; its temple), the middle words of a lord's
// plain line (3.11), the great door and the computer, the plain controls of a lord's page, and the
// log's plain stand-ins. Every line a lord says is his (3.10): a [slot] in capitals is left off
// the page; a [slot] in lower case is said in the log, as the body's slots are, until he writes it.
// PLAIN stand-in marks a mechanic's line, plain, for him to replace.

export default {
  // The proper names (part 06's names register; his adjective-and-thing form). In capitals, as the
  // game writes proper names; known once the lord has spoken to you, has turned on you, or has been
  // named to you.
  name: {
    perfectMirror: 'THE PERFECT MIRROR',
    waterOfHeaven: 'THE WATER OF HEAVEN',
    pillarOfOrder: 'THE PILLAR OF ORDER',
    awareLantern: 'THE AWARE LANTERN',
    numerousMind: 'THE NUMEROUS MIND',
    impersonalGuide: 'THE IMPERSONAL GUIDE',
    doubleHeart: 'THE DOUBLE HEART',
    instinctiveEagle: 'THE INSTINCTIVE EAGLE',
    celestialRoot: 'THE CELESTIAL ROOT',
    generousTree: 'THE GENEROUS TREE',
    namelessShell: 'THE NAMELESS SHELL',
  },
  // What each is seen as before it is known (3.1, plain: what you would see).
  seen: {
    perfectMirror: 'white ring',
    waterOfHeaven: 'still water',
    pillarOfOrder: 'pillar',
    awareLantern: 'lantern',
    numerousMind: 'grub',
    impersonalGuide: 'stranger',
    doubleHeart: 'pale thing',
    instinctiveEagle: 'red wing',
    celestialRoot: 'green bulb',
    generousTree: 'tree',
    namelessShell: 'black shell',
  },
  // Its temple (3.5, the names register).
  temple: {
    perfectMirror: 'the cold ring',
    waterOfHeaven: 'the calm pool',
    pillarOfOrder: 'the court',
    awareLantern: 'the room of light',
    numerousMind: 'the golden house',
    impersonalGuide: 'the crossing',
    doubleHeart: 'the warm room',
    instinctiveEagle: 'the high place',
    celestialRoot: 'the house of roots',
    generousTree: 'the fertile garden',
    namelessShell: 'the bottom',
  },
  // What it wants and its weakness, as words (3.3), for part 02's truth of the shadow.
  wants: {
    perfectMirror: 'to be seen', waterOfHeaven: 'stillness', pillarOfOrder: 'obedience', awareLantern: 'to see',
    numerousMind: 'more', impersonalGuide: 'payment', doubleHeart: 'company', instinctiveEagle: 'blood',
    celestialRoot: 'height', generousTree: 'to feed', namelessShell: 'the dead',
  },
  weakness: {
    perfectMirror: 'the dark', waterOfHeaven: 'the ebb', pillarOfOrder: 'disorder', awareLantern: 'water',
    numerousMind: 'smoke', impersonalGuide: 'a trap', doubleHeart: 'the change', instinctiveEagle: 'a full belly',
    celestialRoot: 'the pull', generousTree: 'drought', namelessShell: 'growth',
  },
  // The middle of a lord's plain line (rule 7, 3.11): the built words and its own; its feints.
  doing: {
    asleep: 'sleeping', awake: 'awake', hostile: 'hostile', eating: 'eating', gorged: 'gorged', doused: 'doused',
    stranded: 'stranded', quiet: 'quiet', bound: 'bound', fading: 'fading', dead: 'dead', waiting: 'waiting',
    dying: 'dying', wounded: 'wounded', swallowed: 'quiet',
    held: 'held', // the eternal moment holds it (part 02's descriptor; the wave B merge)
  },
  // Its force in one word (3.11, part 02's), for the truth of the shadow.
  force: { full: 'full', waning: 'waning', low: 'low', gone: 'gone' },

  // ---- the great door and the throne room (part 01 rule 76, part 06 rules 32 to 34) -------------
  door: {
    name: 'great door', // the readout's name, and its page's title (PLAIN, the join's word)
    shut: 'shut',
    open: 'open',
    notMet: '[A LORD NOT YET MET]', // under an empty slot whose lord you have not met: his, left off
  },
  // The computer's page itself is the items' (TEXT.items.computerPage, his slot); its one choice.
  computer: { use: 'use it' }, // PLAIN stand-in

  // ---- a lord's page (rules 17 to 19): plain controls, his to change ----------------------------
  choice: {
    who: 'ask who it is', // PLAIN stand-in
    wants: 'ask what it wants', // PLAIN stand-in
    has: 'ask what it has', // PLAIN stand-in
    secret: 'ask a secret', // PLAIN stand-in
    give: 'give love', // PLAIN stand-in
    strike: 'strike', // PLAIN stand-in, as an animal's page has it
    buy: 'buy', // PLAIN stand-in
    sell: 'sell a thing', // PLAIN stand-in
    sellStat: 'sell a part of yourself', // PLAIN stand-in
    stop: 'stop', // PLAIN stand-in (a roused lord's one choice, the Heart's)
  },
  // What a lord has that is not a thing you carry (its record's goods), by key. PLAIN names.
  goods: {
    unnoticed: 'its touch', // the Guide's: unnoticed, 100 turns
    map: 'the map of this level', // the Lantern's
    mend: 'mending', // the Shell's: one broken thing mended
    bury: 'burying', // the Shell's: one trauma buried
  },
  // Its secrets (rule 19), by what they tell. PLAIN names, his to replace.
  secret: {
    lords: 'which lords', // PLAIN stand-in
    weakness: (who) => `the ${who}'s weakness`, // PLAIN stand-in
    sleep: (who) => `how the ${who} sleeps`, // PLAIN stand-in
    ways: 'the ways down', // PLAIN stand-in
    weapon: 'where a weapon lies', // PLAIN stand-in
  },
  // What it says (3.10): his. Capitals: a page's slot, left off. These are the common slots, the
  // same for every lord until he writes each lord's own.
  says: {
    comeTo: '[WHAT IT SAYS WHEN YOU COME TO IT]',
    who: '[WHO IT SAYS IT IS]',
    wants: '[WHAT IT SAYS IT WANTS]',
    offers: '[WHAT IT OFFERS]',
    pay: '[WHEN YOU PAY]',
    refuse: '[WHEN YOU REFUSE]',
    cannotPay: '[WHEN YOU CANNOT PAY]',
    secret: '[WHAT IT TELLS OF ANOTHER LORD]',
    sellSelf: '[WHEN YOU SELL IT A PART OF YOURSELF]',
    asleep: '[WHAT YOU SEE OF IT ASLEEP]',
  },

  // ---- the log ------------------------------------------------------------------------------------
  // [slots] in lower case are his lines (3.10), said where they come, in the slot's grey.
  log: {
    wakes: (who) => `[what the ${who} says as it wakes]`,
    appears: (who) => `[what the ${who} says as it appears]`,
    turns: (who) => `[what the ${who} says as it turns on you]`,
    goes: (who) => `[the ${who} goes]`,
    dies: (who) => `[the ${who} dies]`,
    goTo: (who) => `[what the ${who} says as you turn to go]`,
    loveGone: (who) => `[what the ${who} says as your love is gone]`,
    crown: '[a crown goes to its place]', // part 06 3.10: [LOG: A CROWN GOES TO ITS PLACE]
    doorOpens: '[the great door opens]', // PLAIN stand-in in his slot form: part 01's opening
    youHit: (who, n) => `you hit the ${who} for ${n}`, // PLAIN stand-in, as an animal's
    youMiss: (who) => `you miss the ${who}`, // PLAIN stand-in
    noHarm: (who) => `the ${who} takes no harm`, // PLAIN stand-in
    hits: (who, n) => `the ${who} hits you for ${n}`, // PLAIN stand-in
    misses: (who) => `the ${who} misses you`, // PLAIN stand-in
    // the same, said right after your blow at it (an animal's)
    itHits: (n) => `it hits you for ${n}`, // PLAIN stand-in
    itMisses: 'it misses you', // PLAIN stand-in
    takes: (who) => `the ${who} takes love from you`, // PLAIN stand-in
    takesFrom: (who, what) => `the ${who} drains the ${what}`, // PLAIN stand-in
    thrown: (what, who) => `the ${what} strikes the ${who}`, // PLAIN stand-in
    doused: (who) => `the ${who} is doused`, // PLAIN stand-in
    bound: (who) => `the ${who} is caught`, // PLAIN stand-in
    free: (who) => `the ${who} breaks free`, // PLAIN stand-in
    eats: (who) => `the ${who} eats`, // PLAIN stand-in
    cannot: 'you cannot', // PLAIN stand-in
    paid: 'you give love', // PLAIN stand-in
    poorer: 'you lose a part of yourself', // PLAIN stand-in
    gotPaid: 'love comes to you', // PLAIN stand-in
    mended: (what) => `the ${what} is mended`, // PLAIN stand-in
  },
  // The sense page's slots for the throne room and the temples are the environment's, by room kind.
};
