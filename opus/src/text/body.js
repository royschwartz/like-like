// The body system's words (TEXT.body): what ails you, sleep and beds, your blows, breath and
// hunger, dying, the words of the attributes page, and the last screens.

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
  // the mind's from The Way of Tarot (part 08 J14 and its names register).
  condition: {
    // how tired you are, the attributes page's first line (B12): sleep, then breath or the sum
    rested: 'rested',
    tired: 'tired',
    winded: 'winded',
    spent: 'spent',
    weak: 'weak',
    failing: 'failing',
    exhausted: 'exhausted',
    // your state of mind, its second line (J11, table 3.8)
    calm: 'calm',
    anxious: 'anxious',
    afraid: 'afraid',
    anguish: 'anguish',
    // the needs (D2, D3), listed with what ails you
    full: 'full',
    hungry: 'hungry',
    starving: 'starving',
    weakened: 'weakened',
    starved: 'starved',
    wasted: 'wasted',
    // love at 0 (L8): listed first under what ails you
    empty: 'empty',
    // on an animal (3.10): hp at a third of its top or less
    dying: 'dying',
  },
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
    // PLAIN, on the pattern of his line "you strike the goblin for x damage".
    youHit: (who, n) => `you strike the ${who} for ${n} damage`,
    youMiss: (who) => `you miss the ${who}`, // PLAIN stand-in
    youHitToad: (n) => `you strike the toad for ${n} damage`,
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
  },

  // The last screens (part 08 N1, N2): one black page each, his to write. A slot is left off the
  // page, so until he writes it the page is black, and a press goes on to the title.
  end: {
    lost: '[the last screen, lost]',
    won: '[the last screen, won]',
  },
};
