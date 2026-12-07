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
      // review fixes: the soft grass kept his first room's lines in every room of its kind
      softGrass: { sight: '[soft grass, its sight]', silence: '[soft grass, its sounds]', smell: '[soft grass, its smell]', feel: '[soft grass, its feel]' },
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
      // Part 01's kinds no level holds yet (wave A environment): four slots each, his to write.
      strawField: { sight: '[straw field, its sight]', silence: '[straw field, its sounds]', smell: '[straw field, its smell]', feel: '[straw field, its feel]' },
      home: { sight: '[home, its sight]', silence: '[home, its sounds]', smell: '[home, its smell]', feel: '[home, its feel]' },
      constantSource: { sight: '[constant source, its sight]', silence: '[constant source, its sounds]', smell: '[constant source, its smell]', feel: '[constant source, its feel]' },
      greatVessel: { sight: '[great vessel, its sight]', silence: '[great vessel, its sounds]', smell: '[great vessel, its smell]', feel: '[great vessel, its feel]' },
      roomOfWind: { sight: '[room of wind, its sight]', silence: '[room of wind, its sounds]', smell: '[room of wind, its smell]', feel: '[room of wind, its feel]' },
      athanor: { sight: '[athanor, its sight]', silence: '[athanor, its sounds]', smell: '[athanor, its smell]', feel: '[athanor, its feel]' },
      blackWater: { sight: '[black water, its sight]', silence: '[black water, its sounds]', smell: '[black water, its smell]', feel: '[black water, its feel]' },
      wallOfFire: { sight: '[wall of fire, its sight]', silence: '[wall of fire, its sounds]', smell: '[wall of fire, its smell]', feel: '[wall of fire, its feel]' },
      cage: { sight: '[cage, its sight]', silence: '[cage, its sounds]', smell: '[cage, its smell]', feel: '[cage, its feel]' },
      wheel: { sight: '[wheel, its sight]', silence: '[wheel, its sounds]', smell: '[wheel, its smell]', feel: '[wheel, its feel]' },
      temple: { sight: '[temple, its sight]', silence: '[temple, its sounds]', smell: '[temple, its smell]', feel: '[temple, its feel]' },
    },
    // Part 01 rule 74: the slots are layered, and the page shows the first written. Under a room's
    // kind's own four lines lie its level's first tendency's four (twelve tendencies, 48 lines, which
    // give every room in the dungeon a page once written). His to write, all of them.
    tendency: {
      softGrass: { sight: '[the soft grass, a level’s sight]', silence: '[the soft grass, a level’s sounds]', smell: '[the soft grass, a level’s smell]', feel: '[the soft grass, a level’s feel]' },
      youngRiver: { sight: '[the young river, a level’s sight]', silence: '[the young river, a level’s sounds]', smell: '[the young river, a level’s smell]', feel: '[the young river, a level’s feel]' },
      darkMirror: { sight: '[the dark mirror, a level’s sight]', silence: '[the dark mirror, a level’s sounds]', smell: '[the dark mirror, a level’s smell]', feel: '[the dark mirror, a level’s feel]' },
      blackSand: { sight: '[the black sand, a level’s sight]', silence: '[the black sand, a level’s sounds]', smell: '[the black sand, a level’s smell]', feel: '[the black sand, a level’s feel]' },
      lakeOfFire: { sight: '[the lake of fire, a level’s sight]', silence: '[the lake of fire, a level’s sounds]', smell: '[the lake of fire, a level’s smell]', feel: '[the lake of fire, a level’s feel]' },
      emptyLake: { sight: '[the empty lake, a level’s sight]', silence: '[the empty lake, a level’s sounds]', smell: '[the empty lake, a level’s smell]', feel: '[the empty lake, a level’s feel]' },
      goldenGarden: { sight: '[the golden garden, a level’s sight]', silence: '[the golden garden, a level’s sounds]', smell: '[the golden garden, a level’s smell]', feel: '[the golden garden, a level’s feel]' },
      deepWater: { sight: '[the deep water, a level’s sight]', silence: '[the deep water, a level’s sounds]', smell: '[the deep water, a level’s smell]', feel: '[the deep water, a level’s feel]' },
      sealedCavern: { sight: '[the sealed cavern, a level’s sight]', silence: '[the sealed cavern, a level’s sounds]', smell: '[the sealed cavern, a level’s smell]', feel: '[the sealed cavern, a level’s feel]' },
      deadWater: { sight: '[the dead water, a level’s sight]', silence: '[the dead water, a level’s sounds]', smell: '[the dead water, a level’s smell]', feel: '[the dead water, a level’s feel]' },
      luminousCave: { sight: '[the luminous cave, a level’s sight]', silence: '[the luminous cave, a level’s sounds]', smell: '[the luminous cave, a level’s smell]', feel: '[the luminous cave, a level’s feel]' },
      domain: { sight: '[the domain, a level’s sight]', silence: '[the domain, a level’s sounds]', smell: '[the domain, a level’s smell]', feel: '[the domain, a level’s feel]' },
    },
    // Part 01 rule 74 and table 3.11: what is in the room now takes one line while it is there, in
    // place of the kind's: fire the sight line, smoke and fume the smell, steam and dust the feel,
    // dead air the feel (the only warning in words: the air is wrong, never a smell), marsh air
    // the sight where it is dark (the pale lights), a flood the sound. His to write.
    now: {
      fire: { sight: '[fire in the room, its sight]' },
      smoke: { smell: '[smoke, its smell]' },
      fume: { smell: '[fume, its smell]' },
      steam: { feel: '[steam, its feel]' },
      dust: { feel: '[dust, its feel]' },
      deadAir: { feel: '[dead air, its feel]' },
      marshAir: { sight: '[marsh air in the dark, its sight]' },
      flood: { silence: '[water moving in the room]' },
    },
    // What is heard from the room next door, with its side (3.11 sense.heard.<thing>). The young
    // river's is his rumble, above, written for the stream west of the first room.
    heard: {
      falls: (side) => `[the falls, heard to the ${side}]`,
      rift: (side) => `[a rift breathing, heard to the ${side}]`,
      athanor: (side) => `[the athanor, heard to the ${side}]`,
      echo: (side) => `[the echo, heard to the ${side}]`,
      machine: (side) => `[a machine running, heard to the ${side}]`,
      asleep: (side) => `[something asleep, heard to the ${side}]`,
    },
    // A smell carried on the draught, with no side (3.11 sense.carried.<smell>).
    carried: {
      smoke: '[smoke, carried]',
      fume: '[fume, carried]',
      deadWater: '[the dead water, carried]',
      garden: '[a garden, carried]',
    },
    // A room with an open hole: what is heard from below (3.11 sense.below.sound).
    below: '[what is heard from below]',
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
  // ---- names and plain readouts (part 01 rule 77: all stand-ins) -----------------------------------
  // PLAIN. The grounds, walls, waters and fixtures of part 01, by terrain key: what holding on a
  // square says ("entity, activity, terrain"), and the label of what is drawn. Names, never prose.
  ground: {
    straw: 'straw', villi: 'villi', sand: 'sand', saltCrust: 'salt', thorns: 'thorns', brambles: 'brambles',
    mud: 'mud', crackedMud: 'cracked mud', rubble: 'rubble', bones: 'bones', ash: 'ash', embers: 'embers',
    shards: 'shards', ice: 'ice', reeds: 'reeds', roots: 'roots', web: 'web', bareRock: 'bare rock',
    hotGround: 'hot ground', seedlings: 'seedlings', gardenPlants: 'plants', hollow: 'hollow',
  },
  wall: {
    windingWall: 'winding wall', thornyWall: 'thorny wall', crystalWall: 'crystalline wall',
    rift: 'rift', nostril: 'rift', spring: 'spring', treeTrunk: 'tree', charred: 'wall',
  },
  // the readout's middle words for a wall, a fixture or a passage (rule 77: "hatch, shut",
  // "rift, breathing", "lantern, cold", "bars, shut", "great door, shut")
  state: {
    breathing: 'breathing', stopped: 'stopped', draught: 'draught', cold: 'cold', shut: 'shut', open: 'open',
    locked: 'locked', raised: 'raised', burning: 'burning', cracked: 'cracked',
  },
  // PLAIN. Water, as rule 24 has it: "shallow water" or "deep water", then how it moves.
  water: {
    depth: { shallow: 'shallow water', deep: 'deep water', under: 'deep water' },
    kind: { foul: 'foul', strong: 'strong', hot: 'hot', cold: 'cold', black: 'black water', burning: 'burning water' },
    motion: { still: 'still', running: 'running', rising: 'rising', falling: 'falling' },
    spout: 'spout',
  },
  // PLAIN. The six airs of table 3.3, and how thick: "a gas with thin or thick" (rule 77).
  gas: {
    smoke: 'smoke', steam: 'steam', deadAir: 'dead air', marshAir: 'marsh air', fume: 'fume', dust: 'dust',
    thin: 'thin', thick: 'thick',
  },
  fixture: {
    crystal: 'crystal', hatch: 'hatch', abyss: 'hole', slope: 'slope', fire: 'fire', bars: 'bars', door: 'door',
    rubble: 'rubble', thornGap: 'thorns', floodedGap: 'deep water', fireGap: 'fire',
  },
  // Crystal sizes, shown on nothing but kept for the readout's modifier when one is struck.
  crystalSize: { small: 'small', plain: 'plain', great: 'great' },

  // ---- pages: titles (the plain name of what you walk into) and choices ---------------------------
  title: { door: 'door', bars: 'bars', rubble: 'rubble', crystal: 'crystal' },
  // PLAIN stand-ins (part 01 3.11 [CHOICES: HATCH, SLUICE, DRAIN, BARS, LANTERN]: "open, shut;
  // raise; light, put out"), his to change.
  choice: {
    open: 'open', shut: 'shut', unlock: 'unlock', raise: 'raise', clear: 'clear',
    strike: 'strike', lookDown: 'look down', shutHatch: 'shut the hatch',
  },

  // ---- abilities ---------------------------------------------------------------------------------
  // PLAIN stand-ins. "burn" is part 01's own stand-in (rule 50); "dive" (rule 77).
  ability: {
    burn: 'burn', dive: 'dive', smother: 'put out the flames', lightLantern: 'light the lantern',
    putOut: 'put out the lantern', stop: 'stop the rift', dig: 'dig through',
    slope: 'take the slope', kindle: 'light the torch', cut: 'cut back the thorns',
  },

  // ---- the log -----------------------------------------------------------------------------------
  // [...]: his to write (part 01 3.11). The rest are PLAIN stand-ins for mechanics, a few words.
  log: {
    flameOut: '[your flame goes out]',
    flash: '[the air takes fire]',
    blast: '[the blast]',
    waterComes: '[water is coming]',
    waterGoes: '[the water is going]',
    pocketDied: '[something in your pocket has died]',
    scratched: 'you are scratched', // PLAIN stand-in
    burned: 'you are burned', // PLAIN stand-in
    onFire: 'you are on fire', // PLAIN stand-in
    fireOut: 'the flames go out', // PLAIN stand-in
    noAir: 'you cannot breathe', // PLAIN stand-in
    stuck: 'you are stuck', // PLAIN stand-in
    slide: 'you slide', // PLAIN stand-in
    locked: 'locked', // PLAIN stand-in
    opened: 'it opens', // PLAIN stand-in
    shut: 'it shuts', // PLAIN stand-in
    raised: 'the bars go up', // PLAIN stand-in
    cleared: 'you clear the rubble', // PLAIN stand-in
    dugThrough: 'you break through', // PLAIN stand-in
    rings: 'it rings', // PLAIN stand-in
    breaks: 'the crystal breaks', // PLAIN stand-in
    lit: 'it catches', // PLAIN stand-in
    lanternLit: 'the lantern is lit', // PLAIN stand-in
    lanternOut: 'the lantern goes out', // PLAIN stand-in
    stopped: 'the rift is stopped', // PLAIN stand-in
    wet: 'it is wet', // PLAIN stand-in
    hatchUp: 'you lift the hatch', // PLAIN stand-in
    hatchDown: 'you shut the hatch', // PLAIN stand-in
    noPickaxe: 'too hard by hand', // PLAIN stand-in
    letGo: (name) => `you let go of the ${name}`, // PLAIN stand-in (review fixes: a large thing in deep water)
    tooBig: (name) => `the ${name} does not fit through`, // PLAIN stand-in (review fixes: a narrow passage)
  },

  // Dynamite is the items' thing since the wave A merge: its words are in text/items.js.
};
