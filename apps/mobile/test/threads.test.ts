import { test } from 'node:test';
import assert from 'node:assert/strict';
import { threadsFor } from '../src/threads.ts';

test('iPhones get their 2 fast cores, not 8 threads on 6 cores (#290)', () => {
  assert.equal(threadsFor('ios'), 2);
});

test('Android keeps 8: llama.rn caps it at the core count and pins the fast cores', () => {
  assert.equal(threadsFor('android'), 8);
});
