// modules/retirement/healthcare/view.js -- DOM only. Health cover between retiring and Medicare: the
// marketplace years, the credit on the plan's own income, what is left to pay, the cliff and how far each
// year sits from it; the household's benchmark premium and which rules to use, in a fold.
import { compute, benchmarkLabel } from "./compute.js";
import { SCHEDULES, BENCHMARK_40 } from "./data/aca.js";
// said only when the household chose it on Assumptions (gap design #10)
import { healthGrowthBridgeWords } from "../../system/assumptions/compute.js";
// "you" and "your" for the first adult Get started left unnamed ("Me"), with the verb to match (round 7)
import { isYou, nameIn, nameOf, NameIn, NamesIn, verbFor, needsWords } from "../../../core/words.js";
// a plan that cannot answer yet: the shared block of the retirement pages (one button, a checklist; design log 2026-11-26)
import { needsFirst } from "../needs.js";
import { part, links } from "../../../core/ui/more.js";

let pending = null;   // the confirmation shown on the next render

/** The page's purpose in one line, said first while the plan cannot answer yet (usability batch um, m6). */
export const LEAD = "Retire before 65 and you need health insurance until Medicare starts. This page works out who needs it, for how long and about what it costs.";
/** What the marketplace is, in one sentence: said after the household's own answer, never before it (p7-healthcare-intro). */
export const MARKET = "Before 65, most people buy health insurance on the marketplace (healthcare.gov or the state's site), where a tax credit lowers the premium based on income.";

/**
 * coverWords(d, money) -> the page's first sentence for a household with marketplace years (usability batch um, m6,
 * p7-healthcare-intro: the answer sat under 90 words on the marketplace): who needs cover before Medicare, for how many years
 * and which, and about what a year costs after the credit (d.total over the years priced). From compute's years alone.
 * "Pat needs health insurance for 4 years before Medicare (2027 to 2030), and Lee for 6 (2027 to 2032): about $9,800 a year
 * after the tax credit." The last words follow the years priced: "after the tax credit" when every year gets one, ", with no
 * tax credit" when none does, "on average, after the tax credit in 1 of the 15 years" when only some do. null when there are
 * no such years.
 */
export function coverWords(d, money) {
  if (!d?.ready || !d.years?.length) return null;
  const who = [];
  for (const y of d.years) for (const n of y.covered) { let w = who.find((x) => x.name === n); if (!w) who.push(w = { name: n, years: [] }); w.years.push(y.year); }
  const span = (ys) => (ys.length === 1 ? `${ys[0]}` : `${ys[0]} to ${ys.at(-1)}`);
  const parts = who.map((w, i) => (i === 0
    ? `${NameIn(w.name)} ${verbFor(w.name, "needs", "need")} health insurance for ${w.years.length} year${w.years.length === 1 ? "" : "s"} before Medicare (${span(w.years)})`
    : `${nameIn(w.name)} for ${w.years.length} (${span(w.years)})`));
  const list = parts.length < 2 ? parts[0] : parts.length === 2 ? `${parts[0]}, and ${parts[1]}` : `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}`;
  // the words after the figure are true of the years priced: a credit in every year, in none, or in some (then the figure is an average)
  const credited = d.years.filter((y) => y.credit > 0).length, n = d.years.length;
  const tail = d.separate ? ", with no tax credit on separate returns" : credited === n ? " after the tax credit" : credited === 0 ? ", with no tax credit" : ` on average, after the tax credit in ${credited} of the ${n} years`;
  return `${list}: about ${money(d.total / n)} a year${tail}.`;
}

const STYLE = `
.hc-root .hc-list { list-style: none; margin: 0; padding: 0; }
.hc-root .hc-list li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--line); font-size: var(--fs-sm); }
.hc-root .hc-list li:last-child { border-bottom: 0; }
.hc-root .hc-list .hc-s { display: block; color: var(--muted); font-size: var(--fs-xs); }
.hc-root .hc-list b { white-space: nowrap; text-align: right; }
.hc-root .hc-bad { color: var(--bad); } .hc-root .hc-ok { color: var(--ok); }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const d = compute(plan, { today: fmt.today() });
  const root = ui.h("div", { class: "hc-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }

  // the cliff's sentence: the year's law, word for word wherever it stands (said after the answer, never before it)
  const cliffLine = () => (d.cliffIncome ? ui.h("p", { class: "muted small" }, `Under the law as it stands, a household of ${d.size} with income over ${money(d.cliffIncome)} (four times the poverty line) gets no credit at all: a dollar over can cost thousands.`) : null);
  const hero = (...kids) => root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Before Medicare"), ...kids));
  // married filing separately: no credit (seventh pass), said first, with the one exception and the law
  const separateNotice = () => d.separate ? root.append(ui.notice("warn", "You file separate returns. A married couple filing separately gets no marketplace tax credit, so the full premium is counted here. Only someone living apart from a spouse who abused or abandoned them can still get it; the instructions for IRS Form 8962 say how. (Federal tax law: 26 U.S.C. 36B(c)(1)(C).)")) : null;
  // no answer yet: what the page is for, then the one thing to add first (the shared block), the law last
  if (!d.ready) {
    hero(...needsFirst(ui, d.missing, LEAD, () => [ui.h("p", { class: "lede" }, LEAD), ui.h("p", { class: "muted" }, needsWords("To work out the years before Medicare, the plan needs", d.missing)), ui.row(ui.h("a", { class: "btn", href: "#/retirement/projection" }, "Will the money last? ›"))]), cliffLine());
    separateNotice();
    return;
  }

  // someone with no pay and no Get started answer is taken as working until the household retires (fifth pass): say so
  const presumedWords = (d.presumed ?? []).map((x) => `No pay is listed for ${nameIn(x.name)} and Get started does not say ${nameIn(x.name)} ${verbFor(x.name, "has", "have")} stopped work, so the plan takes ${nameIn(x.name)} as working until ${x.untilYear}.`).join(" ");
  const onWork = d.onWorkPlan.length ? ui.notice("info", `${d.onWorkPlan.map((y) => y.year).filter((y, i, a) => i === 0 || i === a.length - 1).join(" to ")}: ${NamesIn(d.onWorkPlan[0].covered)} can usually join ${nameOf(d.onWorkPlan[0].worker)} plan at work, so those years are not counted here.${presumedWords ? ` ${presumedWords}` : ""}`) : null;
  if (d.noBridge) {
    // the real reason, person by person (fifth pass: a retired couple of 72 and 69 read "everyone works until 65")
    const why = d.noBridgeWhy ?? [];
    const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
    const onMedicare = why.filter((w) => w.why === "medicare").map((w) => w.name);
    const said = onMedicare.length && onMedicare.length === why.length
      ? `${NamesIn(onMedicare)} ${onMedicare.length > 1 || isYou(onMedicare[0]) ? "are" : "is"} 65 or over, so Medicare is the health insurance: no one in your plan needs the marketplace.`
      : `In your plan no one needs marketplace coverage: ${list(why.map((w) => {
        const n = nameIn(w.name), is = verbFor(w.name, "is", "are"), works = verbFor(w.name, "works", "work");
        return w.why === "medicare" ? `${n} ${is} 65 or over (Medicare)`
          : w.why === "job" ? (w.endsBefore65 ? `${n} ${works} to the end of the plan` : `${n} ${works} until ${Math.max(65, w.retireAge)}`)
          : `${n} ${w.ownUntilAge ? `${works} until ${w.ownUntilAge}, then ${is}` : is} on ${w.worker ? nameOf(w.worker) : "a partner's"} plan at work ${w.endsBefore65 ? "to the end of the plan" : "until 65"}`;
      }))}.`;
    const younger = why.some((w) => w.why !== "medicare");
    // the answer is the first sentence; the marketplace and its cliff are in "Premium and rules" (nobody here buys it)
    hero(ui.h("p", { class: "lede" }, said), presumedWords && !d.onWorkPlan.length ? ui.h("p", { class: "muted small" }, presumedWords) : null,
      younger ? ui.h("p", { class: "muted small" }, "Thinking of retiring earlier? Try it on Compare what-ifs, then come back here.") : null,
      ui.row(younger ? ui.h("a", { class: "btn", href: "#/scenarios/compare" }, "Compare what-ifs") : ui.h("a", { class: "btn", href: "#/retirement/medicare" }, "Medicare at 65 ›")));
    separateNotice();
    if (onWork) root.append(onWork);
    return settingsCard(d, true, younger ? "#/scenarios/compare" : "#/retirement/medicare");
  }

  // the answer first: who needs cover, for how long, about what a year; then what the marketplace is and its cliff, short
  hero(ui.h("p", { class: "lede" }, coverWords(d, money)),
    ui.row(d.cliffYears ? ui.h("a", { class: "btn", href: "#/retirement/withdrawal-order" }, "Which accounts to draw from ›") : ui.h("a", { class: "btn", href: "#/retirement/medicare" }, "Medicare at 65 ›")),
    ui.h("p", { class: "muted small" }, MARKET), cliffLine());
  separateNotice();
  if (onWork) root.append(onWork);
  root.append(ui.card(null, ui.row(
    // ur r3: the total of all the years, said as one (the sentence above gives a year's share of it)
    ui.stat("In all, until Medicare", money(d.total), `${d.years.length} year${d.years.length === 1 ? "" : "s"}, ${d.separate ? "no credit on separate returns" : `after ${money(d.totalCredit)} of credits`}`),
    d.separate ? null : ui.stat("Years over the cliff", String(d.cliffYears), d.cliffYears ? "no credit those years" : "income stays under it"),
  )));
  if (d.cliffYears) {
    const over = d.years.filter((y) => y.overCliff > 0);
    const lost = over.reduce((s, y) => s + y.lostCredit, 0);
    root.append(ui.notice("warn", `In ${over.length} year${over.length === 1 ? "" : "s"} the plan's income is over the cliff by as little as ${money(Math.min(...over.map((y) => y.overCliff)))}, which costs about ${money(lost)} of credits in all. Drawing more from Roth, cash or an ordinary investment account (only the gains count as income) and less from a 401(k) or IRA in those years could keep income under the line.`));
  }
  // health costs set to rise faster than prices: what it does here (the credit takes up the rise while there is one) and where to change it; never shown with prices; the link is padded to a 44 px target
  if (d.healthGrowth) root.append(ui.h("p", { class: "muted small" }, `${healthGrowthBridgeWords(d.healthGrowth)} `, ui.h("a", { href: "#/system/assumptions?show=health", style: "display:inline-block;padding:13px 6px;margin:-13px -6px" }, "Change it")));
  if (d.underLineYears && !d.separate) root.append(ui.notice("info", `In ${d.underLineYears} year${d.underLineYears === 1 ? "" : "s"} the plan's income is under the poverty line, where the marketplace gives no tax credit. Medicaid may cover people with that income instead; your state's marketplace site will say. Drawing a little more taxable income in those years can also bring the credit back.`));
  root.append(ui.card("Year by year", ui.h("ul", { class: "hc-list" }, d.years.map((y) => ui.h("li", {},
    ui.h("span", {}, `${y.year}: ${y.covered.join(", ")}`, ui.h("span", { class: "hc-s" }, `income ${money(y.magi)}${y.room !== null ? `, ${money(y.room)} under the cliff` : y.overCliff ? `, ${money(y.overCliff)} over the cliff` : ""}${y.conversion > 1 ? ` (a Roth conversion of ${money(y.conversion)})` : ""}`)),
    ui.h("b", { class: y.overCliff ? "hc-bad" : null }, money(y.cost), ui.h("span", { class: "hc-s" }, y.credit > 0 ? `after ${money(y.credit)} credit` : d.separate ? "no credit: separate returns" : y.underLine ? "no credit: under the poverty line" : "no credit"))))),
    ui.h("p", { class: "muted small" }, "The cost is the benchmark plan (the second-cheapest silver plan) for the people covered that year, less the credit, in today's dollars. Income is the plan's own: what it draws and earns that year. Cheaper bronze plans cost less up front and more when you are ill.")));
  settingsCard(d, false, d.cliffYears ? "#/retirement/withdrawal-order" : "#/retirement/medicare");

  // quiet: nobody here buys marketplace cover, so what it is and its cliff open the fold instead of the page
  // heroHref: the address of the hero's own filled button, left out of "More on this" (never the same way on twice)
  function settingsCard(dd, quiet = false, heroHref = null) {
    const s = plan.retirement?.aca ?? {};
    // the same fold, title, status, words and Save, drawn by the parts helper (a page that draws "More on this" through
    // links() draws no <details> by hand: docs/OPTIONAL.md S10); a folded card of its own, shut as before, after a Save too
    root.append(part(ctx, { id: "premium", kind: "item", card: true, title: "Premium and rules", says: s.benchmarkMonthly ? `${money(s.benchmarkMonthly)} a month` : "national estimate", holds: ["benchmarkMonthly", "rules"], body: [
      quiet ? ui.h("p", { class: "muted small" }, MARKET) : null, quiet ? cliffLine() : null,
      ui.form([
        // for the adults the plan has today: one reads "for you" and "your ZIP and age" (critic P1, 2026-11-14)
        { key: "benchmarkMonthly", label: benchmarkLabel(dd.people.length), type: "money", min: 0, help: `healthcare.gov's plan preview for your ZIP and ${dd.people.length === 1 ? "age" : "ages"}: the second-cheapest silver plan. Empty: a national estimate (about ${money(BENCHMARK_40)} for a 40-year-old)` },
        { key: "rules", label: "Which credits", type: "select", options: Object.entries(SCHEDULES).map(([value, x]) => ({ value, label: x.label })) },
      ], { benchmarkMonthly: s.benchmarkMonthly ?? "", rules: dd.rules }, (v) => {
        pending = "Saved.";
        store.update((p) => { p.retirement = p.retirement ?? {}; p.retirement.aca = { benchmarkMonthly: v.benchmarkMonthly ?? null, rules: v.rules }; });
      }, { submitLabel: "Save" }),
      ui.h("p", { class: "muted small" }, "The larger credits of 2021 to 2025 (no cliff, at most 8.5% of income) ended with 2025. Congress may bring them back; switch the rules above to see the difference."),
    ] }));
    // ur r3 (p10-11): the one shape, a question and the page's name
    const more = links(ctx, [
      { href: "#/retirement/withdrawal-order", ask: "Which account should pay first?", says: "Withdrawal order" },
      { href: "#/retirement/medicare", ask: "What does Medicare cost from 65?", says: "Medicare and IRMAA" },
    ].filter((r) => r.href !== heroHref));
    if (more) root.append(ui.h("div", {}, more));
  }
}
