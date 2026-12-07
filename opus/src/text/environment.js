// The environment system's words (TEXT.environment): the sense page.

export default {
  // HIS (December 3). "I want to have a sense ability that opens up a subpage when you use it",
  // four paragraphs on one page: "sight / sounds / smell / feel of air"; then, the same day, "we
  // should change things when you sense you get ambient details not so much descriptions of what
  // is the room", "we're revising the patterns". The pattern, from his revised pages (design.md,
  // Sense, has it in full):
  //   - four lines, sight, sound, smell, feel, each one short plain sentence, no full stop
  //   - every sense has its line: where there is nothing it says so ("there is no smell"), and
  //     a silence has a quality ("the silence is heavy")
  //   - sight is the whole place in one stroke, "the {space} is ...": one quality ("plain"), or
  //     the colour it is cast in with a word for how that colour feels
  //   - sound is what you hear and where it comes from: a thing in the room, by its name as you
  //     know it, or a side for what is next door
  //   - smell is what it is like, plainly ("one of an inhabited room")
  //   - feel is what the place does to your body: its air ("warm, thick, uncomfortable") or what
  //     you feel, the one line that may say "you"
  //   - a thing is never listed or described, only named as the source of what you sense
  // His slashes are the parts that change: {space} is room or passage, by the room's shape.
  // Claude wrote none of these lines. A line that is still a slot is left off the page.
  sense: {
    space: { room: 'room', passage: 'passage' },
    // sight, where a room below has none of its own yet: his line for the room under the chamber
    rock: (space) => `the ${space} seems blasted out of rock. the walls and floor are uninteresting`,
    // what carries in from next door: a sound, with its side; smells, with none ("perhaps it's
    // not important which direction the smell is coming from , breeze is going to determine
    // that"); moving air, with its side
    rumble: (side) => `to the ${side} you hear an undulating rumble`,
    faint: 'there are other smells too, but they are faint',
    breeze: (side) => `a breeze comes from the ${side}`,
    // HIS: west, east. PLAIN: north, south.
    side: { n: 'north', e: 'east', s: 'south', w: 'west' },
    // each room's own: its look, where it has one of its own; its silence, said when no sound
    // reaches you; its smell; its feel. HIS: the top chamber's four, the first room's smell and
    // feel ("the air is a fresh" is as he typed it). [...]: the rest, his to write. `cave` is
    // any other room below.
    room: {
      top: {
        sight: 'the chamber is plain',
        silence: 'the silence is heavy',
        smell: 'the smell is one of an inhabited room. people leave trails',
        feel: 'the air is warm, thick, uncomfortable',
      },
      first: {
        silence: '[the first room, no sound]',
        smell: 'the smell is sweet and alive',
        feel: 'the air is a fresh',
      },
      toad: { silence: '[the toad’s room, its sounds]', smell: '[the toad’s room, its smell]', feel: '[the toad’s room, its feel]' },
      cave: { silence: '[a room below, its sounds]', smell: '[a room below, its smell]', feel: '[a room below, its feel]' },
    },
    // HIS, not used since the page became ambient: the first form's lines of what a room holds
    // and how it is lit. Kept for him to place.
    was: {
      lit: (space) => `the ${space} is well lit`,
      contains: (list) => `it contains a ${list}`,
      hole: 'there is a gaping hole in the floor large enough for you to fit through',
      grass: (where) => `a patch of grass grows in the ${where}`,
      where: { corner: 'corner', center: 'center' },
    },
  },
};
