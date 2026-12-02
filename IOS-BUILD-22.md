# For the Mac: iOS build 22 — GO (same code as Android 0.2.0-7)

Written 2026-12-01 on the Linux machine. **Ryan has given the go-ahead:**
build it, check it, and send it to the external testers.

## If build 21 was never built

No problem: this build includes everything in 21. Skip 21, build this,
and run the build-21 checks too (step 5 below). Use the next free build
number either way. The version stays **0.2.0**.

## What to build

**Branch `release-0.2.0-7`** (PR to come; the code is `ed9c3c9`, and the
commits after it only add notes). Android 0.2.0-7 is built from `ed9c3c9`.

```sh
cd apps/mobile
git fetch origin && git checkout release-0.2.0-7 && git pull && git log -1 --oneline
npm install
eas build --platform ios --profile production --auto-submit
```

Answer **no** to every Apple login prompt, as before. **There's no new native
code since build 21** and nothing new is collected, so App Privacy stays as is.

If the build or a check fails, stop and comment on the release PR. Don't
fix it on `main`, and don't send a failed build to testers.

## What's new since build 21 (all JavaScript)

- **Stricter coverage map.** Published 2026-12-01 as its own download
  (fred-maps release `coverage-2026-12`); nothing to build. A map cell counts
  as covered only when carriers cover most of it. California goes from 96%
  to 86% covered.
- **Check-for-bars spots.** A route to signal now marks high points and a spot
  every 2 km, and says "Check for bars at the N marked spots."
- **Low-ground warning.** In a valley where carriers report coverage, Fred
  adds "You are low here … bars may come and go."
- **"Do I have signal here?"** and similar questions now get the map's answer.

## Check on an iPhone

Install from TestFlight over the current build, so the guides stay.

1. **Fred opens** and answers "How do I treat a bee sting?"
2. **The map update.** Open the side menu → **Map** → **Offline maps**. Your
   state should say **"Partly downloaded · 1 MB to go"** (it's really ~30 KB). Tap **Resume**;
   within seconds it should say **"On this phone"**.
3. **Signal question.** Ask "do i have signal here". Expect a coverage line
   (for example "AT&T reports coverage here.") with a map under the answer.
   Before this build it said "I can't say either way."
4. **Ratings still send:** thumbs up on one reply.
5. **Only if build 21 was skipped:** the build-21 checks in
   `IOS-BUILD-21.md` (the `[fred] generator` thread line, timing a written
   answer, and "Did you mean" for "which hiking boots last the longest").

The route markers and the low-ground line need a real hike or fake GPS, so
skip them. They were checked on the Android emulator, and the code is shared.

## Known, not a reason to stop

An unrelated question right after an answered one can get glued to it
(#295). Android does the same. Note it if you see it.

## Then

- Note the build number, iPhone model and results in
  `docs/results-ios-build.md`.
- Comment on the release PR that the check passed; the Linux side merges it.
- Add the build to the external tester group.
