// tests/ui-i1-words-back.mjs -- the words track ui/i1 changed on purpose, read back to what they were, so a stored digest made
// before the track is met exactly as it stands. Only words: no figure is touched.
//   - Help's answer to "Where is my plan kept?" now starts with the shared sentence of modules/system/help/where.js
//     (p13-where-kept, 2026-11-30); help/compute.js's FAQ holds the computer's answer, so tests/ud-d1-invariance.test.mjs
//     (which digests Help's compute) reads the old answer back.
import { whereAnswer } from "../modules/system/help/where.js";

const OLD = "In one file on the computer that runs the app. Phones and laptops at home open that same plan through it. Nothing is sent to a company; there is no account to sign up for.";
const WORDS = new Map([[whereAnswer(true), OLD]]);

/** A copy of `v` with every string that is exactly a changed answer put back. */
export function i1WordsBack(v) {
  if (typeof v === "string") return WORDS.get(v) ?? v;
  if (Array.isArray(v)) return v.map(i1WordsBack);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, i1WordsBack(x)]));
  return v;
}
