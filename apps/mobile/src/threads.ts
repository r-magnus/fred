/**
 * How many CPU threads the model gets (#290).
 *
 * llama.cpp splits every step of the model across its threads, then waits
 * for all of them, and the waiting threads spin rather than sleep. Give it
 * more threads than the phone has cores and some thread is always off its
 * core while the rest wait for it: writing slows 20-60x. On a 6-core desktop
 * stand-in, Fred's model wrote 6.1 tokens/s at 6 threads and 0.3 at 8
 * (reports/Fred on slower phones.md). An iPhone SE (3rd gen) tester waited
 * about 6 minutes for one answer at 8 threads. Slow cores also hold the fast
 * ones back, so the rule is one thread per fast core, read from the phone
 * (modules/fred-cores):
 *
 * - iOS: the system's own performance-core count (what llama.cpp itself reads
 *   on Apple devices). 2 on every iPhone so far, including the iPhone 18 Pro
 *   (A20 Pro: 2 fast + 4 efficiency cores); an iPad with an M chip reports more.
 * - Android: there is no such count, so a core is fast when its top speed is
 *   at least FAST_SHARE of the fastest core's. llama.rn pins the threads to
 *   the fastest cores.
 *
 * Never more than MAX_THREADS (the most measured on a phone, the Nothing
 * Phone (3), docs/results-m3.md) or the cores the system reports. When the
 * phone can't be read, the counts used before detection: 2 on iOS, 8 on
 * Android (llama.rn caps that at the core count).
 */
import type { CoreInfo } from '../modules/fred-cores/index.ts';

/** A core at least this share of the fastest one's top speed counts as fast (Android). */
export const FAST_SHARE = 0.5;
export const MAX_THREADS = 8;
export const FALLBACK_THREADS = { ios: 2, android: 8 } as const;

export interface ThreadChoice {
  readonly threads: number;
  /** Where the count came from, for the load log. */
  readonly from: 'performance-cores' | 'core-speeds' | 'fallback';
}

export function threadsFor(os: string, cores?: CoreInfo | null): ThreadChoice {
  const fallback: ThreadChoice = { threads: os === 'ios' ? FALLBACK_THREADS.ios : FALLBACK_THREADS.android, from: 'fallback' };
  if (cores === undefined || cores === null) return fallback;
  const cap = (n: number): number => Math.max(1, Math.min(n, MAX_THREADS, cores.total > 0 ? cores.total : MAX_THREADS));
  if (os === 'ios') {
    const p = cores.performance;
    return p !== null && Number.isInteger(p) && p > 0 ? { threads: cap(p), from: 'performance-cores' } : fallback;
  }
  const freqs = (cores.maxFreqsKHz ?? []).filter((f) => Number.isFinite(f) && f > 0);
  if (freqs.length === 0) return fallback;
  const top = Math.max(...freqs);
  const fast = freqs.filter((f) => f >= FAST_SHARE * top).length;
  return { threads: cap(fast), from: 'core-speeds' };
}
