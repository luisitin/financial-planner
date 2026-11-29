// modules/cashflow/budget-percent/view.js -- DOM only. Income after tax split three ways (needs, wants, savings) against
// the 50/30/20 rule or the household's own split: a bar for each against its target, what to change first, the bills in
// each group (with a button to move one between needs and wants), and the split to aim for in a fold. The folds are parts
// (core/ui/more.js, docs/OPTIONAL.md): each group's bills a row of its own card, the split to aim for and how this is
// worked out in one parts card.
import { compute, PRESETS, taxesListedWords } from "./compute.js";
import { part, parts, links } from "../../../core/ui/more.js";
import { namesOf as namesOfCouple } from "../shared-costs/compute.js";
import { nameIn, NameIn } from "../../../core/words.js";

let pending = null;   // the confirmation shown on the next render
// the folds open before a save stay open after it, with the one just used (CF-4: one name, so every other open section shut)
const openFolds = new Set();
const remember = (root, also) => { openFolds.clear(); for (const d of root.querySelectorAll("details")) if (d.dataset?.part && d.open) openFolds.add(d.dataset.part); if (also) openFolds.add(also); };
const kept = (id) => (openFolds.has(id) ? true : undefined);   // part()'s `open`: true for a reason, else the part's own way

const STYLE = `
.bp-root .bp-bar { position: relative; height: 12px; border-radius: 6px; background: var(--line); overflow: hidden; margin: 6px 0 2px; }
.bp-root .bp-fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 6px; background: var(--accent); }
.bp-root .bp-fill.over { background: var(--warn); }
.bp-root .bp-mark { position: absolute; top: -2px; bottom: -2px; width: 2px; background: var(--text); opacity: .55; }
.bp-root .bp-say { margin: 8px 0; }
`;
const PRESET_LABEL = { "50-30-20": "50 / 30 / 20 (the usual rule)", "60-20-20": "60 / 20 / 20 (high housing costs)", "70-20-10": "70 / 20 / 10 (getting by first)", own: "My own split" };

/**
 * Why the month's state tax is not the State tax page's (gap #40): the month works the state out from its own brackets and its
 * rules for retirement income, the State page still uses one rate on all income. One sentence (R5), only when the two differ.
 */
export const stateWhy = (m, money) => `${m.stateName} income tax here, ${money(m.state)} a month, follows the state's own rules, such as the income it does not tax; the State tax page still uses one rate on all your income, which would come to ${money(m.statePage)} a month.`;

/**
 * The headline, one sentence per case (ue-e2 item 5; tests/ue-e2-month.test.mjs reads each):
 *   short      "You spend $1,200 a month more than you take home."
 *   needs      "Your must-pay bills take 71% of what comes in after tax: $702 a month over the usual 50%."
 *   wants      "Everything else takes 38% of what comes in after tax: $240 a month over the 30% to aim for."
 *   savings    "You save 12% of what comes in after tax: $310 a month short of 20%."
 *   within     "Your must-pay bills take 40% of what comes in after tax. The usual limit is 50%, so you have room."
 * "What comes in after tax", not "take-home pay" (e2-P13): it counts every income and what pay puts into savings before it
 * reaches the account, so it is more than the Paycheck page's take-home; the fold "Your month after tax" says why.
 */
export function verdictWords(d, money) {
  const pct = (x) => `${Math.round(x * 100)}%`, T = d.targets, by = Object.fromEntries(d.buckets.map((b) => [b.key, b]));
  if (d.saving.short > 0.5) return `You spend ${money(d.saving.short)} a month more than you take home.`;
  if (!(d.month.afterTax > 0)) return "Taxes take all of this month's income, so there is nothing to split.";
  if (by.needs.status === "over") return `Your must-pay bills take ${pct(by.needs.share)} of what comes in after tax: ${money(by.needs.gap)} a month over the usual ${pct(T.needs)}.`;
  if (by.wants.status === "over") return `Everything else takes ${pct(by.wants.share)} of what comes in after tax: ${money(by.wants.gap)} a month over the ${pct(T.wants)} to aim for.`;
  if (by.savings.status === "under") return `You save ${pct(Math.max(0, by.savings.share))} of what comes in after tax: ${money(-by.savings.gap)} a month short of ${pct(T.savings)}.`;
  return `Your must-pay bills take ${pct(by.needs.share)} of what comes in after tax. The usual limit is ${pct(T.needs)}, so you have room.`;
}
/** Which group the headline speaks of (verdictWords' case), so the card under the bars says only what is new (e2-P7). */
export function verdictCase(d) {
  const by = Object.fromEntries(d.buckets.map((b) => [b.key, b]));
  if (d.saving.short > 0.5) return "short";
  if (!(d.month.afterTax > 0)) return "none";
  return by.needs.status === "over" ? "needs" : by.wants.status === "over" ? "wants" : by.savings.status === "under" ? "savings" : "within";
}
/** The lede when money is neither spent on Expenses nor saved (e2-P11: "has no job yet" was budgeting slang). */
export const unlistedWords = (amount) => `${amount} a month is not spent or saved anywhere in your plan: it counts as saved here.`;
/** In "Your month after tax": why it is more than the Paycheck page's take-home (e2-P13). */
export const versusPaycheck = "This is more than the Paycheck page's take-home: it counts every income, not only pay, and what your paychecks put into a 401(k) or other savings before the money reaches your account counts here as saved.";
/** The green line after moving a bill (ue-e2 item 5, p2-count-as-want-silent): what it changes, beyond this page. */
export const moveWords = (name, toNeed) => toNeed
  ? `${name} is a must-pay bill again, here and on Expenses (your emergency fund target counts it).`
  : `${name} no longer counts as a must-pay bill, here and on Expenses (your emergency fund target leaves it out).`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const pct = (x) => `${Math.round(x * 100)}%`;
  const d = compute(plan, { today: fmt.today() });
  const root = ui.h("div", { class: "bp-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  // a save's green line; "Count as a want" carries its Undo and stays until the next change (ue-e2 item 5)
  const said = pending; pending = null;
  const okLine = !said ? null : typeof said === "string" ? ui.notice("ok", said) : ui.notice("ok", said.text, { undo: said.undo, undone: (r) => { pending = ui.undoneWords(r, said.undone); } });
  if (okLine && typeof said === "string") setTimeout(() => okLine.remove(), 4000);

  if (!d.ready) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Needs, wants and savings"),
      ui.h("p", { class: "lede" }, "A simple way to check a budget: about half of what you take home after tax for the bills you must pay, up to 30% for everything else, and at least 20% saved."),
      ui.h("p", { class: "muted small" }, `It needs ${d.missing.map((m) => (m === "income" ? "what comes in (the Income page)" : "what you spend each month (the Expenses page)")).join(" and ")}.`),
      ui.row(...d.missing.map((m, i) => ui.h("a", { class: i ? "btn secondary" : "btn", href: m === "income" ? "#/cashflow/income" : "#/cashflow/expenses" }, m === "income" ? "Open Income" : "Open Expenses")))));
    return;
  }
  const short = d.saving.short > 0.5;
  // the careful month (Side income's "count on"): uneven pay above what you count on is left out, so a short month says so
  // and what a month that brings the Income page's amount leaves (review 2026-11-02), to the nearest $10 as every page says it
  // within $5 of $0 the full month "only just about breaks even" (saving.fullKind), never "about $0" (round 5)
  const held = d.month.held > 0.5, kind = d.saving.fullKind, about = d.saving.fullAbout;
  if (short) root.append(ui.notice("warn", held
    ? `Counting uneven pay at what you can count on, ${money(d.saving.short)} a month more goes out than comes in after tax. ${kind === "ahead" ? `A month that brings the Income page's amount leaves about ${money(about)}, so good months make up for lean ones; spending less makes a lean month safe.` : kind === "even" ? "Even a month that brings the Income page's amount only just about breaks even. Spend less, or put less toward goals for now." : `Even a month that brings the Income page's amount is about ${money(-about)} short. Spend less, or put less toward goals for now.`}`
    : `${money(d.saving.short)} a month more goes out than comes in after tax, so the savings and goals below cannot all happen. Spend less, or put less toward goals for now.`));
  for (const n of d.notes) root.append(ui.notice("info", n));
  if (d.month.bizExpenses > 0.5) root.append(ui.notice("info", `Business income is counted after the ${money(d.month.bizExpenses * 12)} a year of business expenses on the Self-employment page.`));
  if (d.taxesListed > 0.5) root.append(ui.notice("info", taxesListedWords(d, money)));

  // the month after tax and the three groups against their targets
  const m = d.month;
  const T = d.targets;
  // the verdict first, one sentence per case (ue-e2 item 5, p2-budget-percent-redesign)
  root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, verdictWords(d, money)),
    d.saving.unlisted && !short ? ui.h("p", { class: "lede" }, unlistedWords(money(d.saving.leftover))) : null));
  if (okLine) root.append(okLine);
  const head = part(ctx, { id: "month", kind: "item", title: "Your month after tax", says: `${money(m.afterTax)} a month`, card: true, body: () => [ui.row(
    ui.stat("After tax", money(m.afterTax), held ? "a month you can count on, to split three ways" : "a month, to split three ways"),
    ui.stat("Taxes", money(m.federal + m.payroll + m.state), `a month, out of ${money(m.gross)} of income`),
  ), ui.h("p", { class: "muted small" }, versusPaycheck), ui.h("p", { class: "muted small" }, `${m.federal < -0.5 ? `Federal income tax: a credit of ${money(-m.federal)} (the refundable child tax credit)` : `Federal income tax ${money(m.federal)}`}, Social Security and Medicare ${money(m.payroll)}${m.state > 0.5 ? `, state ${money(m.state)}` : m.stateKnown ? ", no state income tax" : ", state not counted"}, a month.${m.careLost > 0.5 ? ` The child care account would lose ${money(m.careLost)} a month (more than the care on Expenses for it to pay back), so that is taken off too.` : ""}${held ? ` Side income above what you count on, after its tax, ${money(m.held)} a month, is left out (Side income): a bonus to save when it comes.` : ""} Aiming for ${pct(T.needs)} needs, ${pct(T.wants)} wants, ${pct(T.savings)} savings${T.from === "50-30-20" ? ", the 50/30/20 rule" : ""}.`)] });
  // (taxes are how the month is worked out: one tap away, after the verdict and the groups)


  const split = m.afterTax > 0;   // nothing to split when taxes take everything: amounts only
  const records = ui.h("ul", { class: "records" }, d.buckets.map((b) => {
    const fill = Math.max(0, Math.min(1, b.share ?? 0));
    const bad = b.status === "over" || b.status === "under";
    return ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, b.label), ui.h("span", { class: "rec-value" }, b.share === null ? money(b.monthly) : `${pct(b.share)}`)),
      split ? ui.h("div", { class: "bp-bar", role: "img", "aria-label": `${b.label}: ${pct(b.share)} against ${pct(b.target)}` }, ui.h("div", { class: `bp-fill${bad ? " over" : ""}`, style: `width:${(fill * 100).toFixed(1)}%` }), ui.h("div", { class: "bp-mark", style: `left:calc(${(b.target * 100).toFixed(1)}% - 1px)` })) : null,
      ui.h("div", { class: "rec-sub" }, `${money(b.monthly)} a month${split ? `; the target ${pct(b.target)} is ${money(b.targetMonthly)}` : ""}.${b.key === "savings" ? ` Retirement ${money(d.saving.retirement)}, goals ${money(d.saving.goals)}${d.saving.debts > 0.5 ? `, extra on debts ${money(d.saving.debts)}` : ""}${d.saving.leftover > 0.5 ? `, left over ${money(d.saving.leftover)}` : ""}.` : ""}`));
  }));
  const say = [];
  const by = Object.fromEntries(d.buckets.map((b) => [b.key, b]));
  // what the headline already says is not said again in bold under the bars (e2-P7): only what is new for that group
  const lead = verdictCase(d);
  const largestNeeds = `Your largest: ${d.needs.slice(0, 2).map((x) => `${x.name} ${money(x.monthly)}`).join(", ")}. Housing and car costs are usually the ones worth looking at.`;
  const largestWants = `The largest: ${d.wants.slice(0, 3).map((x) => `${x.name} ${money(x.monthly)}`).join(", ")}.`;
  if (short) say.push(lead === "short" ? (split ? `Needs take ${pct(by.needs.share)} and wants ${pct(by.wants.share)}, which leaves too little for ${pct(T.savings)} saved.` : null)
    : `${held ? `In a lean month you spend ${money(d.saving.short)} more` : `You spend ${money(d.saving.short)} a month more`} than you take home${split ? `: needs ${pct(by.needs.share)} and wants ${pct(by.wants.share)} leave too little for ${pct(T.savings)} saved` : ""}.`);
  if (split && by.needs.status === "over") say.push(lead === "needs" ? largestNeeds : `Bills you have to pay take ${pct(by.needs.share)} of what comes in after tax: ${money(by.needs.gap)} a month more than the ${pct(T.needs)} guideline. ${largestNeeds}`);
  if (split && by.wants.status === "over") say.push(lead === "wants" ? largestWants : `Everything else takes ${pct(by.wants.share)}: trimming ${money(by.wants.gap)} a month reaches ${pct(T.wants)}. ${largestWants}`);
  if (split && !short && by.savings.status === "under" && lead !== "savings") say.push(`Savings reach ${pct(Math.max(0, by.savings.share))}: ${money(-by.savings.gap)} a month more would reach ${pct(T.savings)}.`);
  for (let k = say.length - 1; k >= 0; k--) if (!say[k]) say.splice(k, 1);
  if (split && !say.length && lead === "within") say.push(`Within your split: needs ${pct(by.needs.share)}, wants ${pct(by.wants.share)}, savings ${pct(by.savings.share)}.`);
  const groups = ui.card("Needs, wants and savings", records, say.length ? ui.h("p", { class: "bp-say" }, ui.h("b", {}, say[0])) : null, ...say.slice(1).map((x) => ui.h("p", {}, x)),
    d.saving.unlisted ? ui.h("p", { class: "muted small" }, `${money(d.saving.leftover)} a month is neither on the Expenses page nor sent to savings, so it counts as saved. If it is really spent, list it on Expenses and this page will show where it goes.`) : null,
    // the one place this page counts differently from the rest of the app (owner's decision 2026-11-07: keep the rule's convention, say it)
    ui.h("p", { class: "muted small" }, "On this page, money you pay on a debt above its required payment counts as saving, the way the 50/30/20 rule counts it. On the other pages the same money counts as spending, so the savings share here can look a little higher."));
  root.append(groups);
  root.append(head);

  // the bills in each group, with a button to move one across
  const move = (x, toNeed) => {
    remember(root, toNeed ? "wants" : "needs");
    const undo = ui.undoable(store, (q) => { const e = (q.expenses ?? []).find((y) => y.id === x.id); if (e) e.essential = toNeed; });
    if (undo) pending = { text: moveWords(x.name, toNeed), undo, undone: `${x.name} counts as a ${toNeed ? "want" : "need"} again.` };
  };
  // the status is the group's month (at most 20 characters, R25); how many bills is the list inside
  const list = (key, title, rows, toNeed) => part(ctx, { id: key, kind: "item", title, says: rows.length ? `${money(rows.reduce((t, x) => t + x.monthly, 0))} a month` : "none", open: kept(key), body: [
    rows.length ? ui.h("ul", { class: "records" }, rows.map((x) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, x.name), ui.h("span", { class: "rec-value" }, `${money(x.monthly)} a month`)),
      x.category && x.category !== x.name ? ui.h("div", { class: "rec-sub" }, x.category) : null,
      x.id ? ui.h("div", { class: "rec-foot" }, ui.button(toNeed ? "Count as a need" : "Count as a want", () => move(x, toNeed), { class: "secondary small", "aria-label": `Count ${x.name} as a ${toNeed ? "need" : "want"}` })) : ui.h("div", { class: "rec-sub" }, "From the minimum payments on the Debts page.")))) : ui.h("p", { class: "muted" }, "Nothing here yet."),
    ui.row(ui.h("a", { class: "btn secondary", href: "#/cashflow/expenses" }, "Open Expenses"))] });
  groups.append(ui.h("div", { class: "folds" }, list("needs", "Needs: the bills you must pay", d.needs, false), list("wants", "Wants: everything else", d.wants, true)));

  // the split to aim for
  const s = plan.whatIfs?.budgetPercent ?? {};
  const formError = (form, text) => { form.querySelector(".notice.error")?.remove(); form.prepend(ui.notice("error", text)); form.scrollIntoView({ block: "start" }); };
  const given = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
  const splitForm = ui.form([
    { key: "preset", label: "Split", type: "select", options: Object.entries(PRESET_LABEL).map(([value, label]) => ({ value, label })) },
    { key: "needs", label: "Needs (your own split)", type: "percent", min: 0, max: 100 },
    { key: "wants", label: "Wants (your own split)", type: "percent", min: 0, max: 100 },
    { key: "savings", label: "Savings (your own split)", type: "percent", min: 0, max: 100 },
  ], { preset: s.preset && (PRESETS[s.preset] || s.preset === "own") ? s.preset : "50-30-20", needs: s.needs ?? null, wants: s.wants ?? null, savings: s.savings ?? null }, (v) => {
    remember(root, "split");
    if (v.preset === "own" && !["needs", "wants", "savings"].every((k) => given(v[k]))) return formError(splitForm, "Type all three shares for your own split, for example 55, 25 and 20.");
    const sum = (Number(v.needs) || 0) + (Number(v.wants) || 0) + (Number(v.savings) || 0);
    if (v.preset === "own" && !(sum > 0)) return formError(splitForm, "At least one share must be more than 0.");
    // three shares that do not add up are most likely a slip: asked to fix, not scaled and saved (CF-4)
    if (v.preset === "own" && Math.abs(sum - 1) > 0.005) return formError(splitForm, `These add up to ${Math.round(sum * 100)}. Needs, wants and savings must add up to 100, for example 60, 20 and 20.`);
    // within half a percent of 100 it is saved as typed and said as typed (33.3 / 33.3 / 33.3), not as a rescale
    const say = (x) => `${Number((x * 100).toFixed(1))}`;
    pending = v.preset === "own" ? `Saved: needs ${say(v.needs)}, wants ${say(v.wants)}, savings ${say(v.savings)}.` : "Saved.";
    store.update((q) => { q.whatIfs = q.whatIfs ?? {}; q.whatIfs.budgetPercent = { preset: v.preset, needs: v.needs, wants: v.wants, savings: v.savings }; });
  }, { submitLabel: "Save" });
  // the split to aim for (its own boxes, the title the owner pinned) and how the page works out the three groups: one parts
  // card (R12), each open again after a save as it was, with the one saved in (CF-4, R17)
  root.append(parts(ctx,
    { id: "split", kind: "own", title: "The split to aim for", says: `${Math.round(T.needs * 100)} / ${Math.round(T.wants * 100)} / ${Math.round(T.savings * 100)}`, holds: ["preset", "needs", "wants", "savings"], open: kept("split"),
      body: [ui.h("p", { class: "muted small" }, "50/30/20 is a starting point, not a law: where housing costs a lot, 60/20/20 is common; while paying off debt or getting by, 70/20/10. For your own split, choose \"My own split\" and type the three shares."), splitForm] },
    { id: "how", kind: "how", open: kept("how"),
      body: [ui.h("p", {}, "Needs are the bills you marked \"I must pay this\" on Expenses, plus loan payments. Wants are the rest of your spending. Savings are what you put into retirement accounts (not your employer's match), into goals, and whatever is left over. Taxes come off first, so an estimated or income tax listed on Expenses is left out, as much of it as the tax worked out here; a property tax filed there counts like any other bill."),
        m.statePage !== undefined ? ui.h("p", {}, stateWhy(m, money)) : null] }));
  // "More on this" (core/ui/more.js links(): each row the question it answers); a couple also gets Sharing costs as a couple
  // with its answer under it (gap design #22)
  const couple = (plan.household?.people ?? []).filter((x) => x && x.role !== "dependent").length >= 2;
  let shareSays = "By income, half each or your own split";
  if (couple) {
    try {
      const sc = ctx.computeOf?.("cashflow/shared-costs", { today: fmt.today() });
      const [a, b] = sc?.ready && sc.people?.[0]?.dollars !== null && sc.people?.[0]?.dollars !== undefined ? sc.people : [];
      if (a && b) { const nm = namesOfCouple(plan); shareSays = `${NameIn(nm.a)} ${money(a.dollars)}, ${nameIn(nm.b)} ${money(b.dollars)} a month`; }
    } catch { /* the plain words stay */ }
  }
  const deeper = links(ctx, [
    { href: "#/cashflow/expenses", ask: "What do you spend each month?", says: "Expenses" },
    { href: "#/cashflow/paycheck", ask: "What does each paycheck keep after tax?", says: "Paycheck" },
    { href: "#/cashflow/budget", ask: "How much can each kind of spending take?", says: "Spending limits by category" },
    couple && { href: "#/cashflow/shared-costs", ask: "How should you two split the costs you share?", says: shareSays },
  ]);
  if (deeper) root.append(deeper);
}
