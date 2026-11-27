// tests/ub-b3-digest.mjs -- the figures track b3 (Your plan tells the truth, 2026-11-26) must not move, as digests, for
// tests/ub-b3-plan.test.mjs. `digests(root)` builds every invented household from that copy of the app's own fixtures (the
// qa/fixtures *-plan.mjs plans, the 14 households' base plans, the phone-built and round 8 households, Get started's four
// personas mid-way and finished, the empty plan) and works out, with that copy's code: the Federal estimate's inputs and tax,
// setup's standing() figures (left over, months of cash, net worth, retirement verdict) and Your plan's row figures. The JSON
// beside the test was written from commit 43cb4f0 (the app before this track):
//   node -e "import('./tests/ub-b3-digest.mjs').then(async (m) => console.log(JSON.stringify(await m.digests('<old copy>'), null, 1)))"
// Unmarried partners (two adults, one of them "partner", filing Single) are the one household whose tax item 1 changes on
// purpose: `partners` names them, and the test checks those apart.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";

export const T = "2026-11-26";
const digest = (v) => crypto.createHash("sha256").update(JSON.stringify(v) ?? "undefined").digest("base64url").slice(0, 22);
const run = (fn) => { try { return fn(); } catch (e) { return { threw: String(e?.message ?? e).slice(0, 80) }; } };
const round = (v) => (typeof v === "number" ? Math.round(v * 100) / 100 : v ?? null);

export async function plans(root) {
  const imp = (p) => import(pathToFileURL(path.join(root, p)).href);
  const { emptyPlan, migrate } = await imp("core/schema/migrate.js");
  const out = [];
  const dir = path.join(root, "qa", "fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await imp(`qa/fixtures/${f}`);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `fixture ${f}:${name}`, plan: fn(T) });
  }
  const { ARCHETYPES } = await imp("qa/households/lib/catalog.mjs");
  for (const a of ARCHETYPES) out.push({ name: `${a.id}/base`, plan: a.build() });
  const phone = await imp("qa/fixtures/phone-households.mjs");
  for (const [name, fn] of Object.entries(phone)) if (typeof fn === "function") out.push({ name: `phone ${name}`, plan: fn() });
  const round8 = await imp("qa/fixtures/round8-households.mjs");
  for (const [name, fn] of Object.entries(round8)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `round8 ${name}`, plan: fn() });
  const P = await imp("qa/fixtures/setup-personas.mjs");
  for (const n of ["sam", "jordan", "patLee", "ruth"]) { out.push({ name: `persona ${n} mid`, plan: P[n](T) }); out.push({ name: `persona ${n}`, plan: P.finishSetup(n, P[n](T), T) }); }
  out.push({ name: "empty plan", plan: emptyPlan() });
  return out.map((x) => ({ ...x, plan: migrate(structuredClone(x.plan)) }));
}

/** Two adults, one of them an unmarried partner, filing Single: the household item 1 works as two returns. */
export const isPartners = (plan) => (plan?.household?.filingStatus ?? "single") === "single"
  && (plan?.household?.people ?? []).filter((p) => p.role !== "dependent").length >= 2
  && (plan?.household?.people ?? []).some((p) => p.role !== "dependent" && p.relation === "partner");

export async function digests(root) {
  const imp = (p) => import(pathToFileURL(path.join(root, p)).href);
  const { taxInputs } = await imp("modules/taxes/federal/compute.js");
  const { federalTax } = await imp("core/math/tax.js");
  const { standing } = await imp("modules/overview/setup/compute.js");
  const { compute: planOf } = await imp("modules/overview/plan/compute.js");
  // the pages that print an April answer (critic b3-G1/G4: item 1 changed them for partners only): their figures and words
  const { taxAnswer } = await imp("modules/taxes/withholding/compute.js");
  const { compute: estimatedOf } = await imp("modules/taxes/estimated/compute.js");
  const { answerFor } = await imp("modules/overview/quick/compute.js");
  const { compute: alertsOf } = await imp("modules/overview/alerts/compute.js");
  const { compute: reportOf } = await imp("modules/reports/tax/compute.js");
  const { compute: peopleOf } = await imp("modules/household/people/compute.js");
  const out = {};
  for (const { name, plan } of await plans(root)) {
    const ti = run(() => taxInputs(plan, { today: T }));
    const tax = ti?.inputs ? run(() => federalTax(ti.inputs, ti.params)) : null;
    const st = run(() => standing(plan, { today: T }));
    const d = run(() => planOf(plan, { today: T }));
    out[name] = {
      partners: isPartners(plan),
      // (the inputs without the one key item 1 adds for partners)
      tax: digest([ti?.inputs ? { ...ti.inputs, partners: undefined } : ti, round(tax?.totalTax), round(tax?.balance)]),
      standing: digest(st?.threw ? st : [round(st.spare), round(st.runway), round(st.netWorth), st.retire, st.spareWaits, st.runwayWaits]),
      // every row's figure, numbers and the verdict strings alike (critic b3-G4: the strings were left out)
      rows: digest(d?.threw ? d : d.groups.flatMap((g) => g.rows.map((r) => [r.key, round(r.figure ?? null)]))),
      pages: digest([
        run(() => { const a = taxAnswer(plan, { today: T }); return a && { ...a, partners: undefined, people: undefined, returns: (a.returns ?? null)?.map((x) => [x.name, round(x.tax), round(x.withheld), round(x.balance), x.verdict, x.suggestion?.kind]) ?? null, balance: round(a.balance), projected: round(a.projected) }; }),
        run(() => { const e = estimatedOf(plan, { today: T }); return [e.needsEstimates, round(e.remaining), round(e.balanceAtFiling), round(e.toPayByEstimates), (e.returns ?? []).map((x) => [x.name, x.needsEstimates, round(x.balanceAtFiling)])]; }),
        run(() => answerFor("taxes", plan, { today: T })),
        run(() => (alertsOf(plan, { today: T }).alerts ?? []).filter((x) => /^tax|^people/.test(x.id ?? "")).map((x) => [x.id, x.title, x.detail])),
        run(() => { const t = reportOf(plan, { today: T }); return t?.ready ? [t.paying, round(t.thisYear?.totalTax), (t.thisYear?.returns ?? []).map((x) => [x.name, round(x.totalTax)])] : t?.missing ?? null; }),
        run(() => peopleOf(plan, { today: T }).warnings),
      ]),
    };
  }
  return out;
}
