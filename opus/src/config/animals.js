// The animals system's numbers (CONFIG.animals). What belongs to one kind of animal (its hp, its
// blow, its day) is in its row of KINDS.creatures (sys/animals/kinds.js).

export default {
  // Room points by size (part 05 rule 5): a room holds animals up to `roomPoints` of them. An
  // animal that would make more stays where it is.
  points: { small: 1, medium: 2, large: 4 },
  roomPoints: 6,
};
