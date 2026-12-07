// tests/uq-q3-words-back.mjs -- the words usability track uq/q3 (2026-12-07, p11-glossary-first-view) changed on purpose on
// the Glossary (ai/glossary), put back as they were, for the older invariance test that digests the drawn page
// (modules/ai/glossary/module.test.mjs "invariance"). No word of the glossary, no entry and no search is put back: those
// are digested apart and did not move; every other node is read as drawn.
//   - The intro "222 money words the app uses, in plain English; tap one to open it." was "222 money words the app uses,
//     each explained in a sentence or two of plain English, most with an example. Tap a word to open it."
//   - "Words for your plan": the words now lead with ages and family and show five, the others behind "N more words"; they
//     are read back as one row in forPlan()'s order (the household's words as compute() gives them), the row's title left out.
//   - "Browse by topic" is a quiet row with the topic's status ("6 topics") beside it: the status and its chevron are left out.
//   - The foot "Back to top" and the "More on this" card are new: left out.

const cls = (n, c) => String(n?.className ?? "").split(/\s+/).includes(c);

/**
 * glossaryWordsBack(root, text, { read, mine }) -> the page's words as the code before uq/q3 drew them.
 *   root  the drawn page (the stand-in DOM); text  its words on one line, as the test reads them
 *   read  the test's own reader (a node -> its words on one line); mine  compute(plan).mine, in forPlan()'s order
 */
export function glossaryWordsBack(root, text, { read, mine = [] }) {
  let out = text.replace("money words the app uses, in plain English; tap one to open it.",
    "money words the app uses, each explained in a sentence or two of plain English, most with an example. Tap a word to open it.");
  const els = root.all();
  const minePart = els.find((e) => cls(e, "gl-mine"));
  if (minePart && read(minePart)) {
    const line = els.find((e) => e.tagName === "P" && minePart.all().includes(e));
    out = out.replace(read(minePart), ` Words for your plan ${line ? read(line) : ""} ${mine.map((t) => t.term).join(" ")} `);
  }
  const topics = els.find((e) => e.tagName === "DETAILS" && e.dataset?.part === "topics");
  const sum = topics?.children?.find((k) => k.tagName === "SUMMARY");
  if (sum && read(sum)) out = out.replace(read(sum), " Browse by topic ");
  for (const e of els.filter((x) => cls(x, "doc-foot") || x.dataset?.links !== undefined)) if (read(e)) out = out.replace(read(e), " ");
  return out;
}
