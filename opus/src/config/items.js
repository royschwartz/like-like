// The items system's numbers (CONFIG.items): carrying, wear and condition, the closet, the
// torch, the rope, and what a push or a pull takes. What belongs to one kind of thing (its size,
// what it gives you to wear, its blow, how a throw wears it, how it varies) is in its row of
// KINDS.items (sys/items/kinds.js).

export default {
  // Carrying. "there are extra large items, large, medium, and small , and tiny", "small you
  // can put in your pockets if you have them", "weapons are too big for pockets, you need to
  // find a holster/scabbard + a belt or a backpack", "so you can only carry one weapon at a
  // time. torch counts as weapon" (December 1); "holsters can hold a medium size items like most
  // weapons and a torch - so not spear", "the belt + holster allows you to carry a medium sized
  // object. pockets allow you to hold certain small objects and many tiny". Claude's,
  // provisional: your hands hold one thing; a pocket holds one small thing, or `tinyPerPocket`
  // tiny ones; a holster holds one medium thing while you wear a belt; a pack holds as many
  // things as it says; extra large things can't be carried.
  carry: {
    hands: 1,
    tinyPerPocket: 6, // "many tiny"
    // Pockets come in sizes (December 4: "amount of pocket and pocket size may differ"). How
    // many small things a pocket of each size holds; a small pocket holds no small thing, only
    // `tinyInSmallPocket` tiny ones. Claude's.
    pocketHolds: { small: 0, plain: 1, large: 2 },
    tinyInSmallPocket: 3,
    notInPockets: [], // small things too big for a pocket ("certain small objects"): none yet
  },

  // Wear (December 2 and 4): "thrown weapons and items don't gone, just go to ruined or
  // diminished - according to some calculus"; "good, fair, poor, broken/ruined", "items become
  // broken, clothes get ruined". The calculus, Claude's: a throw wears a thing a step with the
  // chance its row gives (`thrown`), `downHole` times as likely down a hole; `hard` of those
  // times, two steps. A weapon's blows are `damage` times what they are in good condition, by
  // how it is: good, fair, poor; broken, it does no more than your bare hands. A blow that lands
  // on you wears one thing you have on a step with the chance `struck`, and a jump down a hole
  // what is on your legs or feet with the chance `landing`.
  wears: { downHole: 2, hard: 0.25, damage: [1, 0.8, 0.6], struck: 0.2, landing: 0.25 },
  // The condition a generic thing comes in, each as likely as it is often listed: 0 good, 1
  // fair, 2 poor. Claude's numbers.
  condition: [0, 0, 0, 1, 1, 2],

  // The closet's clothes (December 1): "For now the closet should contain 0-2 items of clothing,
  // this is randomized", and "there's a chance that one of these items will be touched, meaning
  // connected to your past life and have a memory attached to it" ("i'll write that later"). At
  // most `most`, each as likely; the chance one of them is touched is Claude's.
  // His stained shirt, the touched one written so far, and the rope are always there as well
  // (December 3: "let's make sure there's a rope and that shirt in the closet").
  wardrobe: { most: 2 },

  // The torch (December 3: "[half-gone/almost used up]"). Claude's, provisional: lit, it
  // burns for this many turns in all; it reads half-gone with half of them left, almost used
  // up with `low` of them left, and at the end it goes out and can't be lit again.
  torch: { burns: 400, low: 0.15 },

  // The rope: tied to something, you can be this many squares from it, at most, holding its end.
  // Three: from the bed it just reaches beside the hole, and not across the room.
  // `yards` is its length as its page says it (December 3: "rope - x yards"): Claude's number,
  // two yards to a square.
  rope: { length: 3, yards: 6 },

  // A push or a pull spends this much energy, and with less than that left you can't (December
  // 3: "with effort").
  shove: 2,
};
