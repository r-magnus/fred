/**
 * How many CPU threads the model gets (#290).
 *
 * llama.cpp splits every step of the model across its threads, then waits
 * for all of them, and the waiting threads spin rather than sleep. Give it
 * more threads than the phone has cores and some thread is always off its
 * core while the rest wait for it: writing slows 20-60x. On a 6-core desktop
 * stand-in, Fred's model wrote 6.1 tokens/s at 6 threads and 0.3 at 8
 * (reports/Fred on slower phones.md). An iPhone SE (3rd gen) tester waited
 * about 6 minutes for one answer.
 *
 * - iOS: 2. Every iPhone since the A12 has 2 fast cores and 4 slow ones (6 at
 *   most), and llama.rn passes the count through unchecked on Apple. 2 is the
 *   fast-core count, what llama.cpp itself picks on Apple devices, and what
 *   an outside iPhone 15 Pro study found fastest.
 * - Android: 8, as measured on the Nothing Phone (3) (docs/results-m3.md).
 *   llama.rn caps the count at the phone's core count and pins the threads
 *   to the fastest cores, so a phone with fewer cores never gets too many.
 */
export function threadsFor(os: string): number {
  return os === 'ios' ? 2 : 8;
}
