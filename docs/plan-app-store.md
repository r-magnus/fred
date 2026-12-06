# Plan: Fred on the App Store

Written 2026-12-06 at Ryan's request. Ryan approved it the same day with the
suggested decisions (D1-D8). Step 1 is built in the `app-store-prep` PR; the
listing drafts are `docs/app-store-listing.md`; the Mac's steps are
`IOS-STORE-1.0.md`.

**Goal:** Fred 1.0 approved and live on the US App Store, free, for iPhone.
The README's release vision says "published to Google Play and Apple App
Stores"; the App Store is the plan below, and Google Play is sketched at the
end as an optional second track.

**What's already done:** App Privacy answers (Ryan, 2026-11-30), the privacy
policy, export compliance (`usesNonExemptEncryption: false`), downloads kept
out of iCloud backup, builds on Apple's required Xcode, and TestFlight
external testing (builds 14 onward passed Beta App Review).

**What it waits on:** iOS build 22 (`IOS-BUILD-22.md`) passing on an iPhone.
That build compiles the new core-detection code for the first time; the store
build comes after it, from the same pipeline.

## Decisions for Ryan

These come first: several steps can't start without them.

| # | Decision | My suggestion |
|---|---|---|
| D1 | **Store name** (30 characters, must be unique; plain "Fred" is very likely taken) and **subtitle** (30) | Name: "Fred: Trail First Aid". Subtitle: "Offline first aid & survival" |
| D2 | **What replaces "I'm in beta"** in the setup notice and agreement (Apple rejects apps on the store that call themselves beta) | Lead: "I'm still learning, and sometimes wrong." Agreement: "I understand Fred can be wrong, isn't medical advice, and that my decisions and their outcomes are my own responsibility." |
| D3 | **Version number** | 1.0.0 on both platforms (Android build numbers keep counting up) |
| D4 | **Category** | Primary: Health & Fitness. Secondary: Navigation |
| D5 | **Countries** | US only: the maps and state guides cover US states |
| D6 | **Who submits** (Ryan's Apple ID isn't on the developer team) | The account holder adds Ryan as App Manager, so Ryan can submit and answer App Review himself |
| D7 | **Release when approved, or by hand** | By hand ("manually release"), so an approval doesn't go live before the site and links are ready |
| D8 | **Timing** | After RC (Dec 9): submit the week of Dec 14. The RC goal only needs Fred on TestFlight, which it is |

## Step 1 · App changes (Linux side, one PR, ~1 day)

Each change is small. All of them go in one PR, measured where answers
could change (they shouldn't: none of this touches how Fred answers).

1. **Beta wording out** (`src/beta-notice.tsx`), using D2. Raise
   `AGREEMENT_VERSION` in `setup.ts`, because the meaning changes; existing
   users see the new notice once. There's one codebase, so TestFlight builds
   get the new words too; testers still know they're testing from TestFlight.
2. **"Check with a doctor" in the app.** Apple's medical rule (1.4.1) asks
   apps to remind people to check with a doctor. Add one line to About and
   the notice: Fred quotes manuals, isn't medical advice, and in an
   emergency call for help first.
3. **Location wording** (`app.json`, expo-location). Today it says Fred uses
   location only "to pick the right local plant and animal guide", but Fred
   also uses it for the map, routes and the coverage map. Apple rejects
   purpose strings that don't cover the real use. New: "Fred uses your
   location for the map, routes to signal, and your area's guides. It stays
   on your phone." *(Changed while building, 2026-12-06:)* the "Always" and
   motion strings can't be removed: the location library links those APIs,
   and Apple's upload check (ITMS-90683) wants a string for each. They were
   Expo's generic defaults ("Allow Fred to access your location"); now they
   say what Fred really does, and that he never uses location in the
   background.
4. **File sharing off** (`UIFileSharingEnabled`,
   `LSSupportsOpeningDocumentsInPlace`). Left over from copying models by
   hand. They show Fred's 1.5 GB of downloads in the Files app, where they
   can be deleted. Check first that nothing still relies on them (the Mac's
   old sideload steps do; the store build doesn't).
5. **Version 1.0.0** (D3) in `app.json`.
6. **Privacy manifest check.** Apple requires reasons for certain system
   calls, including inside libraries. The Mac checks the upload email for
   build 22 for "ITMS-91053" warnings; if any, add `ios.privacyManifests` to
   `app.json` with the listed reasons. (Can't be checked from Linux.)

**Done when:** tests pass, a 29-set decision sweep shows no changed reply,
an Android build shows the new notice on Ryan's phone.

## Step 2 · Listing text (Ryan writes, I draft, ~half a day of his time)

I draft each field; Ryan rewrites it in his own words, as with the TestFlight
text. Drafts go in `docs/app-store-listing.md`, not straight into App Store
Connect.

- Name and subtitle (D1)
- Promotional text (170 characters, can change without a review)
- Description (up to 4,000): what Fred is, offline, sources shown, the map
  and routes to signal, no account, what stays on the phone, and plainly that
  he's a reference, not medical advice
- Keywords (100 characters)
- Support URL: the product page (`#34`) or GitHub issues
- Marketing URL: the product page
- Privacy policy URL: `https://r-magnus.github.io/fred/privacy/`
- Copyright: "2026" and the owner's or the team's name (Ryan's call)
- **Content rights:** yes, third-party content: US Government manuals (public
  domain), Wikivoyage (CC BY-SA 4.0), WHO/ICRC Basic Emergency Care (CC
  BY-NC-SA 3.0 IGO, non-commercial, so Fred stays free), credited in the app
  and in the download
- **Price:** free, no ads, no in-app purchases (required by the WHO licence)
- **Age rating questionnaire:** answered honestly; frequent medical/treatment
  information will likely put Fred above 4+

## Step 3 · Review notes (the part most likely to decide approval)

Apple reviews medical-information apps more strictly (guideline 1.4.1), and
developers report AI chat apps rejected for "medical advice without
regulatory approval". The notes should answer that before it's asked:

- Fred is an offline reference that **quotes published first-aid and survival
  manuals** (US Army, National Park Service, US Navy, and others), shows the
  source under each answer, and says so when something isn't in his guides.
  He doesn't diagnose, prescribe, or give doses.
- Emergencies lead with calling for help. The app reminds people it's not
  medical advice and to check with a doctor.
- **The model runs on the phone.** No question goes to any AI service; the
  only things sent are optional ratings and a few anonymous daily counts (in
  the privacy policy and App Privacy).
- **No account, no login.**
- **First launch downloads about 1.5 GB over Wi-Fi**, then works offline.
  Without this, a reviewer may think the app is stuck. Suggest a short screen
  recording of setup attached to the notes.
- Location: map, routes to signal, and the area's guides; it stays on the
  phone.
- Contact: name, phone and email for the reviewer (Ryan's, entered by him).

**If rejected under 1.4.1:** reply in Resolution Center with the sources
point and a screenshot of an answer with its sources; if they hold firm, the
fallback is a clearer "reference, not medical advice" first screen. Budget a
second round (2-4 days).

## Step 4 · Screenshots and preview (Mac, ~half a day)

- **iPhone screenshots** at the largest size App Store Connect asks for (the
  6.9-inch class), 5-6 of them, from the iOS simulator with real answers: a
  first-aid answer with sources, the "Did you mean" buttons, the map with a
  route to signal, offline setup, a card (bee sting). No iPad shots: Fred is
  iPhone-only.
- Taken from the 1.0 build, so the notice wording matches.
- **Optional preview video** (15-30 s). The same footage can serve the product
  page (#35), which needs 3 videos and 8 images anyway.
- A handoff note for the Mac (`IOS-STORE-1.0.md`) with the exact screens,
  simulator, and file names.

## Step 5 · Build, submit, release (Mac + Ryan, ~1 day plus review time)

1. Mac builds 1.0.0 from the merged commit (same EAS command as TestFlight
   builds), checks it on an iPhone (setup from nothing, an answer, the map,
   the new notice), and uploads.
2. Ryan (with App Manager access, D6) fills in the listing from
   `docs/app-store-listing.md`, attaches screenshots, selects the build,
   answers the age rating, sets "manually release" (D7), and submits.
3. Review usually takes 1-3 days for a first submission; medical scrutiny may
   add a round.
4. On approval: update the product page's download buttons
   (`RELEASE LINKS` in `site/index.html`) and the fred-app README to the App
   Store link, then release.
5. Keep TestFlight running for testers who want builds early.

## Optional · Google Play (second track)

If Ryan wants both stores (the README's vision): a Play Console account ($25,
one-time), an app bundle instead of an APK (one build setting), the Data
safety form (same facts as App Privacy), a content rating questionnaire,
store listing and screenshots (from the Nothing phone), and Play's own
health-app declaration. Play's first review also takes a few days. It can run
alongside Steps 2-5 and reuse the listing text. Not started unless Ryan says
so.

## Timeline (if D8 is accepted)

| When | What | Who |
|---|---|---|
| Dec 6-8 | Decisions D1-D8 | Ryan |
| Dec 9 | RC (accuracy measure etc.), no store work that day | |
| Dec 10 | Step 1 app changes merged; listing drafts | Claude |
| Dec 10-12 | Listing text in Ryan's words; build 22 result in | Ryan, Mac |
| Dec 12-13 | Store build 1.0.0, screenshots | Mac |
| Dec 14 | Submit | Ryan |
| Dec 15-18 | Review, possibly a second round | Apple, Ryan |
| On approval | Links updated, release | Claude, Ryan |

## Risks

- **1.4.1 medical rejection** (most likely). Mitigated by the review notes and
  the in-app reminders; a second round is budgeted.
- **The new Swift module** fails on the Mac (build 22). The store build waits
  for it; worst case, ship 1.0 with the thread count fixed at 2 on iPhone.
- **The name.** If D1's name is taken, App Store Connect says so when the app
  record is created; have a second choice ready.
- **Reviewer stuck on the 1.5 GB download.** The review notes and a setup
  recording cover it; App Review uses Wi-Fi.
