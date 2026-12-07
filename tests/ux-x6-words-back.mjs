// tests/ux-x6-words-back.mjs -- what usability batch ux, track x6 (2026-11-26 review: p7-cf-empty, p7-cf-intro, p7-cf-nextlink)
// changed on purpose on Year by year (retirement/cash-flow), taken back to the drawing tests/uh-h3-words-back.mjs reads, for the
// older invariance tests that digest the drawn page (modules/retirement/cash-flow/module.test.mjs "y2 (b) invariance",
// tests/year-change-invariance.test.mjs). Chained before h3's helpers. No figure is put back: words and nodes only.
//   - The hero's new row with the filled "Which account pays first? ›" (withdrawal order) is lifted out.
//   - "More on this" at the foot of the page is lifted out.
//   - The tap line "Tap a year to see more, or to change it: ..." was "Tap a year to change it.".
//   - Under "we can't say yet" the ledger sat in its own card; it is one shut part "How this is worked out" now: the part's
//     summary, its first line and the methods link are lifted out, and the ledger stands in a plain card again.
const NEW_TAP = "Tap a year to see more, or to change it: spend more or less, or add money in or a cost that happens once.";
const OLD_TAP = "Tap a year to change it.";

const cls = (n, c) => String(n?.className ?? "").split(/\s+/).includes(c);
const textOf = (n) => (n?.tagName ? n.childNodes.map(textOf).join("") : String(n?.data ?? ""));

/** Takes the drawn page `root` (the stand-in DOM) back to its drawing before x6, in place; returns root. */
export function x6Back(root) {
  if (!root?.all) return root;
  const all = () => root.all();
  // the hero's new button row
  for (const a of all().filter((e) => e.tagName === "A" && e.getAttribute("href") === "#/retirement/withdrawal-order" && e.closest?.(".hero"))) {
    const row = a.parentNode;
    if (row && !cls(row, "hero") && row.children.length === 1) row.remove(); else a.remove();
  }
  // "More on this"
  for (const s of all().filter((e) => e.tagName === "SECTION" && e.dataset?.links !== undefined)) s.remove();
  // the tap line
  for (const p of all().filter((e) => e.tagName === "P" && textOf(e) === NEW_TAP)) p.replaceChildren(OLD_TAP);
  // the unknown ledger: out of its part, into a plain card
  const ledger = all().find((e) => e.tagName === "DETAILS" && e.dataset?.part === "ledger");
  if (ledger) {
    const body = ledger.children.find((c) => cls(c, "fold-body"));
    const kids = (body?.childNodes ?? []).filter((c) => !(c.tagName === "P" && cls(c, "cf-unknown")) && !(c.tagName === "A" && c.dataset?.methods !== undefined));
    const section = ledger.closest?.("section") ?? ledger.parentNode;
    section.className = "card";
    delete section.dataset.parts;
    section.replaceChildren(...kids);
  }
  return root;
}
