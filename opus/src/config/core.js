// The numbers the engine and the screen use, which no one system owns (ARCHITECTURE.md 1.1).
// All of it is tuning: change one, reload, play. Each system's numbers are in its own file.

export default {
  // A room is this many cells across and down, its ring of wall included.
  roomSize: 11,
  esotericInteriorSize: 5, // the drawing's five playable cells between its two outside walls

  // How many rooms a level has: [rooms, weight]. Usually no more than 3.
  roomCounts: [[1, 40], [2, 30], [3, 25], [4, 5]],

  // Inside a room: [fewest, most].
  scatterWalls: [3, 6], // loose wall cells, in a room that has them
  grassPatches: [0, 2], // patches of grass
  grassSize: [3, 8], //    cells in one patch
  // In a level of one room, the stairs are at least this many steps from the entrance.
  stairsAway: 5,
  // Chance a level's entrance is in grass; otherwise it is on dirt (plain floor).
  entranceInGrass: 0.5,


  // Light (December 2: "program in light sources"). You see what is lit and in a straight line,
  // and what is within `near` squares of you in the dark. How far each source lights, in squares
  // as the crow flies: each glowing grass, a lantern on a wall ("lanterns that are attached to
  // walls"), and a passageway to the next room ("light also comes out passageways between
  // rooms"). `lanternChance`: the chance a room of the caves has a lantern, below the first
  // floor (the top room has two, and the toad's room one). `torch`: how far a lit torch in your
  // hands lights round you ("yes torch lights"). Claude's numbers, all of them.
  light: { near: 1, grass: 1.5, lantern: 4.5, passage: 2.5, torch: 2.5, lanternChance: 0.5 },

  // The log is this many characters wide. A status may run to two lines of it, no more.
  // (A look number the rules need: the log's width over the width of one character.)
  logWidth: 41,
  // An action says this many wrapped lines in all, across its statuses.
  saysAtMost: 2,

  // Where the first floor's toad room is made (gen.js, until F2 makes the levels by hand): the
  // small room behind the golden door is this many cells across, inside (1 to 3), and the toad
  // sleeps this many steps from the golden door, if it can.
  toadLevel: 1,
  toadExtraRoom: 1, //   level 1 has this many rooms more than it would (never more than 4)
  closetSize: 3,
  toadNearDoor: [2, 4],

  // Noise: the chance a sleeping animal in the room wakes.
  noiseWakes: 0.5,

  // The lines round the buttons in the dark look, set in the menu:
  // 0 is none, then `levels` steps of grey up to white. A new game starts at `start`.
  outlines: { levels: 8, start: 0 },

  // After observing yourself (or, in the archived original, sensing), your own numbers stay
  // readable for this many turns.
  selfTurns: 30,

  // Esoteric: holding wait waits once, then again after firstMs, then every everyMs, until
  // you let go or something happens.
  holdWait: { firstMs: 400, everyMs: 220 },

  // The sign that stands for the memories in the stat row, always changing (December 4:
  // "instead of memory I want a simple that is randomly morphing and changing", "rectangular
  // (wider across", "symetterical vertical and horizontal"; esoteric/morph.js). `across` by
  // `down`: its pixels. `tall`: its height, in the stat row's type (the book was 1.5). `frames`:
  // the game's frames from one shape to the next. `every`: about how many seconds a part of it
  // takes to become another: 30 since later that day, "the animation moves way too fast" (4
  // before). Claude's numbers, all of them.
  morph: { across: 45, down: 27, tall: 1.5, frames: 2, every: 30 },

  // The waves at the end of the stat row, where that sign was (December 4: "I think waves -
  // there should just be a single line a waves, black and white", "create this in an
  // animation", "the waves should get stronger and fiercer if your mood shifts";
  // esoteric/waves.js). `across` by `down`: its pixels, each about two thirds of one of the
  // type's on the screen, so a thin stroke is a little lighter than a letter's and a thick one
  // heavier. `tall`: its height, in the
  // stat row's type. `frames`: the game's frames from one picture to the next. `rises`, `settles`: about
  // how many seconds the sea on the screen takes to follow the mood up, and down. Claude's
  // numbers, all of them.
  waves: { across: 52, down: 26, tall: 1.96, frames: 1, rises: 0.5, settles: 5 },

  // The water at the end of the stat row, in place of those waves, which are kept and not shown
  // (December 4: "I LIKE THESE SETTINGS PUT THEM INTO THE GAME , 1 pixel for cell so you may
  // have to change the dimensions crop stuff out you know"; esoteric/sea.js shows it, and
  // esoteric/water.js is the water). A real fluid in a tank, each of its cells one pixel of the
  // picture, each particle a pixel, only the highest showing.
  // - `across` by `down`: the picture's pixels. It is a part of the tank: `left` cells are
  //   cropped off each side, so the tank's walls are out of sight, and `top` off the top; the
  //   picture runs two rows past the tank's floor, where there is nothing, so that still
  //   water's line is about the middle of it. The tank is as long as the picture and what is
  //   cropped off, so a wider picture is a longer tank ("a width adjustment", "so I can show a
  //   really longer version").
  // - `wide`: how much of the screen's width the picture takes, in hundredths, in whole screen
  //   pixels to each of its own (so its height follows from `down`); or `pixel`, that many
  //   screen pixels to each, if it is not 0 ("a zoom in ability"). Its own size, not the type's
  //   (December 5: "water should be sized independently"; 1.96 of the row's type tall before).
  // - `every`: thousandths of a second from one picture to the next ("step rate length eg we
  //   can set it at 20ms per step"); `speed`: the water's time against ours ("and then speed").
  // - `rises`, `settles`: about how many seconds the water takes to follow the mood up, and down.
  // - `smooth`, `edge`: how far a particle is felt, in cells, and how much water must be about
  //   a pixel for it to be water.
  // - how the particles thin out ("taper everywhere"): `rise`, over how many cells from the top
  //   of the water they thicken from none to all; `deep`, how deep they all show; `thin`, over
  //   how many more they thin out to none; `side`, over how many from either side of the
  //   picture they thicken from none to all; `bend`, how (1: evenly; more: most of them early).
  // - `jolt`: a fright knocks the tank at once, this hard for a mood that rose by 1.
  // every, speed, smooth, edge, rise, deep, thin, side and bend are his, set on the water study
  // ("I actually like this, it's very soft": rise 3, deep 0.25, thin 5, side 31, where
  // 70, 2, 2.25, 9 and 8 were; a side of 31 was more than half the picture, so the water is
  // thinned all the way across, least in its middle); the rest Claude's. His zoom of 3 there was
  // the size the picture already had on the screen he set it on, so `pixel` stays 0 and the
  // picture is as big on every screen. Since December 5 it is longer to the left ("make the
  // psyche wave bigger so it takes up more space going left"): the last third of the stat row,
  // its pixels as big as they were (83 across where it was 52, a longer tank of the same
  // water), and `side` as much of it as his 31 was of 52, so it thins as it did. A picture is made only when the water has taken a step
  // ("we don't need to calculate it at that much if it is at 80ms right"). Since he played it on
  // his phone a picture is made every 200 thousandths of a second ("we can cut the frame rate to
  // 120ms", then "let's set it to 200 ms actually"; 20 before, the water stepping every 80).
  water: { across: 83, down: 26, left: 6, top: 8, wide: 30.67, pixel: 0, every: 200, rises: 0.5, settles: 3, speed: 0.2, smooth: 0.7, edge: 0.7, rise: 3, deep: 0.25, thin: 5, side: 49, bend: 2.3, jolt: 1.2 },
};
