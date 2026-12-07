// The environment system's numbers (CONFIG.environment): the sense page's colour.

export default {
  // The colour of a sense page (December 3 and 4). "sensing should also create a screen of
  // different color. rooms project a color which can clue you into things"; then "choose a
  // color for every sense page, or programatically determine it", "you can use jodorowsky's
  // color system". The colours are the eleven of The Way of Tarot (pages 69–73), each with its
  // good face and its bad one. They are names here; the screen has a shade for each. The rule,
  // its order and every choice are Claude's, provisional.
  //
  // A room's is worked out when you sense it, from the room as it is then: the first of
  // `projects` that is true of it (what each name tests is PROJECTS in sys/environment/sense.js),
  // else `bare`.
  sense: {
    projects: [
      ['hostile', 'red'], //          an animal in it is hostile: activity, the animal; criminal violence
      ['animal', 'deep-yellow'], //   an animal in it, asleep or calm (the golden toad): receptive intelligence; madness
      ['glowing', 'light-green'], //  glowing grass: nature toward the sky; dependence on the mother
      ['worms', 'deep-green'], //     grass with worms under it: nourishing nature; being swallowed
      ['built', 'flesh'], //          built and lived in (the top chamber): the human, living; repression
      ['down', 'deep-blue'], //       a way down, stairs or a hole in the floor: open to the earth; tyranny
      ['up', 'light-blue'], //        a way up, stairs or a hole overhead: open to the sky; stillness
      ['grass', 'light-green'], //    plain grass
      ['lantern', 'light-yellow'], // a lantern on its wall: active intelligence, awareness; dryness
    ],
    bare: 'black', //                 none of them, bare rock: the fertile dark, work in the depths
  },
};
