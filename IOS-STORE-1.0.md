# For the Mac: Fred 1.0 for the App Store

Written 2026-12-06 on the Linux machine. Plan: `docs/plan-app-store.md`.
Listing drafts and review notes: `docs/app-store-listing.md`. Ryan approved
the plan; he submits in App Store Connect himself (step 6).

## 0 · Before starting

1. **Build 22 is out** with testers (Ryan, 2026-12-06), so the new Swift
   module (`modules/fred-cores`) compiles and #304 is merged to `main`
   (`fb516a3`). Its check wasn't written down: **add a short build 22 entry
   to `docs/results-ios-build.md`** (build number, iPhone, the
   `[fred] generator` line if you have it, how long a written answer took).
   That timing is the last thing #290 is waiting for.
2. **The App Store prep PR #307 is merged to `main`** (`app-store-prep`, the
   one that adds this note). Check:

   ```sh
   git fetch origin && git log origin/main --oneline -15 | grep -E "#307"
   ```

   If it doesn't show, stop and ask.
3. **Ryan has App Store Connect access** that can submit (App Manager or
   Admin). If his Apple ID still isn't on the team, the account holder adds
   him first. Nothing else here needs it except step 6.

## 1 · Privacy manifest check (5 minutes)

Apple asks apps, including the libraries inside them, to declare why they
use certain system calls (file dates, disk space, user defaults and so on).
Missing reasons show up as an email after each upload, titled something
like "ITMS-91053: Missing API declaration".

- Search the inbox of the App Store Connect account for **ITMS-91053** (or
  "Missing API declaration") for builds 20-22.
- **None:** nothing to do; say so in the results.
- **Any:** copy the API categories it lists (e.g.
  `NSPrivacyAccessedAPICategoryFileTimestamp`) into a comment on PR #307 and
  stop. The Linux side adds them to `app.json`
  (`ios.privacyManifests`); then continue from step 2.

## 2 · Build 1.0.0

From `apps/mobile` on `main` (with #307 merged):

```sh
git checkout main && git pull && git log -1 --oneline
npm install
eas build --platform ios --profile production --auto-submit
```

Same as the TestFlight builds: answer **no** to every Apple login prompt.
The version is now **1.0.0**; EAS numbers the build itself. The upload goes
to TestFlight as usual, and the same build is the one submitted to the
store.

What changed for the store (all in this build):

- The setup notice no longer says "beta" (Apple rejects store apps that do).
  New wording: "I'm still learning, and sometimes wrong", and the agreement
  says Fred isn't medical advice. Its version went up, so everyone who
  agreed before is asked once more.
- About adds: isn't medical advice, check with a doctor, call for help first.
- Location prompt: "Fred uses your location for the map, routes to signal,
  and your area's guides. It stays on your phone." The Always and motion
  texts were Expo's generic defaults; they're now honest too.
- File sharing is off, so Fred's downloads no longer show in the Files app.

## 3 · Check on an iPhone (fresh install)

**Delete Fred from the iPhone first**, then install 1.0.0 from TestFlight.
The point is to see what a reviewer sees.

1. Setup runs from nothing: the guides download (about 1.5 GB, Wi-Fi) and
   finishes.
2. The location prompt shows the new text above, not "Allow Fred to access
   your location".
3. The last setup page shows the new notice: no "beta" anywhere; the tick
   text says "isn't medical advice".
4. "How do I treat a bee sting?" gets the card; a written answer works
   ("how do I make rope from plant fibers").
5. *(Not blocking, Ryan 2026-12-06.)* "which hiking boots last the longest"
   should show "Did you mean one of these?", but on the simulator it didn't
   (#308). Note what you see and carry on; the store text no longer promises
   the buttons. The Debug-build log asked for on #307 is still wanted, when
   there's time.
6. The map opens from the menu.
7. The **Files** app → On My iPhone: no Fred folder.
8. About shows the "check with a doctor" line.

Record it in `docs/results-ios-build.md` (build number, iPhone, each check).
If a check other than 5 fails, stop and comment on PR #307.

## 4 · Screenshots (iOS simulator)

App Store Connect needs iPhone screenshots at its largest listed size (the
6.9-inch class). Use the **Pro Max simulator** of the current Xcode, which is
that size, and confirm in App Store Connect's media page which size it asks
for. iPad shots are not needed (Fred is iPhone-only).

Set up the simulator so the shots look clean:

```sh
xcrun simctl status_bar booted override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
```

Install the 1.0.0 build in the simulator (a simulator build from the same
commit, as for earlier simulator runs), run setup, then take each shot with
`xcrun simctl io booted screenshot <name>.png`:

| File | Screen |
|---|---|
| `01-answer.png` | "How do I make stream water safe to drink?" with its answer and the Sources line |
| `02-card.png` | "How do I treat a bee sting?" with the card |
| `03-bear.png` | "What should I do if I see a bear on the trail?" with the bear card |
| `04-map-route.png` | The map with a route to signal and its check-for-bars spots |
| `05-home.png` | The start screen ("Try asking…") |
| `06-setup.png` | Setup, on the download page |

Light mode, default text size. Put them in `docs/app-store/screenshots/` and
commit them on a branch (the Linux side and the product page reuse them).

## 5 · Setup recording for App Review

From a fresh simulator install, record setup through a first answer (1-2
minutes; cut the waiting if it runs long):

```sh
xcrun simctl io booted recordVideo docs/app-store/setup-recording.mp4
```

Commit it with the screenshots. Ryan attaches it in step 6.

## 6 · Submit (Ryan, in App Store Connect)

1. App Store tab → add version **1.0** (iOS).
2. Fill in the fields from `docs/app-store-listing.md`, **in Ryan's own
   words** (the file is a draft): name, subtitle, promotional text,
   description, keywords, support and marketing URLs, copyright.
3. Upload the six screenshots.
4. Select the 1.0.0 build from step 2.
5. Age rating questionnaire, as described in the listing file.
6. Pricing: Free. Availability: United States only.
7. App Privacy: already up to date. Content rights: "contains third-party
   content", as in the listing file.
8. App Review information: sign-in **off**, Ryan's contact details, the
   review notes (from the listing file, in his words), the setup recording
   attached.
9. Version release: **Manually release this version**.
10. **Add for Review** → **Submit**.

## 7 · Then

- Comment on PR #307: submitted, with the date.
- Review usually takes 1-3 days. **If rejected under 1.4.1** (medical): don't
  change the app on the Mac. Copy the reviewer's message into a comment on
  the PR; the Linux side drafts the reply and any wording change with Ryan.
- On approval: tell the Linux side. The product page and fred-app README get
  the App Store link, then Ryan releases it.
