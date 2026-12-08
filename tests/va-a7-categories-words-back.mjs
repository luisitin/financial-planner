// tests/va-a7-categories-words-back.mjs -- what usability batch va, track a7 (2026-11-26 review: p11-answer-lines, j71) changed on
// purpose on the Categories page's first card, put back for modules/transactions/categories/y2-invariance.json, which digests the
// page's drawn words for 30+ households:
//   - the headline was "Categories"; it is now the answer (how many lines have no category yet, by Categorize's count);
//   - the lede was two sentences; it is now one;
//   - the muted line "N transactions on file, M still uncategorized." (only with lines) is gone (the headline says it);
//   - the card now ends with one filled link (Import a bank file / File what is not sorted › / See where the money went).
// The old words are written back from categories/compute.js (total, uncategorised), so every other word of the page is still
// checked against the stored digest. tests/va-a7-tx-answers.test.mjs pins the new words. No figure is put back: words only.
import { compute } from "../modules/transactions/categories/compute.js";

const OLD_LEDE = "Every transaction gets one category. The list starts with the same categories as the Expenses and Income pages; rename or hide the ones you do not use and add your own.";

/** The drawn page `root` (a fake-dom element) with its first card as it was before a7. Changes `root` in place and returns it. */
export function a7CategoriesBack(root, plan, h) {
  const hero = root.childNodes.find((n) => n.classList?.contains?.("hero"));
  if (!hero) return root;
  const d = compute(plan);
  const all = hero.all(), has = (e, c) => String(e.getAttribute?.("class") ?? "").split(/\s+/).includes(c);
  const title = all.find((e) => e.tagName === "H1"), lede = all.find((e) => e.tagName === "P" && has(e, "lede"));
  if (title) title.textContent = "Categories";
  if (lede) lede.textContent = OLD_LEDE;
  for (const a of all.filter((e) => e.tagName === "A" && has(e, "btn"))) (a.parentNode === hero ? a : a.parentNode).remove();
  if (d.total) hero.append(h("p", { class: "muted small" }, `${d.total} transactions on file, ${d.uncategorised} still uncategorized.`));
  return root;
}
