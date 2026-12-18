import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { lowGround, LOW_GROUND_M, type TileReader } from '../src/route/index.ts';

const dir = path.join(import.meta.dirname, 'fixtures', 'route', 'half-dome');
const meta = JSON.parse(fs.readFileSync(path.join(dir, 'route.json'), 'utf8'));
const contours: TileReader = async (z, x, y) => {
  const f = path.join(dir, 'contours', `${z}-${x}-${y}.mvt.gz`);
  return fs.existsSync(f) ? new Uint8Array(zlib.gunzipSync(fs.readFileSync(f))) : null;
};

test('a valley floor is low ground; a summit is not', async () => {
  assert.equal(LOW_GROUND_M, 80);
  // Happy Isles, on the floor of Yosemite Valley, ~1230 m under walls to 2000 m+.
  const floor = await lowGround(contours, meta.from.lon, meta.from.lat);
  assert.ok(floor !== null && floor.low && floor.belowMeters > 300, JSON.stringify(floor));
  // Half Dome's top stands far above everything 2 km around it.
  const top = await lowGround(contours, meta.to.lon, meta.to.lat);
  assert.ok(top !== null && !top.low && top.belowMeters < -300, JSON.stringify(top));
});

test('no contours, no claim', async () => {
  assert.equal(await lowGround(async () => null, meta.from.lon, meta.from.lat), null);
});
