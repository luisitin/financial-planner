// modules/cashflow/income/view.js -- DOM only. Totals up top, a tappable list of income
// sources, one form to add or edit.
import { compute, INCOME_TYPES, looksYearly, changeFrom, rentAfterCostsOf } from "./compute.js";
import { PERIOD_OPTIONS, periodLabel, payRhythm } from "../../../core/math/periods.js";
import { takeHome } from "../paycheck/compute.js";
import { part, parts, choice } from "../../../core/ui/more.js";
import { periodChips, selectChips, foldStatus, incomeMoreWords, savedWords, removeWithUndo, placeNote, eachWords } from "../expenses/short-form.js";
import { sectionsOf, sectionKey, asOne, itemize, unmarkOnAdd, rowLine, statusWords, sectionLine, holdWords, askWords, doneWords, itemizeWords, undoneWords, addWords, INTRO, PART_TITLE } from "./one-figure.js";

// The shell re-renders after store.update, so a confirmation waits here for the next render.
let pending = null;
// "One figure or item by item" (gap next-60 #11): the green line after a tap in that part ({ text, undo?, r?, total? }), and,
// for this visit (a new address starts afresh), whether the person acted in it (it stays open, R17) and which kinds they changed
let oneSaid = null, oneOpen = false, landedOn = null;
const oneTouched = new Set();

// The short form (j2-F15, p2-edit-form-far-and-long, 2026-11-26): what it is, its kind (a hidden default would mislead the tax:
// docs/OPTIONAL.md R21), how much and how often (chips) first, and whose as chips in a household of two or more (c2-P3: under the
// fold it always held a name, so the kit opened the fold for every household with a person; a household of one is not asked);
// the raise, the dates and the tax tick under the kit's "More details (optional)", whose line says what they hold when it is not
// the usual.
export const FIELDS = (people) => [
  { key: "name", label: "What is it", type: "text", required: true, placeholder: "e.g. Ana's salary" },
  { key: "type", label: "Kind of income", type: "select", options: Object.entries(INCOME_TYPES).map(([value, t]) => ({ value, label: t.label })) },
  { key: "amount", label: "Amount", type: "money", required: true, min: 0, help: "what arrives each time, before taxes if you know it" },
  { key: "period", label: "How often", type: "select", options: PERIOD_OPTIONS },
  ...(people.length > 1 ? [{ key: "personId", label: "Whose", type: "select", options: [{ value: "", label: "Household / joint" }, ...people.map((p) => ({ value: p.id, label: p.name }))] }] : []),
  { key: "growth", label: "Yearly raise", type: "percent", min: 0, max: 100, more: true, help: "type 3 for 3% a year; leave blank for none" },
  { key: "startDate", label: "Starts", type: "date", more: true, help: "Leave empty if it has already started. For a raise from a later date, that date: the old amount runs until then." },
  { key: "endDate", label: "Ends", type: "date", more: true, help: "Leave empty if it does not end." },
  { key: "taxable", label: "Income tax applies to it", type: "checkbox", more: true },
];

/**
 * The Income hero's words (p2-income-first-view): { head: "$14,250 a month comes in before tax.", bank: "About $11,398 reaches
 * your bank." | null (take-home not known), next: "Next year: $175,914 for the year, after the raises you typed." | null (no raise) }.
 */
export function incomeHeadWords({ monthly, net = null, yearly, nextYear }, money) {
  return {
    head: `${money(monthly)} a month comes in before tax.`,
    bank: net !== null && net !== undefined ? `About ${money(net)} reaches your bank.` : null,
    // (a year beside a year, never beside the month above it: c2-P13)
    next: nextYear > yearly + 0.5 ? `Next year: ${money(nextYear)} for the year, after the raises you typed.` : null,
  };
}

/**
 * The Income hero's one filled button (p2-income-reaches-bank-missing-freelancer): { lede, label, href }. Business income with
 * no paycheck (take-home not known): nobody takes its tax out, so "See what to set aside"; else "Add what goes out" while
 * Expenses is empty, then "See what is left each month" (Budget, 50/30/20).
 */
export function incomeWayOn({ business = false, ready = false, expenses = 0 } = {}) {
  if (business && !ready) return { lede: "Nobody takes tax out of business income for you.", label: "See what to set aside \u203a", href: "#/taxes/self-employment" };
  if (!expenses) return { lede: null, label: "Add what goes out \u203a", href: "#/cashflow/expenses" };
  return { lede: null, label: "See what is left each month \u203a", href: "#/cashflow/budget-percent" };
}

export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const today = fmt.today();
  const d = compute(plan, { today });
  const people = plan.household?.people ?? [];
  let editing = null;
  let howBody = null;   // "How this is worked out" under the list, once there is income
  if (ctx.route !== landedOn) { landedOn = ctx.route; oneOpen = false; oneTouched.clear(); }

  if (d.count === 0) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "What comes in?"),
      // plain words, the people as a way there (p2-empty-intros-jargon: "monthly footing", a menu path as a sentence)
      ui.h("p", { class: "lede" }, "Add what comes in: your pay, a partner's pay, side work, rent, a pension. Each is turned into a monthly amount."),
      people.length ? ui.h("p", { class: "muted small" }, "Tip: use the amount on the pay stub before taxes; the tax pages work out the rest.")
        : ui.h("p", { class: "muted small" }, ui.h("a", { href: "#/household/people" }, "Add the people first (optional) \u203a")),
    ));
  } else {
    // typed pay is before tax; say so, and what reaches the bank (the Paycheck page's take-home), so nobody types take-home over it
    const th = takeHome(plan, { today });
    const net = th.ready && th.monthly < d.monthly - 0.5 ? th.monthly : null;
    // business income has no tax held back: it reaches the bank before its tax, which goes in four estimated payments
    // (review 2026-11-02: the sentence called the whole figure after tax, above what the Dashboard plans with)
    const biz = d.items.filter((x) => x.active && x.type === "business" && x.period !== "once" && x.taxable !== false).reduce((t, x) => t + x.monthly, 0);
    // one headline sentence (p2-income-first-view, 2026-11-26): what comes in before tax, what reaches the bank, and next year
    // only when a raise is typed; the year, the business tax, untaxed and one-time amounts are one quiet tap away
    const w = incomeHeadWords({ monthly: d.monthly, net, yearly: d.yearly, nextYear: d.nextYear }, (v) => fmt.money(v, cur));
    // the one filled way on (p2-income-reaches-bank-missing-freelancer): business income with no paycheck has no tax taken out,
    // so the way on is what to set aside; else what goes out, once, then what is left each month
    const way = incomeWayOn({ business: d.active.some((x) => x.type === "business" && x.period !== "once"), ready: th.ready, expenses: (plan.expenses ?? []).length });
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, w.head),
      w.bank ? ui.h("p", { class: "lede" }, w.bank) : null,
      way.lede ? ui.h("p", { class: "lede" }, way.lede) : null,
      w.next ? ui.h("p", { class: "muted small" }, w.next) : null,
      ui.row(ui.h("a", { class: "btn", href: way.href }, way.label))));
    howBody = [
      ui.h("p", {}, `${fmt.money(d.yearly, cur)} a year before tax. Each line counts at what it comes to in a month: pay every two weeks is 26 paychecks spread over 12 months.`),
      net !== null ? ui.h("p", {}, biz > 0.5 ? `What reaches your bank is your pay after the tax taken out of it, plus the ${fmt.money(biz, cur)} a month of business income before its tax: you pay that tax yourself, four times a year.` : "What reaches your bank is your pay after the tax and anything else taken out of each paycheck (the Paycheck page shows how).") : null,
      d.untaxedYearly ? ui.h("p", {}, `${fmt.money(d.untaxedYearly, cur)} a year of it is not taxed.`) : null,
      d.oneTime ? ui.h("p", {}, `One-time amounts: ${fmt.money(d.oneTime, cur)}, not in the monthly figure.`) : null];
    if (d.byPerson.length > 1) root.append(ui.card("Who brings in what",
      ui.h("ul", { class: "page-list" }, d.byPerson.map((p) => ui.h("li", {},
        ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, p.name), ui.h("div", { class: "d" }, `${Math.round(d.yearly ? (p.yearly / d.yearly) * 100 : 0)}% of the total`)),
        ui.h("span", { class: "st amount" }, ui.h("div", {}, fmt.money(p.monthly, cur)), ui.h("div", { class: "muted small" }, "a month"))))),
    ));
  }
  for (const w of d.warnings) root.append(ui.notice("warn", w));

  const formCard = ui.card(null);
  const formHost = ui.h("div");
  let showForm = d.count === 0;
  const ask = ui.h("div");   // the "did you mean a year?" question, above the form
  const save = (clean) => {
    const was = editing; editing = null;
    // a new amount from a date still to come (a raise from January) keeps today's pay until then: say both, and the change a month
    const ch = was ? changeFrom(was, clean, today) : null;
    const each = (x) => `${fmt.money(x.amount, cur)} ${periodLabel(x.period).toLowerCase()}`;
    if (ch?.split) {
      const diff = ch.change;
      pending = `From ${fmt.date(clean.startDate)} ${clean.name} is ${each(clean)}${Math.abs(diff) >= 1 ? ` (${diff > 0 ? "+" : "-"}${fmt.money(Math.abs(diff), cur)} a month before tax)` : ""}. Until then it stays ${each(was)}. Both are on this page.`;
    // the figure said back (j2-F44): "Weekend tutoring saved: $350 a month."
    } else pending = savedWords(clean.name, was ? "saved" : "added", clean.amount, clean.period, (v) => fmt.money(v, cur));
    const newId = ui.uid();
    // another line of a kind kept as one figure lists that kind item by item again (gap next-60 #11)
    const unmark = !was ? sectionsOf(plan).find((s) => s.mode === "one" && s.key === sectionKey(clean)) : null;
    if (unmark) pending = `${pending} ${addWords(unmark.name)}`;
    pending = { text: pending, at: { after: was ? was.id : newId } };
    store.update((p) => {
      p.income = p.income ?? [];
      if (was) {
        const i = p.income.findIndex((x) => x.id === was.id);
        // the pay that ends keeps its id; the new pay gets a new one and says which line it carries on (`continues`), so
        // Side income and Salary keep one record for both (review 2026-11-02, round 5)
        // (the new pay is a line of its own: it does not carry the one-figure mark of the pay it follows)
        if (i >= 0 && ch?.split) { const { oneFigure, ...next } = ch.next; void oneFigure; p.income[i] = ch.old; p.income.splice(i + 1, 0, { id: ui.uid(), ...next }); }
        else if (i >= 0) {
          p.income[i] = { ...p.income[i], ...clean };
          // Side income's careful figure is for uneven pay that repeats: a line changed to another kind or to one time drops it
          if (clean.type !== "business" || clean.period === "once") delete p.income[i].countOn;
        }
      } else { p.income.push({ id: newId, ...clean }); if (unmark) unmarkOnAdd(p, p.income.at(-1)); }
    });
  };
  // one form: the add form under the list, or an income's own form right under its row (ui.openUnder), never both open
  const buildForm = (x, { onCancel = null } = {}) => {
    ask.replaceChildren();
    const values = x ? { ...x, taxable: x.taxable !== false } : { type: "salary", period: "monthly", taxable: true, personId: people.find((p) => p.role === "self")?.id ?? "" };
    // who can be chosen: the grown-ups, and whoever the line already belongs to (a child's summer job stays theirs)
    const who0 = people.filter((p) => p.role !== "dependent" || p.id === x?.personId);
    const f = ui.form(FIELDS(who0), values, (v) => {
      editing = x;
      // (a household of one is not asked whose: the line keeps whose it was, a new one is the person's own)
      const who = who0.length > 1 ? v.personId || "" : x ? x.personId ?? "" : values.personId ?? "";
      const clean = { name: v.name.trim(), type: v.type, personId: who, amount: v.amount ?? 0, period: v.period, growth: v.growth ?? 0, startDate: v.startDate || "", endDate: v.endDate || "", taxable: !!v.taxable };
      if (!clean.name) return;
      // pay of more than $40,000 a month not typed as yearly is usually a yearly figure under the default "Every month":
      // ask once, with both answers one tap away, before saving it
      const odd = looksYearly(clean);
      if (odd) {
        ask.replaceChildren(ui.notice("warn", `That's ${fmt.money(odd.yearly, cur)} a year. Did you mean ${fmt.money(odd.asIf, cur)} a year?`),
          ui.row(ui.button(`Yes, ${fmt.money(odd.asIf, cur)} a year`, () => save({ ...clean, period: "annual" })),
            ui.button(`Keep ${fmt.money(clean.amount, cur)} ${periodLabel(clean.period).toLowerCase()}`, () => save(clean), { class: "secondary" })));
        ask.style.marginBottom = "16px";
        ask.scrollIntoView?.({ behavior: "smooth", block: "center" });
        return false;   // keep the form as typed behind the question
      }
      save(clean);
    }, { submitLabel: x ? "Save changes" : "Add income", resetAfter: !x, onCancel });
    periodChips(ui, f);
    // whose, as chips: each person, then the household's own ("Both of us" for two)
    if (who0.length > 1) selectChips(ui, f, "personId", [...who0.map((p) => [p.id, p.name]), ["", who0.length === 2 ? "Both of us" : "The household"]], "Whose");
    foldStatus(ui, f, incomeMoreWords(values, { pct: (r) => fmt.pct(r, 1), date: fmt.date }));
    return ui.h("div", {},
      x ? null : ui.h("h2", {}, "Add an income"),
      ask,
      f,
      // removed at once, the green line with an outlined Undo where the row stood (p2-remove-browser-dialog-no-undo, j2-F14)
      x ? ui.h("p", { style: { marginTop: "12px" } }, ui.button(`Remove ${x.name}`, () => {
        editing = null;
        const before = shownOrder[shownOrder.indexOf(x.id) - 1] ?? null;
        const undo = removeWithUndo(ui, store, "income", x.id);
        if (undo) pending = { text: `${x.name} removed.`, undo, name: x.name, id: x.id, at: { after: before } };
      }, { class: "danger" })) : null);
  };
  const drawForm = () => {
    formHost.innerHTML = "";
    if (!showForm) {
      formHost.append(ui.button("+ Add another income", () => { closeEdit?.(); closeEdit = null; showForm = true; drawForm(); }, { class: "secondary" }));
      return;
    }
    formHost.append(buildForm(null, { onCancel: d.count > 0 ? () => { showForm = false; drawForm(); } : null }));
  };
  // an income's own form, in place under its row (p2-edit-form-far-and-long)
  const rowEls = new Map();
  const shownOrder = [];   // the rows' ids in the order drawn: where a removed row stood
  let closeEdit = null;
  const editRow = (id) => {
    const x = (plan.income ?? []).find((y) => y.id === id), li = rowEls.get(id);
    if (!x || !li) return;
    closeEdit?.(); closeEdit = null;
    if (showForm && d.count > 0) { showForm = false; drawForm(); }
    closeEdit = ui.openUnder(li, (holder) => holder.append(buildForm(x, { onCancel: () => { closeEdit?.(); closeEdit = null; } })));
  };
  drawForm();

  const out = ui.h("div");
  // the green line where the change was (under the saved row, or where a removed row stood, with its Undo); in the list it
  // stays until the next change (c2-P4); elsewhere one with no Undo goes after 4 seconds, as before
  let rowNote = null;
  if (pending) {
    const said = typeof pending === "string" ? { text: pending } : pending;
    const n = ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: (r) => { pending = { text: ui.undoneWords(r, `${said.name} is back.`), at: { after: said.id } }; } } : {});
    if (said.at && d.count > 0) rowNote = { n, after: said.at.after ?? null };
    else { out.append(n); if (!said.undo) setTimeout(() => n.remove(), 4000); }
    pending = null;
  }
  if (d.count > 0) {
    const sub = (x) => {
      // a salary typed as a yearly figure is paid in paychecks: say how often (set on Paycheck), not "once a year"
      const rh = payRhythm(x, plan);
      const bits = [rh ? `${fmt.money(x.amount, cur)} ${x.period === "annual" ? "a year" : "every three months"}, ${rh.words}` : `${fmt.money(x.amount, cur)} ${eachWords(x.period)}`, x.personName];
      if (Number(x.growth) > 0) bits.push(`+${fmt.pct(x.growth, 1)} a year`);
      if (x.upcoming) bits.push(`starts ${fmt.date(x.startDate)}`);
      if (x.ended) bits.push(`ended ${fmt.date(x.endDate)}`);
      else if (x.endDate) bits.push(`until ${fmt.date(x.endDate)}`);
      if (x.taxable === false) bits.push("not taxed");
      // Side income's careful figure: spending plans with it, tax keeps the amount above
      if (x.heldMonthly > 0.5) bits.push(`the plan counts on ${fmt.money(x.monthly - x.heldMonthly, cur)} a month (Side income)`);
      return bits.join(" · ");
    };
    // rent: what is left once the place's running costs are paid (Rental analysis), or "before its costs" (round 8 batch 6)
    const rents = rentAfterCostsOf(plan, { today });
    const listNames = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
    const rentNote = (x) => {
      const r = rents.get(x.id);
      if (!r) return null;
      const link = ui.h("a", { href: "#/property/rental", onClick: (e) => e.stopPropagation() }, "Rental analysis");
      // one answer to "what does it bring in": after its running costs, then after its loan payment too (review 2026-11-06, UX 5),
      // and the rent Rental analysis works from when it is not this line's (money 10)
      if (r.afterCosts !== null) return ui.h("div", { class: "d" }, `${fmt.money(r.afterCosts, cur)} a month after ${listNames(r.rentals)}'s running costs (`, link, `)`,
        r.loanMonthly !== null ? `; ${r.afterLoan < -0.5 ? `${fmt.money(-r.afterLoan, cur)} short` : fmt.money(r.afterLoan, cur)} after its ${fmt.money(r.loanMonthly, cur)} loan payment too (the loan is on ${r.loanInDebts ? "Debts" : "Rental analysis"})` : "",
        r.beforeCosts > 0.5 ? `; ${fmt.money(r.beforeCosts, cur)} of it is for a place not there, before its costs` : "",
        r.rentalRent !== null ? `. Rental analysis has the rent at ${fmt.money(r.rentalRent, cur)} a month: change one so they match` : "", ".");
      return ui.h("div", { class: "d" }, "Before the place's running costs (tax, insurance, upkeep): add it on ", link, " to count them.");
    };
    const rowLi = (x, attrs, ...kids) => { const li = ui.h("li", attrs, ...kids); rowEls.set(x.id, li); return li; };
    const rows0 = [...d.items].sort((a, b) => Number(b.active) - Number(a.active) || b.monthly - a.monthly);
    const rows = rows0; shownOrder.push(...rows.map((x) => x.id));
    // a line that holds its kind as one figure says so ("One figure for your dividends and interest"; gap next-60 #11)
    const kinds = sectionsOf(plan);
    const oneLine = (x) => { const w = rowLine(plan, x, kinds); return w ? ui.h("div", { class: "d" }, w) : null; };
    const listEl = ui.h("ul", { class: "page-list" }, rows.map((x) => rowLi(x, { role: "button", tabindex: "0", style: { cursor: "pointer", opacity: x.active ? 1 : 0.6 },
        onClick: () => editRow(x.id),
        onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
        ui.h("span", { class: "ic" }, x.icon),
        ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, x.name, x.active ? null : ui.h("span", { class: "pill" }, x.upcoming ? "not yet" : "ended")), ui.h("div", { class: "d" }, sub(x)), oneLine(x), rentNote(x),
          // our guess (Get started left the amount blank; fixer round 1, ssg-L-6), as Net worth marks a guessed balance
          x.guessed ? ui.h("div", { class: "d" }, "Our guess for now: tap to type what arrives") : null),
        ui.h("span", { class: "st amount" }, !x.active ? ui.h("div", { class: "muted" }, x.upcoming ? "not yet" : "ended") : ui.h("div", {}, x.period === "once" ? fmt.money(x.amount, cur) : fmt.money(x.monthly, cur)), !x.active ? null : ui.h("div", { class: "muted small" }, x.period === "once" ? "one time" : "a month"), ui.h("div", { class: "muted small" }, "Edit \u203a")),
      )));
    if (rowNote && !placeNote(ui, listEl, rowEls, rowNote.n, rowNote.after)) out.append(rowNote.n);
    root.append(ui.card("Income sources",
      listEl,
      ui.h("p", { class: "muted small" }, "Tap an income to change it."),
      onePart(),
      out, formHost,
    ));
  } else {
    formCard.append(out, formHost);
    root.append(formCard);
  }
  if (howBody) root.append(parts(ctx, { id: "how", kind: "how", says: "the year, the tax", body: howBody }));
  root.append(ui.h("style", {}, "[data-page='cashflow/income'] .st.amount { text-align: right; } [data-page='cashflow/income'] .form .chips .chip.on { background: var(--accent-soft); color: var(--accent-ink); border-color: var(--accent); }"));

  // "One figure or item by item" (gap next-60 #11; README): one quiet row under the list, drawn only while a kind of income can
  // be put together into one figure or is kept as one (a kind = one kind of income of one person: Bo's business income,
  // Dividends and interest; never pay from a job: one-figure.js says why). Inside: each such kind with its two chips; One figure asks first, in place, then replaces the lines with one
  // (Undo); Item by item keeps the one line as the first of the list. Nothing here is drawn for a plan with nothing to choose.
  function onePart() {
    const money = (n) => fmt.money(n, cur);
    const all = sectionsOf(plan, { all: true });
    const shown = all.filter((s) => s.count >= 2 || s.mode === "one" || oneTouched.has(s.key));
    const said = oneSaid; oneSaid = null;
    if (!said && !shown.some((s) => s.changes || oneTouched.has(s.key))) return null;
    const act = (s, mutate, words) => {
      oneOpen = true; oneTouched.add(s.key);
      let r = null, total = d.monthly;
      const undo = ui.undoable(store, (dr) => { r = mutate(dr); total = compute(dr, { today }).monthly; });
      if (!r) return;
      oneSaid = { text: words(r, total), r, total, undo };
    };
    const putTogether = (s) => act(s, (dr) => asOne(dr, s.key), (r, total) => doneWords(r, s, money, total));
    const toItems = (s) => act(s, (dr) => itemize(dr, s.key), (r) => itemizeWords(r));
    // One figure asks first, in place; while it asks, its chip is the one lit (review 2026-11-16 P2: the old choice stayed lit and
    // the tap looked lost). "Keep them as they are", or a tap on the other chip, puts the block back as it was. Nothing is written.
    const block = (s) => {
      const host = ui.h("div", { dataset: { kind: s.key }, style: { display: "grid", gap: "8px" } });
      // the chip lit now keeps the focus when the block is drawn again under the finger (the tapped control is replaced)
      const lit = () => { try { host.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true }); } catch { /* old browsers */ } };
      const draw = (asking, focus = false) => {
        const ask = !asking ? null : ui.h("div", { style: { display: "grid", gap: "8px" } }, ui.h("p", {}, askWords(plan, s, money, d.monthly)),
          ui.row(ui.button("Replace with one line", () => putTogether(s), { class: "secondary" }), ui.button("Keep them as they are", () => draw(false, true), { class: "secondary" })));
        const pick = (v) => {
          if (asking) return draw(false, true);      // the other chip while asking: the question goes, nothing changes
          if (v === "items") return toItems(s);
          if (!s.join.length) return putTogether(s);   // one row: only marked, nothing to replace
          draw(true, true);
        };
        host.replaceChildren(...[   // (a native replaceChildren writes a null as the word "null": left out)
          ui.h("p", {}, ui.h("strong", {}, s.name), ` \u00b7 ${sectionLine(s, money)}`),
          s.changes || oneTouched.has(s.key) ? choice(ctx, { id: `one-${s.key}`, label: `${s.name}: one figure or item by item`, value: asking ? "one" : s.mode, onPick: pick,
            presets: [{ value: "one", label: "One figure" }, { value: "items", label: "Item by item" }] }) : null,
          ...s.held.map((h) => ui.h("p", { class: "muted small" }, holdWords(h))),
          ask].filter(Boolean));
        if (focus) lit();
      };
      draw(false);
      return host;
    };
    const note = said ? ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: (res) => { oneOpen = true; oneSaid = { text: ui.undoneWords(res, undoneWords(said.r, money, said.total)) }; } } : {}) : null;
    return ui.h("div", { class: "folds", style: { marginTop: "8px" } }, part(ctx, { id: "asOne", kind: "own", title: PART_TITLE, says: statusWords(shown),
      open: !!said || oneOpen, body: [note, ui.h("p", {}, INTRO), ...shown.map(block)] }));
  }
}
