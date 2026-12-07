// The daily life system's words (TEXT.life): corpses, the grass you inspect, digging for worms,
// and eating.

export default {
  // HIS: corpse.
  corpse: 'corpse',

  // HIS. Inspecting the grass you stand in, by its kind (November 20). The first room's grass
  // glows; the toad's room's is purple-green, with worms underneath. "gained" comes with the
  // first time only, and from then on you can dig for worms.
  inspect: {
    glowing: 'it looks like regular grass, except it is glowing',
    purple: {
      struggles: 'the ground struggles gently beneath your hand',
      gained: 'gained new ability: dig for worms',
      // [...]: the same ground with no worms left in it, dug out or eaten (December 2).
      still: '[the ground, no worms in it]',
    },
  },

  // Lines in the log. [...]: his to write.
  log: {
    // eating a corpse
    eat: '[you eat the corpse]',
    // digging
    dig: '[you dig]',
    digFound: '[you find worms]',
    // digging where the ground has none left (December 2)
    digNothing: '[you find no worms]',
    digStopped: '[you stop digging]',
  },
};
