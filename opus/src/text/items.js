// The items system's words (TEXT.items): things' names and what they are, their pages' choices,
// condition, lights, the rope, ladders, machines, vessels, food, tools, traps and locks, and the
// log's lines for carrying, throwing, the chest and the closet, and the golden door. A row of
// KINDS.items has its name under `thing` and its description under `slot`, by the same key.
//
// Three kinds, as in text/core.js:
//   HIS    Roy's own words, kept as he wrote them.
//   PLAIN  a plain stand-in so the game can be played. Not writing. Waiting for his words.
//   [...]  an empty slot. A page leaves it off; the log shows it as it is.
// CLAUDE'S: a generic item's description, written to his rule for items (design principle 18,
// decisions 705 to 707: a few plain words, what you would see, what it fits or holds, never what
// it does for you), from part 07's catalogue: a stand-in he can change.

// A count of pockets, as his "3 pockets"; {size} is nothing, or "small " or "large ".
const pockets = (n, size = '') => `${n} ${size}${n === 1 ? 'pocket' : 'pockets'}`;

export default {
  // The names (part 07's names register: ordinary words for ordinary things; a colour only in the
  // names of the magic weapons). HIS: sword, dagger, wooden spear, torch, rope, the clothes, the
  // golden key. [...]: the worms, his to name.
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
    // PLAIN, part 07's names, table A
    knife: 'knife', longSword: 'long sword', greatSword: 'great sword', hatchet: 'hatchet', axe: 'axe',
    club: 'club', mace: 'mace', sledgehammer: 'sledgehammer', machete: 'machete', steelSpear: 'spear',
    staff: 'staff', throwingKnife: 'throwing knife', sling: 'sling', bow: 'bow', arrows: 'arrows',
    boneClub: 'bone club', brokenBottle: 'broken bottle', brassKnuckles: 'brass knuckles',
    // PLAIN, table B: a colour of the eleven and the weapon it is
    redAxe: 'red axe', whiteSpear: 'white spear', lightBlueBow: 'light blue bow', deepBlueHammer: 'deep blue hammer',
    violetDagger: 'violet dagger', blackKnife: 'black knife', deepGreenStaff: 'deep green staff',
    lightGreenSickle: 'light green sickle', deepYellowSling: 'deep yellow sling', lightYellowSword: 'light yellow sword',
    fleshMace: 'flesh mace',
    // PLAIN, tables C to M
    lid: 'lid', woodenShield: 'wooden shield', steelShield: 'steel shield', hardHat: 'hard hat', helmet: 'helmet',
    leatherArmour: 'leather armour', mailShirt: 'mail shirt', breastplate: 'breastplate', gauntlets: 'gauntlets',
    jacket: 'jacket', coat: 'coat', raincoat: 'raincoat', vest: 'vest', lifeVest: 'life vest', boots: 'boots',
    rubberBoots: 'rubber boots', workGloves: 'work gloves', clothMask: 'cloth mask', gasMask: 'gas mask',
    toolBelt: 'tool belt', blanket: 'blanket',
    satchel: 'satchel', backpack: 'backpack', largeBackpack: 'large backpack', sack: 'sack', plasticBag: 'plastic bag',
    box: 'box', pouch: 'pouch', cooler: 'cooler', bucket: 'bucket',
    hook: 'hook', woodenLadder: 'wooden ladder', aluminiumLadder: 'aluminium ladder', ropeLadder: 'rope ladder',
    dynamite: 'dynamite',
    candle: 'candle', matches: 'matches', lantern: 'lantern', lampOil: 'lamp oil', safetyLamp: 'safety lamp',
    battery: 'battery',
    vial: 'vial', flask: 'flask', jar: 'jar', bottle: 'bottle', wineBottle: 'wine bottle', canister: 'canister',
    tank: 'tank', pot: 'pot', alcohol: 'alcohol',
    pamphlet: 'pamphlet', book: 'book', largeBook: 'large book',
    canOfBeans: 'can of beans', canOfFish: 'can of fish', crackers: 'crackers', chocolate: 'chocolate',
    jarOfHoney: 'jar of honey', driedMeat: 'dried meat', soda: 'soda', bread: 'bread', cheese: 'cheese',
    sandwich: 'sandwich', leftovers: 'leftovers', milk: 'milk',
    shovel: 'shovel', pickaxe: 'pickaxe', crowbar: 'crowbar', sickle: 'sickle', whetstone: 'whetstone',
    sewingKit: 'sewing kit', tape: 'tape', fishingLine: 'fishing line', handNet: 'hand net', bandage: 'bandage',
    rag: 'rag', pills: 'pills', ball: 'ball', steelKey: 'key', salt: 'salt', filter: 'filter', flute: 'flute',
    snare: 'snare', jawTrap: 'jaw trap',
    // PLAIN: a pit dug with a shovel, set as a trap (part 07 rule 61)
    pit: 'pit',
  },

  // What an item is, on its page. [...]: his to write. HIS: the worms.
  // HIS (December 3): the dagger, the wooden spear, the torch, the rope ("x yards"), the pants,
  // the sneakers, and the stained shirt: "these are the kinds of descriptions I want" (design
  // principle 18). CLAUDE'S, following his, stand-ins his to change: the rest of the generic
  // things, from part 07's catalogue. A function is given the thing itself (its count, its
  // pockets). The magic weapons' are his alone (rule 83): slots, left off until he writes them.
  slot: {
    sword: '[sword]',
    dagger: 'a nondescript short blade. fits a holster',
    spear: 'a shaft of pale wood, crudely sharpened. too long for a holster',
    torch: 'a stick bound with oily rags at the end',
    rope: (yards) => `${yards} yards`,
    belt: 'leather. holster at the hip',
    // a shirt, or pants: his "3 pockets". {size} is nothing, or one of the two words under it
    // and a space; with none, the line after.
    pockets,
    pocketSize: { small: 'small', large: 'large' },
    noPockets: 'no pockets',
    // CLAUDE'S: a pair of pants of thick cloth, after its pockets
    thick: 'thick cloth',
    stainedShirt: 'stained in several places. pocket over the heart',
    sneakers: 'thick soled',
    key: '[golden key, description]',
    worms: 'the worms look normal, but you cannot help but imagine them as limbless people',
    // CLAUDE'S, table A
    knife: 'a folding blade. fits a pocket',
    longSword: 'a long straight blade. too long for a holster',
    greatSword: 'a blade as long as a man. a grip for two hands',
    hatchet: 'a short axe. fits a holster',
    axe: 'a wide blade on a long haft. too long for a holster',
    club: 'a length of hard wood, thick at one end. fits a holster',
    mace: 'a flanged steel head on a short haft. fits a holster',
    sledgehammer: 'a block of steel on a long haft. too long for a holster',
    machete: 'a long, wide blade. fits a holster',
    steelSpear: 'a steel head on an ash shaft. too long for a holster',
    staff: 'a straight pole, shoulder high. too long for a holster',
    throwingKnife: 'a flat blade with no grip. fits a pocket',
    sling: 'a leather cup on two cords. fits a pocket',
    bow: 'a curved stave, strung. too long for a holster',
    arrows: (it) => `${it?.count ?? 6} shafts, fletched. tied in a bundle`,
    boneClub: 'a long bone, knobbed at both ends. fits a holster',
    brokenBottle: 'the neck of a bottle, jagged',
    brassKnuckles: 'four metal rings, joined',
    // HIS to write, each (rule 83): what you would see, in a few plain words, showing its colour
    redAxe: '[RED AXE]', whiteSpear: '[WHITE SPEAR]', lightBlueBow: '[LIGHT BLUE BOW]', deepBlueHammer: '[DEEP BLUE HAMMER]',
    violetDagger: '[VIOLET DAGGER]', blackKnife: '[BLACK KNIFE]', deepGreenStaff: '[DEEP GREEN STAFF]',
    lightGreenSickle: '[LIGHT GREEN SICKLE]', deepYellowSling: '[DEEP YELLOW SLING]', lightYellowSword: '[LIGHT YELLOW SWORD]',
    fleshMace: '[FLESH MACE]',
    // CLAUDE'S, table C
    lid: 'a dented steel lid. a handle inside',
    woodenShield: 'round, of planks. a strap inside',
    steelShield: 'steel, long as a forearm and a half. two straps',
    hardHat: 'plastic. a web inside',
    helmet: 'steel, open at the face. a chin strap',
    leatherArmour: 'boiled leather, laced at the sides',
    mailShirt: 'steel rings, to the thigh',
    breastplate: 'steel plates, front and back. buckled at the sides',
    gauntlets: 'steel plates over leather',
    // CLAUDE'S, table D
    jacket: (it) => `denim. ${pockets(it?.pockets ?? 2)}`,
    coat: 'heavy wool, to the knee. 2 large pockets',
    raincoat: 'rubber, hooded. 2 pockets',
    vest: 'canvas. 6 small pockets',
    lifeVest: 'orange foam, buckled at the chest',
    boots: 'leather, laced over the ankle',
    rubberBoots: 'rubber, to the knee',
    workGloves: 'thick leather',
    clothMask: 'a square of cloth, two ties',
    gasMask: 'rubber, two glass eyes. a filter at the jaw',
    toolBelt: 'leather. holster and 2 pouches',
    blanket: 'grey wool, folded',
    // CLAUDE'S: a belt with two holsters (part 07 table D: one in four)
    twoHolsters: 'leather. two holsters',
    // CLAUDE'S, table E
    satchel: 'canvas, one shoulder strap. holds 4',
    backpack: 'nylon, zipped. holds 8. 1 strap outside',
    largeBackpack: 'canvas on a frame. holds 12. 2 straps outside',
    sack: 'burlap. holds 10',
    plasticBag: 'thin plastic, two handles',
    box: 'steel, flat. a hinged lid',
    pouch: 'leather, a drawstring',
    cooler: 'grey plastic, a hinged lid. a handle',
    bucket: 'steel. a wire handle',
    // CLAUDE'S, table F
    hook: 'three steel prongs on a ring',
    woodenLadder: 'wood. 10 rungs',
    aluminiumLadder: 'aluminium, folding. 10 rungs',
    ropeLadder: 'rope rails, wooden rungs. rolled',
    dynamite: 'a stick of waxed paper. a fuse at one end',
    // CLAUDE'S, table G
    candle: 'a wax stick, a wick',
    matches: (it) => `a paper book. ${it?.count ?? 10} matches`,
    lantern: 'a glass chimney in a wire cage. a wick',
    lampOil: (it) => `a flat steel bottle. ${it?.fills ?? 2} ${(it?.fills ?? 2) === 1 ? 'fill' : 'fills'}`,
    safetyLamp: 'a flame behind wire gauze. a hook on top',
    // CLAUDE'S, table H
    battery: 'a grey block, two terminals',
    // CLAUDE'S, table I
    vial: 'a glass tube, stoppered',
    flask: 'a round glass flask, corked. holds 3',
    jar: (it) => (it?.holes ? 'glass, a lid with holes' : 'glass, a screw lid'),
    bottle: 'clear plastic, a screw cap. holds 3',
    wineBottle: 'green glass, corked. holds 3. fits a holster',
    canister: 'a steel can, a valve on top',
    tank: 'a steel cylinder, long as an arm. a valve',
    pot: 'steel, two handles. a lid',
    alcohol: 'a clear bottle. a flame printed on the label',
    // CLAUDE'S, table J (what is in a book is part 02's)
    pamphlet: 'a few pages, stapled. a cover of its colour',
    book: 'a thin book. a cloth cover of its colour',
    largeBook: 'a thick book, bound in leather. a spine of its colour',
    // CLAUDE'S, table K
    canOfBeans: 'a steel can, a paper label',
    canOfFish: 'a flat can. a key on the lid',
    crackers: 'a paper box, sealed',
    chocolate: 'a bar in foil',
    jarOfHoney: 'glass, a screw lid. full',
    driedMeat: 'dark strips, hard',
    soda: 'a can, unopened',
    bread: 'a round loaf',
    cheese: 'a wedge in wax',
    sandwich: 'two slices, wrapped in paper',
    leftovers: 'a plastic tub, a lid',
    milk: 'a paper carton',
    // CLAUDE'S, table L
    shovel: 'a steel blade on a long handle. too long for a holster',
    pickaxe: 'two steel points on a haft. too long for a holster',
    crowbar: 'a steel bar, hooked and split at one end. fits a holster',
    sickle: 'a curved blade on a short grip. fits a holster',
    whetstone: 'a grey stone, flat on two sides',
    sewingKit: 'a needle, a spool of thread',
    tape: 'a grey roll',
    fishingLine: 'a coil of line, a hook',
    handNet: 'a mesh hoop on a short handle. fits a holster',
    bandage: 'a roll of clean cloth',
    rag: 'a strip of cloth',
    pills: (it) => `a small bottle. ${it?.count ?? 4} ${(it?.count ?? 4) === 1 ? 'pill' : 'pills'}`,
    ball: 'rubber, fist sized',
    steelKey: 'a small steel key',
    salt: (it) => `a cloth bag, tied. ${it?.count ?? 6} ${(it?.count ?? 6) === 1 ? 'handful' : 'handfuls'}`,
    filter: 'a grey can, sealed',
    flute: 'a wooden pipe, six holes. fits a pocket',
    // CLAUDE'S, table M
    snare: 'a loop of wire on a peg',
    jawTrap: 'two steel jaws on a spring, a chain',
    pit: 'a hole dug in the ground',
  },

  // The fixtures a level stands in a room: their names, from the spec's names register (part 07),
  // for holding on one and the title of its page. HIS word (part 07's register): the computer.
  fixture: { refrigerator: 'refrigerator', table: 'table', squeezer: 'squeezer', healingMachine: 'healing machine', computer: 'computer' },
  // The throne room's computer's page: what it shows and says are his (part 01's slot; rule 88).
  computerPage: '[PAGE: THE COMPUTER]',

  // HIS (December 4): what kind of condition a thing is in, on its page after what it is:
  // "good, fair, poor, broken/ruined", "items become broken, clothes get ruined".
  condition: { good: 'good', fair: 'fair', poor: 'poor', broken: 'broken', ruined: 'ruined' },
  // PLAIN, the stand-in for how its page says the first three, with his word "condition".
  inCondition: (how) => `${how} condition`,

  // HIS (December 3): how far a torch has burned, after what it is. [...]: burned out. The same
  // words for every light, and for food more than half eaten (part 07 rule 6).
  burn: { half: 'half-gone', low: 'almost used up', out: '[used up]' },

  // PLAIN: what a locked door's page and its readout call it
  lockTitle: { door: 'door' },

  // PLAIN: where a thing is, beside the core's words (TEXT.menu.at): on a pack's strap.
  at: { strap: 'on a strap' },

  // PLAIN, part 07 rule 5's eight words, his to change: what a thing is doing, when it is observed
  // ("lantern, lit, dirt"; "refrigerator, running, tile"; "jaw trap, set, dirt").
  doing: { lit: 'lit', running: 'running', standing: 'standing', lying: 'lying', hanging: 'hanging', set: 'set', sprung: 'sprung', shut: 'shut' },

  // PLAIN one-word states, in a thing's brackets or on its page, and on the attributes page:
  // burdened (part 07's state), held (in a trap), locked, wet, and food stale or spoiled (part 05's
  // words), live things dead, a vessel empty.
  state: {
    burdened: 'burdened', held: 'held', locked: 'locked', wet: 'wet', stale: 'stale', spoiled: 'spoiled',
    dead: 'dead', empty: 'empty', lit: 'lit', open: 'open', holes: 'holes',
  },
  // PLAIN: a count on a thing's page, where a count is the thing (rule 6): doses in a vessel, and
  // what a bag holds.
  doses: (n) => `${n} ${n === 1 ? 'dose' : 'doses'}`,
  holding: (n) => `${n} ${n === 1 ? 'thing' : 'things'} in it`,
  // A battery's lights (rule 43): a row of eight, as many lit as it has charges. Marks, not words.
  lights: (lit, of) => `${'■'.repeat(lit)}${'□'.repeat(Math.max(0, of - lit))}`,

  // HIS (December 3): a further detail of a thing, a choice on its page, and what it says:
  // "> inspect the stains", on the stained shirt.
  detail: {
    stains: { ask: 'inspect the stains', says: 'you run your hands over the stains. a creeping dark embedded between thin lines' },
  },

  // What you can do with an item, on its page. HIS: equip and throw. PLAIN: the rest, part 07's
  // slots of choices (rule 79), plain stand-ins until he writes them.
  item: {
    equip: 'equip', unequip: 'unequip', throw: 'throw', drop: 'drop',
    putOn: 'put on', takeOff: 'take off',
    // HIS words (December 3): "you can use the dagger or sword to cut off a piece of rope"
    cut: 'cut off a piece of rope',
    join: 'tie the pieces together',
    // a pack, a bag, a jar: [CHOICES ON A PACK'S PAGE], [CHOICES ON A JAR]
    putIn: 'put a thing in', punch: 'punch holes in the lid',
    // a light: [CHOICES ON A LIGHT]
    light: 'light it', putOut: 'put it out', fill: 'fill it',
    // a vessel: [CHOICES ON A VESSEL]
    fillHere: 'fill', pourOut: 'pour out', coat: 'pour onto a weapon', pourInto: 'pour into another', drink: 'drink',
    valve: 'open the valve', breakBottle: 'break the bottle',
    // food
    eat: 'eat', open: 'open it',
    // mending: [CHOICES FOR MENDING]
    sharpen: 'sharpen', sew: 'sew', tape: 'tape',
    // tools: [CHOICES FOR TOOLS]
    rags: 'cut into rags', makeTorch: 'make a torch', setTrap: 'set the trap', play: 'play',
    bandage: 'bandage', takePill: 'take a pill', fitFilter: 'fit the filter',
    // a machine: [CHOICES ON A MACHINE]
    batteryIn: 'put the battery in', batteryOut: 'take out the battery', lieDown: 'lie down', putThingsIn: 'put things in',
    // a lock
    unlock: 'unlock', force: 'force it', smash: 'break it open',
    // a ladder at a hole: [CHOICES AT A HOLE WITH A LADDER]
    lower: 'lower the ladder', ladderDown: 'climb down the ladder', raise: 'pull the ladder up',
  },
  // PLAIN: the line at the top of a page that asks which thing (as "put which back").
  which: { putIn: 'put which in', mend: 'mend which', coat: 'onto which', pourInto: 'into which', batteryIn: 'which battery' },

  // Things to do on the row. PLAIN, from his words (December 2: "you can light it on
  // lanterns"); HIS (November 28): "pull and push objects like the chest". {name}: the thing.
  ability: {
    light: (name = 'torch') => `light ${name}`,
    push: (name) => `push ${name}`,
    pull: (name) => `pull ${name}`,
    // PLAIN: part 07's (rules 25, 26, 36, 37, 68, 69)
    strike: 'strike',
    shoot: 'shoot',
    throwUp: 'throw the rope up',
    ladderUp: 'climb the ladder',
    setUp: 'set up the ladder',
    takeDown: 'take down the ladder',
    lay: 'lay the ladder across',
    takeUp: 'take up the ladder',
    breakFree: 'break free',
    takeTrap: 'take up the trap',
    digPit: 'dig a pit',
  },

  // Lines in the log. PLAIN unless marked; [...]: his to write.
  log: {
    // A piece cut off the rope with a blade (December 3).
    cut: '[you cut off a piece of rope]',
    joined: '[you tie the pieces together]',
    // Pushing and pulling (November 28); {name} is the thing.
    push: (name) => `[you push the ${name}]`,
    pull: (name) => `[you pull the ${name}]`,
    // A throw chosen, waiting for where (November 28).
    throwWhere: '[throw it where?]',
    shootWhere: '[shoot where?]',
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
    // A lit torch burned to its end (December 3); any light.
    torchOut: '[the torch burns out]',
    lightOut: (name) => `[the ${name} burns out]`,
    // PLAIN. Putting a thing down where you stand.
    drops: (name) => `you put down the ${name}`,
    inHand: (name) => `${name}, in hand`,
    putAway: (name) => `${name}, put away`,
    // PLAIN, after those two: clothing put on, and taken off (December 4).
    putOn: (name) => `${name}, put on`,
    takeOff: (name) => `${name}, taken off`,
    // PLAIN. Throwing an item, and picking one up off the floor. {who}: what it hits.
    throws: (name) => `you throw the ${name}`,
    thrownHits: (name, n, who = 'toad') => (n ? `the ${name} hits the ${who} for ${n} damage` : `the ${name} hits the ${who}`),
    shotHits: (name, n, who) => `the ${name} hits the ${who} for ${n} damage`,
    shotMisses: (who) => `the shot misses the ${who}`,
    shoots: 'you shoot',
    pickUp: (name) => `you pick up the ${name}`,
    take: (name) => `you take the ${name}`,
    // The golden door.
    golddoorOpens: '[the golden door opens]',
    golddoorLocked: '[the golden door is locked]',
    // Part 07's log slots (rule 79), his to write.
    burdened: '[you are burdened]',
    tooHeavy: '[it is too heavy to walk]',
    crawls: '[something crawls out of your pocket]',
    ropeParts: '[the rope parts]',
    catches: '[it catches]',
    fallsBack: '[it falls back]',
    wontLight: '[it will not light]',
    blast: '[the blast]',
    noCharge: '[not enough charge]',
    nothingComes: '[nothing comes out]',
    powerGone: '[its power is gone]',
    breaksFree: '[it breaks free]',
    // PLAIN stand-ins for what a mechanic does, a few words each
    caught: (who) => `the ${who} is caught`, // PLAIN stand-in
    youCaught: '[the trap shuts on your leg]',
    youFree: '[you break free]',
    strain: '[you strain against it]',
    locked: '[it is locked]',
    unlocked: '[you unlock it]',
    forced: '[it gives]',
    smashed: '[it breaks open]',
    lit: (name) => `${name}, lit`, // PLAIN stand-in
    putOut: (name) => `${name}, out`, // PLAIN stand-in
    filled: (name) => `${name}, filled`, // PLAIN stand-in
    mended: (name, how) => `${name}, ${how} condition`, // PLAIN stand-in
    rags: '[you cut it into rags]',
    madeTorch: '[you make a torch]',
    eats: (name) => `[you eat the ${name}]`,
    opened: (name) => `${name}, open`, // PLAIN stand-in
    poured: '[you pour it out]',
    drinks: '[you drink]',
    coated: (name) => `[the ${name} is wet]`,
    valve: '[gas hisses out]',
    bottleBreaks: '[the bottle breaks]',
    played: '[you play the flute]',
    nothing: 'it does nothing', // PLAIN stand-in
    trapSet: '[you set the trap]',
    trapTaken: (name) => `you take up the ${name}`, // PLAIN stand-in
    pitDug: '[you dig a pit]',
    batteryIn: '[you put the battery in]',
    batteryOut: '[you take out the battery]',
    treated: '[you lie in the machine]',
    lowered: '[you lower the ladder]',
    raised: '[you pull the ladder up]',
    setUp: '[you set up the ladder]',
    takenDown: '[you take down the ladder]',
    laid: '[you lay the ladder across]',
    takenUp: '[you take up the ladder]',
    crossed: 'you cross on the ladder', // PLAIN stand-in
    glassBreaks: (name) => `[the ${name} breaks]`,
    fuse: '[the fuse hisses]',
  },
};
