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

// ---------------------------------------------------------------- a note that repeats the figure (j2-F44)
const EACH = { weekly: "a week", biweekly: "every two weeks", semimonthly: "twice a month", monthly: "a month", quarterly: "every three months", annual: "a year", once: "one time" };
/** How often, in the page's words: "a month", "a week", "every two weeks", "a year" (one vocabulary: always "a month"). */
export const eachWords = (period) => EACH[period] ?? "a month";
/** "Eating out added: $150 a month." / "Rent saved: $1,200 a month." -- the figure said back, so a slip ("5,00") is seen. */
export const savedWords = (name, verb, amount, period, money) => `${name} ${verb}: ${money(Number(amount) || 0)} ${EACH[period] ?? "a month"}.`;

// ---------------------------------------------------------------- Remove at once, with Undo (p2-remove-browser-dialog-no-undo, j2-F14)
/**
 * Take one row off a list of the plan at once (no browser pop-up) and return the Undo for its green line, or null when nothing
 * was removed. The Undo (ui.undoable, core/ui/undo.js) puts the row back exactly: the same id, at the same place. The shape a
 * later batch can lift as ui.removeWithUndo(store, list, id).
 */
export function removeWithUndo(ui, store, list, id) {
  return ui.undoable(store, (dr) => { if (Array.isArray(dr[list])) dr[list] = dr[list].filter((x) => x?.id !== id); });
}
/**
 * A change that rewrites whole parts of the plan (a shortcut that works the month out again), with an Undo that puts those
 * parts back exactly as they were just before it, in one store.update (c2-P1, c2-P2). The kit's ui.undoable takes back field by
 * field and keeps what moved since; here the guesses' own refresh moves fields right after the change (spending once work stops
 * follows the bills), so the kit would keep them and leave the plan changed. keys: the plan's top-level keys the change may
 * touch (["expenses", "retirement", "guide", "guesses"]). -> undo() returning { done, kept: 0 }, or null when nothing changed.
 * The shape a later batch can lift as ui.undoWhole(store, mutate, keys).
 */
export function undoWhole(ui, store, mutate, keys) {
  const was = store.get?.() ?? {};
  const snap = keys.map((k) => [k, was[k] === undefined ? undefined : structuredClone(was[k])]);
  // (the kit's undo is not used, only whether the tap changed anything; a stand-in kit without it just writes)
  if (typeof ui.undoable !== "function") store.update(mutate);
  else if (!ui.undoable(store, mutate)) return null;
  const page = typeof location !== "undefined" ? String(location.hash).split("?")[0] : null;
  let used = false;
  return () => {
    if (used || (page !== null && String(location.hash).split("?")[0] !== page)) return { done: 0, kept: 0 };
    used = true;
    store.update((d) => { for (const [k, v] of snap) { if (v === undefined) delete d[k]; else d[k] = structuredClone(v); } });
    return { done: 1, kept: 0 };
  };
}
/**
 * The rows a change would rewrite, with their figures before and after: "Rent $900 to $643, Utilities $200 to $112 and 5 more", or,
 * when the rows typed give way to one line, "Rent $900, Groceries $400 and 5 more become one line, Monthly spending (rough), of
 * $1,996 a month". -> { n (rows typed that change or go), text }.
 */
export function rewriteWords(before, after, money, max = 3) {
  const was = new Map((before ?? []).map((x) => [x.id, x]));
  const now = new Map((after ?? []).map((x) => [x.id, x]));
  const moved = (after ?? []).filter((x) => was.has(x.id) && Math.round(Number(was.get(x.id).amount)) !== Math.round(Number(x.amount)));
  const gone = (before ?? []).filter((x) => !now.has(x.id));
  const added = (after ?? []).filter((x) => !was.has(x.id));
  const join = (bits, rest) => { const list = rest > 0 ? [...bits, `${rest} more`] : bits; return list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`; };
  const bits = moved.slice(0, max).map((x) => `${x.name} ${money(Number(was.get(x.id).amount))} to ${money(Number(x.amount))}`);
  let text = moved.length ? join(bits, moved.length - bits.length) : "";
  if (gone.length) {
    const g = gone.slice(0, max).map((x) => `${x.name} ${money(Number(x.amount))}`);
    const into = added.length === 1 ? ` become one line, ${added[0].name}, of ${money(Number(added[0].amount))} a month` : " come off the list";
    text = `${text ? `${text}; ` : ""}${join(g, gone.length - g.length)}${into}`;
  }
  return { n: moved.length + gone.length, text };
}

/**
 * The green line drawn where the change was: as a list item right after the row `after` (its id), or at the top of the list
 * (`after: null`), inside `ul`. rowEls maps a row's id to its <li>. -> true when placed. It stays until the page is drawn
 * again (the next change): a line that went by itself after a few seconds moved the list under the thumb (c2-P4). It is
 * brought below the top bar once drawn (c2-P14: a row added near the top of a long list landed under it).
 */
export function placeNote(ui, ul, rowEls, note, after) {
  if (!ul) return false;
  const li = ui.h("li", { class: "ex-note" }, note);
  const prev = after ? rowEls.get(after) : null;
  if (prev && prev.parentNode === ul) prev.after(li);
  else if (after) return false;
  else {
    const first = [...rowEls.values()].find((e) => e.parentNode === ul);   // the top row (rowEls keeps the list's order)
    if (first) first.before(li); else ul.append(li);
  }
  if (typeof document !== "undefined") ui.reveal?.(li, { block: "nearest" });
  return true;
}
