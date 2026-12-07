// modules/cashflow/paycheck/view.js -- DOM only. Each earner's paycheck as a pay stub in plain words: pay, what comes out
// before tax, the taxes, what comes out after, the take-home; where each $100 goes, when Social Security stops and the
// extra Medicare starts, what the employer adds; the W-4 and the deductions in a fold.
import { compute, W4_STATUSES, PERIOD_OF, w4Title, bankOf } from "./compute.js";
import { compute as computeIncome } from "../income/compute.js";
import { nameOf, NameOf, NameIn, verbFor } from "../../../core/words.js";
import { part, parts, links } from "../../../core/ui/more.js";

let pending = null;   // the confirmation shown on the next render
let savedFor = null;   // { id, was }: a paycheck's W-4 section was saved; the next render says its new take-home (x-3)
let openFold = null;  // the person whose fold was just saved stays open

const STYLE = `
.pc-root .pc-lines { list-style: none; margin: 0; padding: 0; }
.pc-root .pc-lines li { display: flex; justify-content: space-between; gap: 12px; padding: 7px 0; border-bottom: 1px solid var(--line); font-size: var(--fs-sm); }
.pc-root .pc-lines li:last-child { border-bottom: 0; }
.pc-root .pc-lines li span:last-child { white-space: nowrap; font-variant-numeric: tabular-nums; }
.pc-root .pc-lines .pc-tot { font-weight: 700; }
.pc-root .pc-lines .pc-head { color: var(--muted); font-size: var(--fs-xs, 12px); text-transform: uppercase; letter-spacing: .04em; padding-top: 12px; }
.pc-root .pc-say { margin: 8px 0; }
`;
const STATE_FIELD = Symbol("state");   // where the state tax box goes in the form's order (it is built per earner)
const EVERY = { 52: "every week", 26: "every two weeks", 24: "twice a month", 12: "every month" };
const everyOf = (p) => `${EVERY[p.paychecks] ?? `${p.paychecks} times a year`}${p.paychecksFrom === "assumed" ? " (our guess)" : ""}`;

/**
 * The headline (ue-e2 item 3, one sentence per case): one earner "About $4,542 lands in your account each payday."; two or
 * more "About $10,799 lands in your account each month." (each earner's take-home over the year divided by 12, rounded to
 * the dollar as their own lines say it, then added: e2-G4, the headline was $1 off its own lines; one word, "account", for
 * both: e2-P11).
 */
export function headWords(d, money) {
  const ps = d.people ?? [];
  if (ps.length === 1) return `About ${money(ps[0].net)} lands in your account each payday.`;
  return `About ${money(ps.reduce((t, p) => t + Math.round(p.monthly), 0))} lands in your account each month.`;
}
/**
 * Two or more earners beside other income (p2-take-home-four-numbers): the headline says it counts paychecks only, "About
 * $10,799 a month lands in your account from your paychecks." (the same figure as headWords: each line rounded, then added).
 */
export function bankWords(paychecks, money) {
  return `About ${money(paychecks)} a month lands in your account from your paychecks.`;
}
/**
 * The line under the earners when other income reaches the bank too (bankOf().other >= 1): Income's "reaches your bank" figure,
 * named as Income's when Income draws it; business income is said to be before its tax. No amount for the other income itself
 * (paychecks + other would read $1 off Income's figure: the lines are rounded).
 */
export function otherWords(b, business, money) {
  // (two words shorter than the brief's "before its tax, about": the page's word budget is 160)
  return `With ${business ? "business income before tax" : "other income"}, ${money(b.bank)} a month reaches your bank${b.onIncome ? ", as on Income" : ""}.`;
}
/**
 * The page with no paycheck to show (p2-paycheck-self-employed-empty), from the Income page's active lines (one-time left out):
 * "business" every one is business income; "other" income but no pay from a job; "none" nothing comes in today.
 */
export function noPayCase(inc) {
  const lines = (inc.active ?? []).filter((x) => x.period !== "once");
  if (lines.length && lines.every((x) => x.type === "business")) return "business";
  if (lines.length && !lines.some((x) => x.type === "salary")) return "other";
  return "none";
}

/** Where the page's own fold is named in its words (e2-P6: they named "Make it match my pay stub" and "Riley: W-4 and
 * deductions", folds that do not exist): "Set my own numbers", and with two earners, whose. */
export const ownFold = (p, n = 1) => `"Set my own numbers"${n > 1 ? ` under ${NameOf(p.name)} paycheck` : ""}`;
/** One line per earner: "Ana takes home $2,888 every two weeks (pay $3,900), about $6,257 a month." */
export function earnerWords(p, money, n = 1) {
  const month = p.paychecks === 12 && Math.abs(p.monthly - p.net) < 1 ? "" : `, about ${money(p.monthly)} a month`;
  const who = n > 1 ? `${NameIn(p.name)} ${verbFor(p.name, "takes", "take")} home` : "Take-home";
  return n > 1 ? `${who} ${money(p.net)} ${everyOf(p)} (pay ${money(p.gross)})${month}.` : `${who} ${money(p.net)} ${everyOf(p)} from pay of ${money(p.gross)}${month}.`;
}
/** "tax $542, savings and benefits $470" under "Taken out". */
export const takenWords = (tax, other, money) => `tax ${money(tax)}${other >= 0.5 ? `, savings and benefits ${money(other)}` : ""}`;
/** Two or more earners on joint W-4s with Step 2 empty and no typed federal tax: each employer may take too little. */
export const twoJobsW4 = (d) => (d.people ?? []).filter((x) => x.federal.from === "estimate" && x.federal.w4.status === "married_joint" && !x.federal.w4.step2).length > 1;

/** "Of your pay, 18% goes in tax, 7% into savings, and 75% reaches your account." (the per-$100 shares, as percents) */
export const sharesWords = (sh) => `Of your pay, ${sh.taxes}% goes in tax${sh.saved ? `, ${sh.saved}% into savings` : ""}${sh.benefits ? `, ${sh.benefits}% to benefits` : ""}, and ${sh.net}% reaches your account.`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const cents = (n) => fmt.money(Math.round(n * 100) / 100, cur, "en-US", 2);
  const today = fmt.today();
  const d = compute(plan, { today });
  const root = ui.h("div", { class: "pc-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  // the take-home the save changed, said in the green line (and so in the shell's bottom copy): the figure is far above the Save
  if (pending && savedFor) {
    const now = (d.people ?? []).find((x) => x.id === savedFor.id);
    if (now && Number.isFinite(now.net)) pending = `${pending.replace(/\.$/, "")}: take-home is now ${money(now.net)} a paycheck${Number.isFinite(savedFor.was) && Math.abs(now.net - savedFor.was) >= 1 ? ` (was ${money(savedFor.was)})` : ", as before"}.`;
  }
  savedFor = null;
  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }

  if (!d.ready) {
    const btn = (href, words) => ui.row(ui.h("a", { class: "btn", href }, words));
    if (d.why === "no-person") {
      root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Your paycheck, from pay to take-home"),
        ui.h("p", { class: "lede" }, "What comes out of each paycheck and why: savings and benefits before tax, federal and state income tax, Social Security and Medicare, and what is left for you."),
        ui.h("p", { class: "muted small" }, "Your pay is on the Income page, but not as an adult's: open it there and set Whose to the person paid."),
        btn("#/cashflow/income", "Open Income")));
      return;
    }
    // three cases, each said as what it is (p2-paycheck-self-employed-empty): self-employed pay has no paycheck; a pension or
    // Social Security is not pay from a job; nothing yet
    const inc = computeIncome(plan, { today });
    const kind = noPayCase(inc);
    root.append(kind === "business"
      ? ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "No paycheck: nobody takes tax out of self-employed pay."),
        ui.h("p", { class: "lede" }, "You pay that tax yourself, four times a year."),
        btn("#/taxes/self-employment", "See what to set aside \u203a"))
      : kind === "other"
        ? ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "No pay from a job in your plan, so there is no paycheck to show."),
          ui.h("p", { class: "lede" }, `What comes in, ${money(inc.monthly)} a month before tax, is on Income.`),
          btn("#/cashflow/income", "Open Income"))
        : ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "No pay from a job yet."),
          ui.h("p", { class: "lede" }, "What comes out of each paycheck (savings, benefits, taxes) and what is left for you."),
          ui.h("p", { class: "muted small" }, "Add your pay on the Income page as \"Pay from a job\", with how often you are paid."),
          btn("#/cashflow/income", "Open Income")));
    return;
  }
  // ---------------------------------------------------------------- the answer first (ue-e2 item 3, p2-paycheck-redesign)
  const twoW4 = twoJobsW4(d);
  // what else reaches the bank (p2-take-home-four-numbers): the headline counts paychecks only; Income's figure counts every
  // income, so with other income the page says what it counts and gives Income's figure beside it (bankOf, compute.js)
  const b = bankOf(plan, { today });
  const withOther = b.other >= 1;
  const business = (computeIncome(plan, { today }).active ?? []).some((x) => x.type === "business" && x.period !== "once");
  const hero = ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, withOther && d.people.length > 1 ? bankWords(b.paychecks, money) : headWords(d, money)),
    ...d.people.map((p) => ui.h("p", { class: "lede" }, earnerWords(p, money, d.people.length))),
    withOther ? ui.h("p", { class: "lede" }, otherWords(b, business, money)) : null,
    // two jobs on joint W-4s with Step 2 empty: one amber line where the answer is, the rest one tap away (How this is worked out);
    // its way on is the page's one filled button right under it (p2-take-home-four-numbers: it had its own outlined button)
    twoW4 ? ui.notice("warn", "Two jobs: your employers may take too little tax.") : null,
    ui.row(ui.h("a", { class: "btn", href: "#/taxes/withholding" }, "Check the tax from my pay \u203a")));
  root.append(hero);

  for (const p of d.people) {
    const line = (label, amount, opts = {}) => ui.h("li", { class: opts.total ? "pc-tot" : null }, ui.h("span", {}, label), ui.h("span", {}, `${opts.minus ? "−" : ""}${cents(amount)}`));
    const head = (label) => ui.h("li", { class: "pc-head" }, ui.h("span", {}, label));
    const fedLabel = p.federal.from === "estimate" ? "Federal income tax (estimate)" : p.federal.from === "withholding" ? "Federal income tax (Withholding check)" : "Federal income tax";
    const stateLine = p.state.from === "typed" ? line("State income tax", p.state.amount, { minus: true })
      : p.state.from === "rate" && p.state.amount > 0.005 ? line("State income tax (about)", p.state.amount, { minus: true })
      : p.state.from === "no-tax" ? line("State income tax (none in your state)", 0) : null;
    const stub = ui.h("ul", { class: "pc-lines" },
      line("Pay", p.gross),
      p.pretax.length ? head("Before tax") : null,
      ...p.pretax.map((x) => line(x.label, x.amount, { minus: true })),
      head("Taxes"),
      line(fedLabel, p.federal.amount, { minus: true }),
      line("Social Security", p.ss, { minus: true }),
      line("Medicare", p.medicare, { minus: true }),
      stateLine,
      p.aftertax.length ? head("After tax") : null,
      ...p.aftertax.map((x) => line(x.label, x.amount, { minus: true })),
      line("Take-home", p.net, { total: true }));
    const year = [];
    if (p.ssStopsAfter && p.ssStopsAfter < p.paychecks) year.push(`Social Security stops after paycheck ${p.ssStopsAfter} of the year, once this job's pay reaches the year's limit, so the last ${p.paychecks - p.ssStopsAfter} take home about ${money(p.ss)} more.`);
    if (p.extraMedicareFrom && p.extraMedicareFrom <= p.paychecks) year.push(`From paycheck ${p.extraMedicareFrom}, Medicare also takes an extra 0.9% of the pay above $200,000 for the year.`);
    if (p.jobs > 1) year.push(`With ${p.jobs} jobs, each employer takes Social Security on its own pay up to the year's limit; anything paid above it in total comes back on the tax return.`);
    if (p.employer.match > 0.5 || p.employer.hsa > 0.5) year.push(`On top of this, the employer puts ${[p.employer.match > 0.5 ? `${money(p.employer.match)} into the 401(k)` : null, p.employer.hsa > 0.5 ? `${money(p.employer.hsa)} into the HSA` : null].filter(Boolean).join(" and ")} each paycheck, and pays its own ${money(p.employer.payroll)} of Social Security and Medicare.`);
    else year.push(`The employer also pays its own ${money(p.employer.payroll)} of Social Security and Medicare for you each paycheck.`);
    const w4Name = W4_STATUSES[p.federal.w4.status];
    const method = p.federal.from === "estimate"
      ? `The page works out the federal tax the way payroll does (IRS Publication 15-T), for a W-4 marked "${w4Name}"${p.federal.w4.step2 ? " with the two-jobs box checked" : ""}${p.federal.w4.credits || p.federal.w4.otherIncome || p.federal.w4.deductions || p.federal.w4.extra ? " and the amounts you typed" : ", nothing else filled in"}. Type the figure from your pay stub under ${ownFold(p, d.people.length)} to make it exact.`
      : p.federal.from === "withholding" ? (Math.abs(p.federal.amount - p.federal.estimate) < 0.5 ? `The federal tax is the figure on the Withholding check page, ${cents(p.federal.amount)}; it matches the IRS method for a W-4 marked "${w4Name}".` : `The federal tax is the figure on the Withholding check page; the IRS method gives ${cents(p.federal.estimate)} for a W-4 marked "${w4Name}". Set the W-4 under ${ownFold(p, d.people.length)}, in "More options", to use that instead.`) : `The federal tax is the figure from your pay stub; the IRS method gives ${cents(p.federal.estimate)} for the W-4 you set.`;
    // put this paycheck's federal tax on the Withholding check page, with the pay period that matches the paychecks counted here
    const period = p.federal.period;
    const send = period && p.federal.from !== "withholding" && (!p.federal.onPageMatches || Math.abs((p.federal.onPage ?? 0) - p.federal.amount) > 0.5)
      ? [ui.row(ui.button(`${p.federal.onPage ? "Update" : "Use"} ${cents(p.federal.amount)} on the Withholding check page`, () => {
        pending = `The Withholding check page now counts ${cents(p.federal.amount)} of federal tax from each of ${nameOf(p.name)} ${p.paychecks} paychecks.`;
        store.update((q) => { q.taxes = q.taxes ?? {}; q.taxes.withholding = q.taxes.withholding ?? {}; q.taxes.withholding[p.key] = { perPaycheck: Math.round(p.federal.amount * 100) / 100, period }; });
      }, { class: "secondary" })), ui.h("p", { class: "muted small" }, p.federal.onPage ? `It now has ${cents(p.federal.onPage)}${p.federal.onPageMatches ? "" : " for a different number of paychecks"}.` : "So that page can say whether the year's paychecks cover the year's tax.")]
      : p.federal.from === "withholding" && p.federal.onPage ? [ui.h("p", { class: "muted small" }, `Sent to the Withholding check page: ${cents(p.federal.onPage)} a paycheck.`)] : [];
    const taken = p.gross - p.net, tax = p.taxesTotal, other = Math.max(0, taken - tax);
    const card = ui.card(`${NameOf(p.name)} paycheck`, ui.h("ul", { class: "page-list" },
      ui.h("li", {}, ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, "Pay")), ui.h("span", { class: "st amount" }, money(p.gross))),
      ui.h("li", {}, ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, "Taken out"), other >= 0.5 ? ui.h("div", { class: "d" }, takenWords(tax, other, money)) : null), ui.h("span", { class: "st amount" }, money(taken))),
      ui.h("li", {}, ui.h("span", { class: "body" }, ui.h("div", { class: "t", style: { fontWeight: "700" } }, "Take-home")), ui.h("span", { class: "st amount", style: { fontWeight: "700" } }, money(p.net)))),
    // in shares, not dollars: "Hide amounts" masks every "$" figure, and "Of every $••• of pay: $••• goes in tax" said
    // nothing (ue-e2 look pass, 2026-11-30); a share shows no amount
    ui.h("p", { class: "pc-say" }, sharesWords(p.shares)));
    root.append(card);
    // the W-4 and the deductions
    const s = plan.whatIfs?.paycheck?.[p.id] ?? {};
    const fields = [
      // the three a person is sent here for first (how often paid, the two taxes on the stub); the W-4 and the deductions
      // under the form's own quiet "More options" (e2-P14: sixteen boxes at once), open by itself when one holds something
      { key: "paychecks", label: "Paychecks a year", type: "select", options: [{ value: "", label: `As on Income (${p.paychecksFrom === "assumed" ? "26 assumed" : p.paychecks})` }, { value: "52", label: "52: every week" }, { value: "26", label: "26: every two weeks" }, { value: "24", label: "24: twice a month" }, { value: "12", label: "12: every month" }] },
      { key: "federal", label: "Federal income tax on your pay stub, a paycheck", type: "money", min: 0, help: "leave blank to work it out from the W-4 under More options" },
      STATE_FIELD,
      { key: "w4Status", label: "W-4: filing status (Step 1c)", type: "select", options: [{ value: "", label: `As the household files (${W4_STATUSES[d.w4Default] ?? "single"})` }, ...Object.entries(W4_STATUSES).map(([value, label]) => ({ value, label }))] },
      { key: "step2", label: "W-4: the two-jobs box in Step 2 is checked", type: "checkbox" },
      { key: "credits", label: "W-4 Step 3: credits for children and others, a year", type: "money", min: 0 },
      { key: "otherIncome", label: "W-4 Step 4(a): other income, a year", type: "money", min: 0 },
      { key: "deductions", label: "W-4 Step 4(b): deductions, a year", type: "money", min: 0 },
      { key: "extra", label: "W-4 Step 4(c): extra withheld, a paycheck", type: "money", min: 0 },
      { key: "health", label: "Health, dental and vision insurance, a paycheck", type: "money", min: 0, help: "what your pay stub takes before tax" },
      { key: "hsa", label: "Health savings account (HSA), a paycheck", type: "money", min: 0, help: "leave blank to use the HSA and FSA page, the plan's HSA saving or Benefits elections" },
      { key: "fsa", label: "Health spending account (FSA), a paycheck", type: "money", min: 0, help: "leave blank to use the HSA and FSA page or Benefits elections" },
      { key: "dcfsa", label: "Child care spending account, a paycheck", type: "money", min: 0, help: "leave blank to use Benefits elections" },
      { key: "commuter", label: "Transit and parking, a paycheck", type: "money", min: 0, help: "leave blank to use Benefits elections" },
      { key: "roth", label: "Roth 401(k), a paycheck", type: "money", min: 0, help: "taken after tax" },
      { key: "afterTax", label: "Other deductions after tax, a paycheck", type: "money", min: 0, help: "union dues, life insurance above $50,000, a loan from the 401(k)" },
    ].map((f) => (f === STATE_FIELD ? { key: "state", label: "State income tax on your pay stub, a paycheck", type: "money", min: 0, help: p.state.from === "rate" ? `leave blank to use the State tax page's figure, about ${(p.state.rate * 100).toFixed(2)}% of pay` : p.state.from === "no-tax" ? "your state has no income tax" : "leave blank to use the State tax page under Taxes" }
      : ["paychecks", "federal"].includes(f.key) ? f : { ...f, more: true }));
    const values = { ...s, paychecks: s.paychecks ? String(s.paychecks) : "", w4Status: W4_STATUSES[s.w4Status] ? s.w4Status : "", step2: !!s.step2 };
    const typed = Object.keys(s).some((k) => s[k] !== null && s[k] !== "" && s[k] !== false && s[k] !== undefined);
    const setN = Object.keys(s).filter((k) => s[k] !== null && s[k] !== "" && s[k] !== false && s[k] !== undefined).length;
    card.append(ui.h("div", { class: "folds" },
      part(ctx, { id: `stub-${p.id}`, kind: "item", title: "The whole pay stub", says: "to the cent", body: () => [stub, ...year.map((x) => ui.h("p", { class: "muted small" }, x)), ui.h("p", { class: "muted small" }, method), ...send] }),
      part(ctx, { id: `w4-${p.id}`, kind: "own", set: typed ? setN : 0, open: openFold === p.id || undefined, holds: fields.map((f) => f.key),
        body: () => [ui.h("p", { class: "muted small" }, "Copy these from the pay stub and the W-4 you gave your employer. Anything left empty comes from the rest of the plan."),
          ui.form(fields, values, (v) => {
            openFold = p.id; pending = `${NameOf(p.name)} paycheck saved.`; savedFor = { id: p.id, was: p.net };
            store.update((q) => {
              q.whatIfs = q.whatIfs ?? {}; q.whatIfs.paycheck = q.whatIfs.paycheck ?? {};
              q.whatIfs.paycheck[p.id] = { ...v, paychecks: v.paychecks ? Number(v.paychecks) : null, w4Status: v.w4Status || null, step2: !!v.step2 };
            });
          }, { submitLabel: "Save", moreLabel: "More options: the W-4 and deductions" })] })));
  }
  // the notes the page has for the household (W-4s, local tax, bonuses, assumed paychecks): one tap away, said in full
  const how = parts(ctx, { id: "how", kind: "how", body: () => [
    ui.h("p", {}, "Take-home is the pay on each paycheck, less what comes out before tax (401(k), health insurance and the like), the taxes payroll takes (federal income tax, Social Security, Medicare and your state's), and what comes out after tax. A month is the year's take-home divided by 12."),
    // a note that names the fold by its old title says the one on the page (e2-P6)
    ...d.notes.map((n) => ui.h("p", {}, d.people.reduce((t, p) => t.split(`"${w4Title(p.name)}"`).join(ownFold(p, d.people.length)), n))),
  ] });
  if (how) root.append(how);
  const deeper = links(ctx, [
    // (the Withholding check is the hero's button: never twice)
    { href: "#/career/benefits", ask: "Am I getting everything from my benefits?", says: "Work benefits" },
    { href: "#/cashflow/budget", ask: "How much can each kind of spending take?", says: "Budget" },
  ]);
  if (deeper) root.append(deeper);
}
