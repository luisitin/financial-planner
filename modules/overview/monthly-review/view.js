// modules/overview/monthly-review/view.js -- DOM only. The month's review: which month, nine steps
// checked against the plan (each opens its page), then "mark reviewed" with a note, and the months
// reviewed before. The note and the date are the only thing this page writes (plan.reviews).
import { compute, markReviewed, unmarkReviewed, monthLabel, saveTotals, totalsBefore, putTotalsBack, totalsNow } from "./compute.js";
import { markQuiet, shortDate } from "../../transactions/ledger/compute.js";

let month = null;      // the month picked on this device (null = the default for today)
let arrival = null;    // the route ?month= was last taken from: each new arrival (a step's "Back to the check-in") takes it
let pending = null;    // the confirmation shown on the next render

const STYLE = `
.mr-root .mr-steps { list-style: none; margin: 0; padding: 0; }
.mr-root .mr-step > a { display: flex; gap: 12px; align-items: flex-start; padding: 12px 0; border-bottom: 1px solid var(--line); color: inherit; text-decoration: none; min-height: 44px; }
.mr-root .mr-step:last-child > a { border-bottom: 0; }
/* the month's net worth saved from its own row (ud/d3 P3): drawn as the other rows, a button, not a link to another page */
.mr-root .mr-step > button.mr-row { display: flex; gap: 12px; align-items: flex-start; width: 100%; padding: 12px 0; border: 0; border-bottom: 1px solid var(--line); background: none; color: inherit; font: inherit; text-align: left; min-height: 44px; cursor: pointer; }
.mr-root .mr-step:last-child > button.mr-row { border-bottom: 0; }
.mr-root .mr-num { flex: none; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; font-size: var(--fs-sm); font-weight: 700; background: var(--panel-2); color: var(--muted); border: 1px solid var(--line-2); }
.mr-root .done .mr-num { background: var(--ok-soft); color: var(--ok); border-color: var(--ok); }
.mr-root .todo .mr-num { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
.mr-root .skip .mr-t, .mr-root .skip .mr-d { color: var(--muted); }
.mr-root .look-todo .mr-num { background: var(--warn-soft); color: var(--warn); border-color: var(--warn); }
.mr-root .mr-body { flex: 1; min-width: 0; }
.mr-root .mr-t { font-weight: 650; }
.mr-root .mr-d { color: var(--text-2); font-size: var(--fs-sm); margin-top: 2px; }
.mr-root .mr-chev { flex: none; color: var(--muted); font-size: 22px; line-height: 1; align-self: center; }
.mr-root .mr-quiet { display: flex; flex-wrap: wrap; gap: 8px; padding: 0 0 12px 42px; border-bottom: 1px solid var(--line); }
.mr-root .mr-step:has(.mr-quiet) > a { border-bottom: 0; }
.mr-root .mr-quiet .btn, .mr-root .mr-quiet button { min-height: 44px; }
.mr-root .mr-quiet:not(:last-child) { border-bottom: 0; padding-bottom: 8px; }
.mr-root .mr-nowrap { white-space: nowrap; }
.mr-root .mr-doneword { font-size: var(--fs-xs); font-weight: 600; color: var(--ok); margin-top: 2px; }
.mr-root .mr-opt { font-weight: 400; color: var(--muted); }
.mr-root .mr-months { margin-top: 0; }
.mr-root .mr-count { margin: 6px 0 0; }
.mr-root .mr-months .field-label { display: block; font-size: var(--fs-sm); color: var(--text-2); font-weight: 600; margin-bottom: 6px; }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const today = fmt.today();
  const qm = /^\d{4}-\d{2}$/.test(ctx.route?.query?.month ?? "") ? ctx.route.query.month : null;
  if (qm && ctx.route !== arrival) month = qm;
  arrival = ctx.route;
  const d = compute(plan, { today, month });
  const long = (iso) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  // "October", or "October 2025" when it is not this year
  const monthWord = (ym) => (ym.slice(0, 4) === today.slice(0, 4) ? monthLabel(ym).replace(/ \d{4}$/, "") : monthLabel(ym));
  const root = ui.h("div", { class: "mr-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (d.empty) {
    const setupOn = !!ctx.modules?.has?.("overview/setup");
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "Monthly check-in"),
      ui.h("p", { class: "lede" }, "Once a month, about ten minutes: update your balances, look at what you spent, and see how the month went. There is nothing to check in on yet; set up your plan first."),
      // part way through the questions: the Dashboard's "Continue your plan: question 2 of 7" (attack on N19)
      ui.row(ui.h("a", { class: "btn", href: setupOn ? (d.first?.kind === "questions" ? d.first.href : "#/overview/setup") : "#/balance/net-worth" },
        setupOn ? (d.first?.kind === "questions" ? `${d.first.label} \u203a` : "Set up my plan \u203a") : "Add your accounts \u203a"))));
    return;
  }
  const left = d.todo - d.done;
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  // what is counted is said (stress test 2026-11-11, MR-3 and OV-3): the things to do (the chores) and the things worth a look
  // (amber look steps); the bar counts both, so it is never full while a look step is amber
  const things = (n) => (n === 1 ? "One thing" : `${n} things`);
  const looks = d.lookLeft ? ` Then ${d.lookLeft === 1 ? "one thing is" : `${d.lookLeft} things are`} worth a look.` : "";
  // one left names it; more are counted, and the filled button under the line names the first (attack on round 2: "2 things
  // left to do: update the balances." named one of two; then "First: update the balances." repeated the button word for word)
  const firstWords = d.firstTodo ? `${d.firstTodo.title.charAt(0).toLowerCase()}${d.firstTodo.title.slice(1)}` : "";
  // ("check-in" never breaks at its hyphen, in the lede as in the heading: ud/d3 P4)
  const ci = () => ui.h("span", { class: "mr-nowrap" }, "check-in");
  const worth = (n) => (n === 1 ? "One thing is" : `${n} things are`);
  // (uv/v6: "once a month; it keeps every page in the app" made shorter, so the bar's count line fits the first view's words)
  const heroLine = left > 0 ? `${things(left)} left to do${firstWords ? (left === 1 ? `: ${firstWords}` : "") : ""}.${looks} About ten minutes; it keeps the whole app up to date.`
    : d.lookLeft ? (d.ended ? [`Everything to do is done. ${worth(d.lookLeft)} worth a look, then finish the `, ci(), " below."] : `Everything to do is done. ${worth(d.lookLeft)} worth a look.`)
    : d.ended ? ["Everything is done. Finish the ", ci(), " below."] : `Everything so far is done. ${monthWord(d.month)} is still going: finish it in early ${d.finishIn}.`;
  const hrefOf = (s) => `#/${s.go[0]}/${s.go[1]}?${new URLSearchParams({ ...(s.query ?? {}), from: "review", review: d.month })}`;
  const barDone = d.done + (d.lookTotal - d.lookLeft), barAll = d.todo + d.lookTotal;
  const firstStep = d.firstTodo ? d.steps.find((s) => s.id === d.firstTodo.id) : null;
  // nothing left to do: the first thing worth a look is the hero's way on (ud/d3 P4: after the save the screen had no button)
  const firstLook = !firstStep ? d.steps.find((s) => s.status === "info" && s.state === "todo") ?? null : null;
  // all of it done in a month that ended: the finish card comes right under the hero, not after the steps
  const finishFirst = !d.reviewed && d.ended && !firstStep && !firstLook;
  // "Save today's totals" (p1-12): the same save as Net worth's button; the green line names the figure and carries an Undo
  const saveNow = () => {
    try {
      const before = totalsBefore(plan);
      month = d.month;
            // (the date as the step's row under it says it, "saved on 11/29/2026": one date style for the save; ud/d3 P5)
      pending = ["ok", `Saved: ${fmt.money(Math.round(totalsNow(plan, today)), plan.meta?.currency ?? "USD")} on ${fmt.date(today)}.`, "totals", before];
      store.update((draft) => { saveTotals(draft, today); });
    } catch (e) { pending = ["error", `Could not save: ${e.message}. Try again; if it keeps failing, check the connection in Settings.`]; store.update(() => {}); }
  };
  // reviewed: the month summed up in a line, and when the next check-in is; the steps fold away below
  root.append(ui.h("section", { class: "card accent hero" },
    // "Your October check-in": the year only when it is not this year, and "check-in" never broken at its hyphen (p1-13)
    ui.h("h1", {}, d.reviewed ? `${monthWord(d.month)} is done ✓` : ["Your ", monthWord(d.month), " ", ui.h("span", { class: "mr-nowrap" }, "check-in")]),
    d.reviewed ? ui.h("p", { class: "lede" }, d.summary.length ? `${cap(d.summary.join(" · "))}.` : `Checked in on ${long(d.reviewed.at)}.`) : null,
    ui.h("p", { class: d.reviewed ? "muted small" : "lede" }, d.reviewed ? `${d.summary.length ? `Checked in on ${long(d.reviewed.at)}. ` : ""}${d.streak > 1 ? `${d.streak} months in a row. ` : ""}Next check-in: early ${d.nextCheck.when}, for ${monthWord(d.nextCheck.month)}.` : heroLine),
    barAll && !d.reviewed ? ui.h("div", { class: "progress" }, ui.h("span", { style: { width: `${Math.round((barDone / barAll) * 100)}%` } })) : null,
    // the bar says what it counts (uv/v6, p1-monthly-month-and-bar): the same two counts it draws
    barAll && !d.reviewed ? ui.h("p", { class: "muted small mr-count" }, `${barDone} of ${barAll} done`) : null,
    // the first thing left to do, as the line above names it, is the filled button on the first screen: for the month still
    // running (OV-3) and for the month to close (review 2026-11-11 N7), whose Finish button waits outlined until it is done
    // the month's net worth is saved here, in place (p1-12: the step sent the person to the foot of Net worth to find a button)
    !d.reviewed && firstStep?.id === "net-worth" ? ui.button("Save today's totals", saveNow, { style: { marginTop: "12px" } })
      : !d.reviewed && firstStep ? ui.h("a", { class: "btn", href: hrefOf(firstStep), style: { marginTop: "12px" } }, `Next: ${d.firstTodo.title} \u203a`)
      : !d.reviewed && firstLook ? ui.h("a", { class: "btn", href: hrefOf(firstLook), style: { marginTop: "12px" } }, `${firstLook.title} \u203a`) : null,
  ));
  // which month, as labelled chips under the hero, the older month first (p1-13: unlabelled, newest first, under the button)
  const monthsRow = ui.h("section", { class: "card mr-months" }, ui.h("span", { class: "field-label", id: "mr-which" }, "Which month"),
    ui.h("div", { class: "chips", role: "group", "aria-labelledby": "mr-which", style: { marginBottom: "0" } }, [...d.choices].sort().map((ym) => ui.h("button", { type: "button", class: `chip${ym === d.month ? " on" : ""}`, "aria-pressed": ym === d.month ? "true" : "false", onClick: () => { month = ym; store.update(() => {}); } }, monthWord(ym)))));
  // just finished: the page is much shorter, so it starts from the top with "October 2026 is done ✓" and the notice in view
  // (MR-8, OV-3: the redraw kept the old scroll position and cut the heading under the top bar; a page that scrolls itself wins)
  const finished = pending?.[2] === "finished";
  // finishing is undone from its own notice, and a finished month can be opened again from its card (attack2, 2026-11-11)
  const reopen = (m, words) => { try { const kept = (plan.reviews ?? []).find((r) => r.month === m)?.note?.trim(); pending = ["ok", kept ? `${words} Your note is kept.` : words]; month = m; store.update((draft) => unmarkReviewed(draft, m)); } catch (e) { pending = ["error", `Could not save: ${e.message}. Try again; if it keeps failing, check the connection in Settings.`]; store.update(() => {}); } };
  if (pending) {
    const n = ui.notice(pending[0], pending[1]);
    if (finished && pending[3]) { const m = pending[3]; n.append(" ", ui.button("Undo", () => reopen(m, `Undone: ${monthWord(m)} is open again.`), { class: "secondary small" })); }
    if (pending[2] === "totals" && pending[3]) { const b = pending[3]; n.append(" ", ui.button("Undo", () => { pending = ["ok", "Undone: today's totals are not saved."]; store.update((draft) => putTotalsBack(draft, b)); }, { class: "secondary small" })); }
    root.append(n); pending = null;
  }
  if (finished) { try { window.scrollTo(0, 0); } catch { /* a nicety */ } }
  root.append(monthsRow);
  // each step's page shows "‹ Back to the October check-in" (guide/frame.js, from=review), and Budget and Where the money
  // went open on the month under review
  // days a gap names that had nothing on them (a quiet card, a new account): one tap marks them checked, so the step can be
  // finished without a file that does not exist (ledger markQuiet: an import entry with no lines; Import > Past imports undoes it)
  const quietRow = (s) => (s.status !== "todo" || !(s.quiet ?? []).length ? null : ui.h("div", { class: "mr-quiet" },
    ...s.quiet.map((q) => ui.button(`${q.name}: nothing happened ${q.from === q.to ? `on ${shortDate(q.from)}` : `${shortDate(q.from)} to ${shortDate(q.to)}`}`, () => {
      try { store.update((draft) => markQuiet(draft, { ...q, at: new Date().toISOString(), id: `quiet-${Date.now().toString(36)}` })); pending = ["ok", `${q.name}: ${q.from === q.to ? shortDate(q.from) : `${shortDate(q.from)} to ${shortDate(q.to)}`} marked as checked, nothing on ${q.from === q.to ? "that day" : "those days"}. Undo it on Import, under Past imports.`]; }
      catch (e) { pending = ["error", `Could not save: ${e.message}. Try again; if it keeps failing, check the connection in Settings.`]; store.update(() => {}); }
    }, { class: "secondary small" }))));
  // a files step that names more than one fix (the Visa's file and Chase's missing days): one way to each, the step itself
  // opening the first (re-check 2026-11-02)
  const linkHref = (l) => `#/${l.go[0]}/${l.go[1]}${(l.rest ?? []).map((x) => `/${encodeURIComponent(x)}`).join("")}?${new URLSearchParams({ ...(l.query ?? {}), from: "review", review: d.month })}`;
  const linksRow = (s) => (s.status !== "todo" || !(s.links ?? []).length ? null : ui.h("div", { class: "mr-quiet" }, ...s.links.map((l) => ui.h("a", { class: "btn secondary small", href: linkHref(l) }, l.label))));
  // the month's net worth, while it is to do, is saved from its own row too (ud/d3 P3: the row opened Net worth with its button
  // 1,900 px down); every other row opens its page
  // while the balances are still to do, the month's net worth is not saved from old balances (uv/v6, j7-nw-before-balances):
  // the row says it is saved along with them and opens Update my balances, whose own save writes today's totals
  const balancesOpen = d.steps.some((x) => x.id === "balances" && x.status === "todo");
  const afterBalances = (s) => s.id === "net-worth" && s.status === "todo" && balancesOpen;
  const savesHere = (s) => s.id === "net-worth" && s.status === "todo" && !balancesOpen;
  const list = ui.h("ol", { class: "mr-steps" }, d.steps.map((s, i) => {
    const inner = [
      ui.h("span", { class: "mr-num", "aria-hidden": "true" }, s.status === "done" ? "✓" : String(i + 1)),
      // "(optional)" in the line where it is true, no pill (p1-13); a done step: the green tick and the small word "Done" (p1-24)
      ui.h("span", { class: "mr-body" }, ui.h("div", { class: "mr-t" }, s.title, s.status === "skip" && !/^Waits/.test(s.detail) ? ui.h("span", { class: "mr-opt" }, " (optional)") : null),
        s.status === "done" ? ui.h("div", { class: "mr-doneword" }, "Done") : null, ui.h("div", { class: "mr-d" }, savesHere(s) ? `${s.detail} Tap to save them.` : afterBalances(s) ? "Saved along with the balances in the step above." : s.detail)),
      ui.h("span", { class: "mr-chev", "aria-hidden": "true" }, "›")];
    return ui.h("li", { class: `mr-step ${s.status}${s.state === "todo" ? " look-todo" : ""}` },
      savesHere(s) ? ui.h("button", { type: "button", class: "mr-row", onClick: saveNow }, ...inner) : ui.h("a", { href: hrefOf(afterBalances(s) ? { ...s, go: ["balance", "update"] } : s) }, ...inner), linksRow(s), quietRow(s));
  }));
  const stepsCard = d.reviewed
    ? ui.h("details", { class: "card fold fold-card" }, ui.h("summary", {}, `Everything in this check-in (${d.steps.length})`), list)
    : ui.h("section", { class: "card" }, ui.h("h2", {}, "The steps"), list);
  if (!finishFirst) root.append(stepsCard);
  // finishing with steps still to do says so on the button and in its green line (uv/v6, j7-finish-unchecked): true when said
  const openLeft = !d.reviewed && d.ended && (firstStep || firstLook) && left > 0;
  const openTitles = d.steps.filter((s) => s.status === "todo").map((s) => `${s.title.charAt(0).toLowerCase()}${s.title.slice(1)}`).join(", ");
  const note = ui.h("textarea", { rows: 3, placeholder: "What happened this month, what to change next month (optional)", "aria-label": "Note" }, d.reviewed?.note ?? d.draftNote ?? "");
  // the month still running: its steps can be done now, the marking waits until it is over
  if (!d.reviewed && !d.ended) root.append(ui.h("section", { class: "card" }, ui.h("h2", {}, `${monthWord(d.month)} is still going`),
    ui.h("p", {}, `Any step can be done now. Finish it in early ${d.finishIn}, once the whole month's bank files are in; the Dashboard reminds you.`),
    d.choices[1] && d.choices[1] !== d.month ? ui.row(ui.button((plan.reviews ?? []).some((r) => r.month === d.choices[1]) ? `Open ${monthWord(d.choices[1])}` : `Do the ${monthWord(d.choices[1])} check-in instead`, () => { month = d.choices[1]; store.update(() => {}); }, { class: "secondary" })) : null));
  else root.append(ui.h("section", { class: "card" }, ui.h("h2", {}, d.reviewed ? `${monthWord(d.month)}: checked in` : `Done with ${monthWord(d.month)}?`),
    ui.field("A note for the month", note),
    ui.row(ui.button(d.reviewed ? "Save the note" : openLeft ? `Finish with ${left} step${left === 1 ? "" : "s"} left` : `Finish the ${monthWord(d.month)} check-in`, () => {
      try { pending = d.reviewed ? ["ok", "Note saved."] : ["ok", openLeft ? `${monthWord(d.month)} check-in finished, with ${left === 1 ? "one step" : `${left} steps`} not done: ${openTitles}.` : `${monthWord(d.month)} check-in finished.`, "finished", d.month]; month = d.month; store.update((draft) => markReviewed(draft, d.month, today, note.value)); }
      catch (e) { pending = ["error", `Could not save: ${e.message}. Try again; if it keeps failing, check the connection in Settings.`]; store.update(() => {}); }
    }, { class: d.reviewed || firstStep || firstLook ? "secondary" : null }),
    d.reviewed ? ui.button("Open this month again", () => reopen(d.month, `${monthWord(d.month)} is open again. Finish it when you are ready.`), { class: "secondary" }) : null)));
  if (finishFirst) root.append(stepsCard);
  if (d.history.length) root.append(ui.card("Months checked in",
    ui.h("ul", { class: "records" }, d.history.map((r) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, monthWord(r.month)), ui.h("span", { class: "rec-value" }, long(r.at))), r.note ? ui.h("div", { class: "rec-sub" }, r.note) : null)))));
}
