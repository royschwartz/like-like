// The matter system's numbers (CONFIG.matter): part 04's essences, doses, plants, the squeezer,
// potions, gas and water. Every number marked `~` in part 04 is here, as its rules give it;
// Claude's where they leave one out. All provisional, to be tuned by play.

export default {
  // Rule 2: a dose's strength, as weight on the sheet; grave is only made.
  strengths: ['slight', 'plain', 'heavy', 'grave'],
  weight: { slight: 1, plain: 3, heavy: 5, grave: 8 },
  // Rule 1: what a good face gives, by strength (slight, plain, heavy; grave as heavy and a half).
  amount: { slight: 1, plain: 3, heavy: 5, grave: 7 },
  // Rule 4: how long a face lasts, by strength. `good` the table's 100; `long` its 50, 100, 200;
  // `bad` its 25, 50, 100 (grave: once and a half again).
  turns: {
    good: { slight: 100, plain: 100, heavy: 100, grave: 150 },
    long: { slight: 50, plain: 100, heavy: 200, grave: 300 },
    bad: { slight: 25, plain: 50, heavy: 100, grave: 150 },
  },
  // Rule 1, deep yellow in measure: how far the mood falls at once (heavy: to its floor).
  calmBy: { slight: 0.2, plain: 0.5, heavy: 1, grave: 1 },
  // Rule 1, light green in excess: how long the want lasts after the face ends, by strength; the top
  // of energy halved (4 points of weakness) and will 2 lower.
  want: { slight: 150, plain: 300, heavy: 600, grave: 900, weakness: 4, will: 2 },
  // Rule 1, violet in excess: hp taken over the face's time, by strength.
  poisonHp: { slight: 2, plain: 5, heavy: 8, grave: 10 },
  // Rule 1, black in measure: how far it sees in the dark.
  nightEyes: { slight: 2, plain: 3, heavy: 5, grave: 6 },
  // Rule 40: an enraged or afraid body's mood is held at this (part 08 J3, join ruling 14).
  heldMood: 0.5,
  // Rule 42: on a lord, a bad face lasts this share of its time.
  lordShare: 0.2,
  // Rule 1, flesh on a place: what smells of a body draws hunters for so long; light green and the
  // others on a place, turns where they last.
  place: { scent: 100, fertile: 20, puddle: 100 },

  // Rule 8: the squeezer. 1 charge and 5 turns to liquid, 3 and 15 to gas (part 07 holds the
  // charges: CONFIG.items.battery). It is loud (part 07 rule 31): a noise of 2.
  squeeze: { liquidTurns: 5, gasTurns: 15, loud: 2, pulpShare: 0.75 },
  // Rule 9: a pot on a fire, and smoke from a burnt plant.
  boilTurns: 20,
  smokePuffs: 2,
  // Rule 10, freshness: a picked plant is fresh for its row's `keeps`, then wilted as long again,
  // then dry for good. A fungus rots instead.
  // Rule 21: a dose of gas is the environment's dose of puffs (CONFIG.environment.gas.dose); each
  // breather takes the gas's weight on entering and again every so many turns.
  breathEvery: 10,
  // Rule 22: a dose poured into a pool taints it this long (running water less); a body in it takes
  // the taint on entering and every so many turns.
  pool: { turns: 200, running: 50, every: 20 },
  // Rule 23: a puddle on the ground lasts so long; the first body to step in it takes it.
  puddleTurns: 100,

  // Rule 15: the stones' manners.
  stones: { lateTurns: 40, lasting: 3, weepEvery: 300, weeps: 3 },
  // Rule 33: a stone thrown from a sling.
  slingBlow: 2,

  // Rule 32, gathering: turns and the effort they cost (part 08: everything costs stamina).
  gather: {
    pick: { turns: 1, effort: 0 },
    dig: { turns: 3, effort: 1 },
    cut: { turns: 2, effort: 1 },
    scrape: { turns: 2, effort: 0 },
  },
  // Rule 32, the hanged root's shriek: a fright to everyone in the room, more to who pulled, and a
  // blow to the head.
  shriek: { fright: 0.4, puller: 0.6, head: 3 },
  // Rule 34: a picked plant bears again, a dug one comes up again, only on a healthy level.
  bears: 300,
  comesUp: 1000,
  sown: 300,
  // Rule 3.4: the star drop dries away; rule 3.1's lunaria keeps its own clock of four moons.
  moon: 100,
  // Rule 26: how fast a helping leaves a pocket, by pace (part 07's `crawl`, turns on average).
  pace: { slow: 100, steady: 40, quick: 15, flier: 1 },
  // Rule 6: what a dose does to a stock lasts this long.
  stockTurns: 50,
  // Record 60, cold worms: a square toward the nearest fire in so many turns, putting it out.
  coldWormStep: 5,
  // Record 57, the round fish: a stick rubbed with one shines as a torch so long.
  coldTorch: 300,
  // Record 53, the constant fish: turns to pull one off.
  pullOff: 2,
};
