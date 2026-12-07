// modules/retirement/medicare/view.js -- DOM only. When each of you signs up, what Medicare costs over
// retirement, the income surcharge (IRMAA) year by year from the plan's own income, the tiers with yours
// marked, and the drug-plan and supplement premiums to plan for.
import { tiersFor, YEAR, PART_D_BASE, PART_D_BASE_NEXT, MEDIGAP_G } from "./data/medicare.js";
import { compute, eachMonthly } from "./compute.js";
// "you" and "your" for the first adult Get started left unnamed ("Me"), with the verb to match (round 7)
import { isYou, nameIn, NameIn, nameOf, verbFor } from "../../../core/words.js";
import { parts, rest, links } from "../../../core/ui/more.js";
// the one block a retirement page that cannot answer yet shows (2026-11-26, "Retirement pages that cannot answer yet")
import { needsFirst } from "../needs.js";
// said only when the household chose it on Assumptions (gap design #10)
import { healthGrowthWords } from "../../system/assumptions/compute.js";

let pending = null;   // the confirmation shown on the next render
let premiumsOpen = false;   // "Set my own numbers" was just saved in: drawn open on the next draw

const STYLE = `
.mc-root .mc-list { list-style: none; margin: 0; padding: 0; }
.mc-root .mc-list li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--line); font-size: var(--fs-sm); }
.mc-root .mc-list li:last-child { border-bottom: 0; }
.mc-root .mc-list .mc-s { display: block; color: var(--muted); font-size: var(--fs-xs); }
.mc-root .mc-list b { white-space: nowrap; text-align: right; }
.mc-root .mc-list li.on { font-weight: 650; color: var(--accent-ink, var(--accent)); }
.mc-root .mc-warn { color: var(--warn); }
`;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const monthName = (ym) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const cents = (n) => fmt.money(n, cur);
  const d = compute(plan, { today: fmt.today() });
  const root = ui.h("div", { class: "mc-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }

  // the lesson on Parts A, B, D and the surcharge, word for word as the hero said it until the usability review 2026-11-26
  // (p8-medicare-first): now the first lines of "How this is worked out", so the income surcharge (IRMAA) is spelled out where
  // it is met; the hero answers with the person's own cost a month
  const lesson = () => ui.h("p", {}, `Medicare starts at 65 for nearly everyone. Hospital insurance (Part A) is free for most people; medical insurance (Part B) costs ${cents(d.partB)} a month in ${d.year}, and a drug plan (Part D) about ${cents(d.partD)}. With a higher income both cost more: the income surcharge, called IRMAA.`);
  // nobody with a birth date: the page's name, one sentence and the one way on
  if (!d.people.length) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Medicare at 65"),
      ui.h("p", { class: "lede" }, ledeEmpty(d, cents)),
      ui.row(ui.h("a", { class: "btn", href: "#/household/people" }, "Add your birth dates \u203a"))));
    return;
  }
  // the hero's one filled button, the next step (j64): the surcharge's way down, the years before 65, or the plan's verdict
  const next = !d.ready ? null : nextStep(d);
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, headline(d, cents)),
    ui.h("p", { class: "lede" }, lede(d, cents)),
    // past 65 the sign-up is done: a fact, not a window that closed years ago (round 4, 2026-11-02); the window, the
    // employer-cover note and the late penalty are for those who have not reached 65
    ui.h("ul", {}, d.people.map((p) => ui.h("li", {}, p.age !== null && p.age >= 65
      ? `${NameIn(p.name)}: old enough for Medicare since ${monthName(p.signup.month)}. This page works out what it costs each year.`
      : `${NameIn(p.name)}: sign up between ${monthName(p.signup.from)} and ${monthName(p.signup.to)}, around the 65th birthday (${monthName(p.signup.month)}).`))),
    d.people.some((p) => p.age === null || p.age < 65) ? ui.h("p", { class: "muted small" }, `Still working, with health insurance from a large employer? You can wait without a penalty. Otherwise signing up late adds ${Math.round(d.latePenalty * 100)}% to Part B for every full year missed, for life.`) : null,
    next ? ui.row(ui.h("a", { class: "btn", href: next.href }, next.label)) : null));
  // not ready: the shared block (needs.js), and the lesson behind "How this is worked out"
  if (!d.ready) {
    root.append(ui.card(null, ...needsFirst(ui, d.missing, NEEDS_LEAD, () => [ui.h("p", {}, NEEDS_LEAD), ui.row(ui.h("a", { class: "btn", href: "#/retirement/projection" }, "Will the money last? \u203a"))])));
    root.append(parts(ctx, { id: "lines", kind: "how", body: [lesson()] }));
    return;
  }

  root.append(ui.card("What it costs", ui.row(
    ui.stat("Over retirement", money(d.lifetime), "all premiums, today's dollars"),
    ui.stat("Income surcharge", d.surcharge > 0 ? money(d.surcharge) : "None", d.surcharge > 0 ? `in ${d.surchargeYears} year${d.surchargeYears === 1 ? "" : "s"}` : "on the plan's income"),
  ), // the month's cost is the headline now (p8-medicare-first): the deductible and the supplement note stay here
    ui.h("p", { class: "muted small" }, `On top of the premiums: the Part B deductible of ${money(d.deductible)} a year when you use it.${d.supplementDefault ? ` You have not entered a supplement, so the page uses the ${d.supplementYear} national average for Medigap Plan G; type yours below.` : d.supplement ? "" : " You entered $0 for a supplement, so none is counted."}`),
    // health costs set to rise faster than prices: why the total is more than the months above times the years (never shown with prices)
    d.healthGrowth ? ui.h("p", { class: "muted small" }, `${healthGrowthWords(d.healthGrowth)} `, ui.h("a", { href: "#/system/assumptions?show=health", style: "display:inline-block;padding:13px 6px;margin:-13px -6px" }, "Change it")) : null,
    // what is not counted, in one plain sentence (seventh pass)
    ui.h("p", { class: "muted small" }, "Not counted: what you pay at the pharmacy, dental care, glasses, hearing aids and long-term care.")));

  // a husband or wife 65 or over who has stopped while the other still works: their Medicare is counted unless a plan through
  // that job covers them (retirement.medicare.jobCoversSpouse; review 2026-11-06, seventh pass: it was taken for granted)
  // (verify 2026-11-06: not when Will the money last? adds no health cover at all, "my spending figure already includes health
  // cover": it said that page counts their Medicare; still shown while the tick is on, so it can be taken off)
  const sy = d.spouseYears ?? [];
  if ((sy.length && !d.healthIncluded) || d.jobCoversSpouse) {
    const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
    const names = [...new Set(sy.flatMap((y) => y.names))], worker = sy[0]?.worker ?? null;
    // the people in a sentence: "you" for the unnamed first adult, and several with you among them are "you" too
    const who = list(names.map(nameIn)), many = names.length > 1, withYou = names.some(isYou);
    const are = many || isYou(names[0]) ? "are" : "is", them = many ? (withYou ? "you" : "them") : nameIn(names[0]), their = many ? (withYou ? "your" : "their") : nameOf(names[0]);
    const w = worker === null ? null : nameIn(worker), works = verbFor(worker, "works", "work"), job = worker === null ? "" : `${nameOf(worker)} job`;
    // the years as the projection says them (spouseWords): "2029", "2053 and 2054", "2026 to 2029"; years apart are listed
    const ys = sy.map((y) => y.year), apart = ys.some((y, i) => i > 0 && y !== ys[i - 1] + 1);
    const yrs = !ys.length ? "" : apart ? list(ys.map(String)) : ys.length === 1 ? `${ys[0]}` : ys.length === 2 ? `${ys[0]} and ${ys[1]}` : `${ys[0]} to ${ys.at(-1)}`;
    const box = ui.h("input", { type: "checkbox", checked: d.jobCoversSpouse ? true : null, onChange: (e) => {
      const on = e.target.checked;
      const whose = names.length ? (many && !withYou ? `${who}'s Medicare` : `${their} Medicare`) : "Medicare";
      pending = on ? `Saved: ${whose} is left out while ${w ?? "a husband or wife"} still ${w ? works : "works"}.` : `Saved: ${whose} is counted from 65.`;
      store.update((p) => { p.retirement = p.retirement ?? {}; p.retirement.medicare = { ...(p.retirement.medicare ?? {}) }; if (on) p.retirement.medicare.jobCoversSpouse = true; else delete p.retirement.medicare.jobCoversSpouse; });
    } });
    root.append(ui.card("Health insurance through a job",
      sy.length ? ui.h("p", {}, `In ${yrs} ${who} ${are} 65 or over while ${w} still ${works}. ${d.healthIncluded ? "Will the money last? adds no health insurance now: you said your spending figure already includes it." : d.jobCoversSpouse ? `You said a plan through ${job} covers ${them}, so Will the money last? leaves ${their} Medicare out ${ys.length === 1 ? "that year" : "in those years"}.` : `Will the money last? counts ${their} Medicare ${ys.length === 1 ? "that year" : "in those years"} unless you say a plan through ${job} covers ${them}.`}`) : ui.h("p", {}, "Nobody is 65 or over while a husband or wife still works in your plan now."),
      ui.h("label", { style: { display: "flex", gap: "10px", alignItems: "center", minHeight: "44px", fontSize: "var(--fs-sm)" } }, box, ui.h("span", {}, sy.length ? `A plan through ${job} covers ${who}` : "A plan through a husband's or wife's job covers the one who is 65 or over")),
      ui.h("p", { class: "muted small" }, "Check with the plan first: when the employer has fewer than 20 workers, Medicare usually has to pay first.")));
  }

  // the surcharge: what sets it and the years it bites
  const surcharge = ui.card("The income surcharge (IRMAA)");
  const rule = ui.h("p", {}, "Each year's premiums follow your income on the tax return from two years before: 2026's premiums follow 2024's income. A Roth conversion, a large required withdrawal or selling something big can push you over a line for one year.");
  if (d.roomNow) surcharge.append(ui.h("p", {}, d.roomNow.room > 0 ? `In ${d.roomNow.year} (the income that sets ${d.roomNow.premiumYear}'s premiums) the plan's income is about ${money(d.roomNow.room > 0 ? tiersFor(d.status)[0][0] - d.roomNow.room : 0)}: ${money(d.roomNow.room)} under the first line.` : `In ${d.roomNow.year} the plan's income is already over the first line.`));
  if (d.firstSurcharge) surcharge.append(ui.h("p", { class: "mc-warn" }, `The first surcharge is in ${d.firstSurcharge.year}, from ${d.firstSurcharge.magiYear}'s income: about ${money(d.firstSurcharge.over)} over the first line${d.firstSurcharge.conversion > 1 ? `, with a Roth conversion of about ${money(d.firstSurcharge.conversion)} that year` : ""}.`));
  // the tiers, the household's own marked
  const used = new Set(d.years.map((y) => y.tier));
  const t = tiersFor(d.status);
  // simple first (docs/OPTIONAL.md): the answer stays; the rule, the lines and what income counts go in the parts card below
  const lines = [rule, ui.h("h3", { style: { margin: "12px 0 4px" } }, `The lines for ${d.status === "married_joint" ? "a joint return" : d.status === "married_separate" ? "married filing separately" : "a single return"} (${d.year})`),
    ui.h("ul", { class: "mc-list" }, t.map(([upTo, b, dAdd], i) => ui.h("li", { class: used.has(i) ? "on" : null }, ui.h("span", {}, i === 0 ? `Up to ${money(upTo)}` : upTo === Infinity ? `Over ${money(t[i - 1][0])}` : `${money(t[i - 1][0])} to ${money(upTo)}`, ui.h("span", { class: "mc-s" }, used.has(i) ? "your plan reaches this" : "")), ui.h("b", {}, `${cents(b)} + ${cents(dAdd)}`, ui.h("span", { class: "mc-s" }, "Part B + drug surcharge")))) ),
    ui.h("p", { class: "muted small" }, "The income Medicare uses is your total income on the tax return before deductions (line 11 of Form 1040, \"adjusted gross income\"), plus any tax-free interest. The lines rise with prices every year, except the top one ($500,000; $750,000 joint), which starts rising in 2028; the plan keeps them in today's dollars. A life-changing event (retiring, a spouse's death) lets you ask Social Security to use a more recent year: form SSA-44.")];
  if (!d.roomNow && !d.firstSurcharge) surcharge.append(rule);   // no answer line: the rule is the card's one sentence
  const linesPart = { id: "lines", kind: "how", says: `${t.length} income lines`, body: [lesson(), ...(d.roomNow || d.firstSurcharge ? lines : lines.slice(1))] };
  root.append(surcharge);

  // the years on Medicare, one line each: six, then "N more years" (docs/OPTIONAL.md R19; it used to show 12 and a count)
  root.append(ui.card("Year by year", ...rest(ctx, { id: "years", items: d.years, noun: "years", one: "year", list: "mc-list", row: (y) => ui.h("li", {}, ui.h("span", {}, `${y.year}`, ui.h("span", { class: "mc-s" }, `${y.enrolled} on Medicare; ${y.magiYear} income ${money(y.magiReal)}`)), ui.h("b", { class: y.tier > 0 ? "mc-warn" : null }, money(y.totalYearly), ui.h("span", { class: "mc-s" }, y.tier > 0 ? `+${money(y.surchargeYearly)} surcharge` : "a year"))) }),
    d.taxMode !== "brackets" ? ui.h("p", { class: "muted small" }, "The income is worked out through the federal brackets for this page, even though your plan uses a flat tax rate.") : null));

  // the premiums to plan for
  const m = plan.retirement?.medicare ?? {};
  // one card of quiet rows (S2): "Set my own numbers" (what you typed counted in its status; open on the draw after a save),
  // then "How this is worked out" with the surcharge's rule, its lines and what income counts
  const typed = [m.partDPremium, m.supplementPremium].filter((x) => x !== null && x !== undefined && x !== "").length;
  root.append(parts(ctx, { id: "premiums", kind: "own", ...(typed ? { set: typed } : { says: "national averages" }), open: premiumsOpen, holds: ["partDPremium", "supplementPremium"], body: [
    ui.h("p", { class: "muted small" }, `Your plans' premiums: a drug plan ${cents(d.partD)} and a supplement ${cents(d.supplement)} a month now.`),
    ui.form([
      { key: "partDPremium", label: "Drug plan (Part D) premium a month", type: "money", min: 0, help: `leave blank to use the national base premium, ${cents(PART_D_BASE)} in ${YEAR} (${cents(PART_D_BASE_NEXT.amount)} in ${PART_D_BASE_NEXT.year})` },
      { key: "supplementPremium", label: "Supplement (Medigap) or Advantage plan premium a month", type: "money", min: 0, help: `a supplement covers what Medicare does not; an Advantage plan replaces Parts A and B. Empty: ${cents(MEDIGAP_G.monthly)}, the national average for Medigap Plan G in ${MEDIGAP_G.year}; 0 if you pay none` },
    ], { partDPremium: m.partDPremium ?? "", supplementPremium: m.supplementPremium ?? "" }, (v) => {
      pending = "Saved.";
      premiumsOpen = true;
      store.update((p) => { p.retirement = p.retirement ?? {}; p.retirement.medicare = { ...(p.retirement.medicare ?? {}), partDPremium: v.partDPremium ?? null, supplementPremium: v.supplementPremium ?? null }; });
    }, { submitLabel: "Save" })] }, linesPart));
  premiumsOpen = false;
  // "More on this" as questions with each page's name (j85 item 3), never the hero button's own address
  root.append(links(ctx, MORE.filter((r) => r.href !== next?.href)));
}

const MORE = [
  { href: "#/retirement/roth-conversions", ask: "Would a Roth move lower the surcharge?", says: "Roth conversions" },
  { href: "#/retirement/healthcare", ask: "And before 65?", says: "Healthcare before 65" },
  { href: "#/retirement/projection", ask: "Will the money last?" },
];
// the purpose line above the shared block while the plan cannot answer yet
export const NEEDS_LEAD = "What Medicare costs you each year, and the years a higher income adds a surcharge.";

/** The hero's headline with people on file: the cost a month for each person, from compute (eachMonthly). */
export function headline(d, cents) {
  return `Medicare from 65 costs ${d.people.length === 1 ? "you" : "each of you"} about ${cents(eachMonthly(d))} a month`;
}
/** The lede under it: the parts of that figure and the surcharge in one sentence (the supplement marked while it is our guess). */
export function lede(d, cents) {
  const sup = d.supplement ? ` and a supplement about ${cents(d.supplement)}${d.supplementDefault ? " (our guess)" : ""}` : "";
  const tail = d.ready ? (d.surchargeYears > 0 ? `a higher income adds a surcharge in ${d.surchargeYears} ${d.surchargeYears === 1 ? "year" : "years"}` : "your income adds no surcharge") : "a higher income costs more";
  return `Part B ${cents(d.partB)}, a drug plan about ${cents(d.partD)}${sup}, in ${d.year}; ${tail}.`;
}
/** The lede with nobody on file. */
export const ledeEmpty = (d, cents) => `Medicare starts at 65. Part B costs ${cents(d.partB)} a month in ${d.year} and a drug plan about ${cents(d.partD)}; a higher income costs more.`;
/** The hero's one filled button when the page answers: { href, label }. */
export function nextStep(d) {
  if (d.surchargeYears > 0) return { href: "#/retirement/roth-conversions", label: "Lower the income surcharge \u203a" };
  if (d.people.some((p) => p.age === null || p.age < 65)) return { href: "#/retirement/healthcare", label: "Health costs before 65 \u203a" };
  return { href: "#/retirement/projection", label: "Will the money last? \u203a" };
}
