/**
 * Where to stop and check your bars on the way to signal (#297).
 *
 * Signal often shows up before the pin: with the stricter coverage map (#296),
 * a simulated hiker who checked at the high points of the route and every 2 km
 * found signal on 16 of 24 walks, against 8 of 24 checking only at the end, and
 * within 12 km from 5 of 8 dead-zone starts instead of 2. High points alone did
 * as well as checking every kilometre, with a third of the stops.
 *
 * A high point is a top the route climbs at least `CHECK_RISE_M` to and then
 * drops at least that much from (or ends on). Spots closer than `CHECK_GAP_M`
 * to the start, the end (the pin is its own check) or a spot already kept are
 * dropped; a high point wins over an interval spot.
 */

/** A point along the route, with its distance from the start and its height. */
export interface TrackPoint {
  readonly lon: number;
  readonly lat: number;
  /** Metres from the start along the route. */
  readonly meters: number;
  /** Metres above sea level, or null where the route has no height. */
  readonly height: number | null;
}

export interface CheckSpot {
  readonly lon: number;
  readonly lat: number;
  /** Metres from the start along the route. */
  readonly meters: number;
  readonly kind: 'high' | 'interval';
}

export const CHECK_RISE_M = 30;
export const CHECK_EVERY_M = 2000;
export const CHECK_GAP_M = 300;

/** Indices of the route's tops: climbed to by CHECK_RISE_M, then left by as much (or the end). */
function highPoints(track: readonly TrackPoint[]): number[] {
  const out: number[] = [];
  let low = Infinity;
  let top = -1;
  for (let i = 0; i < track.length; i++) {
    const h = track[i]!.height;
    if (h === null) continue;
    if (top < 0) {
      if (h - low >= CHECK_RISE_M) top = i;
      low = Math.min(low, h);
    } else if (h > track[top]!.height!) {
      top = i;
    } else if (track[top]!.height! - h >= CHECK_RISE_M) {
      out.push(top);
      top = -1;
      low = h;
    }
  }
  if (top >= 0) out.push(top);
  return out;
}

export function checkSpots(track: readonly TrackPoint[]): CheckSpot[] {
  if (track.length < 2) return [];
  const total = track[track.length - 1]!.meters;
  const candidates: CheckSpot[] = highPoints(track).map((i) => ({ ...pick(track[i]!), kind: 'high' as const }));
  for (let at = CHECK_EVERY_M, i = 0; at < total; at += CHECK_EVERY_M) {
    while (i < track.length - 1 && track[i]!.meters < at) i++;
    candidates.push({ ...pick(track[i]!), kind: 'interval' });
  }
  // High points first, so an interval spot next to one is the one dropped.
  candidates.sort((a, b) => (a.kind === b.kind ? a.meters - b.meters : a.kind === 'high' ? -1 : 1));
  const kept: CheckSpot[] = [];
  for (const c of candidates) {
    if (c.meters < CHECK_GAP_M || total - c.meters < CHECK_GAP_M) continue;
    if (kept.some((k) => Math.abs(k.meters - c.meters) < CHECK_GAP_M)) continue;
    kept.push(c);
  }
  return kept.sort((a, b) => a.meters - b.meters);
}

const pick = (p: TrackPoint): Omit<CheckSpot, 'kind'> => ({ lon: p.lon, lat: p.lat, meters: p.meters });
