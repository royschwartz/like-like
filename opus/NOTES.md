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

## F3

## Wave A body

## Wave A items

## Wave A environment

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
