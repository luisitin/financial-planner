// tests/ut-t1-words-back.mjs -- what usability batch ut, track t1 (2026-11-26 review: j1-third) changed on purpose in Get
// started's words (modules/overview/setup/compute.js), put back for the older invariance tests that digest whole outputs:
//   - the match step for the person using the app reads "Ask if your employer adds money when you save for retirement" (it
//     named them: "Ask if Riley's employer adds money when Riley saves for retirement");
//   - the Social Security lines of standing().later for that person alone read "Social Security is estimated from your pay"
//     and "Your Social Security is the average for retired workers your age: ... type what you get a month" (they read
//     "Ana's pay", "Ana's Social Security ... that age", "type what Ana gets").
// Only a self person (role "self") with a real name moved: one called "Me" (or with no name) always read "your", so
// it is left alone, and a partner keeps the name. The plan says whose words they were. Run it BEFORE tests/ub-b3-words-back.mjs
// wordsBack, which turns the "Ask if ..." titles into the older "Check if ..." words. Words only: no figure is put back.

/** The self person's real name, or null ("Me", no name, no self person). */
function selfName(plan) {
  const self = (plan?.household?.people ?? []).find((p) => p && p.role === "self");
  return self?.name && self.name !== "Me" ? self : null;
}

/** Whether the Social Security lines spoke of the self person alone (setup/compute.js standing(): one adult estimated). */
function ssOne(plan, self) {
  const wrote = plan?.guide?.setup?.ssWrote ?? {}, ss = plan?.retirement?.socialSecurity ?? {};
  const adults = (plan?.household?.people ?? []).filter((p) => p && p.role !== "dependent");
  const est = adults.filter((p) => wrote[p.id] !== undefined && Number(ss[p.id]?.monthlyAtFRA) === wrote[p.id] && !(ss[p.id]?.record ?? []).length);
  return est.length === 1 && est[0].id === self.id;
}

/** `v` (any output) with the self person's name put back where t1 wrote "you". `plan`: the plan the output was made from. */
export function t1WordsBack(v, plan) {
  if (v === undefined || v === null || typeof v !== "object") return v;
  const self = selfName(plan);
  if (!self) return v;
  const n = self.name;
  let s = JSON.stringify(v).replace(/Ask if your employer adds money when you save for retirement/g, `Ask if ${n}'s employer adds money when ${n} saves for retirement`);
  if (ssOne(plan, self)) {
    s = s.replace(/Social Security is estimated from your pay: the statement/g, `Social Security is estimated from ${n}'s pay: the statement`)
      .replace(/Your Social Security is the average for retired workers your age: type what you get a month/g, `${n}'s Social Security is the average for retired workers that age: type what ${n} gets a month`)
      .replace(/Your Social Security is the average for retired workers your age: the statement/g, `${n}'s Social Security is the average for retired workers that age: the statement`);
  }
  return JSON.parse(s);
}

// ---------------------------------------------------------------- Your plan's own output (overview/plan compute)
// t1 also changed Your plan on purpose (j1-order, p1-guesses-contradict, p1-plan-long): the acts keep What to do with spare money's
// order (it put a move with a dollar sign first), the debt move carries Pay off debts' better date, the debts and tax phrases of
// "In short" say what they count ("... at what you pay now", "about $X of tax to pay in April"), the tax row is guessed only while
// worked out from a paycheck (`fromPay`), "In short" ends "The tax is estimated from your pay." when that is all, and the
// output gained `head.answer` and `groups[].at`. `planBack` writes the older output back from the new one, so every figure is still
// checked against the stored digest.
import { standing } from "../modules/overview/setup/compute.js";
const join = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const BETTER = / ?Put \$[\d,]+ a month on (?:it|them) and (?:it is|they are) gone by about [A-Z][a-z]+ \d{4}\.$/;
function oldShort(r) {
  const s = r.short;
  if (typeof s !== "string") return s;
  if (r.key === "debts") return s === "your debt payments don't cover the interest" ? "this plan never ends" : s.replace(/ at what you pay now$/, "");
  if (r.key === "taxes") return s.replace(/^(about )?(\$[\d,]+) of tax to pay/, "you owe $1$2");
  return s;
}
export function planBack(out, plan, today = null) {
  if (!out || typeof out !== "object" || !out.head || !Array.isArray(out.groups)) return out;
  const o = JSON.parse(JSON.stringify(out));
  delete o.head.answer;
  const typed = plan?.taxes?.thisYear?.withheldTyped === true;
  const rows = [];
  o.groups = o.groups.map(({ at, ...g }) => ({ ...g, rows: g.rows.map((r0) => {
    const { fromPay, ...r } = r0;
    r.short = oldShort(r);
    // the tax row said "guessed" until the paycheck's tax was typed, paycheck or not (not an open row, nor the partners' row
    // that sends to Income)
    if (r.key === "taxes" && r.status !== "open" && r.href !== "#/cashflow/income?from=plan") r.guessed = !typed;
    rows.push(r);
    return r;
  }) }));
  // rows in the order compute made them: the groups hold them in that order
  const used = ["bad", "warn", "ok"].flatMap((s) => rows.filter((r) => r.status === s && r.short)).slice(0, 3);
  if (o.head.inShort) o.head.inShort = `In short: ${join(used.map((r) => r.short))}.${used.some((r) => r.guessed) ? " Some of this rests on our guesses." : ""}`;
  if (Array.isArray(o.moves)) {
    const moves = o.moves.map((m) => (typeof m.help === "string" && BETTER.test(m.help) ? { ...m, help: m.help.replace(BETTER, "") || null } : m));
    // Get started's order first (the guides sat between its first act and the rest), then the older dollar sort
    let order = [];
    try { order = today ? t1WordsBack(standing(structuredClone(plan), { today }).moves ?? [], plan).map((m) => m.title) : []; } catch { order = []; }
    const at = (m) => { const i = order.indexOf(m.title); return i < 0 ? 99 : i; };
    if (order.length) moves.sort((a, b) => at(a) - at(b));
    const amount = (m) => m.title === "Type your pay" || /\$\d/.test(`${m.title} ${m.help ?? ""}`);
    o.moves = [...moves.filter(amount), ...moves.filter((m) => !amount(m))];
  }
  return o;
}

/** For a test that digests many computes by key: t1's words put back (the self person's name, and Your plan's output). */
export function t1Back(key, plan, out, today = null) {
  const v = t1WordsBack(out, plan);
  return key === "overview/plan" || key === "plan" ? planBack(v, plan, today) : v;
}
