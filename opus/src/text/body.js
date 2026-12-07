// The body system's words (TEXT.body): what ails you, sleep and beds, your blows, and dying.

export default {
  // HIS words (December 1): "jumping down holes can lead you to sprains or breaking bones
  // (afflictions)". Their names on the attributes page, under hp: "sprain"; "broken bone" from
  // his "breaking bones". [...]: the lines when they happen and when they heal, his to write.
  // PLAIN, from his words (December 3): "your feet will just start to bleed and stuff without
  // them", walking with nothing on your feet. [...]: when they heal, his to write.
  affliction: {
    sprain: 'sprain',
    broken: 'broken bone',
    feet: 'bleeding feet',
    gotSprain: '[you sprain your ankle]',
    gotBroken: '[you break a bone]',
    gotFeet: 'your feet start to bleed',
    heals: (name) => `[your ${name} heals]`,
    healsFeet: '[your feet heal]',
  },

  // Lines in the log. PLAIN unless marked; [...]: his to write.
  log: {
    // Beds (November 28): walking into one when you are not tired, and sleeping in it when you
    // are; and the line that says you have been awake long enough.
    notTired: '[you are not tired]',
    sleep: '[you sleep]',
    tired: '[you are tired]',
    // said in place of the blow that kills you
    youDie: 'you die',
    // PLAIN, on the pattern of his line "you strike the goblin for x damage".
    youHit: (who, n) => `you strike the ${who} for ${n} damage`,
    youMiss: (who) => `you miss the ${who}`, // PLAIN stand-in
    youHitToad: (n) => `you strike the toad for ${n} damage`,
    youMissToad: 'you miss the toad',
  },
};
