// modules/goals/house/view.js -- DOM only. How much home the income supports, the home you have in mind a
// month, the cash it takes and when you get there; the figures in one form ("The figures": five boxes, the rest under
// "More details (optional)"), and a button that puts the cash target on the Goals page. An empty price, rate, property
// tax or insurance box shows our guess in gray (smart guesses C9, K3): counted in the answer while it stays empty, never
// saved; opening the page writes nothing. Inside "The figures", "Share these figures" builds a link that carries only the
// home's own figures (core/share-link.js); opened on any phone it fills this page for that visit, and only "Keep these"
// (asked first, with Undo) puts them in the plan.
import { compute, DEFAULTS, FRONT, BACK, guessedWords, previewText, placeOf, previewsOf, mostHome, pageWarnings } from "./compute.js";
import { part, parts, links } from "../../../core/ui/more.js";
import { compute as homeOf } from "../../property/home/compute.js";
import { defineShare, visitOf, sharedTop, shareBlock, visitGo, NO_LINK } from "../../../core/share-link.js";

/**
 * What a link may carry from this page (core/share-link.js): the home and its loan, never the household's own savings,
 * monthly saving or date (saved, monthly, targetDate stay on the phone they were typed on: `stays`). Ranges are the
 * form's own; a price up to $100 million. Each figure's plain name is said after a share and before Keep.
 */
/**
 * movingFrom(plan, today) -> what the home the household owns now would leave if sold, for an owner who moves (j2-F28):
 * { name, value, owed, sellCosts, tax, net } from Your home's own "If you sold today" (property/home compute: the value, less
 * the mortgage, the selling costs and any tax on the gain), or null when the plan holds no home. Pure; this page's answer
 * (compute) counts only savings, and the page says so beside this figure.
 */
export function movingFrom(plan, today) {
  let h = null;
  try { h = homeOf(plan, { today }); } catch { h = null; }
  if (!h?.ready || !h.sale) return null;
  return { name: h.name, value: h.value, owed: h.owed, sellCosts: h.sale.costs ?? 0, tax: h.sale.tax ?? 0, net: h.sale.net };
}

export const SHARE_SPEC = defineShare({ page: "goals/house", path: ["whatIfs", "house"], stays: ["saved", "monthly", "targetDate"], fields: [
  { key: "price", as: "price", unit: "money", min: 0, max: 1e8, name: "the price" },
  { key: "downShare", as: "down", unit: "percent", min: 0, max: 1, name: "the down payment" },
  { key: "rate", as: "rate", unit: "percent", min: 0, max: 1, name: "the mortgage rate" },
  { key: "closingShare", as: "closing", unit: "percent", min: 0, max: 1, name: "the closing costs" },
  { key: "termYears", as: "term", unit: "whole", min: 5, max: 40, name: "the mortgage length" },
  { key: "taxRate", as: "tax", unit: "percent", min: 0, max: 1, name: "the property tax" },
  { key: "insuranceRate", as: "insurance", unit: "percent", min: 0, max: 1, name: "the home insurance" },
  { key: "hoaMonthly", as: "hoa", unit: "money", min: 0, max: 1e6, name: "the HOA fee" },
  { key: "reserveMonths", as: "reserve", unit: "whole", min: 0, max: 12, name: "the months kept in reserve" },
] });
const SHARED_KEYS = new Set(SHARE_SPEC.fields.map((f) => f.key));
/**
 * The green lines of a shared link (R7: each names the answer), one per case:
 *   kept   "Kept. A $420,000 home: about $3,040 a month."   (no monthly figure: "Kept. A $420,000 home.")
 *   worked "Worked out for this visit: a $420,000 home, about $3,040 a month."   (core/share-link.js adds "Nothing in your plan has changed.")
 */
export function shareWords(d, money) {
  const has = d.monthly !== null && Number.isFinite(d.monthly);
  return {
    kept: has ? `Kept. A ${money(d.inputs.price)} home: about ${money(d.monthly)} a month.` : `Kept. A ${money(d.inputs.price)} home.`,
    worked: has ? `Worked out for this visit: a ${money(d.inputs.price)} home, about ${money(d.monthly)} a month.` : `Worked out for this visit: a ${money(d.inputs.price)} home.`,
  };
}

// the confirmation shown on the next render: a string, WORKED, or { text, back, undo, at: "goal" } (a goal written in one
// tap, with the kit's Undo: design log 2026-11-26 "Remove with Undo, everywhere")
let pending = null;
let worked = false;
const WORKED = Symbol("worked");   // "Work it out" was tapped: the green line says the answer, and "The figures" stays open for the next try (A1, F6)

const STYLE = `
.hs-root .hs-list { list-style: none; margin: 0; padding: 0; }
.hs-root .hs-list li { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: var(--fs-sm); }
.hs-root .hs-list li:last-child { border-bottom: 0; }
.hs-root .hs-list b { white-space: nowrap; }
.hs-root .hs-way { display: flex; align-items: center; min-height: 44px; font-weight: 600; }
`;

/**
 * The first card's heading and one sentence (p5-hero-long, j2-F28): the answer, on every visit. Only quotes compute()'s
 * fields and movingFrom(); no figure is worked out here. An owner whose sale leaves nothing reads as a renter.
 *   A  no income, an example          "See what a home would cost you"
 *   B  income, an example             "Your income supports a home of up to about $77,440"
 *   C  an owner, an example           "Your next home" + the home the income supports (mostHome) + what the sale leaves
 *   D  a house goal, a renter         "Your "House down payment" goal of $30,000 buys a home of about $124,000"
 *   E  a house goal, an owner         "Your next home" + the design log's sentence
 *   F  saved, or a shared link        "A $450,000 home would cost about $3,130 a month" (an owner: "Your next home")
 * w = { money, exact, pct, monthYear, homeName }. -> { state, title, says }
 */
export function heroWords(d, { move = null, saved = false, live = false } = {}, w) {
  const { money, exact, pct, monthYear, homeName } = w;
  const x = d.inputs, owner = !!(move && move.net > 0);
  const over = d.maxPrice !== null && x.price > d.maxPrice;
  const overWords = `That is more than lenders would likely allow for your income: up to about ${money(d.maxPrice)}.`;
  const sale = owner ? money(move.net) : "";
  if (saved || live) {
    const T = money(d.cash.total), M = money(d.monthlySaving), when = d.readyDate ? monthYear(d.readyDate) : "";
    if (!owner) {
      const title = `A ${money(x.price)} home would cost about ${money(d.monthly)} a month`;
      const says = over ? overWords
        : live ? `It takes about ${T} in cash to buy it.`
        : d.monthsToGo === 0 ? `You have the ${T} in cash it takes to buy it.`
        : d.monthsToGo === null ? `It takes about ${T} in cash to buy. Type what you can save a month below to see when you have it.`
        : !Number.isFinite(d.monthsToGo) ? `At ${M} a month you would not reach the ${T} it takes.`
        : d.saved > 0 ? `With ${money(d.saved)} set aside and ${M} a month you have the ${T} it takes to buy by ${when}.`
        : `It takes about ${T} in cash to buy; at ${M} a month you have it by ${when}.`;
      return { state: "F", title, says };
    }
    const leaves = `Selling ${homeName} leaves about ${sale}`;
    const of = d.saved > 0 ? `${leaves} and you have ${money(d.saved)} set aside: ${money(d.have ?? d.saved)} of the ${T} in cash it takes` : `${leaves} of the ${T} in cash it takes`;
    const says = over ? `${leaves}, but a ${money(x.price)} home is more than lenders would likely allow for your income: up to about ${money(d.maxPrice)}.`
      : live ? `A ${money(x.price)} home takes about ${T} in cash to buy.`
      : d.monthsToGo === 0 ? (d.saved > 0 ? `${leaves} and you have ${money(d.saved)} set aside, enough for the ${T} in cash it takes.` : `${leaves}, enough for the ${T} in cash it takes.`)
      : d.monthsToGo === null ? `${of}. Type what you can save a month below to see when you have the rest.`
      : !Number.isFinite(d.monthsToGo) ? `${of}; at ${M} a month you would not reach the rest.`
      : `${of}; at ${M} a month you have the rest by ${when}.`;
    return { state: "F", title: "Your next home", says };
  }
  if (d.fromGoal) {
    if (owner) {
      // the design log's sentence word for word (2026-11-26 "The home goal for an owner who moves"), "pay" included
      const most = d.maxPrice !== null && x.price >= Math.round(d.maxPrice / 1000) * 1000 - 1000 ? ", the most your pay supports" : "";
      return { state: "E", title: "Your next home", says: `Selling ${homeName} would leave about ${sale} after its loan and the costs of selling. With your "${d.goal.name}" goal of ${exact(d.goalTarget)} on top, that buys a home of about ${money(x.price)}${most}. Change the figures below to try another home.` };
    }
    // a long typed name cannot fill the phone: past 30 characters the goal is "Your home goal"
    const named = String(d.goal?.name ?? "").length > 30 ? "Your home goal" : `Your "${d.goal.name}" goal`;
    return { state: "D", title: `${named} of ${exact(d.goalTarget)} buys a home of about ${money(x.price)}`,
      says: `That counts ${pct(x.downShare)} down, closing costs and ${x.reserveMonths} months of payments kept in reserve.${over ? ` ${overWords}` : ""} Change the figures below to try another home.` };
  }
  // C: the owner's answer first (j8-house-hero): the home the income supports, as the tiles under it quote it (mostHome), then
  // the sale's sentence word for word; with no income, the sale's sentence and the way to type a price, as before
  const mh = owner && d.maxPrice !== null ? mostHome(d) : null;
  if (owner && mh) return { state: "C", title: "Your next home", says: `Your income supports a home of up to about ${money(mh.price)}, or ${money(mh.monthly)} a month. Selling ${homeName} would leave about ${sale} after its loan and the costs of selling.` };
  if (owner) return { state: "C", title: "Your next home", says: `Selling ${homeName} would leave about ${sale} after its loan and the costs of selling. Type a price below to see what your next home would cost you.` };
  if (d.maxPrice === null) return { state: "A", title: "See what a home would cost you", says: "Type a price below and we work out the payment each month and the cash it takes to buy. Add your income to see how much home it supports." };
  return { state: "B", title: `Your income supports a home of up to about ${money(d.maxPrice)}`, says: "That is the most lenders usually allow with your income and your other loans. Type a price below to see what a home would cost you." };
}

export function render(page, ctx) {
  const { ui, fmt, store } = ctx;
  // a shared link in the address (core/share-link.js): the page is drawn from the link's figures for this visit only;
  // the plan itself is untouched (sv.plan is a copy with them in whatIfs.house)
  const sv = visitOf(ctx, SHARE_SPEC);
  const plan = sv.plan;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n / 10) * 10, cur);
  const pct = (x) => `${Math.round(x * 100)}%`;
  const monthYear = (iso) => { const m = /^(\d{4})-(\d{2})/.exec(String(iso ?? "")); return m ? new Date(Number(m[1]), Number(m[2]) - 1, 15).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : String(iso ?? ""); };
  const today = fmt.today();
  // our guesses for the empty boxes: compute() counts them itself (the estimators in compute.js, as ctx.guess works them), so
  // Your plan quotes the same answer; the box shows the figure the answer counts (x[k]), the help line its reason (previewsOf)
  const s = plan.whatIfs?.house ?? {};
  const blank = (k) => s[k] === null || s[k] === undefined || s[k] === "" || !Number.isFinite(Number(s[k]));
  // an owner who moves (j2-F28, e3-P2): what the present home would leave after its loan is cash toward the next one, counted
  // by compute itself (params.sale), so the cash, "When you get there" and the home a house goal buys all rest on it
  const move = movingFrom(plan, today);
  const d = compute(plan, { today, ...(move && move.net > 0 ? { sale: move.net } : {}) });
  const g = previewsOf(plan, { today });
  const x = d.inputs;
  const shown = new Set(d.previewed ?? []);
  const where = placeOf(plan);
  const root = ui.h("div", { class: "hs-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (pending === WORKED) pending = d.monthly !== null && Number.isFinite(d.monthly) ? `Saved. A ${money(x.price)} home: about ${money(d.monthly)} a month.` : "Saved.";
  // a goal written in one tap: its green line, with Undo, is drawn where the button was (in "When you get there")
  const goalSaid = pending && typeof pending === "object" ? pending : null;
  if (pending && !goalSaid) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); }
  pending = null;
  root.append(...sharedTop(ctx, SHARE_SPEC, sv, shareWords(d, money)));
  const keepOpen = worked; worked = false;
  const saved = !!plan.whatIfs?.house;

  const example = !saved && !d.fromGoal && !sv.live;
  // an owner whose sale leaves nothing reads as a renter: nothing is said about the sale
  const owner = !!(move && move.net > 0);
  const homeName = owner ? (/^(house|home)$/i.test(move.name.trim()) ? `your ${move.name.trim().toLowerCase()}` : move.name) : "";
  // the first card, on every visit: the answer as a heading and one sentence (p5-hero-long; heroWords above)
  const hero = heroWords(d, { move, saved, live: sv.live }, { money, exact: (n) => fmt.money(n, cur), pct, monthYear, homeName });
  root.append(ui.h("section", { class: "card accent hero", dataset: { hero: hero.state } },
    ui.h("h1", {}, hero.title),
    ui.h("p", { class: "lede" }, hero.says),
    // no income: one quiet row to the Income page (no second card and button)
    d.maxPrice === null ? ui.h("a", { class: "hs-way", href: "#/cashflow/income" }, "Add your income \u203a") : null));
  // the amber lines, without the over-the-income one: the first card says that with money (pageWarnings in compute.js)
  for (const w of pageWarnings(d)) root.append(ui.notice("warn", w));

  // one home only (j2-F28): the most the income supports and that same home's payment; the home in the boxes has its own card
  const most = mostHome(d);
  if (most) root.append(ui.card("What your income supports", ui.row(
    ui.stat("Up to about", money(most.price), `at a ${Number((x.rate * 100).toFixed(2))}% mortgage rate`),
    ui.stat("Its payment a month", money(most.monthly), "with property tax and insurance"),
  ), ui.h("p", { class: "muted small" }, `"Supports" is not "comfortable": check the budget on Expenses.`),
  // the lenders' two rules, one quiet tap away (simple first; the answer above is what they give)
  ui.h("div", { class: "folds" }, part(ctx, { id: "rules", kind: "how", body: () => [ui.h("p", { class: "muted small" }, `Lenders like housing under ${pct(FRONT)} of income before tax (${money(d.maxFront)} a month for you) and all debt payments under ${pct(BACK)} (${money(d.maxBack)} left after your other loans and cards). The ${d.rule === "front" ? "first" : "second"} is the tighter one for you.`)] }))));

  // nothing typed and no house goal: the figures are an invented home, said so above them, with the one box that makes them
  // yours right above (review 2026-11-26, p5-empty-confident-answers: "A $370,000 home ... Cash needed $89,700" read as an
  // answer on an empty plan). Leaving the box saves it, as "Work it out" would; the page then shows that home.
  // two boxes, the price and what can be saved a month, and one button (c3 fix P12: the line "Type what you can save a
  // month" pointed into a shut part; a box that saved on leaving made the example "yours" from a monthly figure alone)
  let first = null;
  if (example) {
    first = ui.form([
      { key: "firstPrice", label: "Price of the home you have in mind", type: "money", min: 0, required: true, missing: "Type the price of a home you have in mind.", placeholder: money(x.price).replace(/^\$/, "") },
      // one box on the first view (the answer page's budget); the monthly saving one tap away, named for what it holds
      { key: "firstMonthly", label: "Saved toward it a month", type: "money", min: 0, more: true },
    ], {}, (v) => {
      pending = WORKED; worked = true;
      store.update((p) => { p.whatIfs = p.whatIfs ?? {}; p.whatIfs.house = { ...(p.whatIfs.house ?? {}), price: v.firstPrice, ...(v.firstMonthly > 0 ? { monthly: v.firstMonthly } : {}) }; });
    }, { submitLabel: "Work it out", moreLabel: "What you can save a month (optional)" });
    root.append(ui.card(null, first));
  }
  // the home in the boxes: its month and its cash in sight, the breakdown in one shut "N more numbers" (simple first)
  const li = (label, value, bold) => ui.h("li", {}, ui.h("span", {}, bold ? ui.h("b", {}, label) : label), ui.h("b", {}, value));
  const breakdown = [
    li("Mortgage (principal and interest)", money(d.parts.principalInterest)),
    li("Property tax and insurance", money(d.parts.taxInsurance)),
    d.parts.hoa ? li("Home owners' association fee (HOA)", money(d.parts.hoa)) : null,
    li(`Down payment (${pct(x.downShare)})`, money(d.cash.down)),
    li(`Closing costs (about ${pct(x.closingShare)})`, money(d.cash.closing)),
    li(`Cash left over after buying (${x.reserveMonths} months of the payment)`, money(d.cash.reserves)),
  ].filter(Boolean);
  // which figures are our guesses: said next to the answer, never folded away (docs/OPTIONAL.md R9 #5), saved or not; while
  // the figures are an example the Example line names the price, so the price is left out here (p5-gray-figure)
  // an owner whose sale covers the example home (uy-y2): the first card now also names the home the income supports, so the
  // figures said twice go one tap away: what is left over moves into "How the sale is counted", and "When you get there"
  // says it in words
  const coveredExample = example && owner && (d.have ?? d.saved) >= d.cash.total;
  const guessLine = guessedWords([...shown].filter((k) => !(example && k === "price")));
  root.append(ui.card(example ? null : `A ${money(x.price)} home`, example ? ui.h("p", { class: "muted small", dataset: { example: "" } }, `Example, not yours: a ${money(x.price)} home`) : null,
    ui.h("ul", { class: "hs-list" }, li("A month", money(d.monthly), true), li("Cash needed", money(d.cash.total), true)),
    // an owner who moves: what the sale leaves and what is set aside, against the cash needed (e3-P2: counted, not only said)
    owner ? ui.h("ul", { class: "hs-list", dataset: { sale: "" } },
      ui.h("li", {}, ui.h("span", {}, `From selling ${homeName}`), ui.h("b", {}, money(d.sale ?? 0))),
      d.saved > 0 ? ui.h("li", {}, ui.h("span", {}, "Set aside"), ui.h("b", {}, money(d.saved))) : null,
      coveredExample ? null : ui.h("li", {}, ui.h("span", {}, ui.h("b", {}, (d.have ?? d.saved) >= d.cash.total ? "Left over after buying" : "Still to save")), ui.h("b", {}, money(Math.abs(d.cash.total - (d.have ?? d.saved)))))) : null,
    ui.h("div", { class: "folds" },
      part(ctx, { id: "numbers", kind: "more", n: breakdown.length, noun: "numbers", one: "number", body: () => [ui.h("ul", { class: "hs-list" }, ...breakdown)] }),
      owner ? part(ctx, { id: "move", kind: "item", title: "How the sale is counted", body: () => saleBody() }) : null),
    guessLine ? ui.h("p", { class: "muted small" }, guessLine) : null));

  // when
  const when = ui.card("When you get there");
  const saveWay = d.monthsToGo === null && !sv.live && example && !((d.have ?? d.saved) > 0) && !(d.monthlySaving > 0) && !d.goal
    ? ui.button("Add what you can save a month", () => openMonthly(), { class: "secondary small" }) : null;
  const have = owner ? `${money(d.sale ?? 0)} from the sale${d.saved > 0 ? ` and ${money(d.saved)} set aside` : ""}` : `${money(d.saved)} set aside${d.goal ? ` (the "${d.goal.name}" goal)` : ""}`;
  if (d.monthsToGo === 0) when.append(ui.h("p", {}, coveredExample ? "You have it: the sale covers the cash it takes." : `You have it: ${have}.`));
  else if (d.monthsToGo !== null) when.append(ui.h("p", {}, Number.isFinite(d.monthsToGo) ? `With ${have} and ${money(d.monthlySaving)} a month, you have it in about ${Math.ceil(d.monthsToGo / 12 * 10) / 10} years (${monthYear(d.readyDate)}).` : `At ${money(d.monthlySaving)} a month it is not reached in 100 years.`));
  // while a shared link shows, the savings boxes are not drawn (a link never carries them): the line does not point at them
  // nothing set aside and nothing a month: no "$0 set aside", just what to type (p5-empty-confident-answers)
  // while the example shows, that line is a way instead (p5-fold-label-late): an outlined button, in the row under it, that
  // opens the first form's "What you can save a month" line and puts the cursor in its box; opening it writes nothing
  else if (saveWay) { /* the button, in the row below */ }
  else when.append(ui.h("p", {}, sv.live ? `${have[0].toUpperCase()}${have.slice(1)}. Your savings stay your own: the link does not carry them.` : !((d.have ?? d.saved) > 0) && !(d.monthlySaving > 0) && !d.goal ? "Type what you can save a month in the figures below to see when you get there." : `${have[0].toUpperCase()}${have.slice(1)}; enter what you save a month below to see when.`));
  if (d.neededMonthly !== null) when.append(ui.h("p", {}, `To have it by ${monthYear(d.target)}: about ${money(d.neededMonthly)} a month.`));
  // The goal button only once the figures are the person's own: before, a filled "Update the goal" with the example's
  // figures replaced a $50,000 goal with $97,000 in one tap. It names both amounts, and it is outlined (Save is the action).
  const newTarget = Math.round(d.cash.total / 100) * 100;
  const changes = d.goal && Math.abs((d.goal.target ?? 0) - newTarget) >= 100;
  // while a shared link shows nothing but "Keep these" writes the plan: no goal button
  const goalButton = !saved || sv.live ? null : d.goal ? (changes ? ui.button(`Change the goal from ${fmt.money(d.goal.target ?? 0, cur)} to ${fmt.money(newTarget, cur)}`, () => goalWrite(), { class: "secondary" }) : null) : ui.button(`Make it a goal (${fmt.money(newTarget, cur)})`, () => goalWrite(), { class: "secondary" });
  // (not while the example's own boxes are on top: they say it; c3 fix P12)
  if (!saved && !d.goal && !example) when.append(ui.h("p", { class: "muted small" }, "Put the home you have in mind in the figures below and save; then it can become a goal."));
  // one tap writes the goal, with the kit's Undo (design log 2026-11-26 "Remove with Undo, everywhere"); after the Undo the
  // words say what is back, or ui.undoneWords' when the goal was changed since
  const goalWrite = () => {
    const name = d.goal ? d.goal.name : "House down payment";
    let undo = null;
    pending = d.goal
      ? { at: "goal", text: `Goal changed to ${fmt.money(newTarget, cur)}.`, back: `The ${name} goal is back at ${fmt.money(d.goal.target ?? 0, cur)}.`, undo: () => undo?.() ?? { done: 0, kept: 0 } }
      : { at: "goal", text: `Goal added: ${name}, ${fmt.money(newTarget, cur)}.`, back: `The ${name} goal is taken off the Goals page.`, undo: () => undo?.() ?? { done: 0, kept: 0 } };
    undo = ui.undoable(store, (p) => {
      p.goals = p.goals ?? [];
      const g = d.goal ? p.goals.find((y) => y.id === d.goal.id) : null;
      const target = newTarget;
      if (g) Object.assign(g, { target, targetDate: d.target || g.targetDate, monthly: x.monthly ?? g.monthly });
      else p.goals.push({ id: ui.uid(), name: "House down payment", icon: "🏠", target, targetDate: d.target || "", priority: 2, saved: x.saved ?? 0, fundedBy: [], monthly: x.monthly ?? 0, rate: null, inflates: true });
    });
  };
  if (goalSaid) when.append(goalSaid.back
    ? ui.notice("ok", goalSaid.text, { undo: goalSaid.undo, undone: (r) => { pending = ui.undoneWords(r, goalSaid.back); } })
    : ui.notice("ok", goalSaid.text));
  when.append(ui.row(saveWay, goalButton, ui.h("a", { class: "btn secondary", href: "#/goals/goals" }, "Goals")));
  root.append(when);

  function openMonthly() {
    const fold = first?.querySelector?.(".form-more");
    if (fold) fold.open = true;
    const box = first?.querySelector?.('[name="firstMonthly"]');
    box?.scrollIntoView?.({ block: "center", behavior: "smooth" });
    box?.focus?.({ preventScroll: true });
  }

  // "How the sale is counted": Your home's own "If you sold today", and what changes for someone who keeps the home (only
  // what is set aside counts, toward the same home), so the assumption is never hidden
  function saleBody() {
    return [ui.h("ul", { class: "hs-list" },
      ui.h("li", {}, ui.h("span", {}, "What it is worth"), ui.h("b", {}, money(move.value))),
      ui.h("li", {}, ui.h("span", {}, "Still owed on it"), ui.h("b", {}, `\u2212${money(move.owed)}`)),
      ui.h("li", {}, ui.h("span", {}, "Selling costs"), ui.h("b", {}, `\u2212${money(move.sellCosts)}`)),
      move.tax > 0.5 ? ui.h("li", {}, ui.h("span", {}, "Tax on the gain"), ui.h("b", {}, `\u2212${money(move.tax)}`)) : null,
      ui.h("li", {}, ui.h("span", {}, ui.h("b", {}, "Left from the sale")), ui.h("b", {}, money(Math.max(0, move.net)))),
      coveredExample ? ui.h("li", {}, ui.h("span", {}, "Left over after buying this home"), ui.h("b", {}, money((d.have ?? d.saved) - d.cash.total))) : null),
    ui.h("p", { class: "muted small" }, "As Your home works out \u201cIf you sold today\u201d: today\u2019s value, less the mortgage, the selling costs and any tax on the gain."),
    ui.h("p", { class: "muted small" }, `Keeping ${homeName} instead? Then only what you set aside counts toward the ${money(d.cash.total)} this home needs: ${money(d.saved)} now${d.monthlySaving > 0 ? `, and ${money(d.monthlySaving)} a month` : ""}.`)];
  }

  // The figures: the five boxes most people change, then "More details (optional)". A box with our guess is empty with the
  // gray figure; a folded box with no guess is empty and its help says what an empty box counts (no example sits in a box)
  const ours = (k, own) => (shown.has(k) ? [`Our guess: ${g[k].why}${/[.!?]$/.test(g[k].why) ? "" : "."}`, own].filter(Boolean).join(" ") : own);
  const gray = (k, type) => (shown.has(k) ? previewText(x[k], type) : type === "percent" ? "" : undefined);
  const pctField = (key, label, help, more) => ({ key, label, type: "percent", min: 0, max: 100, help, placeholder: gray(key, "percent"), more: more || undefined });
  const pct1 = (r) => `${Number((r * 100).toFixed(2))}%`;
  const fields = [
    { key: "price", label: "Home price", type: "money", min: 0, help: ours("price"), placeholder: gray("price", "money") },
    // a figure in a box nobody typed says where it comes from (critic e9 P2): black is what Work it out saves, gray is our guess
    pctField("downShare", "Down payment", blank("downShare") ? `We start at ${pct(DEFAULTS.downShare)}, which avoids mortgage insurance.` : "20% avoids mortgage insurance."),
    pctField("rate", "Mortgage rate a year", ours("rate")),
    { key: "saved", label: "Set aside so far", type: "money", min: 0, help: "Left empty, we use the Goals page's house goal." },
    { key: "monthly", label: "Saved toward it a month", type: "money", min: 0, help: "Left empty, we use the house goal's monthly amount." },
    pctField("closingShare", "Closing costs, share of price", `Left empty, we count ${pct1(DEFAULTS.closingShare)} of the price; closing costs usually run 2% to 5%.`, true),
    { key: "termYears", label: "Mortgage length (years)", type: "number", min: 5, max: 40, step: "1", help: `Left empty, we count ${DEFAULTS.termYears} years.`, more: true },
    pctField("taxRate", "Property tax a year, share of value", ours("taxRate", shown.has("taxRate") ? "" : `Left empty, we count ${pct1(DEFAULTS.taxRate)} of the value.`), true),
    pctField("insuranceRate", "Home insurance a year, share of value", ours("insuranceRate", shown.has("insuranceRate") ? "" : `Left empty, we count ${pct1(DEFAULTS.insuranceRate)} of the value.`), true),
    { key: "hoaMonthly", label: "Home owners' association fee a month (HOA)", type: "money", min: 0, help: "Leave it empty if there is none.", more: true },
    { key: "reserveMonths", label: "Months of payments kept in reserve", type: "number", min: 0, max: 12, step: "1", help: `Left empty, we count ${DEFAULTS.reserveMonths} months, what lenders often like to see.`, more: true },
    { key: "targetDate", label: "Buy by", type: "date", help: "Leave it empty to use the house goal's date.", more: true },
  ];
  // the boxes show the figures the page works with: opened from the goal, the price its cash buys (not an example), so "Work
  // it out" without a change saves what the page shows; a box with our guess opens empty (gray), and so does a folded box
  // nobody filled in
  const SHOWN_FIRST = ["price", "downShare", "rate"];
  // while a shared link shows, the boxes are the link's: the household's own savings and date are not drawn (a link never
  // carries them, and this visit writes nothing)
  const boxes = sv.live ? fields.filter((f) => SHARED_KEYS.has(f.key)) : fields;
  const values = Object.fromEntries(boxes.map((f) => [f.key, f.key === "targetDate" ? s.targetDate || ""
    : shown.has(f.key) ? null
    : SHOWN_FIRST.includes(f.key) ? x[f.key]
    : blank(f.key) ? null : Number(s[f.key])]));
  const form = ui.form(boxes, values, (v) => {
    // a shared link: worked out for this visit (the figures go into the address), never saved
    if (sv.live) { worked = true; const r = visitGo(ctx, SHARE_SPEC, v); if (r !== true) { worked = false; return ui.fieldError(form.querySelector?.(`[name="${r || "price"}"]`), r ? NO_LINK : "Type a figure first."); } return; }
    pending = WORKED; worked = true;
    store.update((p) => { p.whatIfs = p.whatIfs ?? {}; p.whatIfs.house = Object.fromEntries(fields.map((f) => [f.key, f.type === "date" ? v[f.key] || "" : v[f.key] ?? null])); });
  }, { submitLabel: "Work it out" });
  // asks first (open until the page has an answer of the person's own; a link's figures are not, so the part is open while
  // one shows and the visitor sees where to change them: critic P5), then folds under the answer (docs/OPTIONAL.md R8)
  // (while the figures are an example, the one price box above is the first step: the other boxes wait one tap away)
  // under the form, "Share these figures" (only when a figure is typed): a link with this page's own figures and nothing else
  root.append(ui.h("div", {}, parts(ctx, { id: "figures", kind: "figures", says: money(x.price), guess: shown.size, open: (!saved && !example) || keepOpen || sv.live, holds: boxes.map((f) => f.key), body: [
    // what a faint figure in a box is, said where the boxes are (p5-gray-figure); nothing with no guess at all
    shown.size ? ui.h("p", { class: "muted small" }, `An empty box uses a typical figure for ${where}, shown faint in the box.`) : null,
    form, ...shareBlock(ctx, SHARE_SPEC, s)].filter(Boolean) })));
  root.append(ui.h("div", {}, links(ctx, [
    { href: "#/property/rent-vs-buy", ask: "Is it better to rent or buy?", says: "Rent vs buy" },
    { href: "#/debt/ratios", ask: "How would a lender see my debts?", says: "What lenders see" },
  ])));
}
