// The body system's numbers (CONFIG.body): your sheet, your blows, sleep, energy, the belly,
// weakness, love, death and waking, falls and what ails you, the mood and the mind. Part 08's
// numbers where it gives them (spec/parts/08-body.md, its rule in brackets), the built ones where
// marked; the rest Claude's. All provisional.

export default {
  // Your sheet as a game begins (A2, A3): hp 10 (Roy widened it from 3, December 6), the four
  // stats at 10, love 10.
  player: { hp: 10, str: 10, love: 10, will: 10, speed: 10, perception: 10 },

  // Bare hands: your strength times this, rounded, never less than 1 (10 str -> 1). A weapon's
  // own number is its row's blow (KINDS.items).
  fistDamagePerStr: 0.1,

  // Chance that your swing lands (built), before weakness and the mind take from it (E1).
  playerHits: 0.85,
  // Your swing never lands less often than `least` nor more than `most` (E1); spent, it lands
  // `spent` as often and does `spentHarm` (B5).
  swing: { least: 0.05, most: 0.95, spent: 0.5, spentHarm: 1 },

  // Sleep (esoteric, November 28): "you cannot sleep in a bed if you are not tired". You are
  // tired this many turns after you last woke. Sleeping in a bed takes `turns` and makes
  // you whole, and it is the bed you wake in when you die; it takes `vapour` from the head's
  // residue (K4).
  sleep: { tiredAfter: 300, turns: 100, vapour: 3 },

  // Energy, every body's breath, 0 to `max` (B1). Back only while still (B3): 1 every `still`
  // turns with nothing hostile in sight, 1 every `watched` with something; twice as long hungry.
  // Winded at `winded` or less, spent at 0 (B4). Energy held above its top after a waking drains
  // 1 every `held` turns and never comes back once spent (M3). An animal gets 1 back every
  // `animal` turns it does not strike (join ruling 17).
  energy: { max: 8, still: 3, watched: 12, winded: 2, held: 50, animal: 3 },

  // What spends it (B2, the join's section 5). A step on open ground: 1 every `step` steps (down a
  // stair or a hole counts as one step); up a level by stairs `up`; a blow or a throw; a climb up a
  // rope or down it; a dig. A push or a pull is the items' (CONFIG.items.shove, 2). An effort of
  // `plain` or more cannot be made with less energy than it costs (built for the push, December 3).
  effort: { step: 20, up: 1, blow: 1, throw: 1, climbUp: 2, climbDown: 1, dig: 1 },
  // Every `work.per` energy you spend burns `work.meals` of a meal more (D9).
  work: { per: 8, meals: 0.05 },

  // Rest (A3, G1): 1 hp back for every `every` quiet turns: still, with nothing hostile in sight,
  // and not starved or worse (D3). There is no rest to choose: waiting is resting.
  rest: { every: 10 },

  // The belly, in meals (D1, D2): it holds `holds`, you wake with `start`, it burns 1 every
  // `burns` turns asleep or awake. Hungry under `hungry`, full at `full` (you can't eat past
  // `holds`). Empty, each `day` turns a step of vigour goes (D3), down to `lowest`.
  // You eat only with room for a helping, `helping` of a meal (part 05: four helpings to a meal).
  belly: { start: 1, holds: 2, burns: 300, hungry: 0.5, full: 1.5, day: 250, lowest: -4, helping: 0.25 },

  // Weakness (B6, B7, B8): each step of vigour below nothing counts `vigour`; each point takes 1
  // from the top of energy and `swing` from your swing. Weak at `weak`, failing at `failing`,
  // exhausted at `exhausted`: you collapse `collapse` turns, helpless, and die there if nothing
  // has lifted a point. What the built afflictions count is in `afflictions` below.
  weakness: { vigour: 2, swing: 0.05, weak: 3, failing: 6, exhausted: 8, collapse: 50 },

  // Love (L2, M2, M3): a kill by your doing gives love by the animal's size; a waking costs
  // `price` (and 1 more for each grave thing, none yet); you wake with `hp` (or the top, if
  // lower) and at least `energy`.
  love: { kill: { small: 1, medium: 2, large: 4 } },
  wake: { price: 1, hp: 3, energy: 3 },

  // The mind's words from the mood (J3): anxious from `anxious`, afraid from `afraid`, anguish
  // from `anguish`. Afraid, your swing lands `afraidSwing` less.
  mind: { anxious: 0.25, afraid: 0.5, anguish: 0.9, afraidSwing: 0.15 },

  // The sizes other parts write effects in (A10): an amount (a blow, hp, a stat), a fright, a
  // taint's weight and an effort.
  sizes: {
    amount: { slight: 1, plain: 2, heavy: 5, grave: 8 },
    mood: { slight: 0.1, plain: 0.25, heavy: 0.5, grave: 1 },
    weight: { slight: 1, plain: 3, heavy: 5, grave: 8 },
    effort: { slight: 1, plain: 2, heavy: 4, grave: 8 },
  },
  // Taking hold (A9): half the time at a weight equal to your will, `per` more or less for each
  // point between, never under `least` or over `most`; will counts `vigour` lower for each step of
  // vigour below nothing.
  hold: { even: 0.5, per: 0.05, least: 0.05, most: 0.95, vigour: 2 },
  // The three residues (I1, I3, I9): each falls 1 every `falls` turns, never below `floor` of all
  // it has ever taken.
  residue: { falls: 300, floor: 0.2 },

  // Jumping down a hole (December 1: "jumping down holes can lead you to sprains or breaking
  // bones (afflictions)"): the chance you break a bone, and otherwise the chance of a sprain.
  // Down a rope, none. "afflictions carry on past death": they heal only after `heals` turns
  // (sleep counts its turns), and each slows you: a step takes `slow` turns. A broken bone also
  // halves your strength. Each counts `weakness` (B6: a sprain is a plain injury, a broken bone a
  // heavy one, cut feet a slight one). Claude's numbers, all of them.
  fall: { broken: 0.1, sprain: 0.3 },
  afflictions: {
    sprain: { heals: 300, slow: 2, weakness: 1 }, broken: { heals: 1500, slow: 2, strength: 0.5, weakness: 2 },
    feet: { heals: 150, slow: 2, weakness: 0 },
  },

  // Feet (December 3): "your feet will just start to bleed and stuff without them", the
  // sneakers. Claude's, provisional: with nothing on your feet, each step onto bare ground
  // (dirt; never grass, nor the top room's tiles) has this chance of cutting them. Bleeding
  // feet are an affliction as a sprain is: they slow you, and heal in time.
  feet: { cut: 0.01 },

  // The mood, which those waves show: one hidden number, 0 (calm) to 1 (December 4: "the waves
  // should get stronger and fiercer if your mood shifts, if something scary happens", "going
  // through very calm (but still moving)"; sys/body/mood.js). Claude's rules and numbers,
  // provisional.
  mood: {
    waking: 0.1, // as you rise from your bed, and as you wake from a sleep in one (K4)
    dreamt: 0.5, // as you rise out of the dream
    // what frightens: added at once
    hurt: 0.1, // each point of hp a blow takes (E6: the built 0.3 a point, re-scaled to 10 hp)
    injured: 0.3, // a sprain or a broken bone
    turned: 0.3, // something turns on you, or you walk in on it awake and against you
    // at least this, at once
    died: 0.75, // waking after you die
    // walking into them: each page's `fright` (definePage) is its number here
    pages: { toad: 0.2, hole: 0.12 },
    // how things stand: what it goes toward as turns pass, added together
    threat: 0.5, // something hostile is awake in the room
    wounded: 0.45, // times the part of your hp that is gone
    ailing: 0.08, // each thing that ails you, the first `ailingAtMost` only (J2)
    ailingAtMost: 3,
    hungry: 0.05, // hungry (D2, J2)
    starving: 0.15, // starving (J2)
    // each turn it goes this part of the way there
    rises: 0.35,
    settles: 0.06,
  },
};
