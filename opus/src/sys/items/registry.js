// The items system's own small registries, which its modules fill from their own files: the
// choices on an item's page, the lines a thing adds to its page, the words in its brackets, how far
// it has burned or been eaten. Kept apart in a module with no imports, so that any module may fill
// them while the others are still loading (the system's imports go round in a circle through body).

// Each module's choices on an item's page: fn(g, e, it) => [choice], by `order`, before throw and
// drop.
export const ITEM_CHOICES = [];
export function addItemChoices(order, fn) {
  ITEM_CHOICES.push({ order, fn });
  ITEM_CHOICES.sort((a, b) => a.order - b.order);
}

// One more line of a thing's own on its page, after what it is (rule 6): fn(it) => [{ text, color }].
export const MORE_LINES = [];
export function addMoreLines(fn) {
  MORE_LINES.push(fn);
}

// What else is said of a thing in its brackets (lit, dead, stale): fn(it) => word or null.
export const STATE_WORDS = [];
export function addStateWords(fn) {
  STATE_WORDS.push(fn);
}

// A word before a thing's name on the ground, after broken (another system's: life's rotten and
// spoiled, rule 55): fn(it) => word or null; the first. Wave A merge.
export const GROUND_WORDS = [];
export function addGroundWord(fn) {
  GROUND_WORDS.push(fn);
}

// How far a thing has burned or been eaten, after what it is: fn(it) => words or null; the first.
export const BURN_WORDS = [];
export function addBurnWord(fn) {
  BURN_WORDS.push(fn);
}

// Starting a throw (throw.js), for the item page's choice.
export const STARTS = { throw: () => {} };
