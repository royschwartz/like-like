# LIKE LIKE

A small roguelike, shaped for a phone.

**Play it: [royschwartz.github.io/like-like](https://royschwartz.github.io/like-like/)**

Each room is seven squares across, walls included, drawn in wavering white strokes. You are the horned eye. The toad is the hooked lowercase `t` from Crooked Hand, the game's pixel-cut monospace inspired by 1980s computer lettering. [Download the font](https://royschwartz.github.io/like-like/esoteric/font/crooked-hand.ttf?v=6) or see its [source and license](esoteric/font/).

```
your mission is to retrieve the amulet

it’s at the bottom of this dungeon probably
```

The first game, with eleven-square rooms and sense, is archived at [royschwartz.github.io/like-like/original](https://royschwartz.github.io/like-like/original/). It is no longer being worked on. The old `/esoteric/` address now leads to the main game.

## Play

It is plain files, with nothing to install or build. To run it on your own machine, serve the folder and open it:

```bash
python3 -m http.server 5173
```

Then go to `http://localhost:5173`. Add `?seed=7` to the address to play the same dungeon again.

| | Phone | Keyboard |
|---|---|---|
| Go there, a step at a time, or hit or walk into what's there | tap it | click it, or the arrow keys |
| Observe something: hold it until its box closes in. This takes a turn | hold it | hold the button down on it |
| See the way somewhere, and let go to go there. Let go on a wall, on yourself or off the map to go nowhere | drag | drag |
| Stop going | tap anywhere | any key |
| Under the room, three rows: the stat row (love, hp, the waves) and the next on a grid of two fifths, two fifths and one fifth, the last in thirds. Second row: sense (when its page would be new), wait, and the star (the list of abilities). Third row: what you can do where you stand (inspect, corpse, dig for worms, pull chest), only while it would do something new, each in its colour and its full size; at its end, under the star, three square dots, the way to the menu (its page is in Times New Roman) | tap | |
| The star: every action you can take here | tap | `*` |
| The stat row, all of it: your attributes, and under them your memories, each with `> more` when there is more to see | tap | |
| The water at the end of the stat row: your mood. Nearly level when calm, like a placid lake; tall and heaving when something has frightened you | | |
| The three square dots, bottom right: the menu (text brightness, text size, restart, full screen) | tap | |
| The `@`: what you carry | tap | |
| In an event or a list: take a link (a `>` with no word after it goes back) | tap it | arrows and Enter; Esc to go back |

## How it works

- You wake in bed at the top of the dungeon, in a tiled room with a chest and stairs down. The chest holds a worn dagger, a wooden spear and a torch.
- A level is a few rooms. Rooms come in many shapes: the whole seven by seven, narrow as a single column, with corners cut away, or with walls partitioning them. A gap in the wall leads to the next room.
- Stairs are always in the outer wall. Their treads narrow toward the edge going down and widen going up. Walk into them. Going down, you arrive just inside the stairs up, on the same square of the screen; going up takes you back to the floor above as you left it.
- The log at the top says what happens. The lines your last action said are brightest, and each new one blinks in. One action adds at most two lines.
- As you go about, things come to you: a smell, a feeling, a detail of something in sight. In grass you can inspect the ground.
- Hold on a thing and the log says one plain line about it: what it is, what it's doing and what it's on, as in "toad, sleeping, dirt". The line changes as the thing does and as you learn about it.
- On the floor below, in the room east of where you come in, a toad sleeps in the dirt near purplish grass. Walk into it to try for its locket, which holds the golden key, or attack it. The key opens the way downstairs.
- The toad has a day of its own. When it's hungry it wakes, goes to the purplish grass and eats the worms there, wanders, sometimes into the next room, and goes home to sleep. Awake like this it leaves you alone unless you strike it. What it finds to eat changes it: dig its worms out and carry them off and it eats its grass instead, which hardly grows back, and with none left it goes hungry and weakens; leave a pile of worms on its grass and it gorges and grows. Worms need a pocket or a free hand: with neither, they stay where you dug.
- The statue stands in the same room. Walk into it and put something in its arms to learn who it is. You have time for one question. Afterward, open `*` to imbue an item.
- Every time you wake, you're on the bed. When you die you wake on the last bed you slept in, and every floor is as you left it. You can sleep in a bed only once you're tired.
- Apart from a new line in the log, nothing blinks. Browsing pages takes no turn.

## The files

| File | What it holds |
|---|---|
| `index.html` | the game |
| `src/text.js` | every word the player reads |
| `src/config.js` | every number: hp, damage, chances, how many turns things take |
| `src/game.js`, `src/gen.js`, `src/fov.js`, `src/path.js`, `src/rng.js` | the simulation: rules, level making, line of sight, ways, seeded chance. No screen code. |
| `src/render.js`, `src/input.js`, `src/main.js` | drawing, keys and touches, start-up. No rules. |
| `esoteric/` | the look: its signs, walls, icons, type and layout, the Crooked Hand font, and the menu's serif (Liberation Serif, cut down and renamed, OFL, for devices without Times New Roman) |
| `style.css`, `src/palette.js` | the base layout and colours, shared with the archived original |
| `original/` | the archived first game |
| `study/marks/` | an old study for the original's marks. [Play it](https://royschwartz.github.io/like-like/study/marks/) |
| `study/stairs/` | a study of ways to go up and down stairs. [Play it](https://royschwartz.github.io/like-like/study/stairs/) |
| `study/log/` | a study of how new lines in the log show: lit, blinking, spaced. [Play it](https://royschwartz.github.io/like-like/study/log/) |
| `study/text/` | a study of where a page's text and choices go on the screen. [Play it](https://royschwartz.github.io/like-like/study/text/) |
| `study/song/` | a study of the first screen's song: how it is spaced, and how it comes and goes. [Play it](https://royschwartz.github.io/like-like/study/song/) |
| `study/intro/` | a study of radically different ways for the first screen to bring its song. [Play it](https://royschwartz.github.io/like-like/study/intro/) |
| `study/waves/` | a study of the waves that were in the stat row before the water, drawn by rule, with the mood on a slider. [Play it](https://royschwartz.github.io/like-like/study/waves/) |
| `study/water/` | a study of the water in the stat row: a real fluid in a tank, worked out by physics, from placid to violent. The game's own lower screen stays at the top, and under it is a slider for every number: how thin the particles are, the time, width and zoom, the water, what stirs it. [Play it](https://royschwartz.github.io/like-like/study/water/) |
| `study/reader/` | a reader of passages on imagery of problems and their overcoming: public-domain texts in full, and places in books that are in copyright. [Read it](https://royschwartz.github.io/like-like/study/reader/) |
| `test/` | tests for the simulation |

The same seed and the same presses always give the same game.

```bash
node --test test/*.test.mjs
```
