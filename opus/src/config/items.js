// The items system's numbers (CONFIG.items): carrying, packs and load, wear and condition, the
// closet, the lights, the rope, the hook and ladders, batteries and machines, vessels, food, tools,
// traps, dynamite, magic weapons, and what a push or a pull takes. What belongs to one kind of
// thing (its size, what it gives you to wear, its blow, its cover, its weight, what it holds, how
// a throw wears it, how it varies) is in its row of KINDS.items (sys/items/kinds.js). Part 07's
// numbers (spec/parts/07-items.md), its `~` guesses kept as they are; Claude's, provisional.

export default {
  // Carrying. "there are extra large items, large, medium, and small , and tiny", "small you
  // can put in your pockets if you have them", "weapons are too big for pockets, you need to
  // find a holster/scabbard + a belt or a backpack", "so you can only carry one weapon at a
  // time. torch counts as weapon" (December 1); "holsters can hold a medium size items like most
  // weapons and a torch - so not spear", "the belt + holster allows you to carry a medium sized
  // object. pockets allow you to hold certain small objects and many tiny". Claude's,
  // provisional: your hands hold one thing; a pocket holds one small thing, or `tinyPerPocket`
  // tiny ones; a holster holds one medium thing while you wear a belt; a pack holds as many
  // things as it says, six tiny counting as one (part 07 rule 11); extra large things can't be
  // carried.
  carry: {
    hands: 1,
    tinyPerPocket: 6, // "many tiny"
    // Pockets come in sizes (December 4: "amount of pocket and pocket size may differ"). How
    // many small things a pocket of each size holds; a small pocket holds no small thing, only
    // `tinyInSmallPocket` tiny ones. Claude's.
    pocketHolds: { small: 0, plain: 1, large: 2 },
    tinyInSmallPocket: 3,
    notInPockets: [], // small things too big for a pocket: their rows say `pocket: false`
    tinyPerPlace: 6, // in a pack or a bag, six tiny things count as one (part 07 rule 11)
    reach: 1, // turns to get a thing out of a pack or a bag, or put one in (rule 13)
  },

  // Load (part 07 rule 17): what you carry and wear, its weights added up. At strength times
  // `burdened` or more a step takes two turns; at strength times `stuck` you cannot walk.
  load: { burdened: 0.4, stuck: 0.8, burdenedTurns: 2, fullBucket: 1 },

  // Wear (December 2 and 4): "thrown weapons and items don't gone, just go to ruined or
  // diminished - according to some calculus"; "good, fair, poor, broken/ruined", "items become
  // broken, clothes get ruined". The calculus, Claude's: a throw wears a thing a step with the
  // chance its row gives (`thrown`), `downHole` times as likely down a hole; `hard` of those
  // times, two steps. A weapon's blows are `damage` times what they are in good condition, by
  // how it is: good, fair, poor; broken, it does no more than your bare hands. A blow that lands
  // on you wears one thing you have on a step with the chance `struck`, and a jump down a hole
  // what is on your legs or feet with the chance `landing`. Part 07 rule 20: a blow of yours that
  // lands wears the weapon by its row's `use`, `onHard` times as likely on something hard; a jump
  // breaks glass you carry (`glassFalls`) and takes a charge from a battery (`batteryFalls`).
  wears: {
    downHole: 2, hard: 0.25, damage: [1, 0.8, 0.6], struck: 0.2, landing: 0.25,
    onHard: 3, glassFalls: 0.25, batteryFalls: 0.25, batteryThrown: 0.25,
  },
  // The condition a generic thing comes in, each as likely as it is often listed: 0 good, 1
  // fair, 2 poor. Claude's numbers.
  condition: [0, 0, 0, 1, 1, 2],

  // Cover (part 07 rule 29): the most that can be worn at once, in a hundred; how likely a turned
  // blow wears the piece that turned it (mail and plate: their rows say `turnWear`).
  cover: { most: 60, turnWear: 0.2 },
  // Each loud thing you wear adds this to a sleeper's waking, a turn you move in its room (rule 31).
  loud: 0.05,
  // Putting on and taking off heavy armour (rule 32): their rows' `dress`, in turns.

  // Lights (part 07 rule 39): each light's reach, how long it burns and whether it stays lit put
  // down are its row's `light`. The torch (December 3: "[half-gone/almost used up]"): it reads
  // half-gone with half its turns left, almost used up with `low` of them left, and at the end it
  // goes out and can't be lit again. Matches light one thing each.
  torch: { burns: 400, low: 0.15 },
  oil: { fillTurns: 2 }, // filling a lamp from a bottle of lamp oil (rule 41)

  // The rope: tied to something, you can be this many squares from it, at most, holding its end.
  // Three: from the bed it just reaches beside the hole, and not across the room.
  // `yards` is its length as its page says it (December 3: "rope - x yards"): Claude's number,
  // two yards to a square. Part 07 rule 35: a new rope bears `climbs`; in poor condition each
  // climb it parts one time in `parts`. Its condition by the climbs it has left: `bands` (8 to 6
  // good, 5 to 3 fair, 2 or 1 poor, 0 broken). A rope ladder bears `ladderClimbs`.
  rope: { length: 3, yards: 6, climbs: 8, parts: 0.25, bands: [6, 3, 1], ladderClimbs: 16 },
  // The hook (rule 36): a try at throwing the rope up takes `turns` and catches one time in two.
  hook: { turns: 2, catches: 0.5 },
  // Ladders (rule 37): setting one up or taking it down, at a hole or in a room; a climb; laying it
  // flat across a square. Energy as part 08 prices it (2 to set up or take down, 1 a level up).
  ladder: { setTurns: 10, setEnergy: 2, climbTurns: 2, layTurns: 5 },

  // Batteries (part 07 rules 43 to 46): 8 charges when full, never charged again. A refrigerator
  // draws `fridgeDaily` a day, only while its level is played; a treatment takes `treat` charges
  // and `treatTurns` turns; a squeeze to liquid and to gas, `liquid` and `gas` (matter's to run).
  battery: { full: 8, fridgeDaily: 1, treat: 3, treatTurns: 50, liquid: 1, gas: 3, liquidTurns: 5, gasTurns: 15 },
  // A refrigerator, a chest or a closet holds this many things, up to medium (rule 16).
  holderHolds: 8,

  // Vessels (rule 52): doses are the rows'. Liquid in a coat lasts `coatBlows` blows that land, or
  // `coatTurns` turns unused (rule 27).
  coat: { blows: 3, turns: 100 },

  // Food (part 07 rule 58, part 05's clocks): how long the food that spoils stays good, then stale,
  // by its sort, in turns; a can with no tab opens with a blade in `canTurns`. A ready-made meal
  // leaves the least of anything (join ruling 12): `taint` of white a meal, more stale or spoiled.
  food: {
    spoils: { slow: [900, 1800], fast: [300, 600], milk: [150, 300] },
    canTurns: 3,
    taint: { good: 0.5, stale: 1, spoiled: 3 },
  },

  // Small live things (rule 14): one crawls out of an open place about once in `crawl` turns (a
  // row may say its own pace); shut in something closed and airtight, it dies in `airless` turns.
  live: { crawl: 40, airless: 100 },

  // Mending (rule 23) and the tools' work, in turns.
  mend: { whetstone: 10, sewingKit: 20, tape: 5 },
  rags: { per: 2 }, // a shirt or pants cut with a blade
  makeTorch: { turns: 5 },
  // Opening (rule 65): a crowbar `force` turns and `forceEnergy`, loudly; an axe or a sledgehammer
  // `smash` turns, loudly, and glass inside breaks one time in `smashGlass`.
  open: { force: 5, forceEnergy: 2, smash: 10, smashGlass: 0.25, loud: 2 },
  // Traps (rule 68): a body breaks free half the time when its strength equals the hold, `per` in
  // a hundred more or less for each point between, never surer than `most` nor less than `least`;
  // a try costs you `tryEnergy`; an animal tries every `animalEvery` turns. Setting takes the
  // rows' `setTurns`; a pit is dug in `pitTurns` with `pitEnergy` and holds `pitHold`.
  traps: { per: 0.05, least: 0.05, most: 0.95, tryEnergy: 2, animalEvery: 5, pitTurns: 20, pitEnergy: 3, pitHold: 12 },
  // Dynamite (rule 87): its fuse burns `fuse` turns; soaked, it will not light for `wet` turns. The
  // blast (part 01's rule 81, here until environment answers the `blast` hook): `onSquare` harm on
  // its square, `beside` beside it, a great noise.
  dynamite: { fuse: 3, wet: 60, onSquare: 8, beside: 5, loud: 3 },
  // The flute's noise (rule 67).
  flute: { loud: 2 },

  // Magic weapons (rules 82 to 84): against a lord, the bane's blow `bane` times, its own colour's
  // or its kin's `own` times (never less than 1); a blow that lands on a lord wears it a step one
  // time in five.
  magic: { bane: 2, own: 0.5, lordWear: 0.2 },

  // Arrows and stones shot (rule 26): an arrow shot breaks one time in `arrowBreaks`.
  shoot: { arrowBreaks: 0.3 },

  // A push or a pull spends this much energy, and with less than that left you can't (December
  // 3: "with effort").
  shove: 2,
};
