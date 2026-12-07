// tests/uy-y4-fields-back.mjs -- what usability job uy/y4 (2026-12-07, Side income and Small business said different tax
// for the same money) changed on purpose in Side income's compute, which older invariance tests digest whole, put back the
// way it was, so every other byte is still checked.
//   - career/side-income: setAside.state was the state's rate on the whole profit (rate x se.net); it is now the rate on
//     the profit less half the self-employment tax (setAside.stateBase, new). Here the old state part is worked again
//     with the same operations the old code used (the same copy of the plan at the typed months' average, the same
//     Self-employment, State and Income computes), yearly, quarter and rate follow from it, and stateBase is removed.
import { compute as computeIncome } from "../modules/cashflow/income/compute.js";
import { compute as computeSelfEmployment } from "../modules/taxes/self-employment/compute.js";
import { compute as computeState } from "../modules/taxes/state/compute.js";

export function y4FieldsBack(key, v, plan, today) {
  if (key !== "career/side-income" || !v || typeof v !== "object" || !v.setAside || !("stateBase" in v.setAside)) return v;
  const items = v.items ?? [];
  const onAverage = items.some((it) => it.enough);
  const p = structuredClone(plan);
  const taxPlan = onAverage ? { ...p, income: (p.income ?? []).map((x) => { const it = items.find((y) => y.id === x.id && y.enough); return it ? { ...x, amount: it.stats.average, period: "monthly" } : x; }) } : p;
  const se = computeSelfEmployment(taxPlan, { today });
  const st = computeState(taxPlan, { today });
  const gross = computeIncome(taxPlan, { today }).active.filter((x) => x.type === "business" && x.taxable !== false && x.period !== "once").reduce((t, x) => t + x.yearly, 0);
  const state = (st.rate ?? 0) * se.net;
  const yearly = se.businessTax + state;
  const { stateBase, ...rest } = v.setAside;
  return { ...v, setAside: { ...rest, rate: gross > 0 ? yearly / gross : 0, yearly, quarter: yearly / 4, state } };
}
