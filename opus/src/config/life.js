// The daily life system's numbers (CONFIG.life): the golden toad's day, the worms under its
// grass, grass that is eaten, digging and eating.

export default {
  // The toad's day (December 2: "program in the ability for entities like the toad to wander
  // between rooms. though the toad should have a home area. the purplish grass. it eats worms
  // there. if that ground is affected it will change, grow weaken etc."). The rules and every
  // number are Claude's, provisional. It wakes by itself when it is hungry, goes to its grass
  // and eats, roams, and goes home to sleep. Turns are the turns you spend on its floor.
  // firstHunger: its first hunger comes this many turns after you first reach its floor,
  //   [fewest, most]; hungryEvery: and then this many after each meal.
  // fill: a meal of this many helpings of worms keeps it as it is; fewer, and it weakens a
  //   step. From the ground it eats only up to its fill.
  // gorge: worms lying on its grass it eats up to this many, and a meal of this many grows it
  //   a step.
  // steps: how many steps weaker or larger than it began it can be; each is `hp` hp and `hits`
  //   of its chance to hit, less or more.
  // roam: after a meal it roams this many turns, [fewest, most]; stroll: the chance, each of
  //   those turns, that it takes a step; away: the chance its next walk is to a room next door;
  //   range: never farther than this many rooms from its own; grass: the chance a walk in its
  //   own room is to its grass.
  // lost: going home, it sleeps where it is if it has not got there in this many turns; and
  //   kept from its food this many turns, it gives the meal up, with what it has eaten.
  // grazes: short of worms, it eats the grass it stands on to make up its fill (December 3:
  //   "so toad may eat grass"), a square a helping; false, and it eats worms only.
  day: {
    firstHunger: [80, 160], hungryEvery: [220, 280],
    fill: 2, gorge: 4, steps: 2, hp: 2, hits: 0.1,
    roam: [40, 80], stroll: 0.6, away: 0.4, range: 1, grass: 0.5, lost: 60, grazes: true,
  },
  // The worms under the purplish grass (Claude's, provisional): how many helpings a room's
  // grass holds as a rule, and how many turns one takes to come back. A dig takes one, and so
  // does each the toad eats.
  worms: { usual: 4, regrow: 60 },
  // Finite food (December 3: "entities may do stuff like eat fine environment rather than
  // rewewables like worms. so toad may eat grass which doesn't grow back, or grows back very
  // slowly"). Claude's, provisional. A square of grass that is eaten is dirt. back: one eaten
  // square is grass again every this many turns, and only beside grass that is left, so grass
  // eaten to its last square never comes back; 0, and none ever does.
  grass: { back: 400 },

  // Digging for worms takes this many turns.
  digTurns: 3,
  // Eating a corpse, once, gives back this much hp (provisional).
  eatHeals: 1,
};
