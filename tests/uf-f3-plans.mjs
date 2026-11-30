// tests/uf-f3-plans.mjs -- the invented households the usability batch uf, track f3 (2026-11-30) checks its pages on: every
// qa/fixtures/*-plan.mjs plan, the 14 households' base plans, the phone-built ones, the round 8 households, the Get started
// personas and the empty plan; and, for Forecast and Bills, each of them again with six months of invented bank lines
// (qa/fixtures/bank-lines.mjs) and, as the batch ue re-check built it, a November copy of October and three regular charges
// (a streaming service, a gym and a power bill: familyBank below). Nothing here is real.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { emptyPlan, migrate } from "../core/schema/migrate.js";
import { ARCHETYPES } from "../qa/households/lib/catalog.mjs";
import * as phone from "../qa/fixtures/phone-households.mjs";
import * as round8 from "../qa/fixtures/round8-households.mjs";
import * as personas from "../qa/fixtures/setup-personas.mjs";
import { withBankLines } from "../qa/fixtures/bank-lines.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";

export const T = "2026-11-30";
const HERE = fileURLToPath(new URL("..", import.meta.url));

export async function plans() {
  const out = [];
  const dir = path.join(HERE, "qa", "fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `fixture ${f}:${name}`, plan: fn(T) });
  }
  for (const a of ARCHETYPES) out.push({ name: `${a.id}/base`, plan: a.build() });
  for (const [name, fn] of Object.entries(phone)) if (typeof fn === "function") out.push({ name: `phone ${name}`, plan: fn() });
  for (const [name, fn] of Object.entries(round8)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `round8 ${name}`, plan: fn() });
  for (const n of ["sam", "jordan", "patLee", "ruth"]) out.push({ name: `persona ${n}`, plan: personas.finishSetup(n, personas[n](T), T) });
  out.push({ name: "empty plan", plan: emptyPlan() });
  return out.map((x) => ({ ...x, plan: migrate(structuredClone(x.plan)) }));
}

/** The batch ue re-check's bank file: six months of lines, November copied from October, and three regular charges a month. */
export function withRegularCharges(plan0, seed = 3) {
  const p = withBankLines(plan0, seed);
  const oct = p.transactions.filter((t) => t.date.startsWith("2026-10") && +t.date.slice(8) <= 24);
  let n = 0;
  for (const t of oct) p.transactions.push({ ...t, id: `nov-${++n}`, date: t.date.replace("2026-10", "2026-11"), transferId: t.transferId ? `${t.transferId}n` : undefined });
  const chk = p.accounts.find((a) => a.type === "checking");
  for (let m = 5; m <= 11; m++) {
    const ym = `2026-${String(m).padStart(2, "0")}`;
    p.transactions.push({ id: `sub-a-${m}`, date: `${ym}-07`, amount: -15.99, payee: "Streamwell", rawPayee: "STREAMWELL 8842", accountId: chk.id, category: "subscriptions", tags: [], note: "" });
    p.transactions.push({ id: `sub-b-${m}`, date: `${ym}-12`, amount: -39, payee: "Ironworks Gym", rawPayee: "IRONWORKS GYM", accountId: chk.id, category: "subscriptions", tags: [], note: "" });
    p.transactions.push({ id: `sub-c-${m}`, date: `${ym}-18`, amount: -(m < 9 ? 62 : 74), payee: "Tidewater Power", rawPayee: "TIDEWATER POWER CO", accountId: chk.id, category: "utilities", tags: [], note: "" });
  }
  return p;
}
/** The invented family (qa/fixtures/family-plan.mjs) with that bank file: the household of item 1. */
export const familyBank = () => withRegularCharges(migrate(familyPlan(T)), 3);

/** Every plan, then each with bank lines (seed 3) and each with the regular charges too. */
export async function bankPlans() {
  const base = await plans();
  const out = [...base];
  for (const { name, plan } of base) {
    out.push({ name: `${name} + bank lines`, plan: migrate(withBankLines(structuredClone(plan), 3)) });
    out.push({ name: `${name} + regular charges`, plan: migrate(withRegularCharges(structuredClone(plan), 3)) });
  }
  return out;
}
