// The full checks for this page are in tests/retirement-pages.test.mjs (fixture qa/fixtures/retirement-plan.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { compute } from "./compute.js";
import { retirementPlan } from "../../../qa/fixtures/retirement-plan.mjs";
import { emptyPlan } from "../../../core/schema/migrate.js";

test("contributions: runs on the sample couple and on an empty plan", () => {
  const d = compute(retirementPlan(), { today: "2026-09-16", paths: 200, quick: true });
  assert.ok(d && typeof d === "object");
  assert.ok(compute(emptyPlan(), { today: "2026-09-16", paths: 200, quick: true }));
});

test("a Roth 401(k) counts with the 401(k) limit, a Roth IRA with the IRA limit (IRC 402A(c)(2), 408A(c)(2))", async () => {
  const { limitKind } = await import("./compute.js");
  assert.equal(limitKind("roth", "Roth IRA"), "ira"); assert.equal(limitKind("roth", "Roth 401(k)"), "401k");
  assert.equal(limitKind("roth", "Work Roth", 1200), "401k", "an employer match: a workplace plan"); assert.equal(limitKind("roth", "Roth 403b"), "401k");
  assert.equal(limitKind("ira", "IRA"), "ira"); assert.equal(limitKind("401k", "401k"), "401k"); assert.equal(limitKind("hsa", "HSA"), "hsa");
  // $20,000 a year into a Roth 401(k) at 41 in 2026 is within the $24,500 401(k) limit, not over the $7,500 IRA limit
  const { emptyPlan } = await import("../../../core/schema/migrate.js");
  const p = emptyPlan();
  p.household.people = [{ id: "a", name: "Ana", role: "self", birthDate: "1985-01-01" }];
  p.accounts = [{ id: "r", name: "Roth 401(k)", type: "roth", balance: 0, ownerId: "a" }];
  p.retirement = { ...(p.retirement ?? {}), contributions: [{ id: "c", personId: "a", accountId: "r", amount: 20000, period: "annual" }] };
  const d = compute(p, { today: "2026-10-31" });
  assert.equal(d.warnings.length, 0); assert.equal(d.byPerson[0].limits[0].kind, "401k"); assert.equal(d.byPerson[0].limits[0].limit, 24500);
});

// --- the shared limit helpers (README "Shared helpers") ------------------------------------------------------------
import { limitsFor, catchUpFor, hsaPicture } from "./compute.js";

test("limitsFor: each kind from the newest year that has it; 2027 has only the HSA (Rev. Proc. 2026-24 sec. 3.01(1))", () => {
  const y26 = limitsFor(2026);
  assert.deepEqual(y26.kindYear, { "401k": 2026, ira: 2026, hsa: 2026, fsa: 2026 }); assert.equal(y26.complete, true); assert.equal(y26.fullYear, 2026);
  assert.equal(y26.kinds["401k"].limit, 24500); assert.equal(y26.kinds.hsa.limit, 4400); assert.equal(y26.kinds.fsa.limit, 3400); assert.equal(y26.giftExclusion, 19000);
  assert.deepEqual(y26.rothPhaseOut.married_joint, [242000, 252000]);
  assert.equal(limitsFor(2025).kinds["401k"].limit, 23500); assert.equal(limitsFor(2025).kinds.hsa.family, 8550);
  const y27 = limitsFor(2027);
  assert.deepEqual(y27.kindYear, { "401k": 2026, ira: 2026, hsa: 2027, fsa: 2026 });
  assert.equal(y27.kinds.hsa.limit, 4500); assert.equal(y27.kinds.hsa.family, 9000); assert.equal(y27.kinds.hsa.catchUp, 1000);
  assert.equal(y27.kinds["401k"].limit, 24500, "2026's until the 2027 notice is out"); assert.equal(y27.kinds.ira.limit, 7500); assert.equal(y27.kinds.fsa.limit, 3400);
  assert.equal(y27.rothPhaseOutYear, 2026); assert.equal(y27.giftExclusionYear, 2026); assert.equal(y27.fullYear, 2026); assert.equal(y27.complete, false);
  assert.deepEqual(limitsFor(2030).kindYear, y27.kindYear, "a later year keeps the newest of each");
  assert.deepEqual(limitsFor(2024).kindYear, { "401k": 2025, ira: 2025, hsa: 2025, fsa: 2025 }, "a year before the first table takes the first");
});

test("catchUpFor: the age reached in the year; 50+ for the 401(k) and IRA, 11,250 for 60 to 63 instead (IRC 414(v)(2)(E)), 55+ for the HSA", () => {
  const L = limitsFor(2026).kinds;
  assert.deepEqual([49, 50, 59, 60, 61, 62, 63, 64].map((a) => catchUpFor(L["401k"], a)), [0, 8000, 8000, 11250, 11250, 11250, 11250, 8000]);
  assert.deepEqual([49, 50, 70].map((a) => catchUpFor(L.ira, a)), [0, 1100, 1100]);
  assert.deepEqual([54, 55, 64].map((a) => catchUpFor(L.hsa, a)), [0, 1000, 1000]);
  assert.equal(catchUpFor(L["401k"], null), 0, "no birth date, no catch-up"); assert.equal(catchUpFor(L.fsa, 70), 0, "the health FSA has none");
  assert.equal(catchUpFor(limitsFor(2025).kinds["401k"], 50), 7500);
});

const couple = ({ coverage, ana = [0, 0], ben = [0, 0], typed = null, status = "married_joint", anaBirth = "1970-05-01", benBirth = "1974-05-01" }) => {
  const p = emptyPlan();
  p.household.filingStatus = status;
  p.household.people = [{ id: "a", name: "Ana", role: "self", birthDate: anaBirth }, { id: "b", name: "Ben", role: "partner", birthDate: benBirth }];
  p.accounts = [{ id: "ha", name: "Ana's HSA", type: "hsa", balance: 0, ownerId: "a" }, { id: "hb", name: "Ben's HSA", type: "hsa", balance: 0, ownerId: "b" }];
  p.retirement.contributions = [{ id: "1", accountId: "ha", personId: "a", amount: ana[0], period: "annual", employerMatch: ana[1] }, { id: "2", accountId: "hb", personId: "b", amount: ben[0], period: "annual", employerMatch: ben[1] }];
  p.taxes.hsa = { contribution: typed ? typed[0] : ana[0] + ben[0], employer: typed ? typed[1] : ana[1] + ben[1], fsa: 0, fsaSpent: 0 };
  if (coverage !== undefined) p.taxes.hsa.coverage = coverage;
  return p;
};
const pick = (h, ...keys) => h.people.map((q) => Object.fromEntries(keys.map((k) => [k, q[k]])));

test("hsaPicture: married with family cover share one family limit, employer money counts (IRC 223(b)(5), (b)(4); key RULES.md 10.4)", () => {
  // Ana 56: 3,000 + 1,000 from her employer; Ben 52: 5,000 + 500. 2026 family limit 8,750, Ana's catch-up 1,000
  const h = hsaPicture(couple({ coverage: "family", ana: [3000, 1000], ben: [5000, 500] }), 2026);
  assert.equal(h.shared, true); assert.equal(h.coverage, "family"); assert.equal(h.base, 8750);
  assert.deepEqual(pick(h, "used", "catchUp", "limit", "room", "over", "excess"), [
    { used: 4000, catchUp: 1000, limit: 1000 + 8750 - 5500, room: 250, over: 0, excess: 0 },
    { used: 5500, catchUp: 0, limit: 8750 - (4000 - 1000), room: 250, over: 0, excess: 0 }]);
  assert.deepEqual(h.household, { limit: 9750, catchUp: 1000, payroll: 8000, employer: 1500, used: 9500, room: 250, over: 0, excess: 0 });
  // Ben adds 1,000: both show the same 750 over; only 750 has to come out, at the division nearest to halves it is Ben's
  const o = hsaPicture(couple({ coverage: "family", ana: [3000, 1000], ben: [6000, 500] }), 2026);
  assert.deepEqual(pick(o, "limit", "over", "excess"), [{ limit: 3250, over: 750, excess: 0 }, { limit: 5750, over: 750, excess: 750 }]);
  assert.equal(o.household.over, 750); assert.equal(o.household.excess, 750);
  // ages swapped, Ana (52) has 9,750 and Ben (56) none: the household is at its limit, but Ben's catch-up cannot hold Ana's money
  const s = hsaPicture(couple({ coverage: "family", ana: [9750, 0], anaBirth: "1974-01-01", benBirth: "1970-01-01" }), 2026);
  assert.equal(s.household.over, 0); assert.equal(s.household.excess, 1000); assert.equal(s.people[0].over, 1000);
  // 2027: Rev. Proc. 2026-24's 9,000
  assert.equal(hsaPicture(couple({ coverage: "family", ana: [1000, 0] }), 2027).household.limit, 9000 + 1000);
});

test("hsaPicture: self-only cover is the covered adult's only; no high-deductible plan, no HSA (IRC 223(b)(1), (c)(1)(A))", () => {
  const h = hsaPicture(couple({ coverage: "self", ana: [3000, 1000], ben: [5000, 500] }), 2026);
  assert.equal(h.coveredId, "a"); assert.equal(h.shared, false);
  assert.deepEqual(pick(h, "eligible", "limit", "used", "over", "excess"), [{ eligible: true, limit: 4400 + 1000, used: 4000, over: 0, excess: 0 }, { eligible: false, limit: 0, used: 5500, over: 5500, excess: 5500 }]);
  assert.deepEqual(h.household, { limit: 5400, catchUp: 1000, payroll: 8000, employer: 1500, used: 9500, room: 0, over: 4100, excess: 5500 });
  const ben = couple({ coverage: "self", ben: [3000, 0] }); ben.taxes.hsa.coveredId = "b";
  const hb = hsaPicture(ben, 2026);
  assert.equal(hb.coveredId, "b"); assert.deepEqual(pick(hb, "limit"), [{ limit: 0 }, { limit: 4400 }], "Ben, 52, covered: no catch-up");
  const none = hsaPicture(couple({ coverage: "none", ana: [1000, 500] }), 2026);
  assert.equal(none.household.limit, 0); assert.equal(none.household.excess, 1500); assert.equal(none.people[0].over, 1500);
  // left out (a plan that never chose): read as self-only, as before
  const absent = hsaPicture(couple({ ana: [1000, 0] }), 2026);
  assert.equal(absent.coverage, "self"); assert.equal(absent.coverageChosen, false); assert.equal(absent.household.limit, 5400);
});

test("hsaPicture: the HSA and FSA page's typed money counts on the covered adult where it is more than the rows; unmarried adults each get the family limit", () => {
  // typed only: 6,000 + 500 on Ana, who is covered
  const only = couple({ coverage: "self", typed: [6000, 500] }); only.retirement.contributions = [];
  const t = hsaPicture(only, 2026);
  assert.deepEqual(pick(t, "payroll", "employer", "used"), [{ payroll: 6000, employer: 500, used: 6500 }, { payroll: 0, employer: 0, used: 0 }]);
  assert.equal(t.household.excess, 6500 - 5400);
  // typed equal to the rows: nothing added; typed more: the difference goes on Ana
  assert.equal(hsaPicture(couple({ coverage: "family", ana: [1000, 0], ben: [2000, 0] }), 2026).people[0].used, 1000);
  assert.equal(hsaPicture(couple({ coverage: "family", ana: [1000, 0], ben: [2000, 0], typed: [4000, 0] }), 2026).people[0].used, 2000);
  // no one on the People page: the household is one adult
  const empty = emptyPlan(); empty.taxes.hsa.contribution = 5000;
  const e = hsaPicture(empty, 2026);
  assert.equal(e.people.length, 1); assert.equal(e.household.limit, 4400); assert.equal(e.household.excess, 600);
  // filing single, two adults on one family plan: 223(b)(5) is for spouses, so each has the whole family limit
  const u = hsaPicture(couple({ coverage: "family", ana: [8000, 0], ben: [8000, 0], status: "single" }), 2026);
  assert.equal(u.shared, false); assert.deepEqual(pick(u, "limit", "over"), [{ limit: 8750 + 1000, over: 0 }, { limit: 8750, over: 0 }]);
});

test("contributions: the HSA rows follow the cover (a spouse outside self-only cover is over; family cover is shared)", () => {
  const p = couple({ coverage: "self", ana: [3000, 0], ben: [2000, 0] });
  const d = compute(p, { today: "2026-10-31" });
  const hsaRow = (i) => d.byPerson[i].limits.find((l) => l.kind === "hsa");
  assert.equal(hsaRow(0).limit, 5400); assert.equal(hsaRow(1).limit, 0); assert.equal(hsaRow(1).over, 2000);
  assert.ok(d.warnings.some((w) => /Ben: .* only the person on the self-only high-deductible plan/.test(w)));
  p.taxes.hsa.coverage = "family";
  const f = compute(p, { today: "2026-10-31" });
  assert.equal(f.byPerson[1].limits.find((l) => l.kind === "hsa").limit, 8750 - (3000 - 1000)); assert.equal(f.warnings.length, 0);
  assert.equal(f.byPerson[0].limits.find((l) => l.kind === "hsa").label, "HSA (family coverage)");
  // 2027: the HSA row uses 2027's figures and says so
  const n = compute(p, { today: "2027-03-01" });
  assert.equal(n.byPerson[0].limits.find((l) => l.kind === "hsa").year, 2027); assert.equal(n.limitsYear, 2026); assert.equal(n.kindYear.hsa, 2027);
});

test("every reader of the limits takes a 2027 date's HSA figures from 2027 and the rest from 2026", async () => {
  const { compute: limitsPage } = await import("../../investments/limits/compute.js");
  const { compute: hsaPage } = await import("../../taxes/hsa-fsa/compute.js");
  const { planRooms } = await import("../../career/business/compute.js");
  const p = couple({ coverage: "self", ana: [1000, 0] });
  const l = limitsPage(p, { today: "2027-02-01" });
  const row = (kind) => l.people[0].rows.find((r) => r.kind === kind);
  assert.equal(row("hsa").limit, 4500 + 1000); assert.equal(row("401k").limit, 24500 + 8000); assert.equal(row("ira").limit, 7500 + 1100);
  assert.equal(l.fsa.limit, 3400); assert.equal(l.gift.exclusion, 19000); assert.equal(l.kindYear.hsa, 2027); assert.equal(l.limitsYear, 2026);
  const h = hsaPage(p, { today: "2027-02-01" });
  assert.equal(h.hsa.limit, 4500 + 1000); assert.equal(h.fsa.limit, 3400); assert.equal(h.limitsYear, 2027); assert.equal(h.fsaYear, 2026);
  assert.equal(limitsPage(p, { today: "2026-02-01" }).people[0].rows.find((r) => r.kind === "hsa").limit, 4400 + 1000, "2026 unchanged");
  assert.equal(planRooms({ profit: 100000, seHalf: 7065, year: 2027 }).solo, planRooms({ profit: 100000, seHalf: 7065, year: 2026 }).solo, "the 2027 401(k) limit is not out: 2026's");
});

test("hsaPicture: self-only cover not chosen goes to the one adult whose HSA rows hold money (a plan saved before the choice)", async () => {
  const { hsaPicture } = await import("./compute.js");
  const { emptyPlan } = await import("../../../core/schema/migrate.js");
  const p = emptyPlan();
  p.household.filingStatus = "married_joint";
  p.household.people.push({ id: "a", name: "Ana", role: "self", birthDate: "1980-01-01" }, { id: "b", name: "Bo", role: "partner", birthDate: "1981-01-01" });
  p.accounts.push({ id: "h", type: "hsa", name: "HSA", ownerId: "b", balance: 0 });
  p.retirement.contributions.push({ id: "c", accountId: "h", personId: "b", amount: 3000, period: "annual", employerMatch: 0 });
  p.taxes.hsa = { coverage: "self" };
  let h = hsaPicture(p, 2026);
  assert.equal(h.coveredId, "b"); assert.equal(h.household.excess, 0);
  const bo = h.people.find((x) => x.id === "b"); assert.equal(bo.limit, 4400); assert.equal(bo.over, 0);
  // chosen on the HSA page: Ana is covered, so Bo's money is over
  p.taxes.hsa.coveredId = "a"; h = hsaPicture(p, 2026);
  assert.equal(h.coveredId, "a"); assert.equal(h.people.find((x) => x.id === "b").over, 3000);
});

// Round 8 item 1: no 401(k) on file yet -- one tap on this page starts it (the path was Benefits, Contributions, Net worth, back)
/** The page with a stand-in UI kit that keeps the buttons' handlers, and a store that changes the plan in place. */
async function page(plan, today = "2026-11-06") {
  const { render } = await import("./view.js");
  const fmt = await import("../../../core/format.js");
  const { compute: nba } = await import("../../overview/next-best-action/compute.js");
  const node = (tag, kids = [], extra = {}) => { const x = { tag, kids: [], style: {}, ...extra, append(...k) { for (const c of k.flat(Infinity)) if (c !== null && c !== undefined && c !== false) x.kids.push(c); }, remove() {}, querySelector() { return null; }, scrollIntoView() {}, get textContent() { return x.kids.map((c) => (typeof c === "object" ? c.textContent : String(c))).join(" "); } }; x.append(...kids); return x; };
  const isAttrs = (a) => a && typeof a === "object" && !Array.isArray(a) && !("kids" in a);
  let n = 0;
  const ui = { h: (tag, a, ...k) => node(tag, isAttrs(a) ? k : [a, ...k]), card: (t, ...k) => node("card", [t, ...k]), button: (l, fn) => node("button", [l], { onClick: fn }), notice: (lv, t) => node("notice", [t]), row: (...k) => node("row", k), stat: (l, v, s) => node("stat", [l, v, s]), form: (f, values) => node("form", [], { values }), uid: () => `new-${++n}` };
  const draw = () => { const root = node("root"); render(root, { ui, fmt: { ...fmt, today: () => today }, plan, store: { update(fn) { fn(plan); } }, computeOf: (id, p) => (id === "overview/next-best-action" ? nba(plan, p) : null) }); return root; };
  const all = (x, tag, out = []) => { if (typeof x !== "object") return out; if (x.tag === tag) out.push(x); for (const c of x.kids) all(c, tag, out); return out; };
  return { draw, all };
}
function worker(name, pay, benefits) {
  const p = emptyPlan();
  p.household = { people: [{ id: "p-1", name, role: "self", birthDate: "2002-03-15" }], filingStatus: "single", state: "OH" };
  p.income = [{ id: "i-1", name: "Pay", type: "salary", personId: "p-1", amount: pay, period: "annual", growth: 0, taxable: true }];
  p.accounts = [{ id: "a-chk", name: "Checking", type: "checking", balance: 3000, ownerId: "", history: [] }];
  p.expenses = [{ id: "e-rent", name: "Rent", category: "housing", amount: 1400, period: "monthly", essential: true }];
  if (benefits) p.whatIfs = { benefits: { "p-1": benefits } };
  return p;
}

test("round 8 item 1: a match typed on Work benefits and no 401(k): 'Start it at 3%' adds the $0 401(k) and what goes in, in one tap", async () => {
  const p = worker("Jasmine", 39000, { matchTiers: [{ rate: 1, upTo: 0.03 }], paychecks: 26, planYear: 2027 });
  const { draw, all } = await page(p);
  const root = draw();
  assert.match(root.textContent, /Start Jasmine's 401\(k\) and get the whole match/);
  assert.match(root.textContent, /gets \$1,170 a year from the employer/);
  assert.equal(all(root, "card").filter((c) => c.kids.length === 0).length, 0, "no empty card while there is no account");
  const btn = all(root, "button").find((b) => /^Start it at 3%/.test(b.textContent));
  assert.ok(btn, "one button");
  btn.onClick();
  const k = p.accounts.find((a) => a.type === "401k");
  assert.deepEqual([k.name, k.balance, k.ownerId], ["Jasmine's 401(k)", 0, "p-1"]);
  assert.deepEqual(p.retirement.contributions.map((c) => [c.accountId, c.personId, c.amount, c.period, c.employerMatch]), [[k.id, "p-1", 45, "biweekly", 1170]]);
  // (review UX 8: "is started" claimed more than the app does)
  assert.match(draw().textContent, /Added to your plan: \$45 a paycheck \(3% of pay\), and the employer adds \$1,170 a year/);
});

test("round 8 item 1: no match known: Yes starts the 401(k) and opens the form on it; No saves 'no plan or no match'", async () => {
  const p = worker("Priya", 58000);
  const { draw, all } = await page(p);
  const root = draw();
  assert.match(root.textContent, /Does Priya's job have a retirement plan with a match\?/);
  // the usual match from the guesses' own table (spec D-A4): 4% of pay at 6% in, whole $10 a month: 58,000 x 4% = 193.33 -> $190 x 12
  assert.match(root.textContent, /Most that match add about 4% of pay when you put in 6% \(Vanguard, How America Saves 2026\): about \$2,280 a year for Priya\./);
  assert.doesNotMatch(root.textContent, /50% of what you put in/);
  assert.ok(all(root, "button").some((b) => b.textContent === "Not sure"));
  // (review UX 3 and 8: "Yes: add", and the next card is a start, not the form; see the review's test below)
  all(root, "button").find((b) => /^Yes: add Priya's 401\(k\)/.test(b.textContent)).onClick();
  const k = p.accounts.find((a) => a.type === "401k");
  assert.ok(k && k.balance === 0 && k.ownerId === "p-1");
  assert.equal((p.retirement.contributions ?? []).length, 0, "no amount was typed, so none is saved");
  const q = worker("Priya", 58000);
  const pq = await page(q);
  pq.all(pq.draw(), "button").find((b) => /^No plan or no match/.test(b.textContent)).onClick();
  assert.deepEqual(q.retirement.workPlans, { "p-1": { match: false } });
});

// ---- Round 8 batch 2 review (2026-11-06) ----
/** Jasmine (invented, as the round-8 renter): $39,000 in Ohio, about $3 spare a month after a $50 extra on her Visa card. */
function renter() {
  const p = worker("Jasmine", 39000, { matchTiers: [{ rate: 1, upTo: 0.03 }], paychecks: 26, planYear: 2027 });
  p.expenses.push({ id: "e-food", name: "Food", category: "food", amount: 500, period: "monthly", essential: true }, { id: "e-card", name: "Visa payment", category: "debt", amount: 120, period: "monthly", essential: true },
    { id: "e-other", name: "Other", category: "other", amount: 690, period: "monthly", essential: false });
  p.accounts.push({ id: "a-visa", name: "Visa card", type: "credit", balance: 4000, ownerId: "p-1", history: [] });
  p.debts = [{ id: "d-visa", accountId: "a-visa", rate: 0.249, minPayment: 120, extra: 0 }];
  p.debtPlan = { extra: 50, order: "avalanche", customOrder: [] };
  return p;
}

// UX 2 and money D2: the card says what the match takes from take-home pay before the tap when the month has less, and the
// confirmation gives the month after it; UX 8: the words say it is added to the plan, and that signing up at work starts it
test("round 8 review D2 / UX 2 / UX 8: the cost before the tap, the month after it, and 'added to your plan'", async () => {
  const p = renter();
  const { draw, all } = await page(p);
  const root = draw();
  // (p7-contributions-ask: the first card says what the plan has, "No retirement account in the plan yet", then the one tap)
  assert.match(root.textContent, /No retirement account in the plan yet One tap below adds your 401\(k\) to the plan\./);
  assert.match(root.textContent, /This takes about \$83 a month from take-home pay, and about \$3 is left each month: put the \$50 a month extra on Visa card \(Pay off debts\) toward it instead/);
  all(root, "button").find((b) => /^Start it at 3%/.test(b.textContent)).onClick();
  const after = draw().textContent;
  assert.match(after, /Added to your plan: \$45 a paycheck \(3% of pay\), and the employer adds \$1,170 a year\. To actually start it, sign up at 3% with human resources or your job's benefits site\./);
  assert.match(after, /Each month is now about \$80 short: lower the \$50 extra on debts \(Pay off debts\) or trim spending to make up for it\./);
  assert.doesNotMatch(after, /is started/);
});

// UX 3: a 401(k) on file with nothing going in and the match typed on Work benefits: the same one-tap start, on that 401(k)
test("round 8 review UX 3: a 401(k) on file and a typed match: 'Start it at 3%' on that 401(k), no question", async () => {
  const p = worker("Jasmine", 39000, { matchTiers: [{ rate: 1, upTo: 0.03 }], paychecks: 26, planYear: 2027 });
  p.accounts.push({ id: "a-k", name: "Work 401(k)", type: "401k", balance: 0, ownerId: "p-1", history: [] });
  const { draw, all } = await page(p);
  const root = draw();
  assert.doesNotMatch(root.textContent, /Does Jasmine's job add money/);
  assert.match(root.textContent, /Start what goes into Jasmine's 401\(k\) and get the whole match/);
  all(root, "button").find((b) => /^Start it at 3%/.test(b.textContent)).onClick();
  assert.equal(p.accounts.filter((a) => a.type === "401k").length, 1, "no second 401(k)");
  assert.deepEqual(p.retirement.contributions.map((c) => [c.accountId, c.amount, c.period, c.employerMatch]), [["a-k", 45, "biweekly", 1170]]);
});

// UX 3: after "Yes", the question is not asked again: the 401(k) is added, the job's plan is noted as having a match
// (retirement.workPlans[id].match = true, the field Get started writes), and the next card offers a start at a common match or
// one's own amount, never "That 401(k) is from a job Priya left" about the account just added
test("round 8 review UX 3: after 'Yes: add Priya's 401(k)', a start at a common match or one's own amount, not the question again", async () => {
  const p = worker("Priya", 58000);
  const { draw, all } = await page(p);
  all(draw(), "button").find((b) => /^Yes: add Priya's 401\(k\)/.test(b.textContent)).onClick();
  const k = p.accounts.find((a) => a.type === "401k");
  assert.ok(k && k.balance === 0 && k.ownerId === "p-1");
  assert.deepEqual(p.retirement.workPlans, { "p-1": { match: true } });
  const after = draw();
  const text = after.textContent;
  assert.match(text, /Priya's 401\(k\) is added to the plan \(at \$0, on Net worth\)\./);
  assert.doesNotMatch(text, /Does Priya's job add money|from a job Priya left/);
  assert.match(text, /How much goes into Priya's 401\(k\)\?/);
  all(after, "button").find((b) => /^Type my own amount/.test(b.textContent)).onClick();
  const form = all(draw(), "form")[0];
  assert.ok(form, "the form is open");
  assert.deepEqual([form.values.accountId, form.values.personId, form.values.period, form.values.amount], [k.id, "p-1", "biweekly", 133.85]);
  all(draw(), "button").find((b) => /^Start it at 6%/.test(b.textContent)).onClick();
  assert.deepEqual(p.retirement.contributions.map((c) => [c.accountId, c.amount, c.period, c.employerMatch]), [[k.id, 133.85, "biweekly", 0]]);
  assert.match(draw().textContent, /Added to your plan: \$134 a paycheck \(6% of pay\)\. Type what the employer adds on it below once you know it\./);
});

test("HSA R1 (follow-up 2026-11-07): the Contributions page reads the Medicare-aware picture, so a widow on Medicare sees a limit of 0 and the reason", async () => {
  const { widowPlan } = await import("../../../qa/fixtures/widow-plan.mjs");
  const { migrate } = await import("../../../core/schema/migrate.js");
  const p = migrate(widowPlan());
  const ruth = p.household.people[0];
  p.accounts.push({ id: "hsa-w", name: "Ruth's HSA", type: "hsa", balance: 3000, ownerId: ruth.id });
  p.retirement.contributions = [...(p.retirement.contributions ?? []), { id: "c-hsa", accountId: "hsa-w", personId: ruth.id, period: "annual", amount: 4400, employerMatch: 0 }];
  const d = compute(p, { today: "2026-11-06" });
  const row = d.byPerson[0].limits.find((l) => l.kind === "hsa");
  // Ruth is 74 and gets Social Security: on Medicare all year, so the limit is 0 (IRC 223(b)(7); Pub. 969), not 5,400 (4,400 + 1,000 from 55)
  assert.equal(row.limit, 0); assert.equal(row.used, 4400); assert.equal(row.over, 4400);
  assert.equal(d.hsa.household.limit, 0);
  assert.ok(d.warnings.some((w) => /Ruth: on Medicare all year, and once you are on Medicare you cannot add to an HSA\. 4,400 goes in, this year's limit is 0\./.test(w)), JSON.stringify(d.warnings));
  assert.ok(!d.warnings.some((w) => /over the 2026 limit of 5,400/.test(w)));
  // someone not on Medicare keeps the plain limit and the plain warning
  const young = migrate(widowPlan());
  young.household.people[0].birthDate = "1990-05-05";
  young.accounts.push({ id: "hsa-y", name: "HSA", type: "hsa", balance: 100, ownerId: young.household.people[0].id });
  young.retirement.contributions = [{ id: "c-y", accountId: "hsa-y", personId: young.household.people[0].id, period: "annual", amount: 4400, employerMatch: 0 }];
  const y = compute(young, { today: "2026-11-06" });
  assert.equal(y.byPerson[0].limits.find((l) => l.kind === "hsa").limit, 4400); assert.equal(y.warnings.length, 0);
});

// stress test 2026-11-11: CF-8 (each row says it opens to edit) and R-A10 (a slip of extra digits is refused, not saved)
test("stress test: rows say Edit, and $99,999,999 a month is refused with the reason", async () => {
  const { renderPage } = await import("../../../qa/fixtures/fake-dom.mjs");
  const url = new URL("./view.js", import.meta.url).href;
  const plan = retirementPlan();
  const r = await renderPage(url, plan, "2026-11-11");
  const rows = r.root.querySelectorAll(".page-list").flatMap((l) => l.children);
  assert.ok(rows.length >= 1 && rows.every((li) => /Edit ›/.test(li.textContent)), rows.map((li) => li.textContent).join(" | "));
  r.root.querySelectorAll("button").find((b) => /Add another contribution/.test(b.textContent))?.click();
  const f = r.root.querySelector("form");
  f.reset = () => {};   // (the fake form has no reset; the page empties it after an add)
  f.querySelector('[name="amount"]').value = "99999999";
  f.dispatch("submit");
  assert.equal(r.saved.length, 0, "nothing saved");
  assert.ok(/more than anyone can put into these accounts\. Check for an extra digit/.test(r.text()), r.text().slice(-600));
  // an ordinary amount still goes in
  f.querySelector('[name="amount"]').value = "500";
  f.dispatch("submit");
  assert.equal(r.saved.length, 1);
});

// ---- Spec L3 (owner's request 2026-11-11): the links from "What this rests on" land on the box that holds the figure, the match
// check asks about a match nobody was asked about, and the notice after a save says what it did to the retirement answer. The
// households are the invented phone-built ones (qa/fixtures/phone-households.mjs).
const L3_DAY = "2026-11-11";
async function l3Page(plan, route = { rest: [], query: {} }) {
  const { renderPage, FakeElement } = await import("../../../qa/fixtures/fake-dom.mjs");
  const { compute: nba } = await import("../../overview/next-best-action/compute.js");
  const focused = [];
  const was = FakeElement.prototype.focus;
  FakeElement.prototype.focus = function () { focused.push(this.getAttribute("name")); };
  try {
    const r = await renderPage(new URL("./view.js", import.meta.url).href, plan, L3_DAY, { computeOf: { "overview/next-best-action": nba }, route });
    return { ...r, focused, form: () => r.root.querySelector("form"), button: (re) => r.root.querySelectorAll("button").find((b) => re.test(b.textContent)) };
  } finally { FakeElement.prototype.focus = was; }
}
const at = (query) => ({ rest: [], query });
async function leverOf(plan, key) {
  const { leverRows } = await import("../levers.js");
  const { migrate } = await import("../../../core/schema/migrate.js");
  const lv = leverRows(migrate(structuredClone(plan)), { today: L3_DAY });
  return [...lv.shown, ...lv.folded, ...lv.hidden].find((x) => x.key === key);
}

test("L3: ?add=<pid> on Casey's $0 401(k) row opens it as it is, with the change the card tried one tap away; the chip and Save give the card's answer (said = done), the match kept as our guess", async () => {
  // (review 2026-11-12, P2: the form opened typed in with our usual 6.6% and our usual $2,880 match, and one tap on Save stored
  // both as Casey's own; M5: the match the card counted is said with the change and kept as our guess when left blank)
  const { casey } = await import("../../../qa/fixtures/phone-households.mjs");
  const { answerOf } = await import("../levers.js");
  const { isGuess } = await import("../../../core/estimate/index.js");
  const r = await l3Page(casey(), at({ add: "setup-self" }));
  const f = r.form();
  assert.ok(f, "the form is open");
  assert.match(r.text(), /Edit: /);
  const amount = f.querySelector('[name="amount"]'), match = f.querySelector('[name="employerMatch"]');
  assert.equal(amount.value, "", "nothing of ours is typed in");
  assert.equal(amount.getAttribute("placeholder"), "396", "the amount the card tried is grey");
  assert.equal(match.value, "");
  assert.equal(match.getAttribute("placeholder"), "2880");
  assert.match(r.text(), /The change we tried on your retirement answer was 6\.6% of pay \(\$396 a month\), the usual for pay like Casey's, and the usual match at that, about \$2,880 a year, our guess until you type the real one\. Type what really goes in each time \(a pay stub shows it\), or tap the button under the box to use that amount\./);
  assert.match(r.text(), /Does Casey's job add money \(a match\)\? Most that match add about \$2,880 a year at this much\. Type the real figure, or 0 if it adds nothing; left blank, the usual match stays in as our guess\./);
  assert.deepEqual(r.focused, ["amount"], "the amount box has the focus");
  f.reset = () => {};
  // Save with nothing typed: said, nothing saved
  f.dispatch("submit");
  assert.equal(r.saved.length, 0);
  assert.match(r.text(), /Type what goes in each time, like 396, or tap the button under the box to use that\./);
  // the chip puts the tried amount in; Save with the match left blank
  const chip = r.button(/^Use the usual 6\.6% \(\$396 a month\)$/);
  assert.ok(chip && /chip/.test(chip.className), "one chip under the box");
  chip.click();
  assert.equal(amount.value, "396");
  f.dispatch("submit");
  assert.equal(r.saved.length, 1);
  const saved = r.saved[0].retirement.contributions.find((c) => c.id === "setup-contrib-setup-self");
  assert.deepEqual([saved.amount, saved.period, saved.employerMatch], [396, "monthly", 2880]);
  assert.equal(isGuess(r.saved[0], "retirement.contributions[setup-contrib-setup-self].employerMatch"), true, "the match is still our guess");
  const row = await leverOf(casey(), "work-saving:setup-self");
  assert.match(row.effects[0], /^6\.6% of pay plus the usual match: runs out at 88\.$/);
  assert.deepEqual(answerOf(r.saved[0], { today: L3_DAY }), row.outs[0], "the save gives the answer the card said");
  const after = await l3Page(r.saved[0]);
  assert.match(after.text(), /Contribution saved\. The employer's \$2,880 a year is our guess until you type the real figure\. Your retirement answer: now runs out at 88 \(was 67\)\./);
  assert.match(after.text(), /Casey · \$396 every month \(our guess\)|Casey · \$396 every month · employer adds \$2,880 a year \(our guess\)/);
  // a 0 typed for the match on the form that asked is the answer "no match at this job" (P8): not asked again at once
  const z = await l3Page(casey(), at({ add: "setup-self" }));
  z.form().reset = () => {};
  z.button(/^Use the usual/).click();
  z.form().querySelector('[name="employerMatch"]').value = "0";
  z.form().dispatch("submit");
  assert.equal(z.saved.length, 1);
  assert.equal(z.saved[0].retirement.workPlans["setup-self"].match, false);
  assert.equal(z.saved[0].retirement.contributions.find((c) => c.id === "setup-contrib-setup-self").employerMatch, 0);
  const zt = (await l3Page(z.saved[0])).text();
  assert.match(zt, /Noted: no match at Casey's job\./);
  assert.doesNotMatch(zt, /Is that right\?/);
});

test("L3: ?match=<rowId> opens Jamie's row on the match box with the usual match; typing it gives the card's answer", async () => {
  const { jamie } = await import("../../../qa/fixtures/phone-households.mjs");
  const { answerOf } = await import("../levers.js");
  const r = await l3Page(jamie(), at({ match: "setup-contrib-setup-self" }));
  const f = r.form();
  assert.ok(f, "the form is open");
  assert.deepEqual(r.focused, ["employerMatch"]);
  assert.match(r.text(), /Most employers that match add about 4% of pay when you put in 6% \(Vanguard, How America Saves 2026\): about \$2,040 a year for Jamie at what goes in now\. Type the real figure from Jamie's benefits site or a pay stub, or 0 if Jamie's job adds nothing\./);
  assert.equal(f.querySelector('[name="amount"]').value, "250", "Jamie's own figure is left as it is");
  f.reset = () => {};
  f.querySelector('[name="employerMatch"]').value = "2040";
  f.dispatch("submit");
  assert.equal(r.saved.length, 1);
  const row = await leverOf(jamie(), "match:setup-contrib-setup-self");
  assert.match(row.effects[0], /about \$2,040 a year\): runs out at 74\.$/);
  assert.deepEqual(answerOf(r.saved[0], { today: L3_DAY }), row.outs[0]);
  const back = (await l3Page(r.saved[0])).text();
  assert.match(back, /Contribution saved\. Your retirement answer: now runs out at 74 \(was 70\)\./);
  // a match saved takes back the answer "no match at this job" in the same save (review 2026-11-12, P9: "No match at Jamie's
  // job" stood over "employer adds $2,040 a year")
  assert.equal(jamie().retirement.workPlans["setup-self"].match, false);
  assert.equal(r.saved[0].retirement.workPlans["setup-self"].match, undefined);
  assert.doesNotMatch(back, /No match at Jamie's job/);
});

test("L3: ?add=<pid> on a row with the person's own figure leaves it and names the change tried, in the row's own period", async () => {
  const { jamie } = await import("../../../qa/fixtures/phone-households.mjs");
  const r = await l3Page(jamie(), at({ add: "setup-self" }));
  assert.equal(r.form().querySelector('[name="amount"]').value, "250");
  assert.match(r.text(), /The change we tried on your retirement answer was 1% of pay more: \$303 a month instead of \$250\. Type what really goes in each time \(a pay stub shows it\), or tap the button under the box to use that amount\./);
  assert.ok(r.button(/^Use 1% more \(\$303 a month\)$/), "the change tried, one tap away");
  assert.deepEqual(r.focused, ["amount"]);
  // the same row every two weeks: the change is said per paycheck ($303.33 a month x 12 / 26 = $140)
  const p = jamie();
  const c = p.retirement.contributions.find((x) => x.id === "setup-contrib-setup-self");
  c.amount = Math.round(250 * 12 / 26 * 100) / 100; c.period = "biweekly";
  assert.match((await l3Page(p, at({ add: "setup-self" }))).text(), /1% of pay more: \$140 every two weeks instead of \$115\./);
});

test("L3: a link lands once per arrival; a drawing after a save on the same route is not brought back", async () => {
  const { jamie } = await import("../../../qa/fixtures/phone-households.mjs");
  const route = at({ match: "setup-contrib-setup-self" });
  assert.ok((await l3Page(jamie(), route)).form());
  const again = await l3Page(jamie(), route);
  assert.equal(again.form(), null, "the form is folded again");
  assert.deepEqual(again.focused, []);
  // a link to someone or something not in the plan lands nowhere and breaks nothing
  for (const q of [{ add: "nobody" }, { match: "no-such-row" }]) { const x = await l3Page(jamie(), at(q)); assert.equal(x.form(), null); assert.deepEqual(x.focused, []); }
});

test("L3: the match check: own money in, no match on file, never asked: 'No match on file. Is that right?' with three answers", async () => {
  const { jamie, robin } = await import("../../../qa/fixtures/phone-households.mjs");
  const asked = () => { const p = jamie(); delete p.retirement.workPlans["setup-self"].match; return p; };
  const r = await l3Page(asked());
  assert.match(r.text(), /No match on file\. Is that right\? Jamie's plan at work gets \$250 a month of Jamie's own money and nothing from the employer in this plan\. Most employers that match add about 4% of pay when you put in 6% \(Vanguard, How America Saves 2026\): about \$2,040 a year for Jamie at what goes in now\./);
  const yes = r.button(/^That's right$/);
  assert.ok(yes && !/secondary/.test(yes.className), "That's right is the filled answer");
  assert.ok(/secondary/.test(r.button(/^It matches$/).className) && /secondary/.test(r.button(/^Not sure$/).className));
  yes.click();
  assert.equal(r.saved[0].retirement.workPlans["setup-self"].match, false);
  assert.match((await l3Page(r.saved[0])).text(), /Noted: no match at Jamie's job\./);
  // It matches: answered in the card, one box with its own Save; nothing above it moves and the edit form stays shut (review
  // 2026-11-12, P5 and B4: the whole form opened 1,381 px down and its Cancel landed under the thumb)
  const m = await l3Page(asked());
  const before = m.root.querySelectorAll("form").length;
  m.button(/^It matches$/).click();
  m.button(/^It matches$/).click();   // a second tap only puts the cursor back in the box
  assert.equal(m.root.querySelectorAll("form").length, before + 1, "one box, in the card");
  assert.match(m.text(), /Employer adds, a year .* Save the match Cancel/);
  assert.ok(/secondary/.test(m.button(/^That's right$/).className), "the box's Save is the card's one filled button");
  const box = m.root.querySelector('[name="employerMatch"]');
  box.value = "2040";
  box.closest("form").reset = () => {};
  box.closest("form").dispatch("submit");
  assert.equal(m.saved.length, 1);
  assert.equal(m.saved[0].retirement.contributions.find((c) => c.id === "setup-contrib-setup-self").employerMatch, 2040);
  assert.equal(m.saved[0].retirement.workPlans["setup-self"].match, undefined);
  assert.match((await l3Page(m.saved[0])).text(), /Saved: Jamie's employer adds \$2,040 a year\./);
  // Not sure: where to look, and what the plan counts meanwhile
  const n = await l3Page(asked());
  assert.doesNotMatch(n.text(), /employer match" or "company contribution"/);
  n.button(/^Not sure$/).click();
  assert.match(n.text(), /Ask human resources, or look on Jamie's job's benefits site or a pay stub for "employer match" or "company contribution"\. Until it is answered, the plan counts no match\./);
  // not asked again: said "no match" (Jamie as built), or a match that is our guess (Robin)
  assert.doesNotMatch((await l3Page(jamie())).text(), /Is that right\?/);
  assert.doesNotMatch((await l3Page(robin())).text(), /Is that right\?/);
});

// ---- C11 (the smart guesses' last step, 2026-11-15): a new row's empty match box. Into a plan at work, once what goes in is
// typed, it shows our usual match in gray, and left empty it is saved as our guess, worked out again from the row's own amount.
const C11 = "2026-11-15";
const { rowMatch, atWork, estimators: CT_EST, MATCH_TABLE, ROW_MATCH_ON } = await import("./compute.js");
const { usualMatchAt } = await import("../levers.js");
const est11 = await import("../../../core/estimate/index.js");
const { TABLES: GUESS_TABLES } = await import("../../overview/guesses/compute.js");
const { familyPlan: fam11 } = await import("../../../qa/fixtures/family-plan.mjs");
const { migrate: migrate11 } = await import("../../../core/schema/migrate.js");
const ui11 = await import("../../../core/ui/dom.js");
const fmt11 = await import("../../../core/format.js");
const { FakeElement, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
const KEY11 = "retirement/contributions:match";
const guess11 = (p, k, o = {}) => est11.estimate(p, k, { estimators: CT_EST, tables: GUESS_TABLES, today: C11, ...o });
/** Ana and Bo (invented) with a 401(k) of Bo's at a new job and nothing going in yet. */
const withBo401 = () => { const p = migrate11(fam11(C11)); p.accounts.push({ id: "a-bo401", type: "401k", name: "Bo's 401(k)", ownerId: "p-bo", balance: 0, history: [] }); return p; };
const addRow = (p, row) => { p.retirement.contributions.push({ id: "r-new", accountId: "a-bo401", personId: "p-bo", amount: 300, period: "monthly", employerMatch: 0, ...row }); return p; };

test("C11 rowMatch: the usual match at what the person puts in at work, as levers usualMatchAt works it", () => {
  for (const [amount, period] of [[300, "monthly"], [500, "monthly"], [120, "biweekly"], [50, "monthly"], [2500, "monthly"]]) {
    const p = addRow(withBo401(), { amount, period });
    const r = rowMatch(p, "r-new", C11);
    const yearly = (period === "biweekly" ? 26 : 12) * amount;
    assert.equal(r.value, usualMatchAt(p, "p-bo", C11, yearly), `${amount} ${period}`);
    assert.equal(r.why, "most work plans add about 4% of pay when you put in 6%");
  }
  // Bo's $62,400: 300 a month is 5.77% of pay, short of the 6% the whole match needs: 4% x 5.77/6 x 62,400 = 2,400 ($200 a month)
  assert.equal(rowMatch(addRow(withBo401(), {}), "r-new", C11).value, 2400);
  // a formula typed on Work benefits: that formula (100% of the first 3%: 3% of 62,400 = 1,872 -> $160 a month)
  const t = addRow(withBo401(), {}); t.whatIfs = { ...(t.whatIfs ?? {}), benefits: { "p-bo": { matchTiers: [{ rate: 1, upTo: 0.03 }] } } };
  assert.deepEqual(rowMatch(t, "r-new", C11), { value: 1920, why: "the match formula you typed on Work benefits", tiers: true });
});

test("C11 rowMatch: no guess while another row at the job holds the match, after 'no match', into an IRA, with no pay", () => {
  const p = addRow(withBo401(), {});
  // Ana's own second row: her first row already has the employer's 3,050
  p.retirement.contributions.push({ id: "r-ana2", accountId: "a-401", personId: "p-ana", amount: 100, period: "monthly", employerMatch: 0 });
  assert.deepEqual(rowMatch(p, "r-ana2", C11), { value: 0, why: "the employer's match is on your other row at this job" });
  const no = addRow(withBo401(), {}); no.retirement.workPlans = { "p-bo": { match: false } };
  assert.deepEqual(rowMatch(no, "r-new", C11), { value: 0, why: "you said there is no match at this job" });
  const none = addRow(withBo401(), {}); none.whatIfs = { ...(none.whatIfs ?? {}), benefits: { "p-bo": { matchTiers: [] } } };
  assert.equal(rowMatch(none, "r-new", C11).value, 0);
  const ira = addRow(withBo401(), { accountId: "a-roth" });
  assert.equal(rowMatch(ira, "r-new", C11).value, 0, "a Roth IRA is not a plan at work");
  assert.equal(atWork(ira.accounts.find((a) => a.id === "a-roth")), false);
  const old = addRow(withBo401(), { accountId: "a-bk401" });
  assert.equal(rowMatch(old, "r-new", C11).value, 0, "an old job's 401(k)");
  const jobless = addRow(withBo401(), {}); jobless.income = jobless.income.filter((x) => x.personId !== "p-bo");
  assert.deepEqual(rowMatch(jobless, "r-new", C11), { value: 0, why: "no pay from a job now, so the employer adds nothing" });
  assert.equal(rowMatch(p, "no-such-row", C11), null);
  // before it is ours, a $0 is no guess at all (no gray figure); once ours, it goes to $0
  const path = "retirement.contributions[r-new].employerMatch";
  assert.equal(guess11(no, KEY11, { path }), null);
  est11.markGuess(no, path, { key: KEY11, value: 2400, unit: "year", dataAsOf: "2026-11-02" }, C11);
  assert.equal(guess11(no, KEY11, { path }).value, 0);
});

test("C11 the estimator: the Vanguard table, or the plan's own formula; settle follows the row's own amount", () => {
  const p = addRow(withBo401(), {});
  const path = "retirement.contributions[r-new].employerMatch";
  const e = guess11(p, KEY11, { path });
  assert.deepEqual([e.value, e.unit, e.weight, e.basis, e.tables], [2400, "year", "big", "population", [MATCH_TABLE]]);
  assert.equal(e.dataAsOf, GUESS_TABLES[MATCH_TABLE].readOn);
  const t = addRow(withBo401(), {}); t.whatIfs = { ...(t.whatIfs ?? {}), benefits: { "p-bo": { matchTiers: [{ rate: 1, upTo: 0.03 }] } } };
  const et = guess11(t, KEY11, { path });
  assert.deepEqual([et.basis, et.tables, et.dataAsOf], ["yours", [], ROW_MATCH_ON]);
  assert.deepEqual(est11.checkEstimators(CT_EST), []);
  // the guess written, then Bo puts in $500 a month: settle works it out from this row (the contrib.match guess, read from Get
  // started's row or the usual deferral, would not: a second $100 row of Ana's went to $4,080 under it)
  p.retirement.contributions.find((c) => c.id === "r-new").employerMatch = 2400;
  est11.markGuess(p, path, e, C11);
  assert.deepEqual(est11.settle(p, { estimators: CT_EST, tables: GUESS_TABLES, today: C11 }), { changed: [], dropped: [] });
  p.retirement.contributions.find((c) => c.id === "r-new").amount = 500;
  const s = est11.settle(p, { estimators: CT_EST, tables: GUESS_TABLES, today: C11 });
  assert.deepEqual(s.changed, [{ path, k: KEY11, from: 2400, to: usualMatchAt(p, "p-bo", C11, 6000) }]);
  // a match the person types ends the guess
  p.retirement.contributions.find((c) => c.id === "r-new").employerMatch = 1800;
  assert.deepEqual(est11.settle(p, { estimators: CT_EST, tables: GUESS_TABLES, today: C11 }).dropped, [{ path, k: KEY11, why: "typed" }]);
});

/** The page drawn with the real form kit (FakeElement) and the shell's ctx.guess; store.update keeps each draft. */
async function draw11(plan) {
  const { render } = await import("./view.js");
  const saved = [];
  const root = new FakeElement("main");
  const ctx = { ui: ui11, fmt: { ...fmt11, today: () => C11 }, plan, route: { rest: [], query: {} }, store: { get: () => plan, update: (fn) => { const d = structuredClone(plan); fn(d); saved.push(d); } },
    computeOf: () => null, computeRemote: async () => null, guess: (k, o = {}) => { const { plan: on, ...rest } = o; return guess11(on ?? plan, k, rest); } };
  render(root, ctx);
  await new Promise((r) => setTimeout(r, 0));
  return { root, saved };
}
// (the add form empties itself after a save, `resetAfter`: the stand-in form has no reset of its own)
const openAdd = (root) => { const b = root.all().find((x) => x.tagName === "BUTTON" && /^\+ Add another contribution/.test(textOf(x))); b.dispatch("click"); const f = root.all().filter((x) => x.tagName === "FORM").at(-1); f.reset = () => {}; return f; };
const boxOf = (form, name) => form.querySelector(`[name="${name}"]`);
const helpOf = (form, name) => textOf(boxOf(form, name).closest("label").querySelector(".help"));

test("C11 the add form: the gray match follows what goes in; left empty it is saved as our guess, said in green", async () => {
  const p = withBo401();
  const r = await draw11(p);
  const form = openAdd(r.root);
  boxOf(form, "accountId").value = "a-bo401"; boxOf(form, "accountId").dispatch("change");
  boxOf(form, "personId").value = "p-bo"; boxOf(form, "personId").dispatch("change");
  // nothing typed yet: no gray figure, and the help says an empty box is our guess
  assert.equal(boxOf(form, "employerMatch").getAttribute("placeholder") ?? "", "");
  assert.equal(helpOf(form, "employerMatch"), "the match or profit sharing, per year; blank uses our guess");
  boxOf(form, "amount").value = "300"; boxOf(form, "amount").dispatch("change");
  assert.equal(boxOf(form, "employerMatch").getAttribute("placeholder"), "2,400");
  assert.equal(helpOf(form, "employerMatch"), "Our guess: most work plans add about 4% of pay when you put in 6%. Type 0 if you have none.");
  assert.equal(boxOf(form, "employerMatch").dataset?.guess, undefined, "a placeholder, as the page's other rows of ours");
  // "6%" of Bo's pay: $312 a month, the whole match: 4% of 62,400 = 2,496 -> $210 a month
  boxOf(form, "amount").value = "6%"; boxOf(form, "amount").dispatch("change");
  assert.equal(boxOf(form, "employerMatch").getAttribute("placeholder"), "2,520");
  boxOf(form, "amount").value = "300"; boxOf(form, "amount").dispatch("change");
  form.dispatch("submit");
  const d = r.saved.at(-1);
  const row = d.retirement.contributions.at(-1);
  assert.deepEqual([row.accountId, row.personId, row.amount, row.period, row.employerMatch], ["a-bo401", "p-bo", 300, "monthly", 2400]);
  const entry = d.guesses[`retirement.contributions[${row.id}].employerMatch`];
  assert.deepEqual([entry.k, entry.v, entry.u], [KEY11, 2400, "year"]);
  const again = await draw11(d);
  // the green line names the guess, then the new answer (R7)
  assert.ok(again.root.querySelectorAll(".notice").some((n) => textOf(n).startsWith("Contribution added. The employer's $2,400 a year is our guess until you type the real figure. Your retirement answer: ")));
  assert.match(textOf(again.root), /employer adds \$2,400 a year \(our guess\)/);
});

test("C11 the add form: a typed match is the person's; an IRA or a job whose match is on another row gets no gray figure", async () => {
  // typed: saved as typed, no entry (0 included)
  for (const typed of ["1800", "0"]) {
    const r = await draw11(withBo401());
    const form = openAdd(r.root);
    boxOf(form, "accountId").value = "a-bo401"; boxOf(form, "personId").value = "p-bo";
    boxOf(form, "amount").value = "300"; boxOf(form, "amount").dispatch("change");
    boxOf(form, "employerMatch").value = typed;
    form.dispatch("submit");
    const d = r.saved.at(-1);
    assert.equal(d.retirement.contributions.at(-1).employerMatch, Number(typed));
    assert.equal(d.guesses, undefined, typed);
  }
  // into Bo's Roth IRA: the help is the old one and nothing gray; saved empty, no match
  const r2 = await draw11(withBo401());
  const f2 = openAdd(r2.root);
  boxOf(f2, "accountId").value = "a-roth"; boxOf(f2, "accountId").dispatch("change");
  boxOf(f2, "personId").value = "p-bo"; boxOf(f2, "amount").value = "300"; boxOf(f2, "amount").dispatch("change");
  assert.equal(boxOf(f2, "employerMatch").getAttribute("placeholder") ?? "", "");
  assert.equal(helpOf(f2, "employerMatch"), "the match or profit sharing, per year; leave blank for none");
  f2.dispatch("submit");
  assert.equal(r2.saved.at(-1).retirement.contributions.at(-1).employerMatch, 0);
  assert.equal(r2.saved.at(-1).guesses, undefined);
  // a second row of Ana's into her 401(k), whose first row has the match: no gray, saved empty is no match
  const r3 = await draw11(withBo401());
  const f3 = openAdd(r3.root);
  boxOf(f3, "accountId").value = "a-401"; boxOf(f3, "personId").value = "p-ana"; boxOf(f3, "amount").value = "100"; boxOf(f3, "amount").dispatch("change");
  assert.equal(boxOf(f3, "employerMatch").getAttribute("placeholder") ?? "", "");
  f3.dispatch("submit");
  assert.equal(r3.saved.at(-1).retirement.contributions.at(-1).employerMatch, 0);
  assert.equal(r3.saved.at(-1).guesses, undefined);
});

test("C11 the add form's help says as many words as before, so the empty list's first view is as long", async () => {
  const { FRESH_HELP } = await import("./view.js");
  const words = (t) => t.split(/\s+/).filter(Boolean).length;
  assert.equal(words(FRESH_HELP), words("the match or profit sharing, per year; leave blank for none"));
});

test("C11 r1 F1: a new row's match guess that went to $0 comes back when the reason ends (one date for every result)", () => {
  const path = "retirement.contributions[r-new].employerMatch";
  const settle = (p) => est11.settle(p, { estimators: CT_EST, tables: GUESS_TABLES, today: C11 });
  const matchOf = (p) => p.retirement.contributions.find((c) => c.id === "r-new").employerMatch;
  // the usual match, the $0 and the typed formula carry the table's own date, so settle's "never put older figures back" holds none back
  assert.equal(ROW_MATCH_ON, GUESS_TABLES[MATCH_TABLE].readOn);
  const start = () => { const p = addRow(withBo401(), {}); const e = guess11(p, KEY11, { path }); p.retirement.contributions.find((c) => c.id === "r-new").employerMatch = e.value; est11.markGuess(p, path, e, C11); return p; };
  // another row of Bo's at the same job with a typed match: ours goes to $0; that row's match taken off: ours comes back
  const p = start();
  assert.equal(matchOf(p), 2400);
  p.retirement.contributions.push({ id: "r-bo2", accountId: "a-bo401", personId: "p-bo", amount: 100, period: "monthly", employerMatch: 1000 });
  assert.deepEqual(settle(p).changed.map((c) => c.to), [0]);
  assert.equal(matchOf(p), 0);
  p.retirement.contributions.find((c) => c.id === "r-bo2").employerMatch = 0;
  const back = settle(p);
  assert.deepEqual(back.changed.map((c) => [c.from, c.to]), [[0, rowMatch(p, "r-new", C11).value]]);
  assert.ok(matchOf(p) > 0 && est11.isGuess(p, path), "the usual match again, still our guess");
  // "no match at this job" said, then taken back
  const q = start();
  q.retirement.workPlans = { ...(q.retirement.workPlans ?? {}), "p-bo": { match: false } };
  assert.deepEqual(settle(q).changed.map((c) => c.to), [0]);
  delete q.retirement.workPlans["p-bo"];
  assert.deepEqual(settle(q).changed.map((c) => c.to), [2400]);
  // a formula typed on Work benefits (100% of the first 3%: $1,920), then taken off: the usual $2,400 again
  const t = start();
  t.whatIfs = { ...(t.whatIfs ?? {}), benefits: { "p-bo": { matchTiers: [{ rate: 1, upTo: 0.03 }] } } };
  assert.deepEqual(settle(t).changed.map((c) => c.to), [1920]);
  delete t.whatIfs.benefits["p-bo"];
  assert.deepEqual(settle(t).changed.map((c) => c.to), [2400]);
});

test("C11 r1 P1: 'blank uses our guess' only where a guess will come; else the old 'leave blank for none'", async () => {
  const OLD = "the match or profit sharing, per year; leave blank for none";
  const NEW = "the match or profit sharing, per year; blank uses our guess";
  // a second row into Ana's 401(k), whose first row holds the match: no guess before or after the amount
  const r = await draw11(withBo401());
  const f = openAdd(r.root);
  boxOf(f, "accountId").value = "a-401"; boxOf(f, "accountId").dispatch("change");
  boxOf(f, "personId").value = "p-ana"; boxOf(f, "personId").dispatch("change");
  assert.equal(helpOf(f, "employerMatch"), OLD);
  boxOf(f, "amount").value = "300"; boxOf(f, "amount").dispatch("change");
  assert.equal(boxOf(f, "employerMatch").getAttribute("placeholder") ?? "", "");
  assert.equal(helpOf(f, "employerMatch"), OLD);
  // Bo with no pay from a job: his new 401(k) gets no guess, so no promise of one
  const jobless = withBo401(); jobless.income = jobless.income.filter((x) => x.personId !== "p-bo");
  const r2 = await draw11(jobless);
  const f2 = openAdd(r2.root);
  boxOf(f2, "accountId").value = "a-bo401"; boxOf(f2, "accountId").dispatch("change");
  boxOf(f2, "personId").value = "p-bo"; boxOf(f2, "personId").dispatch("change");
  assert.equal(helpOf(f2, "employerMatch"), OLD);
  boxOf(f2, "amount").value = "300"; boxOf(f2, "amount").dispatch("change");
  assert.equal(helpOf(f2, "employerMatch"), OLD);
  f2.dispatch("submit");
  assert.equal(r2.saved.at(-1).retirement.contributions.at(-1).employerMatch, 0);
  assert.equal(r2.saved.at(-1).guesses, undefined);
  // Bo with pay: the promise before the amount, the gray figure after it, and with 0 going in an empty box is none
  const r3 = await draw11(withBo401());
  const f3 = openAdd(r3.root);
  boxOf(f3, "accountId").value = "a-bo401"; boxOf(f3, "accountId").dispatch("change");
  boxOf(f3, "personId").value = "p-bo"; boxOf(f3, "personId").dispatch("change");
  assert.equal(helpOf(f3, "employerMatch"), NEW);
  boxOf(f3, "amount").value = "0"; boxOf(f3, "amount").dispatch("change");
  assert.equal(helpOf(f3, "employerMatch"), OLD);
  boxOf(f3, "amount").value = ""; boxOf(f3, "amount").dispatch("change");
  assert.equal(helpOf(f3, "employerMatch"), NEW);
});
