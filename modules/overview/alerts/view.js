// modules/overview/alerts/view.js -- DOM only. The list of what needs attention, worst first,
// each row opening the page where it is fixed.
import { compute } from "./compute.js";
import { setupCard } from "../start/compute.js";

const STYLE = `
.al-root .al-pill { margin-top: 2px; }
.al-root .al-pill .pill { margin-left: 0; }
.al-root .pill.bad { color: var(--bad); border-color: var(--bad); background: var(--bad-soft); }
`;

/** The words of the three kinds, as the hero's line says them (ud/d3 P11). */
const PILL = { bad: "fix now", warn: "check", info: "can wait" };
/** The set-up rows: what the plan waits on, counted apart from what can wait (ud/d3 P11). */
const SETUP = new Set(["no-people", "no-accounts", "no-income", "no-expenses"]);

export function render(page, ctx) {
  const { ui, fmt, plan } = ctx;
  const d = compute(plan, { today: fmt.today() });
  const root = ui.h("div", { class: "al-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  // a new phone: nothing in the plan and the questions never opened. The one start, as the Dashboard, Your plan and the
  // Monthly check-in say it, never four chores that each open a raw page (p1-22). Part way through, the list stays.
  let fresh = false;
  try { fresh = !!ctx.modules?.has?.("overview/setup") && setupCard(plan, { today: fmt.today() }).state === "new" && !(plan.accounts ?? []).length; } catch { fresh = false; }
  if (fresh) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Nothing to look at yet"),
      ui.h("p", { class: "lede" }, "Once your plan is set up, anything that needs you shows up here, worst first."),
      ui.row(ui.h("a", { class: "btn", href: "#/overview/setup" }, "Set up my plan \u203a"))));
    return;
  }

  // "fix" in the red of its dot, "check" amber, "to do" quiet (p1-25: the fix pill was amber beside a red dot)
  const pillClass = { bad: "pill bad", warn: "pill warn", info: "pill" };
  // the pill says what the hero's line says (ud/d3 P11: "fix", "to do" under "to fix now", "for when you have time"): "fix now",
  // "check", "can wait"; a set-up step is "to set up", never "can wait": the plan waits on it
  const pillWord = (a) => (SETUP.has(a.id) ? "to set up" : PILL[a.level]);
  const dot = { bad: "var(--bad)", warn: "var(--warn)", info: "var(--muted)" };
  const rows = (list, pills) => ui.h("ul", { class: "page-list" }, list.map((a) => ui.h("li", { role: "button", tabindex: "0", style: { cursor: "pointer" },
    // (`rest`: a screen inside the page, as Get started's pay question: ["money"])
    // (Housekeeping's "Save today's totals" opens Net worth at its Over time card, where that button is: ud/d3 P3)
    onClick: () => ctx.go(a.go[0], a.go[1], a.rest ?? [], a.id === "history" ? { ...(a.query ?? {}), at: "history" } : a.query ?? {}),
    onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
    ui.h("span", { class: "ic", style: { background: "transparent" } }, ui.h("span", { style: { display: "inline-block", width: "12px", height: "12px", borderRadius: "50%", background: dot[a.level] } })),
    // the pill under the title, flush left (p1-25: inline, it dropped to a line of its own, indented further than the title)
    ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, a.title), pills ? ui.h("div", { class: "al-pill" }, ui.h("span", { class: pillClass[a.level] }, pillWord(a))) : null, ui.h("div", { class: "muted small", style: { lineHeight: "1.35" } }, a.detail),
      // what the person does there, in words (stress test 2026-11-11, MR-7: every row said "Open")
      ui.h("div", { class: "small", style: { color: "var(--accent-ink)", fontWeight: "600", marginTop: "6px" } }, `${a.act ?? `Open ${ctx.modules?.get?.(a.go.join("/"))?.title ?? "the page"}`} \u203a`)),
    ui.h("span", { class: "st muted", "aria-hidden": "true", style: { fontSize: "20px" } }, "\u203a"),
  )));
  // housekeeping (look over the assumptions, save today's totals): folded last, not counted as needing attention
  const chores = d.alerts.filter((a) => a.chore);
  // fine for now (the cushion while costly debt comes first): folded apart, not counted (MR-7)
  const fine = d.alerts.filter((a) => a.fine);
  const fineFold = () => fine.length ? ui.h("details", { class: "card fold fold-card" },
    ui.h("summary", {}, ui.h("h2", {}, "Fine for now"), ui.h("span", { class: "fold-status" }, `${fine.length}`), ui.h("span", { class: "fold-chev", "aria-hidden": "true" }, "\u203a")),
    ui.h("div", { class: "fold-body" }, rows(fine, false))) : null;
  const choresFold = () => chores.length ? ui.h("details", { class: "card fold fold-card" },
    ui.h("summary", {}, ui.h("h2", {}, "Housekeeping"), ui.h("span", { class: "fold-status" }, `${chores.length} small job${chores.length === 1 ? "" : "s"}`), ui.h("span", { class: "fold-chev", "aria-hidden": "true" }, "›")),
    ui.h("div", { class: "fold-body" }, rows(chores, false))) : null;

  if (d.allClear) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "All clear"),
      ui.h("p", { class: "lede" }, "Nothing needs your attention right now. This page fills up on its own when a balance gets old, the emergency fund runs thin, spending passes income, a debt turns expensive or a goal slips."),
    ));
    for (const f of [fineFold(), choresFold()]) if (f) root.append(f);
    return;
  }

  const n = d.total;
  const setupN = d.alerts.filter((a) => !a.chore && !a.fine && SETUP.has(a.id)).length;
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, `${n} ${n === 1 ? "thing" : "things"} to look at`),
    // the three kinds said once, in plain words (p1-25)
    ui.h("p", { class: "lede" }, [d.counts.bad ? `${d.counts.bad} to fix now` : null, d.counts.warn ? `${d.counts.warn} to check` : null, setupN ? `${setupN} to set up` : null, d.counts.info - setupN > 0 ? `${d.counts.info - setupN} can wait` : null].filter(Boolean).join(", ") + ". Worst first; tap one to open the page where it is handled."),
  ));

  root.append(ui.card(null, rows(d.alerts.filter((a) => !a.chore && !a.fine), true)));
  for (const f of [fineFold(), choresFold()]) if (f) root.append(f);
}
