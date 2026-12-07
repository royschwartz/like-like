// The balance bot (test/balance.bot.mjs): a player that plays the real game through act() alone.
//
// The short test runs it a few hundred actions on one seed: it must play without throwing, never
// leave a page it cannot answer, and keep the game's own record straight (a smoke test of the bot,
// so a change to the game that breaks how a player gets about shows here).
//
// The long test plays many games, careful and reckless, and holds the game to the pressures the
// polish round tuned it to (NOTES.md, "Polish: balance"). It is skipped unless BALANCE is set:
//   BALANCE=60 node --test opus/test/balance.test.mjs
// (60 games of each; about four minutes on one core. The scratchpad's batch.mjs runs hundreds in
// parallel.)

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play } from './balance.bot.mjs';

test('the balance bot plays a game through act() without getting stuck', () => {
  const r = play(7, { careful: true, maxActions: 400 });
  assert.ok(r.actions >= 300, 'it acts');
  assert.ok(r.turns > 100, 'turns pass');
  assert.equal(r.pagesForced, 0, 'every page it met it could answer');
  assert.deepEqual(Object.keys(r.unknownPages), [], 'no page it did not know');
  assert.ok(r.maxDepth >= 1, 'it leaves the chamber');
});

const N = Number(process.env.BALANCE ?? 0);

test('balance: hard but fair, by bots', { skip: !N && 'set BALANCE=<games> to run' }, () => {
  const careful = [];
  const reckless = [];
  for (let seed = 1; seed <= N; seed++) {
    careful.push(play(seed, { careful: true, maxActions: 60000, maxTurns: 40000 }));
    reckless.push(play(seed, { careful: false, maxActions: 60000, maxTurns: 40000 }));
  }
  const share = (rs, f) => rs.filter(f).length / rs.length;
  const reached = (rs, d) => share(rs, (r) => r.maxDepth >= d);
  // no game ends in a crash or a stall: every one is lost, won or ran out of time
  for (const r of [...careful, ...reckless]) assert.ok(['won', 'lost', 'timeout'].includes(r.outcome), `seed ${r.seed}: ${r.outcome}`);
  // the careful bot gets through the middle of the dungeon nearly always
  assert.ok(reached(careful, 7) >= 0.85, `careful reach level 7: ${reached(careful, 7)}`);
  // the two walls measured in the polish round (NOTES.md): level 7's beast of the face and the
  // starving deep. Neither may close: most careful games pass 7, some pass 8, and every level up
  // to the domain is reached by some careful game
  assert.ok(reached(careful, 8) >= 0.5, `careful reach level 8: ${reached(careful, 8)}`);
  assert.ok(reached(careful, 9) >= 0.1, `careful reach level 9: ${reached(careful, 9)}`);
  for (let d = 2; d <= 11; d++) assert.ok(reached(careful, d) > 0, `careful reach level ${d}`);
  // reckless play gets no farther than careful play, on the mean, and wins no more often (it dies
  // sooner: the careful bot lives longer and so dies more often in all, in the deep's chains)
  const depth = (rs) => rs.reduce((n, r) => n + r.maxDepth, 0) / rs.length;
  assert.ok(depth(careful) >= depth(reckless), `careful ${depth(careful)} deeper than reckless ${depth(reckless)}`);
  assert.ok(share(reckless, (r) => r.outcome === 'won') <= share(careful, (r) => r.outcome === 'won'), 'reckless wins no more often');
  // love on reaching the lords' levels sits near the plan (part 08: 45 to 50 at level 11)
  const love = careful.map((r) => r.levels[11]?.loveIn).filter((x) => x != null);
  if (love.length >= 3) {
    const mid = love.sort((a, b) => a - b)[Math.floor(love.length / 2)];
    assert.ok(mid >= 30 && mid <= 80, `love at level 11: ${mid}`);
  }
});
