// The body system's words (TEXT.body): what ails you, sleep and beds, your blows, breath and
// hunger, dying, the words of the attributes page, and the last screens.

// One of a kind whose name is a plural (part 03's bats, a cluster): its log lines speak of one
// (review fixes: "the bats is knocked out"). PLAIN.
const one = (who) => ({ bats: 'bat' })[who] ?? who;

export default {
  // HIS words (December 1): "jumping down holes can lead you to sprains or breaking bones
  // (afflictions)". Their names on the attributes page, under hp: "sprain"; "broken bone" from
  // his "breaking bones". [...]: the lines when they happen and when they heal, his to write.
  // PLAIN, from his words (December 3): "your feet will just start to bleed and stuff without
  // them", walking with nothing on your feet. [...]: when they heal, his to write.
  affliction: {
    sprain: 'sprain',
    broken: 'broken bone',
    feet: 'bleeding feet',
    gotSprain: '[you sprain your ankle]',
    gotBroken: '[you break a bone]',
    gotFeet: 'your feet start to bleed',
    heals: (name) => `[your ${name} heals]`,
    healsFeet: '[your feet heal]',
  },

  // The words of the body and the mind (KINDS.conditions, sys/body/conditions.js), one or two
  // each, the same on you and on an animal (part 08 A12). Stand-ins he can change; part 08's,
  // the mind's from The Way of Tarot (part 08 J14, 3.8 and its names register), the rest from his
  // dictionary where part 08 found them there, else plain.
  condition: {
    // how tired you are, the attributes page's first line (B12): sleep, then breath or the sum
    rested: 'rested',
    tired: 'tired',
    weary: 'weary',
    sleepless: 'sleepless',
    winded: 'winded',
    spent: 'spent',
    weak: 'weak',
    failing: 'failing',
    exhausted: 'exhausted',
    // your state of mind, its second line (J11, table 3.8), in its order
    crisis: 'crisis',
    anguish: 'anguish',
    enraged: 'enraged',
    afraid: 'afraid',
    ruled: 'ruled',
    dependent: 'dependent',
    repressed: 'repressed',
    confused: 'confused',
    unloved: 'unloved',
    demented: 'demented',
    bitter: 'bitter',
    lunatic: 'lunatic',
    depressed: 'depressed',
    indifferent: 'indifferent',
    narcissistic: 'narcissistic',
    mourning: 'mourning',
    visionary: 'visionary',
    unsatisfied: 'unsatisfied',
    anxious: 'anxious',
    aware: 'aware',
    triumphant: 'triumphant',
    content: 'content',
    calm: 'calm',
    // the head's last grade, never the one word (3.7)
    fool: 'fool',
    // the traumas listed with what ails you (J6, J7)
    dread: 'dread',
    nightmares: 'nightmares',
    // the needs (D2, D3), listed with what ails you
    full: 'full',
    hungry: 'hungry',
    starving: 'starving',
    weakened: 'weakened',
    starved: 'starved',
    wasted: 'wasted',
    // an animal's vigour above nothing (A4)
    grown: 'grown',
    fat: 'fat',
    // love at 0 (L8): listed first under what ails you
    empty: 'empty',
    // on an animal (3.10): hp at a third of its top or less
    dying: 'dying',
    // the belly's residue (I5, 3.6)
    impure: 'impure',
    polluted: 'polluted',
    toxic: 'toxic',
    putrid: 'putrid',
    // the skin, the air and the blood (C5, 3.3)
    wet: 'wet',
    cold: 'cold',
    hot: 'hot',
    burning: 'burning',
    choking: 'choking',
    bleeding: 'bleeding',
    pale: 'pale',
    poisoned: 'poisoned',
    slowed: 'slowed',
    blind: 'blind',
    held: 'held',
    // helpless (A11, 3.2), and what a beaten body is after (E8)
    knockedOut: 'knocked out',
    stunned: 'stunned',
    fainted: 'fainted',
    asleep: 'asleep',
    cowed: 'cowed',
    // part 04's faces of the colours on the body (3.3)
    healing: 'healing',
    fed: 'fed',
    swallowed: 'swallowed',
    light: 'light',
    still: 'still',
    unnoticed: 'unnoticed',
    nightEyed: 'night-eyed',
    pure: 'pure',
    dry: 'dry',
    sick: 'sick',
    // sicknesses and parasites (3.5), as each shows
    queasy: 'queasy',
    fevered: 'fevered',
    ague: 'ague',
    shaking: 'shaking',
    flux: 'flux',
    worms: 'worms',
    coughing: 'coughing',
    lousy: 'lousy',
    dance: 'the dance',
    sacredFire: 'the sacred fire',
    // an animal's worst injury, as one word (3.10)
    lame: 'lame',
    grounded: 'grounded',
    halfBlind: 'half-blind',
    // a stat far from ordinary, read by keen perception (O5, 3.10)
    strong: 'strong',
    feeble: 'weak',
    quick: 'quick',
    slow: 'slow',
    keen: 'aware',
    unaware: 'unaware',
    stubborn: 'stubborn',
    timid: 'timid',
    solitary: 'solitary',
  },

  // Injuries (F4, 3.4): the kind and the grade, then the place; a grave one is the place's own
  // word. Stand-ins, part 08's. The three built names stay for what the built causes make (F4):
  // the sprain of a fall, the broken bone of a fall, the bleeding feet of bare dirt (affliction,
  // above).
  injury: {
    word: {
      blunt: { slight: 'bruised', plain: 'battered', heavy: 'broken' },
      sharp: { slight: 'scratched', plain: 'cut', heavy: 'torn' },
      burning: { slight: 'singed', plain: 'burnt', heavy: 'charred' },
    },
    // a limb's plain blunt injury
    sprained: 'sprained',
    grave: { head: 'half-blind', chest: 'short-winded', belly: 'ruptured', arm: 'maimed', leg: 'lame' },
    place: { head: 'head', chest: 'chest', belly: 'belly', arm: 'arm', leg: 'leg' },
    named: (word, place) => `${word} ${place}`,
    crooked: (place) => `crooked ${place}`,
    // how it has been tended, after its word (G2, O4: "cut arm [bandaged]")
    tended: { bandaged: 'bandaged', set: 'set', washed: 'washed' },
    festering: 'festering',
    // [A CONDITION COMES]: the line as one comes, and as it heals; his to write
    comes: (word) => `[${word}]`,
  },

  // A word and how it is, as the attributes page lists it (O4: "cut arm [bandaged]", "dread
  // [water]", "worms [in belly]"): the word, then what is in its brackets.
  how: (word, list) => [word, ...list].join(', '),
  // What a dread is of (J6, 3.8): a kind of animal by its name, or one of these.
  dreadOf: { fire: 'fire', water: 'water', gas: 'gas', heights: 'heights', dark: 'the dark' },
  inBelly: 'in belly',

  // The price of your next waking, under love (O3): [THE WORD FOR THE PRICE OF WAKING] and a
  // number; the stand-in is part 08's.
  waking: (n) => `waking ${n}`,

  // Tending (G2): the choices on the page of the thing you tend with ("> bandage the cut arm"),
  // and what is said as it is done. PLAIN stand-ins.
  tend: {
    bandage: (word) => `bandage the ${word}`,
    set: (word) => `set the ${word}`,
    wash: (word) => `wash the ${word}`,
    pill: (word) => `take a pill for the ${word}`,
    done: (act, word) => `you ${act} the ${word}`, // PLAIN stand-in
    acts: { bandage: 'bandage', set: 'set', wash: 'wash', pill: 'ease' },
    watched: 'not while something watches you', // PLAIN stand-in
  },

  // The healing machine's treatment (G3): its page lists your injuries as choices, and one to lie
  // in it for what else it mends. PLAIN stand-ins; [...] his.
  treat: {
    lie: 'lie down in it',
    dead: '[the machine does not start]',
    done: '[you rise from the machine]',
  },

  // Abilities the body offers while they would do something (2.6): smothering the fire on you,
  // breaking free of what holds you. PLAIN stand-ins.
  ability: { smother: 'smother the fire', free: 'break free' },

  // Words on one line of the attributes page, as his example has them: "weary, winded".
  words: (list) => list.join(', '),

  // Lines in the log. PLAIN unless marked; [...]: his to write.
  log: {
    // Beds (November 28): walking into one when you are not tired, and sleeping in it when you
    // are; and the line that says you have been awake long enough.
    notTired: '[you are not tired]',
    sleep: '[you sleep]',
    tired: '[you are tired]',
    // said in place of the blow that kills you
    youDie: 'you die',
    // [YOU WAKE, LESS LOVE] (part 08 3.14): the line on waking after a death, his to write
    woke: '[you wake, less love]',
    // PLAIN, on the pattern of his line "you strike the goblin for x damage", cut so a blow and its
    // answer fit the log's two rows (31 letters a row on his phone: the polish of the log)
    youHit: (who, n) => `you hit the ${one(who)} for ${n}`,
    youMiss: (who) => `you miss the ${one(who)}`, // PLAIN stand-in
    youHitToad: (n) => `you hit the toad for ${n}`,
    youMissToad: 'you miss the toad',
    // Breath (part 08 B4, O7), as it comes, in a fight too. PLAIN stand-ins for his
    // [YOU ARE WINDED] and [YOU ARE SPENT].
    winded: 'you are winded', // PLAIN stand-in
    spent: 'you are spent', // PLAIN stand-in
    // Too spent for a climb up a rope (B5: no effort when spent). PLAIN stand-in.
    tooSpent: 'you are too spent to climb', // PLAIN stand-in
    // Hunger as it comes (D2, D3, O6): his to write, one for each. [A CONDITION COMES]
    hungry: '[you are hungry]',
    starving: '[you are starving]',
    weaker: (word) => `[you are ${word}]`,
    // Eating with no room left in the belly (D2)
    full: '[you are full]',
    // Exhaustion (B8): [YOU COLLAPSE], and getting up again where you fell, his to write
    collapse: '[you collapse]',
    getUp: '[you get up]',
    // A condition as it comes and as it goes (O6): [A CONDITION COMES], [A CONDITION GOES], his;
    // each slot names its word, so that a noun (anguish, the dance) and an adjective (cold) stand
    // alike until he writes them
    comes: (word) => `[${word}]`,
    goes: (word) => `[no longer ${word}]`,
    // Blunt blows (E7, E11), fainting (F6), sleep that takes you (K2), his to write (3.14)
    stunned: '[you are stunned]',
    // An animal a blunt blow stuns or knocks out (E7, E11). PLAIN stand-ins.
    itStunned: (who) => `the ${one(who)} is stunned`, // PLAIN stand-in
    itOut: (who) => `the ${one(who)} is knocked out`, // PLAIN stand-in
    knockedOut: '[you are knocked out]',
    comeTo: '[you come to]',
    faint: '[you faint]',
    fallAsleep: '[you fall asleep where you stand]',
    // The air going (O7): the first warning, then as hp begins to go (3.14)
    noAir: '[you cannot breathe]',
    choke: '[you choke]',
    // A crisis (J5), and what a false choice says (3.7), his
    crisis: '[a crisis]',
    nothing: '[nothing is there]',
    // A blow your cover turns (E3), the belly turning (3.5), a cough, the dance; his
    turned: '[the blow is turned]',
    vomit: '[you vomit]',
    cough: '[you cough]',
    dance: '[you cannot keep still]',
    // What you cannot do for what is wrong with you (F5, J5, J6, K3). PLAIN stand-ins.
    cannot: 'you cannot', // PLAIN stand-in
    tooHurt: 'you are too hurt to climb', // PLAIN stand-in
    notNow: 'not now', // PLAIN stand-in
    freed: 'you break free', // PLAIN stand-in
    stillHeld: 'you are held fast', // PLAIN stand-in
    smothered: 'you smother the fire', // PLAIN stand-in
  },

  // The last screens (part 08 N1, N2): one black page each, his to write. A slot is left off the
  // page, so until he writes it the page is black, and a press goes on to the title.
  end: {
    lost: '[the last screen, lost]',
    won: '[the last screen, won]',
  },
};
