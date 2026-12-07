// The animals system's words (TEXT.animals): the golden toad's names, its page and its song, and
// the log's lines for what it does.

export default {
  // What holding on it says it is (decision 386), and the title of its page: "golden toad", as
  // he titled it (December 2).
  who: { toad: 'toad' },
  title: { toad: 'golden toad' },

  // HIS. Its page, opened by walking into it while it sleeps (decision 155). His rewrite
  // (December 2), under GOLDEN TOAD: the opening as one paragraph ("we're going back to a more
  // paragraph oriented style"), then "> listen more" and closer, and after it "the old song", a
  // verse in quotation marks as anything said aloud is, its lines close together (December 3:
  // "include quotes at the beginning and end", "single line it", "capitalize all the Is").
  // "you cannot talk to it": no talk.
  toad: {
    opening: ['it sleeps ruefully, heaving muscles exposed. its rough breath catches and breaks, making strange vocal-like sounds'],
    closer: 'you get closer. you’re sure of it now, the toad is singing!',
    verses: [
      ['"when I was small', 'a mischievous girl did I love', 'who I let open my mouth', 'and she pulled out my tongue"'],
      ['"and she didn\'t care', 'so she never knew', 'that my tongue grew back"'],
      ['"I changed for a long time', 'now I\'m coming back different"'],
    ],
    // "dialogue should have text about it" (decision 187): his line under the second verse, and
    // his line before the third (decision 188); his, for the last "listen more" (decision 189).
    stirs: 'the toad stirs momentarily',
    growls: 'its voice becomes lower, almost like a growl',
    wakes: ['its eyelids flutter, then it sees you', 'immediately you know it is bloodthirsty'],
    // HIS, from "(listen more)"; and "attack the toad".
    listen: 'listen more',
    attack: 'attack the toad',
  },

  // Lines in the log. PLAIN unless marked; [...]: his to write.
  log: {
    toadHits: (n) => `the toad strikes you for ${n} damage`,
    toadMisses: 'the toad misses you',
    toadDies: 'the toad dies',
    // The toad woken by noise.
    toadWakes: '[the toad wakes]',
  },
};
