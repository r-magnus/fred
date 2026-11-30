/**
 * #261 research: replay saved quote candidates (QUOTE_DEBUG "OFFERED" lines)
 * through the quote picker and score the picks against a gold file.
 *   node tools/eval/src/quote-pick-replay.ts offered.jsonl gold.json [system.txt]
 */
import { readFileSync } from 'node:fs';
import { pickPrompt, readQuotePick } from '@fred/rag-core';
import { openHarness } from './harness.ts';

const [offeredPath, goldPath, systemPath] = process.argv.slice(2);
const cases = readFileSync(offeredPath!, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { q: string; offered: string[] });
const gold = JSON.parse(readFileSync(goldPath!, 'utf8')) as Record<string, number[]>;
const system = systemPath === undefined ? undefined : readFileSync(systemPath, 'utf8').trim();
const h = await openHarness();
let ok = 0;
for (const c of cases) {
  const p = pickPrompt(c.q, c.offered);
  let out = '';
  for await (const t of h.backend.generate(system === undefined ? p : { ...p, system }, { maxTokens: 6, temperature: 0, stop: ['\n'] })) out += t;
  const i = readQuotePick(out, c.offered.length);
  const pick = i === undefined ? 1 : i + 1;
  const good = (gold[c.q] ?? []).includes(pick);
  if (good) ok++;
  console.log(`${good ? 'OK ' : 'BAD'} pick=${pick} raw=${JSON.stringify(out)} gold=${JSON.stringify(gold[c.q])} ${c.q}`);
}
console.log(`${ok}/${cases.length}`);
await h.close();
