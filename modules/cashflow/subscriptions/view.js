// modules/cashflow/subscriptions/view.js -- DOM only. The yearly cost of everything that
// renews by itself, biggest first, with "still worth it?" as the question the page asks.
// One tap away (docs/OPTIONAL.md): "How to ask for a lower price" (Bills and regular payments links here with
// ?show=lower when a bill went up; with no subscription it is drawn only for that link) and the payees you hid.
import { compute } from "./compute.js";
import { compute as recurring } from "../recurring/compute.js";
import { hideRow, hiddenPart } from "../recurring/view.js";
import { parts } from "../../../core/ui/more.js";
import { selectChips } from "../expenses/short-form.js";

let pending = null;   // { text, at: "list" | "hidden" }: what a hide or put-back did, said on the next render where it was done
// the quiet "Not a subscription" under a found row: a text link in weight, a 44 px tap (ue-e2 item 10, p2-subscriptions-polish)
const QUIET = Object.freeze({ background: "none", border: "0", padding: "0 2px", minHeight: "44px", color: "var(--accent)", font: "inherit", fontSize: "var(--fs-sm)", cursor: "pointer", textAlign: "left", whiteSpace: "nowrap" });
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Dec 12" (with the year when it is not this year's: "Jan 7, 2028"). */
export const shortDay = (iso, today) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? "")); if (!m) return ""; const w = `${MON[Number(m[2]) - 1]} ${Number(m[3])}`; return String(today ?? "").slice(0, 4) === m[1] ? w : `${w}, ${m[1]}`; };
/** The hero's sentence: "Your subscriptions cost $1,236 a year." */
export const headWords = (yearly, money) => `Your subscriptions cost ${money(yearly)} a year.`;
/** A row's detail on one line: "$48 every month · next Dec 12 · from your bank". Cents only when the amount has them. */
export function detailWords(i, { amount, today, rise = null }) {
  return [`${amount(i.amount)} ${i.cadenceLabel}`, rise !== null ? `now ${amount(rise)}` : null, i.next ? `next ${shortDay(i.next, today)}` : null, i.source === "found" ? "from your bank" : null].filter(Boolean).join(" · ");
}

/** How often, as the add form offers it: the two ways a subscription renews. */
export const SUB_PERIODS = Object.freeze([["monthly", "Every month"], ["annual", "Once a year"]]);
/** The expense row the add form writes: a line on Expenses under Subscriptions (not a must-pay bill unless marked there). */
export function subFrom(v, id) {
  return { id, name: String(v.name ?? "").trim(), category: "subscriptions", amount: Number(v.amount) || 0, period: v.period === "annual" ? "annual" : "monthly", inflates: true, essential: false };
}
/** The green line after an add: "Added Streaming: $15.99 every month, $192 a year." */
export const subAddedWords = (e, money, amount) => `Added ${e.name}: ${amount(e.amount)} ${e.period === "annual" ? "once a year" : "every month"}, ${money(e.period === "annual" ? e.amount : e.amount * 12)} a year.`;
/**
 * The add form, here on this page (e2-P4: "Type a subscription" landed on Expenses' summary with no box to type in): What is
 * it; How much each time; How often as chips (not inside a <label>: e2-P2). Saved to plan.expenses under Subscriptions, where
 * Expenses shows it too, with an Undo.
 */
function addForm(ctx, { onCancel = null } = {}) {
  const { ui, fmt, store } = ctx;
  const cur = ctx.plan.meta.currency;
  const money = (n) => fmt.money(n, cur);
  const amount = (n) => { const a = Math.abs(Number(n) || 0); return fmt.money(a, cur, undefined, Math.round(a * 100) % 100 ? 2 : 0); };
  const f = ui.form([
    { key: "name", label: "What is it", required: true, placeholder: "Streaming, the gym, an app" },
    { key: "amount", label: "How much each time", type: "money", min: 0, required: true },
    { key: "period", label: "How often", type: "select", options: SUB_PERIODS.map(([value, label]) => ({ value, label })) },
  ], { period: "monthly" }, (v) => {
    const e = subFrom(v, ui.uid());
    if (!e.name || !(e.amount > 0)) return false;
    const undo = ui.undoable(store, (d) => { d.expenses = [...(d.expenses ?? []), e]; });
    if (undo) pending = { text: subAddedWords(e, money, amount), at: "list", undo, undone: `${e.name} is off the list again.` };
  }, { submitLabel: "Add it", ...(onCancel ? { onCancel } : {}) });
  const chips = selectChips(ui, f, "period", SUB_PERIODS, "How often");
  const lab = chips?.parentNode;
  if (lab?.tagName?.toLowerCase() === "label") { const box = ui.h("div", { class: "field" }); box.append(...[...lab.childNodes]); lab.replaceWith(box); }
  return f;
}

/** The plain steps of "How to ask for a lower price" (gap #6, K6 as it fits the promise: nobody calls for you). */
export const LOWER_PRICE_STEPS = Object.freeze([
  "Know your price and a rival's: what you pay now, and what another company charges a new customer for the same thing.",
  "Call or chat, and ask for the department that keeps customers (often called retention, or cancellations).",
  "Ask what they can do to lower your bill: a cheaper plan, a deal for new customers, a discount for staying.",
  "Be ready to cancel. The best offer often comes once you say you are leaving.",
  "Write down the new price and the day it ends.",
  "Put a reminder for that day on the Money calendar, so the price does not creep back up.",
]);

/** "How to ask for a lower price" as a part (kind "how": a reading part, kept open on this phone once opened by hand). */
export function lowerPricePart(ctx) {
  const { ui } = ctx;
  return { id: "lower", kind: "how", title: "How to ask for a lower price", says: `${LOWER_PRICE_STEPS.length} steps`,
    body: () => [
      ui.h("ol", { style: { margin: "0", paddingLeft: "20px", display: "grid", gap: "6px" } }, LOWER_PRICE_STEPS.map((s) => ui.h("li", {}, s))),
      ui.h("p", { class: "muted small" }, "Nobody calls a company for you from here: the call is yours, and so is canceling. It works best for phone, internet, TV, streaming and insurance."),
      ui.row(ui.h("a", { class: "btn secondary", href: "#/household/calendar" }, "Open the Money calendar")),
    ] };
}

export function render(root, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const today = fmt.today();
  const d = compute(plan, { today });
  // bank amounts keep their cents (design log 2026-09-16); a whole-dollar one reads "$48", not "$48.00"
  const amount = (n) => { const a = Math.abs(Number(n) || 0); return fmt.money(a, cur, undefined, Math.round(a * 100) % 100 ? 2 : 0); };

  const said = pending; pending = null;
  // a hide comes back with its Undo (ue-e2 item 11)
  const okLine = said ? ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: (r) => { pending = { text: ui.undoneWords(r, said.undone), at: said.at }; } } : {}) : null;
  const say = (at) => (t, undo = null, undone = null) => { pending = undo ? { text: t, at, undo, undone } : { text: t, at }; };
  const rec = recurring(plan, { today: fmt.today() });
  const hidden = rec.hidden;
  const hiddenHere = hidden.length > 0;
  // a bill that went up says its new price beside the usual one the year counts, in Bills and regular payments' words
  const rises = new Map(rec.changes.filter((c) => c.kind === "up").map((c) => [c.key, c.to]));
  if (!d.hasData) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "Subscriptions"),
      ui.h("p", { class: "lede" }, "Streaming, phone, gym, apps: the charges that renew by themselves. This page adds up what they cost you a year so the ones you no longer use stand out."),
    ));
    // typing one is the easy start on a phone, here on this page (e2-P4: the hand-off to Expenses had no box to type in); the
    // bank file is the outlined second way under it (ue-e2 item 10, p2-empty-states-bank-first)
    root.append(ui.card("Type a subscription", addForm(ctx),
      ui.h("p", { class: "muted small", style: { marginTop: "12px" } }, "Or bring in a file from your bank: the page finds them by itself, the same shop and the same amount every month."),
      ui.row(ui.h("a", { class: "btn secondary", href: "#/transactions/import" }, "Import a bank file"))));
    if (okLine && !(said.at === "hidden" && hiddenHere)) root.append(okLine);
    // the steps are for any bill that went up: Bills and regular payments links here (?show=lower) also when no bill is a
    // subscription, so they are drawn for that link; otherwise the empty page stays as short as it was (critic F5)
    const asked = ctx.route?.query?.show === "lower";
    const more = parts(ctx, asked ? lowerPricePart(ctx) : null, hiddenPart(ctx, hidden, say("hidden"), { open: said?.at === "hidden", said: said?.at === "hidden" ? okLine : null }));
    if (more) root.append(more);
    return;
  }
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, headWords(d.yearly, (n) => fmt.money(n, cur))),
    ui.h("p", { class: "lede" }, `${d.count} subscription${d.count === 1 ? "" : "s"}, ${fmt.money(d.monthly, cur)} a month. Go down the list and ask of each one: did I use this last month?`),
  ));
  // a typed one opens its own form on Expenses, with a way back here (CF-5, F2)
  const openTyped = (i) => ctx.go("cashflow", "expenses", [], { edit: i.expenseId, back: "cashflow/subscriptions" });
  // another one, typed here: the form folds behind an outlined button once the list has something (design rules)
  const addHost = ui.h("div");
  const addBtn = ui.button("+ Add another subscription", () => { addBtn.style.display = "none"; addHost.replaceChildren(addForm(ctx, { onCancel: () => { addHost.replaceChildren(); addBtn.style.display = ""; } })); addHost.querySelector?.("input")?.focus?.(); }, { class: "secondary" });
  root.append(ui.card("Biggest first", okLine && !(said.at === "hidden" && hiddenHere) ? okLine : null,
    ui.h("ul", { class: "page-list" }, d.items.map((i) => ui.h("li", i.source === "typed" ? { role: "link", tabindex: "0", style: { cursor: "pointer" }, onClick: () => openTyped(i),
      onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } } : {},
      ui.h("span", { class: "ic" }, i.icon),
      // no "typed" pill: the found ones say "from your bank"; "Not a subscription" is a quiet link under the row, lighter than
      // the price (p2-subscriptions-polish)
      ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, i.name), ui.h("div", { class: "d" }, detailWords(i, { amount, today, rise: i.source === "found" && rises.has(i.key) ? rises.get(i.key) : null })),
        i.source === "found" ? ui.h("button", { type: "button", style: QUIET, "aria-label": `${i.name} is not a subscription`, onClick: () => hideRow(ctx, { key: i.key, payee: i.name }, say("list"), { what: "subscription" }) }, "Not a subscription") : null),
      ui.h("span", { class: "st", style: { textAlign: "right" } }, ui.h("div", { style: { fontWeight: "600" } }, fmt.money(i.yearly, cur)), ui.h("div", { class: "muted small" }, "a year"),
        i.source === "typed" ? ui.h("div", { class: "muted small" }, "Edit ›") : null)))),
    ui.h("p", { class: "muted small" }, "You cancel with the company itself, not here; once the charges stop, the item drops off this list on its own."),
    // names what is on Expenses: the found ones are not (p2-subscriptions-polish)
    // one typed: its own form on Expenses, with a way back (e2-P4: it opened Expenses' summary); more: each row opens its own
    (() => { const t = d.items.filter((i) => i.source === "typed"); return t.length === 1 ? ui.row(ui.button(`Change ${t[0].name} on Expenses`, () => openTyped(t[0]), { class: "secondary" })) : null; })(),
    addHost, addBtn,
  ));
  const more = parts(ctx, lowerPricePart(ctx), hiddenPart(ctx, hidden, say("hidden"), { open: said?.at === "hidden", said: said?.at === "hidden" ? okLine : null }));
  if (more) root.append(more);
}
