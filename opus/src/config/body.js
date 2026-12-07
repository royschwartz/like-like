// The body system's numbers (CONFIG.body): your sheet, your blows, sleep, energy, falls and
// what ails you, and the mood. Claude's numbers unless marked, provisional.

export default {
  // Your sheet as a game begins.
  player: { hp: 3, str: 10, love: 10, will: 10 },

  // Bare hands: your strength times this, rounded, never less than 1 (10 str -> 1). A weapon's
  // own number is its row's blow (KINDS.items).
  fistDamagePerStr: 0.1,

  // Chance that your swing lands.
  playerHits: 0.85,

  // Sleep (esoteric, November 28): "you cannot sleep in a bed if you are not tired". You are
  // tired this many turns after you last woke. Sleeping in a bed takes `turns` and makes
  // you whole, and it is the bed you wake in when you die.
  sleep: { tiredAfter: 300, turns: 100 },

  // Energy (December 3): "chest, closet, can be pushed pulled with effort (consumes energy a
  // hidden stat - which differs from tiredness which is more clock based)". Never shown. You
  // have `max`; one comes back every `back` turns, and all of it when you sleep or die. What a
  // push or a pull takes is the items' (CONFIG.items.shove).
  energy: { max: 8, back: 12 },

  // Jumping down a hole (December 1: "jumping down holes can lead you to sprains or breaking
  // bones (afflictions)"): the chance you break a bone, and otherwise the chance of a sprain.
  // Down a rope, none. "afflictions carry on past death": they heal only after `heals` turns
  // (sleep counts its turns), and each slows you: a step takes `slow` turns. A broken bone also
  // halves your strength. Claude's numbers, all of them.
  fall: { broken: 0.1, sprain: 0.3 },
  afflictions: {
    sprain: { heals: 300, slow: 2 }, broken: { heals: 1500, slow: 2, strength: 0.5 },
    feet: { heals: 150, slow: 2 },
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
    waking: 0.1, // as you rise from your bed
    dreamt: 0.5, // as you rise out of the dream
    // what frightens: added at once
    hurt: 0.3, // each point of hp a blow takes
    injured: 0.3, // a sprain or a broken bone
    turned: 0.3, // something turns on you, or you walk in on it awake and against you
    // at least this, at once
    died: 0.75, // waking after you die
    // walking into them: each page's `fright` (definePage) is its number here
    pages: { toad: 0.2, hole: 0.12 },
    // how things stand: what it goes toward as turns pass, added together
    threat: 0.5, // something hostile is awake in the room
    wounded: 0.45, // times the part of your hp that is gone
    ailing: 0.08, // each thing that ails you
    // each turn it goes this part of the way there
    rises: 0.35,
    settles: 0.06,
  },
};
