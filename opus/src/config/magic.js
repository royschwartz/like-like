// The magic system's numbers (CONFIG.magic): part 02's, its `~` guesses kept as they are, and
// Claude's where part 02 left one open. All provisional.

export default {
  // The four lengths an act or a reading takes, in turns (rule 4), shortest first.
  lengths: { breath: 1, moment: 10, hour: 30, night: 100 },
  order: ['breath', 'moment', 'hour', 'night'],
  // Energy an act costs by the length it is done in (rule 36): a breath or a moment 1, longer 2.
  energy: { breath: 1, moment: 1, hour: 2, night: 2 },
  // How many acts you hold by heart (rule 14).
  heart: 5,
  // Study (rule 12): reading an act a night; studying a dim act clear a night more; taking one back
  // an hour; at a table, half the time.
  read: { act: 100, study: 100, takeBack: 30, table: 0.5 },
  // Weight into the head's residue for each act read from a large book (rule 12).
  largeVapour: 1,
  // The degrees (rule 15): clear acts of a school counted in threes. A book's grade asks this degree.
  degreeEvery: 3,
  asks: { pamphlet: 0, first: 0, second: 1, third: 2 },
  // The risk (rule 18): the word and the chance to slip by doubts left (0, 1, 2, 3, 4 or more).
  risk: { words: ['sure', 'slight', 'plain', 'heavy', 'grave'], chance: [0, 0.15, 0.35, 0.6, 0.85] },
  // Will: a doubt or a steadier for every 3 points under or over 10.
  will: { even: 10, per: 3 },
  // Likes count no more than this (rule 19).
  likesAtMost: 2,
  // A slip with nothing in its row: the colour's bad face, slight, for this long (rule 18).
  slipTurns: 25,
  // Divination's second price, the mood (rule 9): a slight, plain or heavy step, as a fright.
  mood: { slight: 0.1, plain: 0.2, heavy: 0.4 },
  // A prayer is said aloud: a soft sound in its room (rule 8; the join's noise grades).
  prayerLoud: 2,
  // Luck (rule 22): at most 3 points, each lasting this long.
  luck: { most: 3, lasts: 300 },
  // The gods' shares (rule 35): PHUL your warmth (cold this long); ARATRON this much of a meal.
  share: { cold: 60, meal: 0.25 },
  // The plan's lines of what is where, at most this many rooms besides the grid (the page stays one screen).
  planRooms: 9,
};
