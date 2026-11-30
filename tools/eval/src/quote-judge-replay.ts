/** #261 research: does the model say yes/no reliably to "does this sentence answer the question"? */
import { readFileSync } from 'node:fs';
import { openHarness } from './harness.ts';

const [offeredPath, goldPath, systemPath] = process.argv.slice(2);
const cases = readFileSync(offeredPath!, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { q: string; offered: string[] });
const gold = JSON.parse(readFileSync(goldPath!, 'utf8')) as Record<string, number[]>;
const system = readFileSync(systemPath!, 'utf8').trim();
const h = await openHarness();
for (const c of cases) {
  const marks: string[] = [];
  for (const [i, s] of c.offered.entries()) {
    const user = `Hiker's question: "${c.q}"\nSentence: "${s.replace(/\s+/g, ' ').slice(0, 300)}"\nDoes the sentence answer the question? yes or no:`;
    let out = '';
    for await (const t of h.backend.generate({ system, user }, { maxTokens: 8, temperature: 0 })) out += t;
    const yes = /\byes\b/i.test(out);
    const g = (gold[c.q] ?? []).includes(i + 1);
    marks.push(`${i + 1}${yes ? "Y" : "n"}${g ? "*" : ""}[${JSON.stringify(out)}]`);
  }
  console.log(`${marks.join(' ')}  ${c.q}`);
}
await h.close();
