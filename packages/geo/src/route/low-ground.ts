/**
 * Is this spot low ground: well below the land around it? (B-KR2, "patchy")
 *
 * A coverage cell is ~5 km². Carriers claiming most of it says little about
 * a campsite in the valley inside it: the ridge above has bars, the valley
 * floor often has none. Graded on California trailheads, passes, peaks and
 * backcountry camps the map called covered, a spot 80 m or more below the
 * average ground on a 2 km ring had signal evidence far less often (in the
 * tuning set, 31 of 39 such spots showed none against 57 of 193 elsewhere),
 * and flagging them lifted the map's agreement with real signal from 62% to
 * 71% on spots held out from the tuning.
 *
 * Terrain only, no towers: the phone has no tower list, and a rule built on
 * the same sight lines it was graded with would grade itself. Heights come
 * from the contour archive the route planner reads (40 m lines, z12).
 */
import { tilesCovering, lonLatToWorld, metersPerUnit } from './tiles.ts';
import { decodeTile } from './mvt.ts';
import { buildGrid, heightAt, type TileFeatures } from './terrain.ts';
import type { TileReader } from './plan.ts';

/** Radius of the ring the spot is compared with. */
export const LOW_GROUND_RADIUS_M = 2000;
/** How far below the ring's average ground counts as low. */
export const LOW_GROUND_M = 80;
const RING_POINTS = 16;
const CELL_M = 60;

export interface LowGround {
  /** Metres the spot sits below the ring's average ground (negative: above it). */
  readonly belowMeters: number;
  readonly low: boolean;
}

/**
 * Null when there are no contours for the area: no height, no claim.
 */
export async function lowGround(contours: TileReader, lon: number, lat: number, zoom = 12): Promise<LowGround | null> {
  const [x, y] = lonLatToWorld(lon, lat);
  const mPerUnit = metersPerUnit(lat);
  const r = LOW_GROUND_RADIUS_M / mPerUnit;
  const margin = r + 2 * CELL_M / mPerUnit;
  const box = { minX: x - margin, minY: y - margin, maxX: x + margin, maxY: y + margin };
  const features: TileFeatures[] = [];
  await Promise.all(tilesCovering(zoom, box.minX, box.minY, box.maxX, box.maxY).map(async (tile) => {
    const bytes = await contours(tile.z, tile.x, tile.y);
    if (bytes === null) return;
    const layer = decodeTile(bytes, ['contours']).get('contours');
    if (layer !== undefined) features.push({ tile, extent: layer.extent, layer: 'contours', features: layer.features });
  }));
  if (features.length === 0) return null;
  const grid = buildGrid({ box, cell: CELL_M / mPerUnit, basemap: [], contours: features });
  if (!grid.hasElevation) return null;
  let sum = 0;
  for (let i = 0; i < RING_POINTS; i++) {
    const a = (2 * Math.PI * i) / RING_POINTS;
    sum += heightAt(grid, x + r * Math.cos(a), y + r * Math.sin(a));
  }
  const belowMeters = Math.round(sum / RING_POINTS - heightAt(grid, x, y));
  return { belowMeters, low: belowMeters >= LOW_GROUND_M };
}
