/** #261 research: rank offered sentences by closeness to a one-line model guess (never shown). */
import { readFileSync } from 'node:fs';
import { applyQueryTemplate } from '@fred/rag-core';
import { openHarness } from './harness.ts';

const [offeredPath, goldPath] = process.argv.slice(2);
const cases = readFileSync(offeredPath!, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { q: string; offered: string[] });
const gold = JSON.parse(readFileSync(goldPath!, 'utf8')) as Record<string, number[]>;
const h = await openHarness();
const b = h.backend;
const cos = (x: Float32Array, y: Float32Array): number => { let d = 0, a = 0, c = 0; for (let i = 0; i < x.length; i++) { d += x[i]! * y[i]!; a += x[i]! ** 2; c += y[i]! ** 2; } return d / Math.sqrt(a * c); };
const system = 'Answer the hiker in one short plain sentence, the way a trail guide book would. Say directly whether they can, what to do, or how much.';
const tally = { q: 0, d: 0, qd: 0 };
for (const c of cases) {
  let draft = '';
  for await (const t of b.generate({ system, user: c.q }, { maxTokens: 50, temperature: 0 })) draft += t;
  draft = draft.trim().split('\n')[0]!;
  const qv = await b.embed(applyQueryTemplate(b.embeddingSpec().queryTemplate, c.q));
  const dv = await b.embed(applyQueryTemplate(b.embeddingSpec().queryTemplate, draft));
  const sv = await Promise.all(c.offered.map((s) => b.embed(s)));
  const best = (f: (i: number) => number): number => sv.map((_, i) => i).reduce((m, i) => (f(i) > f(m) ? i : m), 0) + 1;
  const pq = best((i) => cos(qv, sv[i]!)), pd = best((i) => cos(dv, sv[i]!)), pqd = best((i) => cos(qv, sv[i]!) + cos(dv, sv[i]!));
  const g = gold[c.q] ?? [];
  if (g.includes(pq)) tally.q++; if (g.includes(pd)) tally.d++; if (g.includes(pqd)) tally.qd++;
  console.log(`q=${pq} draft=${pd} both=${pqd} gold=${JSON.stringify(g)}  ${c.q}\n   guess: ${draft}`);
}
console.log(JSON.stringify(tally), 'of', cases.length);
await h.close();
