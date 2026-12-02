import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSpots, type TrackPoint } from '../src/route/check-spots.ts';

/** A straight walk north, one point every 100 m, heights from `h(metres)`. */
function track(totalM: number, h: ((m: number) => number) | null): TrackPoint[] {
  const out: TrackPoint[] = [];
  for (let m = 0; m <= totalM; m += 100) out.push({ lon: -119.5, lat: 37.8 + m / 111_000, meters: m, height: h === null ? null : h(m) });
  return out;
}
const at = (spots: ReturnType<typeof checkSpots>) => spots.map((s) => `${s.kind}@${s.meters}`);

test('flat or heightless routes get a check every 2 km, not at the start or the pin', () => {
  assert.deepEqual(at(checkSpots(track(5000, null))), ['interval@2000', 'interval@4000']);
  // 2 km is within 300 m of a 2.1 km route's end: the pin is the check there.
  assert.deepEqual(at(checkSpots(track(2100, () => 500))), []);
});

test('a hill top is a check spot; bumps under 30 m are not', () => {
  const hill = (m: number) => 1000 + 100 * Math.max(0, 1 - Math.abs(m - 1500) / 1000);
  assert.deepEqual(at(checkSpots(track(3000, hill))), ['high@1500', 'interval@2000']);
  const bumps = (m: number) => 1000 + 12 * Math.sin(m / 300); // 24 m from trough to top
  assert.deepEqual(at(checkSpots(track(3000, bumps))), ['interval@2000']);
});

test('a high point wins over a 2 km spot next to it', () => {
  const hill = (m: number) => 1000 + 80 * Math.max(0, 1 - Math.abs(m - 2100) / 800);
  assert.deepEqual(at(checkSpots(track(5000, hill))), ['high@2100', 'interval@4000']);
});

test('a route climbing to the pin adds no spot at the top: the pin is the check', () => {
  assert.deepEqual(at(checkSpots(track(1800, (m) => 1000 + m / 10))), []);
});

test('two tops in a row are both kept', () => {
  const twin = (m: number) => 1000 + 60 * Math.max(0, 1 - Math.abs(m - 1000) / 400) + 60 * Math.max(0, 1 - Math.abs(m - 3000) / 400);
  assert.deepEqual(at(checkSpots(track(3800, twin))), ['high@1000', 'interval@2000', 'high@3000']);
});
