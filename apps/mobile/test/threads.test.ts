import { test } from 'node:test';
import assert from 'node:assert/strict';
import { threadsFor } from '../src/threads.ts';

const ghz = (...g: number[]): number[] => g.map((x) => Math.round(x * 1e6));

test('iPhones: one thread per performance core the system reports (2 on every iPhone so far)', () => {
  // iPhone SE (3rd gen) / iPhone 18 Pro: 2 fast + 4 efficiency cores.
  assert.deepEqual(threadsFor('ios', { total: 6, performance: 2, maxFreqsKHz: [] }), { threads: 2, from: 'performance-cores' });
  // An iPad with an M chip: 4 performance cores of 8.
  assert.deepEqual(threadsFor('ios', { total: 8, performance: 4, maxFreqsKHz: [] }), { threads: 4, from: 'performance-cores' });
});

test('iPhones that cannot be read keep 2, never the 8 that took 6 minutes', () => {
  assert.deepEqual(threadsFor('ios'), { threads: 2, from: 'fallback' });
  assert.deepEqual(threadsFor('ios', null), { threads: 2, from: 'fallback' });
  assert.deepEqual(threadsFor('ios', { total: 6, performance: null, maxFreqsKHz: [] }), { threads: 2, from: 'fallback' });
  assert.deepEqual(threadsFor('ios', { total: 6, performance: 0, maxFreqsKHz: [] }), { threads: 2, from: 'fallback' });
});

test('Android: cores at half the top speed or more count as fast', () => {
  // Snapdragon 8s Gen 4 (Nothing Phone (3)): 1 + 3 + 2 + 2 cores, slowest at 63% of the top: all 8.
  assert.deepEqual(threadsFor('android', { total: 8, performance: null, maxFreqsKHz: ghz(2.02, 2.02, 2.8, 2.8, 3.0, 3.0, 3.0, 3.21) }), { threads: 8, from: 'core-speeds' });
  // A phone whose little cores run under half the big cores' speed: only the 4 big ones.
  assert.deepEqual(threadsFor('android', { total: 8, performance: null, maxFreqsKHz: ghz(1.0, 1.0, 1.0, 1.0, 2.4, 2.4, 2.4, 2.4) }), { threads: 4, from: 'core-speeds' });
  // A 4-core phone with equal cores: 4.
  assert.deepEqual(threadsFor('android', { total: 4, performance: null, maxFreqsKHz: ghz(1.8, 1.8, 1.8, 1.8) }), { threads: 4, from: 'core-speeds' });
});

test('Android never goes past 8 threads or the cores the system reports', () => {
  // A 10-core phone with equal cores: 8, the most measured on a phone.
  assert.equal(threadsFor('android', { total: 10, performance: null, maxFreqsKHz: ghz(2, 2, 2, 2, 2, 2, 2, 2, 2, 2) }).threads, 8);
  // Speeds read for 8 cores but only 6 online: 6.
  assert.equal(threadsFor('android', { total: 6, performance: null, maxFreqsKHz: ghz(2, 2, 2, 2, 2, 2, 2, 2) }).threads, 6);
});

test('Android that cannot be read keeps 8, as before detection (llama.rn caps it at the core count)', () => {
  assert.deepEqual(threadsFor('android'), { threads: 8, from: 'fallback' });
  assert.deepEqual(threadsFor('android', { total: 8, performance: null, maxFreqsKHz: [] }), { threads: 8, from: 'fallback' });
});
