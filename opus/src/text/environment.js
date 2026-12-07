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
      // Every other kind of room (KINDS.rooms, F2): four slots each, his to write. A sight that is
      // still a slot gives way to his line for a room below (`rock`), as the caves' did.
      lanternRoom: { sight: '[lantern room, its sight]', silence: '[lantern room, its sounds]', smell: '[lantern room, its smell]', feel: '[lantern room, its feel]' },
      hole: { sight: '[hole, its sight]', silence: '[hole, its sounds]', smell: '[hole, its smell]', feel: '[hole, its feel]' },
      tower: { sight: '[tower, its sight]', silence: '[tower, its sounds]', smell: '[tower, its smell]', feel: '[tower, its feel]' },
      youngRiver: { sight: '[young river, its sight]', silence: '[young river, its sounds]', smell: '[young river, its smell]', feel: '[young river, its feel]' },
      darkMirror: { sight: '[dark mirror, its sight]', silence: '[dark mirror, its sounds]', smell: '[dark mirror, its smell]', feel: '[dark mirror, its feel]' },
      kitchen: { sight: '[kitchen, its sight]', silence: '[kitchen, its sounds]', smell: '[kitchen, its smell]', feel: '[kitchen, its feel]' },
      workshop: { sight: '[workshop, its sight]', silence: '[workshop, its sounds]', smell: '[workshop, its smell]', feel: '[workshop, its feel]' },
      falls: { sight: '[falls, its sight]', silence: '[falls, its sounds]', smell: '[falls, its smell]', feel: '[falls, its feel]' },
      houseOfDream: { sight: '[house of dream, its sight]', silence: '[house of dream, its sounds]', smell: '[house of dream, its smell]', feel: '[house of dream, its feel]' },
      fertileGround: { sight: '[fertile ground, its sight]', silence: '[fertile ground, its sounds]', smell: '[fertile ground, its smell]', feel: '[fertile ground, its feel]' },
      stagnantMire: { sight: '[stagnant mire, its sight]', silence: '[stagnant mire, its sounds]', smell: '[stagnant mire, its smell]', feel: '[stagnant mire, its feel]' },
      deepWater: { sight: '[deep water, its sight]', silence: '[deep water, its sounds]', smell: '[deep water, its smell]', feel: '[deep water, its feel]' },
      houseOfHealth: { sight: '[house of health, its sight]', silence: '[house of health, its sounds]', smell: '[house of health, its smell]', feel: '[house of health, its feel]' },
      ruin: { sight: '[ruin, its sight]', silence: '[ruin, its sounds]', smell: '[ruin, its smell]', feel: '[ruin, its feel]' },
      floorOfBones: { sight: '[floor of bones, its sight]', silence: '[floor of bones, its sounds]', smell: '[floor of bones, its smell]', feel: '[floor of bones, its feel]' },
      narrowRoom: { sight: '[narrow room, its sight]', silence: '[narrow room, its sounds]', smell: '[narrow room, its smell]', feel: '[narrow room, its feel]' },
      abyss: { sight: '[abyss, its sight]', silence: '[abyss, its sounds]', smell: '[abyss, its smell]', feel: '[abyss, its feel]' },
      snare: { sight: '[snare, its sight]', silence: '[snare, its sounds]', smell: '[snare, its smell]', feel: '[snare, its feel]' },
      thirstySand: { sight: '[thirsty sand, its sight]', silence: '[thirsty sand, its sounds]', smell: '[thirsty sand, its smell]', feel: '[thirsty sand, its feel]' },
      whiteField: { sight: '[white field, its sight]', silence: '[white field, its sounds]', smell: '[white field, its smell]', feel: '[white field, its feel]' },
      villi: { sight: '[villi, its sight]', silence: '[villi, its sounds]', smell: '[villi, its smell]', feel: '[villi, its feel]' },
      hiddenFire: { sight: '[hidden fire, its sight]', silence: '[hidden fire, its sounds]', smell: '[hidden fire, its smell]', feel: '[hidden fire, its feel]' },
      fieldOfAshes: { sight: '[field of ashes, its sight]', silence: '[field of ashes, its sounds]', smell: '[field of ashes, its smell]', feel: '[field of ashes, its feel]' },
      bath: { sight: '[bath, its sight]', silence: '[bath, its sounds]', smell: '[bath, its smell]', feel: '[bath, its feel]' },
      lakeOfFire: { sight: '[lake of fire, its sight]', silence: '[lake of fire, its sounds]', smell: '[lake of fire, its smell]', feel: '[lake of fire, its feel]' },
      lowRoom: { sight: '[low room, its sight]', silence: '[low room, its sounds]', smell: '[low room, its smell]', feel: '[low room, its feel]' },
      breathingRift: { sight: '[breathing rift, its sight]', silence: '[breathing rift, its sounds]', smell: '[breathing rift, its smell]', feel: '[breathing rift, its feel]' },
      emptyLake: { sight: '[empty lake, its sight]', silence: '[empty lake, its sounds]', smell: '[empty lake, its smell]', feel: '[empty lake, its feel]' },
      strongWater: { sight: '[strong water, its sight]', silence: '[strong water, its sounds]', smell: '[strong water, its smell]', feel: '[strong water, its feel]' },
      sealedCavern: { sight: '[sealed cavern, its sight]', silence: '[sealed cavern, its sounds]', smell: '[sealed cavern, its smell]', feel: '[sealed cavern, its feel]' },
      luminousCave: { sight: '[luminous cave, its sight]', silence: '[luminous cave, its sounds]', smell: '[luminous cave, its smell]', feel: '[luminous cave, its feel]' },
      wildPrison: { sight: '[wild prison, its sight]', silence: '[wild prison, its sounds]', smell: '[wild prison, its smell]', feel: '[wild prison, its feel]' },
      tree: { sight: '[tree, its sight]', silence: '[tree, its sounds]', smell: '[tree, its smell]', feel: '[tree, its feel]' },
      painfulPath: { sight: '[painful path, its sight]', silence: '[painful path, its sounds]', smell: '[painful path, its smell]', feel: '[painful path, its feel]' },
      fountain: { sight: '[fountain, its sight]', silence: '[fountain, its sounds]', smell: '[fountain, its smell]', feel: '[fountain, its feel]' },
      deadWater: { sight: '[dead water, its sight]', silence: '[dead water, its sounds]', smell: '[dead water, its smell]', feel: '[dead water, its feel]' },
      hangedTree: { sight: '[hanged tree, its sight]', silence: '[hanged tree, its sounds]', smell: '[hanged tree, its smell]', feel: '[hanged tree, its feel]' },
      throat: { sight: '[throat, its sight]', silence: '[throat, its sounds]', smell: '[throat, its smell]', feel: '[throat, its feel]' },
      frozenLake: { sight: '[frozen lake, its sight]', silence: '[frozen lake, its sounds]', smell: '[frozen lake, its smell]', feel: '[frozen lake, its feel]' },
      echo: { sight: '[echo, its sight]', silence: '[echo, its sounds]', smell: '[echo, its smell]', feel: '[echo, its feel]' },
      roomOfLight: { sight: '[room of light, its sight]', silence: '[room of light, its sounds]', smell: '[room of light, its smell]', feel: '[room of light, its feel]' },
      crossing: { sight: '[crossing, its sight]', silence: '[crossing, its sounds]', smell: '[crossing, its smell]', feel: '[crossing, its feel]' },
      throneRoom: { sight: '[throne room, its sight]', silence: '[throne room, its sounds]', smell: '[throne room, its smell]', feel: '[throne room, its feel]' },
      bottom: { sight: '[bottom, its sight]', silence: '[bottom, its sounds]', smell: '[bottom, its smell]', feel: '[bottom, its feel]' },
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
