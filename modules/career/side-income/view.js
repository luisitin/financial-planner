// modules/career/side-income/view.js -- DOM only. Each side income: the month the plan can count on against the Income
// page's figure (and a button to use it), the last twelve months as bars, the cushion that smooths them; the share of
// each payment to set aside for tax and the next quarterly payment; the forms and the mileage rate; the months typed in
// a part per side income (core/ui/more.js: shut while nothing is typed, open while a few months wait for more). The answer
// comes first (the hero: "Count on $600 a month"); with no month typed, a quick way before the twelve boxes: two chips and
// one box, "A usual month" (usability review 2026-11-26, p5-side-income-open-12).
import { compute, MIN_MONTHS, setCountOn, saveMonths, sameEachMonth } from "./compute.js";
import { part, links } from "../../../core/ui/more.js";
import { THRESHOLDS } from "./data/rules.js";

let pending = null;   // the confirmation shown on the next render: words, or { text, at (a side income's id), undo?, back? }
let openId = null;    // the side income whose months were just saved stays open
let shapes = {};      // the chip tapped per side income ("same" | "varies"): a way of asking, never in the plan
/** For tests: forget what the last draw left. */
export const _reset = () => { pending = null; openId = null; shapes = {}; };

const STYLE = `
.si-root .si-bars { display: grid; grid-template-columns: repeat(12, 1fr); gap: 4px; align-items: end; height: 110px; margin: 10px 0 2px; position: relative; }
.si-root .si-bars span { display: block; background: var(--accent); border-radius: 3px 3px 0 0; min-height: 2px; }
.si-root .si-bars span.low { background: var(--muted); }
.si-root .si-bars span.none { background: transparent; border-bottom: 2px dashed var(--line); }
.si-root .si-line { position: absolute; left: 0; right: 0; border-top: 2px dashed var(--ok); }
.si-root .si-ticks { display: grid; grid-template-columns: repeat(12, 1fr); gap: 4px; font-size: var(--fs-xs); color: var(--muted); text-align: center; }
.si-root .si-key { font-size: var(--fs-xs); color: var(--muted); margin: 4px 0 8px; }
.si-root .si-key i { display: inline-block; width: 16px; border-top: 2px dashed var(--ok); vertical-align: middle; margin-right: 6px; }
.si-root .si-say { margin: 8px 0; }
.si-root .row + p { margin-top: 14px; }
.si-root .si-answer { color: var(--text); font-size: 1.4em; font-weight: 700; line-height: 1.25; margin: 0 0 8px; }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const pct = (x) => `${Math.round(x * 100)}%`;
  const today = fmt.today();
  const d = compute(plan, { today });
  const root = ui.h("div", { class: "si-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  const said = pending; pending = null;
  // a line with its own place (the quick way's, with its Undo) is drawn in that side income's card; plain words at the top
  if (said && typeof said === "string") { const n = ui.notice("ok", said); root.append(n); setTimeout(() => n.remove(), 4000); }
  const monthName = (ym, style = "long") => new Date(`${ym}-15T12:00:00`).toLocaleDateString("en-US", style === "short" ? { month: "narrow" } : { month: "long", year: "numeric" });
  const longDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  if (!d.ready) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Side income"),
      // a headline and about 25 words (S19): what the page works out, then what to do first
      ui.h("p", { class: "lede" }, "This page works out what your plan can count on each month, and the tax to set aside."),
      ui.h("p", { class: "muted small" }, "First add it on Income as \"Self-employment / business\", with a rough monthly amount."),
      ui.row(ui.h("a", { class: "btn", href: "#/cashflow/income" }, "Add it on Income"))));
    rulesCard();
    return;
  }
  const anySaved = d.items.some((it) => it.stats.n > 0);
  const answered = d.items.filter((it) => it.enough);
  // the answer first (p5-side-income-open-12): the month to plan with in plain words, then one sentence of why
  const one = answered.length === 1 && d.items.length === 1 ? answered[0] : null;
  // nothing typed, one side income: the hero says the tax to set aside (on the Income page's amount, never an average)
  const taxFirst = !answered.length && !anySaved && d.items.length === 1 && d.setAside && !d.setAside.onAverage ? d.setAside : null;
  if (answered.length) {
    const total = answered.reduce((t, it) => t + Math.max(0, it.countOn), 0);
    const from = d.items.length < 2 ? "" : answered.length === d.items.length ? " from your side income" : ` from ${answered.map((it) => it.name).join(" and ")}`;
    root.append(ui.h("section", { class: "card accent hero", dataset: { answer: "" } },
      ui.h("p", { class: "si-answer" }, total > 0.5 ? `Count on ${money(total)} a month${from}.` : `Do not count on it every month${from}.`),
      ui.h("p", {}, total > 0.5 ? `Pay that jumps around is safer to plan at a low month.${one ? ` At least that came in during ${one.stats.reached} of the ${one.stats.n} months typed.` : ""}`
        : "Pay that jumps around is safer to plan at a low month, and more than 1 month in 4 brought nothing: keep it out of the monthly budget and save what comes.")));
  } else if (!anySaved && taxFirst) root.append(ui.h("section", { class: "card accent hero", dataset: { year: "" } },
    // the answer the page already has, first (p5-side-income-first-view): the tax to set aside, this page's own figures
    // (d.setAside, worked on the Income page's amount), then one sentence of what to do first. The tax card's year
    // sentence moved up here.
    ui.h("h1", {}, `Set aside about ${money(taxFirst.yearly / 12)} a month for tax from your ${money(d.items[0].monthly)}`),
    ui.h("p", { class: "lede" }, `That is about ${pct(taxFirst.rate)} of each payment, ${money(taxFirst.yearly)} a year. Say below how it comes in to see what to count on each month.`)));
  else if (!anySaved) root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Side income"),
    // one sentence of what to do first, never zeros: the way on is in the side income's card below (a2-P8)
    ui.h("p", { class: "lede" }, "Say below how your side income comes in, and this page works out how much a month your plan can safely count on.")));
  for (const n of d.notes) root.append(ui.notice("info", n));

  let firstAsked = false;   // the first card that asks for the months has the filled button
  for (const it of d.items) root.append(itemCard(it));

  // the tax to set aside
  if (d.setAside) {
    const s = d.setAside;
    const e = d.estimates;
    root.append(ui.card("Tax to set aside", ui.row(
      ui.stat("Set aside from every payment", pct(s.rate), `self-employment and federal income tax${s.state ? ", and state tax" : ""}, on what comes in before expenses`),
    ),
    // a share to put aside as the money comes in, not a quarterly figure: what to send the IRS and when is the Estimated
    // payments page's one answer, said in the sentence below (round 8 review: "$3,514 a quarter to the IRS" sat above
    // "$3,577 by January 15" on one card). The year's tax is one sentence: as a tile it read in three pieces
    // ("$2,225 / This income adds / of tax a year: ...", usability review 2026-11-26)
    // said in the hero instead while the hero is the tax (p5-side-income-first-view): moved, not twice
    taxFirst ? null : ui.h("p", { dataset: { year: "" } }, `This income adds about ${money(s.yearly)} of tax a year: set aside about ${money(s.yearly / 12)} a month.`),
    ui.h("p", {}, !e.needed || (!e.nextDue && !e.overdue) ? "Your whole return does not need quarterly payments now: what is already withheld covers enough (the Estimated payments page checks)."
      : e.overdue ? `You need to pay the IRS every quarter, and ${money(e.overdue.amount)} of the payments due since ${longDate(e.overdue.due)} is not marked as paid: pay it now${e.nextDue ? `, then ${money(e.nextDue.amount)} by ${longDate(e.nextDue.due)}` : ""}.`
        : `You need to pay the IRS every quarter: the next payment is ${money(e.nextDue.amount)} by ${longDate(e.nextDue.due)}.`),
    e.needed && (e.nextDue || e.overdue) ? ui.h("p", { class: "muted small" }, `These come from the Estimated payments page, worked out from the Income page's ${money(d.items.reduce((t, it) => t + it.monthly, 0))} a month: the safe amount is ${e.harbour === "90% of this year's" || !e.harbour ? "90% of this year's tax" : e.harbour}, paid in four parts, and the rest is due in April.`) : null,
    ui.h("p", { class: "muted small" }, [
      "No one withholds tax from side income, so you pay it yourself during the year, or have more withheld from a paycheck at a job.",
      s.onAverage ? " Worked out from what came in on average over the months typed, not on the careful figure the plan counts on." : " Worked out from the Income page's figure; type the months for what really comes in.",
    ].join("")),
    ui.row(ui.h("a", { class: "btn secondary", href: "#/taxes/estimated" }, "Estimated payments"), ui.h("a", { class: "btn secondary", href: "#/taxes/self-employment" }, "Self-employment tax"))));
  }
  rulesCard();
  // each row a question with its page's name (S17)
  root.append(links(ctx, [
    { href: "#/goals/emergency-fund", ask: "How big a cushion do I need?", says: "Emergency fund" },
    { href: "#/career/business", ask: "What does the business keep after tax?", says: "Small business" },
  ]));

  function setCount(it, value) {
    pending = value === null ? `${it.name}: the plan counts the full ${money(it.monthly)} a month again.` : `${it.name}: your leftover figure and forecast now count on ${money(value)} a month. The tax pages stay on ${money(it.monthly)}.`;
    // on both halves of a raise from a later date (the chain), so the figure set here holds after the start date too (round 5)
    store.update((p) => { setCountOn(p, it, value); });
  }
  // the careful figure on file, said wherever it is (with too few months typed too), with the way back: it used to vanish
  // from this page once the months ran out while it kept lowering the left-over figure (review 2026-11-02)
  function countedSay(it) {
    const better = it.enough && it.countOn > 0 && Math.abs(it.counted - it.countOn) >= 1 && it.countOn < it.monthly - 0.5;
    return [ui.h("p", { class: "si-say" }, `Your plan counts on ${money(it.counted)} a month from this for spending and saving (the leftover figure and the forecast). The tax pages (Estimated payments, the April bill) still use the Income page's ${money(it.monthly)} a month; what comes in above ${money(it.counted)} is a bonus to save.`),
      ui.row(better ? ui.button(`Count on ${money(it.countOn)} instead`, () => setCount(it, Math.round(it.countOn)), { class: "secondary" }) : null,
        ui.button(`Count the full ${money(it.monthly)} again`, () => setCount(it, null), { class: "secondary" }))];
  }
  function itemCard(it) {
    const s = it.stats;
    const card = ui.card(it.name);
    // the quick way's green line, with its Undo, where its Save was
    if (said && typeof said === "object" && said.at === it.id) card.append(ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: (r) => { pending = { text: ui.undoneWords(r, said.back), at: it.id }; } } : {}));
    if (it.enough) {
      // with one side income the hero says the month to count on; the card does not say it a second time
      card.append(ui.row(
        one ? null : ui.stat("Count on", money(it.countOn), `a month: reached in ${s.reached} of the ${s.n} ${s.n === 1 ? "month" : "months"} typed`),
        ui.stat("Average", money(s.average), `a month; from ${money(s.low)} to ${money(s.high)}`),
      ));
      card.append(bars(it));
      // "count on" is saved apart (income[].countOn): the left-over figure, Forecast and Budget plan with it, while tax stays on
      // the Income page's amount. It used to overwrite that amount, so every tax page dropped and the quarterly payment shrank
      // to a third (round 4, 2026-11-02)
      if (it.counted !== null) card.append(...countedSay(it));
      else if (it.gap > 0.5 && it.countOn > 0) card.append(ui.h("p", { class: "si-say" }, `The Income page counts ${money(it.monthly)} a month, but less than that came in during ${it.below} of the ${s.n} ${s.n === 1 ? "month" : "months"}. Planning your spending with ${money(it.countOn)} keeps the lean months from catching you out; the rest is a bonus to save. The tax pages stay on ${money(it.monthly)}.`),
        ui.row(ui.button(`Count on ${money(it.countOn)} a month`, () => setCount(it, Math.round(it.countOn)))));
      else if (it.countOn <= 0) card.append(ui.h("p", { class: "si-say" }, `More than 1 month in 4 brought nothing, so there is no amount the plan can safely count on every month: keep it out of the monthly budget and save what comes.`));
      else card.append(ui.h("p", { class: "si-say" }, `The Income page's ${money(it.monthly)} a month is a careful figure: at least that much came in during ${s.n - it.below} of the ${s.n} months.`));
      if (s.cushion > 0.5) card.append(ui.h("p", {}, `To pay yourself the average, ${money(s.average)}, every month, you would have needed ${money(s.cushion)} saved at the worst point (${monthName(s.deepest)}). Keep a buffer like that in savings for this income.`));
      if (s.zeros) card.append(ui.h("p", { class: "muted small" }, `${s.zeros} of the months brought nothing.`));
    } else {
      card.append(ui.h("p", {}, `The Income page counts ${money(it.monthly)} a month. ${s.n ? `With only ${s.n} month${s.n === 1 ? "" : "s"} typed, there is not enough to say what to count on: type at least ${MIN_MONTHS}.` : "How does it come in?"}`));
      if (it.counted !== null) card.append(...countedSay(it));
    }
    // the months
    const fields = d.months.map((m) => ({ key: m, label: monthName(m), type: "money", min: 0 }));
    const values = Object.fromEntries(d.months.map((m, i) => [m, it.typedMonths[i]]));
    // Twelve boxes are one quiet row while none is typed (usability review 2026-11-26: the first view opened on twelve
    // empty boxes). Open after its own Save, and while a few months are typed but not enough for an answer: the answer
    // waits on these boxes. Shut once there is an answer, as before.
    // shut while none is typed and once there is an answer; open after its own Save and while 1 or 2 months wait for more
    const months = part(ctx, { id: `months-${it.id}`, kind: "own", title: "The last 12 months", says: s.n ? `${s.n} ${s.n === 1 ? "month" : "months"} typed` : "none typed",
      open: openId === it.id || (s.n > 0 && !it.enough), holds: d.months, body: [
        ui.h("p", { class: "muted small" }, "What came in each month, before tax and before expenses; leave a month empty if you do not know it, type 0 if nothing came."),
        ui.form(fields, values, (v) => {
          openId = it.id; pending = "Months saved.";
          // kept by the chain (it.key), so months typed before a raise's start date are still there after it (round 5)
          store.update((p) => { saveMonths(p, it, Object.fromEntries(d.months.map((m) => [m, v[m]]))); });
        }, { submitLabel: "Save the months" })] });
    // nothing typed yet: the quick way first (p5-side-income-open-12), two chips and one box. "About the same each month"
    // saves the usual month in each of the twelve (what Save the months would save had each been typed); "Up and down"
    // asks for the months themselves, since only they show how low a month gets. A chip changes nothing in the plan.
    if (!s.n) card.append(...quickWay(it, months));
    card.append(months);
    return card;
  }
  function quickWay(it, months) {
    const first = !firstAsked; firstAsked = true;
    let shape = shapes[it.id] ?? "same";
    const box = ui.form([{ key: "usual", label: "A usual month", type: "money", min: 0, required: true, help: "what comes in an ordinary month, before tax and before expenses" }], { usual: null },
      (v) => quick(it, v.usual), { submitLabel: "Use it for each month" });
    // one filled button on the screen: the first card's Save; a second side income's is outlined
    const save = first ? null : box.querySelector?.('button[type="submit"]');
    if (save) save.className = `${save.className ?? ""} secondary`.trim();
    const varies = ui.h("div", { class: "si-varies" },
      ui.h("p", {}, "Pay that jumps around is safer to plan at a low month, and only the months show how low: type what came in each month you know, at least 3."),
      ui.row(ui.button("Type each month", () => {
        months.open = true;
        months.scrollIntoView?.({ behavior: "smooth", block: "start" });
        months.querySelector?.("input")?.focus?.({ preventScroll: true });
      }, { class: "secondary", dataset: { typeMonths: it.id } })));
    const chip = (key, label) => ui.h("button", { type: "button", class: `chip${shape === key ? " on" : ""}`, "aria-pressed": shape === key ? "true" : "false", dataset: { shape: key }, onClick: () => { shapes[it.id] = shape = key; show(); } }, label);
    const chips = ui.h("div", { class: "chips", role: "group", "aria-label": `How ${it.name} comes in` }, chip("same", "About the same each month"), chip("varies", "Up and down"));
    function show() {
      box.style.display = shape === "same" ? "" : "none";
      varies.style.display = shape === "varies" ? "" : "none";
      for (const c of chips.children ?? []) { const on = c.dataset?.shape === shape; c.className = `chip${on ? " on" : ""}`; c.setAttribute?.("aria-pressed", on ? "true" : "false"); }
    }
    show();
    return [chips, box, varies];
  }
  function quick(it, amount) {
    const months = sameEachMonth(d.months, amount);
    if (!Object.keys(months).length) return false;
    const next = { at: it.id, text: `${it.name}: ${money(amount)} put in each of the last 12 months. Change any month under "The last 12 months".`, back: `${it.name}: back as it was, no month typed.` };
    pending = next;
    // one change Undo takes back (the twelve months, through saveMonths as Save the months writes them)
    next.undo = ui.undoable(store, (p) => { saveMonths(p, it, months); });
  }
  function bars(it) {
    const top = Math.max(1, ...it.typedMonths.filter((v) => v !== null));
    const box = ui.h("div", { class: "si-bars", role: "img", "aria-label": `The last 12 months of ${it.name}, with the amount to count on` },
      it.typedMonths.map((v) => ui.h("span", { class: v === null ? "none" : v < it.countOn ? "low" : null, style: { height: `${v === null ? 0 : Math.max(2, (v / top) * 100)}%` } })),
      ui.h("div", { class: "si-line", style: { bottom: `${(it.countOn / top) * 100}%` } }));
    return ui.h("div", {}, box, ui.h("div", { class: "si-ticks" }, d.months.map((m) => ui.h("span", {}, monthName(m, "short")))),
      ui.h("div", { class: "si-key" }, ui.h("i", {}), `the ${money(it.countOn)} to count on; gray months fell short of it`));
  }
  function rulesCard() {
    const r = d.rules;
    // a reading part of its own (core/ui/more.js); "2026 rules, the latest known" was 28 characters (R25: at most 20)
    root.append(part(ctx, { id: "forms", kind: "more", title: "Forms and records", card: true, says: r.stale ? `${r.year} rules (latest)` : `${r.year} rules`, body: [
      ui.h("ul", { class: "records" },
        ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, "Clients who pay you"), ui.h("span", { class: "rec-value" }, `from ${money(r.form1099NEC)}`)), ui.h("div", { class: "rec-sub" }, `send a Form 1099-NEC when they paid you ${money(r.form1099NEC)} or more in the year.`)),
        ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, "Payment apps and marketplaces"), ui.h("span", { class: "rec-value" }, `over ${money(r.form1099K.apps.amount)}`)), ui.h("div", { class: "rec-sub" }, `send a Form 1099-K over ${money(r.form1099K.apps.amount)} and more than ${r.form1099K.apps.payments} payments in the year.`)),
        ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, "Card readers and card processors"), ui.h("span", { class: "rec-value" }, "any amount")), ui.h("div", { class: "rec-sub" }, "send a Form 1099-K for card sales of any size.")),
        ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, "Taxed either way"), ui.h("span", { class: "rec-value" }, "all of it")), ui.h("div", { class: "rec-sub" }, `with or without a form, the profit is income; self-employment tax starts once ${Math.round(THRESHOLDS.seBase * 10000) / 100}% of the year's profit reaches ${money(THRESHOLDS.seTax)} (about ${money(THRESHOLDS.seTax / THRESHOLDS.seBase)} of profit).`)),
        ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, "Driving for it"), ui.h("span", { class: "rec-value" }, `${Math.round(r.mileage * 1000) / 10}¢ a mile`)), ui.h("div", { class: "rec-sub" }, `comes off the profit: keep a log of the date, the trip and the miles.${r.mileageSteps.length > 1 && !r.stale ? ` In ${r.year} the rate was ${r.mileageSteps.map((m, i) => `${m.cents}¢ ${i === 0 ? "from January" : `from ${new Date(`${m.from}T12:00:00`).toLocaleDateString("en-US", { month: "long" })}`}`).join(", then ")}.` : ""}`))),
      ui.h("p", { class: "muted small" }, "Expenses (supplies, a share of the phone, miles) go on the Self-employment page and lower the tax."),
      // the two pages' tax figures can differ (p5-side-vs-business): each says what it counts; one shared figure is later
      ui.h("p", { class: "muted small" }, "The Small business page works the same tax in more detail, with the costs, health insurance and credits you type there, so its figure can differ a little.")] }));
  }
}
