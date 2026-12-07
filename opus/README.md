# LIKE LIKE — the opus fork

A fork of the main game, split off on December 6, 2026, to build the spec sheet (`spec/` in the
notes) as a whole game. It plays at [royschwartz.github.io/like-like/opus](https://royschwartz.github.io/like-like/opus/).
The main game at the site's root is untouched by it.

It began as an exact copy of the main game (the esoteric edition) and grows from there. Its
levels are made by hand, not generated ("I think to start you shouldn't make things proc gen",
December 6): twelve fixed levels under the chamber, each in its own file.

Run it: `python3 -m http.server 5173` in the folder above, then `http://localhost:5173/opus/`.
Test it: `node --test opus/test/*.test.mjs`.

How it is made: `opus/ARCHITECTURE.md` is the contract. The engine is `src/core/`; the game's
systems (waking, items, body, environment, life, animals, and matter, lords and magic to come)
are under `src/sys/`, each with its words in `src/text/` and its numbers in `src/config/`, and plug
into the engine through `src/core/hooks.js`. The levels are `src/levels/level-00.js` (the chamber)
to `level-12.js`, each room a picture in the design's alphabet (`src/levels/legend.js`) with what
is placed in it; `src/levels/plan.js` is the dungeon's fixed plan, and `test/levels.test.mjs` checks
every level against it. `opus/NOTES.md` has every choice made, by stage.
