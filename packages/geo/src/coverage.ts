/**
 * B-KR3 — where to walk for signal, offline.
 *
 * `docs/beta-service-coverage.md` settled the data question: FCC Broadband Data
 * Collection publishes mobile coverage on the H3 grid at resolution 9, and
 * truncating those cells to **resolution 7** matches B-KR3's ±1 km rubric
 * almost exactly (~1.2 km edge) while costing 49x fewer cells. California lands
 * well under 100 KB.
 *
 * Everything here is arithmetic over integers and runs with no network, which
 * is the entire point of the product. h3-js is pure JavaScript with zero
 * dependencies — chosen deliberately after the onnxruntime autolinking bug cost
 * this project several days (`docs/results-m3.md`).
 */
import { cellToChildPos, cellToChildren, cellToParent, gridDisk, greatCircleDistance, cellToLatLng, UNITS } from 'h3-js';
import type { CoveragePack } from './coverage-codec.ts';

/** H3 resolution B-KR3 stores and searches at. ~5.16 km², ~1.2 km edge. */
export const COVERAGE_RES = 7;

/**
 * A set of res-7 cell ids with reported coverage: one carrier's, or every
 * carrier's together (`anyCarrier`). Packs keep carriers apart
 * (`CoveragePack`); the search works on whichever set the question is about.
 */
export type CoverageIndex = ReadonlySet<string>;

/**
 * How many of a res-7 cell's 49 res-9 children carriers must claim before the
 * cell counts as covered: most of them (#296).
 *
 * Counting a cell covered when *any* child was claimed called 96% of California
 * covered where the carriers' own res-9 claims add up to 86%, and the extra
 * ground was mostly dead (a tower in sight at 14% of those points against 60%
 * where carriers claim). It sent people walking for signal to the thin edge of
 * a carrier's model. A majority keeps 99.88% of the places phones measured
 * signal (Ookla, a year of tests) while giving dead zones back to the map.
 */
export const COVERAGE_MIN_CHILDREN = 25;

/**
 * Collapse source cells to the storage resolution.
 *
 * The FCC publishes res 9. Truncation is exact in H3 (a child has exactly one
 * parent), so this is aggregation, not resampling. A res-7 cell is kept when
 * at least `minChildren` distinct res-9 children under it are claimed. The
 * source is still carriers' own propagation models, which is why callers must
 * present this as "carriers report coverage here", never as "you will have
 * signal here".
 */
export function toCoverageIndex(
  sourceCells: Iterable<string>,
  minChildren = COVERAGE_MIN_CHILDREN,
): CoverageIndex {
  const kids = new Map<string, Set<number>>();
  for (const c of sourceCells) {
    const p = cellToParent(c, COVERAGE_RES);
    let s = kids.get(p);
    if (s === undefined) kids.set(p, s = new Set());
    s.add(cellToChildPos(c, COVERAGE_RES));
  }
  const out = new Set<string>();
  for (const [p, s] of kids) if (s.size >= minChildren) out.add(p);
  return out;
}

/** Res-9 children per res-7 cell. */
const CHILDREN = 49;

/**
 * Whether `claimed` res-9 children make most of a res-7 cell: of the whole
 * cell, or, given `inArea`, of the part of it inside the area.
 *
 * A state's FCC files only describe the state, so a cell cut by a state line
 * or a coast can never have 25 of 49 children claimed there, even where every
 * carrier covers all of the land (Washington DC lost 15 of its 49 cells, all
 * on its edge). Counting only children whose centres fall inside the state's
 * outline measures "most of it" against the ground that could be claimed.
 * The outline is low-resolution, so claims outside it still count, and the
 * count is never below the claims.
 */
export function mostlyClaimed(
  parent: string,
  claimed: number,
  inArea?: (latitude: number, longitude: number) => boolean,
  minChildren = COVERAGE_MIN_CHILDREN,
): boolean {
  if (claimed >= minChildren) return true;
  if (inArea === undefined || claimed === 0) return false;
  let inside = 0;
  for (const c of cellToChildren(parent, 9)) {
    const [lat, lng] = cellToLatLng(c);
    if (inArea(lat, lng)) inside++;
  }
  return claimed * CHILDREN >= minChildren * Math.max(inside, claimed);
}

export interface NearestCoverage {
  /** Rings walked. Zero means the origin cell itself is covered. */
  readonly rings: number;
  /** Straight-line metres to the nearest covered cell's centre. */
  readonly meters: number;
  /** Compass bearing to walk, degrees from true north. */
  readonly bearing: number;
  /** The covered cell found. */
  readonly cell: string;
  /** Every covered cell within the rings searched, for shading the map. */
  readonly covered: readonly string[];
}

/** Degrees from true north, origin to target. */
function bearingBetween(from: [number, number], to: [number, number]): number {
  const toRad = (d: number): number => (d * Math.PI) / 180;
  const [lat1, lon1] = [toRad(from[0]), toRad(from[1])];
  const [lat2, lon2] = [toRad(to[0]), toRad(to[1])];
  const dLon = lon2 - lon1;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/**
 * Breadth-first walk outward until a covered cell appears.
 *
 * `gridDisk(origin, k)` is a primitive in H3, so this needs no routing engine,
 * no road network and no network access — it is a search over a few thousand
 * integers. Each ring step is roughly 1.2 km, so `k` is itself a distance
 * estimate.
 *
 * Returns null when nothing is found inside `maxRings`, which is the honest
 * answer: "no reported coverage within N km" beats inventing a direction.
 */
export function nearestCoverage(
  originCell: string,
  index: CoverageIndex,
  maxRings = 25,
): NearestCoverage | null {
  const origin = cellToLatLng(originCell) as [number, number];
  const covered = new Set<string>();
  let found: { cell: string; meters: number; rings: number } | null = null;

  for (let k = 0; k <= maxRings; k++) {
    for (const cell of gridDisk(originCell, k)) {
      if (!index.has(cell) || covered.has(cell)) continue;
      covered.add(cell);
      if (found !== null) continue;
      const m = greatCircleDistance(origin, cellToLatLng(cell) as [number, number], UNITS.m);
      found = { cell, meters: m, rings: k };
    }
    // One extra ring past the hit, so the map has context around the answer
    // rather than a single lonely hexagon at the edge of the search.
    if (found !== null && k >= found.rings + 1) break;
  }
  if (found === null) return null;
  return {
    rings: found.rings,
    meters: found.meters,
    bearing: bearingBetween(origin, cellToLatLng(found.cell) as [number, number]),
    cell: found.cell,
    covered: [...covered],
  };
}

/**
 * What the map says about one cell, for one carrier (issue #58).
 *
 * - `no-service`: no carrier reports coverage. The only place Fred warns that
 *   even 911 may not connect: an emergency call uses any carrier's tower.
 * - `carrier-gap`: your carrier reports nothing, another carrier does. Your
 *   own calls and texts likely fail; 911 may still connect.
 * - `covered`: assumed to have signal, and drawn as nothing.
 *
 * All three are about *reported* coverage: FCC filings are carriers' own
 * propagation models, optimistic in the canyons and timber Fred is for.
 */
export type Zone = 'covered' | 'carrier-gap' | 'no-service';

const unions = new WeakMap<CoveragePack, CoverageIndex>();

/** Every carrier's cells together: where anyone at all reports coverage. */
export function anyCarrier(pack: CoveragePack): CoverageIndex {
  let u = unions.get(pack);
  if (u === undefined) {
    const all = new Set<string>();
    for (const c of pack.carriers) for (const cell of c.cells) all.add(cell);
    unions.set(pack, all);
    u = all;
  }
  return u;
}

/**
 * The carrier's own footprint, or null when the pack has none for it: an
 * unknown carrier, or one that files nothing in this state and roams there.
 * Null means no carrier-gap claim can be made, not that there is no signal.
 */
export function carrierCells(pack: CoveragePack, carrierId: string | null): CoverageIndex | null {
  if (carrierId === null) return null;
  return pack.carriers.find((c) => c.id === carrierId)?.cells ?? null;
}

export function zoneOf(cell: string, pack: CoveragePack, carrierId: string | null): Zone {
  if (!anyCarrier(pack).has(cell)) return 'no-service';
  const mine = carrierCells(pack, carrierId);
  return mine === null || mine.has(cell) ? 'covered' : 'carrier-gap';
}

export interface ZonesNear {
  readonly carrierGap: readonly string[];
  readonly noService: readonly string[];
}

/**
 * The warning cells within `rings` of the origin (25 rings is ~30 km).
 *
 * `inArea` bounds the claim: a state's pack only knows cells inside that
 * state, so outside it (the sea, the next state) absence is not evidence.
 * It receives a cell centre as latitude, longitude.
 */
export function zonesNear(
  originCell: string,
  pack: CoveragePack,
  carrierId: string | null,
  inArea: (latitude: number, longitude: number) => boolean,
  rings = 25,
): ZonesNear {
  const carrierGap: string[] = [];
  const noService: string[] = [];
  for (const cell of gridDisk(originCell, rings)) {
    const zone = zoneOf(cell, pack, carrierId);
    if (zone === 'covered') continue;
    const [lat, lng] = cellToLatLng(cell);
    if (!inArea(lat, lng)) continue;
    (zone === 'no-service' ? noService : carrierGap).push(cell);
  }
  return { carrierGap, noService };
}

/** "north-east", for an instruction a person can act on without a compass rose. */
export function describeBearing(deg: number): string {
  const names = ['north', 'north-east', 'east', 'south-east',
    'south', 'south-west', 'west', 'north-west'];
  return names[Math.round(((deg % 360) + 360) % 360 / 45) % 8]!;
}
