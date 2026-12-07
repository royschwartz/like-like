// The words the engine and the screen use, which no one system owns (ARCHITECTURE.md 1.1).
// Lower case unless Roy's writing calls for capitals.
//
// Three kinds:
//   HIS    Roy's own words, kept as he wrote them.
//   PLAIN  a plain stand-in so the game can be played. Not writing. Waiting for his words.
//   [...]  an empty slot. A page leaves it off; the log shows it as it is.

export default {
  repeated: (text, count) => `${text} ×${count > 9 ? '?' : count}`,

  // HIS, from his drawing of the screen.
  stat: { str: 'str', love: 'love', hp: 'hp', will: 'will', unknown: '??' },
  // HIS: inv, psy, use, and "..." for wait ("change wait to ..."). HIS: act, the button that
  // opens the list of abilities, the star (December 5: "Star instead of more"). HIS (December
  // 3): menu, the name of the three dots under the star and the title of the page they open.
  button: {
    inv: 'inv', psy: 'psy', act: '*', wait: '...', use: 'use', sys: 'menu',
    // psyche: HIS (December 4), the title of the page the stat row opens: "change psyche to
    // attributes" (it was "psyche")
    inventory: 'inventory', psyche: 'attributes', abilities: 'abilities', waitName: 'wait',
    // HIS: "the options menu" (November 23); the menu's box's name for a screen reader
    options: 'options',
  },

  // HIS. What a thing to do on the row says, by where you stand.
  // [...]: climbing the rope back up out of the hole above (November 28), his to name.
  context: { sense: 'sense', corpse: 'corpse', stairs: 'stairs', inspect: 'inspect', climb: '[climb the rope]' },

  // What holding on a square says where it has no plain readout, and the screen's names for a
  // square. [...]: his to write.
  observe: {
    you: '[you]',
    corpse: '[corpse]',
    grass: '[grass]',
    dirt: '[dirt]',
    wall: '[wall]',
    door: '[door]',
    stairs: '[stairs]',
    entrance: '[entrance]',
    upstairs: '[stairs up]', // the way you came down, in the wall
    // HIS.
    golddoor: 'the door at the far corner of the room is golden',
  },

  // HIS (November 22, decisions 386 to 391). What holding on a thing says: one plain line,
  // "entity, activity, kind of terrain its on", with commas between: "toad, sleeping, dirt".
  // "toad can be preceded by an additional modifier, like wounded". A part that doesn't apply
  // is left out. "let's call it the golden door" (394). line and modified only put the parts
  // together.
  readout: {
    line: (parts) => parts.join(', '),
    modified: (modifier, who) => `${modifier} ${who}`,
    who: {
      golddoor: 'golden door',
      // HIS words (November 28): "bed", "chest". Also the top of the chest's page.
      bed: 'bed',
      chest: 'chest',
      // HIS words (November 28): the hole, and its rope, also the top of the hole's page.
      // Holding on the hole says "hole, rope" while the rope is in it.
      hole: 'hole',
      rope: 'rope',
      // HIS word (December 1): "these are closets". Also the top of its page.
      closet: 'closet',
      // HIS word (December 2): "there are also lanterns that are attached to walls".
      lantern: 'lantern',
      // HIS words (December 4): "clothing can be dropped on the ground, where it will form
      // pile of clothing". Clothing lying on a square, one piece or many.
      pile: 'pile of clothing',
    },
    // PLAIN, from his words (December 2: "if that ground is affected it will change, grow
    // weaken etc."): weakened and grown, an animal a step or more weaker or larger than it began.
    // PLAIN, part 08's words (its table 3.10): dying, at a third of its hp or less, in place of
    // wounded; spent, with no breath left.
    modifier: { wounded: 'wounded', weakened: 'weakened', grown: 'grown', dying: 'dying', spent: 'spent' },
    // PLAIN, from his words (December 2: "it eats worms there"): eating. An animal that woke by
    // itself is "awake", his neutral word; one you woke or struck is "hostile".
    doing: { asleep: 'sleeping', awake: 'awake', hostile: 'hostile', eating: 'eating' },
    // the first room's grass, the purple-green grass (decision 371), bare ground, and the top
    // room's floor, one plain tile to a square: HIS, "just plain tile, 1 tile" (November 29).
    ground: { grass: 'grass', purple: 'purplish grass', floor: 'dirt', plainTile: 'plain tile' },
  },

  // HIS (November 28). The hole's page: "jump into the hole" was his; December 5: "for the hole
  // change the initial text to jump down". With the rope, in place of the jump (December 3:
  // "replace jump down the hole with climb down"). Tying the rope at the hole, never saying to
  // what (December 3): "secure the rope and let it down is good".
  hole: {
    climb: 'climb down',
    jump: 'jump down',
    tie: 'secure the rope and let it down',
  },

  // PLAIN. Words on the option buttons and the pages' choices.
  menu: {
    back: 'back',
    // HIS (December 4): ">return", on the options alone: "return is ONLY in when options menu
    // is clicked / otherwise >back is used"
    return: 'return',
    more: 'more',
    restart: 'restart',
    inHand: 'in hand', // beside an item in the inventory
    // HIS (December 1). Where a thing you carry is, beside its name in the inventory and under
    // it on its page, which the screen puts in brackets: "sneakers [wearing]" ("actually it
    // should be worn not wearing"), "[in holster]", "[in pocket]", "etc this applies to all
    // items and clothing". In your hands is "in hand" (December 4). PLAIN: "in pack".
    at: { hand: 'in hand', worn: 'worn', pocket: 'in pocket', holster: 'in holster', pack: 'in pack' },
    nothing: 'nothing',
    lookDark: 'dark',
    lookPaper: 'paper',
    textBrightness: 'text brightness',
    // PLAIN. The size of all the text, on the options page ("an option to make ALL the text
    // smaller").
    textSize: 'text size',
    // PLAIN. The menu's setting for the whole screen, black round the game.
    fullScreen: 'full screen',
    leaveFullScreen: 'leave full screen',
    // PLAIN. The menu's setting for the lines round the buttons: none, or a step of grey.
    outlines: (n) => (n ? `outlines ${n}` : 'outlines off'),
    dig: 'dig for worms', // HIS
    // HIS (November 20): "you can eat the corpse take items". The corpse's menu.
    eat: 'eat',
    takeItems: 'take items',
    // HIS words (December 3): "you should have the option to put items back in a closet/ chest
    // as well as take them", on the chest's and the closet's pages, and the page it opens
    putBack: 'put items back',
    // HIS words (December 4): "this should say something like put which back", at the top of
    // that page, under the chest's or the closet's name, over what you carry
    putWhich: 'put which back',
  },

  // Lines in the log that are the engine's: the ways between levels. PLAIN unless marked. An
  // action adds at most two wrapped lines in total.
  log: {
    // What you arrive in, by what the entrance stands in. HIS: grass, and dirt (November 20).
    descend: { grass: 'you descend and find yourself in low, soft grass', dirt: 'you descend, dirt' },
    // PLAIN, after his "you descend, dirt": any other ground by its readout word (water, sand, ash).
    descendOn: (ground) => `you descend, ${ground}`,
    // [...]: going back up (stairs, the rope), his to write.
    ascend: '[you go back up]',
    // [...]. Tied from the hole's page, never saying to what (December 3: "should not be
    // specified what you tied it to"), his to write. The stand-in follows the choice's words.
    tiedAtHole: '[you secure the rope and let it down]',
    // [...]. The rope pulled back up out of the hole, his to write.
    pullUp: '[you pull the rope up]',
  },
};

// True for a string that is wholly an empty slot, like '[sword]'.
export function isSlot(text) {
  return typeof text === 'string' && /^\[[^\]]*\]$/.test(text);
}
