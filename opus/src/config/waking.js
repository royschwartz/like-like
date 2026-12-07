// The waking's numbers (CONFIG.waking): how the song comes, which the screen reads.

export default {
  // Esoteric: the song the game begins with comes a line at a time, each at a press (December
  // 1: "it require user input to go to the next line"; until then each came its own time
  // after the one before, 1.61, 2.42 and 2.01 seconds). takes: how long a line takes to come,
  // in `steps` hard steps from black (his setting in the song study, November 30). goes: how
  // long the song takes to go at a press: none, "make the screen go full black immediately"
  // (December 1; it was 0.45), and a blank screen to press through. The screen after it all
  // begins to come at once, in the same steps: fast, the words "you stir" ("just the words
  // you stir should fade in fast"); rest, the rest of its first paragraph, twice as fast as
  // it was and still slower than "you stir" ("have the rest of that first paragraph fade in
  // twice as fast, still should be slower than you stir": 7.3 to 3.65, so "you stir" went
  // from 3.65 to 2.4); paragraph, the rest ("the other parts are slower"). Claude's numbers.
  // fades: how long a line takes to go when the next is pressed for ("every time you press it
  // fades out the line that came before it", December 1), in the same steps; Claude's number.
  // rest, then twice as fast again, 1.825, beginning restAfter after "you stir" ("with you
  // stir, make the rest of the paragraph fade in faster 2x as fast!", "but there should be a
  // 1 second delay before it starts coming in"); then "no make it fade in over 3.8 seconds".
  // paragraph, the second paragraph, beginning paragraphAfter in: "second paragrah starts at
  // 2 seconds and lasts til 4.8". Then both from the start: "start at 0 but fade in over 4.8".
  // Then every fade-in halved: "decrease the fade in time of all text by 50%", "all shoot come
  // much faster" (takes 3.65, fast 2.4, rest and paragraph 4.8 before). How long a line takes
  // to go (fades) is as it was.
  song: { takes: 1.825, steps: 16, goes: 0, fades: 1.8, fast: 1.2, rest: 2.4, restAfter: 0, paragraph: 2.4, paragraphAfter: 0 },
};
