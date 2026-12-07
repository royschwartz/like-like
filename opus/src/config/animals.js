// The animals system's numbers (CONFIG.animals). What belongs to one kind of animal (its hp, its
// blow, its senses, its day) is in its row of KINDS.creatures (sys/animals/kinds.js); what belongs
// to one kind of small thing is in its row of KINDS.small (sys/animals/small.js). Everything here
// is part 03's (spec/parts/03-creatures.md) where it has a number, else Claude's; all of it
// provisional.

export default {
  // Room points by size (part 05 rule 5): a room holds animals up to `roomPoints` of them. An
  // animal that would make more stays where it is.
  points: { small: 1, medium: 2, large: 4 },
  roomPoints: 6,

  // ---- by size (part 03 rule 3) ----
  // the defaults a row leaves out: hp, its blow's harm, strength, the helpings of its fill
  size: {
    small: { hp: 2, much: 1, strength: 6, fill: 1, hpStep: 1 },
    medium: { hp: 6, much: 2, strength: 10, fill: 2, hpStep: 2 },
    large: { hp: 14, much: 4, strength: 16, fill: 4, hpStep: 4 },
  },
  // how fast it goes: steps a turn (rule 5): slow a step every other turn, quick three in two
  speed: { slow: 0.5, plain: 1, quick: 1.5, fast: 2 },
  // a large animal's blow that does harm throws you a square straight back (rule 4.3); into a
  // wall, this much more harm
  throwWall: 1,

  // ---- senses (rule 13) ----
  // sight, in squares (Chebyshev), lit and dark, by grade; 99 is across the room
  sight: { none: [0, 0], dull: [2, 1], plain: [99, 2], keen: [99, 99] },
  // hearing a step: within this many squares, by grade
  hearStep: { none: -1, dull: -1, plain: 2, keen: 99 },
  // a noise of this loudness or more is heard in its room, by grade; and rooms off it carries
  // (loudness 2 one room off for keen, 3 one room off for plain and two for keen)
  hearLoud: { none: 9, dull: 2, plain: 2, keen: 2 },
  hearRooms: { none: [0, 0], dull: [0, 0], plain: [0, 1], keen: [1, 2] },
  // smell: it notices you unseen within this many squares
  smell: { none: -1, dull: 1, plain: 2, keen: 4 },
  // eating, playing or grooming, it is unwary: it notices only within this
  unwary: 2,
  // you have not moved for this many turns (an ambush, rule 32): noticed only within 2
  ambush: 5,
  // having lost you this long, it forgets it noticed you
  forget: 40,
  // perception to see through the fox lying as dead and the beast of the voice (part 08 mark)
  seeThrough: 13,

  // ---- fear and nerve (rule 17) ----
  nerve: { shy: 0, calm: 1, curious: 1, playful: 1, bold: 2, fierce: 3 },
  fear: { top: 5, fallsEvery: 10, fright: 1, groupKilled: 2, own: 3, shout: 1 },
  // how near fire frightens a kind that fears it (squares)
  fireNear: 1,

  // ---- you and it (rules 16, 19, 37) ----
  // trust to be a friend, by temper (shy only fed from afar; fierce never)
  trust: { shy: 3, calm: 3, curious: 3, playful: 3, bold: 6, fierce: Infinity },
  wrong: 3, // a wrong takes this much trust
  freed: 3, // freeing it from a trap counts this much
  // wronged, it stays so until it has not noticed you this long; bold and fierce kinds 4 days
  wrongedFor: 200,
  wrongedLong: 1000,
  // a playful animal wronged fights this long, then keeps off
  playfulFights: 20,
  // fed by you, its push is a step less for a day
  fedFor: 250,
  // cowed, after it was knocked out and spared: keeps two squares off and never strikes first
  cowedFor: 250,
  // a friend keeps within this of you in its rooms
  keepNear: 2,
  // keep-off keeps at least this far
  keepOff: 3,
  // shy kinds strike once when cornered
  cornered: 1,
  // driven from its home this many times in a day, it counts itself hunted and moves (part 05 27)
  drivenMoves: 3,
  day: 250,
  // the bird of the branch lays no sprig by its nest while this many lie in its room (review fixes)
  sprigsAtMost: 3,
  // given nothing, a hungry animal begs this many turns, then goes on with its day as many (review fixes)
  begs: 30,
  // meals running with nothing at all before its home counts as spoiled and it moves its den to a
  // room of its level with its food (part 05 rule 23, kept to the level)
  spoiledAfter: 2,

  // ---- blows (rule 62, part 08 E7, E11) ----
  // a blunt blow of a quarter of its top hp stuns it a turn; one that takes its last hp knocks it
  // out, and it comes to after this with 1 hp
  stunShare: 0.25,
  knockedOutFor: 50,
  // a trapped animal's chance a turn to break free, at a strength equal to the trap's hold
  breakFree: 0.04,
  // a blow wakes and frightens what hears it: loudness of a blow, a fight
  blowLoud: 2,

  // ---- company (rule 51, part 05 rule 37) ----
  // while roaming, the chance a turn it goes to one of its own to play, groom or cuddle; and how
  // long it keeps at it
  company: 0.06,
  companyTurns: [4, 9],
  companyNear: 4,

  // ---- hunting one another ----
  // a hungry hunter goes after prey within this many rooms of where it is
  huntRooms: 1,
  // eating a kill: a helping (a quarter of a meal) a turn
  helping: 0.25,

  // ---- the page (rule 57) ----
  pageFright: 0.08,

  // ---- your abilities (rule 58) ----
  shoutLoud: 3,
  // lie still: you read as a carcass to what has not seen you move for this long
  stillTurns: 3,
  mudCoats: 2,

  // ---- small things (sys/animals/small.js) ----
  // a small thing on you: at most this many of one kind
  onYouMost: 3,
  // a torch held, or fire in the room, keeps the fliers off
  smokeKeeps: true,

  // ---- wave A's world (sys/animals/world.js: the wave B creatures merge). Claude's, provisional ----
  // turns a body holds its breath, in deep water it cannot swim or in air that is no air, before
  // each turn more takes a point of hp
  breath: 3,
  // the ash the phoenix leaves: helpings of worms in it once its fire is out
  ashWorms: 2,
  // grazing: helpings eaten from a room's grass before a square of it is bare (life's grass, which
  // comes back as life says)
  grazeBite: 4,
  // butchering (part 03 rules 46 to 50): turns to take a hide, a bone or a part with a blade
  butcher: { hide: 8, bone: 6, part: 4 },
};
