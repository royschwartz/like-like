// Every number in the game. All of it is tuning: change one, reload, play.

export const CONFIG = {
  // A room is this many cells across and down, its ring of wall included.
  roomSize: 11,
  esotericInteriorSize: 5, // the drawing's five playable cells between its two outside walls

  // How many rooms a level has: [rooms, weight]. Usually no more than 3.
  roomCounts: [[1, 40], [2, 30], [3, 25], [4, 5]],

  // Inside a room: [fewest, most].
  scatterWalls: [3, 6], // loose wall cells, in a room that has them
  grassPatches: [0, 2], // patches of grass
  grassSize: [3, 8], //    cells in one patch
  // In a level of one room, the stairs are at least this many steps from the entrance.
  stairsAway: 5,
  // Chance a level's entrance is in grass; otherwise it is on dirt (plain floor).
  entranceInGrass: 0.5,

  // In the archived original, you make out more about the toad this many steps from you, or
  // nearer: its key and its song (steps go eight ways, so a diagonal counts as one).
  observeClose: 2,

  // sensitivity and speed are never shown (decision 17). Nothing uses sensitivity now: it set
  // how far off you made out the toad's key, which holding on the toad no longer says
  // (November 23). Speed is "active" above 0, and only then can you grab the toad's locket
  // ("it never works until your speed (hidden attribute) or whatever becomes active").
  // Nothing changes either yet.
  player: { hp: 3, str: 10, love: 10, will: 10, sensitivity: 10, speed: 0 },

  // Damage is the stat times this, rounded, never less than 1.
  // In hand: the sword (the archived original's), and the chest's three (November 28).
  weaponDamagePerStr: {
    sword: 0.2, //  10 str -> 2
    dagger: 0.15, // worn: 10 str -> 2
    spear: 0.25, // 10 str -> 3
    torch: 0.1, //  no better than bare hands: 10 str -> 1
  },
  fistDamagePerStr: 0.1, //  bare hands:    10 str -> 1

  // Sleep (esoteric, November 28): "you cannot sleep in a bed if you are not tired". You are
  // tired this many turns after you last woke. Sleeping in a bed takes `turns` and makes
  // you whole, and it is the bed you wake in when you die.
  sleep: { tiredAfter: 300, turns: 100 },

  // "you cannot carry more than 1 large item at a time without a pack" (November 28). Which
  // things are large is Claude's, for now.
  carry: { large: ['sword', 'spear', 'rope'], largeWithoutPack: 1 },

  // The rope: tied to something, you can be this many squares from it, at most, holding its end.
  // Three: from the bed it just reaches beside the hole, and not across the room.
  rope: { length: 3 },

  // Chance that your swing lands.
  playerHits: 0.85,

  // The log is this many characters wide. A status may run to two lines of it, no more.
  // (A look number the rules need: the log's width over the width of one character.)
  logWidth: 41,
  // An action says this many wrapped lines in all, across its statuses.
  saysAtMost: 2,

  // The toad: level 1 only. It sleeps in the room farthest from the entrance, near a
  // golden door; the stairs are in a small room behind that door.
  // wander: the chance, each turn, that it takes a step when awake and it can't see you.
  // sleepsAfter: an awake toad that hasn't seen you for this many turns falls asleep again,
  // where it is (decision 193). Your turns count wherever you are.
  toad: { hp: 8, damage: 2, hits: 0.6, wander: 0.5, sleepsAfter: 200 },
  toadLevel: 1,
  toadExtraRoom: 1, //   level 1 has this many rooms more than it would (never more than 4)
  closetSize: 3, //      the small room behind the golden door is this many cells across, inside (1 to 3)
  toadNearDoor: [2, 4], // the toad sleeps this many steps from the golden door, if it can

  // The bust of DEE, in the toad's room: never this close to the golden door or the toad
  // (steps, counting diagonals for the door).
  statueAway: { door: 2, toad: 2 },
  // Putting an item in the bust's opening. The sword: this much more damage; twice
  // as much if the item held a memory.
  enchant: { swordDamage: 1 },
  // Noise (the bust speaking or enchanting): the chance a sleeping animal in the room wakes.
  noiseWakes: 0.5,

  // Going for the toad's key: the chance it works, while it sleeps soundly and once it has stirred.
  // In the esoteric edition, only once your speed is active; until then it never works.
  keyChance: { calm: 2 / 3, stirred: 1 / 3 },

  // Digging for worms takes this many turns.
  digTurns: 3,
  // A memory comes back this many turns after what wakes it.
  memoryDelay: 5,

  // Resting: this many quiet turns, then this much hp back.
  restTurns: 10,
  restHeal: 1,

  // The lines round the buttons in the dark look, set in the menu:
  // 0 is none, then `levels` steps of grey up to white. A new game starts at `start`.
  outlines: { levels: 8, start: 0 },

  // After observing yourself (or, in the archived original, sensing), your own numbers stay
  // readable for this many turns.
  selfTurns: 30,

  // Noticing without trying, each turn, as Brogue searches without being asked.
  // near: the chance of noticing a unit in sight beside you; it falls away to nothing
  // `reach` steps further off. secret: the chance a secret of the room comes to you.
  eatHeals: 1, // esoteric: eating a corpse, once, gives back this much hp (provisional)
  notice: { near: 0.5, reach: 8, secret: 0.04 },
  // Esoteric: the chance, each turn you wait, that a memory on its way back comes now.
  memoryWait: 0.25,
  // Esoteric: holding wait waits once, then again after firstMs, then every everyMs, until
  // you let go or something happens.
  holdWait: { firstMs: 400, everyMs: 220 },
  // Esoteric: the song the game begins with comes a line at a time, each at a press (December
  // 1: "it require user input to go to the next line"; until then each came its own time
  // after the one before, 1.61, 2.42 and 2.01 seconds). takes: how long a line takes to come,
  // in `steps` hard steps from black (his setting in the song study, November 30). goes: how
  // long the song takes to go at a press: none, "make the screen go full black immediately"
  // (December 1; it was 0.45), and a blank screen to press through. The screen after it all
  // begins to come at once, in the same steps: fast, the words "you stir" ("just the words
  // you stir should fade in fast"); paragraph, the rest ("the other parts are slower").
  // Claude's numbers.
  song: { takes: 3.65, steps: 16, goes: 0, fast: 3.65, paragraph: 7.3 },
};
