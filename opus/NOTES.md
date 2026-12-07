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

## Wave B creatures

- Every kind of part 03's catalogue is a row of `KINDS.creatures` (63 kinds, 64 rows: the moon's pair is two; 53, 57 and 60 are part 04's), built from its record by `beast()` in `sys/animals/kinds.js`: what a record leaves out comes from its size (CONFIG.animals.size). Its sign: his drawing by number where one fits (48 birds, 1 bats, 4 the urchin, 25 the crayfish, 32 serpents, 45 the small toad), else the join's letter in the kind's colour; a missing drawing falls back to the letter.
- One brain, `'beast'`, for every kind but the golden toad (`sys/animals/brain.js`): each turn it settles its fear, wakes by its kind of sleep, notices you by its senses in four grades, reads its stance from part 05's table of temper against push (with part 03's size, fear and nerve), and does one thing: flee, keep off, watch, come, follow, play, stand, drive, hunt (its reach in rooms by stance; never off its level), or go on with its day. Each kind's nature is its own (`sys/animals/natures.js`, one entry a nature) and comes in at named moments (before, asleep, stance, day, struck, died, killed, noticed, bumped).
- An afraid animal flees whatever frightened it whether or not it has noticed you; a shy one that is not afraid, and you not in its room, goes about its day, and its roaming keeps out of the room you are in (no ping-pong through a passage).
- The golden toad keeps life's day and life's three foods, as built. Every other kind eats from the animals' own food table (`ANIMAL_FOODS` in `sys/animals/day.js`: graze, forage, carrion, worms, fish), so life's `FOODS` stays the toad's three and life's test is untouched; a kind may still list one of life's foods. Grazing does not strip grass (the toad's own grass food does, as built); a 'grass', 'forage' or 'fish' stock in a room, where life places one, bounds what is eaten there, and with none the ground gives.
- Hunger weakens and never kills (vigour down to -2, hp never below 1). Two meals running with nothing at all spoil its home: it moves its den to the nearest room of its level within its range plus one where one of its foods is; with none it is a stray. No animal changes level (part 05 rule 23 kept to the level, Roy's "no animal follows you between levels").
- An animal's day goes at its speed: a slow kind about its day moves every other turn.
- Placed awake (`asleep: false`), an animal is calm, about its day, not against you.
- Sheep behind their ram go where it goes, deep water and fire included (record 29).
- Signs (rule 23) are records on their squares (`room.sys.animals.signs`), made at placement: the blind animal's molehill where it is placed (it comes up there; its den may be elsewhere), the hare's form, the urchin's hoard, the beaver's dam at the den, a warren's three mouths, the little king's ring of dead ground. Read on the observe line ("form, grass") through core's `readout` hook, and given to the view as an `over` glyph with a character (^ " o * = .) in the kind's colour.
- Enemies (3.11) are fought on sight in their room unless afraid (the moon's dogs and the crayfish).
- Butchering: a carcass gets `yields = { hide: { size, grade, of }, bone, parts }`, the hide graded by how it died (rule 48: good at three sharp blows or fewer or none, fair to six, poor beyond or torn by animals, ruined where it burned), a long bone from a large carcass, and its one part (castor, heart, flipper, antlers...). Meat stays life's by size; a row's `meat` overrides it (bats a half, the phoenix none).
- Traps: `catchAnimal(g, a, hold)` (the animals' api) holds an animal where it is; it cries every 5 turns and breaks free by its strength against the hold (0.04 a turn at equal strength); `> free` on its page frees it (three meals of trust).
- The small things are a table of their own, `KINDS.small` (22 kinds: leeches, mosquitoes, fleas, flies, bees, hornets, beetles, ants, scorpions, lantern worms, hanged spiders, dance spiders, circle worms, naked snails, cicadas, eels, fish, the round fish, the constant fish, cold worms, lovers, poor moths), each a patch with a count and one rule (fasten, swarm, fleas, flies, nest, ants, web, glow, cling, hold, bite, stay), acting on you through `body.apply` with an `else` where part 08 has no line yet. Never drawn, never named by holding on a square.
- Search (light green, under the star only) is offered on any ground some small thing keeps to, once for each ground of a room, whether or not anything is there, so that its being offered gives nothing away; never on plain floor or grass (inspecting grass, life's, finds what keeps to grass). A found thing comes with you only if `KINDS.items` has its `item` row (matter's or items'); else it is found and left.
- Performance: what a room's masks, light and your sight are is worked out lazily once a turn per room, terrain masks and an animal's blocked squares are kept until the room's terrain changes, and the level's animals are listed without a regular expression. 1000 turns of a level with 20 to 26 bodies of mixed kinds take 150 to 250 ms in node.
- Words: every kind's name (the catalogue's), plain nouns, one-word states, doing and act words, sign names, plain stand-in log lines marked // PLAIN stand-in; every line of his (3.13) is a `[SLOT]`.

### Hooks left for others

- Environment: `animals.fire` (g, room, x, y, turns, ev): the phoenix burning itself, the useless bull's dung; `animals.ash` (g, room, x, y); `animals.douse` (g, room, x, y): the green lion puts out a lantern; `animals.gas` (g, room, kind, turns): the circular serpent's poison air; `animals.drag` (g, room, x, y): the great fish drags you into deep water; `animals.saw` (g, room, x, y): the playful beast clears a thicket square; `animals.cleanse` (g, room): the flesh animal's water clean a day; `animals.root` (g, room, x, y): the earthly pig turns a square (part 04's roots, buried things). Animals read `room.fire`, `room.gas` and the ground from the room's picture until environment defines water.
- Life: `animals.regrow` (g, room, patch, no): call `no()` to refuse a small-thing patch its regrowth on a barren level; `animals.flies` (g, room, corpse); stocks named 'grass', 'forage', 'fish' in a room are read and drawn from if placed.
- Items and matter: `animals.yield` (g, room, x, y, key): a thing an animal leaves (antlers, castor, sprig, fish, spine); laid down if `KINDS.items[key]` exists. `KINDS.small[kind].item`: the item row a found helping becomes (alive). `corpse.yields` for `> cut meat`. `catchAnimal` for traps. Crawling out of pockets is items' (part 07).
- Lords: `animals.crow`, `animals.scream`, `animals.breath` (g, room, animal): a lord that hears the cock or the breath goes home, the scream wakes them; `alarm(g, room, x, y, ev)` to call at a lord's dim sign; `standsBetween(g)` the brave friend that stands between.
- Art: `cell.thing.glyph.size` ('small' half a square, 'medium' two thirds, 'large' whole: rule 3) is not read by the painter yet, so every animal's letter is one size; `over` glyphs with a `char` and no `drawing` (the signs) are not painted yet.

### For the level agents:

Roy, December 7: "on average 3-5 gameplay elements total" a room, "which includes terrain features that impact player"; "some can be empty"; more only where many items are found or "rich eco system is being represented". Read a group (a pair, a flock, a pack, a warren, a cluster of bats) as one element; a room holds animals up to 6 points (small 1, medium 2, large 4) and the placer refuses nothing, so keep to it.

Placing an animal, in a room's `put` list:

```js
{ animal: 'hare', at: [4, 2] }                         // one, asleep at its den (its den is `at`)
{ animal: 'hare', at: [4, 2], asleep: false }          // awake and about its day
{ animal: 'sheep', count: 3, at: [2, 2] }              // a group: the first leads (the ram, the cock);
                                                       //   the rest on the free squares nearest
{ animal: ['blueDog', 'fleshDog'], at: [2, 2] }        // a mixed group: the moon's pair
{ animal: 'bats', count: 4, at: [5, 1] }               // a cluster hangs on the one square
{ animal: 'blindAnimal', at: [2, 3], home: { place: 'se', at: [2, 2] } }   // den in another room
                                                       //   (the molehill is at `at`)
{ animal: 'hare', at: [4, 2], roam: ['c', 'w', 'nw'] } // its range by day (the hare's ring)
{ animal: 'rabbit', count: 3, at: [3, 3], mouths: [[1, 1], [5, 1], [3, 5]] }   // a warren's mouths
{ animal: 'goldenToad', at: [5, 5], carries: [{ key: 'key' }] }   // what is inside it
// also: home: [x, y] (its den in this room, if not `at`); vigour: -2..2 (starved..fat);
//   friendly: true (a friend from the first); empty: true (drained by a lord); hidden: true
```

Placing small things (hidden; found by searching):

```js
{ small: 'leeches', n: 4 }                     // over all the room's ground its kind keeps to
{ small: 'hornets', at: [5, 5], n: 6 }         // a patch on a square (a nest)
{ small: 'fish', at: [3, 3], reach: 1, n: 3, holds: 3, every: 300 }   // reach: squares round it;
                                               //   holds: its top; every: turns a helping comes back
```

Animal keys (name, size, levels, how it lives): goldenToad (toad, medium, 1); smallToad (small, 1-7, pair); urchin (small, 1-6); blindAnimal (small, 1-6); hare (small, 1-8); rabbit (small, 2-7, warren); dormouse (small, 2-8); ermine (small, 2-9); thief (small, 2-8); bats (small, 2-12, cluster); fox (small, 2-8); blueAnimal (medium, 1-6, one in a dungeon, a friend from the first); blueDog, fleshDog (medium, 2-6, the pair); bird (small, 1-9, pair); blackBird (small, 2-12, pair); birdOfBranch (small, 2-9, pair); solarBird (small, 2-9, a cock and hens); whiteBird (small, 3-10); lanternBird (small, 3-10, flock); eagle (medium, 3-9, pair); birdOfHand (small, 3-9); birdOfNight (small, 3-10); greenBird (small, 4-10, pair); eternalBird (medium, 6-12, pair); phoenix (medium, 6-10, one); hiddenStag (large, 2-9, herd); elk (large, 4-8); horse (large, 3-9, herd); sheep (medium, 2-8, flock); goat (medium, 3-10); earthlyPig (medium, 3-9); playfulBeast (large, 4-9); uselessBull (large, 3-8); hangedOx (large, 4-10); ambiguousBeast (large, 4-10); beastOfTower (large, 6-10, one pair); horseOfRiver (large, 6-10); fleshFlower (medium, 6-9, rooted); fleshAnimal (large, 8-10); darkDog (medium, 4-12, pack); greatBeast (large, 4-9); glutton (medium, 5-10); jealousCat (medium, 4-9); mirrorCat (large, 7-10); amorousBeast (large, 5-9); greenLion (large, 5-10, pair); beastOfVoice (medium, 5-10, two or three); beastOfFace (large, 7-10); crayfish (medium, 2-10); beaver (medium, 2-8, pair); otter (medium, 3-9, pair); seal (medium, 6-10, three or four); greatFish (large, 6-10, deep water only); twinFish (medium, 6-10, the pair: place with count 2); fishOfMusic (large, 6-10); beastOfTears (large, 6-10); innerBeast (small, 6-10); thirstSerpent, sleepSerpent, bloodSerpent, doubleSerpent (small, pairs, hidden on their ground); littleKing (small, 7-12); circularSerpent (large, 10-12, one).

Small thing keys: leeches, mosquitoes, fleas, flies, bees, hornets, beetles, ants, scorpions, lanternWorms, hangedSpiders, danceSpiders, circleWorms, nakedSnails, cicadas, eels, fish, roundFish, constantFish, coldWorms, lovers, poorMoths. The worms stay life's: `{ stock: 'worms', ... }`.

To see a placement before it is in a file: `placeAt(g, depth, place, put)` from `sys/animals/api.js` (in the browser: `const api = await import('/opus/src/sys/animals/api.js'); api.placeAt(__likelike.game, 2, 'c', { animal: 'sheep', count: 3, at: [2, 2] })`).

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
