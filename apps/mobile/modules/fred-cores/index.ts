/**
 * What the phone says about its CPU cores, for the model's thread count
 * (src/threads.ts, #290). It only reports; the rule lives in threads.ts.
 * Absent (an old build, the web) or failing, Fred falls back to fixed counts.
 */
import { requireOptionalNativeModule } from 'expo-modules-core';

export interface CoreInfo {
  /** Cores the system reports. */
  readonly total: number;
  /** iPhone: the system's own count of performance cores (hw.perflevel0.physicalcpu); null when not reported. */
  readonly performance: number | null;
  /** Android: each core's top speed in kHz (cpuinfo_max_freq); empty when unreadable. */
  readonly maxFreqsKHz: readonly number[];
}

interface FredCoresNative {
  info(): CoreInfo;
}

export default requireOptionalNativeModule<FredCoresNative>('FredCores');
