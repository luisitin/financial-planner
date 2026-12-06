// modules/retirement/pensions/compute.js -- PURE. Each pension as what it is worth: the monthly amount and
// what inflation does to it without cost-of-living raises, its expected value over the lifetime it is
// likely to pay for (the survival curve from How long to plan for), the lump sum against the monthly
// payments (the return the pension pays like, and how long you must live for it to pay more), and the
// survivor option against the single-life one, weighted by both of your chances of living each year.
import { survival } from "../longevity/compute.js";
import { rateFor } from "../../../core/math/finance.js";
import { ageOn } from "../../../core/math/dates.js";
// the projection's own rule for when an Income page pension and one typed here are the same pension (read, never repeated here)
import { incomePensions } from "../projection/compute.js";
import { nameIn } from "../../../core/words.js";

/** The oldest age the sums run to. */
export const TO_AGE = 115;

/** The yearly payments of a pension from its start, in today's dollars: level with a cost-of-living raise, worth less each year without one (fixed in dollars from today, like the projection treats it). */
export function realPayment(monthly, cola, inflation, yearsFromNow) { return monthly * 12 * (cola ? 1 : Math.pow(1 + inflation, -yearsFromNow)); }

/** Expected value at the start of a stream paid while someone is alive: sum over years of payment x the chance of being alive (given alive at the start) / (1 + r)^t. */
export function expectedValue({ payments, alive, rate }) {
  let v = 0;
  for (let t = 0; t < payments.length; t++) v += payments[t] * alive[t] / Math.pow(1 + rate, t);
  return v;
}

/** The rate at which a lump sum equals the expected payments (payments at the start of each year), by bisection in (-50%, 100%): Infinity when the payments are worth more even at 100% (a small lump sum), -Infinity when the lump sum is worth more even at -50%. */
export function impliedRate(lump, payments, alive) {
  const f = (r) => expectedValue({ payments, alive, rate: r }) - lump;
  let lo = -0.5, hi = 1;
  if (f(hi) > 0) return Infinity;
  if (f(lo) < 0) return -Infinity;
  for (let k = 0; k < 200 && hi - lo > 1e-10; k++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/**
 * compute(plan, { today }) -> {
 *   items: [{ id, name, personId, personName, monthly, startAge, cola, ageNow, startYear, endAge,
 *     atEightyFive (the monthly at 85 in today's dollars), lifetime (expected value at the start, today's dollars, discounted at the real bond return),
 *     lump: { amount, rate (the nominal return the pension pays like), breakevenAge (when the payments, undiscounted, pass the lump), verdict } | null,
 *     survivor: { monthly (the joint option), share, partnerName, single (expected value of the single-life option), joint, better: "joint"|"single"|"close", survivorMonthly } | null }],
 *   fromIncome: [{ name, monthly }] (pensions on the Income page, counted by the plan, edited there), realRate, nominalRate, totalMonthly,
 *   offers, twice (see incomeCount); each item also has standsFor: [{ name, monthly }] (the Income page pensions it stands in for)
 * }
 */
export function compute(plan, params = {}) {
  const today = params.today ?? null;
  const year = today ? Number(String(today).slice(0, 4)) : 2026;
  const a = plan.assumptions ?? {};
  const inflation = Number(a.inflation ?? 0.03), nominalRate = Number(a.returnBonds ?? 0.04);
  const realRate = (1 + nominalRate) / (1 + inflation) - 1;
  const people = plan.household?.people ?? [];
  const lg = plan.retirement?.longevity ?? {};
  const opts = (id) => ({ sex: lg[id]?.sex ?? "", health: lg[id]?.health ?? "average" });
  const ageOf = (p) => (p?.birthDate && today ? ageOn(p.birthDate, today) : null);
  const items = (plan.retirement?.pensions ?? []).map((x) => {
    const person = people.find((p) => p.id === x.personId) ?? people.find((p) => p.role === "self") ?? people[0];
    const ageNow = ageOf(person) ?? 60;
    const monthly = Math.max(0, Number(x.monthly) || 0), startAge = Number(x.startAge) || 65, cola = x.cola !== false;
    const endAge = Number(x.endAge) > 0 ? Number(x.endAge) : TO_AGE;
    const start = Math.max(startAge, ageNow);
    const n = Math.max(0, Math.min(endAge, TO_AGE) - start + 1);
    const o = opts(person?.id);
    const alive = Array.from({ length: n }, (_, t) => survival(start, start + t, o));
    const payments = Array.from({ length: n }, (_, t) => realPayment(monthly, cola, inflation, start + t - ageNow));
    const lifetime = expectedValue({ payments, alive, rate: realRate });
    // the lump sum, offered at the start, against the payments in the dollars they are paid (nominal)
    let lump = null;
    if (Number(x.lumpSum) > 0) {
      const amount = Number(x.lumpSum);
      const nominal = Array.from({ length: n }, (_, t) => monthly * 12 * (cola ? Math.pow(1 + inflation, t) : 1));
      const rate = impliedRate(amount, nominal, alive);
      let sum = 0, breakevenAge = null;
      for (let t = 0; t < n; t++) { sum += nominal[t]; if (sum >= amount) { breakevenAge = start + t + 1; break; } }
      const verdict = rate > nominalRate + 0.005 ? "monthly" : rate < nominalRate - 0.005 ? "lump" : "close";
      lump = { amount, rate, breakevenAge, verdict, chanceToBreakeven: breakevenAge ? survival(start, breakevenAge, o) : 0 };
    }
    // the survivor option: a lower monthly while both live, the share of it to the partner after
    let survivor = null;
    const partner = people.find((p) => p.role !== "dependent" && p.id !== person?.id);
    if (partner && Number(x.jointMonthly) > 0 && Number(x.survivorShare) > 0) {
      const pAge = ageOf(partner) ?? ageNow;
      const po = opts(partner.id);
      const jm = Number(x.jointMonthly), share = Number(x.survivorShare);
      const pAlive = Array.from({ length: n }, (_, t) => survival(pAge + (start - ageNow), pAge + (start - ageNow) + t, po) * survival(pAge, pAge + (start - ageNow), po));
      const pay = (m, t) => realPayment(m, cola, inflation, start + t - ageNow);
      let single = 0, joint = 0;
      for (let t = 0; t < n; t++) {
        const d = Math.pow(1 + realRate, -t);
        single += pay(monthly, t) * alive[t] * d;
        joint += (pay(jm, t) * alive[t] + pay(jm * share, t) * (1 - alive[t]) * pAlive[t]) * d;
      }
      survivor = { monthly: jm, share, partnerName: partner.name, survivorMonthly: jm * share, single, joint, better: joint > single * 1.02 ? "joint" : joint < single * 0.98 ? "single" : "close" };
    }
    return { id: x.id, name: x.name || "Pension", personId: person?.id ?? "", personName: person?.name ?? "", monthly, startAge, cola, ageNow, startYear: year + Math.max(0, startAge - ageNow), endAge: Number(x.endAge) || null, atEightyFive: cola ? monthly : monthly * Math.pow(1 + inflation, -(Math.max(85, start) - ageNow)), lifetime, lump, survivor };
  });
  const fromIncome = (plan.income ?? []).filter((x) => x.type === "pension").map((x) => ({ name: x.name, monthly: (Number(x.amount) || 0) * ({ weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12, quarterly: 4, annual: 1 }[x.period] ?? 12) / 12 }));
  const day = today ?? `${year}-01-01`;
  const counts = incomeCount(plan, day);
  for (const x of items) x.standsFor = counts.standsFor((plan.retirement?.pensions ?? []).find((y) => y.id === x.id) ?? {});
  return { items, fromIncome, realRate, nominalRate, inflation, totalMonthly: items.reduce((s, x) => s + x.monthly, 0), offers: counts.offers, twice: counts.twice };
}

/** The adults the projection reads, in its order (the first adult first, a birth date needed), as incomePensions takes them. */
export function projectionPeople(plan) {
  const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent" && p.birthDate);
  const self = adults.find((p) => p.role === "self") ?? adults[0];
  return self ? [self, ...adults.filter((p) => p !== self)].map((p) => ({ id: p.id, name: p.name, birthYear: Number(String(p.birthDate).slice(0, 4)) })) : [];
}

const round2 = (n) => Math.round(n * 100) / 100;
const keyOf = (x) => `${x.personId}\u0000${x.name}\u0000${x.yearly}`;
/** What is in `all` and not in `some` (incomePensions' outputs, one list a part of the other, repeats counted). */
function missingFrom(all, some) {
  const left = new Map();
  for (const x of some) left.set(keyOf(x), (left.get(keyOf(x)) ?? 0) + 1);
  return all.filter((x) => { const n = left.get(keyOf(x)) ?? 0; if (n > 0) { left.set(keyOf(x), n - 1); return false; } return true; });
}

/**
 * How the plan counts the Income page's pensions against the ones typed here, by the projection's own incomePensions.
 * incomeCount(plan, today) -> {
 *   offers: [{ name, personId, personName, monthly, startAge, cola }] (Income page pensions the plan counts from there: the
 *     figures that fill the form, so one added here is the same pension, counted once),
 *   twice: [{ personId, personName, here: [{ id, name, monthly }], income: [{ name, monthly }], count, yearly }] (a person with a
 *     pension here and one from the Income page, both counted; yearly = all of them for a year),
 *   standsFor(pension) -> [{ name, monthly }] (the Income page pensions the plan leaves out because of this one)
 * }
 */
export function incomeCount(plan, today) {
  const people = projectionPeople(plan);
  const pensions = plan.retirement?.pensions ?? [];
  const all = incomePensions(plan, people, [], today);
  const counted = incomePensions(plan, people, pensions, today);
  const nameOfId = (id) => (plan.household?.people ?? []).find((p) => p.id === id)?.name ?? "";
  const offers = counted.map((x) => ({ name: x.name, personId: x.personId, personName: nameOfId(x.personId), monthly: round2(x.yearly / 12), startAge: Math.min(80, Math.max(40, x.startAge)), cola: !!x.cola }));
  const twice = [];
  for (const who of people) {
    const here = pensions.filter((pn) => Number(pn.monthly) > 0 && (pn.personId || people[0].id) === who.id).map((pn) => ({ id: pn.id, name: pn.name || "Pension", monthly: Number(pn.monthly) }));
    const income = counted.filter((x) => x.personId === who.id).map((x) => ({ name: x.name, monthly: round2(x.yearly / 12) }));
    if (here.length && income.length) twice.push({ personId: who.id, personName: who.name, here, income, count: here.length + income.length, yearly: here.reduce((s, x) => s + x.monthly * 12, 0) + counted.filter((x) => x.personId === who.id).reduce((s, x) => s + x.yearly, 0) });
  }
  const standsFor = (pn) => (Number(pn?.monthly) > 0 || pn?.name ? missingFrom(all, incomePensions(plan, people, [pn], today)).map((x) => ({ name: x.name, monthly: round2(x.yearly / 12) })) : []);
  return { offers, twice, standsFor };
}

const andList = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const countWord = (n) => ["", "one", "two", "three", "four", "five"][n] ?? String(n);

/** The amber line while a person's pension here and one from the Income page are both counted (twice entry, money formatter). */
export function twiceLine(t, money) {
  const here = andList(t.here.map((x) => `${x.name} here (${money(x.monthly)} a month)`));
  const inc = andList(t.income.map((x) => `${x.name} from the Income page (${money(x.monthly)} a month)`));
  return `The plan counts ${countWord(t.count)} pensions for ${nameIn(t.personName)}: ${here} and ${inc}, ${money(t.yearly)} a year together. If they are one pension, tap Edit on ${t.here[0].name} and give it the same name, ${t.income[0].name}.`;
}

/** The green line after a pension is added or saved here: its figure, and whether the plan counts it once or now counts two. */
export function savedLine(d, id, added, money) {
  const x = d.items.find((y) => y.id === id);
  if (!x) return added ? "Pension added." : "Changes saved.";
  const said = `${x.name} ${added ? "added" : "saved"}: ${money(x.monthly)} a month from ${x.startAge}.`;
  if (x.standsFor?.length) return `${said} It stands in for ${andList(x.standsFor.map((y) => y.name))} on the Income page, so the plan counts this pension once.`;
  const t = (d.twice ?? []).find((y) => y.here.some((z) => z.id === id));
  if (!t) return said;
  const others = andList(t.income.map((y) => y.name));
  return `${said} The plan now counts ${countWord(t.count)} pensions for ${nameIn(t.personName)}, this one and ${others} from the Income page: ${money(t.yearly)} a year together. If they are one pension, tap Edit and give this one the same name, ${t.income[0].name}.`;
}
