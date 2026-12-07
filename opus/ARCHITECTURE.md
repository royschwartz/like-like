# The opus fork: architecture

The contract every agent after the architect builds to. Paths are relative to `opus/` unless
they start with `spec/` (the spec sheet, `/Users/royschwartz/like-like/spec/`).

Authority, highest first: the frame's section 4 (`spec/00-frame.md`), the join
(`spec/10-join.md`; its section 5 holds the shared numbers), the parts (`spec/parts/`), the
levels sheet (`spec/09-levels.md`), the defaults in `spec/questions.md`, then this file.
Where this file fixes a choice the spec left to chance ("one game in N", "drawn"), the choice is
in section 10 and holds for every agent.

Glossary used below. **You**: the player, whose state is the game object `g`. **Body**: you or
an animal or a lord, anything with `hp` and `energy`. **System**: a directory under `src/sys/`
with its own text, config and tests. **Core**: `src/core/`, the engine every system plugs into.
**Kind table**: a table of rows keyed by a kind key (`KINDS.items.dagger`). **Frozen**: no agent
edits it after the stage that made it, except as section 6 allows.

---

## 1. Module layout

### 1.1 The tree, once F1 to F3 are done

```
opus/
  index.html            no importmap (F1 removes it; sw.js already asks for every file fresh)
  sw.js, style.css      as built
  ARCHITECTURE.md       this file
  NOTES.md              one line per real choice, under each stage's heading (section 9)
  src/
    game.js             facade: re-exports newGame, act, view and the helpers tests import
    text.js             re-exports { TEXT, isSlot } from ./text/index.js (old import path kept)
    config.js           re-exports { CONFIG } from ./config/index.js
    rng.js grid.js fov.js path.js        pure helpers (fov.js and path.js take arrays, not terrain: 2.9)
    render.js input.js main.js marks.js palette.js   the screen (rules-free)
    core/
      hooks.js          every registry and registration function (section 2)
      kinds.js          KINDS and defineKinds (section 4.3)
      state.js          makeState, newGame, restart, rngOf
      world.js          terrain table, setTerrain, room masks, square helpers, places
      log.js            say, canSay, sayUnbidden, logView
      sight.js          light, sight, see, roomTint (lights and blockers come from hooks)
      turn.js           endTurn: the order of a turn (2.4)
      act.js            act, takeAction, move, step (2.5), wait
      travel.js         plan, travel, look
      pages.js          openPage, page options and runs, back, eventAct, pressOut
      menu.js           the four-slot menu (options over a page, the corpse's menu), settings
      abilities.js      the row and the star's list (2.6)
      observe.js        thingAt, readouts (2.8)
      attributes.js     the attributes page, from providers (2.7)
      ways.js           holes, rope, stairs, climbing, moving between levels (F2 rewrites)
      view.js           view(g) (section 5 and 2.10)
    levels/
      index.js          imports level-00 .. level-12 in order (F2; frozen)
      plan.js           the fixed dungeon plan (section 10), checked against the level files (F2)
      legend.js         core legend characters (F2)
      load.js           buildLevel(g, file): picture + placements -> level object (F2)
      level-00.js .. level-12.js     one file per level (F2 writes all; level agents replace)
    sys/
      index.js          imports every system in this fixed order (F1; frozen):
                        waking, items, body, environment, life, animals, matter, lords, magic
      waking/           the song, the title, the dream, rising (built; frozen after F1)
      items/            carrying, condition, things on the ground, throwing, inventory and item
                        pages, chest/closet and push/pull, torch, golden key and door, cutting rope,
                        the item kind table, machines as objects (F1, F2; wave A items)
      body/             hp, love, energy, belly, weakness, the mind and mood, afflictions then
                        injuries, death and waking, beds and sleep, combat, effects, end screens,
                        attributes providers (F1, F3; wave A body)
      environment/      sense page, lanterns, terrain kinds beyond the built, passages, water,
                        gas, fire, noise reaches, crystals, room kinds, tendencies (F1 sense and
                        lanterns; F2 room kinds; wave A environment)
      life/             the day of an animal, stocks (worms), growth, level health, corpses,
                        meat and food, eating, digging and inspecting ground (F1, F2; wave A life)
      animals/          the animal record, creature kind table, brains, moving between rooms,
                        bumping and readouts, the golden toad's page (F2; wave B creatures)
      matter/           stub until wave B
      lords/            stub until wave B
      magic/            stub until wave B
      Each system directory holds at least: index.js (imports its modules, registers hooks),
      api.js (the functions other systems may call), and any modules it wants.
    text/
      index.js          TEXT = { ...core, waking, items, body, environment, life, animals,
                        matter, lords, magic } (F1; frozen)
      core.js           the built words that stay core (log, readout parts, menu, button, ...)
      <system>.js       one per system, default export an object (owned by that system)
    config/
      index.js          CONFIG = { ...core, waking, items, body, ... } (F1; frozen)
      core.js           the built numbers that stay core
      <system>.js       one per system
  esoteric/
    edition.js          the cell painter, with the glyph contract (section 5)
    drawings.js         Roy's new drawings cut one bit, by number (F1 stub; art fills)
    symbols.js terrain.js coarse.js pixels.js ink.js stairs.js more.js sea.js water.js ...  as built
    edition.css controls.css type.css   as built, plus colour variables (F1)
  test/
    contract.test.mjs   registries, kind tables, legend, text, sim/screen separation (F1, F2)
    levels.test.mjs     every level file against the format and plan.js (F2)
    <system>.*.test.mjs each system's own (owned by it)
    the built test files, cut and moved as F1 to F3 say
```

### 1.2 Where game.js goes (F1)

| Built section of `game.js` | Goes to |
|---|---|
| makeState, newGame, restart | `core/state.js` |
| say, canSay, sayUnbidden, statusLines, logView, sayDescend (and sayAnswer, markBlow, makeRoom since) | `core/log.js` |
| roomLight, glowing, roomTint, sightFrom, see, sight | `core/sight.js` (sources from `lights`) |
| creatureBlocked, mayStand, nearestFree, standable | `core/world.js` (masks), `sys/animals` |
| endTurn | `core/turn.js` |
| toadActs, wake, toadTurn, toadAttacks, stepToward, throughGap, goTo, wayTo, roomsNear, clearUnder, toadGoesHome | `sys/animals/` (the toad brain, moving) |
| growWorms, liveOn, feed, eats, endMeal, roam, walkGoal, goHome | `sys/life/` (day, stocks, growth) |
| die, wakeInBed, besideBed, intoBed, tired, bedRoom | `sys/body/` (death, sleep) |
| land, tread, afflict, heal, stepTurns, recover | `sys/body/` |
| weaponInHand, playerDamage, strength, weaponDamage, attack, wound | `sys/body/combat.js` (wound's corpse part to `sys/animals`) |
| hole and rope (openHole .. jumpDown, climbRope, holeAboveAt) | `core/ways.js`; cutRope to `sys/items/` |
| pushing and pulling, chest and closet, intoBox, fromBox, resettle | `sys/items/` |
| carrying, condition, ground, throwing, pickUp, gain, inventory, item pages, wield, dress, drop | `sys/items/` |
| torch (heldTorch .. burnWord) | `sys/items/torch.js` |
| goldDoor | `sys/items/keys.js` |
| move, step, takeAction, act, wait, canTarget, inRoom | `core/act.js` |
| contextId, variableIds, rowPlaces, abilityIds, abilityColor, abilityLabel, runAbility | `core/abilities.js` |
| sense page (spaceOf .. worthSensing, PROJECTS) | `sys/environment/sense.js` |
| lanternAt and the lantern light | `sys/environment/lanterns.js` |
| inspectGround, grassLines, wormsNow, worthInspecting, canDig, dig, quietTurns | `sys/life/worms.js` |
| corpseAt, corpse menu, eatCorpse, takeFromCorpse, openLoot | `sys/life/corpses.js` |
| thingAt, groundWord, readout, observable, observe, sayObserved, TERRAIN_NAME | `core/observe.js` (+ occupants' readouts) |
| toadReadout, openToad, the toad's listen runs | `sys/animals/` |
| openEvent, eventOptions, eventChoose, eventAct, pressOut, BACK, MORE, RETURN, spoken, prose, sung, paragraphs | `core/pages.js` |
| WAKING, wakingPage, turnPage, the waking runs | `sys/waking/` |
| openPsyche, openStats, statLine, ailments, barStats, perceived, moreAttributes | `core/attributes.js` (+ body providers) |
| menus: entries, pages, slots, openMenu, toggleMenu, back, moveCursor, chooseSlot, changeSetting, openOptions | `core/menu.js` |
| plan, travel, look, toadInView | `core/travel.js` |
| feeling, standing, feel (the mood) | `sys/body/mood.js` (beforeAct / afterAct) |
| view | `core/view.js` |
| descend, ascend | `core/ways.js` |
| bust, mother, memories, locket, imbue, the original edition's sense, noticing, rest | removed (section 7) |

`game.js` stays as a facade so the tests' imports keep working:
`export { newGame, restart } from './core/state.js'; export { act } from './core/act.js'; export { view } from './core/view.js';`
plus whatever named helpers the surviving tests import (`currentRoom`, `mayStand`, `playerDamage`, `roomLight`, `roomTint`, `senseColor`, `nameOf`, and from F2 `animalsIn`, `animalAt`).

### 1.3 Rules of the split

- **The simulation never touches the screen.** Nothing under `src/core`, `src/sys`, `src/levels`, `src/text`, `src/config` imports `render.js`, `input.js`, `main.js`, `marks.js`, `palette.js` or `esoteric/`. A contract test greps for it.
- **The screen holds no rules.** `render.js`, `input.js`, `main.js` and `esoteric/` read the view and send actions. Look data (a glyph) may live in a kind row; the simulation only copies it into the view.
- **All words in text files.** Every string the player can read is in `src/text/*.js`. Logic refers to it by path. A kind row holds no words: its words are in its owner's text file under the same key.
- **All numbers in config or kind rows.** Tuning numbers in `src/config/*.js`; numbers that belong to one kind in its row.
- **One edition.** The fork serves only the esoteric edition. `g.edition` is gone; every `g.edition === 'esoteric'` branch keeps its esoteric side; the original edition's code is deleted (the archived original at `/original/` runs from the worktree's own `src/`, not from `opus/src/`). `newGame` makes the esoteric game; `opening: true` begins in bed on the waking page, as built.
- **Field spelling.** In code a colour field is `color` everywhere (as built in the view), its value one of the names in 5.2.

---

## 2. Registries and hooks

All live in `src/core/hooks.js` (kind tables in `src/core/kinds.js`). A system registers from its
own files at import time. Registering the same id twice throws. Within one hook, handlers run
sorted by `order` (default 0), ties in registration order, which is the fixed order of
`src/sys/index.js`. New ids made after F3 are prefixed with their system: `life.cutMeat`,
`lords.greatDoor`. Built ids keep their built names.

### 2.1 Registration functions

```js
on(name, fn, { order = 0 } = {})          // an event hook, names in 2.2
defineKinds(table, rows)                   // rows: [{ key, ... }] into KINDS[table] (4.3)
defineTerrain(key, spec)                   // a terrain kind (2.9); shorthand for defineKinds('terrain', ...)
defineLegend(char, spec)                   // a level-picture character (4.1)
definePlacer(type, fn)                     // a placement type in level files (4.1)
defineOccupant(spec)                       // a layer of things that stand on squares (2.8)
defineBump(terrainKey, fn)                 // walking into a terrain kind (2.5)
defineAbility(spec)                        // the row and the star's list (2.6)
definePage(id, spec)                       // a page (2.7)
defineRun(name, fn)                        // what a choice does (2.7)
addChoices(pageId, fn, { order })          // another system's choices on a page (2.7)
defineAttribute(spec)                      // lines on the attributes page (2.7)
defineAim(by, spec)                        // a mode in which the next tap on the map is a target (2.5)
defineWay(kind, spec)                      // a way between levels (2.11)
defineMenu(id, { title, entries })         // a four-slot menu at the bottom (built: the corpse's eat / take
                                           //   items, owned by life; 'sys', the settings, owned by core)
```

### 2.2 Event hooks (`on`)

| Name | Signature | When it runs |
|---|---|---|
| `newGame` | `(g) => void` | end of makeState (and restart): all thirteen levels built and placed, before the first `see`. Systems create `g.sys.<name>` here |
| `levelBuilt` | `(g, level) => void` | once for each level, at newGame, after its placements |
| `enterLevel` | `(g, level, how, ev) => void` | after you arrive on a level by any means. `how`: `'start'`, `'hole'`, `'rope'`, `'stairs'`, `'ladder'`, `'wake'`, or a way's kind |
| `leaveLevel` | `(g, level, how, ev) => void` | before you leave a level |
| `enterRoom` | `(g, room, from, ev) => void` | after you come through a passage; `from` is the side you came in by |
| `stepped` | `(g, room, x, y, ev) => void` | after you step onto a square (not a bump), before the turn ends: pick up, bare feet, thorns, water |
| `stepTurns` | `(g) => number` | how many turns your next step takes: the largest answer, at least 1 |
| `beforeAct` | `(g, a) => any` | before each action; the answer is handed to `afterAct` |
| `afterAct` | `(g, a, ev, before) => void` | after each action (the mood) |
| `turn.animals` | `(g, ev, t) => void` | 2.4 |
| `turn.lords` | `(g, ev, t) => void` | 2.4 |
| `turn.world` | `(g, ev, t) => void` | 2.4, the level you are on only |
| `turn.you` | `(g, ev, t) => void` | 2.4 |
| `turn.after` | `(g, ev, t) => void` | 2.4 |
| `died` | `(g, ev) => void` | you have died, before you wake or the game ends |
| `woke` | `(g, ev) => void` | you have woken beside a bed after a death |
| `lights` | `(g, room) => [{ x, y, reach, tint? }]` | when sight is worked out; `tint` a colour name |
| `opaque` | `(g, room, opaque) => void` | mark more squares that block sight and light (a large animal) |
| `blocks` | `(g, room, x, y, who) => boolean` | is something in the way of `who` (`g` or an animal) stepping there |
| `cell` | `(g, room, i, cell) => void` | add to a square's view (water, fire, gas, glyph, over) |
| `heard` | `(g, noise, ev) => void` | a noise `{ depth, room, x, y, loud }` (loud 1 to 3; part 03 rule 14) |
| `kill` | `(g, victim, by, ev) => void` | a body died by `by` (`g`, an animal, `'world'`): love, corpses, level health |

`t` is `{ clock, beat, half, day, died }`: `clock` is the current level's own count of turns
(`level.clock`, which only moves while you are on it), `beat` is `clock % 10 === 0`, `half`
(`clock % 5 === 0`, gas moves twice a beat), `day` (`clock % 250 === 0`), `died` whether you
died earlier this turn.

### 2.3 Named chances

`rngOf(g, name)` in `core/state.js` returns a stream kept at `g.rngs[name]`, seeded from
`g.seed` and the name, made the first time it is asked for. Each system draws from its own
names (`'life'`, `'items.wear'`, `'body.fall'`, `'animals.<id>'`...), so adding a system changes
no one else's luck. `g.rng` stays for what the built game drew from it: your blows landing, the
toad's bites, noise waking a sleeper. Nothing that makes a level draws from any of them.

### 2.4 The order of a turn

`endTurn(g, ev, report = null, idle = true)` in `core/turn.js`, called by whatever took the turn:

1. `turn.animals` (the animals system moves every animal of the level you are on, in id order).
2. `turn.lords` (every lord of the game, wherever it is: their clocks run on frozen levels).
3. `g.turn++`, `g.level.clock++`; `t` is made.
4. `turn.world` (fire every turn; gas on `half`; water, stocks, rot on `beat`; growth on `day`).
5. `turn.you` (body: breath, belly, waking count, doses, afflictions; items: the torch burning).
6. `see(g)`.
7. `report()` if you did not die this turn.
8. `turn.after` (lines that came by themselves: tired, hungry, winded).

**Death.** Whatever takes your last hp calls `body.harm` (or sets hp and calls `checkDeath(g, ev)`
from `core/turn.js`); `checkDeath` runs body's death once per turn and sets `t.died`. The rest of
the turn's steps still run, as built.

### 2.5 Acting, stepping, bumping, aiming

`act(g, a)` (core/act.js): runs `beforeAct`, keeps `g.row` (2.6), dispatches the action type
(`move`, `context`, `ability`, `menu`, `choose`, `back`, `wait`, `use`, `pick`, `gained`,
`observe`, `look`, `travel`, `continue`, `stop`, `fullscreen`, `next`), runs `afterAct`, returns
the events for the screen. No system adds an action type: they add abilities, pages and aims.

`step(g, dx, dy, ev)`, one step of yours by arrow or travel, resolves in this order:

1. Off the room, or cutting a corner (path.js): nothing.
2. An occupant that `blocks` on the square (a lord, an animal): its occupant's `bump(g, room, thing, ev, dir)`.
3. A terrain kind with `bump: true`: `BUMPS[t](g, room, x, y, ev, dir)`. (Wall and void: nothing, no turn.)
4. A passage square: its passage's kind decides (environment); the built open gap takes you into the next room (`enterRoom`).
5. Otherwise you move onto it: `stepped` hooks, then `endTurn` as many times as `stepTurns` says.

A bump function takes the turn itself if it takes one (calls `endTurn`), as built (`goldDoor`,
`intoBed`); a page opened by a bump takes no turn.

**Aims.** `g.aiming = { by, ...state }` makes the next tap on the map a target. `AIMS[by] =
{ path(g, x, y) => [{x, y}], at(g, x, y, ev) => void }`: `look` shows `path`, `travel` calls
`at`, anything else but `observe` drops the aim. Built `throw` becomes `AIMS.throw` (items);
magic may add `cast`.

### 2.6 Abilities

```js
defineAbility({
  id: 'dig',                    // the row's id is `${id}` or `${id}:${arg}` (built 'push:chest')
  color: 'deep-green',          // one of the eleven (5.2); required
  order: 70,                    // place in the lists
  row: true,                    // may stand on the map's row; false: the star's list only
  offered: (g) => boolean | args[],   // when it is offered; an array: one instance per arg
  label: (g, arg) => text,      // from the system's TEXT
  run: (g, ev, arg) => void,
  slot: 'first' | 'second',     // the place it takes when it comes, if free (built: push prefers second)
})
```

Built orders: `stairs` 10, `corpse` 20, `inspect` 30, `climb` 40, `light` 50, `pull`/`push` 60,
`dig` 70, `sense` (list first, and its own place on wait's line, as built) 0, `throw` 900,
`wait` 1000. `core/abilities.js` keeps `rowPlaces` (a thing on the row keeps its place while it is
offered; December 6) and the rule that an ability is offered only when it would do something you
haven't had from it. The colours move out of `CONFIG.abilityColors` into each definition.

### 2.7 Pages, choices, attributes

A page is the built "event": a black page of passages and choices, `g.event`.

```js
definePage('hole', {
  options: (g, e) => [choice],  // its own choices
  back: true,                   // the way back appended last: true (default), false, or 'return' (options page)
  out: (g, e) => boolean,       // optional: override "press anywhere" (built pressOut)
  fright: 0.12,                 // optional: the mood stands at least this as it opens (body reads it)
});
defineRun('jumpHole', (g, e, choice, ev, index) => { ... });
addChoices('squeezer', (g, e) => [choice], { order });   // before the way back, after the page's own
openPage(g, { id, title, passages, color, ...state }, ev, { parent: e, keepMenu: false });
```

A choice: `{ label, kind: 'action'|'item'|'back'|'info', run, arg, said, more, place, color,
part, goesOn, assumed, disabled }`, as built. A passage line: `{ text, song, look, heading,
bracket, link, color, glyph }` (`color` and `glyph` are new: F1 renders `color` as `data-color`;
art renders `glyph` inline). A line that is an empty slot (`isSlot`) is left off pages, as built.
Pages keep the built standards: titles in lower case for what you walk into, choices begin `> `,
back is the arrow alone, a page whose only choice is back or continue shows none.

**The attributes page** (built "psyche", titled `attributes`) is made in `core/attributes.js`:
the title; the stat lines on the row (love, hp, as built); then every provider's lines in order;
`> more` when there is more than the page shows, as built.

```js
defineAttribute({ order: 10, lines: (g) => [{ text, color, bracket }] });
```

Orders: body's tiredness line 10, mind line 20, waking price 30, what ails you 40 to 79 (body's
order of part 08 O2), other systems' states 80 and up (magic's luck, part 04's doses on you).

### 2.8 What stands on a square, and what holding on it says

```js
defineOccupant({
  layer: 'animal',              // 'you' 0, 'lord' 10, 'animal' 20, 'item' 30, 'corpse' 40 (order below)
  order: 20,
  at: (g, room, x, y) => thing | null,     // the record there, or null
  seen: (g, room, i, vis, shown) => boolean, // drawn on this square now (built: animals in true sight, corpses remembered)
  view: (g, room, thing) => ({ kind, key, glyph, asleep, size, ... }),  // into cell.thing
  readout: (g, room, i, thing) => readoutObject,   // built shape: { key, list: [{ id, text, found, slot, plain }] }
  bump: (g, room, thing, ev, dir) => void,         // walking into it
  blocks: true,                 // stands in the way of steps
})
```

`thingAt` returns the first layer, by order, whose `at` finds something and whose `seen` allows
it. A square with no occupant reads its terrain: `KINDS.terrain[t].readout(g, room, i)` if the
kind has one, else its ground word, else the built `TEXT.observe` line. `readout(id, parts, found)`
from `core/observe.js` builds the plain line ("toad, sleeping, dirt") for any system. The middle
word and modifiers of an animal come from the animals system; body exports `modifierOf(g, body)`
(part 08 table 3.10), which creatures' readout calls.

### 2.9 What blocks: terrain kinds, masks, passages

```js
defineTerrain('closet', {
  walk: false,      // you may stand on it
  creature: false,  // an animal may stand on it (default: walk)
  sight: false,     // sight and light pass through (false blocks)
  corner: true,     // blocks a diagonal step past its corner
  solid: false,     // drawn with the walls in frame()
  lie: false,       // things may lie on it
  fly: false,       // a thrown thing flies over it
  bump: true,       // walking into it calls BUMPS.closet
  passage: false,   // a gap in the ring between rooms
  ground: null,     // the readout ground word's key when it is ground
  fixture: true,    // it has a state record in room.fx (3.3)
  glyph: null,      // how it is drawn, when edition.js has no built painting for it (5.1)
});
```

F1 replaces the scattered sets (`UNWALKABLE`, `CORNERS`, `blocksSight`, `solid`,
`CREATURE_BLOCKED`, `PATH_STOPS`, `LIES_ON`, `FLIES_OVER`, `SENSE_STOPS`) with these flags on the
built kinds: `floor grass wall void door golddoor opendoor stairs upstairs hole rope bed chest
closet`. `world.js` gives each room its masks, worked out from the flags and the `opaque` and
`blocks` hooks, cached by `room.rev`:

```js
masks(g, room) => { opaque: bool[], corner: bool[], walk: bool[], creature: bool[] }
setTerrain(room, i, key)   // every terrain write goes through this; it bumps room.rev
```

`fov.js` and `path.js` take arrays (`los(opaque, ...)`, `light(opaque, sources)`,
`litFov(opaque, ...)`, `cutsCorner(corner, ...)`, `stepsFrom(corner, from, pass)`) instead of
reading terrain names. A contract test fails on any `room.t[...] =` outside `world.js`.

**Passages.** Each side of a room has `room.pass[side]`: the shared passage object between two
rooms, `{ kind, a, b, ...state }` (built kind `'open'`; environment adds `narrow`, `barred`,
`door`, `thorns`, `rubble`, `flooded`, `fire`, `secret`, `thornwall`, with what each lets
through). The gap square stays terrain `door`; walking into it asks `KINDS.passages[kind]`.

### 2.10 What a square is drawn as

The view's cell is section 5's contract. Systems add to it through `cell` hooks and the `glyph`
fields of kind rows; they never touch `esoteric/`.

### 2.11 Ways between levels

`core/ways.js` (F2) owns holes, stairs and the rope, and moving between levels:
`goToLevel(g, depth, place, x, y, how, ev)`. Other ways (a ladder, the root, the chimney, the
slope, the wheel, a blown hole) are defined by their owner:

```js
defineWay('ladder', {
  at: (g, room, x, y) => boolean,          // stands on this square
  offered: (g) => [{ label, run }],        // its choices, on the page of what it stands at
  up: (g, way, ev) => void,  down: (g, way, ev) => void,
});
```

The hole's page gets ways' choices through `addChoices('hole', ...)`.

### 2.12 Log lines

`say(g, text, kind)`, `canSay(g, text)`, `sayUnbidden(g, id, text)` (once a game) from
`core/log.js`. Kinds: `plain good bad observe story slot`. At most two wrapped lines an action
(`CONFIG.saysAtMost`), counted repeats (×2..×9, ×?), as built. A mechanic's stand-in line is
plain, lower case, a few words, in its system's text file under a key with a `// PLAIN stand-in`
comment; a line that is Roy's to write is a `[slot]`.

Since the polish of the log (December 7) a row is `CONFIG.logWidth` = 31 letters, measured on his
phone and on a computer; a line is counted as the screen shows it (a slot's brackets gone, a repeat
with its " ×2"), and keeps its `rows`. Your blow at a thing is marked with `markBlow(line, who)`;
its answer goes through `sayAnswer(g, who, named, it, kind, hurts)`: "it" right after your blow at
the same one, and a blow that hurts you said in place of your blow where the two do not fit.
`makeRoom(g, text | [texts])` makes room for lines that follow one another (an inspect and the
ability it teaches); a line let go that was the action's first hands `fresh` to the next.

### 2.13 Noise

`noise(g, { room, x, y, loud }, ev)` in `core/world.js` calls the `heard` hooks for the level you
are on. Environment works out which rooms hear it (part 01 rule 57, crystal walls one reach
further); animals wake and notice (part 03 rules 12 to 15). Built: a noise wakes a sleeping
animal in the room one time in two.

### 2.14 Effects in one form (spec 5.4), owned by body

```js
// src/sys/body/effects.js; exported from sys/body/api.js
// an effect:
{ line, does, much, long, kind, place, color, source }
//  line:  a stat 'strength'|'speed'|'perception'|'will'; a store 'hp'|'topHp'|'love'|'energy'|'belly'|'mood'|'rest';
//         a condition key (KINDS.conditions); an injury place 'head'|'chest'|'belly'|'arm'|'leg' (with kind);
//         'taint' (a weight of `color` into the residues)
//  does:  'adds' | 'takes' | 'sets' | 'lifts'
//  much:  a number, or 'slight' | 'plain' | 'heavy' | 'grave' (read per line by part 08 A10)
//  long:  'once' | { dose: turns } | 'healed' | 'good'
//  kind:  'blunt' | 'sharp' | 'burning'      (harm)
//  source: string                              (a second dose from one source renews, A10)
apply(g, who, effect, { ev, by }) => { took: boolean }     // who: g or an animal
modifiers: on via `defineModifier((g, who) => [effect])`  // "while there" effects (armour, a room's air), read live
statOf(g, who, line) => number                             // base + doses + modifiers
```

`apply` is the one place a line's meaning lives. Other systems write data in this shape (a
bite's rider, a potion, a room's air, a meal's taint, a spell) and call `apply`; a new line (part
04's faces) is added with `defineLine(line, { apply, words })` from the system's own file.

---

## 3. The state model

All plain data, no classes, no functions inside state. Built fields keep their names; new state
a system owns goes under `sys.<system>` of the object it belongs to (`g.sys.magic`,
`level.sys.life`, `room.sys.environment`, `animal.sys.animals`).

### 3.1 The game, `g`

| Field | Meaning | Owner |
|---|---|---|
| `seed`, `rng`, `rngs` | 2.3 | core |
| `opening`, `look`, `outlines`, `fullscreen` | as built | core |
| `turn` | turns since the game began | core |
| `levels` | `[L0 .. L12]`, all built at newGame (F2) | core |
| `depth`, `level` | the level you are on, and `levels[depth]` (kept equal by `goToLevel`) | core |
| `room`, `x`, `y` | your place (0..8) and square | core |
| `hp`, `maxHp`, `str`, `will`, `love`, `energy`, `mood`, `wary` | your sheet's built lines | body |
| `body` | your sheet's other lines (3.6) | body |
| `afflictions` | built injuries, until body replaces them with `body.injuries` | body |
| `bed`, `wokeAt`, `toldTired` | `{ depth, room }` of your bed; the turn you last woke | body |
| `items` | what you carry: `[{ key, at, ruin, ...variety }]`, as built | items |
| `aiming` | 2.5 | core |
| `menu`, `inv`, `event`, `row`, `going`, `busy` | as built | core |
| `observed`, `lastObserved` | what you have observed, by readout id | core |
| `known` | what you have learned, `{ worms: true, ... }` (built `knowsWorms` moves here) | core |
| `log`, `nextLogId`, `fresh`, `said` | as built | core |
| `lords`, `crowns` | 3.7 | lords |
| `over` | `null`, `'lost'` or `'won'`: the game has ended | body |
| `sys` | `{ <system>: {...} }` | each system |

### 3.2 A level

```js
{
  depth,                        // 0..12
  tendency: ['softGrass'],      // first, and a second if any (KINDS.tendencies keys)
  places: [room|null x 9],      // 3 by 3, place = gy * 3 + gx: 0 nw 1 n 2 ne / 3 w 4 c 5 e / 6 sw 7 s 8 se
  rooms: [room],                // the present rooms, in place order
  passages: [passage],          // every passage once (2.9)
  stairs: [{ place, x, y, side, way: 'down'|'up' }],
  arrive: { place, x, y },      // where a game made without `opening` begins (level 1), and a fallback
  clock: 0,                     // the level's own turns (2.2)
  animals: [animal],            // every animal on the level, wherever it is
  whole: 0,                     // life points when made (life, part 05 rule 86)
  sys: {},
}
```

Rooms lie exactly over one another: the square `(x, y)` of place `p` on level `d` is straight over
the square `(x, y)` of place `p` on level `d + 1`. The chamber is level 0's one room, at place 4.

### 3.3 A room

```js
{
  id,                           // its place, 0..8 (g.room is this)
  gx, gy, depth,
  key,                          // a fixed number for drawing variety: depth * 16 + place (F2; was random)
  kind,                         // KINDS.rooms key: 'chamber', 'softGrass', 'wormGround', ...
  style,                        // 'tiled' for built rooms (tile floor, built walls), else null
  t: [49],                      // terrain kind key per square (2.9), 7 by 7 with its ring
  under: { [i]: key },          // the ground under a fixture (built box.under), default 'floor'
  fx: { [i]: {...} },           // a fixture's state by square: chest/closet { items, open, back },
                                //   bed { wake }, refrigerator { battery, items }, crystal { size, hp }...
  nb: { n, e, s, w },           // the neighbouring place, or null
  pass: { n, e, s, w },         // the shared passage object, or null
  grass,                        // 'glowing' | 'purple' | null, for all the room's grass (as built)
  lanterns: [{ x, y, lit }],    // lanterns set in its wall squares
  hole,                         // { x, y, out, rope, tiedTo } or null: one hole a room at most
  holesAbove, ropeUp,           // as built
  loose: [{ key, x, y, ... }],  // things on the ground
  corpses: [{ kind, x, y, items, meat, ... }],
  stocks: [{ kind, on, now, holds, every, since, taint }],   // hidden small things (replaces room.worms)
  eaten, grassSince,            // grass eaten and its regrowth, as built
  height: [49] | null,          // 'low' | 'floor' | 'high' per square; null: all floor (environment)
  water: { level, kind, warmth, doses } | null,   // the room's water, levels 0..4 (part 01 rule 23)
  gas: { [gasKey]: puffs },     // per room, 0..8 puffs each (part 01 rule 38)
  fire: { [i]: turnsLeft },     // squares burning
  seen: [49], memCorpse: [49],  // as built
  sense: { id, rumble, faint, breeze },   // the sense page's slot ids and what carries in (as built)
  sensedAs, toldWorms,          // as built
  rev,                          // bumped by setTerrain (2.9)
  sys: {},
}
```

Water is a room level with square heights, gas is per room, fire is per square, as part 01 has
them. Per-square water depth is worked out: `waterAt(room, i) => 'dry'|'shallow'|'deep'|'under'`
(environment's api). Built `room.bed`, `room.chest`, `room.closet` become `room.fx[i]` (F2), so a
level may hold any number of chests, beds and machines.

### 3.4 An animal

```js
{
  id: 'a7',                     // unique in the game
  kind: 'goldenToad',           // KINDS.creatures key
  depth, room, x, y,            // where it is
  home: { room, x, y },         // its den
  hp, energy, vigour,           // as built for the toad, energy 0..8 (F3)
  asleep, calm, doing, goal, age, hungryAt, ate, kept, roamUntil, homingSince, eating, stirred, lastSeen, sawAt,
                                // the built toad's fields, kept as they are (life and animals read them)
  carries: [{ key }],           // what is inside it (the golden key), its corpse's things when it dies
  body: {},                     // body's lines for animals (conditions, injuries, taint), wave A
  sys: {},
}
```

An animal never leaves its level except by part 05's rule 23 (a spoiled home), when it moves from
one `level.animals` list to another. A room holds animals up to 6 points (small 1, medium 2,
large 4: part 05 rule 5), replacing the built "a room holds one animal".

### 3.5 A thing (item)

As built: `{ key, at, ruin, pockets, pocketSize, yards, burnt, lit, inHand, ... }`. `key` is a
`KINDS.items` key. Small live things carried are items whose kind row says `alive: true` (matter).

### 3.6 Your sheet (part 08)

The built lines stay where they are on `g` (3.1). F3 adds `g.body`:

```js
g.body = {
  belly: 1,            // meals, 0..2 (D1)
  vigour: 0,           // 0..-4 for you (A4)
  steps: 0,            // steps toward the next energy spent (1 every 20, B2)
  still: true,         // nothing spent this action: breath comes back (B3)
  collapsed: null,     // { until } while exhausted (B8)
  doses: [],           // [{ effect, source, until }]
  conditions: {},      // { word: { since, until, ... } }, wave A
  injuries: {},        // { head|chest|belly|arm|leg: { kind, grade, until, tended } }, wave A (replaces afflictions)
  residue: { tartar: 0, gall: 0, vapour: 0, taken: { tartar: 0, gall: 0, vapour: 0 } },   // wave A
  strain: 0, traumas: [], wakings: 0,
  stats: { speed: 10, perception: 10 },   // strength and will stay g.str, g.will
};
```

Body functions take a body `who`: `g` for you, an animal record for an animal, a lord record
for a lord. Every body has `hp`, `energy` and `body`; the top of hp is `topHp(g, who)`.

### 3.7 Lords (wave B)

`g.lords = [{ kind, depth, room, x, y, hp, force, asleep, regard, sys }]`, the game's three, in
slot order (section 10). `g.crowns = [false, false, false]`. A lord may fill more than one square:
its record holds its anchor (top-left) and `KINDS.lords[kind].squares` its size; the lords
occupant answers `at` for every square it fills.

---

## 4. Data formats

### 4.1 A level file

One file a level, `src/levels/level-NN.js`, default export:

```js
export default {
  depth: 1,
  tendency: ['softGrass'],          // section 10 fixes each level's
  arrive: { place: 'c', at: [3, 4] }, // level 1 only: under the chamber's hole
  rooms: {
    c: {                            // place: nw n ne / w c e / sw s se
      kind: 'softGrass',
      grass: 'glowing',             // optional
      style: null,                  // 'tiled' for a built room
      sense: { id: 'first', rumble: 'w', faint: true, breeze: 'e' },   // optional; default by kind
      map: [                        // 7 strings of 7 characters, row 0 at the top
        '###+###',
        '#"""..#',
        '#""...#',
        '+.....+',
        '#.....#',                  // (3, 4) is open: the chamber's hole lands here
        'L.....#',
        '###+###',
      ],
      heights: null,                // optional, 7 strings: '_' low, '.' floor, '^' high
      water: null,                  // optional { level: 0..4, kind: 'plain' }
      passages: { e: 'open' },      // kinds of this room's passages by side; default 'open'.
                                    //   Both rooms may name it; if both do they must agree
      put: [                        // placements, each with one type key (definePlacer);
                                    //   one of each type here to show the shapes, not one room's contents
        { animal: 'goldenToad', at: [4, 2], home: [4, 2], asleep: true, carries: [{ key: 'key' }] },
        { thing: 'dagger', at: [1, 1], ruin: 1 },            // on the ground
        { thing: 'rope', in: [5, 1] },                       // inside the fixture on that square
        { stock: 'worms', on: 'grass', now: 4, holds: 4, every: 60 },
        { fx: [5, 1], battery: { charges: 5 } },             // state merged into room.fx of a fixture square
        { hole: [3, 4], rope: { ruin: 1 } },                 // a rope already hanging down this hole
        { bed: [1, 1], wake: [1, 2] },
      ],
    },
    e: { ... },
  },
};
```

**Core legend** (F2, `src/levels/legend.js`):

| Char | Terrain | | Char | Terrain |
|---|---|---|---|---|
| space | void (rock outside the room) | | `O` | hole |
| `#` | wall | | `G` | golden door |
| `L` | wall with a lit lantern | | `B` | bed |
| `.` | floor (dirt; tile in a tiled room) | | `C` | chest |
| `"` | grass (the room's `grass` kind) | | `K` | closet |
| `+` | passage gap (side middles only) | | `F` | refrigerator (stub fixture until items makes it) |
| `>` | stairs down, in the ring | | `T` | table (stub fixture) |
| `<` | stairs up, in the ring | | | |

**Reserved legend characters**, so parallel agents never clash: environment, the lower-case
letters `a`–`z`; items, the capitals not in the core table; life, `*` `,`; matter, `^` `|` `/`;
lords, `=` `&` `$`; magic, `?`; animals and the level agents, none (they place, they don't draw).
`defineLegend` throws on a duplicate.

**What the loader checks** (`test/levels.test.mjs`, F2, frozen):

- 7 rows of 7; every character in the legend; every `put` type has a placer, every key a kind.
- The ring: corners wall or void; `+` only at a side's middle, with a room in that neighbouring
  place whose facing side is also `+`; no `+` on the dungeon's outer edge.
- Walls round open ground: every square beside open ground (eight ways) that is not a gap is a wall
  kind; void touches no open ground.
- Stairs `>` and `<` in the ring, not at a corner or side middle, open ground inside, walls either
  side (as built). A `>` on level `d` in place `p` pairs with the `<` on level `d + 1` in place `p`.
- A hole `O` inside the ring, not on a low square; the square under it on the next level stands
  in a room and is open ground you can stand on; a square beside it to come out on.
- All rooms of a level joined into one piece; from the arrival every way down is reachable (part
  01 rule 7), the golden door counted open.
- The level matches `plan.js` (section 10): its ways, its fixed things.

### 4.2 The plan, `src/levels/plan.js` (F2)

Section 10's choices as data: for each level its tendency, its ways down (kind, place, square),
and the fixed things (beds, machines and charges, rope, ladders, hooks, dynamite, crystals,
books, magic weapons, temples, the three lords and slot order). The levels test checks every
level file against it. Level agents conform to it; changing it is F2's or the architect's call
only.

### 4.3 Kind tables

`KINDS` in `src/core/kinds.js`; rows registered with `defineKinds(table, rows)`. Keys are
lowerCamelCase (`goldenToad`, `softGrass`, `stainedShirt`). Words for a row live in its owner's
text file under the same key (`TEXT.animals.name.goldenToad`).

| Table | Owner (rows from others allowed) | Made by | Row fields (required in bold) |
|---|---|---|---|
| `terrain` | core (environment adds) | F1 | **walk, sight, corner, lie, fly, bump**, creature, solid, passage, ground, fixture, glyph, readout |
| `passages` | environment | F1 (`open`) | **lets** `{ body: size or false, sight, light, sound, gas, water, fire }`, glyph |
| `rooms` | environment | F2 (`chamber`, `softGrass`, `wormGround`, `tower`, `hole`, `kitchen`, `cave`) | **color**, **sense** (slot id), habitats, built, levels |
| `tendencies` | environment | F2 (the twelve keys) | **levels**, favours, forbids, changes |
| `items` | items (magic: books; matter: materials carried; life: food; environment: dynamite) | F1, from `CONFIG.items`, `carry.size`, `carry.wear`, `weaponDamagePerStr`, `wears.thrown`, edition.js `ITEM_INK`/`ITEM_SIGN` | **kind** (`weapon` `clothing` `armor` `pack` `vessel` `food` `book` `tool` `light` `battery` `material` `none`), **size**, **glyph**, generic, on, gives (pockets, belt, holsters, pack, feet), blow `{ kind, per }`, thrown, variety, weight, wears |
| `creatures` | animals | F2 (`goldenToad`) | **size**, **color**, **glyph**, **hp**, **blow** `{ kind, much, lands }`, **brain**, **day** (part 05's row), stats, moves, temper, sleeper, senses, page, nature, yields |
| `materials` | matter | F1 (empty) | part 04's record |
| `lords` | lords | F1 (empty) | part 06's record, squares, sign number |
| `acts` | magic | F1 (empty) | part 02's record |
| `conditions` | body | F3 (the words F3 uses) | **color**, family, weakness, order |
| `gases`, `waters` | environment | F1 (empty) | part 01's 3.3, 3.4 |

**The golden toad's row** (F2), the pattern for every creature:

```js
{ key: 'goldenToad', size: 'medium', color: 'deep-yellow',
  glyph: { char: 't', ink: 'toad' },            // built look; art may give it drawing 38+39
  hp: 8, blow: { kind: 'sharp', much: 2, lands: 0.6 },
  stats: { strength: 13, speed: 10, perception: 8, will: 12 },
  brain: 'toad', page: 'toad', temper: 'calm', sleeper: 'plain', moves: 'walks',
  hostile: { sleepsAfter: 200, wander: 0.5 },   // built CONFIG.toad
  day: { home: 'wormGround', range: 1, foods: ['wormsLying', 'worms', 'grass'],
         fill: 2, gorge: 4, firstHunger: [80, 160], hungryEvery: [220, 280],
         roam: [40, 80], stroll: 0.6, away: 0.4, toGrass: 0.5, lost: 60, steps: 2, hpStep: 2, hitStep: 0.1 } }
```

The day's numbers move from `CONFIG.life` into the row; `CONFIG.worms` and `CONFIG.grass` become
stock and growth numbers in `config/life.js`. Likewise the built `CONFIG.items` (what kind each
thing is) becomes rows of `KINDS.items` in F1, and the name `CONFIG.items` is from then on the
items system's numbers (`config/items.js`): carrying, wear, condition, the torch, the rope.

---

## 5. The glyph contract

### 5.1 The view's cell

`view(g).cells[i]`, built fields kept, two added:

```js
{
  t, state,                     // terrain key; 'visible' | 'remembered' | 'unknown'
  thing,                        // the top occupant's view, or null: { kind, key, glyph, asleep, size, sort, ruin, pile, ... }
  label,                        // its readout name (built)
  grass, rope, holeAbove, open, back, lantern, tint,   // built extras, still painted as built
  glyph,                        // NEW: how the square itself is drawn, when its terrain has no built painting
  over,                         // NEW: [glyph] drawn over the ground and under the thing: water, fire, a gas wisp, thorns
  more,
}
```

A glyph:

```js
{
  char: '↑',                    // REQUIRED: the fallback, a character of the game's font
  drawing: 33,                  // optional: a number on Roy's new icons sheet (spec/art/new-icons-numbered.png),
                                //   'lord-1'..'lord-11' (spec/art/lords-numbered.png), 'water', or a built name:
                                //   spiral bed chest closet hole ropeHole solidHole lantern dagger spear sword
                                //   torch key worms rope corpse golddoor stairsDown stairsUp
  cut: 'upper',                 // optional: a named cut of the drawing ('upper', 'lower', 'tooth1'..)
  turn: 0, flip: false,         // optional: a quarter turn (0, 90, 180, 270); flipped left to right
  color: 'deep-yellow',         // one of the eleven, 'dim-white', or 'magenta' (story only, unused)
  ink: 'steel',                 // or an ink: 'steel' 'wood' 'chalk' 'flame', or a built CSS ink name
                                //   ('toad' 'worm' 'sulphur' 'rope' 'stone' 'shoot' 'blood-ink')
  size: 'medium',               // animals: 'small' half a square high, 'medium' two thirds, 'large' whole (part 03 rule 3)
  span: [1, 1],                 // squares it covers from its anchor (lords)
  dim: false,                   // drawn dim (a lord about to appear)
}
```

The renderer (`esoteric/edition.js`) resolves: a built terrain painting where the kind has one
and no `glyph`; else `glyph.drawing` from `esoteric/drawings.js` (Roy's new drawings, cut one bit)
or the built drawings in `symbols.js`; **if the drawing is not there yet, `glyph.char`**, in its
colour. A missing drawing is never an error. Colour first, then ink; neither means chalk.
`thing.glyph` replaces the square's own drawing, as built for you, the toad and items.

### 5.2 Colours and inks

The eleven, as names in code: `red`, `deep-yellow`, `light-yellow`, `light-green`, `deep-green`,
`violet`, `flesh`, `deep-blue`, `light-blue`, `black` (drawn dark grey on the map: join section
6), `white`; plus `dim-white`. Inks for ordinary things: `steel`, `wood`, `chalk`, `flame` (join
section 6: items are drawn in the four inks; the eleven are for living things, plants, magic
weapons, books by cover and vessels by what they hold).

F1 adds to `edition.css`, in both looks: `--col-<name>` for the twelve names (the shades of the
existing `#screen [data-color]` tints) and `--ink-steel: var(--steel)`, `--ink-wood: var(--rope)`,
`--ink-chalk: var(--chalk)`, `--ink-flame` (new). The renderer maps a name to its variable.

### 5.3 Inline and spanning glyphs (art, wave A)

A page line with `glyph` is drawn as that picture in the line (the great door's slots and
crowns). A thing with `span` is drawn once from its anchor square across the squares it covers.
`over` glyphs are drawn in order. Until art builds them, F1's renderer draws the first `over`
glyph in the built second-mask slot (`--glints`) and ignores `span` beyond the anchor.

---

## 6. File ownership

### 6.1 Who owns what

| Agent | Owns (may edit freely) | Text, config | Tests |
|---|---|---|---|
| F1, F2, F3 | everything in `opus/`, in turn | all | all |
| wave A **body** (part 08) | `src/sys/body/**` | `text/body.js`, `config/body.js` | `test/body.*` |
| wave A **items** (part 07) | `src/sys/items/**` | `text/items.js`, `config/items.js` | `test/items.*` |
| wave A **environment** (part 01) | `src/sys/environment/**` | `text/environment.js`, `config/environment.js` | `test/environment.*` |
| wave A **art** | `esoteric/**`, `src/render.js`, `src/palette.js`, `style.css` | none (look data only) | `test/art.*` |
| wave A **daily life** (part 05: the day, food stocks, health, meat) | `src/sys/life/**` | `text/life.js`, `config/life.js` | `test/life.*` |
| wave B **creatures** (part 03) | `src/sys/animals/**` | `text/animals.js`, `config/animals.js` | `test/animals.*` |
| wave B **matter** (part 04) | `src/sys/matter/**` | `text/matter.js`, `config/matter.js` | `test/matter.*` |
| wave B **lords** (part 06, the throne room, the great door, the computer, the win) | `src/sys/lords/**` | `text/lords.js`, `config/lords.js` | `test/lords.*` |
| wave B **magic** (part 02, books included) | `src/sys/magic/**` | `text/magic.js`, `config/magic.js` | `test/magic.*` |
| **level** agents | `src/levels/level-NN.js` of their levels | none (they use existing slots and names) | `test/level-NN.*` |

Frozen after F3: `src/core/**`, `src/game.js`, `src/text.js`, `src/config.js`, `src/rng.js`,
`src/grid.js`, `src/fov.js`, `src/path.js`, `src/input.js`, `src/main.js`, `src/marks.js`,
`src/sys/index.js`, `src/sys/waking/**`, `src/text/index.js`, `src/text/core.js`,
`src/config/index.js`, `src/config/core.js`, `src/levels/index.js`, `src/levels/load.js`,
`src/levels/legend.js`, `src/levels/plan.js`, `test/contract.test.mjs`, `test/levels.test.mjs`,
`index.html`, `sw.js`.

### 6.2 The rules for touching what you don't own

1. **Use the registries.** A system adds abilities, pages, choices on others' pages
   (`addChoices`), occupants, terrain, legend characters, placers, ways, lines, attribute lines,
   hooks and kind rows **from its own files**. Rows in a table another system owns are allowed
   where the spec puts the thing in your part (books by magic, carried materials by matter,
   food by life, dynamite by environment).
2. **Call only `api.js`.** One system calls another only through that system's `src/sys/<name>/api.js`
   exports. Wave A agents can rely on the core and on F3's body api (3 below); wave B agents on
   everything merged from wave A.
3. **Entry points made in advance.** F3 makes these body functions, small but working, so wave A
   agents can call them without waiting for one another: `harm(g, who, blow, ev)`, `spend(g, who,
   n, why)`, `breathe(g, who, still, hostile)`, `gainLove(g, n, why, ev)`, `loseLove(g, n, why,
   ev)`, `eat(g, food, ev)` (`food: { meals, color, weight, source }`), `treat(g, choice, ev)`
   (hp refilled), `apply(g, who, effect, opts)`, `statOf`, `topHp`, `modifierOf`, `isHelpless`,
   `endGame(g, how, ev)`. Items exports `batteryOf(room, i)`, `drawCharge(g, room, i, n)`,
   `gain`, `layDown`, `canCarry` (F1/F2 make them). Life exports `stockAt`, `takeHelping` (F2).
4. **If an export you need is missing**, add one exported function at the end of that system's
   `api.js`, nothing else, and say so in NOTES.md and your report: the merge may need a trivial
   hand resolution.
5. **Shared index files are never edited**: every system's directory, text file, config file and
   test prefix already exists in them (F1).
6. **Tests.** Your own files only. A built test you have made wrong by changing behaviour you own
   is updated or removed by you, said in NOTES.md.
7. **NOTES.md** has a heading for every stage (F1 makes them all, in order, a blank line between):
   write your lines only under your own heading, so parallel branches merge cleanly.
8. **The look.** Only art edits `esoteric/` and the CSS. Everyone else gives a glyph in data
   (section 5), with a `char` that works today.

---

## 7. What leaves the fork

The story layer (frame section 2): the bust of DEE, the cloaked woman, the memories, the
statue's events, and what only they used. F1 removes all of it, and with it the archived
original edition's code paths.

**`src/game.js`.** `motherAt`; `room.mother` everywhere (her light in `glowing` and `roomTint`, her
squares in `besideBed`, `openForThing`, `shovePlan`, `throwLine`, `thingAt`,
`observableEsoteric`, `senseParts`, `travel`, `standing`, `feel`); her bump in `step`; her page
options and the runs `motherAnswers`, `motherSeizes`, `die` (from her page) and `inventory` (her
item choice); `motherInView`. The bust: `room.statue`, `besideStatue`, `holdsMemory`,
`hearSounds`, `heardSounds`, `enchant`, `openBust`, `statuePage`, `statueOptions`, `openDee`,
`carriedChoices`, the runs `offer`, `place`, `touch`, `inspectStatue`, `where`, `who`,
`farewell`, `learnImbue`, `imbueItem`, `ask`, `give`; the `imbue` ability and page;
`g.knowsImbue`; `'statue'` in every terrain set; `PROJECTS.magic`, `PROJECTS.mother`. Memories:
`g.memories`, `g.recall`, `recall`, `recallDue`, `openMemory`, `openMemories`, `memoryChoice`,
`MEMORY_OF`, `MEMORY_FROM`, `DETAIL_MEMORY`, `inspected`'s recall, `wait`'s memory shortcut, the
`memory` action, the attributes page's memories half (`PSYCHE_MEMORIES`, `halves`, the runs
`memories`, `readMemory`), the `heading` of a memory page, the `woke` detail line with its memory
link. The locket: `locket()`, `fitsLocket`, the runs `locketTake`, `locketPlace`, `locketPut`, the
`locketPlace` page, the toad's corpse holding a locket (the corpse holds the golden key instead:
join ruling 31), `g.speed` and the `key` run (go for the key). The original edition: `noticeIdly`,
`noticeSensed`, `unnoticed`, `noticeChance`, `senseWave`, `senseFinds`, `roomLines`, `sense` (the
original's), `unitCycle`, `toadLine`, `observable`'s original branch, the `psy`/`act`/`inv`
square menus, `rest`, `useItem`'s original branch, `inspect` (the inventory's), the opening line
("amulet of yendor"), `g.sensitivity`, `g.inspected`, `g.sensed`, `sensedTurn`, `sensedRoom`.
(`g.selfUntil` stays: observing yourself still shows your numbers.)

**`src/gen.js`.** Deleted in F2 (handcrafted levels). Before that, in F1: `FIRST_FLOOR.mother`, the
mother's room (her room stays as a plain shaped room with its outer gap walled up), `placeStatue`,
the statue in `makeToadRoom`, `statue: null` in `roomState`.

**`src/config.js`.** `light.statue`, `light.mother`; `sense.projects` rows `mother`, `magic`;
`memoryColors`; `abilityColors.imbue`; `player.sensitivity`, `player.speed`; `carry.size.locket`;
`items.locket`; `statueAway`; `enchant`; `keyChance`; `memoryDelay`; `memoryWait`; `notice`;
`observeClose`; `selfTurns` stays; `restTurns`, `restHeal`; `mood.memory`, `mood.seized`,
`mood.near`, `mood.pages.mother`, `mood.pages.bust`, `mood.pages.statue`; `roomSize` and the
original's room counts, scatter and stairs numbers (with gen.js, F2).

**`src/text.js`.** `opening`; `mother`; `dee`; `statue`; `statueEsoteric`; `memories`;
`gainMemory`, `gainMemoryWord`; `locket`; `toadSeen`; `toadRoom`; `toad.necklace`, `toad.success`,
`toad.failure`, `toad.options.key`, `toadEsoteric.locket`, `toadEsoteric.key`, `toadEsoteric.asleep`,
`toadEsoteric.chain`; `observe.mother`, `motherKnown`, `statue`, `statueUnruly`, `statueLifeless`,
and the original's observe lines no longer read; `readout.who.mother`, `motherKnown`, `statue`,
`statueKnown`; `readout.title.statue`; `sense.mother`, `sense.room.mother`; `log.memory`,
`log.sounds`, `log.senseNothing`, `log.youRest`, `restBetter`, `restStopped`, `corpseEmpty`;
`menu.memory`, `menu.imbue`, `menu.enchanted`, `menu.rest`; `button.memories`. The unused `ability`
rope entries (`tie`, `slink`, `untie`, `pushWhich`, `pullWhich`, `ways`) and `rope.notSecure` go
too.

**Screen.** `esoteric/edition.js` tiles `statue` and `mother` (their stamps in `symbols.js` stay,
unused: his drawings are never deleted); `render.js` memory links (`linkGained`'s `memory`), the
psyche halves (kept as a generic page feature only if a page still uses it; else removed),
`btnMemories`, the wave's `statue` unit; `input.js` `data-memory` and the `memory` action;
`main.js` `[data-memory]`; the CSS for `[data-id="locketPlace"]`, `[data-id="imbue"]`,
`[data-id="memories"]` may stay (harmless) or go.

**Tests.** `test/statue.test.mjs` goes. In the others, tests of the bust, the mother, memories,
the locket and the original edition go; tests of behaviour that stays are kept and moved to the
esoteric game (section 8, F1).

**What stays**, said once so nobody removes it: the chamber, the waking (song, title, dream,
rising), the lower screen, the water on the stat row and the mood, the sense page, the
inventory and carrying, condition and wear, throwing, the hole and the rope, pushing and pulling,
the golden toad with its page and song, the golden door and the golden key, worms and digging,
the stained shirt (an item; its `inspect the stains` detail stays and wakes nothing), corpses,
lanterns, light, the torch, beds and sleep, afflictions.

---

## 8. The three foundation stages

Each leaves `node --test opus/test/*.test.mjs` green and the game playable at `/opus/`, seen at
412×783 at 2.625 in headless Chrome. Each commits at its end, as the stage rules say.

### F1: the split

1. **Notes.** Create the stage headings in NOTES.md (Architect, F1, F2, F3, Wave A body, items,
   environment, art, daily life, Wave B creatures, matter, lords, magic, Level 0 .. Level 12).
   Commit ARCHITECTURE.md with your work.
2. **One edition.** Make the esoteric edition the only one (1.3). Move every built test that
   tested shared behaviour onto it (`newGame({ seed })` now makes the esoteric game; helpers' `S`
   is 7, `CONFIG.esotericInteriorSize + 2`); delete tests of the original only.
3. **Remove the story layer** (section 7). The first floor keeps its three rooms; the mother's
   becomes an empty shaped room whose outer gap is wall.
4. **Split** `game.js` as table 1.2, with `game.js` a facade. Make `core/hooks.js` and
   `core/kinds.js` with every function of section 2 (some registries stay empty until a later
   stage fills them: placers, ways, legend). Move the built features into the systems named in
   1.2 and register them (abilities with colours, pages with their `fright` from the built
   `CONFIG.mood.pages`, runs, bumps, occupants, lights, turn phases, `stepped`, `stepTurns`, the
   mood as `beforeAct`/`afterAct`, the corpse's menu with `defineMenu`, the toad's death through
   the `kill` hook).
5. **Terrain flags and masks** (2.9): `defineTerrain` for the built kinds; `setTerrain` and
   `room.rev`; `fov.js` and `path.js` take arrays.
6. **Gathered text and config** (1.1): split `text.js` and `config.js` into `core.js` and the
   per-system files (each system's built words and numbers go to its own file; what several use
   stays core), with the index files listing every system, the stubs included.
7. **The item kind table** (4.3) from the built item tables; the code reads `KINDS.items`.
8. **The glyph contract** (section 5): item and animal views carry `glyph`; edition.js resolves
   glyphs with the char fallback; `esoteric/drawings.js` exists with `export const DRAWINGS = {}`
   and `drawingMask(id, cut, turn, flip) => null`; the CSS variables of 5.2; event lines' `color`.
9. **Stubs** for `matter`, `lords`, `magic` (index.js, api.js, text, config, one trivial test each).
10. **Keeping across games**: an event `{ type: 'keep', key, value }` that main.js stores under
   `likelike.opus.kept`, and `newGame({ kept })` that hands it back as `g.kept` (part 04's record,
   later). Remove the importmap from index.html.
11. **Contract tests** (`test/contract.test.mjs`): every ability has one of the eleven colours;
   every kind row has its required fields and a glyph char; every row's words exist in its
   owner's text; no sim file imports a screen file; no `room.t[...] =` outside `world.js`; TEXT
   and CONFIG top-level keys don't clash.

Done when: the game plays exactly as before but for what section 7 took out, and every module
named in 1.1 that F1 makes exists.

### F2: handcrafted levels

1. **The format and loader** (4.1): `levels/legend.js`, `levels/load.js`, `levels/plan.js`
   (section 10 as data), `levels/index.js`. `definePlacer` types `animal`, `thing`, `stock`, `fx`,
   `hole`, `bed`. Delete `gen.js`; its helpers that live on (`variation`, `backTo`, `lanternSpots`)
   move to items and environment.
2. **All levels at once.** `newGame` builds `g.levels[0..12]` from the files; `g.floors` goes;
   `goToLevel` keeps `g.level === g.levels[g.depth]`. A game made without `opening` begins at
   level 1's `arrive`. The test "different seeds give different games" becomes "different seeds
   give different moment-to-moment play" (seeds no longer change a level).
3. **The 3 by 3 block** (3.2): places, `nb`, shared passage objects, `room.key` fixed.
4. **Ways** (`core/ways.js`): a hole drops you, and anything thrown, onto the same place and
   square one level down; stairs pair by place (4.1), you arrive just inside the `<` going down
   and just inside the `>` going up; a rope tied at a hole hangs to the square below and is a way
   back up (built); a level file may hang a rope already (`hole` placement, `rope`). The chamber is
   level 0, place 4, hole at (3, 4) over level 1's place 4.
5. **Fixtures by square** (3.3): `room.bed`, `room.chest`, `room.closet` become `room.fx[i]` with
   `room.under[i]`; pushing and pulling moves the record. Stub fixture kinds `refrigerator` and
   `table` (items, with a title page and a plain readout) so level 1's kitchen can stand. A
   fixture's battery is data, `fx.battery = { charges } | null`, read through items' api
   `batteryOf(room, i)` and spent through `drawCharge(g, room, i, n)` (both F2).
6. **Level 0** from the built top room, with nothing random: closet at (3, 1), chest at (5, 1),
   bed at (1, 1) waking at (1, 2), lanterns at (0, 3) and (6, 3), hole at (3, 4); the chest's
   dagger (fair), wooden spear and torch; the closet's stained shirt, rope, pants (three
   pockets, plain) and belt + holster.
7. **Level 1, real**, exactly as `spec/opus-levels.md` draws it (its nine rooms, pictures, light,
   ways, fixtures and things; where a thing's system isn't built yet, leave it out and say so in
   NOTES.md). In brief, as first planned here: the soft grass
   room you land in (place 4, glowing grass, under the chamber's hole); the worm ground with the
   golden toad asleep on its den, worms under its purplish grass (a `worms` stock, 4, 1 in 60), a
   lantern; the tower, whose stairs to level 2 stand behind the golden door, the key inside the
   toad; two bare holes in two other rooms, neither in the landing room; the kitchen (tiled, a
   lantern, a refrigerator with a battery of 5 and a table: stubs until items makes them work).
   Built lines it keeps: the first room's sense lines on the landing room, the toad's room's on
   the worm ground.
8. **Levels 2 to 12, as their block**: the grid, rooms, passages and every way of
   `spec/opus-levels.md` section 2, at their exact places and cells, so the levels test passes;
   each room's terrain taken from its picture in section 3 wherever the legend's character is
   already built (else plain ground), with no animals or things yet. Level agents fill them later, the throne room a plain shut room at level 12's place 4.
   Level agents replace them.
9. **Animals generalised**: `level.animals` (3.4); `KINDS.creatures` with the golden toad (4.3);
   brains (`'toad'`: the built hostile chase and bite, and the built calm life); the calm life as
   part 05's day in `sys/life/day.js`, reading the kind's `day` row; many animals to a room (6
   points); the toad occupant with its bump (page while asleep, attack while awake) and readout;
   `toadAt` becomes `animalAt(room, x, y)`.
10. **Stocks** (3.3): `room.worms` becomes a `worms` stock; digging, the toad's eating and
   regrowth read stocks, through life's api `stockAt(room, kind)` and `takeHelping(g, room, kind)`.
11. **Tests**: `test/levels.test.mjs` (4.1); the built toad, life, top, travel, light tests moved
   to the new shapes.

Done when: you wake in the chamber, jump or climb down to level 1, meet the golden toad at its
worms, can kill it for the golden key, open the golden door, take the stairs, and walk every
placeholder level down to 12 and back up the stairs and a hanging rope.

### F3: the body's first five steps (part 08 build order 1 to 5)

1. **Love moves.** A kill by your doing gives love by size: small 1, medium 2 (the toad), large 4
   (`kill` hook, `gainLove`). Waking after a death costs 1 (and 1 more for each grave thing, none
   yet); love never goes below 0. Dying with none ends the game: `endGame(g, 'lost')`, one black
   page with the slot `[THE LAST SCREEN, LOST]` (left off), then a press goes to the title page and
   a new game. `endGame(g, 'won')` the same with `[THE LAST SCREEN, WON]`, callable now (lords call
   it later; a test calls it).
2. **Health of 10.** `CONFIG.body` hp 10. Waking after a death: exactly 3 hp (or the top, if lower),
   at least 3 energy, nothing else changed: afflictions, hunger, the count of waking all carry
   (M3, M4); it no longer counts as a sleep. Eating gives no hp (the corpse's built 1 hp goes).
   Rest is not offered (as built).
3. **Stamina** (B1 to B5, B11). Energy 0 to 8 for you and every animal. Spent by: a step on open
   ground 1 in 20; a blow 1; a throw 1; a push or a pull 2 (built); a climb up a rope 2, down 1; a
   dig 1. Given back only while still: 1 every 3 turns with nothing hostile in sight, 1 every 12
   with something (`body.still`, `breathe`); a bed refills it. *Winded* at 2 or less, *spent* at 0,
   each with a plain stand-in log line once as it comes. Spent: a step takes two turns, no effort
   (push, pull, climb up refused with a line), a blow costs nothing, lands half as often and does
   1. The toad's bite costs it 1; it recovers 1 in 3 turns while it does not bite; after eight
   bites it is spent and feeble.
4. **The attributes page's two lines** (B12, J11, O2): first, how tired you are: *rested* (under
   300 turns awake) or *tired*, then the first true of *spent*, *failing*, *winded*, *weak*;
   *exhausted* alone. Second, the state of mind from the mood: *calm* (under 0.25), *anxious* (to
   0.5), *afraid* (0.5 and over), *anguish* (0.9 and over), each in its colour of table 3.8
   (`KINDS.conditions`). *Afraid*: your swing lands 15 in a hundred less. The words are part 08's,
   from *The Way of Tarot*, in `text/body.js`.
5. **The belly and weakness** (D1 to D5, B6 to B8). Belly 0 to 2 meals, 1 when the game begins,
   1 burnt every 300 turns, asleep too. *Hungry* under ½ (breath back half as fast; the mood stands
   0.05 higher; said once). Empty: *starving*, and each 250 turns empty a step of vigour: *weakened*,
   *starved*, *wasted*, then the fourth step. Weakness, one hidden sum: 2 a step of vigour; a sprain
   1, a broken bone 2, bleeding feet 0 (the built afflictions by grade); each point takes 1 from
   the top of energy and 5 in a hundred from your swing. *Weak* at 3, *failing* at 6, *exhausted* at
   8: you collapse 50 turns, helpless; if nothing has lifted a point by then, you die (a death like
   any other). Eating a corpse: a meal of its meat at a time, up to what the belly holds (the
   corpse keeps the rest: medium 3 meals, small 1, large 8), relieving hunger and a step of vigour
   per whole meal, nothing else. Daily life (wave A) takes over food.
6. **Body's api** as listed in 6.2 rule 3, each working in its simple form, with tests.

Done when: the toad can kill you, you wake with 3 hp and a love less, the toad gets winded, the
attributes page reads *tired, winded* / *afraid* in a fight, a long walk without food ends in
exhaustion, and the last screen comes when love is gone.

---

## 9. Every agent after the architect

- Read this file, your part of the spec, the join's rulings on it, and NOTES.md.
- Build only inside `opus/`, only in the files 6.1 gives you; in a wave, in your own worktree.
- Decide, never ask. One line per real choice in NOTES.md under your heading.
- Words: names, one-word states and plain readouts only; Roy's prose is a `[SLOT]` the page
  leaves off; plain stand-in log lines for mechanics, marked `// PLAIN stand-in`.
- Determinism: chance only from `g.rng` (as built) or `rngOf(g, name)`; nothing about a level is
  random.
- `node --test opus/test/*.test.mjs` green before you commit; tests for what you build.
- See it: serve the worktree with `python3 -m http.server <free port> --directory <worktree>`,
  load `/opus/` in headless Chrome at 412×783, device scale 2.625, mobile (as
  `tools/intro-shots.mjs` does; your scripts in the scratchpad); `window.__likelike = { game, act,
  view, renderer }` lets a script skip the waking and set state. Look at the pictures. Stop the
  server.
- Commit on your branch: `git add opus`, a plain one-line message, a blank line, the co-author
  line. Never push, never switch branches, never stash.

---

## 10. The fixed draws: the dungeon plan

**The dungeon is designed in full in `/Users/royschwartz/like-like/spec/opus-levels.md`** (the
level designer's, December 6, about 2,800 lines, its alignments checked by script). It wins over
anything this file said before about the plan. Read its sections 0 (the legend of its room
pictures), 1 (the choices), 2 (the block: every level's grid, passages and every way between
levels, with exact places and cells) and the level you are building in section 3. `plan.js` is
written from its sections 1 and 2.

In brief:

- **The three lords**, slots on the great door in this order: THE AWARE LANTERN (light yellow,
  sleeps on 11 in the room of light `[0,2]`, reaches level 8; bane the deep green staff), THE
  NAMELESS SHELL (black, sleeps on 12 in the bottom `[1,2]`, the room the great door faces;
  reaches 11; bane the light green sickle), THE IMPERSONAL GUIDE (violet, sleeps on 11 at the
  crossing `[2,2]`, reaches level 4 as a merchant at crossings; bane the flesh mace).
- **The five magic weapons:** the flesh mace on 5 `[1,1]` (the bath), the light blue bow on 7
  `[1,0]`, the red axe on 8 `[1,2]`, the deep green staff on 9 `[1,1]`, the light green sickle on
  10 `[2,0]`.
- **Tendencies** (first; second): 1 soft grass; 2 young river; 3 dark mirror, soft grass; 4 black
  sand; 5 lake of fire; 6 soft grass, dark mirror; 7 empty lake; 8 sealed cavern, luminous cave;
  9 golden garden; 10 deep water, dead water; 11 domain, luminous cave; 12 domain, dead water.
- **Places** are `[gx,gy]`, gx 0..2 west to east, gy 0..2 north to south; cells `(x,y)` 0..6
  with the ring as wall; passages always at the middle of a wall: north (3,0), east (6,3), south
  (3,6), west (0,3). The chamber is over level 1's `[1,1]`; its hole at (3,4) lands on level 1
  `[1,1]` (3,4). Stairs down at a place and wall cell arrive at the stairs up of the level below
  at the same place and cell, stepping in to the open cell just inside.
- **Thirty-two ways down**, in its table 2.2: stairs, bare holes, holes with a hatch, the slope
  (4 to 5), the abyss (a 3 by 3 hole, 4 to 5), the hanged tree's root (9 to 10), and two short
  ropes already hanging (level 4 `[0,2]`, fair; level 8 `[0,0]`, poor).
- **Level 12** has eight rooms, the throne room in `[1,1]` with the great door facing south onto
  the Shell's room `[1,2]`.

---

## 11. Changes made in F1

F1 built the contract above with these changes and additions. Where this section and the
sections above differ, this section holds.

**Hooks.** `src/core/hooks.js` also exports `emit(name, ...args)`, `ask(name, ...args)` (every
answer), `first(name, ...args)` (the first answer not null) and `askById`, and the registries
themselves (`HOOKS`, `ABILITIES`, `PAGES`, `RUNS`, `CHOICES`, `ATTRIBUTES`, `OCCUPANTS`, `BUMPS`,
`AIMS`, `WAYS`, `MENUS`, `LEGEND`, `PLACERS`, `COLOURS`). `on(name, fn, { order, id })`: `id`
names a handler's answer to `beforeAct`; `afterAct` gets `before` as an object of the answers by
id (the mood's is `before.mood`). New event hooks, beside those of 2.2:

| Name | Signature | When it runs |
|---|---|---|
| `fell` | `(g, ev)` | you fell down a hole (not by a rope), after the descend line, before the turn moves: body lands you |
| `placed` | `(g)` | you were put on a square other than by a step (down a hole, stairs, waking): what stands there makes way |
| `saw` | `(g, room, vis)` | sight was worked out and remembered: corpses remember what was seen |
| `readout` | `(g, room, i) => readout or null` | holding on a square, before its terrain kind's readout: a lantern, a hole overhead (`first`) |
| `logLink` | `(g, key) => { key, name, held } or null` | a gained thing's underlined name in the log (items) |
| `cell` | as 2.2 | also the built extras: the rope in a hole, a hole overhead, the closet open, which way a chest or closet is turned, a lantern |

`enterLevel` is emitted with `how` = `'hole'`, `'ropeDown'` (climbing down a rope), `'rope'`
(climbing up one) or `'stairs'`, after the turn count moves. `endTurn` returns its `t`, which also
has `hit` (something struck you this turn) and `idle`; `checkDeath(g, ev)` marks the turn under
way. The built regrowth of worms and grass runs on `turn.animals` at order -10, before the animals,
as built (moving it to `turn.world` changes what a seed does; wave A life may).

**Registrations.** `defineOccupant` takes also `all(g, room)` (its records in a room, for "in
sight" questions), `hostile(g, room, rec)` (awake and against you: stops travel and quiet work)
and `meet(g, room, rec)` (walking into it opens a page: a travel takes its last step into it);
`seen(g, room, i, vis, shown, rec)` gets the record. You are an occupant too (layer `you`, order
0, not blocking). `thingAt` returns `{ layer, ...view }`. `defineAbility` takes also `context: true`
(what the wide button does: stairs, a corpse, grass to inspect) and `slot: 'second'` (a push);
`offered` may return an array with nulls in it, to keep instances of abilities with the same
arguments side by side; `label(g, arg)`. `definePage` takes also `closes` (the button that closes
it again: the star its list, the dots the options) and `next(g, ev)` (a page with no choices, on a
press: the waking's). `defineMenu` takes `overMap: true` for a menu you can walk away from (a
corpse's); a menu entry's `run` is a run of `RUNS`, called with `e` null.

**Terrain.** Two more flags on the built kinds: `enter` (walked into as a way: a travel may end
on it, never pass it: a gap, stairs) and `meet` (walking into it opens it: bed, chest, closet,
hole). The built kinds' readouts live with them in `core/world.js`. `masks(g, room)` adds `solid`
(drawn with the walls); masks are worked out each time (cheap), and `setTerrain` bumps `room.rev`
for whoever wants to cache later. `terrainMasks(t)` gives a terrain array's masks for tests and
for travel's "as you know it" room. `gen.js` still writes its own new rooms until F2 deletes it.

**Chance.** `rngOf` keeps the built streams' seeds under the names `fate`, `life`, `feet`, `wear`.

**State.** `g.known = { worms: false }` from the start. `g.aiming = { by: 'throw', item }`.
`g.kept` and the `keep(g, key, value, ev)` helper are in `core/state.js`. `g.inv` stays, always
null (the archived original's screen).

**Core reaching a system.** `core/ways.js` and `core/act.js` import `sys/items/api.js` (the rope
you carry; opening the inventory). No other core file imports a system.

**Text and numbers.** Core keeps `repeated stat button context observe readout hole menu log`
(the log's core lines are the ways': descend, ascend, the rope at the hole). The systems' files, as
built words moved: `TEXT.items = { thing, slot, condition, inCondition, burn, detail, item,
ability, log }`, `TEXT.body = { affliction, log }`, `TEXT.animals = { who, title, toad, log }`,
`TEXT.life = { corpse, inspect, log }`, `TEXT.environment = { sense }`, `TEXT.waking` (the waking's
screens). `CONFIG.body = { player, fistDamagePerStr, playerHits, sleep, energy, fall, afflictions,
feet, mood }`, `CONFIG.items = { carry, wears, condition, wardrobe, torch, rope, shove }`,
`CONFIG.life = { day, worms, grass, digTurns, eatHeals }`, `CONFIG.animals = { toad }`,
`CONFIG.environment = { sense }`, `CONFIG.waking = { song }`; the rest stays core. A page's
`fright` is in `CONFIG.body.mood.pages`.

**Items.** A row of `KINDS.items` also has `wears: true` where the thing has a condition (weapons,
clothing); the built rope and golden key are `tool`, the worms `food` with `alive: true`.

**Pages.** The attributes page has no halves (its memories went); it keeps its back shown.

**Tests.** The system prefixes in F1: `items.test.mjs`, `body.mood.test.mjs`,
`environment.light.test.mjs`, `life.test.mjs`, `animals.toad.test.mjs`, `waking.test.mjs`,
`matter.stub.test.mjs`, `lords.stub.test.mjs`, `magic.stub.test.mjs`, `art.glyph.test.mjs`, beside
the shared `contract`, `rules`, `travel`, `log`, `fuzz`, `determinism`, `esoteric*`, `top`, `sea`,
`water`, `waves`, `morph`. `test/helpers.mjs` has `S` 7, `idx`, `DOOR`, `ARRIVAL`, `masksOf`.

---

## 12. Changes made in F2

F2 built the handmade levels and the generic animals with these changes and additions. Where this
section and the sections above differ, this section holds (section 11 still holds over the rest).

**The legend is the design's.** `src/levels/legend.js` defines every character of
`spec/opus-levels.md` section 0, so a level agent copies a room's picture from the design as it is
drawn there. This replaces 4.1's core legend table (and its reserved ranges for those characters;
`defineLegend` still adds new ones). A character has a meaning on the ring and one inside it (the
loader takes the one for where it stands, else the other): `#` cave wall / solid rock, `F` a wall of
fire across a passage / burning water, `C` crystal wall either way. Each meaning names the terrain
kind it stands for (`t`) and what it stands as until a system defines that kind (`stand`): plain
ground inside, wall on the ring. So environment defining terrain `sand` makes every `s` sand, with no
change to the legend or any level file. Stand-ins now: every water, every ground but dirt and grass,
crystals, the abyss, the slope, hives, ant heaps, spouts and the computer stand as floor; winding,
thorny and crystal walls, nostrils, rifts, springs, the tree's trunk and the great door as wall; a
hatch (`0`) as a bare hole. Fixtures: `B` bed, `Q` chest, `U` closet (built), `Z` refrigerator, `Y`
table, `P` squeezer, `M` healing machine (stubs, below). Grass: `"` plain, `g` glowing, `p` purplish,
per square (`room.grassAt`, read by `grassOf(room, i)` in `core/world.js`; `room.grass` is the kind
most of the room's grass is). `L` is a lit lantern in a wall; `_` and `H` make the room tiled.

**Passages.** A gap at a side's middle makes one passage object shared by the two rooms
(`room.pass[side]`, `level.passages`): `{ kind, a, b, side }`, its kind from the character (`open`,
`narrow`, `barred`, `door`, `golden`, `thorns`, `rubble`, `flooded`, `secret`, `fire`, `great`, and
`thornwall` for an open gap in a thorny wall). A kind not in `KINDS.passages` yet acts as `open`
(`passageRow(pass)`); environment defines `open` now (its `lets`). The gap square is terrain `door`;
the golden door's is `golddoor` in both rooms (opened, both become `opendoor`, now a passage
terrain, and the passage's kind `open`); the great door's is `greatDoor`, which stands as wall, with
no passage, until lords define it. `canPass(room, dir)` (world.js) is whether a body goes through
now: you (act.js) and animals (move.js) both ask it.

**Level files** (`src/levels/level-NN.js`): `{ depth, tendency, arrive?, rooms: { nw|n|ne|w|c|e|sw|s|se:
{ kind, map, style?, grass?, sense?, heights?, water?, put? } } }`. Places are named in files and
numbered in state (place = gy * 3 + gx). Placements, by their one type key:
`{ animal: kind, at, home?, asleep?, carries? }` (animals), `{ thing: key, at | in, ...fields }`
(items: on the ground as `layDown` lays it, or into the fixture on that square),
`{ stock: kind, on?, now?, holds?, every? }` (life; what is left out is `CONFIG.life.stocks[kind]`),
`{ fx: [x, y], ...state }`, `{ hole: [x, y], out?, rope?: { yards, ruin } | { root: true } }` (a rope
already hanging; a root hangs the same and cannot be taken), `{ bed: [x, y], wake: [x, y] }` (the
last three core, in `load.js`). The loader keeps the picture (`room.picture`), turns wall that
touches no open ground into void (rock outside the room, as the built shaped rooms had), faces each
chest and closet to a wall, gives each bed a waking square and each hole a square to come out on.
`buildDungeon()` makes all thirteen and hangs the ropes. `levelDistances(level, { place, x, y },
{ locked })` and `reaches(...)` walk a level as you do. Levels 2 to 12 are the design's pictures with
no animals or things, but the two short ropes (level 4 `sw`, level 8 `nw`) and the hanged tree's
root (level 9 `w`), which are ways.

**The plan** (`src/levels/plan.js`): `LORDS`, `WEAPONS`, `TENDENCIES`, `WAYS` (the 32 of 2.2, with
`BUILT_WAYS`, the kinds the game has now), `BATTERIES`, and `BLOCK` (each level's room kinds by
place, its passages with their kinds, its fixtures). `test/levels.test.mjs` checks every level
against it and against 4.1's rules, with one difference: stairs may stand at a side's middle where
that side is the dungeon's edge (the design puts them there), never where a passage is.

**State.** `level.places` (9, null where rock) is the rooms by place, and `currentRoom(g)` is
`g.level.places[g.room]`; `level.rooms` is the present rooms in place order. `g.levels` holds all
thirteen; `g.floors` and `level.entrance`, `level.toadRoom`, `level.golddoor` are gone.
`level.stairs` is a list; `stairsAt(level, place, x, y, way)` (ways.js). `levelAt(g, depth)` is
`g.levels[depth]`; `goToLevel(g, depth, place, x, y)` only moves you (and runs `placed`): the way
that moved you says its line, emits `leaveLevel` before and `enterLevel` after, and takes the turn.
`g.bed = { depth, room, x, y }`. A fixture's record keeps the ground under it as `fx.under` (not a
room-level `under`); `fxAt`, `fxIn`, `fxOf`, `moveFx`, `backTo` are in `core/world.js`, and a
terrain kind's `fx` is the record a level is made with. `room.lanterns` are `{ x, y, lit }`.
`level.whole` is set at `levelBuilt` (life).

**Animals are kept by room**, `room.animals`, not `level.animals` (3.4): lookups by square are the
common case. `animalsOf(level)` is every animal of a level in id order (the order they act in).
A record: `{ id: 'a<n>', kind, depth, room, x, y, home: { room, x, y }, hp, asleep, calm, stirred,
lastSeen, carries, body, sys, ... }` and the built day's fields. A room holds animals up to
`CONFIG.animals.roomPoints` of `CONFIG.animals.points` by size (`roomFor`, `pointsOf`,
`roomPoints`); `moveAnimal(a, from, to)` moves one between rooms of its level. Brains:
`defineBrain(name, (g, room, a, ev) => struckYou)` (animals api); `'toad'` is the built one. A
kind's `page` opens through `defineAnimalPage(page, (g, a, ev) => ...)`; a kind with none is struck
when walked into. The view of an animal is `{ kind: 'animal', key, name, asleep, glyph }`.

**The creature table and the day table.** A creature row (sys/animals/kinds.js): `size, color,
glyph, hp, blow { kind, much, lands }, stats, brain, page, temper, sleeper, moves, hostile
{ sleepsAfter, wander }, day`. Its `day` (part 05's row; null for no day of its own): `homeStock`
(the stock its home room keeps for it to live its day), `foods` (first, second, last: keys of life's
`FOODS`), `range`, `fill`, `gorge`, `firstHunger`, `hungryEvery`, `roam`, `stroll`, `away`,
`toGrass`, `lost`, `steps`, `hp`, `hits`. `CONFIG.animals.toad`, `CONFIG.life.day` and
`CONFIG.life.worms` are gone into the golden toad's row and `CONFIG.life.stocks`. A food:
`defineFood(key, { limit: 'fill' | 'gorge', here(g, home, a), at(g, home, a, spots), take(g, home, a) })`;
the toad's are `wormsLying`, `worms` and `grass`. An animal lives its day only on the level you are on.

**Hooks.** `fell` handlers answer with the line to say (a string) instead of saying it: a fall says
what you land in and the hurt if both fit in an action's two lines, and the hurt alone if not.

**Fixtures.** `refrigerator`, `table`, `squeezer` and `healingMachine` are stub fixture terrains
(sys/items/fixtures.js): walked into, a page titled with the name (`fixture`), nothing on it; held,
the name; a battery as data (`fx.battery = { charges }`), read and spent through items' api
`batteryOf(room, i)` and `drawCharge(g, room, i, n)`. Only the chamber's chest and closet push and
pull (part 01 rule 17, join ruling 32).

**Apis added.** Items: `batteryOf`, `drawCharge`, `variation` (moved from gen.js). Life: `stockAt`,
`takeHelping`, `defineFood`, `FOODS`. Animals: `animalsOf`, `rowOf`, `nameOf`, `hitChance`,
`pointsOf`, `roomPoints`, `roomFor`, `moveAnimal`, `makeAnimal`, `goesHome`, `defineBrain`,
`defineAnimalPage`, `BRAINS`. Environment: room kinds (`KINDS.rooms`, every kind the design names,
each with its colour and sense slot id), the twelve `KINDS.tendencies`, `KINDS.passages.open`.

**Words.** `TEXT.animals.name[kind]` and `title[kind]`; the log's `hits`, `misses`, `dies`, `wakes`
and `TEXT.body.log.youHit`, `youMiss` take the animal's name (PLAIN stand-ins; the toad's lines are
the same as built). `TEXT.items.fixture` names the stub fixtures. Every room kind has four sense
slots in `TEXT.environment.sense.room` (a sight still a slot gives way to his line for a room below).

**Tests.** New: `levels.test.mjs`, `animals.many.test.mjs`, `items.fixtures.test.mjs`,
`life.stocks.test.mjs`. The built tests were moved to level 1 as made by hand; tests of what gen.js
made by chance (room shapes, random furniture and closets, the mirrored stairs) went, and
`test/helpers.mjs` has `TOP_FLOOR`, `setFurniture`, `darkRoom`, `TOAD`, `toadIn`, `toadOn`.

---

## 13. Changes made in F3

F3 built the body's first five steps (part 08 build order 1 to 5) with these changes and additions.
Where this section and the sections above differ, this section holds (sections 11 and 12 still
hold over the rest).

**The body system's files.** `sys/body/`: `sheet.js` (your body record, weakness, the tops of hp
and energy, spent and winded, helpless, the words), `effects.js` (the effect form, lines, doses,
modifiers, the residues), `combat.js` (your blows, `harm`, `treat`), `energy.js` (spending,
breath, efforts, winded and spent, the animals' breath), `belly.js` (hunger, `eat`), `clock.js` (the
body's turn), `love.js`, `death.js` (dying, waking, the collapse, the end), `sleep.js` (beds),
`afflictions.js` (built), `mood.js` (built, extended), `conditions.js` (`KINDS.conditions` and the
attributes page's lines).

**The body api** (`sys/body/api.js`), the entry points every system calls:

| Function | What it does |
|---|---|
| `harm(g, who, blow, ev)` | `blow { much, kind, by }`; off hp (yours never below 0); at none you die (`checkDeath`), an animal dies by `by` (you: `'g'`, the default). Returns `{ dealt, died }` |
| `spend(g, who, n, why)` | energy spent, never below 0; returns what it had to give. For you it marks the action not still and counts toward work's hunger |
| `exert(g, who, what)` | `spend` by name from `CONFIG.body.effort` (`blow`, `throw`, `climbUp`, `climbDown`, `dig`, `up`) |
| `breathe(g, who, still, hostile)` | one turn of breath for a body; returns its energy |
| `lags(g, who)` | a spent body steps every other turn: true on the turn it must stand |
| `gainLove(g, n, why, ev)`, `loseLove(...)` | the ledger, whole points, never below 0; each returns what moved |
| `wakingPrice(g)` | 1 (and later 1 for each grave thing) |
| `eat(g, food, ev)` | `food { meals, color, weight, source }`; as much as the belly has room for (it needs room for a helping); a whole meal lifts a step of vigour; the taint lands; returns the meals eaten |
| `hasRoom(g)` | room in the belly for a helping |
| `treat(g, choice, ev)` | a treatment: hp refilled; `choice` an affliction id mended |
| `endGame(g, 'lost' \| 'won', ev)` | the last page (`id: 'end'`); `g.over` set; a press restarts at the title |
| `apply(g, who, effect, { ev, by })` | the one form (2.14); returns `{ took }` |
| `defineLine(line, spec)`, `defineModifier(fn)`, `statOf(g, who, line)`, `amountOf(effect)`, `takesHold(g, who, weight)`, `shares(color, weight, residue)` | the effect form's parts |
| `topHp`, `topEnergy`, `energyOf`, `weaknessOf`, `modifierOf`, `isHelpless`, `isSpent`, `isWinded`, `isExhausted`, `swingOf`, `hungerWord`, `vigourWord`, `tirednessWords`, `mindWord`, `isAfraid` | readings of a body |
| `playerDamage`, `weaponDamage`, `strength`, `attack`, `weaponInHand`, `blowKind`, `feebly`, `afflict`, `tired`, `wakeInBed` | as built, `strength` now read through `statOf` |

**The effect form** (2.14) as built. `effect = { line, does, much, long, kind, place, color, source,
hold }`. Lines now defined: the level lines `strength`, `will`, `speed`, `perception`, `topHp`,
`weakness` (read through `statOf`: base, then every live dose and modifier, adds and takes, then
sets; any `long` on a level line is a dose, `once`/`good`/`healed` with no end); the stores `hp`
(combat.js), `energy` (energy.js), `belly` and `taint` (belly.js, effects.js), `love` (love.js),
`mood` (mood.js; `held`: as a dose, `adds` is added to what it stands toward and `sets` is a floor),
`rest` (sleep.js: the count of waking); and every `KINDS.conditions` key (`body.conditions[key] =
{ since, until }`). `does: 'lifts'` ends a condition, or a level line's doses (from `source` if
named). `hold` (1 to 20) makes the effect take hold only against will (A9). A dose from the same
source on the same line renews and does not add (A10). An unknown line does nothing (`took: false`).
Sizes are read per line: `CONFIG.body.sizes`.

**State.** `g.body` (made by body's `newGame` hook at order -100) as 3.6 has it, and: `at` (the turn
the clocks last ran to), `emptyFor`, `fed`, `breath`, `rest`, `worked`, `held`, `heldFor`,
`leftDepth`, `told { breath, hungry, starving, vigour }`, `lag`. `collapsed` is `{ due: true }` as
exhaustion comes and `{ since, until }` while you lie. `g.hp`, `g.maxHp` (10), `g.energy`, `g.love`
stay on `g`. An animal record has `energy` (made by `makeAnimal`), and `body.actedAt`, `body.breath`,
`body.lag`, `body.doses`, `body.conditions`, `body.taint`. A corpse has `meat` (meals).

**Hooks.** New: `refuse` `(g, what) => line | null`, asked with `first` before an effort that may be
refused (`'climbUp'` from `core/ways.js`; body answers). Body listens to `stepped`, `enterRoom`,
`leaveLevel`, `enterLevel` (steps and climbs), `beforeAct` (id `breath`: the action starts still),
`afterAct` at order -10 (the collapse), `turn.you` at order 20 (the clock), `turn.after` (winded and
spent at 10, hunger at 20), `turn.animals` at order 10 (the animals' breath and doses), `kill`
(love), `died` (waking or the end), `stepTurns` (spent: 2).

**Core.** `core/log.js` has `sayAnyway(g, text, kind)`: a line that must be said within the two
lines an action (dying, collapsing, getting up), letting go of the action's later lines that were
not themselves said anyway. `core/ways.js` asks `refuse` before a climb up a rope.

**Pages and the attributes page.** `definePage('end', { back: false, next })`. Attribute orders:
10 how tired you are (B12, plain), 20 the state of mind (J11, its colour), 40 `empty`, 42 the needs
(hungry or starving, then weakened, starved or wasted), 50 the built afflictions.

**Kinds.** `KINDS.conditions` rows `{ key, color (one of the eleven or null for plain), family,
weakness, order }` for the words F3 uses: rested, tired, winded, spent, weak, failing, exhausted,
anguish, afraid, anxious, calm, full, hungry, starving, weakened, starved, wasted, empty, dying.
Their words are `TEXT.body.condition[key]`.

**Words.** `TEXT.body.condition`, `TEXT.body.words` (a line of words, "tired, winded"),
`TEXT.body.log` `woke`, `winded`, `spent`, `tooSpent`, `hungry`, `starving`, `weaker(word)`, `full`,
`collapse`, `getUp`; `TEXT.body.end.lost`, `.won` (slots, left off the page);
`TEXT.readout.modifier.dying`, `.spent`.

**Numbers.** `CONFIG.body`: `player.hp` 10, `swing`, `energy { max, still, watched, winded, held,
animal }` (the built `back` is gone), `effort`, `work`, `rest`, `belly`, `weakness`, `love`, `wake`,
`mind`, `sizes`, `hold`, `residue`, `sleep.vapour`, `afflictions[id].weakness`, `mood.hungry`,
`mood.starving`, `mood.ailingAtMost`, `mood.hurt` 0.1. `CONFIG.life.meat` (by size); the built
`CONFIG.life.eatHeals` is gone.

**Built behaviour changed.** Dying no longer makes you whole or counts as a sleep; energy comes back
only while still; eating a corpse gives no hp and takes a meal at a time; the toad tires; your swing
lands less when weak or afraid. The built tests that checked the old behaviour were changed to the
new (top, mood, esoteric-abilities, esoteric-pages, life's hit rates, levels' climbs, fuzz's last
page).

**Tests.** `body.love.test.mjs`, `body.stamina.test.mjs`, `body.belly.test.mjs`,
`body.effects.test.mjs`.

---

## 14. Changes made in the foundation's review

The review after F3 played the fork through at 412×783 and drove random play on every level. Where
this section and the sections above differ, this section holds (sections 11 to 13 still hold over
the rest). Core is frozen from here on.

**Hooks now as 2.2 has them.**
- `blocks` `(g, room, x, y, who) => boolean` is asked: `who` is `g` for your step, an animal record,
  or null for "any animal". `blockedAt(g, room, x, y, who)` in `core/world.js` asks it; `mayStand`
  (every animal's step, `nearestFree`, `standable`) and your step (`core/act.js`: no step, no turn)
  heed it. Occupants that stand in the way are still `blockerAt`'s (2.8); the hook is for what is
  not an occupant (a fire an animal will not walk into).
- `enterLevel` and `leaveLevel` are emitted with `how` = `'start'` (enterLevel only, at the end of
  `makeState`, after the `newGame` hooks, for the level you begin on: 0 with the waking, else 1)
  and `'wake'` (both, from body's `died`, around waking beside your bed, even on the same level).
  Body spends no breath on either.
- New: `size` `(g, who) => 'tiny' | 'small' | 'medium' | 'large' | null`, asked with `first` for
  your size at a passage (you are `'medium'` when nothing answers; part 01 puts you at large when
  you carry something large).

**Passages by size** (2.9's `lets.body`). `canPass(room, dir, size = null)`: `lets.body === false`
lets nothing through; a size lets bodies up to that size through (`SIZES = ['tiny', 'small',
'medium', 'large']`, exported); no `size` given, any body it lets through at all. Your step passes
your size (above); an animal its kind's (`throughGap`, `goTo`); `wayTo(level, from, to, size)` and
`roomsNear(level, from, n, size)` take it too.

**The rope's foot.** A hole keeps `under`: the ground of the square below before a rope hung there
(the loader's `hangRope` and `ropeDown` both set it). Taking the rope up gives that square its ground
back (it was always `floor`).

**Log.** `makeRoom(g, text, keepFirst = false)` in `core/log.js`: lets go of the action's latest
lines that were not said anyway until `text` fits (`sayAnyway` uses it). Used where a result matters
more than what came by itself during the action: a dig's find (`keepFirst`, so "you dig" stays), and
a fall's hurt. A fall now counts what its `fell` hooks said themselves (a thing worn out) before it
decides whether "you descend" fits. Taking from a chest or closet with full hands says the swap only
when it fits with the taking; a thing that falls out of a pocket when its clothing comes off is said
only if it fits.

**Worms.** Purplish grass gives worms only from its room's `worms` stock: a room with none (level 2's
worm ground until its level agent places the stock the design gives it) gives nothing to a dig and
reads as still.

**Sense.** His line for a room below ("the room seems blasted out of rock...") stands in for the
sight of a cave room only; a built (tiled) room has no sight line until its own is written.

**`kill`.** The victim handed to `kill` hooks is `{ kind, record, room, x, y }` (the animal's kind
key, its record, the room object it died in, its square), not the record itself.

**Facade.** `game.js` also exports `animalAt`.

**Tests.** `test/foundation.test.mjs`, one test a finding.

---

## 15. Wave A: the contract as the five left it (merged December 7)

Body, items, daily life, environment and art were built in parallel on F1 to F3 and merged into
`opus` in that order. What follows is every change they made to what other code may rely on, so
wave B and the level agents can build on it. Each system's NOTES heading has the reasons; the
merge's own choices are under "Wave A merge" there. Core (`src/core/`) and the level files
(`src/levels/`) were not changed by any of them.

### 15.1 Api exports added (`src/sys/<system>/api.js`)

- **Body.** Injuries: `injure`, `injuriesOf`, `injuryList`, `injuryWord`, `mendInjury`, `mendGrade`,
  `hurtsOf`, `placeOf`, `GRADES`, `PLACES`. Blood and tending: `bleedingNow`, `festerRisk`, `stanch`,
  `tend`, `tendings`. The machine: `treatment`, `treatmentChoices`, `openTreatment`. Blunt blows:
  `stun`, `knockOut`, `isKnockedOut`, `isCowed`, `strikesFirst`, `helplessWord`. Cover: `coverOf`,
  `turned`. Skin and air: `soak`, `chill`, `warm`, `heat`, `ignite`, `breathless`, `hold`, `poison`,
  `drawPoison`, `hasCondition`, `isCold`, `isHot`, `heatOf`, `frighten`. Sicknesses: `catchSickness`,
  `cure`, `sickWith`, `showing`. Residues: `load`, `unload`, `residueOf`, `gradeOf`, `residueWords`,
  `animalTaintWord`, `inMeasure`. The mind and madness: `mindWords`, `carefulWork`, `isFool`,
  `inCrisis`, `isIndifferent`, `isNarcissistic`, `triumph`, `mourn`, `deepen`, `mayStrike`,
  `barredBy`, `madnessOf`, `extraWord`, `isEnraged`, `statWords`, `sleepWord`. Love: `graveThings`,
  `breakCrystal(g, size)` (the environment's own `breakCrystal` is the one the game uses). Beds:
  `sleepIn`, `noSleep`. Elements: `rider`. Rooms that hurt: `addAura`, `aurasOf`.
- **Items.** Carrying: `everything`, `loadOf`, `isBurdened`, `isStuck`, `hasTag`, `tagsOf`,
  `itemRow` (a kind's row), `weightOf`, `packWorn`, `isWearable`. Wear: `wearStep`, `conditionOf`,
  `wearByUse`. Armour: `coverOf`, `turnBlow`, `loudness`, `guards`, `breatheGas`. Magic weapons:
  `magicOf`, `isMagic`, `againstLord`, `lordHarm`, `wearOnLord`, `landPower`, `POWERS`, `BANE`, `KIN`.
  Light and water: `heldLight`, `isLight`, `standingLight`, `flameNear`, `isWater`, `wetAt`, `setLit`.
  Machines: `isCold`, `squeezeCharge`, `chargesOf`, `openMachine`. Vessels: `fillVessel`,
  `liquidIn`, `isVessel`. Traps: `trapAt`, `isHeld`, `holdAnimal`, `freeAnimal`, `youHeld`. Dynamite:
  `blast`, `soak` (a thing soaked: `it.wet`). Ways: `keyFor`, `ladderAt`, `climbsOf`,
  `holeOverhead`, `reachTarget`. Live things: `crawlOut`. Registries: `addStateWords(fn)` (a word in
  a thing's brackets), `addGroundWord(fn)` (a word before its name on the ground; the merge's).
- **Daily life.** The day: `foodFor`, `taintAnimal`, `taintOf`. The clock: `job(name, fn, { every,
  order })`, `timeOf(level)`. Health: `healthOf`, `isHealthy`, `lifeOn`, `judgeHealth`. Stocks:
  `addHelpings`, `stocksUnder`, `livesAt`, `fitFor`, `groundsAt`, `defineStock`, `STOCKS`, `itemOf`.
  Food (life owns all food since the merge): `foodOf`, `isFood`, `stateOf`, `spoilWord`, `mealsIn`,
  `taintOfFood`, `readyMealsOn`, `running`, `foodName`, `saltFood`, `soakFood`. Eating: `consume`,
  `eatItem`, `isBlade`, `carriesBlade`, `fireBeside`. Corpses: `carcassState`, `addCarcass`.
  Searching: `SEARCHES`, `searchToLearn`. `arise(g, room, what, n)`. Habitats: `habitatOf`,
  `spoiledFor`, `fitHome`. Tracks: `tracksAt`, `freshestTrack`, `leaveTrack`. `smoky(g, room)`.
- **Environment.** Lanterns: `lanternOn`, `putOutLanterns`, `flameInHand` (`lanternAt` now means a
  lit lantern only). Sense: `projectedBy`. Water: `waterAt`, `waterKindAt`, `isWet`, `setLevel`,
  `soak`, `youAreWet`, `thingWet`, `landingOf`, `sunkAt`, `underWater`, `hurt`, `waterTerrain`,
  `WATERS`. Fire: `ignite`, `quench`, `kindle`, `isBurning`, `burningIn`, `fuelAt`, `catchFire`. Gas:
  `release`, `puffs`, `thick`, `touches`, `gasColor`, `draughtOf`, `flameIn`, `noAir`, `blast` (marsh
  air going off). Passages: `lets`, `openDoor`, `changePassage`, `passOfGap`. Noise: `roomsHearing`,
  `reachOf`. Light: `lightBonus`, `roomLit`. `breakCrystal`, `explode` (dynamite's blast on a place),
  `tendencyOf`, `leans`, `changesOf`, `bandOf`.
- **Gone at the merge.** Items' `isFood`, `mealsLeft`, `stageOf`, `soakFood` (food is life's).

### 15.2 Hooks

Asked with `first` or `ask`, or emitted with `emit`; who answers. Unanswered ones are wave B's.

| Hook | Args | Fired by | Answered by |
|---|---|---|---|
| `blast` | (g, { room, x, y }, ev) => true | items (a stick goes off) | environment (`explode`) |
| `burdened` | (g) => true | body (a hard step's energy) | items |
| `body.hardStep` | (g, room, x, y) => true | body | environment (slow ground, wading, the slope) |
| `body.badAir` | (g, who) => true | body (the cough mends only out of it) | environment (a coughing gas in your room) |
| `body.lordAwake` | (g) => true | body (the mood's floor) | lords, wave B |
| `body.lordInSight` | (g, kind) => true | body (a dread of a lord) | lords, wave B |
| `body.music` | (g) | the flute played (items; the merge's) | body (ends the dance) |
| `life.barren` | (g, level) => true | life (a lord sleeps there) | lords, wave B |
| `life.spoiled` | (g, a, room, cause, ev) => true | life (an animal's home spoiled) | creatures, wave B |
| `life.disrupted` | (g, room, cause, ev) | life (a room comes to a state) | anyone |
| `life.health` | (g, level, now, was, ev) | life | anyone |
| `life.found` | (g, kind, room, i, ev) | life (a search found a thing) | matter (stings), wave B |
| `life.left` | (g, a, from, to, ev) | life (an animal took the stairs) | creatures |
| `items.splash`, `items.drink`, `items.pour`, `items.gas` | (g, {...}, ev) | items (vessels, thrown glass) | matter, environment |
| `items.mix` | (g, was, added, ev) => liquid | items | matter |
| `items.power` | (g, { color, element, place, room, x, y, animal }, ev) | items (a magic weapon's blow) | environment, matter |
| `items.crawledOut` | (g, { room, x, y, thing }, ev) | items (a small live thing left you) | life, matter |
| `environment.flooded`, `environment.burst`, `environment.passage`, `environment.ignited`, `environment.steam`, `environment.unsealed` | (g, ...) | environment | anyone (life's habitats read the room's state directly) |

Core hooks newly answered: `stepTurns` (body, items, environment: the slowest wins), `size` (you are
large carrying a large thing: environment), `blocks` (traps, weight, dread, fire), `lights`
(computer, fire, crystals), `cell` and `readout` (walls, fire, gas, phantoms, ladders, tracks),
`stepped`, `placed`, `levelBuilt`, `leaveLevel`/`enterLevel`, `kill`.

### 15.3 Registries a system offers inside itself

- Body: `defineLine`, `defineModifier` (F3); a line may define `lift(g, who, effect)`; `defineRoute
  (line, fn)` (effects.js, the merge's) sends an `apply` on a line to another record: every
  sickness key goes to `catchSickness`, and `lifts` cures.
- Items (`sys/items/registry.js`): `addItemChoices(order, fn)`, `addMoreLines(fn)`,
  `addStateWords(fn)`, `addBurnWord(fn)`, `addGroundWord(fn)`.
- Life: `job`, `defineFood`, `defineStock`.
- New kind table: `KINDS.gases` (environment: smoke, steam, dust, dead air, marsh air, fume; a
  matter essence can be a row too).

### 15.4 The view

- `cell.wall`: 'winding' | 'thorny' | 'crystal' on a ring square of that make (the terrain stays
  `wall`); `cell.wallGlyph` the environment's drawing for it. The art draws `cell.wall` as its kind
  (`windingWall`, `thornyWall`, `crystalWall`), except a wall holding a lantern.
- `cell.lanternCold`: a lantern put out. `cell.phantom`: a madness's phantom drawn as
  `cell.thing` (nothing stands there). On a ladder's square `cell.rope` and `cell.holeAbove` are
  false.
- `cell.over` is drawn in full, in order, each a layer: water `{ drawing: 'water', cut: 'shallow' |
  'deep' | 'running' }` (or 35), fire `{ drawing: 29 | 'fire' }`, gas `{ drawing: 22 | 26 | 27 |
  'gas', cut: 'thick' }`, fool's fire 28, thorns 40, bars 9. Burning water draws its own flames.
- Glyph fields added: `rise` (a sign one square across and n more high), `flicker`, `dim`, `size`
  for characters, `span` with the thing's `anchor: [x, y]`; a drawing with no colour or ink takes its
  join colour. `cell.tint` may be any of the eleven. A page line's `glyph` (one or a list) is
  drawn before its words.
- A lit stick of dynamite on the ground is drawn in flame ink; a vessel's sign in its liquid's
  colour; a magic weapon's `↑` in its colour. Food lies in an ink (never one of the eleven).

### 15.5 The legend, placements and rows

- No legend character changed (`src/levels/legend.js` is as F2 left it); every character now has its
  real kind. Environment: the grounds (straw, villi, sand, `saltCrust`, thorns, brambles, mud,
  `crackedMud`, rubble, bones, ash, embers, shards, ice, reeds, roots, web, `bareRock`, `hotGround`,
  seedlings, `gardenPlants`), every water (`shallowWater`, `deepWater`, `runningWater`, `foulWater`,
  `strongWater`, `hotWater`, `coldWater`, `blackWater`, `burningWater`), the gaps (`shutDoor`,
  `bars`, `rubbleGap`, `thornGap`, `floodedGap`, `fireGap`), `spout`, `rift`, `nostril`, `spring`,
  `treeTrunk`, `crystal`, `hatch`, `abyss`, `slope`. Items: `refrigerator`, `squeezer`,
  `healingMachine`, `table`, `computer`, `lockedDoor`, `ladder`, `bridge`. Life: hive (`X`), ant
  heap (`I`), the nest.
- Placers added: environment `door`, `bars`, `spring`, `drain`, `rift`, `nostril`, `draught`, `gas`,
  `brambles`, `hotEnd`; items `lock` (and `thing` takes `in`, `hidden`, `set`, `armed` and the
  fields in NOTES); body `body.aura`; life `corpse` (and `stock` takes `on`, `now`, `holds`, `every`,
  `taint`). Room fields: `water: { level, kind, under }`, `heights`. Fixture fields: a crystal's
  `size`, a bed's `fleas`, a machine's `battery`, a hive's `honey` and `left`.
- Row fields others read: items' `cover`, `coverInHand`, `food`, `soaks`, `glass`, `fuse`, `light`,
  `magic`, `holds`, `variety`, `floats`, `burns`; creatures' `cover`, `hard`; terrain `water`,
  `hard`, `creature: false` (no animal walks there); rooms' `smells` and colour; tendencies'
  `favours`, `forbids`, `changes`.
- Abilities added: body `body.smother`, `body.free`; items `strike` (and the built `light` for every light and the stick), `shoot`, `throwUp`,
  `setUpLadder`, `takeUpLadder`, `takeDownLadder`, `layLadder`, `ladderUp`, `breakFree`, `takeTrap`,
  `digPit`; environment `environment.burn`, `environment.cut`, `environment.dig`, `environment.dive`,
  `environment.door`, `environment.kindle`, `environment.lantern`, `environment.smother`,
  `environment.stop`; life `life.cutMeat`, eating at a carcass and the searches (one ability each, learned by inspecting).

### 15.6 Shared behaviour others must know

- Food is daily life's: rows, eating (5 turns a meal, a corpse 10), keeping, the refrigerator's
  draw. Its stale and rotten effects are the body's `eat` (`state`).
- Dynamite is the items' thing (lit as a light, its fuse in `lit`); what it does to a place is the
  environment's, through `blast`.
- The healing machine's page is the items'; it lists the body's injuries and lies you down through
  the body's `treatment`.
- Wetness of a carried thing is kept twice: the environment's `it.sys.environment.wet` and the
  items' `it.wet`; a soaking sets both, `thingWet` reads either.
- Fists knock out rather than kill; injuries live in `g.body.injuries` and `g.afflictions` stays
  empty; knocked out, you lie at 1 hp.
- A passage gives light only from a lit room; carrying something large makes you too large for a
  narrow passage; thorns, brambles and deep water are closed to animals (since the wave B creatures
  merge: closed by the creatures to the kinds that cannot go there, section 16).
- Two lines an action still holds everywhere: a result after turns (a dive's find, an arrival by a
  slope, a hatch lifted, bars raised) uses `makeRoom`. `test/levels.fuzz.test.mjs` checks it on
  every level.

## 16. Wave B creatures merge: the contract changes (merged December 7)

Part 03's animals (branch `opus-animals`) merged into `opus` after wave A, and wired into wave A's
systems. NOTES has the reasons under "Wave B creatures merge". What other code may now rely on:

### 16.1 Core

- **`groundWord` hook**, `(room, i) => word | null`: core's `groundWord` asks it for any square that is
  not floor or grass, so "entity, activity, terrain" names a system's ground ("otter, caught,
  bones"; "hare, awake, shallow water"). The environment answers for its grounds and waters.
- **`standable(g, room, self)`** counts any terrain a system defines as a ground (`row.ground`) or a
  water (`row.env.water`), not only floor and grass; still never a way, a gap or a fixture.

### 16.2 Body

- `LINES` lives on a hoisted table (`effects.js`), so `defineLine` may be called by any module at
  load, whatever the import order (the animals' natures define `animals.held`, `animals.mute`).

### 16.3 Environment

- Every water square and thorns and brambles are `creature: true`; the creatures bar what may not
  go there (section 16.5). The rest of 15.6 holds.
- Api: `cutThorns(g, room, i)` (a square of thorns or brambles to dirt, back in a day: yours and
  the playful beast's).

### 16.4 Daily life and items

- **Small things are life's stocks.** `{ small: kind, at?, reach?, n?, holds?, every? }` makes a stock
  of `room.stocks` (life's `addHelpings`); a stock may live on one square: `x`, `y`, `reach`, which
  `livesAt` reads. Life keeps the counts, their coming back on a healthy level, the flies on the
  dead, and finds them by its searches; `KINDS.small` (the creatures') says what each kind does.
  Gone: the creatures' `animals.search`, and the hooks `animals.regrow`, `animals.flies`,
  `animals.foundSmall`. The creatures answer `life.found` (a scorpion's sting when it is found).
- Life api: `quietTurns` (work that stops when something awake comes into sight).
- **One food world.** The creatures' five foods take from life's: `graze` by life's grass food (a
  square eaten bare every `CONFIG.animals.grazeBite` helpings, back as life's grass comes back),
  `forage` a helping of a small thing's stock under it (else the ground gives), `carrion` life's
  carcass (`cut`, its taint), `worms` and `fish` life's stocks (fish, eels; water with neither gives
  fish). What they eat taints them through life's `taintAnimal`.
- Items: a trap that catches calls the animals' `catchAnimal(g, a, hold, { trap: true })`;
  `freeAnimal(a, room)` lets it go (the trap's `holding`, the animals' `caught`).
- New item rows (`sys/animals/things.js`, words in `TEXT.animals.things`, given over to
  `TEXT.items` at load): `pelt`, `hide`, `heavyHide` (they wear; `ruin` from the hide's grade),
  `longBone`, the parts (`heart`, `liver`, `gall`, `castor`, `flipper`, `fat`, `coldBone`, `hotBone`,
  `antlers`, `eyeStone`, `hoof`, `horns`, `spines`, `spine`, `sprig`), and every small thing's
  helping, `alive` (`leeches` ... `poorMoths`; the fish and the eel are life's food rows). Their
  descriptions are slots.
- Ability `animals.butcher` (flesh, order 22): with a blade on a carcass, its yields one at a time
  (hide, bone, part).

### 16.5 Animals

- Api added: `movesOf(a)` (a kind's ways of moving, always a list: life's habitats and tracks and
  the body's injuries read it), `freeCaught(a)`; `catchAnimal(g, a, hold, { trap })`;
  `blockedSquares(room, who, g)` (by the kind of mover).
- `isWater`, `isDeep` are the environment's `waterAt`. What a kind may enter (`barredGround`, the
  `blocks` hook and the paths): deep water only swimmers and fliers whose wing is whole; thorns
  only small kinds, the playful beast and kinds that live in them; strong water none (unless
  panicked); fire by `isBurning` (lasting fire too).
- The natures' hooks are answered (`sys/animals/world.js`): `animals.fire`, `animals.ash`,
  `animals.douse`, `animals.gas` (poison air is the fume), `animals.saw`, `animals.cleanse`,
  `animals.root`, `animals.drag`. Each turn on your level: no air (deep water it cannot swim, dead
  air, thick smoke) costs breath, then a point of hp a turn (`CONFIG.animals.breath`); strong water
  bites legs every few turns; deep running water carries what does not swim downstream.
- The body read: an animal lying helpless by the body (`a.body.out`) or held by the items does
  nothing on its turn; its line's middle word is `helplessWord`; `isCowed` keeps it off; madness's
  `extraWord` may add one word (what it eats, or a lie); a taint from what it ate (life's slot)
  colours its sign two days.
- A sign is drawn only where its animal is not standing.
- Your kill's line makes room over your blow's (two wrapped lines an action).

### 16.6 Art

- Every letter on the map stays at Roy's half size: the per-size letter heights (`data-size`) are
  gone from the stylesheet. An animal with one of his drawings is drawn by its size (drawings.js,
  as wave A art made it).


## 17. The merge of the levels: the contract changes (merged December 7)

The four level branches (levels 1 to 12, filled to the design and its calibration) merged into
`opus`, and what their placements could not say, said by the systems. Where this section and the
sections above differ, this section holds.

- **Placing an animal** (`sys/animals/animal.js`): `at: [[x, y], ...]` gives a group a square each
  (`count` is the number of squares unless given); `stray: [k, ...]` or `true` marks members of a
  group as strays; a den in another room (`home: { place, at }`) is where the group is put, asleep,
  its sign (the molehill) still where it is placed. No animal is put on ground its kind may not
  stand on (`barredGround`) or on another's square: it goes on the nearest it may. A square named
  for it may be just inside a gap (a sleeper across the way); the rest of a group never goes there.
  `placeAt` returns the animals placed wherever they went.
- **Stocks and small things:** `{ stock, at: [x, y], reach }` lives on one square (life); `{ small,
  taint, on }` takes a taint and a ground of its own (animals).
- **Coming into a room** onto an animal's square: it makes way (`enterRoom`, as `placed` does).
- **The log keeps two lines itself:** in an action (`act` sets `g.acting`), `say` lets a line with
  no room go unsaid (the first line of an action always goes); `say(g, text, kind, true)` forces
  one through (an ability gained); `sayAnyway` forces and makes room. Dying makes room over a
  knock-out said in the same action.
- **One line for a pile:** `pickUp` gains each thing silently (`gain(g, it, null)`) and says one
  line, `TEXT.items.log.pickUpAll(names)`; too long for two, "the pile". "your hands are full" only
  where there is room.
- **Hooks:** `landing` `(g) => factor` (the environment's `landingOf`; the body's fall multiplies
  its chances by it, none in deep water); `bedFleas` `(g, room, fx) => true | null` (life's flea
  stock on a bed counts as the bed's fleas for the body's sleep: one sickness).
- **Rule 30** (environment): water crosses a passage only where it stands wet on the square just
  inside it in the higher room; a pool drawn in a room with dry banks keeps its level.
- **Life:** `readyMealsOn` counts food in a container on the ground and the jar of honey (its row's
  `dealt`); a live thing `dead: true` lying loose stays where it is; a hive or nest raised on a
  carcass's square moves what stood there.
- **Animals:** `woundAnimal(g, room, a, dmg, ev, by, how)` takes the blow's kind (the body's
  `harm` passes it); a kind whose home is the thicket goes in thorns and brambles; the ant heap
  carries food for the ants of its room (not both); the crayfish's nature has `fed` (it drops what
  it holds); the blind animal goes up to its hill as hunger wakes it.
- **Core:** the descend line names any other ground by its readout word (`TEXT.log.descendOn`),
  his grass and dirt lines kept.
- **Art:** an animal the colour of the water it stands in is drawn on the dark, the water left off
  its square.
- **The frozen loader test** takes a mixed group's list of kinds.

## 18. Wave B merge (matter, magic, lords): the contract changes (merged December 7)

`opus-matter`, `opus-magic` and `opus-lords` merged into `opus` in that order, on top of the merge of
the levels, with no conflicts in the files; the suite green after each but one test (below). Then
the hooks each had left for the others were answered. Where this section and the sections above
differ, this section holds.

### 18.1 New hooks

| Hook | Args | Fired by | Answered by |
|---|---|---|---|
| `magic.spare` | (g, blow) => true | body (`harm`: a blow by a creature that would kill or fell you, before it lands) | magic (a point of luck spent; the blow turned whole: `{ dealt: 0, turned: true }`) |
| `breath.held` | (g) => true | environment (`breathe`: no air, gas effects), matter (essence gas doses) | magic (while the long breath stands) |
| `magic.breathed` | (g, ev) | magic (an act of vital magic or prayer, once paid) | matter (the essence gas on your square doses you again, through masks) |

### 18.2 Hooks now answered

| Hook | Answered by | What it does |
|---|---|---|
| `magic.holdLord` (g, L, turns) | lords | `L.helpless.held` until then: `helplessWhy` says `'held'`, its line reads "held" (`TEXT.lords.doing.held`); it cannot strike, take or teleport |
| `magic.sendHome` (g, L, ev) | lords | its force set to 0 and `goHome` (fading a turn first in your room) |
| `magic.rouse` (g, L, ev) | lords | `rouse` |
| `magic.readLord` (g, L) => [words] | lords | its proper name, its colour, its bane's colour, its force (full, waning, low, gone, from `force / row.force`); `L.seenThrough` set |
| `magic.markLord` (g, L, turns) | lords | `L.marked` until then: `strikeLord` always lands, and a magic weapon's harm is 1 more |
| `lords.coming` (g, { lord, depth, place, turns }, ev) | emitted by lords | on every jump that is not home (`turns` is the dim sign's 2 on your level, else 0); magic's vertical gaze listens |
| `magic.bear` (g, { room, x, y, animal, ask, taint }, ev) | matter (a plant), animals (a kind whose friend gift is milk or fleece) | the plant's harvest gathered now (fresh, the slip's taint), then the plant is dug (`dugAt`: back only while its level is healthy); the animal's gift now, then `bornUntil` 1000 turns (its page offers no gift meanwhile) |
| `magic.essence` (g, { room, color, much }, ev) | matter | `letOut` a dose of that colour's gas in the room at `much` |
| `magic.union` (g, things) => { color, word } \| { name } | matter | each thing as its liquid (a vessel's; a plant's essence as it is now; a small live thing's kind), mixed by `mix(..., { quiet: true })` (nothing said or learned), the main part's colour and strength word |
| `magic.enraged` (g, a, turns) | animals | `st(a).enragedUntil`; it wakes |
| `life.spoiled` (g, a, room, cause) | animals | true (it stays) for `haunted` when its kind lives beside the lords (`lordProof` or `BESIDE_LORDS`) |
| `items.crawledOut` (g, { room, thing }) | life | a live thing gone from a pocket is one helping more of its kind's stock in the room (found again by searching) |

Still emitted with no one listening, as notifications: `lords.killed`, `lords.roused`,
`magic.done`, `animals.found`, `animals.yield` (the natures lay the thing down themselves),
`life.disrupted`, `life.health`, `life.left`, the environment's `environment.*`.

### 18.3 Records and functions

- **Animals.** `st(a)`: `enragedUntil`, `riled` (push +1 while it stands), `sure` (its blows on
  you land without fail), `bornUntil`. `bySpell(g, 'rile' | 'sure', a, turns)` beside 'soothe' and
  'playDead'. `mind.js`: `isEnraged(g, a)` (its own clock or the body's `enraged` condition, a kind
  with a blow and not `never: ['enraged']`), `nearestFoe(g, room, a)`; an enraged animal's stance
  is `'fight'` when you are the nearest thing it sees, and its `feud` goes for the nearest animal
  otherwise. The voice of peace's slip riles; the gaze of justice's slip makes its blows sure (it
  no longer wrongs the animal).
- **Lords.** `helpless.held`, `marked` on a lord's record. The love a lord feels is none while
  you are `unnoticed` (the body's condition: the dead face, the Guide's good face): its depth of
  sleep, the regard your love raises, and being drawn by 40 love.
- **Matter.** `mix(g, a, b, ev, { quiet })`. New module `sys/matter/magic.js` (imported from
  `sys/matter/index.js`).
- **Items.** The computer's page leaves `TEXT.items.computerPage` off while it is a slot.
- **Tests.** `test/waveb.merge.test.mjs`. `test/magic.test.mjs`'s lord test now uses the game's
  Guide: held (3 turns), read through, then sent home (it had hooked `magic.sendHome` itself and
  built a lord record with no `home`, which life's `sleepsOn` read).

## 19. The second level pass merged: the contract changes (merged December 7)

`opus-levels-a2` to `-d2` merged into `opus`; then what their placements could not say, said by the
systems. Where this section and the sections above differ, this section holds.

### 19.1 New hooks

| Hook | Args | Fired by | Answered by |
|---|---|---|---|
| `items.unburied` | (g, { room, x, y, things }, ev) | items (a buried or sunk thing felt for and brought up) | animals (a stone: `stoneTaken`, the jealous cat awake in the room is wronged) |
| `matter.burnt` | (g, { room, thing }, ev) | matter (`matter.burnPart`: the great fish's heart or liver burnt) | lords (`sendHome` for the room, as the crow) |

### 19.2 Records, placements and rules

- **Plants:** `{ plant, at, strength }` gives a placed plant its own strength (`p.strength`), read
  by `plantEssence` and carried by what is gathered from it (`it.strength`), the birth of the seed's
  harvest too.
- **Animals:** the golden toad's `PARTS` are the cold and hot bones; a grown golden toad (vigour 1 or
  more) adds `toadStone` and `yields.stoneUntil` (its death's turn + 150), after which butchering no
  longer offers it. `alarm` passes over a sleeping kind whose `sleeper` is `deep` or `deepest`.
- **Matter:** the grounds' handfuls include `saltCrust: 'salt'` (into a carried bag not full, else
  `{ key: 'salt', count: 1 }`). The item page offers `eyes` for a great fish's gall and `burn`
  (`matter.burnPart`) for its heart or liver beside a fire or with a lit torch.
- **Lords:** `CONFIG.lords.guideGoods` holds `secondDivinationBook`; a book's price is by its body
  (8). A throw aimed down a hole is the lords' own (`lords.throwDown`, as the action begins) when a
  living lord below fills the landing square or one beside it: the thing lies by it, `struck` with
  `{ quiet: true }`. A great fish's heart or liver lying on a burning square of the level you are on
  burns away and sends the room's awake lords home (`turn.world`). `arriveHome` puts you on the
  nearest free square (`nearestFree`) if the lord's home fills yours.
- **Tests:** `test/levels2.merge.test.mjs`; `test/life.hive.test.mjs` keeps you alive while the
  honey comes back.
