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

- His three files of December 6 are cut by the numbered boxes of `spec/art/` into `esoteric/sheet.js`, his pixels one to one, one bit: a pixel is ink where the mean of its red, green and blue is over 127, as `tools/his-drawing.py` thresholds. At that threshold drawing 35 is pixel for pixel his two-colour water file, so the water file is kept once, as 35. Where two boxes overlap (5 and 7, 18 and 23) a piece of ink goes to the box holding most of it.
- Not cut: 12, 24, 30 (specks), 13 (corner marks), 42 (the painting FORCE, the story layer): the join leaves them unused. Everything else is cut, the built ones too (2 stairs, 19 tile, 20 and 31 wall lines, 38/39 and 47/49 toad), for anyone who wants them.
- Drawing 1 is the built lantern's drawing exactly; the join gives it to bats and the Mind's bees. A carried lantern is drawn with the built lantern (`drawing: 'lantern'`).
- Names (`esoteric/drawings.js`): each number has a name by its use in the join and other names it answers to (`fire` 29, `gas` 22, `thorns` 40, `crystalWall`/`crystal` 37, `thornyWall` 17, `winding`..`winding4` 6, 7, 18, 23, `refrigerator`/`panel` 11, `table` 15, `basin` 16, `healer`/`healingMachine` 41, `hatch`/`crate` 34, `coil`/`serpent` 32, `ladder` 33, `seedling` 43, `bird` 48, `flier`/`bat` 1, `hearth` 14, `computer` 21, `rift`/`root` 36, `fungus` 44, `claw` 25, `water` 35). Composites put in order as they stand on his sheet: `squeezer` (16 over 15, the join's "15 under 16"), `toad` (38 over 39), `toad2` (47 over 49), `bars` (9 and 10 together). Lords: `lord-1`..`lord-11`, also `lord-mirror` .. `lord-guide`.
- Where the icons index's guess and the join differ, the join wins: 14 is the hearth (not a lantern), 17 the thorny wall (not fire), 29 fire, 34 the hatch/door (also answers to crate), 32 serpents (also answers to coil).
- Shown three of his pixels to one on the caves' 32-pixel square (coarse.js's rule); a drawing too big for its box with more of his to one (up to 8); a lord's sign fitted to its squares (part 06 table 3.1: 1, 6, 10, 11 one square; 2, 3, 5, 7 one by two; 4, 8, 9 two by two), laid four ways each way instead of twelve to keep it quick. A living thing with a size stands at its height (small half, medium two thirds, large whole) as near as two of his pixels to one allows (the built closet and lantern are at two), never larger.
- A glyph with a drawing and no colour or ink is drawn in the drawing's own colour from the join (fire red, crystal white, ladder wood...); before, neither meant chalk.
- The new walls of the ring: the thorny (17) and crystalline (37) walls are upright drawings cut a square at a time, a window further along for each square, turned a quarter where the wall runs across; corners, ends and joins are the halves of windows that meet in the middle. The winding wall uses windows of his four long lines in which the line runs from the middle of one side to the middle of the other (11 runs) or of the next (27 corners), found by rule along each line and kept as a table; they are turned and flipped by the square. A cave wall joins them, and stairs face the room through them.
- Deep water fills its square with a window of the inside of his pool shown two to one (at three to one its specks close up and its edge bit every square: it drew a pool as a jigsaw); the eight windows whose sides break least; turned and flipped eight ways by the square. Running water's window moves on each turn. Shallow water is his whole pool small in its square: puddles. Something standing in water stands over it (the water a layer under it); other ground still gives way to what stands on it, as built.
- A drawing that fills its square runs two screen pixels on under its neighbours (`data-fill`): the browser softens a mask's last row where a square ends between screen pixels, which drew a seam through every pool.
- Fire is three of his flames (29) put in order on its square, each flipped with the turn; gas is one wisp (22, 26, 27) or three when thick (`cut: 'thick'`), drifting with the turn. Fool's fire, smoke and steam are wisps in their colours.
- Grounds by the join: sand, salt crust, ash, embers, hot ground (flame ink), bare rock (black) and ant heaps (deep blue, two lays of dots) are the dirt dot in colour; straw is the grass in light yellow, villi its lower part (no tips) in violet; ice is the tile (19) in white; thorns and brambles 40; seedlings 43 and reeds 9 three to a square; roots and the tree's trunk 36 cut a square at a time; garden plants 5 or 8; mud, cracked mud, rubble, bones, shards, web and hives the font's characters in the join's colours. The slope is `/`, the abyss the built solid hole in black, a spout 36 in light blue (Claude's: no drawing of his fits them better).
- A system's glyph colour wins over the art's look colour; the shape is the art's for every terrain key in `looks.js`, even where the glyph names another drawing (the squeezer's row says 15; it is drawn as 16 over 15).
- What lies over a square (`cell.over`, ARCHITECTURE.md 5.1) is drawn as layers, all of them, in order, each its own element in the square (`render.js`, `.ly`), over the ground and its glints, under what stands there. F1 drew only the first in the glints slot.
- A thing of several squares (a lord) is drawn once, from the first of its squares in sight, on a box as big as the most squares it fills, set back to its anchor; its other squares draw nothing of their own. The anchor is the view's `anchor: [x, y]` where given, else the top-left of the squares seen holding it. `rise: n` draws a sign one square across and n more high, over the squares behind it (the Guide's).
- A dim glyph is drawn at the remembered strength; `flicker: true` blinks on and off in hard frames (no fade). A character's size: small 0.72, large 1.32 of the map's type, medium as the font has it (the golden toad's `t` stays as built).
- A coloured light (`cell.tint`, one of the eleven) colours the dirt, the walls and gaps it reaches, and dotted grounds, as the built magenta did.
- Page lines with `glyph` (one or a list) show each as a picture two of the type high before the words, drawn by the edition's painter, one bit.
- The study sheet (every cut drawing beside its number, its cuts and the three walls) is in the scratchpad, not in the game.

### For the level agents

Nothing in a level file is needed for the look: the art draws each square by its terrain key, as the legend writes it once its system has defined the kind. Until then a character stands as floor or cave wall (F2), and so is drawn. How each is drawn once defined:

- Ring: `#` cave wall (built); `H` the top room's wall (built); `W` winding wall (6, 7, 18, 23, white); `T` thorny wall (17, deep green); `C` crystalline wall (37, white; inside a narrow room the same); `L` lantern (built); `>` `<` stairs (built); `+` `n` `b` `d` `t` `r` `f` `x` `F` gaps, drawn empty, with whatever the environment's passage puts over them (bars 9+10 white, thorns 40, rubble `,`, water 35, fire 29, a door 34); `D` golden door (built); `G` great door (34 three side by side, white); `)` nostril, `R` rift, `S` spring: the cave wall with 36 along it (white, dim white, light blue).
- Ground: `.` dirt, `"` `g` `p` grass (built); `_` tile (built); `:` straw; `v` villi; `s` sand; `a` salt; `^` thorns; `&` brambles; `m` mud; `k` cracked mud; `,` rubble; `;` bones; `'` ash; `e` embers; `%` shards; `i` ice; `|` reeds; `y` roots; `w` web; `o` bare rock; `h` hot ground; `z` seedlings; `j` garden plants; `-` shallow water (puddles); `=` deep water; `~` running water (flows); `u` foul water (violet); `q` strong water (light yellow); `c` hot water (light blue, steam over it); `F` burning water (red, fire over it).
- Fixtures: `B` bed, `Q` chest, `U` closet, `O` hole (built); `Z` refrigerator (11); `P` squeezer (16 over 15); `M` healing machine (41); `Y` table (15); `$` computer (21); `*` crystal (37 cut to one, two or three teeth: the environment gives the crystal's glyph `cut: 'small' | 'plain' | 'great'`, from the `fx` size a level places, `{ fx: [x, y], size: 'great' }`); `0` hatch (34); `A` abyss; `/` slope; `J` tree trunk (36, deep green); `X` hive (`#`, light yellow); `I` ant heap (heaped dots, deep blue); `1` `2` `3` spouts (36, light blue).
- Animals, things and lords are drawn from their kind rows' glyphs (`char`, `drawing`, `color`/`ink`, `size`): place them with the existing placers (`animal`, `thing`); nothing more is needed from a level file.
- To see a room as the game draws it: `test/art.levels.test.mjs` defines every legend kind in its own process and paints every square of every level; any square drawn as a bare `?` fails it.

For the systems (the same, the other way): give a square `cell.over = [{ char, drawing: 'water', cut: 'shallow' | 'deep' | 'running', color }]`, `{ char, drawing: 'fire' }`, `{ char, drawing: 'gas', cut: 'thick', color }`, or any drawing by name; a lord's view `{ kind: 'lord', id, anchor: [x, y], glyph: { char, drawing: 'lord-N', color, span: [w, h], dim, flicker } }` on every square it fills, its dead body `cut: 'lower', color: 'dim-white'`, its crown on a page line `glyph: { char, drawing: 'lord-N', cut: 'upper', color }` and an empty slot `{ char: '_', drawing: 'tile', color: 'white' }`.

## Wave A daily life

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
