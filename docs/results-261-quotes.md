# Quotes that answer (#261): first try

2026-11-29. **The small model can't tell which sentence answers better than "the closest one" does. Nothing shipped; the research stays on branch `quotes-261`, switched off.**

## The problem

A quote shows the source sentence most like the question, and the answer often sits a few places down (baseline, docs/results-baseline-rc.md: 5 misses). Ranked lists from QUOTE_DEBUG=1:

- "is there any medicine for crypto": the quote was how to kill it in water; "there is no known cure but time" came 3rd.
- "can I take a shed antler home": the quote was why antlers feed the soil; "please leave them where you find them" came 12th.
- "how thick should the big logs be": "the diameter of the forearm at a minimum" came 9th.

## What was tried

The 9 dev-set questions that get a quote today, with the right sentence(s) marked by hand (`docs/c261/gold.json`, candidates in `offered.jsonl`, up to 8 within 0.16 of the closest). Replayed with `tools/eval/src/quote-*-replay.ts`.

| Method | Right of 9 |
|---|---|
| Today: the closest sentence | **6** |
| Model picks a number, plain prompt | 4 (picked "3" in 6 of 9) |
| Model picks, "sentence 1 is usually right" + examples (v2) | 5 |
| Model picks, question after the list + examples (v3) | 5: fixes crypto, logs and antler; breaks tarp, bike, snow, latrine |
| Model says yes/no for each sentence | near-random: "no" to most right sentences |
| Closest to a one-line model guess, never shown | 6: fixes crypto, breaks bike right-of-way |

The guesses were often wrong ("No, you cannot eat snow", "stay near the lake"), so ranking by them is luck.

## What it means

- Part 1 (pick the answering sentence) needs a judge the 1.7B can't be. Every method that fixes the misses breaks as many quotes that were right.
- Part 2 (quote instead of a thin model answer) needs the same judgment ("this passage plainly answers"), so it isn't safe to try with the 1.7B either.
- A bigger answer model (the 4B, #271) might judge this; not tested, since it isn't shipped.

The code (`packages/rag-core/src/quote-pick.ts`, `quotePick` option, `QUOTE_PICK=1` in eval) is off by default and changes nothing.
