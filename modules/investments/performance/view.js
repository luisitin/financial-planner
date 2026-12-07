// modules/investments/performance/view.js -- DOM only. The answer and one sentence first, then at most four tiles, then
// the quiet rows; each account once ("Each account" only with two or more measured), and the way on. Quiet rows, one card, all
// shut (core/ui/more.js; docs/OPTIONAL.md): "Gain on each holding since you bought it" (once a cost is typed), "Pick the period"
// (a shorter stretch or your own dates, for this visit only: nothing is saved), "N more stretches" (between saved balances), "Compare with"
// (the plan's index mix or your own, kept in the plan with a green line and Undo) and "How this is worked out" (Settings' "Show how answers are
// worked out" opens it). Gap list, next 60, item 48.
import { compute, PERIODS, COMPARE_PRESETS } from "./compute.js";
import { parts, links } from "../../../core/ui/more.js";
import * as W from "./words.js";

let period = null;    // the stretch picked on this visit: a PERIODS key or { from, to }; never saved, never on the phone
let pending = null;   // { part, saved?, text?, undo?, back? }: the row to keep open after a pick or a save (R17), and its green line
let datesOpen = false; // "My own dates" shows its two boxes

const PAGE = "investments/performance";
/** The page's memory, for its tests. */
export const _test = { reset() { period = null; pending = null; datesOpen = false; }, get period() { return period; } };

export function render(root, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today(), period: period ?? undefined, parts: true });
  const money = (n) => fmt.money(n, cur);
  const pc = W.pc;
  const signed = (n) => W.signed(n, cur);
  const said = pending; pending = null;
  const again = () => (typeof ctx.redraw === "function" ? ctx.redraw() : (root.replaceChildren?.(), render(root, ctx)));
  const drivers = driversPart(ctx, d, cur, said);
  if (!d.ready) {
    // one sentence and one filled button, by what is missing (design log 2026-11-26 "Investment pages: the first step by
    // what is missing"); compute's notes are not drawn here: the sentence says them
    const step = W.firstStep(d);
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "How your investments have done"), ui.h("p", { class: "lede" }, step.text), ui.row(ui.h("a", { class: "btn", href: step.href }, step.label))));
    // the holdings' own gains need no saved points: the one real figure this page can give before they exist
    root.append(ui.h("div", {}, parts(ctx, drivers)));
    return;
  }
  const o = d.overall;
  // only some accounts have two saved balances: the title names them and the lede says how much of the whole they hold
  const measured = W.measuredPart(plan, d);
  // the accounts waiting for a second saved balance are said in the hero with the button that fixes it, never again in a
  // notice under it (uf-f3 fix P13); with every account measured, the notice and button stand as before
  const oneNote = d.notes.some((n) => W.ONE_BALANCE.test(n));
  const inHero = !!measured && oneNote;
  const ready = d.accounts.filter((a) => a.ready);
  const saveTotals = () => ui.row(ui.h("a", { class: "btn secondary", href: "#/balance/net-worth" }, "Save today's totals on Net worth"));
  // the answer and one sentence: what grew to what (the plan's figure and the one to compare with are tiles, said once)
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, W.heroTitle(measured, o.twrAnnual, o.years < 0.9)),
    ui.h("p", { class: "lede" }, `${W.heroPart(measured, inHero ? d.accounts.length - ready.length : 0)}${W.growthSentence(o, cur)}`),
    inHero ? saveTotals() : null,
  ));
  for (const n of d.notes) if (!(inHero && W.ONE_BALANCE.test(n)) && !W.SHORT_NOTE.test(n)) root.append(ui.notice("info", n));
  if (ready.some((a) => a.years < 0.5)) root.append(ui.notice("info", W.SHORT_STRETCH));
  // a note about accounts left out says what to do: a button to Net worth, where balances are saved (in a row of its own,
  // with the card gap under it: it touched the card below)
  if (oneNote && !inHero) root.append(ui.h("div", { style: { marginBottom: "1em" } }, saveTotals()));
  const bench = W.benchTile(d.compare.mix, d.benchmark);
  root.append(ui.card(null, ui.row(
    ui.stat(W.earnedLabel(measured), pc(o.twrAnnual), "a year, leaving out what you added"),
    W.showOwn(o) ? ui.stat("You earned", pc(o.mwr), "a year, counting when your money went in") : null,
    ui.stat(W.PLAN_TILE.label, fmt.pct(d.expected, 1), W.PLAN_TILE.sub),
    bench ? ui.stat(bench.label, bench.value, bench.sub) : null,
  )));
  root.append(ui.h("div", {}, parts(ctx,
    drivers,
    stretchesPart(ctx, ready, cur),
    periodPart(ctx, d, said, again),
    comparePart(ctx, d, said),
    { id: "how", kind: "how", body: ui.h("p", { class: "muted small" }, W.howWords(W.earnedLabel(measured), W.showOwn(o))) })));
  // each account once: with one measured, the hero and the tiles are its figures; with two or more, one record each
  if (ready.length > 1) root.append(ui.card(W.EACH_TITLE,
    ui.h("ul", { class: "records" }, ready.map((a) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, a.name), ui.h("span", { class: "rec-value" }, `${pc(a.twrAnnual)} a year`)),
      ui.h("div", { class: "rec-sub" }, W.accountSub(a, cur)))))));
  // the way on through the topic (design log 2026-11-26 "The way on leads through the topic")
  root.append(links(ctx, W.WAY_ON));
}

/** "N more stretches": each stretch between two saved balances, drawn only when an account has two or more (one stretch is
 *  the whole span the hero already says); with several accounts, grouped under each name. */
function stretchesPart(ctx, ready, cur) {
  const { ui, fmt } = ctx;
  const many = ready.filter((a) => (a.periods?.length ?? 0) >= 2);
  if (!many.length) return null;
  const n = many.reduce((s, a) => s + a.periods.length, 0);
  const list = (a) => ui.h("ul", { class: "records" }, a.periods.map((p) => ui.h("li", {},
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${fmt.date(p.from)} to ${fmt.date(p.to)}`), ui.h("span", { class: "rec-value" }, W.pc(p.rate))),
    ui.h("div", { class: "rec-sub" }, W.stretchSub(p, cur)))));
  return { id: "stretches", kind: "more", n, noun: "stretches", one: "stretch",
    body: [ui.h("p", { class: "muted small" }, W.STRETCHES_INTRO), ...(ready.length > 1 ? many.map((a) => [ui.h("h3", {}, a.name), list(a)]) : [list(many[0])])] };
}

/** The green line after an Undo, brought wholly into view once drawn: half under the top bar, the shell would repeat it
 *  at the bottom of the screen (critic P5: the same words twice). */
const shown = (ui, n) => { ui.reveal?.(n, { block: "nearest" }); return n; };

/** A chip, as core/ui/more.js's choice() draws one (a toggle button; never a filled button). */
const chip = (ui, text, on, run, extra = {}) => ui.h("button", { type: "button", class: on ? "chip on" : "chip", "aria-pressed": on ? "true" : "false", onClick: run, ...extra }, text);

/** "Gain on each holding since you bought it": best first, worst last. Left out until a holding has a price and a cost
 *  (a row with nothing to show but a hint is not drawn; critic P6). */
function driversPart(ctx, d, cur, said) {
  const { ui } = ctx;
  const dr = d.drivers;
  if (!dr?.rows.length) return null;
  const row = (r) => ui.h("li", {},
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, r.symbol, r.name && r.name !== r.symbol ? ui.h("span", { class: "muted small" }, ` ${r.name}`) : null), ui.h("span", { class: "rec-value" }, W.signed(r.gain, cur))),
    ui.h("div", { class: "rec-sub" }, W.driverSub(r, dr.total, cur)));
  const half = dr.between ? dr.shown.length / 2 : dr.shown.length;
  const list = dr.rows.length ? ui.h("ul", { class: "records" },
    dr.shown.slice(0, half).map(row),
    dr.between ? ui.h("li", {}, ui.h("div", { class: "rec-sub" }, W.betweenWords(dr.between))) : null,
    dr.shown.slice(half).map(row)) : null;
  const left = W.leftWords(dr.left);
  return { id: "drivers", kind: "more", title: W.DRIVERS_TITLE, says: `${dr.rows.length} holding${dr.rows.length === 1 ? "" : "s"}`,
    open: said?.part === "drivers",
    body: [
      ui.h("p", {}, W.driversIntro(dr, cur)),
      d.ready ? ui.h("p", { class: "muted small" }, W.NOT_THE_PERIOD) : null,
      list,
      left ? ui.h("p", { class: "muted small" }, left) : null,
      dr.left.length ? ui.h("a", { class: "btn secondary", href: "#/investments/holdings", style: { justifySelf: "start" } }, "Open Holdings") : null,
    ] };
}

/** "Pick the period": quick chips and your own dates; only what this page measures changes, for this visit. */
function periodPart(ctx, d, said, again) {
  const { ui } = ctx;
  const per = d.period;
  const on = period === null ? "all" : typeof period === "object" ? "own" : period;
  const pick = (key) => { period = key === "all" ? null : key; datesOpen = false; pending = { part: "period" }; again(); };
  const holder = ui.h("div", {});
  const dates = () => {
    const first = per.first ?? d.overall.from, last = per.last ?? d.overall.to;
    const values = typeof period === "object" && period ? { from: period.from, to: period.to } : { from: first, to: last };
    const form = ui.form([
      { key: "from", label: "From", type: "date", max: "today" },
      { key: "to", label: "To", type: "date", max: "today" },
    ], values, (v) => {
      if (!v.from || !v.to) return ui.fieldError(form.elements?.[!v.from ? "from" : "to"], "Pick a date in both boxes.");
      if (v.from >= v.to) return ui.fieldError(form.elements?.to, W.DATES_BACKWARDS);
      // dates that take in every saved point (the two the boxes start with) are "Since the first saved point" (critic P6)
      const every = v.from <= first && v.to >= last;
      period = every ? null : { from: v.from, to: v.to }; datesOpen = !every; pending = { part: "period" }; again();
      return false;
    }, { submitLabel: "Measure these dates" });
    return form;
  };
  const ownChip = chip(ui, "My own dates", on === "own", () => {
    datesOpen = !datesOpen;
    ownChip.setAttribute?.("aria-expanded", datesOpen ? "true" : "false");
    holder.replaceChildren?.(...(datesOpen ? [dates()] : []));
  }, { "aria-expanded": datesOpen || on === "own" ? "true" : "false" });
  if (datesOpen || on === "own") holder.append(dates());
  return { id: "period", kind: "own", title: "Pick the period", says: W.periodStatus(per), fix: per.fellBack ? 1 : 0,
    open: said?.part === "period",
    body: [
      ui.h("p", { class: "muted small" }, "Measure a shorter stretch, or dates of your own. Only what this page shows changes: nothing is saved."),
      ui.h("div", { class: "chips", role: "group", "aria-label": "Pick the period" }, PERIODS.map((p) => chip(ui, p.label, on === p.key, () => { if (on !== p.key) pick(p.key); })), ownChip),
      holder,
      per.fellBack ? ui.notice("error", W.FELL_BACK) : ui.h("p", {}, W.periodSentence(per)),
    ] };
}

/** "Compare with": the plan's index mix, a ready-made one, or the person's own (investments.benchmark, with Undo). */
function comparePart(ctx, d, said) {
  const { ui } = ctx;
  const mix = d.compare.mix, own = mix.source === "own";
  const planShare = Number(ctx.plan.retirement?.stocksNow ?? 0.7);
  const same = (m, s) => Math.abs(m.stocks - s) < 0.0005 && Math.abs(m.bills) < 0.0005;
  const choose = (m) => {
    const back = W.compareBack(mix);
    const next = { part: "compare", saved: true, back };
    pending = next;
    next.undo = ui.undoable(ctx.store, (dr) => { dr.investments ??= {}; if (m) dr.investments.benchmark = m; else delete dr.investments.benchmark; });
    if (!next.undo) pending = null;
  };
  const presets = COMPARE_PRESETS.filter((s) => Math.abs(s - planShare) >= 0.0005);
  const hit = own ? presets.find((s) => same(mix, s)) : undefined;
  const holder = ui.h("div", {});
  let boxOpen = false;
  const ownForm = () => {
    // to a tenth of a percent, so a saved third (33.3 x 3 = 99.9) is taken as it stands (whole percents gave 99: critic M4)
    const tenth = (x) => Math.round(x * 1000) / 10;
    const values = own ? { stocks: tenth(mix.stocks), bonds: tenth(mix.bonds), bills: tenth(mix.bills) } : {};
    const form = ui.form([
      { key: "stocks", label: "Stocks", type: "number", min: 0, max: 100, step: "any", help: "US stocks (the S&P 500), in %" },
      { key: "bonds", label: "Bonds", type: "number", min: 0, max: 100, step: "any", help: "10-year US Treasury bonds, in %" },
      { key: "bills", label: "Cash", type: "number", min: 0, max: 100, step: "any", help: "3-month Treasury bills, in %" },
    ], values, (v) => {
      const s = v.stocks ?? 0, b = v.bonds ?? 0, c = v.bills ?? 0, sum = s + b + c;
      if (Math.abs(sum - 100) > 0.5) return ui.fieldError(form.elements?.stocks, W.mixOff(sum));
      choose({ stocks: s / sum, bonds: b / sum, bills: c / sum });
    }, { submitLabel: "Compare with this mix" });
    return form;
  };
  const typeChip = chip(ui, "Type my own", false, () => { boxOpen = !boxOpen; typeChip.setAttribute?.("aria-expanded", boxOpen ? "true" : "false"); holder.replaceChildren?.(...(boxOpen ? [ownForm()] : [])); }, { "aria-expanded": "false" });
  const why = d.compare.why ?? "short";
  const green = said?.part === "compare" ? (said.saved
    ? ui.notice("ok", W.compareSaved(mix, d.benchmark, why), said.undo ? { undo: said.undo, undone: (r) => { pending = { part: "compare", text: ui.undoneWords(r, said.back) }; } } : {})
    : said.text ? shown(ui, ui.notice("ok", said.text)) : null) : null;
  return { id: "compare", kind: "own", title: "Compare with", says: W.compareStatus(mix), set: own ? true : 0,
    open: said?.part === "compare",
    body: [
      ui.h("p", { class: "muted small" }, "Your return set beside a plain mix of index funds over the same calendar years: US stocks (the S&P 500), US government bonds (10-year Treasury) and cash (3-month Treasury bills)."),
      ui.h("div", { class: "chips", role: "group", "aria-label": "Compare with" },
        chip(ui, `Your plan's mix: ${Math.round(planShare * 100)}% stocks`, !own, () => { if (own) choose(null); }),
        presets.map((s) => chip(ui, s === 1 ? "All stocks" : `${Math.round(s * 100)}% stocks`, hit === s, () => { if (hit !== s) choose({ stocks: s, bonds: Math.round((1 - s) * 100) / 100, bills: 0 }); })),
        own && hit === undefined ? chip(ui, `Yours: ${W.mixWords(mix)}`, true, () => { }) : null,
        typeChip),
      holder,
      green,
      // with no figure, a green line after a save already says why: not twice
      green && said.saved && !d.benchmark ? null : ui.h("p", {}, W.compareLine(mix, d.benchmark, why)),
    ] };
}
