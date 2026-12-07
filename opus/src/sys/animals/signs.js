// The signs animals leave where they live (part 03 rule 23): a molehill, a hare's form, a warren's
// mouths, an urchin's hoard, a beaver's dam, a ring of dead ground. Each is a record on its square
// (`rs(room).signs`: { kind, x, y, by }), made where the animal is placed; it reads on the observe
// line before the animal is seen ("molehill, dirt") and is given to the view as an `over` glyph, a
// character in its animal's colour (part 03: "drawn as a character").

import { KINDS, on } from '../../core/hooks.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { readout, one, groundWord } from '../../core/observe.js';
import { rs } from './state.js';

// How each sign is drawn: a character of the font, in the colour of the kind that leaves it.
export const SIGN_CHAR = { molehill: '^', form: '"', warren: 'o', hoard: '*', dam: '=', deadGround: '.' };

export const signsIn = (room) => room?.sys?.animals?.signs ?? [];
export const signAt = (room, x, y) => signsIn(room).find((s) => s.x === x && s.y === y) ?? null;

// A sign on (x, y) of a room, left by an animal of `kind`: once to a square.
export function leaveSign(room, kind, by, x, y) {
  if (signAt(room, x, y)) return null;
  const s = { kind, x, y, by };
  rs(room).signs.push(s);
  return s;
}

on('readout', (g, room, i) => {
  const { size } = terrainGrid(room.t);
  const s = signAt(room, i % size, Math.floor(i / size));
  if (!s) return null;
  return one(`sign.${s.kind}`, readout(`readout.sign.${s.kind}`, [TEXT.animals.sign[s.kind] ?? s.kind, groundWord(room, i)]));
});

on('cell', (g, room, i, cell) => {
  if (!room.sys?.animals?.signs?.length || cell.state === 'unknown') return;
  const { size } = terrainGrid(room.t);
  const s = signAt(room, i % size, Math.floor(i / size));
  if (!s) return;
  // shown where its animal is not: one standing on it is drawn alone, never over a letter (the
  // wave B creatures merge)
  if ((room.animals ?? []).some((a) => a.x === s.x && a.y === s.y && !a.sys?.animals?.below)) return;
  // and hidden under a thing lying on it (`hides`: review fixes, a snare over a warren)
  (cell.over ??= []).push({ char: SIGN_CHAR[s.kind] ?? '.', color: KINDS.creatures[s.by]?.color ?? 'dim-white', hides: true });
});
