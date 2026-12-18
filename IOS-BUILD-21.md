# For the Mac: iOS build 21 — GO (same code as Android 0.2.0-6)

Written 2026-11-30 on the Linux machine. **Ryan has given the go-ahead:**
build this, check it, and send it to the external testers. Tickets #290 and
#286. If build 20 wasn't the last one uploaded, use the next free build
number. The version stays **0.2.0**.

## What to build

**Branch `release-0.2.0-6` at `da976f1`** (PR #294). Android 0.2.0-6
(versionCode 6) is built from this same commit, so both platforms ship
identical code. Build that exact commit, not `main`: the release branch is
merged to `main` only after this iOS build passes, because its new Swift
code has never been compiled.

If the build or the iPhone check fails, stop and report back (comment on
PR #294). Don't fix it on `main`, and don't send a build to testers that
failed a check.

## What's new since build 20 (`c64a830`)

**One native change: a new local module, `apps/mobile/modules/fred-cores`.**
Its Apple side (`ios/FredCoresModule.swift`, `ios/FredCores.podspec`) is
written the same way as `modules/fred-backup`, which already builds. Expo's
autolinking picks it up from `modules/`, so nothing needs adding by hand.
The pod list gains one pod (`FredCores`); EAS installs the pods fresh.

Everything else is JavaScript:

- **Faster answers on iPhones (#290).** An iPhone SE (3rd gen) tester waited
  about 6 minutes for one written answer. Fred gave the model 8 threads on
  every phone, but iPhones have 6 cores and only 2 fast ones, so the threads
  stalled waiting on each other. Fred now asks the phone how many fast
  (performance) cores it has and uses one thread per fast core, never more
  than 8. Every iPhone so far reports **2**, including the iPhone 18 Pro. If
  the number can't be read, Fred uses 2. The rule is in
  `apps/mobile/src/threads.ts`.
- **"Did you mean one of these?" (#286).** Where Fred would only say "That
  one isn't in my guides", he now also offers up to 3 questions he can
  answer, as buttons; a tap asks it. The choices are checked before they're
  shown, so a tap never leads to another dead end. Never in an emergency,
  and never for doses, forecasts or things to buy. Code:
  `packages/rag-core/src/ask-back.ts`, buttons in `App.tsx`.
- **Follow-ups (#286, PRs #289 and #293).** A vague follow-up right after an
  answered question is read with that question; a card that doesn't cover the
  follow-up says so; "done" after a step gets the next step. A new problem
  ("my knees kill me going downhill, what can i do" after a sunburn question)
  now starts its own topic instead of being mixed with the old one.
- **Field cards 0.11.1 in the guides download.** Already published
  (2026-11-30); nothing to build. New setups get the updated cards.

**Android 0.2.0-6 is already out** (published on fred-app 2026-11-30) from
this same commit. Its release build was checked on Ryan's Nothing Phone (3):
all 8 core speeds read, 8 threads chosen; "which hiking boots last the
longest" got "Did you mean one of these?" with 2 boot questions in about
12 s; tapping one was answered from Wikivoyage (first words in 2 s, done in
18 s).

## Build

From `apps/mobile`:

```sh
git fetch origin && git checkout da976f1 && git log -1 --oneline
npm install
eas build --platform ios --profile production --auto-submit
```

Same as builds 17 and 20: answer **no** to every Apple login prompt. The
NuGet onnxruntime-c plugin is still in place. App Privacy is already up to
date (Ryan, 2026-11-30); nothing new is collected in this build.

**If the Swift fails to compile**, the likely spot is the `sysctlbyname`
call in `FredCoresModule.swift`. Note the exact error and stop. Don't drop
the module to get a build through; the point of this build is the
detection.

## Check on an iPhone

Install from TestFlight over the current build, so the guides stay.

1. **Fred opens set up** and answers "How do I treat a bee sting?" (a card,
   a few seconds).
2. **The thread line.** On the Mac, open **Console.app**, pick the iPhone in
   the sidebar, press **Start streaming**, and search for `[fred] generator`.
   Force-quit and reopen Fred, then wait for the model to load. Expect:

   ```
   [fred] generator {"nCtx":4096,"threads":2,"threadsFrom":"performance-cores","cores":{"total":6,"performance":2,"maxFreqsKHz":[]},...}
   ```

   `threadsFrom: "fallback"` means the module didn't load or couldn't read the
   count. Answers still use 2 threads, but report it. If Console shows no
   `[fred]` lines at all, skip this step and rely on step 3.
3. **Time a written answer.** Ask "how do I make rope from plant fibers" and
   time it with a stopwatch, from tapping send to the last word. Note the
   iPhone model. On the Nothing phone it takes about 19 s; on build 20 an SE
   took minutes.
4. **"Did you mean".** Ask "which hiking boots last the longest". Expect "That
   one isn't in my guides…" followed by "Did you mean one of these?" and 2–3
   boot questions as buttons. Tap one: it should be asked and answered.
5. **Ratings still send:** thumbs up on one reply.

## Known, not a reason to stop

Right after an answered question, an unrelated question can get glued to
it: after the boots answer above, "can i keep hiking if i have the runs"
gets boot and sock advice. Android 0.2.0-5 and 0.2.0-6 do the same, so it
isn't new in this build. It's tracked in #295 for the next update. If you
see it, note it, but don't hold the build for it.

## Then

- Note the build number, the iPhone model, the `[fred] generator` line, the
  timing and the "Did you mean" result in `docs/results-ios-build.md`.
- Comment on PR #294 that the iOS check passed; the Linux side merges it.
- Add the build to the external tester group, so the tester with the
  6-minute answer gets it.
