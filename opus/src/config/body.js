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
  // has lifted a point. What injuries, blood, sickness and the rest count is in their sections.
  weakness: { vigour: 2, swing: 0.05, weak: 3, failing: 6, exhausted: 8, collapse: 50 },

  // Love (L2, M2, M3): a kill by your doing gives love by the animal's size; a waking costs
  // `price` (and 1 more for each grave thing, none yet); you wake with `hp` (or the top, if
  // lower) and at least `energy`.
  love: { kill: { small: 1, medium: 2, large: 4 }, crystal: { small: 1, plain: 3, great: 6 } },
  // Review fixes: each waking costs `perWaking` more than the last (the first 1, the second 2...), so
  // deaths wear you down against the love the levels hold (about 270 to find): Claude's, M2.
  wake: { price: 1, perWaking: 1, hp: 3, energy: 3 },

  // The mind's words from the mood (J3): anxious from `anxious`, afraid (or enraged, hot) from
  // `afraid`, anguish from `anguish`. Afraid, your swing lands `afraidSwing` less; enraged
  // `enragedSwing` less and your blows do `enragedBlow` more, and the mood settles half as fast;
  // blind, `blindSwing` less (3.3). Anxious, careful work takes `anxiousWork` as long.
  mind: { anxious: 0.25, afraid: 0.5, anguish: 0.9, afraidSwing: 0.15, enragedSwing: 0.1, enragedBlow: 1, blindSwing: 0.3, anxiousWork: 1.5 },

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
  // bones (afflictions)"): the chance you break a bone, and otherwise the chance of a sprain
  // (built); down a rope, none. With something already wrong in a leg, both chances are
  // `wrongLeg` times as great (F9). The place is a leg `leg` of the time, else an arm.
  fall: { broken: 0.1, sprain: 0.3, wrongLeg: 2, leg: 0.7 },

  // Feet (December 3): "your feet will just start to bleed and stuff without them", the
  // sneakers. With nothing on your feet, each step onto bare ground (dirt; never grass, nor the
  // top room's tiles) has this chance of cutting them: a slight sharp injury of the leg, which
  // keeps the built name "bleeding feet" (F10).
  feet: { cut: 0.01 },

  // Injuries (part 08 A7, F). One to a place, in four grades: slight, plain, heavy, grave. Left
  // alone each lasts `lasts` turns (the built 150, 300, 1500; grave for good), only while you are
  // fed (not starved or worse), twice as fast asleep in a bed, half as fast while it festers. Each
  // counts `weakness` (B6), `tended` less once it is tended (G2). A blow lands on a place by
  // `places` (E5); a fall, or anything small, on a leg `low` of the time, else an arm.
  injury: {
    lasts: { slight: 150, plain: 300, heavy: 1500, grave: null },
    weakness: { slight: 0, plain: 1, heavy: 2, grave: 1 },
    tended: 1,
    places: { chest: 30, arm: 20, leg: 20, belly: 15, head: 15 },
    low: 0.7,
    // What a wound leaves (F2): your harm in hp at or over each size; another body's as a part
    // of its ordinary hp. Then by its size, each [chance, grade] in turn, the first that rolls.
    you: { plain: 2, heavy: 4, grave: 8 },
    them: { plain: 0.2, heavy: 0.4, grave: 0.8 },
    leaves: {
      slight: [[1 / 6, 'slight']],
      plain: [[0.25, 'plain'], [0.5, 'slight']], // a plain one 1 in 4; a slight one 1 in 4
      heavy: [[0.5, 'heavy'], [1, 'plain']],
      grave: [[0.25, 'grave'], [1, 'heavy']],
    },
    // A broken arm or leg not set within `crooked` turns mends crooked (F8).
    crooked: 300,
    // What each weakens by place and grade (F5), besides its weakness: perception, will and
    // strength taken; `swing` off your swing; `breath` as fast as energy comes back; `air` times
    // what no air costs; `blow` energy a blow costs; `meal` of a meal a meal fills; `rest` hp
    // from rest; `holds` meals the belly holds; `halve` strength halved; `noLarge` nothing large in
    // your hands; `noClimb` no climbing a rope; `noJump` no jumping; `step` turns a step takes;
    // `limp` one step in so many takes 2 turns; `badJump` a jump never lands well; `frights`
    // times what a fright weighs.
    hurts: {
      head: { slight: { perception: 1 }, plain: { perception: 2, will: 2 }, heavy: { perception: 4, will: 4, frights: 1.5 }, grave: { perception: 3 } },
      chest: { slight: {}, plain: { breath: 0.5 }, heavy: { breath: 0.5, air: 2, blow: 2 }, grave: { breath: 0.5 } },
      belly: { slight: {}, plain: { meal: 0.5 }, heavy: { meal: 0.25, rest: 0 }, grave: { holds: 1 } },
      arm: { slight: { swing: 0.05 }, plain: { strength: 3 }, heavy: { halve: true, noLarge: true, noClimb: true }, grave: { strength: 3 } },
      leg: { slight: { limp: 3 }, plain: { step: 2 }, heavy: { step: 3, noJump: true, noClimb: true }, grave: { limp: 3, badJump: true } },
    },
  },

  // Blood (F6, 3.3). An unbandaged sharp injury, plain or worse, bleeds: a step of pale every
  // `every` turns; a plain cut stops by itself after `plainStops` steps; at `faint` steps still
  // bleeding you faint `faintTurns` turns, and die if it still bleeds when you would come to. Pale
  // counts 1 weakness and 1 strength a step, to `most`; at `cold` steps you are cold. A step comes
  // back every `mends` turns while fed; a sleep in a bed or a treatment lifts one. Bleeding, a room
  // left in flight costs `flight` energy, not 1.
  blood: { every: 40, plainStops: 2, faint: 3, faintTurns: 50, most: 3, cold: 3, mends: 300, flight: 2 },

  // Festering (F7): an open injury (sharp or burning, plain or worse) not washed nor cleanly
  // bandaged festers `chance` for each `every` turns; wetted in foul water, `foul`; after
  // `fliesAfter` turns in a room of flies, `flies`. It mends at half speed and brings the
  // wound-fever.
  fester: { every: 150, chance: 0.25, foul: 0.5, flies: 0.5, fliesAfter: 20 },

  // Tending (G2): `turns` quiet turns, nothing hostile in sight. Each act is done once to an
  // injury and halves the time it has left. What tends: the item keys that do each act (part 07
  // table: a bandage clean, a rag not; a stick and a tie to set; water, alcohol or a salve to
  // wash). A pill lifts the slowing and weakness of an injury for `pill` turns.
  tend: {
    turns: 5,
    bandage: ['bandage', 'rag'],
    clean: ['bandage'],
    stick: ['staff', 'club', 'torch', 'spear'],
    tie: ['tape', 'bandage', 'rag'],
    wash: ['alcohol', 'salve', 'water'],
    usedUp: ['bandage', 'rag', 'tape', 'salve', 'alcohol'],
    pill: 200,
  },

  // Blunt blows (E7, E8, E11): a blunt blow on the head, or one that takes `stun` of the struck
  // body's top hp at once, stuns it a turn; not twice running. A blunt blow that takes the last hp
  // knocks it out for `out` turns; it comes to with `comesTo` hp, cowed toward you for `cowed`
  // turns (a day).
  blunt: { stun: 0.25, out: 50, comesTo: 1, cowed: 250 },

  // Cover (E3, part 07 rule 29): the sum of what you wear's cover (a row's `cover`, in a
  // hundred), and what you hold's `coverInHand`, never more than `most`. A turned blow wears the
  // piece that turned it `wears` of the time.
  cover: { most: 60, wears: 0.25 },

  // Sleep's ladder (K1, K2, B12): tired at `tiredAfter` (above), weary at `weary`, sleepless at
  // `sleepless`. Sleepless, every `every` turns sleep takes hold against your will, weight
  // `weight` and 1 more for each `per` turns past sleepless: you collapse asleep `collapse`
  // turns where you stand, and wake tired. Sleepless, the vapour rises 1 every `vapourEvery`.
  // A sleep in a bed takes `slowSleep` turns depressed or worse (K4).
  waking: { weary: 1200, sleepless: 2400, every: 50, weight: 10, per: 100, collapse: 50, vapourEvery: 100, slowSleep: 150 },

  // Hard steps (B2): 1 energy every `hard` steps through water, mud, sand or scree, up a slope,
  // burdened, or with something large in your hands; a room left in flight costs `flight` more.
  steps: { hard: 5, flight: 1 },

  // Skin, air and heat (C5, 3.3). Wet `wet` turns after the water; wet that long, cold. Cold
  // ends `cold` turns after its cause. Burning takes 1 hp a turn, a burning blow, and wears what
  // you wear; smothering it takes a turn and `smother` energy. No air: 1 energy a turn, then 1 hp
  // a turn. Held: breaking free costs `free` energy and is strength against its weight.
  skin: { wet: 60, cold: 60, smother: 2, free: 2, iceHp: 100 },

  // Poison (H1): slight, 2 weakness for a dose of `slightTurns`; plain, 1 hp every `plainEvery`
  // turns until it has taken `plainTakes`.
  poison: { slightWeakness: 2, slightTurns: 100, plainEvery: 50, plainTakes: 3 },

  // Taking a residue to its grades (I5): 4 slight, 8 plain, 12 heavy, 16 grave; each grade's
  // word in TEXT.body.condition. Tartar: impure rest hp half as fast; polluted none, a step of
  // vigour back only for every two meals, will 2 lower against poison and sickness; toxic top
  // of hp 2 lower, a surfeit 1 in 3 after any tainted meal; putrid 1 hp every `putrid` turns.
  // Gall: the cuts on love (L4, 3.6); unloved a love every `unloved` turns. Indifferent holds the
  // gall at `indifferent` at least. Rotten meat doubles a taint (D7).
  grades: [4, 8, 12, 16],
  residues: { putrid: 200, unloved: 300, toxicTop: 2, polluted: 2, indifferent: 4 },

  // Stale and rotten meat (D7): stale, a surfeit `stale` of the time; rotten, half its meals, a
  // surfeit always, its taint doubled, the flux `rottenFlux` of the time; toxic, a surfeit
  // `toxic` after any tainted meal.
  meat: { stale: 1 / 3, rottenMeals: 0.5, rottenFlux: 0.25, toxic: 1 / 3 },

  // Sicknesses (H2, 3.5): each a course. `hidden` turns before it shows; it lasts `lasts` (null:
  // until cured); bouts every `every` for `bout` turns; its turn at `turn` (will against
  // `weight`, `washed` in your favour if the wound has been washed), then `wanes` turns waning.
  sickness: {
    surfeit: { hidden: 30, lasts: 200 },
    woundFever: { turn: 300, weight: 12, washed: 5, wanes: 100 },
    ague: { hidden: 200, every: 400, bout: 60, stageEvery: 3 },
    flux: { lasts: 600 },
    worms: { hidden: 300, rises: 1500, every: 300 },
    cough: { lasts: 600, coughs: 0.05 },
    fleas: {},
    sacredFire: { meals: 3, every: 300, after: 600 },
    dance: { steps: 300 },
  },

  // The mind (J4 to J8, J12): strain climbs `top` a turn at the mood's top (anguish), `fright`
  // more for each fright there, and falls `falls` a turn under `under`; at `crisis` you are in
  // crisis `crisisTurns` turns, and come out with the mood at `after` and `vapour` more in the
  // head. A dread fades a grade at most once in `fades` turns, after `faced` turns in its sight
  // and out again. A plain dread rolls will against `weight` as it comes in sight; lost, `barred`
  // turns barred. Triumphant `triumph` turns after a kill of your size or larger; mourning
  // `mourning` turns; nightmares `nightmares` sleeps, waking at `nightmareMood`; narcissistic at
  // `narcissistic` love. Content: will +`content`. The third crisis leaves you indifferent.
  strain: { top: 1, fright: 3, falls: 1, under: 0.5, crisis: 12, crisisTurns: 20, after: 0.6, vapour: 2, indifferentAt: 3 },
  dread: { fades: 300, faced: 20, weight: 12, barred: 20, near: 2 },
  triumph: 100,
  mourning: 600,
  nightmares: 3,
  nightmareMood: 0.4,
  narcissistic: 40,
  content: 1,

  // Madness (3.7): lunatic, a phantom about once in `lunatic` turns; fool, once in `fool`. A
  // false choice on one page in `falseChoice` from lunatic; demented, one in `lies` of the
  // attributes page's words a lie.
  madness: { lunatic: 60, fool: 20, falseChoice: 6, lies: 5 },

  // A treatment in the healing machine (G3, part 07 rule 51): `charges` of its battery and
  // `turns` turns lying in it, helpless; it refills hp, stops the bleeding, lifts a step of
  // pale, and mends one injury you choose (not a grave one) with its festering and fever.
  treatment: { charges: 3, turns: 50 },

  // Elements of magic weapons (E12): their chances in a blow, part 04's colours.
  elements: { thorn: 1 / 3, light: 0.25, madness: 0.25, weight: 1 / 3, lightning: 0.25, blindTurns: 2, confusedTurns: 3 },

  // Frights that weigh half (J2): at most once.
  halfFright: 0.5,

  // The mood, which those waves show: one hidden number, 0 (calm) to 1 (December 4: "the waves
  // should get stronger and fiercer if your mood shifts, if something scary happens", "going
  // through very calm (but still moving)"; sys/body/mood.js). Claude's rules and numbers,
  // provisional.
  mood: {
    waking: 0.1, // as you rise from your bed, and as you wake from a sleep in one (K4)
    dreamt: 0.5, // as you rise out of the dream
    // what frightens: added at once
    hurt: 0.1, // each point of hp a blow takes (E6: the built 0.3 a point, re-scaled to 10 hp)
    injured: 0.3, // an injury (E6)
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
    dark: 0.1, // no light where you stand (J2)
    sleepless: 0.1, // sleepless (J2)
    dread: 0.5, // a thing you dread, in sight (J6)
    lord: 0.7, // a lord awake in the room (J2)
    mourning: 0.25, // the mood never drifts below this while mourning (J7)
    friendly: -0.1, // a friendly animal in the room (J2)
    // more frights, at once (J2)
    noAir: 0.2, // each turn with no air, or on fire
    phantom: 0.15, // a phantom seen
    friendDies: 0.3, // a friendly animal dies in your sight
    lordWakes: 0.4, // a lord wakes in your sight
    lordTakes: 0.3, // a lord takes love from you
    // each turn it goes this part of the way there
    rises: 0.35,
    settles: 0.06,
  },
};
