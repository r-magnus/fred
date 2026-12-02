/**
 * Offline walking routes from the state map archives (#223). Imported as
 * '@fred/geo/route', not re-exported from the package root, so the app only
 * bundles it where the map uses it.
 */
export { planRoute } from './plan.ts';
export type {
  LonLat, PlanFailure, PlanOptions, PlanResult, PlanStats, Route, RouteNote, RouteSources, RouteStretch, TileReader,
} from './plan.ts';
export { lonLatToWorld, worldToLonLat, metersPerUnit } from './tiles.ts';
export { checkSpots, CHECK_EVERY_M, CHECK_GAP_M, CHECK_RISE_M } from './check-spots.ts';
export type { CheckSpot, TrackPoint } from './check-spots.ts';
export { lowGround, LOW_GROUND_M, LOW_GROUND_RADIUS_M } from './low-ground.ts';
export type { LowGround } from './low-ground.ts';
