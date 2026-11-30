/**
 * #261: which of the sources' own sentences answers the question.
 *
 * A quote used to be the sentence most like the question, and that is often
 * the one beside the answer: asked "can I take a shed antler home", the
 * closest was why antlers feed the soil, and "please leave them where you
 * find them" sat 12th. Asked about medicine for crypto, "there is no known
 * cure but time" sat 3rd behind how to kill it in water.
 *
 * The model is shown the question and a few of the closest sentences,
 * numbered, and replies with a number. It writes nothing that is shown: the
 * quote is still the source's own words, so nothing can be made up. Any reply
 * that is not one of the numbers keeps the closest sentence, as before.
 */
import type { InferenceBackend } from './backends.ts';

export const QUOTE_PICK_SYSTEM = `A hiker asked a question. Below are sentences from Fred's guides, numbered. Pick the ONE sentence that answers what the hiker asked: it says what to do, whether they can, how much, how long, or that there is no cure or no way. A sentence that is only about the same subject does not answer.
Reply with the number only. If none answers the question, reply 0.`;

/** How many of the closest sentences the model sees. */
export const QUOTE_PICK_MAX = 8;
/** How far under the closest sentence one may sit and still be offered. */
export const QUOTE_PICK_BAND = 0.16;
/** Each offered sentence is cut to this many characters. */
const SHOWN_CHARS = 260;

/** The chosen sentence's index (0-based) in `candidates`, or undefined. */
export function readQuotePick(raw: string, count: number): number | undefined {
  // The small model may repeat the prompt's last line first: read its last number.
  const nums = raw.match(/\d+/g);
  if (nums === null) return undefined;
  const n = Number(nums[nums.length - 1]);
  return n >= 1 && n <= count ? n - 1 : undefined;
}

export function pickPrompt(question: string, candidates: readonly string[]): { system: string; user: string } {
  const cut = (t: string): string => {
    const one = t.replace(/\s+/g, ' ').trim();
    return one.length <= SHOWN_CHARS ? one : `${one.slice(0, SHOWN_CHARS).replace(/\s+\S*$/, '')}…`;
  };
  const list = candidates.map((c, i) => `${i + 1}. ${cut(c)}`).join('\n');
  return { system: QUOTE_PICK_SYSTEM, user: `${list}\nHiker's question: "${question.replace(/"/g, "'")}"\nWhich sentence answers it? Number:` };
}

export async function pickAnswering(
  question: string,
  candidates: readonly string[],
  backend: InferenceBackend,
  signal?: AbortSignal,
): Promise<number | undefined> {
  if (candidates.length < 2) return undefined;
  let out = '';
  for await (const tok of backend.generate(
    pickPrompt(question, candidates),
    { maxTokens: 6, temperature: 0, stop: ['\n'], ...(signal === undefined ? {} : { signal }) },
  )) out += tok;
  return readQuotePick(out, candidates.length);
}
