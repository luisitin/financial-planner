// tests/ud-d3-overview.test.mjs -- usability batch ud, track d3 (2026-11-26): Overview's other pages lead with the answer and
// one action. The behaviour each item changed, and the proof that no figure moved.
import { test } from "node:test";
import assert from "node:assert/strict";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";

const T = "2026-11-26";

// ---------------------------------------------------------------- p1-12: the check-in saves today's totals itself
test("p1-12: saveTotals writes what Net worth's own button writes, and Undo puts the plan back exactly", async () => {
  const { saveTotals, totalsBefore, putTotalsBack, totalsNow } = await import("../modules/overview/monthly-review/compute.js");
  const { compute: nwOf } = await import("../modules/balance/net-worth/compute.js");
  const { snapshotOf, keepSnapshot } = await import("../modules/balance/net-worth/path.js");
  const plan = familyPlan(T), start = JSON.stringify(plan);
  // what modules/balance/net-worth/view.js does on "Save today's totals"
  const byNetWorth = structuredClone(plan), d = nwOf(byNetWorth, { today: T }), path = snapshotOf(byNetWorth, T);
  keepSnapshot(byNetWorth, path);
  byNetWorth.netWorthHistory = (byNetWorth.netWorthHistory ?? []).filter((h) => h.date !== T);
  byNetWorth.netWorthHistory.push({ date: T, assets: d.assets, liabilities: d.liabilities, netWorth: d.netWorth });
  for (const a of byNetWorth.accounts ?? []) { a.history = (a.history ?? []).filter((h) => h.date !== T); a.history.push({ date: T, balance: Number(a.balance) || 0 }); }
  const here = structuredClone(plan), before = totalsBefore(here);
  assert.equal(saveTotals(here, T).netWorth, totalsNow(plan, T));
  assert.equal(JSON.stringify(here), JSON.stringify(byNetWorth));
  putTotalsBack(here, before);
  assert.equal(JSON.stringify(here), start);
});

test("p1-12: the step says today's totals only; once saved it is done", async () => {
  const { compute, saveTotals } = await import("../modules/overview/monthly-review/compute.js");
  const plan = familyPlan(T);
  const st = compute(plan, { today: T }).steps.find((s) => s.id === "net-worth");
  assert.match(st.detail, /^Today's totals: \$287,100\.$/);
  saveTotals(plan, T);
  assert.equal(compute(plan, { today: T }).steps.find((s) => s.id === "net-worth").status, "done");
});

// ---------------------------------------------------------------- p1-13: the check-in's words
test("p1-13: the steps in plain words; '(optional)' in the line; 'Your October check-in' with 'check-in' kept whole; months labelled, older first", async () => {
  const { compute } = await import("../modules/overview/monthly-review/compute.js");
  const d = compute(familyPlan(T), { today: T });
  const titles = Object.fromEntries(d.steps.map((s) => [s.id, s.title]));
  assert.equal(titles.import, "Add this month's bank file");
  assert.equal(titles.file, "Sort the new transactions");
  assert.equal(titles.budget, "Compare spending with your budget");
  const { text, html } = await drawCheckIn(familyPlan(T));
  assert.match(text, /Your October check-in/);
  assert.match(html, /<span class="mr-nowrap">check-in<\/span>/);
  assert.match(text, /Add this month's bank file \(optional\)/);
  assert.match(text, /Which month October November/);
  assert.doesNotMatch(text, /October 2026 check-in/);
  // p1-24: a done step is the green tick and the small word "Done"
  assert.match(text, /Update the balances Done All 10 balances/);
});

async function drawCheckIn(plan, today = T) {
  const { render } = await import("../modules/overview/monthly-review/view.js");
  const fmt = await import("../core/format.js");
  const node = (tag, kids = [], attrs = {}) => { const x = { tag, attrs, kids: [], style: {}, append(...k) { for (const c of k.flat(Infinity)) if (c !== null && c !== undefined && c !== false) x.kids.push(c); }, remove() {}, get textContent() { return x.kids.map((c) => (typeof c === "object" ? c.textContent : String(c))).join(" "); }, get html() { return `<${tag}${attrs.class ? ` class="${attrs.class}"` : ""}>${x.kids.map((c) => (typeof c === "object" ? c.html : String(c))).join("")}</${tag}>`; } }; x.append(...kids); return x; };
  const isAttrs = (a) => a && typeof a === "object" && !Array.isArray(a) && !("kids" in a);
  const ui = { h: (tag, a, ...k) => node(tag, isAttrs(a) ? k : [a, ...k], isAttrs(a) ? a : {}), card: (t, ...k) => node("section", [t ? node("h2", [t]) : null, ...k]), button: (l, fn, a = {}) => node("button", [l], { ...a, onClick: fn }), notice: (lv, t) => node("div", [t], { class: `notice ${lv}` }), row: (...k) => node("div", k, { class: "row" }), field: (l, b) => node("label", [l, b]) };
  const root = node("root");
  render(root, { ui, fmt: { ...fmt, today: () => today }, plan, store: { update() {} }, modules: new Map(), route: { query: {} } });
  return { text: root.textContent.replace(/\s+/g, " "), html: root.html };
}

// ---------------------------------------------------------------- p1-14: Quick answers' rows are question, then answer
test("p1-14: a row of the plan's answers is the question, then the answer in one bold line, with no detail sentence", async () => {
  const { render } = await import("../modules/overview/quick/view.js");
  const src = (await import("node:fs")).readFileSync(new URL("../modules/overview/quick/view.js", import.meta.url), "utf8");
  assert.match(src, /h\("div", \{ class: "t" \}, a\.title\), h\("div", \{ class: "d" \}, h\("span", \{ class: "qk-a" \}, a\.headline\)\)/);
  assert.doesNotMatch(src, /a\.headline\), h\("div", \{ class: "d" \}, h\("span", \{ class: "qk-q" \}/);
  assert.equal(typeof render, "function");
});

// ---------------------------------------------------------------- p1-22, p1-25: Needs attention
test("p1-22: a new phone sees one start on Needs attention; p1-25: the three kinds said once, the pill under the title", async () => {
  const { renderPage } = await import("../qa/fixtures/fake-dom.mjs");
  const { emptyPlan } = await import("../core/schema/migrate.js");
  const modules = new Map([["overview/setup", {}]]);
  const view = new URL("../modules/overview/alerts/view.js", import.meta.url);
  const drawWith = async (plan) => {
    const { render } = await import(view);
    const ui = await import("../core/ui/dom.js"), fmt = await import("../core/format.js");
    const { FakeElement, textOf } = await import("../qa/fixtures/fake-dom.mjs");
    const root = new FakeElement("main");
    render(root, { ui, fmt: { ...fmt, today: () => T }, plan, modules, go() {}, store: { update() {} } });
    return { root, text: textOf(root).replace(/\s+/g, " ") };
  };
  const fresh = await drawWith(emptyPlan());
  assert.match(fresh.text, /Nothing to look at yet Once your plan is set up, anything that needs you shows up here, worst first\. Set up my plan ›/);
  assert.doesNotMatch(fresh.text, /Add your accounts|Enter what comes in/);
  const fam = await drawWith(familyPlan(T));
  assert.match(fam.text, /1 to fix now, 3 to check, 2 can wait\. Worst first/);
  assert.equal(typeof renderPage, "function");
});

// ---------------------------------------------------------------- p1-29: the shared goal sentence
test("p1-29: goals are 'by' a date and a wait gives its reason, the same words on the Timeline and the check-in", async () => {
  const { compute: timeline, dayWords, monthOnly } = await import("../modules/overview/timeline/compute.js");
  const { compute: checkIn } = await import("../modules/overview/monthly-review/compute.js");
  const goals = Object.fromEntries(timeline(familyPlan(T), { today: T }).events.filter((e) => e.kind === "goal").map((e) => [e.title, e.detail]));
  assert.equal(goals["Emergency fund"], "$20,000 by June 30. Behind: needs about $1,200 a month.");
  assert.equal(goals["Japan trip"], "$8,000 by October 1. Saving starts in December, once the emergency fund has one month in it.");
  assert.match(goals["Replace Bo's car"], /^\$[\d,]+ by March 1, 2029\. Behind: needs about \$[\d,]+ a month\.$/);
  const step = checkIn(familyPlan(T), { today: T }).steps.find((s) => s.id === "goals");
  assert.match(step.detail, /Saving for Japan trip starts in December, once the emergency fund has one month in it\.$/);
  for (const t of [...Object.values(goals), step.detail]) assert.doesNotMatch(t, /\bdue\b|Next best action/);
  // the year only past the next twelve months
  assert.equal(dayWords("2027-06-30", T), "June 30"); assert.equal(dayWords("2028-01-05", T), "January 5, 2028"); assert.equal(dayWords("2025-01-05", T), "January 5, 2025");
  assert.equal(monthOnly("2026-12-01", T), "December"); assert.equal(monthOnly("2028-02-01", T), "February 2028");
});

// ================================================================ the fix round (critics d3-P*, d3-G*)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** Every invented household (as tests/ud-d3-invariance.test.mjs lists them), migrated. */
async function everyHousehold() {
  const { emptyPlan, migrate } = await import("../core/schema/migrate.js");
  const out = [];
  const dir = path.join(ROOT, "qa/fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push([`${f}:${name}`, fn(T)]);
  }
  const P = await import("../qa/fixtures/setup-personas.mjs");
  for (const n of ["sam", "jordan", "patLee", "ruth"]) { out.push([n, P.finishSetup(n, P[n](T), T)]); out.push([`${n} mid-setup`, P[n](T)]); }
  const { ARCHETYPES } = await import("../qa/households/lib/catalog.mjs");
  for (const a of ARCHETYPES) out.push([`${a.id}/base`, a.build()]);
  const g = await import("../qa/fixtures/guess-walk.mjs");
  out.push(["rivera", g.rivera()], ["alex", g.alex()], ["empty", emptyPlan()]);
  return out.map(([n, p]) => [n, migrate(structuredClone(p))]);
}

test("d3-P1: no page outside What to do with spare money names it by its old title; the old name still finds it", async () => {
  const offenders = [];
  const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else if (e.name === "view.js") {
    if (p.includes(`${path.sep}next-best-action${path.sep}`)) continue;
    fs.readFileSync(p, "utf8").split("\n").forEach((line, i) => { const code = line.replace(/^\s*(\/\/|\/?\*).*$/, "").replace(/\s\/\/ .*$/, ""); if (/["'`][^"'`]*Next best action/.test(code)) offenders.push(`${path.relative(ROOT, p)}:${i + 1}`); }); } } };
  walk(path.join(ROOT, "modules"));
  assert.deepEqual(offenders, []);
  const { matchScore } = await import("../core/search.js");
  const nba = (await import("../modules/overview/next-best-action/module.js")).default;
  assert.equal(matchScore("next best", nba), 0, "the old name is one of the page's own words");
  // Goals says why a goal waits in the Timeline's words
  const goals = fs.readFileSync(path.join(ROOT, "modules/goals/goals/view.js"), "utf8");
  assert.match(goals, /saving starts in \$\{monthOnly\(gb\.turn, fmt\.today\(\)\)\}, once \$\{onceWords\(nba, gb\.turn\)\}/);
});

test("d3-P2: a row of The order is one short line (20 words, two amounts at most) for every invented household", async () => {
  const { compute } = await import("../modules/overview/next-best-action/compute.js");
  const { stepLine, short } = await import("../modules/overview/next-best-action/view.js");
  const f = { mo: (n) => `$${Math.round(n).toLocaleString("en-US")}`, money: (n) => `$${(Math.round(n / 10) * 10).toLocaleString("en-US")}`, month: (iso) => iso.slice(0, 7) };
  let rows = 0;
  for (const [name, plan] of await everyHousehold()) {
    let d; try { d = compute(structuredClone(plan), { today: T }); } catch { continue; }
    if (!d?.ready) continue;
    for (const st of d.steps) { const line = stepLine(st, f); rows++; if (line !== null) assert.ok(short(line), `${name} ${st.id}: "${line}"`); }
  }
  assert.ok(rows > 100, `${rows} rows`);
  // Jordan's life-insurance row: the step's own short title, not the 60-word sentence
  const P = await import("../qa/fixtures/setup-personas.mjs");
  const jordan = compute(P.finishSetup("jordan", P.jordan(T), T), { today: T }).steps.find((s) => s.id === "protect");
  assert.match(stepLine(jordan, f), /^No life insurance on Jordan: .+ would need up to about \$[\d,]+$/);
});

test("d3-P6, P7: no numerals on the order's rows; the other guess says what 'it' is; no third control for the spending", async () => {
  const { tooWords } = await import("../modules/overview/next-best-action/view.js");
  assert.equal(tooWords("Jo's pay is our guess too, and it decides it most."), "Jo's pay is our guess too, and it changes what is left each month the most.");
  const { renderPage } = await import("../qa/fixtures/fake-dom.mjs");
  const P = await import("../qa/fixtures/setup-personas.mjs");
  for (const plan of [familyPlan(T), P.finishSetup("patLee", P.patLee(T), T), P.finishSetup("jordan", P.jordan(T), T)]) {
    const r = await renderPage(new URL("../modules/overview/next-best-action/view.js", import.meta.url), plan, T);
    const marks = r.root.querySelectorAll(".nb-num").map((x) => x.textContent.trim());
    assert.ok(marks.length >= 2 && marks.every((m) => m === "" || m === "✓"), marks.join(","));
  }
  const g = await import("../qa/fixtures/guess-walk.mjs");
  const r = await renderPage(new URL("../modules/overview/next-best-action/view.js", import.meta.url), g.rivera(), T);
  assert.equal(r.text().split("Type what you spend ›").length - 1, 0);
});

test("d3-P3, P4, P5, P14: the check-in saves from its row, says what comes next after the save, one month word, 'without one'", async () => {
  const { renderPage } = await import("../qa/fixtures/fake-dom.mjs");
  const view = new URL("../modules/overview/monthly-review/view.js", import.meta.url);
  const r = await renderPage(view, familyPlan(T), T);
  const rowBtn = r.root.querySelectorAll("button").filter((b) => b.classList.contains("mr-row"));
  assert.equal(rowBtn.length, 1, "the net-worth row is a button while the step is to do");
  assert.match(rowBtn[0].textContent, /Today's totals: \$287,100\. Tap to save them\./);
  rowBtn[0].click();
  assert.equal(r.saved.length, 1);
  assert.equal(r.saved[0].netWorthHistory.at(-1).date, T);
  // saved: nothing left to do; the hero's filled button is the first thing worth a look, the Finish button outlined
  const { saveTotals, compute } = await import("../modules/overview/monthly-review/compute.js");
  const after = familyPlan(T); saveTotals(after, T);
  const r2 = await renderPage(view, after, T);
  const hero = r2.root.querySelectorAll("section").find((x) => x.classList.contains("hero"));
  const t2 = hero.textContent.replace(/\s+/g, " ");
  const look = compute(after, { today: T }).steps.find((s) => s.status === "info" && s.state === "todo");
  if (look) {
    assert.match(t2, /Everything to do is done\. 2 things are worth a look, then finish the check-in below\./);
    assert.equal(hero.querySelectorAll("a").filter((a) => /\bbtn\b/.test(a.className) && !/secondary/.test(a.className)).map((a) => a.textContent.trim())[0], `${look.title} ›`);
  }
  // every month on the page in one word, "October", and the back link from a step says the same
  const { reviewName } = await import("../modules/overview/guide/frame.js");
  assert.equal(reviewName("2026-10", { fmt: { today: () => T } }), "October");
  assert.equal(reviewName("2025-12", { fmt: { today: () => T } }), "December 2025");
  assert.doesNotMatch(r.text(), /October 2026|November 2026/);
  const src = fs.readFileSync(fileURLToPath(view), "utf8");
  assert.doesNotMatch(src, /\$\{d\.label\}|monthLabel\(d\.(choices|nextCheck)|"plain"/);
  assert.match(src, /finish the `, ci\(\), " below\."/);
  // the green line's date is the row's style
  assert.match(src, /on \$\{fmt\.date\(today\)\}\./);
  const { emptyPlan } = await import("../core/schema/migrate.js");
  const p = familyPlan(T); p.transactions = [];
  assert.match(compute(p, { today: T }).steps.find((s) => s.id === "import").detail, /^The app works without one;/);
  void emptyPlan;
});

test("d3-P11: Needs attention's pills say the hero's words; set-up rows are counted as 'to set up'", async () => {
  const { renderPage } = await import("../qa/fixtures/fake-dom.mjs");
  const view = new URL("../modules/overview/alerts/view.js", import.meta.url);
  const fam = await renderPage(view, familyPlan(T), T);
  const pills = fam.root.querySelectorAll(".pill").map((x) => x.textContent);
  assert.ok(pills.length > 0);
  for (const p of pills) assert.ok(["fix now", "check", "can wait", "to set up"].includes(p), p);
  assert.match(fam.text(), /\d to fix now/);
  const P = await import("../qa/fixtures/setup-personas.mjs");
  const mid = await renderPage(view, P.sam(T), T);
  const t = mid.text();
  if (/Enter what goes out/.test(t)) { assert.match(t, /1 to set up/); assert.doesNotMatch(t, /when you have time|can wait\. Worst first.*Enter what goes out can wait/); }
});

test("d3-P8: Our guesses keeps 'Looked over on' beside its button, done until a guess newer than the look appears", async () => {
  const { newerGuess } = await import("../modules/overview/guesses/view.js");
  assert.equal(newerGuess({ guesses: { a: { at: "2026-11-20" } } }, "2026-11-26"), false);
  assert.equal(newerGuess({ guesses: { a: { at: "2026-11-27" } } }, "2026-11-26"), true);
  const src = fs.readFileSync(path.join(ROOT, "modules/overview/guesses/view.js"), "utf8");
  assert.match(src, /`Looked over on \$\{lookedDay\}\.`/);
  assert.match(src, /looked \? null : ui\.h\("div", \{ class: "row" \}, ui\.button\("These look fine"/);
});

test("d3-P9, P10, P13: Quick answers says 'thirty-year periods'; no grey box over news that is not good; five answers all shown (S2), one emphasis", async () => {
  const { lastWords, yearsInWords } = await import("../modules/overview/quick/compute.js");
  assert.equal(yearsInWords(30), "thirty"); assert.equal(yearsInWords(25), "twenty-five"); assert.equal(yearsInWords(12), "twelve");
  const w = lastWords({ saved: 300000, monthly: 2500, years: 30, stocks: 0.6, fee: 0, windows: 69, from: 1928, to: 2025, lastStart: 1996, safeMonthly: 900, medianEnd: 0, lasted: 1, case: "seldom", hardest: { start: 1929, end: 0, yearsPaid: 9 } });
  assert.equal(w.sentence, "Probably not. $2,500 a month ran out before 30 years in 68 of the 69 thirty-year periods since 1928.");
  const src = fs.readFileSync(path.join(ROOT, "modules/overview/quick/view.js"), "utf8");
  assert.match(src, /said\?\.say && w\.good \? ui\.notice\("ok", w\.saved\) : null/);
  assert.match(src, /ctx\.announce\?\.\(w\.sentence\)/);
  assert.match(src, /first: 3,/);
});

test("d3-P12: How am I doing? says 'what a typical household your age has', never '0.0 times'; the bar's labels are text in --fs-* sizes", async () => {
  const { plainSentence } = await import("../modules/overview/benchmarks/view.js");
  assert.equal(plainSentence({ sentence: "About 1.8 times the median for families whose head is 35 to 44: half of them have less than $155,600, half more." }),
    "About 1.8 times what a typical household your age has ($155,600): half have less, half more.");
  assert.equal(plainSentence({ you: 0, sentence: "$0 in retirement accounts is 0.0 times a year's pay ($52,000); the guideline at 30 is about 1.0 times." }),
    "Nothing in retirement accounts yet. The guideline at 30 is about 1.0 times a year's pay ($52,000).");
  const src = fs.readFileSync(path.join(ROOT, "modules/overview/benchmarks/view.js"), "utf8");
  assert.doesNotMatch(src, /font: 11px/);
  assert.match(src, /\.bm-key \{[^}]*font-size: var\(--fs-sm\)/);
});

test("d3-P15, P16, P17: sources say no publisher twice; the spare-money pill is a block of its own; the Timeline says a goal's date once", async () => {
  const g = fs.readFileSync(path.join(ROOT, "modules/overview/guesses/view.js"), "utf8");
  assert.match(g, /s\.shownBy !== \(s\.org \?\? s\.publisher\)/);
  const n = fs.readFileSync(path.join(ROOT, "modules/overview/next-best-action/view.js"), "utf8");
  assert.match(n, /pill \? ui\.h\("div", \{ class: "nb-pill" \}, pill\) : null/);
  assert.match(n, /and your tax-saving retirement accounts are full\./);
  const tl = fs.readFileSync(path.join(ROOT, "modules/overview/timeline/view.js"), "utf8");
  assert.match(tl, /e\.kind === "goal" && \/ by \[A-Z\]\[a-z\]\+ \\d\//);
});
