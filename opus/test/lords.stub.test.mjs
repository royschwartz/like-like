// The lords system: a stub until wave B builds it (ARCHITECTURE.md 8, F1 step 9).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import * as api from '../src/sys/lords/api.js';

test('the lords system is there, with its text and its numbers, and nothing yet', () => {
  assert.equal(api.ready, true);
  assert.deepEqual(TEXT.lords, {});
  assert.deepEqual(CONFIG.lords, {});
});
