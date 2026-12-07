// modules/goals/prioritizer/view.js -- DOM only. The money for goals each month, shared out by priority
// and date: what each goal gets against what it needs and gets now, which arrive on time and how late the
// rest would be; one button to use these amounts on the Goals page.
import { compute, monthlyToSet } from "./compute.js";
import { PRIORITIES } from "../goals/compute.js";
import { parts, links } from "../../../core/ui/more.js";

let pending = null;   // the confirmation shown on the next render
let savedAmount = false;   // "How much for goals" was just saved: it opens with its green line (R17)

const STYLE = `
.gp-root .gp-list { list-style: none; margin: 0; padding: 0; }
.gp-root .gp-list li { display: flex; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--line); }
.gp-root .gp-list li:last-child { border-bottom: 0; }
.gp-root .gp-ic { flex: none; width: 28px; text-align: center; font-size: 18px; }
.gp-root .gp-body { flex: 1; min-width: 0; }
.gp-root .gp-t { font-weight: 600; }
.gp-root .gp-d { color: var(--text-2); font-size: var(--fs-sm); }
.gp-root .gp-v { flex: none; text-align: right; white-space: nowrap; font-weight: 650; }
.gp-root .gp-v span { display: block; font-weight: 400; color: var(--muted); font-size: var(--fs-xs); }
.gp-root .gp-ok { color: var(--ok); } .gp-root .gp-late { color: var(--warn); } .gp-root .gp-none { color: var(--bad); }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  // the page the spare money goes to, by its own name in the menu (ud/d3 P1: it said "Next best action", a name that finds nothing)
  const nbaTitle = ctx.modules?.get?.("overview/next-best-action")?.title ?? "What to do with spare money";
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const d = compute(plan, { today: fmt.today() });
  const root = ui.h("div", { class: "gp-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  // the line after "Use these amounts" is drawn by the button, below, as the kit's green line with its Undo: it brings itself
  // into view, so its Undo is on screen (e1-P4, e1-P7); others as before
  let usedNote = null;
  if (pending?.used) {
    const said = pending; pending = null;
    usedNote = ui.notice("ok", said.text, { undo: () => said.undo?.() ?? { done: 0, kept: 0 }, undone: (r) => { pending = { back: ui.undoneWords(r, "Your own monthly amounts are back.") }; } });
  } else if (pending?.back) {
    // the words after its Undo stand in the same place, and come into view (e1-P4)
    usedNote = ui.notice("ok", pending.back); pending = null;
    if (typeof document !== "undefined") ui.reveal?.(usedNote, { block: "nearest" });
  }
  // a removal carries its Undo and stays until the next change (ue-e1); other lines go after 4 seconds
  if (pending) { const said = pending; pending = null; const n = said.notice ? said.notice((t) => { pending = t; }) : ui.notice("ok", said); root.append(n); if (!said.notice) setTimeout(() => n.remove(), 4000); }
  const span = (m) => (m >= 12 ? `${Math.round(m / 12 * 10) / 10} years` : `${Math.round(m)} month${Math.round(m) === 1 ? "" : "s"}`);

  if (!d.count && !d.pastDue) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Which goal first?"),
      ui.h("p", { class: "lede" }, "With more than one goal, the money left each month has to be shared. This page divides it by what matters most and what comes first, and shows which goals arrive on time."),
      ui.row(ui.h("a", { class: "btn", href: "#/goals/goals" }, "Add your goals"))));
    return;
  }
  const said0 = answerOf(d, money);
  // the one filled button stands in the answer, under the move it makes (uf-f3 fix P7: it sat below the first screen)
  // (uy/y1: the amount set is rounded up to a whole dollar, so it never falls cents under what the goal needs)
  const changes = d.rows.filter((r) => monthlyToSet(r.allocated) !== Math.round(r.current));
  const useRow = changes.length ? ui.h("div", {}, usedNote, ui.row(ui.button("Use these amounts", () => {
    const names = changes.slice(0, 3).map((r) => `${r.name} ${money(r.current)} to ${money(monthlyToSet(r.allocated))}`).join(", ") + (changes.length > 3 ? `, and ${changes.length - 3} more` : "");
    // one change the kit's Undo takes back exactly (a blank amount comes back blank, not $0)
    const said = { used: true, text: `Monthly amounts set on ${changes.length} goal${changes.length === 1 ? "" : "s"}: ${names}.`, undo: null };
    pending = said;
    said.undo = ui.undoable(store, (p) => { for (const r of d.rows) { const g = (p.goals ?? []).find((y) => y.id === r.id); if (g) g.monthly = monthlyToSet(r.allocated); } });
  }))) : null;
  root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, said0.title), ui.h("p", { class: "lede" }, said0.lede), useRow));
  const one = d.rows.filter((r) => !r.noDate).length === 1;
  root.append(ui.card(null, ui.row(
    ui.stat("You can put toward goals", money(d.available), d.override !== null ? "a month, set by you" : "a month, after tax, spending and saving"),
    ui.stat(d.short > 0 ? (one ? "Short of what it needs" : "Short of what they need") : "Left after every goal", money(d.short > 0 ? d.short : d.leftover), "a month"),
  )));

  const list = ui.h("ul", { class: "gp-list" }, d.rows.map((r) => {
    // what is true today first (amber when the goal gets less than it needs now), then what the amount on the right does
    const states = rowStates(r, fmt.date, span);
    return ui.h("li", {}, ui.h("span", { class: "gp-ic" }, r.icon || "🎯"),
      ui.h("span", { class: "gp-body" }, ui.h("div", { class: "gp-t" }, r.name), ui.h("div", { class: "gp-d" }, `${PRIORITIES[r.priority] ?? ""}${r.needed !== null ? ` · needs ${money(r.needed)} a month` : ""} · gets ${money(r.current)} now`),
        ui.h("div", { class: "gp-d" }, states.map(([cls, words], i) => [i ? " · " : null, ui.h("span", { class: cls }, words)]))),
      ui.h("span", { class: "gp-v" }, money(monthlyToSet(r.allocated)), ui.h("span", {}, "a month")));
  }));
  root.append(ui.card("Suggested amounts", list,   // (uy/y1: "The amounts we suggest"; the word budget with More on this)
    // at once (no pop-up: p5-remove-native-confirm); the green line names what changed, and its Undo puts your own amounts
    // back (x-4: one tap rewrote every goal's "Putting in each month" with no way back); once they match, a sentence instead
    // of the button
    d.rows.length && !changes.length ? ui.h("div", {}, usedNote, ui.h("p", { class: "muted small" }, d.rows.length === 1 ? "Your goal already uses this amount." : "Your goals already use these amounts.")) : null,
    d.rows.length ? ui.row(ui.h("a", { class: "btn secondary", href: "#/goals/goals" }, "Goals")) : null,
    // a date that has passed: due now, not shared out (round 8 item 18)
    // (review UX 4: "mark it done" was said where no button does it)
    ...(d.pastDue ?? []).map((x) => ui.h("p", { class: "small" }, `${x.name}: its date has passed, with ${money(x.dueNow)} still to go. Set a new date for it on Goals, or lower its amount if less is needed.`))));

  const s = plan.whatIfs?.prioritizer ?? {};
  const savedHere = savedAmount; savedAmount = false;
  root.append(ui.h("div", {}, parts(ctx,
    { id: "amount", kind: "own", says: d.override !== null ? "set by you" : "from your plan", open: savedHere ? true : undefined, holds: ["available"],
      body: [
        savedHere ? ui.notice("ok", `Saved. ${answerOf(d, money).title}.`) : null,
        ui.h("p", { class: "muted small" }, "Your plan leaves this much for goals each month: pay after tax, less spending and retirement saving. Type another amount to see how the goals would share it; leave it blank to go back to your plan's."),
        ownForm(),
      ] },
    { id: "how", kind: "how", body: () => [ui.h("p", { class: "muted small" }, `How the amounts are chosen: must-haves first, then wants, then nice-to-haves; the nearest date first within each. Each gets what it needs to arrive on time while the money lasts, and a goal with no date gets what is left, up to a year's worth.${d.leftover > 0 ? ` What is left after every goal: ${nbaTitle} (More on this) says where it does the most good.` : ""}`)] })));
  // outlined: the box is optional and the answer's own button is filled (uf-f3 fix P11: two filled buttons with it open)
  function ownForm() {
    const f = ui.form([{ key: "available", label: "Money for goals a month", type: "money", min: 0, help: d.fromPlan !== null ? `leave blank to use your plan's ${money(d.fromPlan)}` : "leave blank to use what your plan has left each month" }], { available: s.available ?? "" }, (v) => {
      savedAmount = true;
      store.update((p) => { p.whatIfs = p.whatIfs ?? {}; p.whatIfs.prioritizer = { available: v.available ?? null }; });
    }, { submitLabel: "Save" });
    f?.querySelector?.('[type="submit"]')?.classList?.add("secondary");
    return f;
  }
  // each row a question with its page's menu name (S17, kit j92)
  root.append(links(ctx, [
    { href: "#/overview/next-best-action", ask: "Where should what is left go?", says: nbaTitle },
    { href: "#/cashflow/expenses", ask: "What do we spend?", says: ctx.modules?.get?.("cashflow/expenses")?.title ?? "Expenses" },
  ]));
}

/**
 * The page's answer, true to compute (p5-prioritizer-on-time; uf-f3 fixes P3, P7): the title says what is true today, the
 * sentence what the amounts below would do. It counts three outcomes among the goals with a date ahead (on time, late,
 * nothing left) and names each that is not zero; a goal whose date has passed is said first and is never counted under
 * "every goal" or "no dates"; one goal is spoken of as one. `money` formats the figure left over or still to go.
 */
export function answerOf(d, money = (n) => `$${Math.round(n).toLocaleString("en-US")}`) {
  const dated = d.rows.filter((r) => !r.noDate);
  const n = dated.length, undated = d.rows.length - n;
  const behind = dated.filter((r) => r.current < (r.needed ?? 0) - 0.5).length;
  const onTime = dated.filter((r) => r.onTime).length;
  const nothing = dated.filter((r) => !r.onTime && r.allocated <= 0.5).length;
  const late = n - onTime - nothing;
  const past = d.pastDue ?? [];
  const goals = (k) => `${k} goal${k === 1 ? "" : "s"}`;
  // a passed date, said first: what is true today
  // (the title names it; the sentence says what is left and what to do, not the title again)
  const pastWords = !past.length ? "" : past.length === 1
    ? `${money(past[0].dueNow)} is still to go for it: give it a new date on Goals, or lower its amount if less is needed.`
    : `${money(past.reduce((t, x) => t + (Number(x.dueNow) || 0), 0))} is still to go for them: give them new dates on Goals, or lower their amounts.`;
  // (what is left over is the tile beside the answer, not said again in the sentence: a figure is said once)
  const others = past.length ? (n === 1 ? "the other goal" : `the other ${goals(n)}`) : "";
  // what the amounts below do, every outcome that is not zero named
  const outcome = () => {
    if (n === 1) { const r = dated[0]; return r.onTime ? `this amount gets it there on time` : r.allocated <= 0.5 ? "there is nothing left for it" : "with the amount below, it arrives late"; }
    const said = [onTime ? `${onTime} ${onTime === 1 ? "arrives" : "arrive"} on time` : null, late ? `${late} ${late === 1 ? "arrives" : "arrive"} late` : null, nothing ? `${nothing} ${nothing === 1 ? "gets" : "get"} nothing` : null].filter(Boolean);
    return `with the amounts below, ${said.length > 1 ? `${said.slice(0, -1).join(", ")} and ${said.at(-1)}` : said[0]}`;
  };
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  if (!n) {
    if (past.length) return { title: past.length === 1 ? `${past[0].name}'s date has passed` : `${past.length} goals' dates have passed`, lede: `${pastWords}${undated ? ` ${undated === 1 ? "Your other goal has" : `Your other ${goals(undated)} have`} no date yet.` : ""}` };
    return d.rows.length === 1
      ? { title: "Your goal has no date yet", lede: "The money for goals goes to it. Give it a date on Goals to see whether it arrives on time." }
      : { title: "Your goals have no dates yet", lede: "The money for goals goes to them in order of what matters most. Give a goal a date on Goals to see whether it arrives on time." };
  }
  const lead = past.length ? `${pastWords} For ${others}, ` : "";
  const after = (t) => (lead ? `${lead}${t}.` : `${cap(t)}.`);
  if (onTime === n && !behind) {
    const title = past.length ? (past.length === 1 ? `${past[0].name}'s date has passed` : `${past.length} goals' dates have passed`) : n === 1 ? "Your goal is on track" : "Your goals are on track";
    return { title, lede: after(n === 1 ? "it already gets what it needs to arrive on time" : `all ${n} already get what they need to arrive on time`) };
  }
  if (onTime === n) {
    // today first: behind, then what the amounts below do
    const title = past.length ? (past.length === 1 ? `${past[0].name}'s date has passed` : `${past.length} goals' dates have passed`)
      : n === 1 ? "Your goal is behind today" : behind === n ? (n === 2 ? "Both goals are behind today" : `All ${n} goals are behind today`) : `${behind} of your ${goals(n)} ${behind === 1 ? "is" : "are"} behind today`;
    const move = n === 1 ? `this amount gets it there on time` : `these amounts get every one there on time`;
    return { title, lede: past.length ? after(`${behind === n ? (n === 1 ? "it is" : n === 2 ? "both are" : `all ${n} are`) : `${behind} ${behind === 1 ? "is" : "are"}`} behind today; ${move}`) : `${cap(move)}.` };
  }
  const title = past.length ? (past.length === 1 ? `${past[0].name}'s date has passed` : `${past.length} goals' dates have passed`) : n === 1 ? "Your goal cannot arrive on time" : "Not every goal can arrive on time";
  return { title, lede: after(outcome()) };
}

/** One row's words, each with its colour: what is true today, then what the suggested amount does. */
export function rowStates(r, date, span) {
  if (r.noDate) return [r.allocated > 0 ? ["gp-ok", "no date: gets what is left"] : ["gp-none", "no date: nothing left for it"]];
  const today = r.current < (r.needed ?? 0) - 0.5 ? [["gp-late", "behind today"]] : [];
  if (r.onTime) return [...today, ["gp-ok", today.length ? `on time with this amount (${date(r.targetDate)})` : `on time (${date(r.targetDate)})`]];
  if (r.allocated <= 0.5) return [...today, ["gp-none", "nothing left for it"]];
  return [...today, ["gp-late", r.slipMonths !== null ? `${span(r.slipMonths)} late with this amount` : "late with this amount"]];
}
