// modules/goals/goals/view.js -- DOM only. Totals, a tappable list of goals with progress
// bars, one form to add or edit.
import { compute, PRIORITIES, GOAL_ICONS, plannerFor, plannerFigure, plannerDiffers, chances, chanceWords, chanceStatus, CHANCE, goalsAnswer, nearlyThere, goalsRoom, roomWords } from "./compute.js";
import { goalsBehind } from "../../overview/alerts/compute.js";
import { monthOnly, onceWords } from "../../overview/timeline/compute.js";
import { isGuess } from "../../../core/estimate/index.js";
import { parts } from "../../../core/ui/more.js";
import { progress } from "../../../core/ui/spark.js";

/** The words of a goal's bar for a screen reader: "58% saved", and "reached" at the full bar. */
export const progressWords = (share) => (share >= 1 ? "reached" : share > 0 && share < 0.005 ? "under 1% saved" : `${Math.min(99, Math.round(share * 100))}% saved`);

/** The one quiet row under the goals (gap list, next 60, item 12): its title is pinned in qa/first-view-lib.mjs. */
export const CHANCE_TITLE = "Chance of reaching each goal";
const pct = (x) => (Number.isFinite(Number(x)) && x !== null && x !== "" ? `${Number((Number(x) * 100).toFixed(1))}%` : "");

// A new goal needs a name and an amount, and most have a date: the rest is `more: true`, under the kit's "More details
// (optional)" just above the button (F5: ten boxes before "Add goal", 1.6 screens down; opt spec 6.1, its C15 row: the
// hand-made fold became the kit's). The importance list starts with its default, "Want": the kit opens the line by itself
// for a choice that is not the list's first, so a new goal's form would otherwise open long.
const IMPORTANCE = [2, 1, 3].map((k) => ({ value: String(k), label: PRIORITIES[k] }));
const FIELDS = (accounts) => [
  { key: "name", label: "What are you saving for", type: "text", required: true, placeholder: "e.g. Emergency fund", help: "An emergency fund, a home, a car, a trip or college." },
  { key: "target", label: "Amount needed", type: "money", required: true, min: 0, help: "in today's dollars" },
  { key: "targetDate", label: "By when", type: "date", help: "Add a date to see what to put in each month." },
  { key: "icon", label: "Icon", type: "select", options: GOAL_ICONS, more: true },
  { key: "priority", label: "How important", type: "select", options: IMPORTANCE, more: true },
  { key: "saved", label: "Already set aside", type: "money", min: 0, help: "cash you have earmarked, if it is not in an account below", more: true },
  { key: "accountId", label: "Account it is saved in", type: "select", options: [{ value: "", label: "None / not tracked" }, ...accounts.map((x) => ({ value: x.id, label: x.name }))], help: "that account's balance counts toward the goal", more: true },
  { key: "monthly", label: "Putting in each month", type: "money", min: 0, help: "what you add now; the page tells you if it is enough", more: true },
  { key: "rate", label: "Growth per year", type: "percent", min: 0, max: 50, help: "between 0 and 50; leave blank to use the plan's figure for the time left", more: true },
  { key: "inflates", label: "Grow the amount with inflation until then", type: "checkbox", more: true },
];

// The shell re-renders after store.update, so a confirmation waits here for the next render: { text, id?, name?, added? }.
// With the goal's id, the green line names its new chance (opt spec R7): "Changes saved. Japan trip: it reaches ...".
let pending = null;



export function render(root, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const d = compute(plan, { today: fmt.today() });
  const accounts = plan.accounts ?? [];
  let editing = null;
  const out = ui.h("div");
  // A goal whose account is gone: the warning names the goal as a tap that opens its form.
  const broken = new Set((plan.goals ?? []).filter((g) => (g.fundedBy ?? []).some((id) => !accounts.some((a) => a.id === id))).map((g) => g.id));
  // what the goal's own page works out, when it works it out for this goal: { amount (today's dollars, as the goal's
  // "Amount needed"), words, monthly }; null when that page has no figure for it
  const memo = new Map();
  const of = (page) => { if (!memo.has(page)) { let r = null; try { r = ctx.computeOf?.(page, { today: fmt.today() }) ?? null; } catch { r = null; } memo.set(page, r); } return memo.get(page); };
  const figureOf = (g, gr) => { const pl = plannerFor(g); return pl ? plannerFigure(g, gr, pl.page, of(pl.page), plan) : null; };
  const differs = plannerDiffers;
  const openGoal = (id) => { editing = plan.goals.find((y) => y.id === id); showForm = true; drawForm(); formHost.scrollIntoView({ behavior: "smooth", block: "start" }); };
  // bills Next best action pays from savings (due within 3 months, more than a month can save, the cash covers it; review UX 1):
  // not a month's saving here either
  const nbaNow = d.count ? of("overview/next-best-action") : null;
  const fromCash = new Map(((nbaNow?.ready ? nbaNow.steps.find((x) => x.id === "goals")?.fromCash : null) ?? []).map((x) => [x.id, x]));
  const cashMonthly = d.goals.filter((g) => fromCash.has(g.id)).reduce((t, g) => t + (Number(g.neededMonthly) || 0), 0);
  // the chance of reaching each goal by its date (README "The chance of reaching each goal"): read-only, for the row below
  // and the green line after a save
  const money = (n) => fmt.money(n, cur);
  let ch = null;
  if (d.count) try { ch = chances(plan, { today: fmt.today(), rows: d.goals }); } catch { ch = null; }
  const chanceOf = (id) => ch?.goals.find((x) => x.id === id) ?? null;
  if (pending) {
    let text = pending.text ?? "";
    const x = pending.id ? chanceOf(pending.id) : null;
    if (x && (x.kind === "run" || x.kind === "reached") && !fromCash.has(x.id)) {
      const says = chanceWords(x, { money }).says;
      text = pending.added ? `${text} ${says}` : `${text} ${pending.name}: ${says.charAt(0).toLowerCase()}${says.slice(1)}`;
    }
    // a removed goal's line carries its Undo and stays until the next change (p5-remove-native-confirm)
    const said = pending; pending = null;
    const n = said.gone ? said.gone.notice((t) => { pending = { text: t }; }) : ui.notice("ok", text); out.append(n); if (!said.gone) setTimeout(() => n.remove(), 4000);
  }
  // a passed date the goal's own page has a figure for (Education's next bill for a child in college; round 8 verify, UX 4's
  // rest): that figure, on the row's link, is what is due, so the goal's whole amount ("$103,000 is due now") is not said
  const lateFigure = (g) => { if (g.status !== "past due") return null; const f = figureOf((plan.goals ?? []).find((y) => y.id === g.id) ?? g, g); return f && f.amount > 0 ? f : null; };
  const dueNowSaid = d.goals.filter((g) => g.status === "past due" && g.dueNow > 0 && !lateFigure(g)).reduce((t, g) => t + g.dueNow, 0);

  if (d.count === 0) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "What are you saving for?"),
      // (uy/y1, S19: about 25 words; the examples moved into the help of the name box below)
      ui.h("p", { class: "lede" }, "A goal is an amount by a date. The plan tells you what to put aside each month and whether you are on track."),
      ui.h("p", { class: "muted small" }, "A good first goal: an emergency fund of three to six months of must-pay bills."),
    ));
  } else {
    // the answer first (um/m1, p5-goals-no-answer): one sentence on how far short of all the goals the monthly saving is, by
    // the Dashboard's rule (alerts' goalsBehind), or that every goal is on track or reached; then what to do and where
    const gbTop = goalsBehind(d, { nba: nbaNow, today: fmt.today() });
    const startWords = gbTop.turn ? `in ${monthOnly(gbTop.turn, fmt.today())}, once ${onceWords(nbaNow, gbTop.turn)}` : "";
    const ans = goalsAnswer(d, gbTop, { money, date: (x) => fmt.date(x), startWords, dueNow: dueNowSaid });
    // tiles only where they add to the sentence (p5-tiles-orphans): "saved so far, of the total" as one bar in its tile (F-024);
    // the count of goals and "Needed each month" are gone (the list counts itself; the sentence says the gap, each row its need)
    const savedTile = ui.stat("Saved so far", fmt.money(d.totalFunded, cur), `of ${fmt.money(d.totalTarget, cur)} in total`);
    const savedBar = d.totalTarget > 0 ? progress(d.totalFunded / d.totalTarget, { label: `All goals together: ${progressWords(d.totalFunded / d.totalTarget)}` }) : null;
    if (savedBar) savedTile.append(ui.h("div", { style: { marginTop: "8px" } }, savedBar));
    // short by the Dashboard's rule; but when Goal prioritizer's money covers every dated goal, the plan has room for it, and
    // "short" is not said (uy/y1, p5-goals-short-vs-room: README "Short, or room for it")
    const gap = !!(gbTop.behind.length && ans.short >= 0.5);
    const room = gap ? goalsRoom(gbTop, of("goals/prioritizer")) : null;
    const rw = room?.fits ? roomWords(gbTop, room, d.goals, money) : null;
    const lead = rw ? rw.lead : ans.lead;
    // the one filled button with the answer (S18, kit j70): the prioritizer while a goal is open, What to do with spare money
    // once every goal is reached
    const nbaTitle = ctx.modules?.get?.("overview/next-best-action")?.title ?? "What to do with spare money";
    const go = gap ? ui.h("a", { class: "btn", href: "#/goals/prioritizer" }, "See which goal to fund first on Goal prioritizer ›")
      : d.goals.every((g) => g.status === "done") ? ui.h("a", { class: "btn", href: "#/overview/next-best-action" }, `See ${nbaTitle} ›`)
      : ui.h("a", { class: "btn", href: "#/goals/prioritizer" }, "See which goal comes first ›");
    root.append(ui.card(null,
      // the answer in one sentence; what it leaves out (a goal past its date, waiting its turn, with no date) in plain words under it
      (lead || ans.more) ? ui.h("p", { class: "goals-answer", "data-tone": rw ? "" : ans.tone, style: { margin: "0 0 6px", fontSize: "var(--fs-md)", fontWeight: 600, lineHeight: 1.4 } }, lead || ans.more) : null,
      // what to do, and the page that helps, by its screen name (reviewer: never "takes Prioritizer")
      gap && (!rw || rw.line) ? ui.h("p", { class: "muted small", style: { margin: "0 0 8px" } }, rw ? rw.line : "To close the gap, put more in, give a goal a later date or lower its amount.") : null,
      ui.h("div", { class: "row", style: { margin: "0 0 8px" } }, go),
      lead && ans.more ? ui.h("p", { class: "goals-answer-more", style: { margin: "0 0 8px", fontSize: "var(--fs-sm)", color: "var(--text-2)" } }, ans.more) : null,
      // (nothing saved yet: no "$0" tile; each row says "$0 of ...")
      d.totalTarget > 0 && d.totalFunded > 0 ? ui.row(savedTile) : null,
    ));
  }
  for (const w of d.warnings) {
    const g = w.includes("no longer exists") ? (plan.goals ?? []).find((x) => broken.has(x.id) && w.startsWith(x.name)) : null;
    if (g) root.append(ui.h("div", { class: "notice warn" }, ui.h("a", { href: "#goal", onClick: (e) => { e.preventDefault(); openGoal(g.id); } }, g.name), w.slice(g.name.length), " Tap it to pick another."));
    else root.append(ui.notice("warn", w));
  }

  const formCard = ui.card(null);
  const formHost = ui.h("div");
  let showForm = d.count === 0;
  const drawForm = () => {
    formHost.innerHTML = "";
    if (!showForm && !editing) {
      formHost.append(ui.button("+ Add another goal", () => { showForm = true; drawForm(); }, { class: "secondary" }));
      return;
    }
    const values = editing ? { ...editing, accountId: editing.fundedBy?.[0] ?? "", inflates: editing.inflates !== false, priority: String(editing.priority ?? 2) } : { icon: "🎯", priority: "2", inflates: true, accountId: "" };
    const goalForm = ui.form(FIELDS(accounts), values, (v) => {
        const clean = { name: v.name.trim(), icon: v.icon || "🎯", target: v.target ?? 0, targetDate: v.targetDate || "", priority: Number(v.priority) || 2, saved: v.saved ?? 0, fundedBy: v.accountId ? [v.accountId] : [], monthly: v.monthly ?? 0, rate: v.rate ?? null, inflates: !!v.inflates };
        if (!clean.name) return;
        const id = editing ? editing.id : ui.uid();
        pending = editing ? { text: "Changes saved.", id, name: clean.name } : { text: `${clean.name} added.`, id, added: true };
        store.update((p) => {
          p.goals = p.goals ?? [];
          if (editing) { const i = p.goals.findIndex((x) => x.id === editing.id); if (i >= 0) p.goals[i] = { ...p.goals[i], ...clean }; }
          else p.goals.push({ id, ...clean });
        });
        editing = null;
      }, { submitLabel: editing ? "Save changes" : "Add goal", resetAfter: !editing, moreOpen: editing ? true : undefined, onCancel: (editing || d.count > 0) ? () => { editing = null; showForm = false; drawForm(); } : null });
    formHost.append(ui.h("div", {},
      ui.h("h2", {}, editing ? `Edit ${editing.name}` : "Add a goal"),
      goalForm,
      (() => {
        if (!editing) return null;
        const gr = d.goals.find((x) => x.id === editing.id), f = figureOf(editing, gr), pl = plannerFor(editing);
        if (!differs(editing, f)) return pl ? ui.h("p", { class: "muted small", style: { marginTop: "12px" } }, f?.note ? `${f.note} ` : "", ui.h("a", { href: `#/${pl.page}` }, `${f?.note ? "Open" : "Work out what it costs on"} ${pl.label} ›`)) : null;
        const to = Math.round(f.amount / 10) * 10;
        const dollars = editing.inflates === false ? "in the dollars of its date" : "in today's dollars";
        const note = ui.h("p", { class: "small", style: { margin: "8px 0 0" } });
        return ui.h("div", { class: "notice info", style: { marginTop: "12px" } },
          ui.h("p", { style: { margin: 0 } }, `The ${pl.label} page puts it at ${fmt.money(f.shown ?? f.amount, cur)} ${f.words}${f.monthly ? ` (${fmt.money(f.monthly, cur)} a month)` : ""}; this goal counts ${fmt.money(Number(editing.target) || 0, cur)} ${dollars}.`),
          // the figure goes into the form's own box, so whatever else was typed is saved with it by Save changes
          ui.h("div", { style: { marginTop: "8px" } }, ui.button(`Use ${fmt.money(to, cur)} from ${pl.label}`, () => {
            const box = formHost.querySelector('input[name="target"]');
            if (!box) return;
            box.value = to.toLocaleString("en-US"); box.dispatchEvent(new Event("input", { bubbles: true })); box.dispatchEvent(new Event("change", { bubbles: true }));
            box.focus(); box.scrollIntoView({ behavior: "smooth", block: "center" });
            note.textContent = `${fmt.money(to, cur)} is in Amount needed: tap Save changes to keep it.`;
          }, { class: "secondary" })), note);
      })(),
      editing ? ui.h("p", { style: { marginTop: "12px" } }, ui.button(`Remove ${editing.name}`, () => {
        // at once, with an Undo in the green line (p5-remove-native-confirm): no browser pop-up
        const id = editing.id; const name = editing.name; editing = null;
        const gone = ui.removeWithUndo(store, (p) => { p.goals = (p.goals ?? []).filter((x) => x.id !== id); }, name);
        if (gone) pending = { text: gone.text, gone };
      }, { class: "danger" })) : null,
    ));
  };
  drawForm();

  if (d.count > 0) {
    // a goal with nothing going in whose turn Next best action gives later is waiting, not behind (alerts' goalsBehind)
    const nba = nbaNow;
    const gb = goalsBehind(d, { nba, today: fmt.today() });
    const waiting = new Set(gb.queued.map((g) => g.id));
    // (ud/d3 P1: the Timeline's and the check-in's words, why it waits: "saving starts in December, once the emergency fund has
    // one month in it"; it named "the steps before it on Next best action", a page that is now called What to do with spare money)
    const turn = gb.turn ? `saving starts in ${monthOnly(gb.turn, fmt.today())}, once ${onceWords(nba, gb.turn)}` : "";
    // an amount that is our guess (Get started's home or education goal left blank, C5): said, gray, and never amber, as the other
    // pages mark theirs; a goal with no amount asks for one, calmly (P7: our own blank never turns anything amber; hand-off N2, H6)
    const ours = (g) => typeof g.id === "string" && isGuess(plan, `goals[${g.id}].target`);
    // a goal under 50 cents a month short (a rounded amount) is on track here, as the sentence above says (uy/y1)
    const pill = (g) => nearlyThere(g) && !waiting.has(g.id) && !fromCash.has(g.id) && !ours(g) ? ["ok", "on track"] : waiting.has(g.id) ? ["", "starts later"] : fromCash.has(g.id) ? ["", "from savings"] : ours(g) && (g.status === "behind" || g.status === "past due") ? ["", g.status === "behind" ? "behind" : "date passed"] : ({ done: ["ok", "reached"], "on track": ["ok", "on track"], behind: ["warn", "behind"], "past due": ["warn", "date passed"], "no date": ["", "no date"], "no amount": ["", "add an amount"] })[g.status] ?? ["", g.status];
    // a row is two short lines (um/m1, p5-goals-row-dense): what is saved of what by when, then what it needs against what
    // goes in ("needs $1,993 a month; you put in $200", F2); a guessed amount says so first, the account sits under the bar
    const lines = (g) => {
      // the amount as typed first; what rising prices make it by the date is under the bar (a typed $30,000 read as "$0 of $32,782")
      // (our amount: the words Expenses and Income use for a row of ours, first, and "about" before the figure)
      const head = ours(g) ? "Our guess for now: tap to type yours" : null;
      let one = ours(g) ? `${fmt.money(g.funded, cur)} of about ${fmt.money(g.target, cur)}` : g.status === "no amount" ? "No amount yet: tap to add one" : `${fmt.money(g.funded, cur)} of ${fmt.money(g.target, cur)}`;
      if (g.targetDate) one += ` by ${fmt.date(g.targetDate)}`;
      let two = null;
      if (waiting.has(g.id) && turn) two = turn;
      else if (fromCash.has(g.id)) two = "paid from savings when it is due";
      else if (g.status === "behind" || g.status === "on track") two = `needs ${fmt.money(g.neededMonthly, cur)} a month${g.status === "behind" && g.monthly > 0 && !nearlyThere(g) ? `; you put in ${fmt.money(g.monthly, cur)}` : ""}`;
      // a date that has passed: what is left is due now, not a month's saving (round 8 item 18)
      else if (g.status === "past due" && g.dueNow > 0 && !lateFigure(g)) two = `due now: ${fmt.money(g.dueNow, cur)}`;
      // no date: what to add, never "$0 a month" (p5-goals-no-answer)
      else if (g.status === "no date") two = "add a date to see what it needs a month";
      return [head, one, two].filter(Boolean);
    };
    // under the bar, quiet: what rising prices make it by the date, and the account it is kept in
    const where = (g) => [
      g.targetThen > g.target * 1.005 && g.targetDate ? `about ${fmt.money(Math.round(g.targetThen / 100) * 100, cur)} by then with rising prices` : "",
      g.fundedFrom.length ? `in ${g.fundedFrom.join(", ")}${g.sharedWith.length ? ` (shared with ${g.sharedWith.join(", ")})` : ""}` : "",
    ].filter(Boolean).join(" · ");
    const plans = new Map((plan.goals ?? []).map((x) => [x.id, x]));
    const order = { "past due": 0, behind: 1, "on track": 2, "no date": 3, "no amount": 4, done: 5 };
    const rows = [...d.goals].sort((a, b) => (a.priority ?? 2) - (b.priority ?? 2) || order[a.status] - order[b.status]);
    root.append(ui.card("Your goals",
      ui.h("ul", { class: "page-list" }, rows.map((g) => { const [k, t] = pill(g); return ui.h("li", { role: "button", tabindex: "0", style: { cursor: "pointer" },
        onClick: () => openGoal(g.id),
        onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } } },
        ui.h("span", { class: "ic" }, g.icon || "🎯"),
        ui.h("span", { class: "body" },
          // the name alone on its line, the pills on their own line under it (never wrapping the title at 320 px)
          ui.h("div", { class: "t" }, g.name),
          ui.h("div", { class: "goal-pills", style: { display: "flex", flexWrap: "wrap", gap: "4px 6px", margin: "2px 0 4px" } },
            [[k, t], g.priority === 1 ? ["", "must have"] : null, broken.has(g.id) ? ["warn", "check account"] : null].filter(Boolean)
              .map(([kk, tt]) => ui.h("span", { class: `pill ${kk}`.trim(), style: { marginLeft: 0 } }, tt))),
          ...lines(g).map((x) => ui.h("div", { class: "d" }, x)),
          // its progress as a bar, said in words for a screen reader; green once reached; none for a goal with no amount yet
          g.status === "no amount" || !(g.targetThen > 0) ? null : ui.h("div", { style: { margin: "6px 0 0" } }, progress(g.progress, { label: `${g.name}: ${progressWords(g.progress)}`, tone: g.status === "done" ? "ok" : "accent" })),
          // the costing page is the row's last line, under the bar with clear space above it: in the middle of the row a tap
          // meant for the goal went to the link (F4)
          where(g) ? ui.h("div", { class: "d", style: { marginTop: "4px" } }, where(g)) : null,
          (() => { const pl = plannerFor(g); if (!pl) return null; const f = figureOf(plans.get(g.id) ?? g, g); const say = differs(plans.get(g.id) ?? g, f) ? `The ${pl.label} page puts it at ${fmt.money(f.shown ?? f.amount, cur)} ${f.words} ›` : `What it costs: ${pl.label} ›`;
            return ui.h("a", { class: "small", href: `#/${pl.page}`, style: { display: "inline-flex", alignItems: "center", marginTop: "8px", minHeight: "44px" }, onClick: (e) => e.stopPropagation() }, say); })()),
        ui.h("span", { class: "st muted" }, "Edit ›"),
      ); })),
      ui.h("p", { class: "muted small" }, "Tap a goal to change it."),
      out, formHost,
    ));
    // The chance of reaching each goal by its date (README "The chance of reaching each goal"): one reading part for all the
    // goals, in the list's order, one record each; nothing to type or save, so opening it never changes the plan. Its status
    // says the answer while it is shut ("2 of 4 may be late"). The sentence on what "Needs" means moved in here with the rest
    // of how the page counts growth, in short lines.
    if (ch) {
      const a = plan.assumptions ?? {};
      const grows = ch.goals.some((x) => x.grows), own = ch.goals.some((x) => x.mixKind === "own");
      const record = (g) => {
        const x = chanceOf(g.id);
        if (!x) return null;
        const w = chanceWords(x, { money, fromSavings: fromCash.has(g.id) });
        return ui.h("li", {},
          ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, g.name), ui.h("span", { class: "rec-value" }, w.value)),
          ui.h("div", { class: "rec-sub" }, w.says),
          w.aim ? ui.h("div", { class: "rec-sub" }, w.aim) : null,
          ours(g) && x.kind !== "no amount" ? ui.h("div", { class: "rec-sub" }, "Its amount is our guess for now: tap the goal above to type yours.") : null);
      };
      const cash = pct(a.returnCash ?? 0.02), bonds = pct(a.returnBonds ?? 0.04), bumpy = pct(a.stdevBonds ?? 0.05), infl = pct(a.inflation ?? 0.03);
      const how = [
        `How this is worked out: each goal is played forward ${CHANCE.runs.toLocaleString("en-US")} times, month by month, each time with its own good and bad years (a pretend future). The chance is how often it has its amount by its date.`,
        `Under 3 years away, its money counts as cash${cash ? `: ${cash} a year` : ""}, the same every year.`,
        `Further off, it counts as bonds${bonds ? `: ${bonds} a year on average` : ""}${bumpy ? `, about ${bumpy} up or down in a typical year` : ""}.`,
        own ? "A goal with its own growth figure goes up and down like a mix that grows that fast." : null,
        grows && infl ? `Prices rise ${infl} a year for a goal that grows with them.` : null,
        `"Needs" on each goal assumes exactly that growth every year, so 9 in 10 can take more.`,
      ].filter(Boolean);
      root.append(parts(ctx, {
        id: "chances", kind: "more", title: CHANCE_TITLE, says: chanceStatus(rows.map((g) => chanceOf(g.id)).filter(Boolean), { fromSavings: (id) => fromCash.has(id), money }),
        body: () => [
          ui.h("ul", { class: "records" }, rows.map(record)),
          ui.h("div", { class: "muted small" }, how.map((t, i) => ui.h("p", { style: { margin: i === how.length - 1 ? 0 : "0 0 6px" } }, t))),
          ui.h("a", { href: "#/system/assumptions", class: "small", style: { display: "inline-flex", alignItems: "center", minHeight: "44px", justifySelf: "start" } }, "Change these growth figures on Assumptions ›"),
        ],
      }));
    }
  } else {
    // the last goal just removed: its green line stands apart from the "Add a goal" heading under it (e1-P10)
    if (out.childNodes?.length) out.style.marginBottom = "16px";
    formCard.append(out, formHost);
    root.append(formCard);
  }
}
