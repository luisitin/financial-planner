// modules/career/offer-compare/view.js -- DOM only. The job you have against up to three offers. Simple first (design log
// 2026-11-12): with no offer, what the job now keeps a year and an offer asked in three boxes (who, salary, bonus; the rest
// under "More details (optional)"); with offers, the answer first (which pays more after tax, by how much a year, and
// what the offers' blanks leave out), each job as a row with Change and Remove, "+ Add another offer"; the job now's
// figures, the comparison's settings and the working are parts of core/ui/more.js. No job on file: what to add first.
import { compute, MAX_OFFERS, DEFAULTS, SAME_WITHIN } from "./compute.js";
import { parts } from "../../../core/ui/more.js";

let pending = null;   // the confirmation shown on the next render
let openId = null;    // the form just saved stays open on the next draw (R17), then shuts
/** For tests: forget the line and the open form of an earlier draw. */
export function _reset() { pending = null; openId = null; }

const STYLE = `
.oc-root .oc-lines { list-style: none; margin: 0; padding: 0; }
.oc-root .oc-lines li { display: flex; justify-content: space-between; gap: 12px; padding: 7px 0; border-bottom: 1px solid var(--line); font-size: var(--fs-sm); }
.oc-root .oc-lines li:last-child { border-bottom: 0; }
.oc-root .oc-lines li span:last-child { white-space: nowrap; font-variant-numeric: tabular-nums; }
.oc-root .oc-lines .oc-tot { font-weight: 700; }
.oc-root .oc-job h3 { margin: 0 0 4px; font-size: var(--fs-base, 15px); }
.oc-root .oc-add { margin: 4px 0 16px; }
.oc-root .oc-leaves { margin: 10px 0 0; }
`;
/** What an offer's blank boxes leave at nothing (compute's LEFT_OUT keys), in plain words. */
const LEFT_WORDS = { match: "a retirement match", stock: "stock", hsa: "health account money", other: "other benefits" };
const andList = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n / 10) * 10, cur);
  const big = (n) => fmt.money(Math.round(n / 100) * 100, cur);
  const today = fmt.today();
  const d = compute(plan, { today });
  const root = ui.h("div", { class: "oc-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  // a removal carries its Undo and stays until the next change (p5-remove-native-confirm); other lines go after 4 seconds.
  // An offer just removed (or put back) has its line where its row stood, in the list of jobs (e1-P6); a saved offer's
  // line stands over its open form.
  let rowLine = null, savedAt = null, partSaid = null;
  const justSaved = openId; openId = null;
  if (pending) {
    const said = pending; pending = null;
    if (said.at !== undefined && (said.notice || said.back)) rowLine = { at: said.at, n: said.notice ? said.notice((t, at) => { pending = { back: t, at }; }) : ui.notice("ok", said.back) };
    else if (said.row) savedAt = { id: said.row, n: ui.notice("ok", said.text) };
    else if (said.part) partSaid = { form: said.part, n: ui.notice("ok", said.text) };
    else { const n = said.notice ? said.notice((t) => { pending = t; }) : ui.notice("ok", said); root.append(n); if (!said.notice) setTimeout(() => n.remove(), 4000); }
  }
  const s = plan.whatIfs?.offers ?? {};
  const offers = s.offers ?? [];
  const save = (msg, fn) => { pending = msg; store.update((p) => { p.whatIfs = p.whatIfs ?? {}; p.whatIfs.offers = p.whatIfs.offers ?? {}; fn(p.whatIfs.offers); }); };
  const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent");
  const c = s.current ?? {};
  // whose job: a couple's page names the person ("Ana's job now"); a name typed for the job now wins
  const nowName = c.name ? c.name : adults.length > 1 && d.person?.name ? `${d.person.name}'s job now` : "your job now";
  const nameOf = (o) => (o.current ? cap(nowName) : o.name);
  const yrs = d.years === 1 ? "1 year" : `${d.years} years`;
  const optionAt = (id) => d.options?.find((o) => o.id === id) ?? null;

  // ---- the first view
  if (!d.ready) {
    // no job on file and no offer: what to add first, one filled button; an offer can still be compared (the form stays open, R20)
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Compare a job offer"),
      ui.h("p", { class: "lede" }, "First add your pay on the Income page, so an offer has something to beat."),
      ui.h("div", { class: "row" }, ui.h("a", { class: "btn", href: "#/cashflow/income" }, "Add my pay"))));
    root.append(ui.card("No job now? Add an offer", addForm(true)));
  } else if (!offers.length) {
    const now = d.options[0];
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Compare a job offer"),
      ui.h("p", { class: "lede" }, `${cap(nowName)} keeps ${adults.length > 1 && !c.name ? "" : "you "}about ${big(now.perYear)} a year after tax and the commute, on average over the next ${yrs}.`)));
    root.append(ui.card("Add the job you are thinking about", addForm(false)));
  } else {
    root.append(verdictCard());
  }
  for (const n of d.notes ?? []) root.append(ui.notice("info", n));
  if (d.forfeit > 0.5) root.append(ui.notice("info", `Leaving gives up stock still to vest at your employer: about ${big(d.forfeit)} at today's price. The comparison counts only the part that would vest in the ${d.years === 1 ? "year" : `${d.years} years`}.`));
  if (rowLine) { root.append(rowLine.n); rowLine = null; }   // the last offer gone: the line stands under the first view

  // ---- the parts: the working, the job now's figures, the comparison's settings
  const nowFields = [
    { key: "salary", label: "Salary a year", type: "money", min: 0, help: "leave blank to use your pay on the Income page" },
    { key: "bonus", label: "Bonus a year (what you expect)", type: "money", min: 0, help: "leave blank to use your bonuses on the Income page" },
    { key: "stockYearly", label: "Stock a year", type: "money", min: 0, help: "leave blank to use your grants as they vest (Employer stock page)" },
    { key: "matchYearly", label: "Employer's retirement money a year", type: "money", min: 0, help: "leave blank to use the match on the Retirement contributions page" },
    ...shared(),
  ];
  const typed = (o, keys) => keys.filter((k) => o?.[k] !== null && o?.[k] !== undefined && o?.[k] !== "").length;
  const setFields = [
    adults.length > 1 ? { key: "personId", label: "Whose job", type: "select", options: adults.map((p) => ({ value: p.id, label: p.name || "Someone" })) } : null,
    { key: "years", label: "Years to compare", type: "number", min: 1, max: 10, step: "1", help: "how long you would stay; stock grants often vest over 4" },
  ].filter(Boolean);
  const saidAt = (form) => (partSaid?.form === form ? partSaid.n : null);
  root.append(parts(ctx,
    d.ready && { id: "how", kind: "how", says: d.options.length === 1 ? "the first year" : `${d.options.length} jobs, year one`, body: () => [
      ...d.options.map(yearLines),
      ui.h("p", { class: "muted small" }, `Kept means pay and benefits, less tax, the health premiums you pay${d.options.some((x) => x.lost > 0.5) ? ", child care account money there is no care to pay back for" : ""}, moving and the commute. The retirement match and health-account money count as yours now, though you may have to stay a while to keep the match. Stock counts at today's value. Later years use that year's tax brackets and Social Security limit. A year is the ${yrs} compared, spread evenly.`),
    ] },
    // the job now's figures and the comparison's two settings: one part, each form with its own Save
    { id: "own", kind: "own", open: justSaved === "current" || justSaved === "compare" || undefined,
      set: typed(c, nowFields.map((f) => f.key)) + typed(s, ["years", ...(adults.length > 1 ? ["personId"] : [])]), missing: !d.hasJob,
      holds: [...nowFields, ...setFields].map((f) => f.key), body: () => [
        ui.h("h3", {}, "How it compares"),
        saidAt("compare"),
        ui.form(setFields, { personId: d.person?.id ?? "", years: d.years }, (v) => { openId = "compare"; save({ part: "compare", text: "Saved." }, (w) => { if (v.personId !== undefined) w.personId = v.personId; w.years = v.years ?? DEFAULTS.years; }); }, { submitLabel: "Save" }),
        ui.h("h3", {}, cap(nowName)),
        saidAt("current"),
        ui.h("p", { class: "muted small" }, "Leave a box blank to use what the plan already knows."),
        ui.form(nowFields, Object.fromEntries(nowFields.map((f) => [f.key, c[f.key] ?? null])), (v) => { openId = "current"; save({ part: "current", text: "Your job now is saved." }, (w) => { w.current = clean(v); }); }, { submitLabel: "Save" }),
      ] },
  ));
  root.append(ui.card("More on this", ui.row(ui.h("a", { class: "btn secondary", href: "#/career/salary" }, "Salary and raises"), ui.h("a", { class: "btn secondary", href: "#/career/benefits" }, "Work benefits"), ui.h("a", { class: "btn secondary", href: "#/investments/employer-stock" }, "Employer stock"))));

  // ---- with offers: the answer, what it leaves out, each job as a row, "+ Add another offer"
  function verdictCard() {
    const v = d.verdict, best = optionAt(v.best), other = v.other ? optionAt(v.other) : null;
    const after = `after tax and the commute, over ${yrs}`;
    const several = offers.length > 1;
    const headline = v.kind === "offer" ? ui.stat(`${best.name} pays more`, big(v.byYear), `a year more than ${nowName}, ${after}`)
      : v.kind === "now" ? ui.stat(`${cap(nowName)} pays more`, big(v.byYear), `a year more than ${best.name}${several ? ", the best offer" : ""}, ${after}`)
      : v.kind === "same" ? ui.stat(`${best.name} and ${nowName}`, "About the same", `less than ${money(SAME_WITHIN)} a year apart, ${after}`)
      : other ? ui.stat(`${best.name} pays the most`, big(v.byYear), `a year more than ${other.name}, ${after}`)
      : ui.stat(`At ${best.name} you would keep`, big(best.perYear), `a year, ${after}`);
    // the advice's limits: what an offer's blank boxes leave at nothing while the job now counts it
    const missing = d.options.filter((o) => o.leftOut?.length);
    const things = [...new Set(missing.flatMap((o) => o.leftOut))].map((k) => LEFT_WORDS[k]);
    const leaves = missing.length ? ui.h("p", { class: "muted small oc-leaves" }, `Not typed for ${andList(missing.map((o) => o.name))}: ${andList(things)}, which ${nowName} has. Tap Change to add ${things.length > 1 ? "them" : "it"}.`) : null;
    const items = [];
    d.options.forEach((o, k) => {   // in the order typed (the job now first): a row never jumps when its figures change
      if (rowLine?.at === k) { items.push(ui.h("li", { class: "row-line" }, rowLine.n)); rowLine = null; }
      if (o.current && !d.hasJob) return;   // no job on file: no row saying "$0 a year kept" for a job there is not (check of un/n4)
      items.push(...jobRow(o, k));
    });
    if (rowLine) { items.push(ui.h("li", { class: "row-line" }, rowLine.n)); rowLine = null; }
    const card = ui.h("section", { class: "card" }, ui.h("h2", {}, "Which pays more"), ui.row(headline), leaves, ui.h("ul", { class: "records" }, items));
    if (offers.length < MAX_OFFERS) {
      const holder = ui.h("div", { class: "oc-add" });
      const btn = ui.button("+ Add another offer", () => { btn.remove(); holder.append(ui.h("h3", {}, "Another offer"), addForm(false)); }, { class: "secondary" });
      holder.append(ui.row(btn));
      card.append(holder);
    }
    return card;
  }
  function jobRow(o, k) {
    // "best" needs two rows on screen to be the best of (with no job on file the job-now row is not drawn)
    const rowsShown = d.options.filter((x) => d.hasJob || !x.current).length;
    const i = offers.findIndex((x) => x.id === o.id);
    const more = o.vsCurrentYear >= 0;
    const sub = [o.current ? "a year kept" : d.hasJob ? `${big(Math.abs(o.vsCurrentYear))} a year ${more ? "more" : "less"} than now` : "a year kept",
      o.stockYears > 0 ? `if its stock halved, ${big(o.ifStockHalvesYear)}` : null].filter(Boolean).join("; ");
    const li = ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, nameOf(o), o.id === d.best && rowsShown > 1 ? " " : null, o.id === d.best && rowsShown > 1 ? ui.h("span", { class: "pill ok" }, "best") : null), ui.h("span", { class: "rec-value" }, big(o.perYear))),
      ui.h("div", { class: "rec-sub" }, sub));
    if (o.current) return [li];
    const raw = offers[i] ?? {};
    const name = raw.name || `Offer ${i + 1}`;
    let close = null;
    const formFor = () => matchHints(ui.form(offerFields(), Object.fromEntries(offerFields().map((f) => [f.key, raw[f.key] ?? null])), (v) => { openId = o.id; save({ row: o.id, text: `${v.name || name} is saved.` }, (w) => { const x = w.offers.find((y) => y.id === o.id); if (x) Object.assign(x, clean(v)); }); }, { submitLabel: "Save" }));
    const change = ui.button("Change", () => {
      if (close) { close(); close = null; change.setAttribute?.("aria-expanded", "false"); return; }
      if (li.parentElement) close = ui.openUnder(li, (holder) => holder.append(formFor()));
      else { const holder = ui.h("li", { class: "rec-form" }, formFor()); li.after?.(holder); close = () => holder.remove(); }   // a page drawn off screen (a test)
      change.setAttribute?.("aria-expanded", "true");
    }, { class: "secondary", "aria-expanded": "false", "aria-label": `Change ${name}` });
    li.append(ui.h("div", { class: "rec-foot" }, change,
      ui.button("Remove this offer", () => { openId = null; pending = ui.removeWithUndo(store, (p) => { const w = p.whatIfs?.offers; if (w?.offers) w.offers = w.offers.filter((y) => y.id !== o.id); }, name, { at: k }); }, { class: "secondary" })));
    // just saved: the form stays open under its row, the green line over it
    if (justSaved === o.id) { const holder = ui.h("li", { class: "rec-form" }, savedAt?.id === o.id ? savedAt.n : null, formFor()); return [li, holder]; }
    return [li];
  }
  /** The add form: three boxes first (who, salary, bonus), the rest under "More details (optional)". */
  function addForm(outlined) {
    // the next free "offer-N": the same Save writes the same plan (S9), never two offers with one id
    let n = offers.length + 1;
    while (offers.some((x) => x.id === `offer-${n}`)) n++;
    const form = matchHints(ui.form(offerFields(), { name: "" }, (v) => { const id = `offer-${n}`; openId = null; save(`${v.name || `Offer ${offers.length + 1}`} is added.`, (w) => { w.offers = w.offers ?? []; w.offers.push({ id, ...clean(v) }); }); }, { submitLabel: "Add the offer" }));
    if (outlined) form.querySelector?.("[type=submit]")?.classList?.add("secondary");   // the one filled button is "Add my pay"
    return form;
  }

  function yearLines(o) {
    const y = o.yearly, t = o.tax;
    const line = (label, amount, minus = false) => (amount > 0.5 ? ui.h("li", {}, ui.h("span", {}, label), ui.h("span", {}, `${minus ? "−" : ""}${money(amount)}`)) : null);
    const kept = o.afterTax - o.time.commuteCost;
    return ui.h("div", { class: "oc-job" }, ui.h("h3", {}, `${nameOf(o)}: the first year`),
      ui.h("ul", { class: "oc-lines" }, [
        line("Salary", y.salary), line("Bonus", y.bonus), line("Sign-on bonus", o.signOn), line("Stock", y.stock), line("Retirement match", y.match), line("Health account money", y.hsa), line("Other benefits", y.other),
        line("Health premiums you pay", y.premium, true), line("Federal income tax", t.federal, true), line("Social Security and Medicare", t.payroll, true), line("State tax", t.state, true), line("Child care account money lost", o.lost, true), line("Moving", o.moving, true), line("Commute", o.time.commuteCost, true),
        ui.h("li", { class: "oc-tot" }, ui.h("span", {}, "Kept the first year"), ui.h("span", {}, money(kept))),
      ]),
      o.time.work > 0 ? ui.h("p", { class: "muted small" }, [
        `${Math.round(o.time.work).toLocaleString("en-US")} hours of work a year (${o.inputs.hoursWeek} a week, ${o.inputs.ptoDays} days off)`,
        o.time.commuteHours > 0 ? `${Math.round(o.time.commuteHours).toLocaleString("en-US")} hours on the commute` : "no commute",
      ].join("; ") + ".") : null,
      o.perHour !== null ? ui.h("p", { class: "small" }, `In an ordinary year you keep about ${fmt.money(o.perHour, cur)} for every hour of work and commuting.`) : null);
  }
  function shared(forOffer = false) {
    const now = d.options?.[0]?.inputs;
    const same = (v, fallback) => (forOffer && now && d.hasJob ? `leave blank to use the same as your job now (${v})` : fallback);
    return [
      { key: "hsaEmployer", label: "Employer's health account money a year", type: "money", min: 0 },
      { key: "premium", label: "Health insurance you pay a year", type: "money", min: 0, help: "your share; in 2026 workers paid $1,672 a year on average for single coverage, $7,471 for family coverage (KFF)" },
      { key: "otherYearly", label: "Other benefits worth a year", type: "money", min: 0, help: "a pension, tuition help, meals, a phone: the ones you would use" },
      { key: "ptoDays", label: "Paid days off a year, holidays too", type: "number", min: 0, max: 100, step: "1", help: same(now?.ptoDays, `leave blank for ${DEFAULTS.ptoDays}, the average after a year at a job for workers who get paid time off: 11 vacation days and 8 holidays (BLS)`) },
      { key: "hoursWeek", label: "Hours worked a week", type: "number", min: 0, max: 100, step: "1", help: same(now?.hoursWeek, `leave blank for ${DEFAULTS.hoursWeek}`) },
      { key: "officeDays", label: "Days a week at the workplace", type: "number", min: 0, max: 7, step: "1", help: `leave blank for ${DEFAULTS.officeDays}; 0 if fully remote` },
      { key: "commuteMinutes", label: "Commute each way, minutes", type: "number", min: 0, max: 300, step: "1", help: "the US average is 27 minutes (Census, 2025)" },
      { key: "commuteCost", label: "Commute cost a day, both ways", type: "money", min: 0, help: "fuel, parking, tolls, transit" },
      { key: "raise", label: "Raise every year", type: "percent", min: 0, max: 30, help: forOffer ? same(now ? `${Number((now.raise * 100).toFixed(1))}%` : "", "leave blank to use the raise on the Income page") : "leave blank to use the raise on the Income page" },
      { key: "stateRate", label: "State income tax rate", type: "percent", min: 0, max: 15, help: "leave blank to use your state now (the State tax page)" },
    ];
  }
  /** An offer's boxes: who, salary and bonus first (the ones the comparison needs to say anything); the rest folded. */
  function offerFields() {
    return [
      { key: "name", label: "Who is offering", type: "text", placeholder: "e.g. the company's name" },
      { key: "salary", label: "Salary a year", type: "money", min: 0, required: true },
      { key: "bonus", label: "Bonus a year (what you expect)", type: "money", min: 0 },
      ...[
        { key: "matchRate", label: "Retirement match: for each dollar you put in, they add", type: "percent", min: 0, max: 300, help: "50 means 50 cents for every dollar you put in" },
        { key: "matchUpTo", label: "Matches what you put in, up to this share of your pay", type: "percent", min: 0, max: 100, help: "a share of your pay; 6 means the first 6%" },
        { key: "signOn", label: "Sign-on bonus (once)", type: "money", min: 0 },
        { key: "stockYearly", label: "Stock a year", type: "money", min: 0, help: "the grant's value divided by the years it vests over" },
        ...shared(true),
        { key: "movingCost", label: "Moving costs (once)", type: "money", min: 0 },
      ].map((f) => ({ ...f, more: true })),
    ];
  }
  function matchHints(form) {
    const set = (name, text) => { const el = form.querySelector(`[name=${name}]`); if (el) el.placeholder = text; };
    set("matchRate", "e.g. 50"); set("matchUpTo", "e.g. 6");
    return form;
  }
  function clean(v) { const out = {}; for (const [k, x] of Object.entries(v)) out[k] = typeof x === "string" ? x.trim() : x ?? null; return out; }
}
