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

- The legend's grounds, waters and ways are terrain kinds now (`sys/environment/terrain.js`, `ways.js`, `crystals.js`, `passages.js`): straw, villi, sand, salt (`saltCrust`), thorns, brambles, mud, cracked mud, rubble, bones, ash, embers, shards, ice, reeds, roots, web, bare rock, hot ground, seedlings, garden plants; every water by kind and depth (`WATERS`: shallow and deep plain, running, foul, strong, hot, cold, black, burning); the spout; the rift, nostril and spring in walls; the tree's trunk; the crystal, hatch, abyss and slope. Hive, ant heap, computer, great door and the machines stay their owners'.
- The winding, thorny and crystalline walls stay the core's `wall` terrain (the frozen levels test wants every corner wall or rock); what each wall square is made of is read from the room's picture at `levelBuilt` and kept in `room.sys.environment.walls` (`walls.js`). The view says `cell.wall` ('winding' | 'thorny' | 'crystal') and `cell.wallGlyph` (drawing 6, 17 deep green, 37 white) for art to draw; holding on one says its name.
- Water: a picture's water stands at its level over heights, worked out so the picture is the rule-23 table's own: only shallow water, pooled (water low, the rest floor); any deep, awash (deep low, shallows floor, dry ground high). A level file's `water: { level, kind, under }` and `heights` win. Ground the water leaves is mud for a day.
- A stroke in deep water is two turns and 1 energy (2 in cold water); it soaks you and what you carry for 60 turns (`g.sys.environment.wetUntil`, each thing's `sys.environment.wet`), puts out a lit thing in your hands, lets a large thing in your hands go (wood floats, the rest sinks), and a live thing in a pocket goes one stroke in two. Things on deep water sink to `room.sys.environment.sunk`, not drawn and not picked up by stepping; `dive` (deep blue) brings the first up, a turn under water.
- Swimming over things does not pick them up: they are on the bottom. A thing that floats: the spear, the torch, the rope, or any item row with `floats: true`.
- Water finds its level once a beat through passages that let it (rule 30); a shut door bursts at a difference of 3; rubble passes it every second beat. Springs (`S`, or a `spring` placer) hold their room at the level it was made with unless placed otherwise; slow (200 turns) in the upper band, fast (50) below.
- Under water there is no air: 1 energy a turn, then 1 hp (part 08's rule), checked before the body's clock so breath is not given back that turn. A flooded passage is two strokes under water: about four turns and four energy with the strokes either side.
- Fire: per square, spreading each turn by table 3.9 (downwind doubled, upwind halved), crossing a passage only to fuel just inside, never onto water or anything wet. Burnt grass, straw, thorns, reeds, roots and plants leave ash; a web leaves dirt; a thorny wall burns to a plain wall whose thorns grow back in a day. Lasting fires: burning water (`F` inside) and the wall of fire passage. Fixtures do not burn (a bed burning would take a spawn point; left to part 07). Things lying on a burning square that burn (clothing, books, packs, rope, the spear, the torch, a rag, or a row's `burns`) are gone.
- You on a burning square: 2 a turn (burning) and you catch fire unless wet; burning, 1 a turn until water, a soaking, or `put out the flames` (red: a turn and 2 energy); beside three burning squares, 1 a turn. A wall of fire passage: a burning blow of 2 and you catch fire; wet, you cross unburnt once and are dry after.
- `burn` (red) is offered with a lit thing in your hands and fuel beside you; with several squares, the next tap says which (an aim, `environment.burn`). `light the torch` (light yellow) lights the torch in your hands at fire or embers beside you. Things thrown lit (a torch) do not light what they land on yet: items' throw strips `lit`; items may call `kindle(g, room, x, y, ev)` (1 in 2) from the api.
- Embers show red only where nothing else lights, and may relight fuel beside them (a quarter of its chance each turn). Ice beside fire melts in 5 turns to the water under it (`water.under`, cold by default).
- Gas is per room by puffs; the six airs are `KINDS.gases` rows (color projected, wisp colour, weight, fades, blinds, noAir, thickNoAir, cough, wets, ague, dose, explodes, putsOut) so matter's essences can be rows too. A release over a dose keeps a dose and pushes the rest on at once (rule 40). Twice a beat: the draught, holes (light up a hole in the ceiling of the level above, heavy down a hole or stairs), creeping. Sources: fire smoke, the stagnant mire's marsh air, the low room's dead air (by kind), rifts (`R`: marsh air upper, fume middle, dead air deep, unless placed), a hot bath's steam held thick (opus-levels has the bath's steam hide the room, so thick, not part 01's thin), dead air from a sealed cavern the first time its door opens, dust from dynamite, a puff of marsh air from the empty lake's crust at each step.
- Bad air after its delay (10 turns for you): dead air thick, or thin where you stand low, and thick smoke are no air. Thick smoke, steam, fume and dust leave you seeing one square (every square but yours opaque, through the `opaque` hook). Steam soaks; marsh air thick, the ague one beat in ten; smoke, fume and dust the cough; thick fume a plain deep yellow taint every 10 turns. A live thing you carry dies at once in air without air in it. A flame goes out in dead air that touches you; thick dead air puts out the room's lanterns.
- Marsh air at a flame (a burning square, a lit lantern, a lit thing in your hands): thin, a flash (gone, loud, a fright, a slight burn to you if you hold the flame or stand high); thick, a blast (5 burning to every body in the room, you catch fire, every fuel square alight, lanterns out, doors burst, a great noise, the marsh air next door goes off a turn later). A mire with a lit lantern so never gathers a blast.
- The draught runs between a level's two nostrils (`)`), from the one farther east (then farther south) to the other by the shortest way through passages that let air past, north, east, south, west first where two ways are as short; this gives levels 1, 2, 3, 5 and 6 exactly as spec/opus-levels.md draws them. Level 7's goes by the rift room, west of the empty lake, which needs `{ draught: 'w' }` in its `c` room (for the level agent). No draught where the tendency says none (the black sand, the sealed cavern, the dead water, the domain), or a nostril is stopped or drowned. The empty lake's is strong (two puffs).
- Light comes through a passage only from a room whose own light reaches its gap there (a source within its reach of the gap or the square inside it; what stands between is not weighed, for speed), in red where that light is fire (rule 22). Crystalline walls carry light 1 further, a crystal 2, salt or ice 1, at most 3 (the torch's too). Crystals give 1 of their own (white); burning squares 3.5 and burning water 4.5 (red); embers 1 where nothing else lights; fool's fire 1.5 one turn in three over marsh air in the dark.
- Lanterns are lit or cold; `lanternAt` now answers only for a lit one (what items' torch is lit at), `lanternOn` for any. `light the lantern` / `put out the lantern` (light yellow) is in the star's list only, not on the map's row (the chamber's lanterns are beside the bed). Thick dead air, a blast and water to the roof put lanterns out.
- Passages (`passages.js`): every kind of table 3.6 is a `KINDS.passages` row with its `lets`, and its gap square a terrain while it stands so: `shutDoor`, `bars`, `rubbleGap`, `thornGap`, `floodedGap`, `fireGap`; open, narrow, raised bars, an open door and a thorny wall's gap are the built `door`; a secret passage is plain wall (drawn and read as wall) until dug. A door starts shut (a placer may say open), opens by walking into it (a page: `open`, or `unlock` with its key), and is shut again from just inside it (`shut`, deep blue). Locked, or opened only from the other side, it says `locked` and does not give.
- Bars rise from the side the level names, or either; three turns, loud; then `raised` for good. Rubble is cleared by hand in 10 turns, 5 with a pickaxe in your hands, 2 energy, loud.
- Carrying anything large that you do not wear (the rope, the spear) you are large (`size` hook), and a narrow passage stops you; worn clothing does not count, though clothing rows are `large`.
- Thorns (and brambles, thorny walls, a thorn-choked passage, the gap in a thorny wall) scratch: in them the leg one step in two, beside them the arm or the leg one in four; a covered place is not scratched and its covering may wear a step (one in five in, one in ten beside). The scratch is part 08's slight sharp injury through `apply` with the place as its line ('leg', 'arm'); until the body defines those lines, a point of hp (`hurt` in water.js). Brambles add a taint of their colour (slight, plain from level 8).
- No animal of the built game walks into thorns, brambles or deep water: those rows have `creature: false`, so the toad's paths go round them. Creatures (wave B) may give small kinds and swimmers their own way through. Fire blocks animals through the `blocks` hook.
- Grounds: mud, sand, rubble, roots, webs and thorns take two turns a step; mud holds you a third one time in ten, a web a third always; rubble and bones are loud (3), straw and shallow water soft (2); embers burn bare feet, shards cut them (the built bleeding feet), a shoe wears one step in four; ice slides you a square further the same way; salt slows a step while your feet bleed; 20 turns on ice, cold; on hot ground, hot (and wet dries twice as fast). Strong water bites the legs every 5 turns, cold water chills at once, hot water ends cold; a bath's hot end (a placer) scalds each turn.
- Falls: the body rolls a fall; `landingOf(g)` is its factor (0 in deep water, 0.5 on soft ground or a pile of clothing, 1.5 on hard), for body's `fell` to multiply (not wired here: body owns the roll). Landing in deep water soaks you.
- Noise: `roomsHearing(g, noise)` gives the rooms that hear a noise by the join's grades (2 soft: its room; 3 loud: rooms joined but by a flooded passage or a shut door; 4 great: the level), crystalline walls a reach further, villi a reach less, the falls drowning their room and those beside. The built `heard` handler (animals) still wakes only your room's sleepers; creatures (wave B) read `roomsHearing`. This system makes noises: wading, bones, rubble, straw, a door opened, bars, rubble cleared, a hatch, the slope, a crystal struck, a flash, a blast, dynamite, digging.
- Crystals stand as fixtures (`*`), small unless the level says (`{ fx: [x, y], size }`): hp 2, 4, 8; walked into, struck with what is in your hands (a blow's energy), ringing (loud); broken, love 1, 3, 6 through `gainLove`, shards on its square and one beside.
- The hatch (`0`): walking into a shut one lifts it (two turns, loud) and opens the hole's page, so the frozen levels test still finds jump there; the hole's page has `shut the hatch`. The abyss (`A`): one hole record for the room, moved to the square you walk into (unless a rope hangs from it); you land on the same square below. The slope (`/`): walking into it takes you to the other end, at the same place and square a level down or up, out beside it; 6 turns, 1 energy, loud. `look down` is on a hole's page only when something stands or lies in the light below.
- Dynamite is a row in items' table (`kind: 'tool'`, small, `/`), its words in TEXT.environment and lent to TEXT.items at import when items has none. `light the fuse` (red) with a flame in your hands or fire or embers beside you, not wet and not standing in water; the stick stays where it is (carried, it goes off in your pocket); the fuse burns on every level (3 turns), out in water, at once in fire. The blast as rule 81: 8 / 5 / 1, fuel beside alight, marsh air set off, lanterns out, doors burst, a crystal beside broken (its love yours), 4 dust; a bare hole through dry floor or high ground with a room below (rubble under it, 5 to a body there, what lay there falls), else a pit (a low square of rubble); one hole a room, so a second blast leaves a pit; over the throne room it only scorches.
- Digging through (rule 18): with a pickaxe in your hands (`pickaxe`, or an item row `digs: true`), standing just inside a side's middle with a room beyond and no way through: a winding wall 20 turns, a cave wall 40, a secret passage's thin wall 10; 4 energy, loud; a new open passage. Built, crystalline and thorny walls are not dug. `cut back the thorns` (deep green): a blade (an item whose blow is sharp) clears thorns beside you or a thorn-choked passage, in 2 turns with a machete or a sickle, 6 with any other; it grows back in a day.
- Room kinds: part 01's eleven that no level holds yet are added (straw field, home, constant source, great vessel, room of wind, athanor, black water, wall of fire, cage, wheel, temple), and every kind has its record: range, peak, sign, habitats, and what this system reads (`heard`, `smells`, `air`, `drowns`, `sealed`, `temple`). The twelve tendencies have their favours, forbids and changes (table 4.3); `changesOf(level)` reads a level's, the first winning.
- The sense page (rule 74): each line the first written of what is in the room now (fire, smoke, fume, steam, dust, dead air, marsh air in the dark, a flood), the kind's, then the level's first tendency's (48 new slots). What is heard next door, with its side: the young river is his rumble; the falls, a rift, the athanor, the echo, a machine, something asleep are slots. His breeze is said for every room on a level's draught, from the side the air comes in (his line for that slot, as part 01 3.11 has it); smells carried down the draught are slots; an open hole gives the slot of what is heard below. The toad's room on level 1 now says the breeze from the south.
- The sense page's colour follows rule 72: a lord's (other systems give it through `projectedBy(fn)`), something hostile, fire (red), a thick gas (its colour), an animal, the room kind's own colour, then the built fall-backs (way down, way up, grass, a lantern), else black. The glowing, worms and built entries are gone into the kinds' colours.
- Tests changed for behaviour this system owns: esoteric-pages (the young river's page is its kind's light blue; the toad's room has the breeze; the colour test uses a room of no kind for the fall-backs), esoteric (stairs' inside square is any open ground, bones too), life (`legal`: any open ground an animal may stand on), items.fixtures (the lake of fire's rope foot is bare rock again), environment.light (lanterns over any open ground). New: `environment.world.test.mjs`, `environment.elements.test.mjs`.
- What comes by itself while the world turns (water coming or going, a flame out, the air going, a flash, a thing in your pocket dying, a fuse out, catching fire) is queued and said at `turn.after`, after the action's own report, only if it fits the two lines (`later` in state.js). Random play on every level (77,000 actions with this system's abilities mixed in) says no third line but the built "gained new ability" one.
- A crystal drawn on the square just inside a passage (level 1's lantern room, (3, 5)) would stand where you arrive: it stands on the nearest open square instead ((3, 4)). The level 1 agent may move it in the file.
- Dynamite leaves a hole only where the square under it on the level below is open ground; over rock, a wall or a fixture below, a pit.
- Export added to items' api: `setLit(it, on)` (water and dead air put a flame out; fire and embers light a torch).
- Left, and why: running water carrying what floats, dams and sluices, drains placed by default (no level holds a drain yet), strong water wearing things and eating bars, fire then water cracking rock, steam scalding where it is made, dust under large bodies, rot's fume (life's count), what lives in water finding waders (matter), a cover laid over a hole (items), the chimney and the wheel (no level holds them), the great door, its slots and the computer (lords). Scratches on animals and a swimmer's blows landing half as often are for creatures and body.

### For the level agents:

The pictures' characters are all live: draw rooms as spec/opus-levels.md draws them. What they make now:
- Ring: `#` cave wall, `W` winding wall, `T` thorny wall, `C` crystalline wall (each a wall, its make read from the picture), `L` a lit lantern, `)` a nostril, `R` a breathing rift, `S` a spring; passages `+` open (in a `T` wall, a way through thorns), `n` narrow, `b` bars, `d` a door (shut), `t` thorn-choked, `r` rubble, `f` flooded, `x` secret (a plain wall until dug), `F` a wall of fire, `D` the golden door, `G` the great door (lords), `>` `<` stairs.
- Ground: `.` dirt, `"` `g` `p` grass, `_` tile, `:` straw, `v` villi, `s` sand, `a` salt, `^` thorns, `&` brambles, `m` mud, `k` cracked mud, `,` rubble, `;` bones, `'` ash, `e` embers under ash, `%` shards, `i` ice, `|` reeds, `y` roots, `w` web, `o` bare rock, `h` hot ground, `z` seedlings, `j` garden plants. Water squares are low: `-` shallow, `=` deep, `~` running (a stream's bed), `u` foul (deep), `q` strong, `c` hot (deep), `F` burning water (it burns for good). A room with any deep water stands awash: its dry ground is high, so draw shallows (`-`) only where you want the edge wet. `1` `2` `3` the fountain's spouts.
- Fixtures and ways: `*` a crystal (small unless `{ fx: [x, y], size: 'plain' }` or `'great'`), `0` a hatch (its hole as any `O`), `A` the abyss's squares (one 3 by 3; land on the same squares below), `/` the slope (a `/` at the same place and square on the level below is its foot), `J` the tree's trunk.
- Room fields: `water: { level: 0..4, kind: 'plain'|'foul'|'strong'|'hot'|'cold'|'black', under: 'black' }` and `heights` (7 strings, `_` low, `.` floor, `^` high) override what the picture gives; `under` is what ice melts to (level 11's frozen lake: `under: 'black'`).
- Placements (`put`), each its one key:
  - `{ door: 'n', locked: true, key: 'kitchenKey', opens: 'inside', open: true }`: the door on that side of this room (locked: the item of that key opens it; opens from this room only; open as the level begins).
  - `{ bars: 's' }`: the bars on that side rise from this room only (level 2's tower: `{ bars: 's' }` in `w`).
  - `{ spring: [x, y], top: 1..4, every: turns }`, `{ drain: [x, y], open: true, every: turns }`.
  - `{ rift: [x, y], air: 'fume'|'marshAir'|'deadAir', breath: 4, every: 60, feeds: 'n' }`: a rift in that wall square (it becomes one); `feeds`: it feeds the wall of fire on that side, gives the room no gas, and stopped, the fire dies (level 5: `{ rift: [2, 0], air: 'marshAir', feeds: 'n' }` in `e`).
  - `{ nostril: [x, y], way: 'in'|'out' }` where the default (in at the nostril farther east) is wrong; `{ draught: 'w' }`: the side the draught leaves this room by (level 7: `{ draught: 'w' }` in `c`).
  - `{ gas: 'marshAir', puffs: 3 }`: gas standing in the room when the level begins.
  - `{ brambles: 'light-green' }`: the colour of this room's brambles (the taint their scratch carries).
  - `{ hotEnd: [x, y] }`: the bath's hot end, which scalds (level 5 `c`: `{ hotEnd: [4, 4] }`).
  - `{ thing: 'dynamite', at: [x, y] }` or `{ thing: 'dynamite', in: [x, y] }` (items' placer, this system's row). A thing placed on deep water sinks to the bottom: you dive for it (the flesh mace on the bath's bottom: `{ thing: 'fleshMace', at: [4, 4] }`, if items makes it).
- Automatic, nothing to place: a sealed cavern's dead air when its door first opens; a low room's dead air and a mire's marsh air by the room's kind; a bath's steam; the draught from the two nostrils; burning water and walls of fire burning; crystals' light and hp by size; springs on every `S`.

## Wave A art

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
