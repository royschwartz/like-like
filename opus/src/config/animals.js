// The animals system's numbers (CONFIG.animals): the golden toad.

export default {
  // The toad: on the first floor. It sleeps in the room farthest from the entrance, near a
  // golden door; the stairs are in a small room behind that door.
  // wander: the chance, each turn, that it takes a step when awake and it can't see you.
  // sleepsAfter: an awake toad that hasn't seen you for this many turns falls asleep again,
  // where it is (decision 193). Your turns count wherever you are.
  toad: { hp: 8, damage: 2, hits: 0.6, wander: 0.5, sleepsAfter: 200 },
};
