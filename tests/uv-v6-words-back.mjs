// tests/uv-v6-words-back.mjs -- the words usability track uv/v6 (2026-12-07: j7-nw-before-balances, j7-finish-unchecked) changed
// on purpose on Update my balances, put back as they were, for the older invariance test that digests the drawn page
// (tests/worked-balance-invariance.test.mjs, key "page update"). No figure is put back: the words only, rebuilt from the same
// compute rows; every other word on the page is read as drawn.
//   - The first card's headline was "Update my balances" with a lede saying how many balances are more than a month old and a
//     muted paragraph on what to do; it is now the balances' age ("All 10 balances were last updated 24 days ago.") and one
//     sentence (view.js ageHeadline).
//   - With no account, the card said "Update my balances" and two sentences; it says "No accounts to update yet." and one.
import { compute } from "../modules/balance/update/compute.js";
import { ageHeadline } from "../modules/balance/update/view.js";

const LEDE = "Type each balance from its app or statement; a box left as it is counts as still right today.";
const OLD_DO = "Open each account's app or statement and type today's balance. If you leave a box as it is, the app counts that balance as still right today. Save once at the bottom.";
const NEW_EMPTY = "No accounts to update yet. Add your accounts first: checking, savings, retirement, the mortgage and cards; then this page updates every balance in one go.";
const OLD_EMPTY = "Update my balances Once your accounts are in the plan, this page brings every balance up to date in one go: type today's amounts, save once. Start by adding your accounts: checking, savings, retirement, the mortgage and cards.";

/** Update my balances' drawn text (no save notice) for `plan` on `today`, with its first card in the words before uv/v6. */
export function updatePageBack(plan, today, text) {
  if (typeof text !== "string") return text;
  let d;
  try { d = compute(plan, { today }); } catch { return text; }
  if (!d.count) return text.split(NEW_EMPTY).join(OLD_EMPTY);
  const oldLede = d.stale ? `${d.stale} of your ${d.count} balances ${d.stale === 1 ? "is" : "are"} more than a month old.` : (d.count === 1 ? "Your balance is from the last month." : `All ${d.count} balances are from the last month.`);
  return text.split(`${ageHeadline(d.rows)} ${LEDE}`).join(`Update my balances ${oldLede} ${OLD_DO}`);
}
