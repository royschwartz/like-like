// The waking's words (TEXT.waking): the song, the title, the dream, rising. All HIS.
//
// November 28: "intro is gone. instead you wake up in a room at the highest level": the game
// begins in bed. Since November 29 the waking is a screen at a time, as he laid it out: "all
// these breaks are different screens. if there are no options clicking anywhere brings you to
// the next screen". Each list here is a screen, in order, its paragraphs as he wrote them: his
// song, as plain words (November 30, the "!" his); the waking; the voice; your eyes open, and
// rise, or sleep a little longer; then the dream, with its three choices, which all go on the
// same ("no matter what the choice is it follows this way"); the figure, and under it the
// wound; and the form entering your wound, and awake. December 2: "'find the crowns'", "remove
// so before 'all may enter'", "'you realize' replcae with you are awake".

export default {
  lines: [
    'awake! sleeper',
    'descend descend',
    'find the crowns',
    'spell them well',
  ],
  // December 2: "change opening paragraph text", "you stir (doesn't change)": his two
  // paragraphs, his "--" at the end of the first. December 5: "In the other you sit at a long
  // table / Modify to this".
  stir: [
    'you stir, caught between two worlds. in one you lie on a cold bed, in the other you sit at a long table--',
    "facing you is a figure seen only in outline, but you're sure they're smiling. the figure speaks",
  ],
  // the title, after the song (December 2: "for the blank black screen it should say in big
  // letters / LIKE LIKE / smaller letters a space below / (version number ...) / then below
  // that / verbatim / INSTRUCTIONS: tap to move, hold to observe"); "it could be lower case,
  // but still big". The fork's second line reads "opus", so the two games can be told apart.
  title: ['like like', 'opus', 'instructions:', 'tap to move, hold to observe'],
  voice: ['"would you dare question what we have created?"'],
  // December 5: "you open your eyes, the dream receding momentarily", "correct spelling"
  open: ['you open your eyes, the dream receding momentarily'],
  rise: 'rise from your bed',
  sleep: 'sleep a little longer',
  // December 5: rising from your bed is a screen of its own, "your body feels exceedingly
  // heavy >rise!"; and "when the dream is over you also get -- rise!"
  // December 10: "change this to 'too heavy'" (was "exceedingly heavy")
  heavy: ['your body feels too heavy'],
  riseUp: 'rise!',
  // December 5: "the initial event when you come out should be / you stumble out of bed": the
  // log's first line once you are up, either way
  // December 11: "replace stumble with step 'out of bed" (was "you stumble out of bed")
  stumble: 'you step out of bed',
  dream: [
    'like a dart through the night you are plunged back into dream',
    'the smiling figure extends a finger across the whole of the table, into your body',
  ],
  escape: 'escape',
  fight: 'fight back',
  accept: 'accept the finger',
  figure: [
    "this is the kind of dream where things just happen, so you don't try to escape or fight back. the figure pushes their finger into your body, then follows behind, ribbonlike in the air",
    'there is a wound, it is growing, all may enter',
  ],
  // if you chose to escape, the figure's first paragraph reads this way instead (November 30:
  // "switch the intro text to so you can’t escape …. if you try to take that option"; December
  // 1: "fight back should be included"; December 2: "use can't instead of don't for fight back")
  escaped: 'this is the kind of dream where things just happen, so you can’t escape or fight back. the figure pushes their finger into your body, then follows behind, ribbonlike in the air',
  awake: [
    'as the form enters your wound you gasp with the weight',
    'you are awake',
  ],
};
