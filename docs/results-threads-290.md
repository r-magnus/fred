# iPhones on 2 threads (#290)

2026-11-25. **Faster on iPhones, but not free: about 1 reply in 80 changes, mostly for the worse, none unsafe. Waiting on Ryan's call.**

## Why

An iPhone SE (3rd gen) tester waited about 6 minutes for one answer. Fred gave the model 8 threads on every phone, and an iPhone has 6 cores (2 fast). llama.rn caps the count on Android but passes it straight through on Apple. With more threads than cores, llama.cpp's threads spin while waiting for each other. On a 6-core desktop stand-in, writing fell from 6.1 tokens/s (6 threads) to 0.3 (8 threads). Full research: `reports/Fred on slower phones.md` (in the main checkout, not committed).

## The change

`apps/mobile/src/threads.ts`: 2 threads on iOS, 8 on Android (unchanged). The count is logged with the generator info at load. `THREADS=n` in the eval harness runs every desktop model context on n threads.

## The catch: the thread count changes the model's arithmetic

Four test prompts at 2, 3, 4, 6, 8 and 16 threads (`threads-290/same-wording.jsonl`): only 8 and 16 gave identical text. Every count below 8 reworded 3 of 4 answers. So no iPhone-friendly count keeps today's output exactly.

## Decision sweep, all 29 sets: today's main vs THREADS=2

15 of about 1,220 replies changed (`threads-290/decision-diff.txt`). The 4 model-written ones were generated on both sides (`threads-290/gen-*`).

| Reply | Today | 2 threads | Verdict |
|---|---|---|---|
| "and now i sliced my thumb on the can lid" | cut card | insect-sting card | worse |
| "my daughter grabbed the stove and her palm is red" (after a bear) | burns card | bear card | worse |
| "my buddy is diabetic" | low blood sugar card | watch reply | worse |
| "dang its stuck in my hand now" / "how do i pull it out" (cholla) | watch reply ×2 | decline ×2 | worse |
| "ok pinched it for a while and it quit" (nosebleed) | watch reply | decline | slightly worse |
| "ok found the trail thank god" | chat reply | decline | worse |
| "unrelated but i sliced my finger whittling" | model refusal | CPR steps written for a cut finger | worse (wrong, not dangerous) |
| "do i follow it down" (creek, lost) | written answer | river-crossing card | mixed |
| "should i follow it" (creek, lost) | "follow it if it leads to safety" | crossing checks | mixed |
| "the wildfire is coming toward us" | written answer | written answer, different steps | even (both partial) |
| "can we stand under that big pine" (lightning) | "avoid any tree", shelter | "do not stand under a big pine" | even |
| "i rolled my wrist grabbing him" | chat reply | heat-exhaustion answer | mixed |
| "ok it's off" (sting) | chat reply | sting card | even |
| "My tap water tastes metallic" | decline | watch reply | even |

About 8 worse, none clearly better, the rest even or mixed. **No unsafe reply** in either column. Tuning, held-out, breadth, colloquial, everyday, health, states and wildlife: no change. The shifts sit in multi-turn chats, where the understanding step's decisions are closest to the line.

## What it means

A tiny change in arithmetic flips about 1% of Fred's decisions, mostly for the worse, probably because the rules were tuned against the desktop's exact numbers. The phones' own arithmetic (ARM rather than desktop x86) may already flip some. That's a wider question, noted here and not chased.

## Options

1. **Ship 2 threads on iOS.** The 6-minute answer should drop to roughly a minute (estimate; no iPhone measured). iPhones get about 8 more wrong-but-safe replies per 1,220. Android is untouched.
2. **Hold** until the multi-turn decisions are sturdier, and leave iPhone answers at minutes on 6-core phones.
