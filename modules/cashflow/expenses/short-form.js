// modules/cashflow/expenses/short-form.js -- the short add/edit form of Your month (Expenses and Income), usability batch uc,
// track c2 (2026-11-26). DOM helpers only, built with the kit as it is today (core/ui/dom.js, core/ui/more.js are not touched
// in this batch): a later batch can lift each one into the shared kit as it stands (see the README, "Lifting").
//
//   periodChips(ui, form)      "How often" as chips (A month, A week, Every two weeks, A year, Other...) over the kit's own select
//   foldStatus(form, words)    a status on the kit's "More details (optional)" line: what the folded boxes hold when it is a change
//   guessCategory(name)        a bill's kind from its name ("Netflix" -> subscriptions), so a hidden default never misleads
//
// Pure where it can be; nothing here writes to the plan.

/** The chips "How often" offers first; anything else is one tap away under "Other". */
export const PERIOD_CHIPS = Object.freeze([["monthly", "A month"], ["weekly", "A week"], ["biweekly", "Every two weeks"], ["annual", "A year"]]);

/**
 * Put chips over the kit's "How often" select (j2-F15, p2-edit-form-far-and-long: a simple choice before a list). The select stays
 * the one the form reads and saves; it is hidden while a chip says its value, and shown by "Other". Inside the field's label:
 * a button in a label is its own control, so a tap on a chip never opens the select.
 */
export function periodChips(ui, form, { name = "period" } = {}) {
  const sel = form?.querySelector?.(`[name="${name}"]`);
  if (!sel || sel.tagName !== "SELECT") return null;
  const row = ui.h("div", { class: "chips", role: "group", "aria-label": "How often" });
  let other = !PERIOD_CHIPS.some(([k]) => k === sel.value);
  const chip = (label, on, run) => ui.h("button", { type: "button", class: on ? "chip on" : "chip", "aria-pressed": on ? "true" : "false", onClick: run }, label);
  const draw = () => {
    row.replaceChildren(...PERIOD_CHIPS.map(([k, label]) => chip(label, !other && sel.value === k, () => {
      other = false; sel.value = k;
      try { sel.dispatchEvent?.(new Event("change", { bubbles: true })); } catch { sel.dispatch?.("change"); }
      draw();
    })), chip("Other", other, () => { other = true; draw(); try { sel.focus?.(); } catch { /* old browsers */ } }));
    sel.style.display = other ? "" : "none";
  };
  sel.before?.(row);
  draw();
  return row;
}

/**
 * A short choice list as chips over the kit's own select (Income's "Whose" in a household of two or more: c2-P3): every option
 * is a chip, the select stays the one the form reads and saves, hidden. options: [[value, label]].
 */
export function selectChips(ui, form, name, options, label) {
  const sel = form?.querySelector?.(`[name="${name}"]`);
  if (!sel || sel.tagName !== "SELECT") return null;
  const row = ui.h("div", { class: "chips", role: "group", "aria-label": label });
  const draw = () => {
    row.replaceChildren(...options.map(([k, text]) => ui.h("button", { type: "button", class: String(sel.value) === String(k) ? "chip on" : "chip", "aria-pressed": String(sel.value) === String(k) ? "true" : "false", onClick: () => {
      sel.value = k;
      try { sel.dispatchEvent?.(new Event("change", { bubbles: true })); } catch { sel.dispatch?.("change"); }
      draw();
    } }, text)));
    sel.style.display = "none";
  };
  sel.before?.(row);
  draw();
  return row;
}

/**
 * A short status after the kit's "More details (optional)" title, said only when the folded boxes hold a change ("ends
 * 8/31/2027", "raise 3% a year"): a folded part never hides something of the person's silently (design log 2026-11-12).
 */
export function foldStatus(ui, form, words) {
  const text = String(words ?? "").trim();
  const title = form?.querySelector?.(".form-more")?.querySelector?.(".fold-title");
  if (!text || !title) return null;
  const s = ui.h("span", { class: "fold-status" }, text);
  title.after?.(s);
  return s;
}

/** What an expense's folded boxes hold, in words, only what differs from the usual: "" for none. */
export function expenseMoreWords(v, date = String) {
  const bits = [];
  if (v?.inflates === false) bits.push("stays the same");
  if (v?.startDate) bits.push(`starts ${date(v.startDate)}`);
  if (v?.endDate) bits.push(`ends ${date(v.endDate)}`);
  return bits.join(", ");
}

/** What an income's folded boxes hold: the raise, the dates, "not taxed" (whose it is is in the first view: c2-P3). */
export function incomeMoreWords(v, { pct = (x) => `${Math.round(x * 1000) / 10}%`, date = String } = {}) {
  const bits = [];
  if (Number(v?.growth) > 0) bits.push(`raise ${pct(Number(v.growth))} a year`);
  if (v?.startDate) bits.push(`starts ${date(v.startDate)}`);
  if (v?.endDate) bits.push(`ends ${date(v.endDate)}`);
  if (v?.taxable === false) bits.push("not taxed");
  return bits.join(", ");
}

// a bill's kind from words in its name; the first match wins (the order puts the narrow words first)
const KIND_WORDS = [
  [/mortgage|\brent\b|\bhoa\b|property tax/i, "housing"],
  [/insur/i, "insurance"],
  [/netflix|spotify|hulu|disney|stream|subscri|prime\b/i, "subscriptions"],
  [/phone|internet|mobile|cable|wifi|broadband/i, "phone"],
  [/electric|water|utilit|\bgas bill|power|trash|sewer|heating/i, "utilities"],
  [/grocer|supermarket|food shop/i, "groceries"],
  [/daycare|child ?care|school|tuition|nanny|babysit|lessons/i, "childcare"],
  [/doctor|dentist|dental|medic|health|pharma|therap|prescription/i, "health"],
  [/loan|card payment|credit card/i, "debt"],
  [/\bcar\b|fuel|\bgas\b|petrol|transit|\bbus\b|train|parking|tolls?\b|uber|lyft/i, "transport"],
  [/eating out|restaurant|takeout|take-out|coffee|dining|lunch/i, "dining"],
  [/gym|hobby|hobbies|\bfun\b|movie|concert|game/i, "fun"],
  [/cloth|shopping|amazon|shoes/i, "shopping"],
  [/travel|trip|vacation|holiday|flight|hotel/i, "travel"],
  [/gift|charit|donat|church|tithe/i, "giving"],
  [/hair|beauty|barber|salon|personal care/i, "personal"],
  [/\bpet|\bdog|\bcat\b|\bvet\b/i, "pets"],
];
/** The kind a bill's name points to ("Netflix" -> "subscriptions"), or null when nothing in the name says it. */
export function guessCategory(name) {
  const t = String(name ?? "");
  for (const [re, kind] of KIND_WORDS) if (re.test(t)) return kind;
  return null;
}
