// The creature kind table (ARCHITECTURE.md 4.3): one row a kind of full animal (part 03), the same
// in every game. Its words are in text/animals.js under the same key: its name in `name`, its
// page's title in `title`.
//
// A row:
//   size: 'small' | 'medium' | 'large' (part 03 rule 3): its room points, its love, its meat, how
//     high its sign is drawn
//   color: its own colour, one of the eleven (its slight taint, part 05 rule 15)
//   glyph: how it is drawn (5.1): his drawing where it has one, else its character
//   hp, blow { kind, much, lands }: its health, and its bite or blow: its kind, how much it does
//     and its chance to land (part 08)
//   stats: strength, speed, perception, will (part 08 A1)
//   brain: what it does on its turn (defineBrain in sys/animals): 'toad' is the built one
//   page: the page walking into it asleep opens (defineAnimalPage), or none
//   temper, sleeper, moves, senses: part 03's words (calm, plain sleeper, walks)
//   hostile: { sleepsAfter, wander }: awake and against you, it sleeps again once it has not seen
//     you for `sleepsAfter` turns; not seeing you, it takes a step `wander` of its turns
//   day: its day (part 05 rules 6 to 10), read by life's day.js; null for a kind with no day of its
//     own:
//     homeStock: the stock its home room must keep for it to live its day (the worms)
//     foods: what it eats, first, second, last: keys of life's food table (defineFood)
//     range: how many rooms from home it goes
//     fill, gorge: helpings: a meal of its fill keeps it as it is, fewer weakens it a step, a gorge
//       grows it a step
//     firstHunger, hungryEvery: [fewest, most] turns to its first hunger, and between hungers
//     roam: [fewest, most] turns it roams after a meal; stroll: the chance it takes a step each of
//       them; away: the chance a walk is to a room next door; toGrass: the chance a walk at home
//       is to its grass
//     lost: turns it tries to get home (or at its food) before it gives up
//     steps, hp, hits: vigour runs -steps to +steps; each step is `hp` hp and `hits` of its
//       chance to land
// The numbers are the built toad's (December 2 and 3), moved here from CONFIG; the rest are part
// 03's record of it. Claude's, provisional.

import { defineKinds } from '../../core/hooks.js';

defineKinds('creatures', [
  {
    key: 'goldenToad',
    size: 'medium',
    color: 'deep-yellow',
    glyph: { char: 't', ink: 'toad' }, // the built look: the font's t, "a deep olive green"
    hp: 8,
    blow: { kind: 'sharp', much: 2, lands: 0.6 },
    stats: { strength: 13, speed: 10, perception: 8, will: 12 },
    brain: 'toad',
    page: 'toad',
    temper: 'calm',
    sleeper: 'plain',
    moves: 'walks',
    hostile: { sleepsAfter: 200, wander: 0.5 },
    day: {
      homeStock: 'worms',
      foods: ['wormsLying', 'worms', 'grass'],
      range: 1,
      fill: 2,
      gorge: 4,
      firstHunger: [80, 160],
      hungryEvery: [220, 280],
      roam: [40, 80],
      stroll: 0.6,
      away: 0.4,
      toGrass: 0.5,
      lost: 60,
      steps: 2,
      hp: 2,
      hits: 0.1,
    },
  },
]);
