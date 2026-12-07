// The lords system's numbers (CONFIG.lords): part 06's guesses (its `~`), and Claude's where the
// part left a number open. Every number a lord's own kind has is in its row (sys/lords/kinds.js);
// these are the rules every lord shares.

export default {
  // ---- regard and depth (rules 9 to 11) ----------------------------------------------------------
  regard: {
    step: 1, // a step in its temple or in the room where it stands (not on villi)
    glowStep: 2, // the Lantern: a step inside its low glow
    loudWorn: 1, // each loud thing you wear, each step there
    light: 1, // a light it minds, each turn in its room
    loveEach: 20, // each full 20 love you carry, each turn there: +1
    heard: { soft: 1, loud: 5, great: 10 }, // a sound of yours or of your doing it hears
    touched: 10, // walked into
    called: 10, // a call of another lord on its level; the death of another lord
    falls: 5, // regard falls by 1 every this many turns when nothing raised it
  },
  // depth of sleep: three quarters while you are on its level, or in a room joined to yours with
  // 10 to 39 love; half with 40 or more on its level (rules 11, 64)
  depth: { onLevel: 0.75, joined: 0.75, felt: 10, narcissistic: 40, half: 0.5, fedTurnsPerFill: 50, afterRoused: 500 },
  // ---- force (rules 59 to 63) ---------------------------------------------------------------------
  force: {
    fillEvery: 25, // a point every 25 turns in its own temple
    arriveWith: 4, // it never rises so far that it arrives with less
    home: 0, // going home is free
  },
  // the turns its sign stands dim before it appears (rule 35); it is `fading` the turn before it goes
  coming: 2,
  // it appears at least this far from you (Chebyshev squares; rule 60)
  apart: 2,
  // hunger comes back about five days after a lord last had its fill (rule 12)
  hungerEvery: 1250,
  // the first hunger of a game, for each slot (never two lords the same day: rule 12)
  firstHunger: [1250, 1750, 2250],
  // a lord that has eaten its fill sleeps at twice its depth for this many turns a point of fill
  fedSleep: 50,
  // abroad, it goes home at half its hp or less (rule 63)
  homeAtHalf: 0.5,
  // a crow or a breath sends an awake lord home for a day (rule 46)
  staysHome: 250,
  // the Guide rests at a crossing this long (its record)
  guideRests: 100,
  // its crossing on each level it reaches, by place (spec/opus-levels.md 3.13: level 4 [0,2] at the
  // edge of the hole with the hanging rope, 5 [2,1] at the edge of the hole, 6 [2,0] at the foot of
  // the stairs, 7 [1,2] the foot of the stairs, 8 [0,0] the edge of the hole with the poor rope, 9
  // [2,2] the foot of the stairs, 10 [0,1] the foot of the root); a level file's `lords.place` for
  // the Guide wins
  crossings: { 4: 6, 5: 5, 6: 2, 7: 7, 8: 0, 9: 8, 10: 3 },
  // what the Guide carries to sell (spec/opus-levels.md 1.1: level 7's loose battery of 6 and its
  // fair rope, level 10's large backpack, a snare, two of the middle band's spare meals, the second
  // book of divination; part 06's cloth to bandage with)
  guideGoods: [
    { key: 'battery', charges: 6 }, { key: 'rope', ruin: 1 }, { key: 'largeBackpack' }, { key: 'snare' },
    { key: 'canOfBeans' }, { key: 'driedMeat' }, { key: 'chocolate' }, { key: 'soda' },
    { key: 'book', color: 'light-yellow' }, { key: 'bandage' },
  ],
  // ---- giving and taking (rules 2, 15, 16) --------------------------------------------------------
  dose: { every: 20, faceFor: 200 }, // a giving every 20 turns; its face holds 200 turns
  killBlowTakes: 3, // before the blow that kills you, the lord takes 3 love (rule 27)
  questionCosts: 1, // every question (rule 17)
  // what an animal holds and a lord drains (part 08: what its kill is worth)
  animalHolds: { tiny: 0, small: 1, medium: 2, large: 4 },
  // ---- killed (rule 28) ---------------------------------------------------------------------------
  killLove: 12,
  // ---- helpless (rules 26, 45) -------------------------------------------------------------------
  doused: 50, // any liquid thrown on the Lantern
  baneFor: 20, // the bad face of its bane, two heavy doses in one jar (a fifth of the usual time)
  eatTurns: 10, // the Shell, a corpse
  trapTry: { every: 5, breaks: 0.3 }, // the Guide bound: three tries in ten, a try every 5 turns
  // ---- the domain (rule 23) -----------------------------------------------------------------------
  domain: [11, 12], // the levels of the domain
  domainLands: 0.1, // a roused lord lands its blow 10 in a hundred more often there
  // ---- trade (rule 18; the Guide's list) ---------------------------------------------------------
  // what the Guide pays for a thing you sell it, by size
  buys: { tiny: 1, small: 1, medium: 2, large: 3 },
  buysStat: 8, // one point of a stat, for good
  secret: { lords: 2, weakness: 4, sleep: 2, thing: 2, weapon: 3, ways: 1, unnoticed: 3, other: 2, hated: 1 },
  unnoticedFor: 100,
  // the mood (part 08's frights)
  fright: { appears: 0.3, page: 0.2, wakes: 0.25 },
  // the great door opening is a great noise on its level (part 01 rule 76)
  doorLoud: 4,
};
