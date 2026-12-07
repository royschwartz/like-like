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

## Wave A items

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
