// The matter system's state: its own fields under `sys.matter` of what they belong to (ARCHITECTURE
// 3): the game's record and pending things, a room's plants, puddles and tainted water, a body's
// faces at work.

// The game: { known: { colours, things }, latest: [line], pending: [{ at, ... }] }.
export function ms(g) {
  g.sys ??= {};
  return (g.sys.matter ??= { known: { colours: {}, things: {} }, latest: [], pending: [] });
}
// A room: { plants: [{ key, x, y, ... }], puddles: [{ x, y, color, strength, until }], water: { color,
// strength, until, every }, airs: { [gasKey]: strength }, scent }.
export function mr(room) {
  room.sys ??= {};
  return (room.sys.matter ??= { plants: [], puddles: [], water: null, airs: {} });
}
// A body's faces at work: [{ color, face: 'good' | 'bad', key, until, weight, source }].
export function facesOf(g, who) {
  if (who === g) return (ms(g).faces ??= []);
  who.sys ??= {};
  return ((who.sys.matter ??= {}).faces ??= []);
}
export const SIZE = 7;
export const idx = (x, y) => y * SIZE + x;
export const xy = (i) => [i % SIZE, Math.floor(i / SIZE)];
