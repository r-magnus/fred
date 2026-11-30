# For the Mac: iOS build 21 (thread count from the phone's cores)

Written 2026-11-30 on the Linux machine. Tickets #290 and #286. If build 20
wasn't the last one uploaded, use the next free build number; the version
stays **0.2.0**.

## Why this build matters

An iPhone SE (3rd gen) tester waited **about 6 minutes** for one written
answer. Fred gave the model 8 threads on every phone, but an iPhone has 6
cores and only 2 of them are fast, so the threads kept stalling while they
waited for each other. This build gives an iPhone one thread per fast core:
**2**. That should bring written answers down to roughly a minute or less on
older iPhones (an estimate: no iPhone has been timed yet). That's what this
build should confirm.

## What to build

**Branch `cores-290` at `74e4ac7` or later** (draft PR #292, on top of `main`
`d6bdc71`). Ryan is deciding whether the "Did you mean" buttons (#286 round 2,
branch `question-back-286`) also go in. If they do, this note will name a
different commit; until then, build this one. It isn't merged yet, on purpose: the new Swift code below has
never been compiled, and it shouldn't reach `main` until this build passes.
If the build or the check fails, stop and report back rather than fixing it
on `main`.

## What changed since build 20 (`c64a830`)

**One native change: a new local module, `apps/mobile/modules/fred-cores`.**
It has an Apple side (`ios/FredCoresModule.swift`, `ios/FredCores.podspec`)
written the same way as `modules/fred-backup`, which already builds. Expo's
autolinking picks it up from `modules/`, so nothing needs to be added by
hand. The pod list changes by one pod (`FredCores`), so the pods are
installed fresh (EAS does this).

- **Thread count from the phone (#290, PR #291 + #292).** At model load the
  app asks iOS how many performance cores it has (`hw.perflevel0.physicalcpu`,
  the same count llama.cpp reads on Apple devices) and runs the model on
  that many threads, never more than 8. Every iPhone so far reports **2**,
  including the iPhone 18 Pro. If the module is missing or the number can't
  be read, Fred uses 2. The rule is in `apps/mobile/src/threads.ts`.
- **Follow-up fixes (#286 round 1, PR #289).** JavaScript only: a vague
  follow-up right after an answered question is read together with that
  question; a card that doesn't cover the follow-up says so; "done" after a
  step in a card gets the next step.
- **A new problem starts its own topic (#286, PR #293).** JavaScript only:
  "my knees kill me going downhill, what can i do" right after a sunburn
  question was read as both and answered from the sunburn page. "What can I
  do" now ties a message to the earlier one only when the message names
  nothing else, the earlier message only set the scene, or there's an
  emergency.

Android: the same code passed on Ryan's Nothing Phone (3) on 2026-11-30. It
read all 8 core speeds, chose 8 threads, and a written answer took 19.1 s.

## Build

From `apps/mobile`:

```sh
git fetch origin && git checkout cores-290 && git log -1 --oneline   # 74e4ac7 or later
npm install
eas build --platform ios --profile production --auto-submit
```

Same as builds 17 and 20: answer **no** to every Apple login prompt. The
NuGet onnxruntime-c plugin is still in place.

**If the Swift fails to compile**, the likely spot is the `sysctlbyname`
call in `FredCoresModule.swift`. Note the exact error and stop. Don't ship
a build without the module: on iOS, a missing module only falls back to 2
threads, but the point of this build is to see the detection work.

## Check on an iPhone

Install from TestFlight over the current build, so the guides stay.

1. **Fred opens set up** and answers "How do I treat a bee sting?" (a card,
   a few seconds).
2. **The thread line.** On the Mac, open **Console.app**, pick the iPhone
   in the sidebar, press **Start streaming**, and search for
   `[fred] generator`. Force-quit and reopen Fred, then wait for the model
   to load. Expect something like:

   ```
   [fred] generator {"nCtx":4096,"threads":2,"threadsFrom":"performance-cores","cores":{"total":6,"performance":2,"maxFreqsKHz":[]},...}
   ```

   `threadsFrom: "fallback"` means the module didn't load or couldn't read
   the count: answers still use 2 threads, but report it. If Console shows no
   `[fred]` lines at all, skip this step and rely on step 3.
3. **Time a written answer.** Ask "how do I make rope from plant fibers" and
   time it with a stopwatch, from tapping send to the last word. Note the
   iPhone model. On the Nothing phone it takes about 19 s; on build 20, an
   SE took minutes.
4. **Ratings still send:** thumbs up on one reply.

## Then

- Note the build number, the iPhone model, the `[fred] generator` line and
  the timing in `docs/results-ios-build.md`.
- Tell the Linux side (or comment on PR #292). If the check passed, #292
  gets merged and #290 closes.
- Add the build to the external tester group, so the tester with the
  6-minute answer gets it.
