# The opus fork: choices made

Roy asked for no questions (December 6): every choice the spec left open is made here, by
whoever built that part, as one line each. All of them are provisional until he says otherwise.
The spec's own defaults (`spec/questions.md`, `spec/10-join.md` section 4) are taken as they are
and not repeated here.

## Scaffold
- The fork is a copy of the main game at `opus/`, served at `/opus/`. Its title's second line
  reads "opus" where the main game's reads "v .2", so the two can be told apart.

## Architect
- The fork's code keeps only the esoteric edition; the archived original runs from the worktree's own `src/`, so its branches in `opus/src` are dead and go (F1).
- Every system's directory, text file, config file and test prefix is created in F1 and listed once in fixed index files, so parallel agents never edit the same lines; systems plug in through registries in `src/core/hooks.js`.
- All thirteen levels are built when a game begins (`g.levels`); only the level you are on runs, as built; lords' clocks run everywhere.
- The chamber is level 0's one room, at the 3 by 3's middle place; its hole at (3, 4) lands on level 1's middle room.
- Stairs pair by place: a `>` on level d and the `<` on level d+1 in the same place; the built mirrored-position rule is kept only as a drawing habit.
- One hole a room at most; fixtures (bed, chest, closet, machines, crystals) are keyed by square in `room.fx`, so a level may hold any number.
- Water is a room level over per-square heights, gas is per room, fire per square, as part 01 has them.
- Kind keys are lowerCamelCase (`goldenToad`, `softGrass`), as the built `stainedShirt`; colour names stay kebab-case (`deep-yellow`) and the field is spelled `color`, as built.
- The golden key lies inside the golden toad and its corpse holds it; the locket goes (join ruling 31).
- The stained shirt stays an item, its "inspect the stains" detail kept, waking no memory.
- The closet holds, besides the stained shirt and the rope, pants (three pockets) and a belt + holster; chest at (5, 1) and closet at (3, 1), the built defaults.
- The game's three lords are 09-levels' worked example: the Aware Lantern and the Numerous Mind on 11, the Double Heart on 12, slots in that order; the magic weapons as in that example (white spear 5, red axe 7, deep blue hammer 8, violet dagger 9, deep green staff 10).
- Stairs down on every boundary but 4-5, 8-9 and 10-11; beds on 2, 5 (with fleas), 7 and 9; squeezers on 2, 5, 7, 9; dynamite on 3, 4, 6, 7, 8, 10; tendencies, crystals and books per level as in ARCHITECTURE.md section 10.
- The importmap goes from index.html: sw.js already fetches every file fresh, and per-file versions would be a merge hotspot.
- Part 04's record of learned properties is kept across games by a `keep` event that main.js stores; the simulation never touches storage.

## F1
- The engine is `src/core/` and the built features are nine systems under `src/sys/`, which register with the engine from their own files; `game.js` is a front that imports `sys/index.js` first, so core never imports a system to register it.
- Two engine files call one system each through its api: `core/ways.js` (the rope you carry, taking it back) and `core/act.js` (the @ and the inventory button open the inventory). Items is the only system core reaches into.
- Hooks added to the contract where a built behaviour needed one: `fell` (a fall down a hole, before the turn moves: body lands you), `placed` (you were put on a square: an animal there makes way), `saw` (what sight remembers: corpses), `readout` (a square's own line before its terrain's: a lantern, a hole overhead), `logLink` (a gained thing's underlined name). ARCHITECTURE.md's end lists them.
- `beforeAct` answers are kept by each handler's `id` (`on(..., { id: 'mood' })`), and `afterAct` gets them all as one object.
- The worms coming back and grass regrowing stay before the animals act (`turn.animals`, order -10), as built, so every seed plays as it did; wave A life may move them to `turn.world`.
- The built streams of chance keep their built seeds under names (`fate`, `life`, `feet`, `wear`); any new name gets a seed from its letters.
- The built terrain kinds have two flags the contract lacked: `enter` (a door, stairs: a travel may end on them, never pass) and `meet` (bed, chest, closet, hole: walking into it opens it, so a travel takes its last step in).
- A heal, the "you are tired" line and a torch burning out are said only when the action has room for them (two lines an action, decision 83): a bleeding-feet heal could make a third line.
- An ability gained with the line that gained it ("gained new ability: dig for worms") still runs past two lines, as built; the fuzz test allows that one.
- The attributes page lost its memories half, so it is one page with no halves; its back stays shown, as built.
- The plain room west of the first room is the mother's room with her taken out and its far gap walled up; it is still made from the same draw, so the first floor's shape for a seed is as it was, but the toad's room no longer draws the bust, so its layout for a seed changed.
- The stained shirt keeps its `touched` mark from the closet (harmless; nothing reads it).
- Item kinds: the rope and the golden key are `tool`, the worms `food` (alive); a row's `wears` says it has a condition (weapons, clothing).
- Glyph characters chosen for things with built drawings, used only until or unless a drawing is missing: rope `~`, worms `,`, golden key `-`, corpse `%`, you `@`.
- Colours on the map (`--col-*`) are the abilities' tints in the dark look and darker shades in the paper look; `--ink-flame` is a new orange.
- Tests: the archived original's tests went (gen, the square inventory, observe/notice, the statue, the original toad page); rules, travel and the toad's were written again for seven-square rooms; the fuzz test plays the one game, 30 seeds.

## F2
- The level pictures use spec/opus-levels.md's own alphabet, every character predefined in `levels/legend.js`, so level agents copy rooms as drawn; a character whose terrain no system has defined stands as floor (inside) or wall (on the ring) until one does. This replaces the architecture's smaller core legend.
- Levels 2 to 12 are opus-levels' pictures exactly (generated from section 3 by script), with no animals or things; their ways down follow its table 2.2.
- A hatch (`0`) is a bare hole until the hatch is built; the slope and the abyss are plain ground for now (level 4 still has its rope hole down).
- The hanged tree's root (level 9 `w`) hangs down its hole as a rope that cannot be taken, so the way from 10 back to 9 works now.
- The two short ropes already hanging: level 4 `sw` fair (ruin 1), level 8 `nw` poor (ruin 2), 3 yards each; taken up, they keep their length and wear.
- The great door stands as wall until the lords' part defines it, so the throne room is shut; the levels test leaves it out of "every room reached" until then.
- Stairs may stand at a side's middle on the dungeon's edge (opus-levels puts them there); the levels test allows it where no passage is.
- Wall that touches no open ground is void, as the built shaped rooms had: narrow rooms draw as shapes.
- Grass is per square (`g` glowing, `p` purplish, `"` plain); the soft grass room's checkered glowing grass is drawn as built (glowing grass looks plain) and lights where it glows.
- Animals are kept in their room's list (`room.animals`), not in a level list: lookups by square are what the game does most; `animalsOf(level)` gives the level's in id order.
- Animal ids are `a1`, `a2`... in the order the level files place them; the golden toad is `a1`.
- The creature row's day keeps the built names (fill, gorge, steps, hp, hits, roam, stroll, away, lost, firstHunger, hungryEvery); the built `grass` chance is `toGrass`; `grazes` is whether `grass` is among its foods; `homeStock` says which stock its home must keep for it to live its day.
- Foods are a table (`defineFood`): a hungry animal takes its foods in order, eats the first it can where it stands, else walks to the nearest square of the first it could have; this keeps the toad's built meal (feast first, then worms from the ground, then grass).
- An animal lives its day only on the level you are on (`lives` checks its depth); levels you are not on are frozen, as built.
- The golden key is always in the toad's corpse (it is one of a kind and only ever inside the toad): the built "unless you have it" went.
- A corpse keeps the kind of animal it was (`corpse.kind`), for the meat to come.
- The golden door stands in the passage between the tower and the worm ground, drawn in both rooms; opened, both squares become an open gap and the passage's kind `open`. Animals never pass it locked.
- Only the chamber's chest and closet push and pull (part 01 rule 17, join ruling 32); the kitchen's chest stays put.
- The refrigerator, table, squeezer and healing machine are stub fixtures: a page with their name and nothing on it, a plain readout, a battery as data. Characters until his drawings are cut: F, T, S, H (Claude's).
- The chamber's closet holds, besides the stained shirt and the rope, pants with three plain pockets and a belt + holster, good; nothing in it or the chest is by chance any more.
- A fall that hurts you says the hurt, and what you land in only if both fit in two lines (the grass line is two lines long); the `fell` hooks answer with their line.
- The descend line follows the square you come to (grass or dirt), not a level's entrance.
- Level 1 leaves out, until their systems are built: the hare, the blind animal and the blue animal; hanged spiders, circle worms, naked snails; the crystals, the water and reeds (they stand as ground), the draught and nostrils; and every thing part 07 has not made (ladder, snare, club, hard hat, boots, satchel, plastic bag, staff, ball, bottle, bucket, rag, work gloves, knife, the kitchen chest's goods and the refrigerator's food, sack, lid, hatchet, shovel, blanket, jacket). It places what exists: sneakers in the lantern room; a half-gone torch, a belt + holster and a shirt (each fair, with the remains) in the tower; pants in the south-east hole room; the toad; the worms.
- Lanterns are where the pictures put them, in any wall; the built drawing places a lantern well only in a cave's top wall and the chamber's side walls, so those in other walls overlap their wall line a little until wave A art places them.
- Room kinds carry the colour opus-levels gives each; the sense page's colour is still worked out from what is in the room (environment may bring the kind's colour in). The soft grass rooms read his first room's sense lines and the worm grounds the toad's room's; every other kind has four empty slots.
- A level's `whole` is set when the game begins: level 1's is 2 now (the toad), until the other animals come.
- Seeds no longer change a level: the determinism test checks one dungeon for every seed and different play.

## F3
- Hp is 10 and you wake from a death with exactly 3 (or the top, if lower) and at least 3 energy; energy above its top after a waking is held, drains 1 every 50 turns and never comes back once spent (M3).
- The waking price (1) is paid as you wake, so a death at 1 love wakes you empty at 0; only a death at 0 ends the game.
- The last page is black (its slot left off), has no choices and no way back; a press restarts, and a game begun from the waking comes back at its title page, not the song.
- Rest is waiting: 1 hp for every 10 quiet turns, quiet meaning an action with no step, blow or effort, nothing hostile in sight, and not starved or worse; nothing is offered for it.
- "Still" is per action (set as each action begins, cleared by a step, a blow or an effort); breath counts still turns and starts again after any move.
- An effort needs the energy it costs, as the built push did: a push or a pull 2, a climb up a rope 2; slight efforts (a dig, a climb down) are never refused and cost nothing at 0.
- A throw is a blow for stamina: 1 energy; spent, it costs nothing and does at most 1.
- Hungry and starving are said each time they come (as tired is), not once a game; each step of vigour lost is said as it goes. All three are slots in his bracket form; winded and spent are plain stand-ins.
- You can eat only with room for a helping (a quarter of a meal); a corpse is eaten a meal at a time, its meat by size in `CONFIG.life.meat` (1, 3, 8), its taint the animal's own colour at slight weight.
- The empty-belly clock starts again whenever the belly has anything in it.
- Exhausted is weakness at 8 with no energy left: the collapse runs after the action that brought it (an `afterAct` at order -10), 50 real turns in which the world goes on and you are helpless; you get up with your top of energy if weakness is under 8, else die. A collapse sets the count of waking back to tired (K2).
- While you lie collapsed an animal's bite always lands and is not said; a bite in an action that has already said two lines goes unsaid. "you die", "[you collapse]" and "[you get up]" are said anyway (`sayAnyway` in core/log.js), letting go of the action's later lines to keep within two.
- The golden toad: a bite costs it 1; spent (after eight), it bites half as often for 1 and at no cost, and takes a step only every other turn; it gets 1 back in every 3 turns it does not bite, all of it asleep.
- An observed animal shows the body's first two words in 3.10 order: dying (a third of its hp or less) or wounded, spent, weakened or grown ("wounded weakened toad" as built).
- The state of mind is read from the mood alone for now (calm, anxious, afraid, anguish); anguish takes from the swing as afraid does. The tiredness line has no colour (O9: plain); the mind's word has its colour from table 3.8.
- What ails you on the attributes page: empty (order 40), then hungry or starving and the vigour word (42), then the built afflictions (50, moved from 40).
- The built afflictions count weakness as injuries would: a sprain 1 (plain), a broken bone 2 (heavy), cut feet 0 (slight).
- The mood's hurt is 0.1 a point of hp (re-scaled from 0.3 for hp 10), hungry adds 0.05 and starving 0.15 to what it stands toward, and only the first three ailments count; a sleep in a bed sets it calm.
- Work makes you hungry (D9): every 8 energy spent burns a twentieth of a meal.
- A level line (a stat, the top of hp, weakness) changed "once", "for good" or "until healed" is a dose with no end, lifted by a `lifts`; a dose on the mood holds it (adds to what it stands toward, sets its floor).
- The three residues are kept (I2's shares, I9's fifth that stays, the fall of 1 in 300 turns, a bed's 3 off the vapour) though nothing reads them yet; meat taints them.
- Taking hold (A9) draws from its own stream, `body.hold`.
- `woundAnimal` takes who killed (`by`, default `'g'`), and only your kills give love.
- A climb up is asked of a `refuse` hook from core/ways.js, so core still reaches no system but items.
- The price of the next waking is not shown on the attributes page yet (O3: left for wave A with the grave things).

## Foundation review

- Core gets the `blocks` hook ARCHITECTURE.md 2.2 promised: asked by `mayStand` and by your step; occupants still block through `blockerAt`.
- `canPass` weighs a body's size against `lets.body`; you are medium unless a `size` hook says otherwise (part 01: carrying something large makes you large).
- `enterLevel`/`leaveLevel` come with `'start'` and `'wake'` as 2.2 listed; a waking emits both even when the bed is on the level you died on, so a system can treat every waking alike.
- A rope's foot keeps the ground under it (`hole.under`) and gives it back when the rope is taken up, so grass or a later ground kind is never turned into dirt.
- Purplish grass with no `worms` stock gives no worms (it gave endless worms on level 2's worm ground); the stock the design gives that room is for its level agent to place.
- The sense page's stand-in sight ("blasted out of rock") is for caves only: a tiled room shows no sight until Roy writes one, never another room's line.
- Two lines an action: a dig's find and a fall's hurt make room over what came by itself during the action (`makeRoom`); a full-handed swap at a chest or closet and a pocket emptying say their extra line only if it fits. Found by random play on every level, not by the level-1 fuzz.
- Left as built, on purpose: the star does not close its own list by touch (the page covers it; the arrow does), and a hand holding the dagger cannot take the golden key without pockets (pants are in the closet).

## Wave A body

Part 08's build order 6 to 23, on F3's five. Every condition goes through the one effect form (`apply`); the words are part 08's (the mind's from The Way of Tarot, table 3.8), all stand-ins in `text/body.js`; every line Roy writes is a `[slot]`.

- The built afflictions are injuries now (`g.body.injuries`, one a place, F3's mounting); `g.afflictions` stays in core's state, always empty. `afflictions.js` is gone into `injuries.js`; `afflict(g, id)` still makes the built three.
- The built names stay for what the built causes make (F4): a fall's plain blunt leg is "sprain", a fall's break "broken bone", bare dirt's slight sharp leg "bleeding feet"; once an injury mounts or changes it takes the ladder's word ("broken leg").
- A fall's place is a leg 70 in a hundred, else an arm (F9); a broken leg is now a step of 3 turns (F5), and bleeding feet limp one step in three (a counter, not a roll), where the built ones slowed every step 2.
- A wound leaves an injury by one roll against part 08's F2 table (`CONFIG.body.injury.leaves`); a harm with no kind (poison, no air, putrid) leaves none; the killing blow always leaves one, plain at least, before you wake (M5).
- Injuries mend only while fed (vigour above starved) and not under part 04's dry, sick or repressed; twice as fast asleep in a bed (the sleep's turns counted again) and with `healing`; half festering.
- F5's "no climbing a rope" for a heavy arm or leg is a climb that costs double (4 energy): the frozen levels test climbs back up after many falls, and a hurt body is never stuck below. "No jumping" cannot be refused (core's hole page asks no hook), so a heavy or lame leg doubles a fall's chances instead (F9), and lame always lands badly.
- "Nothing large in your hands" (a heavy arm) is `hurtsOf(g, g).noLarge`, for items' carrying to read; not enforced here.
- Cold that comes only from starving counts no weakness of its own (D3's table already counts it); cold from water, ice, blood lost or the ague counts 1 (B6).
- Bleeding: one count of turns a body, a step of pale every 40 bleeding turns; each bleeding injury counts its steps, a plain one stanched after 2. A magic weapon's blood is a `bleeding` condition for 40 turns.
- Festering rolls every 150 untended turns of an open injury; a clean bandage or a wash prevents it, a rag does not; festering brings the wound-fever on that place.
- Tending is three acts and a pill, offered on the item page of the thing (`addChoices('item')`) when it would do something; each takes 5 quiet turns, stops if something hostile comes in sight, halves the time left once per act, and takes a point of weakness (once, however many acts). What tends is a list of item keys in `CONFIG.body.tend` (bandage, rag, tape, staff, club, torch, spear, alcohol, salve, water, pills); the bandage, rag, tape, salve, alcohol and the stick of a splint are used up, one of a count at a time.
- Knocked out you lie at 1 hp, not 0, because core's `checkDeath` counts 0 as death; any blow as you lie kills you, and you come to where you fell with 1 hp, nothing paid (E7, question 3's default).
- A helpless animal (stunned, knocked out, fainted) is marked asleep while it lies, so the built toad brain does nothing; `body.out` keeps how it was and puts it back. Walking into a knocked-out toad opens its page (attack kills it); its readout says "sleeping" until creatures read `helplessWord`.
- A knocked-out animal comes to after 50 turns with 1 hp, cowed for a day, and calm: it goes about its day if it has one, or sleeps where it lay.
- Fists knock out: killing the toad takes a blade, or its bleeding out. The built tests that killed it with fists were given a dagger (animals.toad, body.belly, body.love, log).
- Cover is read from item rows: `cover` (in a hundred, worn) and `coverInHand` (held); an animal's from its creature row's `cover`; at most 60; a turned blow wears a worn piece a quarter of the time. The world's harm (`by: 'world'`) is never turned.
- Strain climbs 3 more only for a fright of a plain size (0.25) or more landing at the top: a toad's bite of 2 is a slight fright ("a short fight does not strain you much"), burning or a wound of 3 is not. 12 strain is a crisis.
- What broke you is the last fright's source: an animal's attack event, the page you walked into (the toad's page the toad, the hole's heights), or what the skin said (fire, gas).
- A plain dread rolls will against 12 as its thing comes in sight; lost, steps toward it and striking it are barred 20 turns. A heavy dread bars the first blow only (you may strike back once it has turned on you), steps toward it within two squares, steps beside a fire, steps out of the light into the unlit.
- Bars on stepping use the `blocks` hook, so a barred step is silently no step; striking says "you cannot".
- Content (calm, fed, rested, nothing worse than slight) is the word a quiet game begins with, before calm (table 3.8): the attributes page reads "rested / content" as you rise.
- Each seat shows one word, its grade's; the rest of the mind's true words are listed with what ails you, only the heart's and head's words, narcissistic, mourning, indifferent, crisis and anguish (O2).
- At fool the mind reads calm and nothing is listed under the price of waking; the tiredness line still tells the truth.
- Demented lies on your page one look in five (a false mind word, a line dropped and a false one added), the same while you look; madness's choices and lies come from a hash of the seed, the page and the turn, so they draw no chance and look the same while the page is open.
- Phantoms (lunatic, about 1 in 60 turns; fool, 1 in 20) are drawn by the `cell` hook as the view's `thing` of an empty visible square (an animal's sign, or your own once the gall is at plain), read by the `readout` hook, and gone when you come beside them or leave; nothing stands there for the simulation. They never harm.
- A false choice is added to every page (but the waking, the end and the options) by registering on the first `newGame`, when every system has defined its pages; its choices are the hole's and the toad's own labels; taking one costs a turn and says `[nothing is there]`.
- The visionary's extra word is `extraWord(g, key, { true, false })` for the creatures' readouts to ask; nothing here changes an animal's readout but `modifierOf`.
- The heart's tax is applied in `gainLove` unless `why` is `'raw'`; repressed lets no love in; a lord's taking (`loseLove(g, n, 'lord')`) loads the gall 1 and frightens 0.3.
- The price of waking is shown under the state of mind (order 30), "waking 1" when you can read your love and "waking ??" when not, as love itself is.
- Words that come and go are said in his slots as `[word]` and `[no longer word]` (one form for nouns and adjectives until he writes them), where the action has room: the skin, sicknesses, weary and sleepless, the seats' words, anguish and the traumas. Hunger, breath, tiredness and injuries keep their own lines.
- An animal knocked out or stunned is said in a plain stand-in ("the toad is knocked out").
- The readout's modifier words for animals (bleeding, lame, cowed...) are added to core's `TEXT.readout.modifier` at load, from `TEXT.body.condition`, so core's readout can put them before a name (core text is frozen).
- A sleep collapse (sleepless) wakes you tired with your breath back, at 95 in a hundred at its first weight for will 0; a blow wakes you.
- Lousy you sleep half (half the hp back, half the injuries' double time, half the vapour off, no pale lifted) and leave fleas in the bed; five turns soaked drown them.
- A nightmare holds the mood at 0.4 for 2 turns as you rise (a mood dose), since a sleep's hundred turns would settle it at once.
- The dance: a still turn is a step to a free square by chance, and no breath comes back; music (`emit('body.music', g)`) or 300 turns end it.
- The cough counts its 600 turns only out of bad air: the environment answers the hook `body.badAir` (g, who) while you breathe smoke.
- The sacred fire is caught by eating: a food's `catches: [{ key: 'sacredFire' }]`, three meals of it to show.
- A treatment page (`openTreatment`, page `body.treatment`) draws 3 charges from the fixture's battery on its square through items' `drawCharge`, then you lie 50 turns helpless; it does not start short of charges.
- The confused stumble happens after the step's other `stepped` hooks (order 100): you step, then stumble beside it.
- Rooms that hurt: a placement type `body.aura` (prefixed, as new ids are), effects in the one form held while you are in the room (stats, mood) or landing each turn or `every` turns (hp, conditions, a sickness, no air, soaking, a festering risk).
- Built tests changed for behaviour this part owns: top (the falls and bare feet as injuries; energy after the killing bite's mark), body.belly, body.love, body.effects (content's will), body.mood (injuries as ailments), body.stamina and life (no bleeding out in the long bite counts), esoteric-pages (content, the waking line), log and animals.toad (a dagger to kill).

### Hooks and lines this part answers or asks (for the other systems)
- Asks: `body.badAir` (g, who) => true in smoke; `body.hardStep` (g, room, x, y) => true on a hard square (or a terrain row's `hard: true`); `burdened` (g) => true (items); `body.lordAwake` (g) => true; `body.lordInSight` (g, kind) => true (lords). Listens: `body.music` (g).
- Lines of the one form added: the three seats (`tartar`, `gall`, `vapour`: adds loads, takes eases to the floor), every sickness key (adds catches, lifts cures), and every `KINDS.conditions` word (a dose or until lifted).
- `apply` lets a line define `lift(g, who, effect)` (effects.js).

### For the level agents:
- Beds: `B` in a picture, `{ bed: [x, y], wake: [x, y] }` (core). Sleeping in one when tired makes it where you wake. A bed with fleas: `{ fx: [x, y], fleas: true }` on its square; you rise lousy.
- A healing machine: `M` in a picture (items' fixture), `{ fx: [x, y], battery: { charges: 4 } }` (core). Its page is the body's `openTreatment(g, room, x, y, ev)`: the items agent's machine bump should call it; 3 charges a treatment.
- A room that works on you: `{ 'body.aura': effect }` in a room's `put`, as many as you like. Examples: `{ 'body.aura': { line: 'mood', does: 'adds', much: 0.2 } }` (an uneasy room), `{ 'body.aura': { line: 'perception', does: 'takes', much: 2 } }`, `{ 'body.aura': { line: 'hp', does: 'takes', much: 1, kind: 'sharp', low: true, every: 30 } }` (something underfoot cuts now and then), `{ 'body.aura': { line: 'cold', does: 'adds', long: { dose: 60 } } }` (a cold room), `{ 'body.aura': { sickness: 'cough', hold: 8, every: 10 } }` (spores), `{ 'body.aura': { sickness: 'ague', hold: 10, every: 100 } }` (mosquitoes over still water), `{ 'body.aura': { air: false } }` (dead air: breath, then hp), `{ 'body.aura': { soak: true } }`, `{ 'body.aura': { festers: 0.5, every: 20 } }` (flies). Add `animals: true` to have the room's animals take it too.
- An animal placed already marked: the animal placer copies its fields, so `{ animal: 'goldenToad', at: [x, y], body: { taint: { color: 'light-blue', weight: 3 } } }` is a lunatic toad, `body: { injuries: { leg: { kind: 'sharp', grade: 'plain', since: 0, left: 300, tended: {}, bled: 0 } } }` a lame one, `vigour: -1` a weakened one.
- Crystals are the environment's; breaking one gives love through `breakCrystal(g, 'small' | 'plain' | 'great')` (1, 3, 6).
- Thorns, fire, water and gas are the environment's: they call `harm` (with `place` or `low`), `ignite`, `soak`, `breathless`, `catchSickness` from the body's api.

## Wave A items

- Part 07's whole catalogue is `KINDS.items` (sys/items/kinds.js): its tables A to M, 127 kinds and a pit, each with its sign, ink, size, numbers and words; the contract's ten kinds hold them (a bag is `pack`, rope, ladders, traps and dynamite are `tool`), and the sign on the ground is the row's glyph. Tools that strike (shovel, pickaxe, crowbar, sickle) are kind `weapon` drawn as `/`, so body's blow reads them.
- The built `spear` stays the wooden spear and the built `key` the golden key; part 07's steel spear is `steelSpear` ("spear") and its ordinary key `steelKey` ("key").
- Ready-made food (table K), dynamite and the three book bodies are rows here, as part 07 catalogues them (ARCHITECTURE 4.3 lets life, environment and magic add such rows): if a merged system defines one of the same keys, keep one row (defineKinds throws on a second).
- Descriptions: his where built; Claude's stand-ins from part 07's catalogue for every generic thing (marked in text/items.js); the eleven magic weapons' are his slots, `[RED AXE]` and so on, left off their pages. Choices are plain stand-ins; log lines his slots where part 07 names a slot, plain stand-ins elsewhere.
- Carrying: the pack on your back holds its things in `g.items` at `pack` (up to medium, six tiny as one) and large ones at `strap`; off your back it keeps them as its `inside`, and brings them out when it goes on again. A bag in the hand (sack, plastic bag, cooler, bucket) and a small holder (box, pouch, jar) keep theirs as `inside`; a thing you gain goes into the bag in your hand when nowhere else on you has room. Reaching into a pack or a bag takes a turn; a box in a pocket is at hand.
- A plastic bag is carried as a bag in the hand (large) whether or not it holds anything; part 07's "tiny empty" is left for later.
- Armour is put on by choosing to (never by picking it up); clothing and a pack go on by themselves as built. Leather armour, a mail shirt and a breastplate take 5 turns each way.
- Load: weights of all you carry, nested things too, a bucket of liquid 1 more. Burdened (strength x 0.4): a step takes 2 turns (`stepTurns`), and "burdened" on the attributes page (order 85). At strength x 0.8 the `blocks` hook refuses your steps, and the log says so; a gap in the wall is still passed (core's passage step asks no `blocks`).
- Wear in use: each blow of yours that lands (body's attack events, read in `afterAct`) wears the weapon in your hands by its row's `use`, three times as likely on a creature whose row says `hard`. A step is said where there is room; a thing broken is always said, over the action's later lines.
- A slow weapon's swing takes a second turn (an extra `endTurn` after the blow). Reach is an ability, "strike", on the row, at an animal you see two squares off in a straight line.
- Cover is a chance, as part 07 has it: `coverOf(g)`, and `turnBlow(g, ev)` for whoever strikes you (the creatures, the lords: wave B); a modifier gives part 08's `cover` line the same number once body defines it. Built bites (the toad's) do not ask it yet: animals is wave B's.
- Rope wears by climbs (8; a rope ladder 16): `climbs` on the thing, its `ruin` worked out from them (8 to 6 good, 5 to 3 fair, 2 or 1 poor, 0 broken). Core ties and takes back a rope with only its length and first wear, so a `beforeAct`/`afterAct` pair carries its climbs, wear and hook across. A poor rope parts one climb in four; a broken one at once: you fall as from a jump (the `fell` hooks), and it lies broken where you land (going up: the `refuse` hook, after body's).
- The hook throws the rope up from the square under a hole in the ceiling; at the top the rope and hook come back. Climbing a hook's rope wears it as any rope.
- Ladders: standing at a hole the ladder is `hole.ladder`, `hole.rope` is `'ladder'` (so core offers no tying and draws no rope), and the square under it is terrain `ladder`; laid across a hole it is terrain `bridge`. Up a ladder costs 1 energy, charged here (`how` 'ladder'), so body should not charge for it again; down is `how` 'ladderDown'. Standing a ladder in a room to reach high things waits for the high things (wave B).
- Lights: torch, candle, lantern, safety lamp, from one table (`light` in the row). Lit in the hands at a wall lantern, a lit light or a fire beside you, or with a match (used up); a candle and the lamps stay lit put down and light where they lie; a torch goes out (built). Nothing is lit standing in water (`isWater`: the level pictures' water kinds, or a terrain row's `water`).
- Batteries: an item with `charges`; a machine's `fx.battery` (F2's) taken out and put in, a turn each. The battery's lights are a row of eight marks, `■` lit, `□` not.
- Machines: refrigerator (8 things up to medium; runs while charged: "refrigerator, running, plain tile"; a charge a day of its level's own clock, on `turn.world`; nothing in it ages), squeezer (a one-helping hopper; `squeezeCharge` for matter), healing machine (lie down, choose the injury: 3 charges, 50 turns, then body's `treat`), the computer (terrain `computer`, a fixture; its page is his slot; the lords add the end), the table (as F2).
- A chest and a closet hold 8 things (rule 16); "put items back" goes when one is full.
- Vessels hold `liquid: { what, color, doses }`; filled from water on or beside you; what a liquid does is matter's, told by hooks (below). Through glass you see the colour: a vessel's sign takes its liquid's colour.
- Food: eaten through body's `eat`, a meal at a time, with half a slight weight of white a meal (join ruling 12), 1 stale, 3 spoiled. It ages carried and lying on the level you are on, never in a running refrigerator, half as fast in a cooler. A can of beans has a tab one time in two (`tab: false` needs a blade, 3 turns).
- Tending: a bandage or a rag lifts `bleeding`, a pill takes 2 weakness for 200 turns, through body's `apply`; used up only if it took (a line not yet defined takes nothing).
- Traps: set where you stand, armed once you step off; caught bodies are held by the `blocks` hook; an animal tries to break free every 5 turns, you for 2 energy a try ("break free"); a trap wears a step each time and stays sprung. Animals on the level you are on are caught at the end of their turn (`turn.animals`, order 50).
- Locks: a locked door's gap is terrain `lockedDoor` in both rooms from `levelBuilt` (a level file keeps its `d`; the levels test, which builds without `levelBuilt`, still walks through it). Keys, a crowbar (5 turns, 2 energy, loud) and an axe or sledgehammer (10 turns, loud, glass inside breaks one in four) open it.
- Dynamite: lit as a light is; its fuse 3 turns, the turn it is lit the first; it goes off in your hands too. The blast is environment's to answer (`blast` hook); until it does, the blast here harms 8 on its square and 5 beside, makes a great noise and a hole through dry ground over a room below.
- Small live things crawl out of pockets, an open satchel and an open sack at their row's pace (worms 40 turns); in a jar with holes or a pouch they stay; shut in a box, a tight jar or a plastic bag they die in 100 turns. Where they go is told by the `items.crawledOut` hook: nothing here puts them in the ground.
- Buried and sunk things (opus-levels): a level file's `hidden: true`; not drawn, not picked up, until three still turns on the square (one with a shovel in your hands) bring them up.
- Things lying on a burning square (environment's `room.fire`) wear a step a turn if they burn, but a magic weapon.
- Magic weapons: each colour's power is effects in the one form (magic.js `POWERS`) applied through body's `apply` on a blow that lands, thrown or shot too; what this system does itself is the hold through the next turn (light green, light blue), a square thrown back (deep blue) and one more burning harm (red). Lines and conditions not yet defined (bleeding, blind, confused, poisoned, cold, festering) take nothing until body or the creatures define them. Broken, one becomes the ordinary weapon it looks like (`ordinary`), its key changed and its old one kept as `was`.
- Changed built tests: items.test (one of a kind now includes the magic weapons; every weapon, armour and clothing wears; a rope's page ends with its condition); items.fixtures.test (a running refrigerator reads "running"); top.test (a pack's straps hold large things, part 07 rule 11; a rope's page ends with its condition).
- Exports added to no other system's api.js.

### Hooks this system offers others

- `items.splash` (g, { room, x, y, animal, liquid, coat }, ev): glass thrown broke on something with a liquid in it, or a coated weapon's blow landed. Matter.
- `items.drink` (g, dose, ev), `items.pour` (g, { room, x, y, liquid }, ev), `items.gas` (g, { room, x, y, gas }, ev), `items.mix` (g, was, added, ev) => mixed liquid: matter and environment.
- `items.power` (g, { color, element, place, room, x, y, animal }, ev): a magic weapon's power has come where its blow landed (fire lights what burns, light dries, venom kills small life...): environment and matter.
- `items.crawledOut` (g, { room, x, y, thing }, ev): a small live thing left you, hidden where it fell: life and matter.
- `blast` (g, { room, x, y }, ev) => true: environment takes over what dynamite does to a place.
- Api for wave B and the others (sys/items/api.js): `coverOf`, `turnBlow`, `loudness`, `guards`, `breatheGas`; `magicOf`, `isMagic`, `againstLord`, `lordHarm`, `wearOnLord`, `landPower`, `POWERS`, `BANE`, `KIN`; `squeezeCharge`, `isCold`, `chargesOf`, `fillVessel`, `liquidIn`; `trapAt`, `isHeld`, `holdAnimal`; `soak`, `soakFood`, `blast`; `standingLight` (reading by a light that stands by itself), `ladderAt`, `holeOverhead`, `everything`, `loadOf`, `isBurdened`, `hasTag`, `itemRow`, `crawlOut`, `wearByUse`.
- For art: an inventory choice of a magic weapon, a book or a filled vessel carries `color` (rule 83: "its name may be written in its colour"); the renderer draws item choices plain for now.

### For the level agents:

Placements in a room's `put`, all through registries; the keys are KINDS.items rows (`TEXT.items.thing[key]` is the name opus-levels uses).

- A thing on the ground: `{ thing: 'key', at: [x, y], ...fields }`. Inside a chest, closet, refrigerator or squeezer: `{ thing: 'key', in: [x, y], ...fields }` (the fixture's square).
- Names to keys where they are not the obvious lowerCamelCase: wooden spear `spear`; spear `steelSpear`; key (ordinary) `steelKey`; golden key `key`; belt + holster `belt`; leather armour `leatherArmour`; aluminium ladder `aluminiumLadder`; a bag of salt `salt`; a bundle of arrows `arrows`; a stick of dynamite `dynamite`; the pamphlet, first and second books `pamphlet` and `book`, third (large) books `largeBook`; the lantern (the item, "the first of three") `lantern`. The rest as named: knife, dagger, sword, longSword, greatSword, hatchet, axe, club, mace, sledgehammer, machete, staff, throwingKnife, sling, bow, brassKnuckles, boneClub, brokenBottle; redAxe, whiteSpear, lightBlueBow, deepBlueHammer, violetDagger, blackKnife, deepGreenStaff, lightGreenSickle, deepYellowSling, lightYellowSword, fleshMace; lid, woodenShield, steelShield, hardHat, helmet, mailShirt, breastplate, gauntlets; shirt, pants, sneakers, jacket, coat, raincoat, vest, lifeVest, boots, rubberBoots, workGloves, clothMask, gasMask, toolBelt, blanket; satchel, backpack, largeBackpack, sack, plasticBag, box, pouch, cooler, bucket; rope, hook, woodenLadder, ropeLadder; torch, candle, matches, lampOil, safetyLamp; battery; vial, flask, jar, bottle, wineBottle, canister, tank, pot, alcohol; canOfBeans, canOfFish, crackers, chocolate, jarOfHoney, driedMeat, soda, bread, cheese, sandwich, leftovers, milk; shovel, pickaxe, crowbar, sickle, whetstone, sewingKit, tape, fishingLine, handNet, bandage, rag, pills, ball, filter, flute; snare, jawTrap.
- Fields: `ruin` 1 fair, 2 poor (with remains: a step worse than it came); `burnt` (turns a torch or candle has burned: a half-gone torch 200, candle 150); `fuel` (turns left in a lantern's or safety lamp's fill, of 400); `charges` (a battery, 0 to 8; full when left out); `count` (arrows, matches, pills, salt); `fills` (lamp oil); `yards` 3 for a short piece of rope, `climbs` (else by its `ruin`); `liquid: { what, color, doses }` (a vessel with something in it); `holes: true` (a jar with holes in its lid); `tab: false` (a can of beans that needs a blade); `opens: 'id'` (a steel key: the lock it opens); `color` (a book: its school's, red vital magic, light-blue prayer, light-yellow divination; magic adds its acts); `pockets`, `pocketSize`, `thick` (clothing), `holsters: 2` (a belt); `inside: [{ key, ...fields }]` (what a sack, box, pouch, jar, cooler, backpack or large backpack holds: "a sack holding a can of beans...", "a box with a stick of dynamite in it", "the large backpack holding arrows..."); `hidden: true` (buried in sand or sunk in mud: found by three still turns on the square); `set: true, armed: true` (a trap already set: "a jaw trap, set at a crossing").
- A battery in a machine: `{ fx: [x, y], battery: { charges: n } }` (core's placer); a loose one `{ thing: 'battery', at: [x, y], charges: 8 }`.
- A lock: `{ lock: [x, y], key: 'id' }` on the square of a chest or closet (`Q`, `U`), or on the gap of a door in the ring (`d`, either room's side); lay its key `{ thing: 'steelKey', at: [x, y], opens: 'id' }` where the design puts it. Ids are the level agents' to name (`kitchenChest3`, `sealedCavern`...).
- Fixtures by legend, all mine to work: `Z` refrigerator, `P` squeezer (the squeeze itself is matter's), `M` healing machine, `Y` table, `$` the computer (level 12, `[1,1]`).
- A ladder standing at a hole needs no placement in opus-levels (they lie loose: `{ thing: 'woodenLadder', at: [1, 5] }`).
- Shown on level 1 by `test/items.catalogue.test.mjs` and the screenshots: a lit candle, a set jaw trap, the red axe, a violet vial, a battery, a backpack, a ladder, a can, a pamphlet and a helmet in the tower; nothing is added to any level file.

## Wave A environment

## Wave A art

## Wave A daily life

Part 05 built as `src/sys/life/` (clock, health, stocks, day, food, eat, corpses, worms, searches, hive, arise, habitat, tracks, dangers, busy). Every number is in `config/life.js`, every word in `text/life.js`.

- The three speeds run from one handler (`clock.js`, on `turn.animals` at order -10, where the built regrowth ran): each level keeps `level.sys.life.time`, the turns it has lived while you were on it, a sleep's hundred included; jobs (`job(name, fn, { every: 'turn'|'beat'|'day' })`) run in a fixed order. Arriving on a level starts its clocks again (it was frozen).
- Health (rule 86): a level's life is the points of its animals now, never above its whole; healthy at half or more and no living lord sleeping there (`life.barren` hook, for the lords to answer); `life.health` is emitted when it turns. A level made with no animals is healthy. Level 1 has only the toad placed (whole 2), so killing it makes level 1 barren until its level agent places the hare, the blind animal and the blue animal (whole 6).
- Only a healthy level grows anything back: stocks, eaten grass, the hive's honey. A stock taken to nothing comes back after its kind's `empty` (a day; worms 60, as built). Grass eaten to its last square now comes back from the edge of the bare patch, a square in 1,600 turns (rule 17); `CONFIG.life.grass.fromNothing` 0 turns that off.
- Animals leave seed (rule 19): the toad leaves the last worm and the last two squares of its grass unless it is starved (its lowest vigour). Life's tests changed to it.
- A helping of a live thing let loose (part 04 rule 29) goes back into a stock after 200 turns on ground fit for it and is gone after 20 on any other; worms dug and left on the purplish grass therefore return to the ground after 200 turns (Roy's "they lie where you dug" holds for that long). Worms lying in still water wait a day and become eels instead.
- Worms live under purplish grass and ash by rule (`on: ['purple', 'ash']`); a level file's own `on` wins (level 1's worm ground keeps `'grass'`).
- Food is rows of `KINDS.items` with `kind: 'food'` and a `food` record `{ meals, keeps, color, weight, ready, opens, also, meat }`; any system's row with a `food` record is edible (matter's plants and insects will be). The built worms' food is in life's own table (a quarter of a meal, slight, deep green).
- Food's words are written in `text/life.js` (`TEXT.life.food.thing/slot`) and copied into `TEXT.items.thing/slot` when life loads (food.js), since every item's name and description are read there (the contract test too); a clash throws.
- Table K's twelve ready-made foods and the dungeon's meat, egg, honey (a helping, small: carried without a jar until items makes vessels hold it), fish, eel and pulp. A can of beans needs a blade unless the thing has `tab: true`; bread is two sittings; soda takes 50 turns off the count of waking through body's `rest` line.
- Ready-made food leaves white at half a slight weight (join ruling 12); everything else its colour at its weight; a piece of meat its animal's taint.
- Eating takes time (rule 55): 5 turns a meal of what you carry, its share for less (a turn or two a helping), 10 a meal at a carcass; it is work that stops if something awake comes into sight, and nothing is eaten then. The corpse's eat no longer takes one turn (esoteric-abilities test changed); rest's hp comes in those turns as in any quiet turns.
- Stale and rotten (part 08 D7) call body's `surfeit` and `flux` lines through `apply`; until body defines them they do nothing. Rotten or spoiled food fills half and doubles its taint.
- Food's state words (fresh, stale, rotten, spoiled), how it is kept and how much is left are put on its item page after every action (`afterAct` in eat.js adds one passage marked `food`), since the item page is items'. Rule 55 also wants "rotten" in its brackets and before its name on the ground, as broken is: items' `brokenWord` could ask life's `spoilWord(it)`; left to the merge (items owns those lines).
- `> eat` on a food's page comes after the item's own choices (`addChoices`); `> cook` beside a fire and `> keep in honey` while you carry honey, on meat, fish and eels.
- Keeping (rule 56): a running refrigerator, ice and honey stop the clock; salt (`saltFood(it)`, for items' or matter's salt), smoke (100 turns within two squares of fire) a quarter as fast; cooking half; flies in the room twice as fast for meat. Meat lying on worm ground is gone into the worms in 20 turns, taint and all.
- Life draws the refrigerator's charge, 1 a day of its level's own turns, only while you are on its level (rule 54); the items system should not draw it again. A refrigerator with charge is `running(room, i)`.
- Meat gone past rotten (600) is worms (a helping a meal, founding a stock on dirt, grass, mud or ash); carried, the piece turns into worms in your pocket; in a box, worms in its place.
- Corpses: `{ kind, x, y, items, meat, age, taint, frozen, bones, cut, bloodless }`. Meat by size a quarter more or less a step of vigour. The readout says the state ("toad corpse, fresh, dirt"; "bones, dirt"; a kind with no name "corpse, fresh, dirt": esoteric test changed). Bones are drawn `;` in white. Twelve carcasses a level at most. Ice freezes a carcass.
- Cut meat is on the row while you stand on a carcass with meat and carry a blade (deep green, order 21), not in the corpse's menu, whose third slot was too narrow for it; the menu stays eat, take items, back.
- What a whole carcass gives (table 3.5): 320 turns uncut: a hive for a medium or larger grazer killed without blood (`bloodless` on the record's `sys.life` or the victim: creatures or body set it), a hornets' nest for a hunter (a creature row's `niche`), beetles for anything else; flies while it lies 100 turns old in the open; leeches a day after it lies in still water.
- Searches (part 04 rule 25) are life's: `dig` (built, purplish grass), and `life.digGround`, `life.searchGrass`, `life.turnStone`, `life.lookInWater`, `life.searchWood`, `life.searchCorners`, `life.searchClothes`, each learned by inspecting ground where its stock has something (the built `inspect`, extended past grass), each with a slot line of Roy's and a PLAIN "gained new ability: ..." after his. A search is offered only for kinds whose item row exists: until matter makes the small things' rows, only worms, fish and eels can be found. `life.found` is emitted as a thing is found (matter's stings and bites).
- Ability colours avoid sense's and wait's: dig ground deep green, grass light green, stone black, water deep blue, wood light yellow, corners violet, clothes flesh.
- The hive (`X`), the ant heap (`I`) and the hornets' nest are life's terrain kinds, fixtures you walk into (titled pages); the levels drawing them (3, 4, 6, 9) now have them. The hive holds 8 helpings in all (2 to start), a helping back in 60 turns with garden plants in its room or the next, four times slower without; taking honey with no smoke stings 1 hp. A lit torch in your hand or fire in the room is smoke.
- The ants carry off one thing of food lying in their room or the next every 20 turns, smallest first; the heap dug (3 turns) gives back a quarter, at least one.
- Arisings 3, 9, 10, 11 run by themselves where environment's grounds are (still water, ash, fire); gnats (4) and the scorpion under a stone (12) are `arise(g, room, what)` calls for environment and matter. No mosquitoes arise on level 1 (rule 69).
- Spoiled homes (rules 26 to 29): `habitatOf(g, room)` gives flooded (risen two levels, or water on more than half the dry ground), gassed, burning, burnt, fouled, haunted (a lord in the room or the next, from `g.lords`), crowded; `life.disrupted` as a room comes to one. An animal whose home room is alarmed (flood, gas, fire, a lord) is asked of `life.spoiled` (creatures may take it over), else it goes to the nearest fit room within three passages, then any, woken calm; with none it takes the stairs to the next level and waits there a stray, never by a way you took in the last 50 turns; the golden toad never leaves its level. The slow causes (eaten out, crowded) move it only where a fit room exists: with nowhere better the starving toad stays at its worms. Away from home in an alarmed room, it goes home.
- Tracks are kept on the passage object (`pass.sys.life.tracks`), yours from `enterRoom`, an animal's when it is seen in another room at the next tick; holding on a gap with a track gives the track's readout in place of the gap's own (rule 34). Perception under 10 reads only "tracks".
- Standing dangers: mosquitoes and leeches by their stocks, fleas by a bed's; their lines are slots, their effects body's lines (`ague`, `pale`, `lousy`), which do nothing until body defines them. Hornets sting within a square of a nest six turns in ten.
- Not built, left to wave B with these hooks: the five acts and quarrels, the chase table, friends and their gifts (creatures read `tracksAt`, `freshestTrack`, `taintOf`, `habitatOf`); an animal's sign drawn in its taint's colour (creatures' view reads `taintOf`); the recipe (rule 67: Roy's handcrafted levels for now); bait for any kind but the toad; leeches pulled off, a cooler's half-rate, meat charred in a fire.
- Tests changed for behaviour life owns: esoteric-abilities (eating at a corpse takes ten turns), esoteric-pages (the worms' page has eat), esoteric (a corpse's readout says its state), life and life.stocks (the toad leaves seed; a long wait keeps you fed; grass from nothing; the stock rule's ground). New: life.food, life.meat, life.health, life.search, life.habitat, life.hive.

### For the level agents

Placements, in a room's `put` list (types from `definePlacer`):

- `{ stock: kind, on?, now?, holds?, every?, taint? }`: a hidden stock. Kinds with numbers in `CONFIG.life.stocks`: `worms`, `leeches`, `mosquitoes`, `fleas`, `flies`, `beetles`, `ants`, `scorpions`, `livingSparks`, `eels`, `fish`, `lanternWorms`, `amorousBeetles`, `leafWorms`, `cicadas`, `ephemeralFlies`, `nakedSnails`, `poorMoths`, `treeWorms`, `hangedSpiders`, `danceSpiders`, `circleWorms`, `roundFish`, `constantFish`, `coldWorms`, `smallLions`, `lovers`. `on` is the ground it lives under: terrain keys (`'shallowWater'`, `'sand'`...), `'grass'` any grass, `'purple'` the purplish, `'bed'`, `'closet'`, `'chest'`, `'door'` (a passage), `'under'` (where a moved thing stood), `'carcass'`, `'bones'`, `'fire'`; left out, its kind's. Examples: level 2's worm ground `{ stock: 'worms', on: 'grass', now: 4 }`; "fish (3)" in a pool `{ stock: 'fish', on: ['shallowWater', 'deepWater'], now: 3 }`; "leeches (4) and mosquitoes (4)" `{ stock: 'leeches', now: 4 }`, `{ stock: 'mosquitoes', now: 4 }`; "fleas in the thief's den" `{ stock: 'fleas', on: ['floor'] }`; "circle worms under the chest" `{ stock: 'circleWorms', on: ['chest'] }`.
- `{ corpse: kind, at: [x, y], age?, meat?, frozen?, bones?, items?, taint? }`: a carcass the level is made with ("a fox's carcass, dead before you came; stale": `{ corpse: 'fox', at: [4, 5], age: 200 }`; the frozen elk: `{ corpse: 'elk', at: [3, 3], frozen: true }`; remains of one who came before: `{ corpse: null, at, bones: true, items: [...] }`). A kind not built yet is a medium carcass unless `meat` says; flies come to it by themselves after 100 turns of its age.
- `{ thing: key, at | in, ...fields }` (items' placer) for food: `canOfBeans` (`tab: true` for one that opens without a blade), `canOfFish`, `crackers`, `chocolate`, `jarOfHoney`, `driedMeat`, `soda`, `bread`, `cheese`, `sandwich`, `leftovers`, `milk`, `meat` (`of`, `age`, `taint`), `egg`, `honey`, `fish`, `eel`, `pulp` (`meals`). Spoiling food (bread, cheese, sandwich, leftovers, milk) belongs in a running refrigerator (`{ fx: [x, y], battery: { charges } }` and `{ thing: 'milk', in: [x, y] }`). Count a level's ready-made meals with `readyMealsOn(level)`; `test/life.food.test.mjs` checks each band against `CONFIG.life.readyMade` once its levels hold any (11, 11, 2, 0; at least 3, 2, 0 a level).
- Legend `X` is a hive (`{ fx: [x, y], honey, left }` sets its honey now and still to come; 2 and 6 as a rule), `I` an ant heap. A hornets' nest has no character: it arises from a hunter's carcass left whole.
- Nothing to place for arisings: still water, ash and fire do it themselves once environment's grounds stand there.

## Wave B creatures

## Wave B matter

## Wave B lords

## Wave B magic

## Level 0

## Level 1

## Level 2

## Level 3

## Level 4

## Level 5

## Level 6

## Level 7

## Level 8

## Level 9

## Level 10

## Level 11

## Level 12

## Between stages: Roy's fixes

- December 7, "the lanterns are sticking out of the walls" (on a computer, level 1's tower): the levels hang lanterns on every side of a room, and only the top room's upright walls and the caves' top walls were drawn right. Now a lantern is turned so its top faces its own wall (his pixels turned) and comes up to it from the room's side until it touches its ink; a cave's lantern off its top wall is on a square twice its own, so it can stand over the edge into the room (`lanternMask`, `lanternWide` in `esoteric/symbols.js`; the side 's' in `esoteric/edition.js`). The top room's lanterns, set in the line, and the caves' top-wall lanterns are as they were. `test/lanterns.test.mjs` checks all 45: each touches its wall, never crosses it, with none of its wall between it and the room. Wave A's art merge must keep this.
- December 7, "the letters should be much smaller - they can be smaller than the player icon, maybe 50% smaller for everything": every letter on the map (a thing with no drawing: c, ↑, [ and the rest) is half the size it was (`.map .c { font-size: 50% }` in `esoteric/edition.css`). Read as the map's letters only, not the log's or the pages' type. Wave A's art merge must keep this.
