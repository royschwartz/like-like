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

  // Light (December 2: "program in light sources"), in the esoteric edition only. You see what
  // is lit and in a straight line, and what is within `near` squares of you in the dark. How
  // far each source lights, in squares as the crow flies: each glowing grass, a lantern on a
  // wall ("lanterns that are attached to walls"), and a passageway to the next room ("light
  // also comes out passageways between rooms"). `lanternChance`: the chance a room of the caves
  // has a lantern, below the first floor (the top room has two, and the toad's room one).
  // Claude's numbers, all of them.
  // `torch`: how far a lit torch in your hands lights round you ("yes torch lights").
  // December 3: "all magic entities will give off some amount of light but sometimes only 1 sq
  // or 2 sq radius. living beings like monsters don't give off light, though sometimes they
  // do, eg the mother/cloaked woman gives off a bright magenta light". `statue`: the bust, a
  // square round it; `mother`: hers, bright, and magenta on the screen. The toad gives none.
  // "you will be able to see adjacent squares, but not beyond if there is no light": `near`.
  light: { near: 1, grass: 1.5, lantern: 4.5, passage: 2.5, torch: 2.5, lanternChance: 0.5, statue: 1.5, mother: 3.5 },

  // The colour of a page (December 3 and 4). "sensing should also create a screen of different
  // color. rooms project a color which can clue you into things"; then "choose a color for
  // every sense page, or programatically determine it", "do the same for memories", "you can
  // use jodorowsky's color system". The colours are the eleven of The Way of Tarot (pages
  // 69–73), each with its good face and its bad one, and his magenta, the mother's light. They
  // are names here; the screen has a shade for each (edition.css). The rule, its order and
  // every choice are Claude's, provisional.
  //
  // A room's is worked out when you sense it, from the room as it is then: the first of
  // `projects` that is true of it (what each name tests is PROJECTS in game.js), else `bare`.
  sense: {
    projects: [
      ['mother', 'magenta'], //       the cloaked woman is in it: her light, in his word
      ['hostile', 'red'], //          an animal in it is hostile: activity, the animal; criminal violence
      ['animal', 'deep-yellow'], //   an animal in it, asleep or calm (the golden toad): receptive intelligence; madness
      ['glowing', 'light-green'], //  glowing grass: nature toward the sky; dependence on the mother
      ['worms', 'deep-green'], //     grass with worms under it: nourishing nature; being swallowed
      ['magic', 'violet'], //         a magic thing stands in it (the bust): wisdom, the impersonal; sacrifice, death
      ['built', 'flesh'], //          built and lived in (the top chamber): the human, living; repression
      ['down', 'deep-blue'], //       a way down, stairs or a hole in the floor: open to the earth; tyranny
      ['up', 'light-blue'], //        a way up, stairs or a hole overhead: open to the sky; stillness
      ['grass', 'light-green'], //    plain grass
      ['lantern', 'light-yellow'], // a lantern on its wall: active intelligence, awareness; dryness
    ],
    bare: 'black', //                 none of them, bare rock: the fertile dark, work in the depths
  },
  // A memory's page has one too, chosen by what the memory is. The worms': white (the suits,
  // "all white": purity; deadly cold, fear). The shirt's: red (criminal violence). Every memory
  // in text.js has one here.
  memoryColors: { worms: 'white', shirt: 'red' },
  // An ability has a colour too, wherever it is named as a choice: on the map's lines and in
  // the star's list (December 4: "different abilities should have different colors. use jodos
  // color guide to determine"). By what the ability is, from the faces the book gives each
  // colour; a push and a pull are each one ability, whatever is moved. Those shown side by
  // side on the map never share one. Claude's choices, provisional. Black is not used: the
  // ground is black.
  abilityColors: {
    sense: 'deep-yellow', //   receptive intelligence: taking in what the place gives
    wait: 'light-blue', //     open to the sky; stillness
    stairs: 'deep-blue', //    open to the earth: the way down
    climb: 'light-green', //   nature toward the sky: reaching up (never where you inspect)
    inspect: 'light-green', // the grass: nature toward the sky
    dig: 'deep-green', //      nourishing nature: what feeds, under the ground
    light: 'light-yellow', //  active intelligence, awareness: the lantern's
    push: 'red', //            activity, the animal: effort, away from you
    pull: 'flesh', //          the human, the living body; materialism: what you take to you
    throw: 'red', //           activity; violence (only in the star's list)
    corpse: 'violet', //       sacrifice, death
    imbue: 'white', //         purity, ecstasy: what is given of love
  },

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
    dagger: 0.2, // 10 str -> 2; the chest's, diminished, as before (0.15)
    spear: 0.25, // 10 str -> 3
    torch: 0.1, //  no better than bare hands: 10 str -> 1
  },
  fistDamagePerStr: 0.1, //  bare hands:    10 str -> 1

  // Sleep (esoteric, November 28): "you cannot sleep in a bed if you are not tired". You are
  // tired this many turns after you last woke. Sleeping in a bed takes `turns` and makes
  // you whole, and it is the bed you wake in when you die.
  sleep: { tiredAfter: 300, turns: 100 },

  // Carrying (esoteric). "there are extra large items, large, medium, and small , and tiny",
  // "small you can put in your pockets if you have them", "weapons are too big for pockets, you
  // need to find a holster/scabbard + a belt or a backpack", "so you can only carry one weapon at
  // a time. torch counts as weapon" (December 1; before, "you cannot carry more than 1 large item
  // at a time without a pack", November 28). Then, the same day: "holsters can hold a medium size
  // items like most weapons and a torch - so not spear", "the belt + holster allows you to carry a
  // medium sized object. pockets allow you to hold certain small objects and many tiny".
  // Claude's, provisional: your hands hold one thing; a pocket holds one small thing, or
  // `tinyPerPocket` tiny ones; a holster holds one medium thing while you wear a belt; a pack
  // holds as many things as it says; extra large things can't be carried. Each thing's size is
  // Claude's, for now: the sword medium, as "most weapons".
  carry: {
    size: {
      key: 'tiny', locket: 'tiny',
      worms: 'small',
      dagger: 'medium', torch: 'medium', sword: 'medium',
      spear: 'large', rope: 'large',
      // clothing you are not wearing (December 4: "clothing worn [or not]"): in your hands
      shirt: 'large', pants: 'large', sneakers: 'large', belt: 'large', stainedShirt: 'large',
    },
    hands: 1,
    tinyPerPocket: 6, // "many tiny"
    // Pockets come in sizes (December 4: "amount of pocket and pocket size may differ"). How
    // many small things a pocket of each size holds, tiny ones `tinyPerPocket` to each small;
    // a small pocket holds no small thing, only `tinyInSmallPocket` tiny ones. Claude's.
    pocketHolds: { small: 0, plain: 1, large: 2 },
    tinyInSmallPocket: 3,
    notInPockets: [], // small things too big for a pocket ("certain small objects"): none yet
    // What each thing you wear gives, by its key: { pockets: n, belt: true, holsters: n, pack: n,
    // falls: x }. Taken, it is put on at once if you have nothing on there, and comes off again
    // (December 4). His clothes (December 1): "a shirt /
    // belt + holster (...) / pants (with pockets) / shirt (with pockets) / sneakers". How many
    // pockets the shirt has is Claude's; the pants have three (December 3: "pants - 3 pockets").
    // The sneakers (December 3): "sneakers don't help you with jumps but protect from foot
    // injuries" (`feet`, below). `falls`, on a thing you wear, would make a bad landing that
    // many times as likely; nothing has it now.
    // One shirt may have pockets and another none, in its own size (`pockets`, `pocketSize` on
    // the thing itself, December 4); these are what a thing has when it says nothing.
    wear: {
      shirt: {},
      belt: { belt: true, holsters: 1 },
      pants: { pockets: 3 },
      stainedShirt: { pockets: 1 }, // his: "pocket over the heart"
      sneakers: { feet: true },
    },
  },
  // What kind of thing each is (December 4). "in terms of items we want to distinguish between
  // generic items and non generic": `generic` is one of many, which comes in variations and
  // which Claude may describe (design principle 18); without it, it is the only one, and its
  // words are his. `kind` says how it is drawn on the ground and how it ends: a weapon ("torch
  // counts as weapon") is his up arrow and becomes broken; clothing is a pile, c, and gets
  // ruined; armor, [, of which there is none yet. `on`: where clothing is worn, one thing to
  // each place (Claude's rule: "clothing worn [or not]").
  items: {
    sword: { kind: 'weapon', generic: true },
    dagger: { kind: 'weapon', generic: true },
    spear: { kind: 'weapon', generic: true },
    torch: { kind: 'weapon', generic: true },
    rope: { generic: true },
    worms: { generic: true },
    key: {},
    locket: {},
    shirt: { kind: 'clothing', on: 'body', generic: true },
    pants: { kind: 'clothing', on: 'legs', generic: true },
    sneakers: { kind: 'clothing', on: 'feet', generic: true },
    belt: { kind: 'clothing', on: 'waist', generic: true },
    stainedShirt: { kind: 'clothing', on: 'body' },
  },
  // How a generic thing varies, each as likely as it is often listed (December 4: "shirts will
  // be shirts, pants will be pants, though amount of pocket and pocket size may differ"), and
  // the condition it comes in: 0 good, 1 fair, 2 poor. Claude's numbers.
  variety: {
    shirt: { pockets: [0, 0, 1, 1, 2], pocketSize: ['plain', 'plain', 'small'] },
    pants: { pockets: [2, 3, 3, 4], pocketSize: ['plain', 'plain', 'small', 'large'] },
    condition: [0, 0, 0, 1, 1, 2],
  },
  // The closet's clothes (December 1): "For now the closet should contain 0-2 items of clothing,
  // this is randomized", and "there's a chance that one of these items will be touched, meaning
  // connected to your past life and have a memory attached to it" ("i'll write that later"). At
  // most `most`, each as likely; the chance one of them is touched is Claude's.
  // His stained shirt, the touched one written so far, and the rope are always there as well
  // (December 3: "let's make sure there's a rope and that shirt in the closet").
  wardrobe: { most: 2 },

  // Energy (December 3): "chest, closet, can be pushed pulled with effort (consumes energy a
  // hidden stat - which differs from tiredness which is more clock based)". Never shown.
  // Claude's numbers: you have `max`; a push or a pull takes `shove`, and with less than that
  // left you can't; one comes back every `back` turns, and all of it when you sleep or die.
  energy: { max: 8, shove: 2, back: 12 },

  // Throwing a weapon can wear it, and nothing thrown is ever gone (December 2: "thrown weapons
  // and items don't gone, just go to ruined or diminished - according to some calculus"; until
  // then it could break and be gone, December 1: "throwing a weapon can break it depending on
  // the kind of weapon. throwing down a hole can break it even more"). Since December 4 a thing
  // is in good, fair or poor condition and then broken, or ruined if it is clothing ("good,
  // fair, poor, broken/ruined", "items become broken, clothes get ruined"), and stays so. The
  // calculus, Claude's: a throw wears it a step with the chance for its kind (`thrown`; a thing
  // not listed, never), `downHole` times as likely down a hole; `hard` of those times, two
  // steps. A weapon's blows are `damage` times what they are in good condition, by how it is:
  // good, fair, poor; broken, it does no more than your bare hands. What you wear wears too: a
  // blow that lands on you wears one thing you have on a step with the chance `struck`, and a
  // jump down a hole what is on your legs or feet with the chance `landing`. Ruined, clothing
  // gives nothing: its pockets hold nothing, a holster nothing, sneakers guard no feet.
  wears: { thrown: { sword: 0.1, dagger: 0.15, spear: 0.25, torch: 0.3 }, downHole: 2, hard: 0.25, damage: [1, 0.8, 0.6], struck: 0.2, landing: 0.25 },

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

  // The torch (December 3: "[half-gone/almost used up]"). Claude's, provisional: lit, it
  // burns for this many turns in all; it reads half-gone with half of them left, almost used
  // up with `low` of them left, and at the end it goes out and can't be lit again.
  torch: { burns: 400, low: 0.15 },

  // The rope: tied to something, you can be this many squares from it, at most, holding its end.
  // Three: from the bed it just reaches beside the hole, and not across the room.
  // `yards` is its length as its page says it (December 3: "rope - x yards"): Claude's number,
  // two yards to a square.
  rope: { length: 3, yards: 6 },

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
  // The toad's life, in the main game only (December 2: "program in the ability for entities
  // like the toad to wander between rooms. though the toad should have a home area. the
  // purplish grass. it eats worms there. if that ground is affected it will change, grow weaken
  // etc."). The rules and every number are Claude's, provisional. It wakes by itself when it
  // is hungry, goes to its grass and eats, roams, and goes home to sleep. Awake like this it
  // leaves you alone; woken or struck by you it is hostile, as before. Turns are the turns you
  // spend on its floor: a floor you are not on stays as you left it.
  // firstHunger: its first hunger comes this many turns after you first reach its floor,
  //   [fewest, most]; hungryEvery: and then this many after each meal.
  // fill: a meal of this many helpings of worms keeps it as it is; fewer, and it weakens a
  //   step. From the ground it eats only up to its fill.
  // gorge: worms lying on its grass it eats up to this many, and a meal of this many grows it
  //   a step.
  // steps: how many steps weaker or larger than it began it can be; each is `hp` hp and `hits`
  //   of its chance to hit, less or more.
  // roam: after a meal it roams this many turns, [fewest, most]; stroll: the chance, each of
  //   those turns, that it takes a step; away: the chance its next walk is to a room next door;
  //   range: never farther than this many rooms from its own; grass: the chance a walk in its
  //   own room is to its grass.
  // lost: going home, it sleeps where it is if it has not got there in this many turns; and
  //   kept from its food this many turns, it gives the meal up, with what it has eaten.
  // grazes: short of worms, it eats the grass it stands on to make up its fill (December 3:
  //   "so toad may eat grass"), a square a helping; false, and it eats worms only.
  life: {
    firstHunger: [80, 160], hungryEvery: [220, 280],
    fill: 2, gorge: 4, steps: 2, hp: 2, hits: 0.1,
    roam: [40, 80], stroll: 0.6, away: 0.4, range: 1, grass: 0.5, lost: 60, grazes: true,
  },
  // The worms under the purplish grass (Claude's, provisional): how many helpings a room's
  // grass holds as a rule, and how many turns one takes to come back. A dig takes one, and so
  // does each the toad eats.
  worms: { usual: 4, regrow: 60 },
  // Finite food (December 3: "entities may do stuff like eat fine environment rather than
  // rewewables like worms. so toad may eat grass which doesn't grow back, or grows back very
  // slowly"). Claude's, provisional. A square of grass that is eaten is dirt. back: one eaten
  // square is grass again every this many turns, and only beside grass that is left, so grass
  // eaten to its last square never comes back; 0, and none ever does.
  grass: { back: 400 },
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
  // you stir should fade in fast"); rest, the rest of its first paragraph, twice as fast as
  // it was and still slower than "you stir" ("have the rest of that first paragraph fade in
  // twice as fast, still should be slower than you stir": 7.3 to 3.65, so "you stir" went
  // from 3.65 to 2.4); paragraph, the rest ("the other parts are slower"). Claude's numbers.
  // fades: how long a line takes to go when the next is pressed for ("every time you press it
  // fades out the line that came before it", December 1), in the same steps; Claude's number.
  // rest, then twice as fast again, 1.825, beginning restAfter after "you stir" ("with you
  // stir, make the rest of the paragraph fade in faster 2x as fast!", "but there should be a
  // 1 second delay before it starts coming in"); then "no make it fade in over 3.8 seconds".
  // paragraph, the second paragraph, beginning paragraphAfter in: "second paragrah starts at
  // 2 seconds and lasts til 4.8". Then both from the start: "start at 0 but fade in over 4.8".
  // Then every fade-in halved: "decrease the fade in time of all text by 50%", "all shoot come
  // much faster" (takes 3.65, fast 2.4, rest and paragraph 4.8 before). How long a line takes
  // to go (fades) is as it was.
  song: { takes: 1.825, steps: 16, goes: 0, fades: 1.8, fast: 1.2, rest: 2.4, restAfter: 0, paragraph: 2.4, paragraphAfter: 0 },

  // The sign that stands for the memories in the stat row, always changing (December 4:
  // "instead of memory I want a simple that is randomly morphing and changing", "rectangular
  // (wider across", "symetterical vertical and horizontal"; esoteric/morph.js). `across` by
  // `down`: its pixels. `tall`: its height, in the stat row's type (the book was 1.5). `frames`:
  // the game's frames from one shape to the next. `every`: about how many seconds a part of it
  // takes to become another: 30 since later that day, "the animation moves way too fast" (4
  // before). Claude's numbers, all of them.
  morph: { across: 45, down: 27, tall: 1.5, frames: 2, every: 30 },

  // The waves at the end of the stat row, where that sign was (December 4: "I think waves -
  // there should just be a single line a waves, black and white", "create this in an
  // animation", "the waves should get stronger and fiercer if your mood shifts";
  // esoteric/waves.js). `across` by `down`: its pixels, each about two thirds of one of the
  // type's on the screen, so a thin stroke is a little lighter than a letter's and a thick one
  // heavier. `tall`: its height, in the
  // stat row's type. `frames`: the game's frames from one picture to the next. `rises`, `settles`: about
  // how many seconds the sea on the screen takes to follow the mood up, and down. Claude's
  // numbers, all of them.
  waves: { across: 52, down: 26, tall: 1.96, frames: 1, rises: 0.5, settles: 5 },

  // The water at the end of the stat row, in place of those waves, which are kept and not shown
  // (December 4: "I LIKE THESE SETTINGS PUT THEM INTO THE GAME , 1 pixel for cell so you may
  // have to change the dimensions crop stuff out you know"; esoteric/sea.js shows it, and
  // esoteric/water.js is the water). A real fluid in a tank, each of its cells one pixel of the
  // picture, each particle a pixel, only the highest showing.
  // - `across` by `down`: the picture's pixels. It is a part of the tank: `left` cells are
  //   cropped off each side, so the tank's walls are out of sight, and `top` off the top; the
  //   picture runs two rows past the tank's floor, where there is nothing, so that still
  //   water's line is about the middle of it. The tank is as long as the picture and what is
  //   cropped off, so a wider picture is a longer tank ("a width adjustment", "so I can show a
  //   really longer version").
  // - `wide`: how much of the screen's width the picture takes, in hundredths, in whole screen
  //   pixels to each of its own (so its height follows from `down`); or `pixel`, that many
  //   screen pixels to each, if it is not 0 ("a zoom in ability"). Its own size, not the type's
  //   (December 5: "water should be sized independently"; 1.96 of the row's type tall before).
  // - `every`: thousandths of a second from one picture to the next ("step rate length eg we
  //   can set it at 20ms per step"); `speed`: the water's time against ours ("and then speed").
  // - `rises`, `settles`: about how many seconds the water takes to follow the mood up, and down.
  // - `smooth`, `edge`: how far a particle is felt, in cells, and how much water must be about
  //   a pixel for it to be water.
  // - how the particles thin out ("taper everywhere"): `rise`, over how many cells from the top
  //   of the water they thicken from none to all; `deep`, how deep they all show; `thin`, over
  //   how many more they thin out to none; `side`, over how many from either side of the
  //   picture they thicken from none to all; `bend`, how (1: evenly; more: most of them early).
  // - `jolt`: a fright knocks the tank at once, this hard for a mood that rose by 1.
  // every, speed, smooth, edge, rise, deep, thin, side and bend are his, set on the water study
  // ("I actually like this, it's very soft": rise 3, deep 0.25, thin 5, side 31, where
  // 70, 2, 2.25, 9 and 8 were; a side of 31 was more than half the picture, so the water is
  // thinned all the way across, least in its middle); the rest Claude's. His zoom of 3 there was
  // the size the picture already had on the screen he set it on, so `pixel` stays 0 and the
  // picture is as big on every screen. Since December 5 it is longer to the left ("make the
  // psyche wave bigger so it takes up more space going left"): the last third of the stat row,
  // its pixels as big as they were (83 across where it was 52, a longer tank of the same
  // water), and `side` as much of it as his 31 was of 52, so it thins as it did. A picture is made only when the water has taken a step
  // ("we don't need to calculate it at that much if it is at 80ms right"). Since he played it on
  // his phone a picture is made every 200 thousandths of a second ("we can cut the frame rate to
  // 120ms", then "let's set it to 200 ms actually"; 20 before, the water stepping every 80).
  water: { across: 83, down: 26, left: 6, top: 8, wide: 30.67, pixel: 0, every: 200, rises: 0.5, settles: 3, speed: 0.2, smooth: 0.7, edge: 0.7, rise: 3, deep: 0.25, thin: 5, side: 49, bend: 2.3, jolt: 1.2 },

  // The mood, which those waves show: one hidden number, 0 (calm) to 1 (December 4: "the waves
  // should get stronger and fiercer if your mood shifts, if something scary happens", "going
  // through very calm (but still moving)"; "the mood" in game.js). Claude's rules and numbers,
  // provisional.
  mood: {
    waking: 0.1, // as you rise from your bed
    dreamt: 0.5, // as you rise out of the dream
    // what frightens: added at once
    hurt: 0.3, // each point of hp a blow takes
    injured: 0.3, // a sprain or a broken bone
    turned: 0.3, // something turns on you, or you walk in on it awake and against you
    memory: 0.2, // a memory comes back
    // at least this, at once
    died: 0.75, // waking after you die
    seized: 1, // the mother seizes you
    pages: { mother: 0.45, bust: 0.2, statue: 0.15, toad: 0.2, hole: 0.12 }, // walking into them
    // how things stand: what it goes toward as turns pass, added together
    threat: 0.5, // something hostile is awake in the room
    near: 0.22, // the mother is in the room
    wounded: 0.45, // times the part of your hp that is gone
    ailing: 0.08, // each thing that ails you
    // each turn it goes this part of the way there
    rises: 0.35,
    settles: 0.06,
  },
};
