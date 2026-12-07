// The daily life system's numbers (CONFIG.life): stocks as a rule, grass that is eaten, digging
// and eating. The day of each kind of animal is in its row of KINDS.creatures (sys/animals/kinds.js);
// the golden toad's numbers moved there from here in F2.

export default {
  // Stocks as a rule, by kind (part 05 rule 16), for a level file that leaves them out: the ground
  // they are under, how many helpings it holds, and how many turns one takes to come back. The
  // worms under the purplish grass (Claude's, provisional): 4, one back in 60. A dig takes one, and
  // so does each the toad eats.
  stocks: { worms: { on: 'grass', holds: 4, every: 60 } },
  // Finite food (December 3: "entities may do stuff like eat fine environment rather than
  // rewewables like worms. so toad may eat grass which doesn't grow back, or grows back very
  // slowly"). Claude's, provisional. A square of grass that is eaten is dirt. back: one eaten
  // square is grass again every this many turns, and only beside grass that is left, so grass
  // eaten to its last square never comes back; 0, and none ever does.
  grass: { back: 400 },

  // Digging for worms takes this many turns.
  digTurns: 3,
  // The meat on a corpse, in meals, by the animal's size (part 05; the join's section 5): small 1,
  // medium 3 (the golden toad), large 8. Eaten a meal at a time, as the belly has room (part 08
  // D5); it gives no hp (Roy, December 6: "eating only relieves hunger").
  meat: { small: 1, medium: 3, large: 8 },
};
