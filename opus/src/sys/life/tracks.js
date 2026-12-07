// Tracks (part 05 rules 33 to 35): one short record at each passage, its last three passers: who
// (a kind of animal, or you), when (on the level's own count of turns), and whether it was bleeding.
// Nothing is drawn on the floor. Things that fly, swim or crawl leave none, and a passage into a room
// of water keeps none: wading breaks a trail. Ages: fresh to 50 turns, recent to a day, old to four
// days, then gone; half as long on tile, twice as long when bloody. On a level you are not on they
// keep the ages they had (it is frozen).
//
// Holding on a passage says its freshest track in the plain form: "toad tracks, fresh, dirt"; with
// perception too low, or the track old, only "tracks, old, dirt"; "bloody tracks, fresh, dirt". A
// hunter that has lost its prey follows the freshest track of it (wave B creatures: `tracksAt`,
// `freshestTrack`).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { on } from '../../core/hooks.js';
import { DIRS, ringSide } from '../../core/world.js';
import { readout, one, groundWord } from '../../core/observe.js';
import { animalsOf, movesOf } from '../animals/api.js';
import { statOf } from '../body/api.js';
import { job, timeOf } from './clock.js';

const T = () => CONFIG.life.tracks;
const NO_TRACKS = new Set(['flies', 'swims', 'crawls']);

// The tracks at a passage, newest first: [{ who, at, bloody }]; who is a kind, or 'you'.
export const tracksAt = (pass) => pass?.sys?.life?.tracks ?? [];

// Water keeps no track: a passage flooded, or into a room standing in water.
const wet = (level, pass) => pass.kind === 'flooded' || [pass.a, pass.b].some((p) => (level.places[p]?.water?.level ?? 0) > 0);

// Someone went through a passage now.
export function leaveTrack(g, level, pass, who, bloody = false) {
  if (!pass || wet(level, pass)) return;
  pass.sys ??= {};
  const L = (pass.sys.life ??= { tracks: [] });
  L.tracks.unshift({ who, at: timeOf(level), bloody: !!bloody });
  L.tracks.length = Math.min(L.tracks.length, T().keep);
}

// How old a track is: 'fresh', 'recent', 'old', or null once gone.
export function ageOf(g, level, pass, track) {
  const tile = [pass.a, pass.b].some((p) => level.places[p]?.style === 'tiled');
  const k = (tile ? 0.5 : 1) * (track.bloody ? 2 : 1);
  const age = timeOf(level) - track.at;
  if (age < T().fresh * k) return 'fresh';
  if (age < T().recent * k) return 'recent';
  if (age < T().old * k) return 'old';
  return null;
}

// The freshest track of `who` (a kind, or 'you') at the passages of a room: { dir, track, age } or
// null. For a hunter that has lost sight of its prey.
export function freshestTrack(g, level, room, who) {
  let best = null;
  for (const dir of DIRS) {
    const pass = room.pass?.[dir];
    for (const track of tracksAt(pass)) {
      if (track.who !== who || !ageOf(g, level, pass, track)) continue;
      if (!best || track.at > best.track.at) best = { dir, track, age: ageOf(g, level, pass, track) };
    }
  }
  return best;
}

// Are you bleeding (the body's condition, once it has one)?
const bleeding = (g) => !!g.body?.conditions?.bleeding;

// You come through a passage.
on('enterRoom', (g, room, from) => {
  leaveTrack(g, g.level, room.pass?.[from], 'you', bleeding(g));
});

// An animal that went through a passage since the last turn: its track, from where it was.
job('tracks', (g, level) => {
  for (const a of animalsOf(level)) {
    const L = (a.sys.life ??= {});
    const was = L.lastRoom;
    L.lastRoom = a.room;
    if (was == null || was === a.room || movesOf(a).every((m) => NO_TRACKS.has(m))) continue;
    const room = level.places[was];
    const dir = DIRS.find((d) => room?.nb?.[d] === a.room);
    if (dir) leaveTrack(g, level, room.pass[dir], a.kind, !!a.body?.conditions?.bleeding);
  }
}, { order: -50 });

// Holding on a passage square: its freshest track, if it has one that is not gone.
on('readout', (g, room, i) => {
  const { size } = terrainGrid(room.t);
  const side = ringSide(i % size, Math.floor(i / size));
  const pass = side ? room.pass?.[side] : null;
  if (!pass) return null;
  const track = tracksAt(pass).find((t) => ageOf(g, g.level, pass, t));
  if (!track) return null;
  const W = TEXT.life.tracks;
  const age = ageOf(g, g.level, pass, track);
  const keen = (statOf(g, g, 'perception') ?? 10) >= T().read && age !== 'old';
  const name = track.who === 'you' ? W.yours : TEXT.animals.name[track.who] ? W.of(TEXT.animals.name[track.who]) : W.word;
  const word = keen ? name : W.word;
  return one(`tracks.${side}`, readout(`readout.tracks.${track.who}.${age}`, [track.bloody ? W.bloody(word) : word, W.age[age], groundWord(room, i)]));
});
