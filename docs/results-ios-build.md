# RC-KR1 — the first iOS build

Attempted 2026-09-22 on an Apple Silicon Mac (macOS 26.6.2), **Xcode 27.0
(27A266a)**, iOS 27.0 simulator runtime (24A434), Node 26.9.0, npm 11.19.1,
CocoaPods 1.17.0. Branch `bkr1-location` at `fec91f0`. Followed
`IOS-SESSION.md`.

**Fred launches on an iOS simulator.** The native stack (llama.rn, op-sqlite,
onnxruntime-react-native, MapLibre, Hermes, Expo modules) compiles, links and
starts, and the app renders its own error screen for missing packs. The desk
assessment was right that the code is not the problem.

**The tree as it was at `fec91f0` did not launch, and the fix touches shared
config.** Xcode 27 refuses to launch any app that has not adopted the UIKit
scene life cycle, and Expo SDK 57 only supports that from `expo@57.0.23`. That
upgrade changes the lockfile the Android build uses.

> **Decision, 2026-09-22: the upgrade was taken now, before the drive test**, at
> the owner's call. It was first proven locally and reverted, then reapplied
> exactly as tested and verified again (Release build, launch, pack screen).
> **Android has not been rebuilt against it**; this Mac has no Android SDK. See
> "What this means for the drive test" below.

## What ran, in order

| Step | Result |
|---|---|
| `npm install` | Clean. `patch-h3-hermes` patched 6 files; the four Android scripts said `android/ not generated` or `already patched`, as expected. |
| llama.rn native artifacts | **Silently skipped** — see below. Fixed by running the package's own script. |
| `npx expo prebuild -p ios` | Clean. `ios.bundleIdentifier` was already in `app.json`. |
| `pod install` | Clean. 93 pods, no conflicts, no `--repo-update` needed. |
| `xcodebuild` Debug, simulator | **BUILD SUCCEEDED** |
| `xcodebuild` Release, simulator | **BUILD SUCCEEDED**, 174 MB `.app` |
| Launch | **Killed by UIKit before any JavaScript ran** — see below. |
| With the scene-support fix | Launches. Screenshot evidence: Fred title, red pack error. |

## Problem 1: npm 11 skips llama.rn's native download

npm 11.19 gates package install scripts behind `allowScripts`, and printed:

```
npm warn install-scripts   llama.rn@0.12.9 (postinstall: node ./install/download-native-artifacts.js)
```

The npm tarball of llama.rn ships a **partial** `ios/rnllama.xcframework`. Its
`Info.plist` declares simulator and tvOS slices, but only `ios-arm64` is on
disk. The skipped postinstall is what fetches the full framework (sha256
`ae9a37ae…`, checked by the script). Without it, a simulator build would fail at
link time with a missing-slice error that points nowhere near npm.

Fixed by running it directly:

```bash
node node_modules/llama.rn/install/download-native-artifacts.js
```

The same script fetches `android/src/main/jniLibs`, so the Linux machine is
either on an npm that does not gate scripts, or has these cached. **Anyone on
npm ≥ 11 with a clean cache will hit this on both platforms.** Not fixed in the
repo. `npm install-scripts approve llama.rn` would make it permanent but writes
to `package.json`, which is shared config.

The other two gated packages, `node-llama-cpp` and `onnxruntime-node`, belong
to the eval tooling and were left alone.

## Problem 2: Xcode 27 requires the UIKit scene life cycle

The Release build installed, started (pid assigned) and was gone within a
second, straight back to the home screen. Nothing on the console. Exactly the
symptom `IOS-SESSION.md` says to blame on h3-js, so that was checked first:

- The shipped `main.jsbundle` (Hermes bytecode v98) contains **zero** occurrences
  of `utf-16le`.
- h3 is in it (`latLngToCell`, `cellToLatLng`, `polygonToCells` present), so the
  zero is meaningful.

**It was not h3.** The simulator's unified log had the actual cause:

```
Application failed to launch: UIScene life cycle is required for apps built
with this SDK.
... exited with ... signal(2) code:SIGTRAP(5)
```

The iOS 27 SDK will not start an app that uses the AppDelegate-and-window life
cycle, which is exactly what Expo SDK 57's prebuild template generates. No
`UIApplicationSceneManifest` in `Info.plist`, no scene delegate. This is Expo's
known issue [expo/expo#46664](https://github.com/expo/expo/issues/46664). SDK 57
officially supports Xcode 26.4+, and Xcode 27 is newer than that.

**The lesson generalises the h3 one:** "dies instantly, nothing logged" has more
than one cause. The generic check is
`xcrun simctl spawn <udid> log show --last 5m --predicate 'process == "Fred"'`.
It found this in one command.

### The fix Expo ships

Expo backported scene support to SDK 57 in **`expo@57.0.23`** as an opt-in
([expo/fyi: ios-scene-lifecycle](https://github.com/expo/fyi/blob/main/ios-scene-lifecycle.md)):

```jsonc
// apps/mobile/app.json → expo.plugins
["expo-build-properties", { "ios": { "enableSceneSupport": true } }]
```

The setting itself is iOS-only. Expo states Android is unaffected.

### What it actually took in this monorepo

The `app.json` line was trivial. Getting npm to produce a tree that bundles was
not:

1. `npm install -w apps/mobile expo@~57.0.24 expo-build-properties@~57.0.21`
   installs cleanly. Then the JavaScript bundling phase fails with
   `Cannot read properties of undefined (reading 'transformFile')`.
   That message is a symptom. Metro swallows the real error earlier in the log:
   `Failed to construct transformer: Error: Cannot find module 'babel-preset-expo'`.
2. The upgrade moved `babel-preset-expo`, `expo-asset`, `expo-constants`,
   `expo-font`, `expo-keep-awake`, `@expo/cli`, `@expo/metro-config` and 14
   others from the root `node_modules` to `node_modules/expo/node_modules/`.
   `metro.config.js` sets `disableHierarchicalLookup: true`, and
   `babel.config.js` names `babel-preset-expo` without the app ever declaring
   it. **Both have only ever worked because npm happened to hoist these.**
3. Declaring `babel-preset-expo` and aligning `expo-file-system` to `~57.0.7`
   (`expo install --check` flagged it) fixed Babel, then Metro failed on
   `expo-asset` for the same reason.
4. `npm dedupe`, deleting the nested lock entries, and deleting the stale root
   entries all left the nesting in place. npm's incremental placement against
   the committed lockfile kept reproducing it.
5. **A lockfile resolved from scratch hoists correctly**, and with it the app
   bundles, builds and launches. But a fresh resolution drifts **55 packages**
   against the committed lockfile, including a native Android dependency:

   | Package | Committed | Fresh |
   |---|---|---|
   | `@op-engineering/op-sqlite` | 18.1.4 | **18.2.5** |
   | `expo-modules-core` | 57.0.16 | 57.0.18 |
   | `expo-modules-jsi` | 57.0.8 | 57.1.0 |
   | `expo-modules-autolinking` | 57.0.12 | 57.0.13 |
   | `onnxruntime-node` (eval only) | 1.29.0 | 1.30.0 |
   | `node-llama-cpp` (eval only) | 3.20.0 | 3.21.1 |

The change is this in `apps/mobile/package.json`:

```diff
-    "expo": "~57.0.20",
-    "expo-file-system": "~57.0.6",
+    "babel-preset-expo": "~57.0.12",
+    "expo": "~57.0.24",
+    "expo-build-properties": "~57.0.21",
+    "expo-file-system": "~57.0.7",
```

Plus the `expo-build-properties` plugin in `app.json`, and the from-scratch
lockfile. `babel-preset-expo` is declared because `babel.config.js` names it;
it should always have been.

After the launch was first proven, all of it was reverted pending a decision.
It was then **reapplied as-is**. `op-sqlite` 18.2.5 was kept rather than pinned
back to 18.1.4, because 18.2.5 is the combination that was actually tested.
Checks on the final tree: `npm run typecheck` passes, and `npm test` passes
152/152 once `~/models/` exists (`tokenizer.test.ts` reads the vocab from it).

### What this means for the drive test

The APK already on the phone is unaffected, because it was built before this
change. **Any Android build made from this branch from now on is a different
app:** newer Expo modules and a newer op-sqlite. If the drive test runs on
the existing APK, nothing changes. If the APK is rebuilt first, rebuild, run the
app through a quick pass (packs load, a question answers, the map and location
chip render) *before* driving, so a failure can be pinned on the upgrade
rather than on the field. To get the old build back:

```bash
git checkout fec91f0 -- package-lock.json apps/mobile/package.json apps/mobile/app.json
rm -rf node_modules && npm ci
```

## What the launched app showed

```
Fred
UnexpectedException: The file "packs" couldn't be opened because there is no
such file. (at ExpoModulesCore/SyncFunctionDefinition.swift:96)
```

This is the expected "no packs" failure, arriving one line earlier than
predicted. `loadEngine` in `apps/mobile/src/engine.ts` calls
`new Directory(BASE, 'packs').list()`, which throws when the directory does not
exist. So the friendlier `No knowledge packs installed` check below it never
runs. Android always had the directory because `adb push` created it. This is
not iOS-specific: a fresh Android install would show the same thing. Left
unfixed, since it is app code and out of scope for this session.

No other errors in the log. UIKit notes that `statusBarStyle` and
`statusBarFrame` are no-ops on iOS 27, which is harmless and comes from React
Native, not Fred.

## Other notes

- **ONNX Runtime floats on both platforms.** `onnxruntime-react-native`
  1.24.3's podspec depends on `onnxruntime-c` with no version, so CocoaPods
  resolved **1.30.0**. Android does the same thing with
  `onnxruntime-android:latest.integration`. The JS binding and the native
  runtime are six minor versions apart on both. Given `docs/results-m3.md`
  (two runtimes that agree on metadata and still embed differently), pinning
  both is worth considering, but it is a change for both platforms.
- `llama.rn`'s `forceCxx20` plugin makes CocoaPods warn that the `Fred` target
  overrides `CLANG_CXX_LANGUAGE_STANDARD`. Expected, and harmless in this build.
- op-sqlite warns about an uninitialised `errorMessage` at `OPBridge.cpp:213`.
  An upstream warning, not an error.
- The `xcodebuild -downloadPlatform iOS` run reported
  `Registering simulator runtime with CoreSimulator failed`, yet the runtime
  registered and worked. Ignore that message if it appears.
- No `debuggable`-equivalent was added on iOS, per `IOS-SESSION.md`.

## What is still unknown

- **A real device.** Everything here is the simulator. Code signing, a
  provisioning profile, and sideloading the 1.8 GB of models over Finder are all
  untested. Nothing past the pack error has run on iOS: model load, Metal
  inference in llama.rn, ONNX encoder parity, MapLibre rendering.
- **Whether Xcode 26.x avoids Problem 2 with no config change.** SDK 57 supports
  Xcode 26.4+, and the scene requirement arrived with the iOS 27 SDK. A
  26.x install would probably launch the committed tree unchanged. That would
  be enough for RC-KR1 on the simulator, but would not survive the first App
  Store submission after Apple requires the iOS 27 SDK.
- **Whether the expo upgrade breaks Android.** Expo says scene support is
  iOS-only, but the upgrade itself moves `expo-modules-core` and friends, and
  op-sqlite. Untested: this Mac has no Android SDK.

## Next steps

1. **Rebuild Android on the Linux machine and give it a quick pass.** Do this
   before the next APK goes anywhere, and certainly before the next drive test.
2. Future dependency changes: an incremental `npm install <pkg>` can reproduce
   the nesting described above. If Metro fails with `transformFile` of
   undefined, look for `Failed to construct transformer` in the log and check
   `node_modules/expo/node_modules/`.
3. On a fresh clone with npm ≥ 11, run
   `node node_modules/llama.rn/install/download-native-artifacts.js` after
   `npm install`, or builds on both platforms will lack llama.rn's native
   libraries.
4. Fix the `packs/` directory check in `engine.ts` so both platforms show the
   intended message.
5. A real iOS device: signing, Finder sideload of the models, engine load.

---

## Simulator run of main, first launch from nothing (2026-11-21)

Ryan has no iPhone to hand, so this is `IOS-CATCHUP.md`'s checklist run on the
Mac's simulator instead. **It does not replace the real-iPhone check.** Memory
limits, speed, heat, the real lock screen and GPS still need a phone; the plan
is a few trusted TestFlight testers before the public link.

**What ran:** a **Release** simulator build of `main` at `9f4e607`. That's
build 14 plus the iCloud fix (#252), with no other app changes: exactly what
build 15 would be. It ran on a new simulator, "FredFresh" (iPhone 18 Pro,
iOS 27.0), with no files staged, placed at 37.7456, -119.5936 (Yosemite
Valley). Taps were driven from the Mac, and the Mac keyboard was connected.

| Step (`IOS-CATCHUP.md`) | Result |
|---|---|
| 1 · Setup and the guides download | **Pass.** The wizard fetched `index.json` from GitHub. The 1.45 GB core download finished in about 4½ min on the Mac's connection. All 11 model pieces were joined, and the encoder and all 10 core packs landed. With Fred behind Safari for 30 s, the download kept going (+112 MB): iOS's background session works. "Find where I am" placed the phone in "Sierra Nevada and Central Valley" and ticked it. The region (229 MB) downloaded after the guides. |
| 2 · Beta notice | **Pass.** Start is greyed until the box is ticked. With setup reset, "Skip setup" lands on the notice, not the chat. |
| 3 · A question is answered | **Pass.** "How do I treat a bee sting?" gave the field card in about 25 s after the model loaded, which took under 40 s after Start. |
| 4 · Rating | **Pass,** with one gap. Thumbs up showed "Thanks!". Thumbs down opened "What can Fred do better?" fully in view, Send worked on the first tap, and the box closed with "Thanks, that helps." Both rows reached D1 with `platform` `ios 27.0` and `app_version` 0.2.0, and both were deleted afterwards. **Not tested:** Send with the on-screen keyboard up, because a connected Mac keyboard hides it. |
| 5 · No signal | **Not tested.** The simulator uses the Mac's network. The outbox logic is shared JS, already checked on Android. |
| 6 · No deep thinking | **Pass.** Nothing appears above the Ask box while typing. |
| 7 · Build 12's list | **Pass:** "I’m lost" with a curly apostrophe opens the map. The location prompt shows Fred's wording ("…to pick the right local plant and animal guide. It stays on the device."). An offline route planned: 5.0 km, 1½–2½ h, named trails, with "830 m has no trail" and steep-ground warnings. **Not tested:** memory holding on a long answer, which needs a real phone. |
| iCloud backup (#252) | **Pass.** Every finished download piece was already excluded mid-download. At the end, all downloads were excluded; only `chats.json`, `setup.json` and `agreement.json` are backed up. |

### Found along the way

1. **"I’m lost" re-answers the previous question, two out of two times.**
   Confirmed from the simulator's `chats.json`:
   - After "What eats manzanita berries?", the reply was "Hey, being lost is
     frightening, I'm here with you. Manzanita berries are eaten by birds,
     rodents, and mammals such as black bears…", citing USFS FEIS.
   - After "How do I build a shelter if it might rain tonight?", the reply was
     the same opener, then a rewritten list of the shelter steps ("Choose a
     safe, level spot early…", "Use natural cover first…").

   The map card that follows is right both times; the model-written text
   carries the last topic over. The conversation logic is shared, so this is
   probably not iOS-only. **For the main machine:** reproduce it on Android
   or in the harness (any question, then "I'm lost").
2. **The setup wording runs ahead of the download.** On the states page,
   while the located region was still "Downloading now", the line above said
   it was "already on this phone". This is cosmetic.
3. **A thin model answer.** "What eats manzanita berries?" got only "Birds,
   rodents, and mammals eat manzanita berries." It's the "thin answer"
   failure the accuracy plan targets, not an iOS issue.
4. **An Alabama download was my mistake, not Fred's.** Alabama (311 MB) was
   also downloaded. The wizard only adds a state for the hiker's location or
   a row tap, and the tap meant for the location prompt's "Allow While Using
   App" sat over the Alabama row. I'm treating this as a test artifact.

### Simulator speed is not phone speed

The simulator runs the model on the Mac's CPU, so the times above (model load
under 40 s, a written answer taking 1–2 min) say nothing about an iPhone.

### Memory footprint on the simulator (2026-11-21)

iOS kills an app on its *physical footprint*. The simulator doesn't enforce
any limit, but `footprint` and `vmmap` on the Mac read the same figure for
the simulator's Fred process. Fred runs the model on the CPU on both
platforms (`n_gpu_layers: 0`), so the path is the phone's. This was the
same Release build of `main` on FredFresh, sampled every second for about
21 minutes:

| Moment | Footprint |
|---|---|
| Idle after the model loaded | 582–599 MB, flat for about 15 min |
| A long model-written answer | 592–609 MB |
| A second answer ("I’m lost") | 769–781 MB |
| Full map open, pin dropped, route drawn, panned | 823 MB |
| Turn-by-turn navigation | **933 MB**, which is also the kernel's lifetime peak, and steady |

- **The model's weights don't count.** The 1.2 GB GGUF is memory-mapped
  (about 1.0 GB resident), and clean mapped pages aren't counted, because
  iOS can drop and re-read them. That's why this is far below Android's
  2.9 GB PSS, which does count mapped pages.
- **What does count:**
  - about 470–570 MB of large allocations, mostly the 4,096-token context
    cache, a fixed size on any device;
  - about 130 MB of map graphics (`VM_ALLOCATE`);
  - small allocations that grow with the chat.
- **There's no sign of a leak.** Memory rises in steps with activity, then
  holds; it's flat while idle and while navigating.
- **Reading for real iPhones:** about 1 GB with everything open. If the
  model were somehow counted as well, about 2 GB. That's below the ceilings
  reported for current iPhones, and Fred also has the increased-memory
  entitlement. Apple doesn't publish the limits, so this is an estimate.
  The likelier risk on a busy older phone is **slowness**, when iOS evicts
  the model's pages mid-answer, not a crash.
- **Still worth checking on a real phone:** a long chat followed by
  navigation, the case where memory was highest here, in testers' crash
  reports.

---

## Builds 16 and 17 (2026-11-22)

**Build 15 failed** (EAS `fd895a10`) at Install pods.
`download.onnxruntime.ai` served a `*.azureedge.net` certificate, so the
`onnxruntime-c` pod archive couldn't be downloaded. Build number 15 was used up
and nothing was submitted.

**Build 16** (EAS `5da8bc7a`, `4f78756`): build 14 + the iCloud fix (#252),
with `onnxruntime-c` 1.30.0 taken from Microsoft's NuGet package instead
(#277, the same version build 14 used). Checked on the FredFresh simulator: a
Release build answered "How do I make stream water safe to drink?" with the
water card. Uploaded to TestFlight and approved for external testing.

**Build 17** (EAS `f35a5790`, `main` at `1f6cbfa`, the same code as Android
0.2.0-4, #278): built and uploaded on 2026-11-22. Ryan installed it over build
16 on his iPhone and ran the short check in `IOS-BUILD-17.md` (still set up,
an answer, the #240 ankle follow-up, the map pass, a rating). **All passed,
with nothing odd reported.** This was the first run on a real iPhone. Build 17
replaces build 16 for the tester links.

---

## Builds 21 and 22 (2026-11-30, 2026-12-02)

**Build 21** (EAS `74cd86ed`, `release-0.2.0-6` at `da976f1`, #294) was the
first with the FredCores Swift module (#290's thread count). It built, so the
module compiles, and was uploaded to App Store Connect. It was never checked
on an iPhone.

**Build 22** (EAS `10ea3b00`, `ed9c3c9`, the same code as Android 0.2.0-7,
#304) was built and uploaded on 2026-12-02 (submission `bbc31f2f`). A Release
simulator build of `ed9c3c9` launched first. Ryan put it out to testers;
#304 is merged (`fb516a3`).

**Not checked on a physical iPhone:** none was at hand. So there is no
`[fred] generator` line or written-answer timing from a phone, and #290's
optional iPhone timing stays open (it doesn't block the App Store release).
If a tester times "how do I make rope from plant fibers", add it here.

---

## 1.0.0 (build 23), fresh-install check on the simulator (2026-12-06)

**Build 23** (EAS `f2433f79`, `main` at `64bd3db` with #307, version 1.0.0)
finished and was uploaded to App Store Connect (submission `4286c401`).

**No physical iPhone was at hand**, so `IOS-STORE-1.0.md` step 3 ran on a
**Release simulator build of the same commit**, freshly installed on a new
iPhone 18 Pro Max simulator (iOS 27.0), placed at 37.7456, -119.5936
(Yosemite Valley). Memory and speed on a phone are still unchecked.

| Check (step 3) | Result |
|---|---|
| 1 · Setup from nothing | **Pass.** The guides (1.5 GB) and Sierra Nevada and Central Valley (229 MB) downloaded; "You're all set." |
| 2 · Location prompt | **Pass.** "Fred uses your location for the map, routes to signal, and your area's guides. It stays on your phone." |
| 3 · Setup notice | **Pass.** No "beta"; "I'm still learning, and sometimes wrong"; the tick text says "isn't medical advice". |
| 4 · Card and a written answer | **Pass.** Bee sting got the card. "how do I make rope from plant fibers" got a short written answer citing ATP 3-50.21 in about 1 min on the Mac (it says "braiden"). |
| 5 · "Did you mean" | **Fail, not blocking** (Ryan, #308). "which hiking boots last the longest" got the plain decline with no "Did you mean one of these?" and no buttons, twice. Reported on #307. |
| 6 · Map from the menu | **Pass.** |
| 7 · No Fred folder in Files | **Pass,** from the built app: `UIFileSharingEnabled` and `LSSupportsOpeningDocumentsInPlace` are absent. |
| 8 · About | **Pass.** "He isn't medical advice: check with a doctor about anything medical, and in an emergency call for help first." |

Also seen: "where can I get signal" got a passage about radio antennas from FM
21-76 above the (correct) coverage map; "do I have signal here" got only the
coverage answer, which reads better.

**Screenshots** (1320×2868, the 6.9-inch size) are in
`docs/app-store/screenshots/`. `03-bear.png` replaces the "Did you mean" shot
(#308). `04-map-route.png` is an ordinary route (Upper Yosemite Fall Trail,
Verizon set) rather than a route to signal: the simulated spot is in
coverage, so no route to signal is offered.

**Setup recording:** `docs/app-store/setup-recording.mp4`, 2:18, 720p, from a
fresh install through setup to the bee-sting card; the download and model
loading waits are cut.
