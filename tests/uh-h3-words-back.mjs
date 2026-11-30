// tests/uh-h3-words-back.mjs -- the words usability track uh/h3 (2026-11-30, p7-cashflow-wall) changed on purpose on Year by year
// (retirement/cash-flow), put back as they were, for the older invariance tests that digest the drawn page
// (modules/retirement/cash-flow/module.test.mjs "y2 (b) invariance", tests/year-change-invariance.test.mjs). No figure is put
// back: every figure comes from the page's own compute(), which those tests digest apart, and every other node is read as drawn.
//   - The headline: "The money lasts to 2062, when Pat is 97 and Lee is 95. You take $761,923 from savings in all." was
//     "37 years, from 2026 to 2062. The money lasts to the end. Over the whole plan: $2,014,080 of guaranteed income, $761,923
//     taken from savings, $113,446 of tax on withdrawals." (the totals now stand under the years, `.cf-totals`, left out here).
//   - The two choices sit behind the row "Change the view" (a part of core/ui/more.js): the row's words and the sentence above
//     the choices are left out.
//   - A phone record's second line "Spending $34,729 · Income $40,000" was "$34,729 spent ($5,231 health insurance) · $40,000
//     guaranteed income (Lee's pay) · $0 from savings · $0 tax"; before retirement "Added to savings $19,500" was
//     "$19,500 added · growing".
//   - The records after the first five sit behind "28 more years": the row's words are left out and the years read in their order.
//   - The page's second <style> (`.cf-style2`) is new: left out.
import { compute } from "../modules/retirement/cash-flow/compute.js";
import { unknownWords } from "../modules/retirement/projection/compute.js";
import * as fmt from "../core/format.js";
import { textOf } from "../qa/fixtures/fake-dom.mjs";

const cls = (n, c) => String(n?.className ?? "").split(/\s+/).includes(c);
const kids = (n) => n?.childNodes ?? [];
const isText = (n) => n && !n.tagName && typeof n.data === "string";

function oldLede(d, money) {
  return `${d.rows.length} years, from ${d.rows[0].year} to ${d.rows[d.rows.length - 1].year}. ${d.unknown ? unknownWords(d.unknown, "whether the money lasts") : `${d.verdict === "short" ? `The money runs out in ${d.shortYear}.` : "The money lasts to the end."} Over the whole plan: ${money(d.totals.income)} of guaranteed income, ${money(d.totals.withdrawn)} taken from savings, ${money(d.totals.taxes)} of tax on withdrawals.`}`;
}
function oldLine(r, money) {
  const taken = r.from.cash + r.from.taxable + r.from.deferred + r.from.free;
  return r.retired ? `${money(r.out.spending)} spent${r.out.health > 0.5 ? ` (${money(r.out.health)} health insurance)` : ""} · ${money(r.in.income)} guaranteed income${r.in.lines.length ? ` (${r.in.lines.map((l) => l.name).join(", ")})` : ""} · ${money(taken)} from savings${r.rmd ? ` (${money(r.rmd)} required)` : ""} · ${money(r.out.taxes)} tax` : `${money(r.in.contributions)} added · growing`;
}

/** What the page's figures are, as it drew them (the dollars chosen under "Change the view"). */
function figuresOf(root, plan, today) {
  const sel = root.all().find((e) => e.tagName === "SELECT" && e.getAttribute("aria-label") === "Dollars");
  const d = compute(structuredClone(plan), { today, real: sel ? sel.value !== "nominal" : true });
  const money = (n) => fmt.money(n, plan?.meta?.currency);
  return { d, money };
}

function walker(d, money) {
  const yearOf = (li) => Number(String(li?.dataset?.key ?? "").replace(/^y/, ""));
  let row = null;
  const walk = (n) => {
    if (isText(n)) return n.data;
    if (!n || n.hidden) return "";
    if (n.tagName === "STYLE" && cls(n, "cf-style2")) return "";
    if (n.tagName === "P" && cls(n, "lede")) return oldLede(d, money);
    if (cls(n, "cf-totals") || cls(n, "cf-detail")) return "";
    if (n.dataset?.part === "view" && n.tagName === "DETAILS") return walk(n.all().find((e) => e.tagName === "FORM"));
    if (cls(n, "cf-sum") && row) return oldLine(row, money);
    if (cls(n, "cf-narrow")) return rowsIn(n).map(walk).join(" ");
    if (n.tagName === "LI" && /^y\d+$/.test(String(n.dataset?.key ?? ""))) {
      const was = row;
      row = d.rows.find((r) => r.year === yearOf(n)) ?? null;
      const t = kids(n).map(walk).join(" ");
      row = was;
      return t;
    }
    return kids(n).map(walk).join(" ");
  };
  // the years in their order (the first five, then those behind "All years"), then the folded run of years with nothing left
  const rowsIn = (box) => {
    const lis = box.all().filter((e) => e.tagName === "LI" && e.parentNode?.tagName === "UL" && cls(e.parentNode, "records"));
    const years = lis.filter((li) => /^y\d+$/.test(String(li.dataset?.key ?? ""))).sort((a, b) => yearOf(a) - yearOf(b));
    return [...years, ...lis.filter((li) => !years.includes(li))];
  };
  return { walk, rowsIn };
}
const squash = (t) => t.replace(/\s+/g, " ").trim();

/** The whole page's words as Year by year drew them before uh/h3 (textOf of the root). */
export function h3PageBack(root, plan, today) {
  const { d, money } = figuresOf(root, plan, today);
  if (!d.ready || !root.all().some((e) => cls(e, "cf-root"))) return textOf(root);   // the first-steps block: not this track's
  return squash(walker(d, money).walk(root));
}
/** The hero's words as before (textOf of `.hero`). */
export function h3HeroBack(root, plan, today) {
  const { d, money } = figuresOf(root, plan, today);
  const hero = root.querySelector(".hero");
  return hero ? squash(walker(d, money).walk(hero)) : "";
}
/** Every phone record's words as before, in the old list's order (textOf of each <li> of `ul.records`), or null with no list. */
export function h3RowsBack(root, plan, today) {
  const { d, money } = figuresOf(root, plan, today);
  const box = root.all().find((e) => cls(e, "cf-narrow"));
  if (!box) return null;
  const w = walker(d, money);
  return w.rowsIn(box).map((li) => squash(w.walk(li)));
}
