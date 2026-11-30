// tests/ug-g1-import-invariance.test.mjs -- usability track ug/g1 (2026-11-26, p11-import-account-guess) changed which
// accounts Import, Read a statement and Check a statement offer for a bank file, and which one starts picked. The readers of
// bank files did not change: for the same file and the same account, prepareImport gives the same rows, skips, unreadable
// rows, columns and signs as at the commit before the track (05b262a). The digest below was taken there, over every invented
// CSV in qa/fixtures and every account of the invented family (qa/fixtures/family-plan.mjs), with no account too.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { prepareImport } from "../modules/transactions/import/compute.js";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BEFORE = "24f8984611bf5daec9a80bfe60aa1f08756a338d5c5803f28ef858dd599b2d56";

export function readerDigest() {
  const plan = familyPlan("2026-11-26");
  const dir = path.join(ROOT, "qa/fixtures");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".csv")).sort();
  const out = [];
  for (const f of files) {
    const text = fs.readFileSync(path.join(dir, f), "utf8");
    for (const accountId of ["", ...plan.accounts.map((a) => a.id)]) {
      let r;
      try { r = prepareImport(plan, text, { accountId, importId: "inv" }); } catch (e) { out.push([f, accountId, "error", e.message]); continue; }
      out.push([f, accountId, r.add.map((t) => [t.date, t.amount, t.payee, t.rawPayee, t.accountId, t.category ?? null]), r.skip.length, r.bad.length, r.flipSign ?? null, r.mapping ?? null, r.inTotal ?? null, r.outTotal ?? null]);
    }
  }
  return { n: out.length, digest: crypto.createHash("sha256").update(JSON.stringify(out)).digest("hex") };
}

test("ug/g1: the bank-file readers give the same rows for the same file and account as before the track", () => {
  const { n, digest } = readerDigest();
  assert.ok(n > 100, `${n} file and account pairs`);
  assert.equal(digest, BEFORE);
});
