// The items system's words (TEXT.items): things' names and what they are, their pages' choices,
// condition, the torch and the rope, and the log's lines for carrying, throwing, the chest and
// the closet, and the golden door. A row of KINDS.items has its name under `thing` and its
// description under `slot`, by the same key.

export default {
  // HIS: sword. [...]: the worms, his to name. The golden key, from his lines (November 23).
  // HIS (November 28): the chest's dagger, wooden spear and torch.
  thing: {
    sword: 'sword', key: 'golden key', worms: '[worms]',
    dagger: 'dagger', spear: 'wooden spear', torch: 'torch',
    // HIS (November 28): "there will also be a rope in the hole"
    rope: 'rope',
    // HIS (December 1), the closet's clothes: "a shirt / belt + holster (...) / pants (with
    // pockets) / shirt (with pockets) / sneakers". A shirt with pockets is a shirt too
    // (December 4: "shirts will be shirts, pants will be pants").
    shirt: 'shirt', belt: 'belt + holster', pants: 'pants', sneakers: 'sneakers',
    // HIS (December 3): the stained shirt, "a non-generic one". He calls it "shirt".
    stainedShirt: 'shirt',
  },

  // What an item is, on its page. [...]: his to write. HIS: the worms.
  // HIS (December 3): the dagger, the wooden spear, the torch, the rope ("x yards"), the pants,
  // the sneakers, and the stained shirt: "these are the kinds of descriptions I want" (design
  // principle 18). CLAUDE'S, following his, stand-ins his to change: the belt + holster, and a
  // shirt's or a pair of pants' pockets when they are not his three: how many, and their size
  // when it is not the plain one.
  slot: {
    sword: '[sword]',
    dagger: 'a nondescript short blade. fits a holster',
    spear: 'a shaft of pale wood, crudely sharpened. too long for a holster',
    torch: 'a stick bound with oily rags at the end',
    rope: (yards) => `${yards} yards`,
    belt: 'leather. holster at the hip',
    // a shirt, or pants: his "3 pockets". {size} is nothing, or one of the two words under it
    // and a space; with none, the line after.
    pockets: (n, size) => `${n} ${size}${n === 1 ? 'pocket' : 'pockets'}`,
    pocketSize: { small: 'small', large: 'large' },
    noPockets: 'no pockets',
    stainedShirt: 'stained in several places. pocket over the heart',
    sneakers: 'thick soled',
    key: '[golden key, description]',
    worms: 'the worms look normal, but you cannot help but imagine them as limbless people',
  },

  // The fixtures a level stands in a room (F2): their names, from the spec's names register (part
  // 07), for holding on one and the title of its page. Names only; what each does is wave A's.
  fixture: { refrigerator: 'refrigerator', table: 'table', squeezer: 'squeezer', healingMachine: 'healing machine' },

  // HIS (December 4): what kind of condition a thing is in, on its page after what it is:
  // "good, fair, poor, broken/ruined", "items become broken, clothes get ruined".
  condition: { good: 'good', fair: 'fair', poor: 'poor', broken: 'broken', ruined: 'ruined' },
  // PLAIN, the stand-in for how its page says the first three, with his word "condition".
  inCondition: (how) => `${how} condition`,

  // HIS (December 3): how far a torch has burned, after what it is. [...]: burned out.
  burn: { half: 'half-gone', low: 'almost used up', out: '[used up]' },

  // HIS (December 3): a further detail of a thing, a choice on its page, and what it says:
  // "> inspect the stains", on the stained shirt.
  detail: {
    stains: { ask: 'inspect the stains', says: 'you run your hands over the stains. a creeping dark embedded between thin lines' },
  },

  // What you can do with an item, on its page. HIS: equip and throw. PLAIN: unequip, drop, put
  // on and take off (December 4: "clothing worn [or not]").
  item: {
    equip: 'equip', unequip: 'unequip', throw: 'throw', drop: 'drop',
    putOn: 'put on', takeOff: 'take off',
    // HIS words (December 3): "you can use the dagger or sword to cut off a piece of rope"
    cut: 'cut off a piece of rope',
  },

  // Things to do on the row. PLAIN, from his words (December 2: "you can light it on
  // lanterns"); HIS (November 28): "pull and push objects like the chest". {name}: the thing.
  ability: {
    light: 'light torch',
    push: (name) => `push ${name}`,
    pull: (name) => `pull ${name}`,
  },

  // Lines in the log. PLAIN unless marked; [...]: his to write.
  log: {
    // A piece cut off the rope with a blade (December 3).
    cut: '[you cut off a piece of rope]',
    // Pushing and pulling (November 28); {name} is the thing.
    push: (name) => `[you push the ${name}]`,
    pull: (name) => `[you pull the ${name}]`,
    // A throw chosen, waiting for where (November 28).
    throwWhere: '[throw it where?]',
    // PLAIN, the stand-in for throwing with his "down the hole".
    throwsDown: (name) => `you throw the ${name} down the hole`,
    // Nowhere to carry it (December 1: "you can only carry one weapon at a time").
    handsFull: '[your hands are full]',
    // Too little energy left to push or pull (December 3: "with effort").
    spent: '[you are too worn out to move it]',
    putIn: (name, box) => `[you put the ${name} in the ${box}]`,
    // A thing worn a step: its name, and the condition it is in now; and a thing become
    // broken, or clothing ruined (December 4).
    wears: (name, how) => `[the ${name} is in ${how} condition]`,
    breaks: (name, how) => `[the ${name} is ${how}]`,
    // A lit torch burned to its end (December 3).
    torchOut: '[the torch burns out]',
    // PLAIN. Putting a thing down where you stand.
    drops: (name) => `you put down the ${name}`,
    inHand: (name) => `${name}, in hand`,
    putAway: (name) => `${name}, put away`,
    // PLAIN, after those two: clothing put on, and taken off (December 4).
    putOn: (name) => `${name}, put on`,
    takeOff: (name) => `${name}, taken off`,
    // PLAIN. Throwing an item, and picking one up off the floor.
    throws: (name) => `you throw the ${name}`,
    thrownHits: (name, n) => (n ? `the ${name} hits the toad for ${n} damage` : `the ${name} hits the toad`),
    pickUp: (name) => `you pick up the ${name}`,
    take: (name) => `you take the ${name}`,
    // The golden door.
    golddoorOpens: '[the golden door opens]',
    golddoorLocked: '[the golden door is locked]',
  },
};
