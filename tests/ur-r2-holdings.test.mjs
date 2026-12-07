// tests/ur-r2-holdings.test.mjs -- batch ur track r2 (the landing notes of batch um, p6-holdings-add-errors): Holdings' pills
// wrap inside their column, a holding with no price and nothing paid says "No price yet", and an unknown kind reads
// "kind not known". compute() is unchanged. Invented households only (qa/).
import test from "node:test";
import assert from "node:assert/strict";
import { migrate } from "../core/schema/migrate.js";
import { renderPage, textOf, FakeElement } from "../qa/fixtures/fake-dom.mjs";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { investmentsPlan } from "../qa/fixtures/investments-plan.mjs";
import { compute as holdingsCompute } from "../modules/investments/holdings/compute.js";

FakeElement.prototype.getBoundingClientRect ??= () => ({ top: 100, bottom: 200 });
FakeElement.prototype.scrollIntoView ??= () => {};
globalThis.window ??= { innerHeight: 844 };
const T = "2026-11-26";

// ---- Holdings --------------------------------------------------------------------------------------------------------------
const hview = new URL("../modules/investments/holdings/view.js", import.meta.url).href;
test("Holdings: shares only reads 'No price yet' (muted), an unknown kind reads 'kind not known', pills wrap in a scoped style; compute unchanged", async () => {
  const p = investmentsPlan();
  p.holdings.push({ id: "hx", accountId: "brk", symbol: "ZZZ", shares: 10 });
  const before = JSON.stringify(holdingsCompute(p, { today: "2026-11-15" }));
  const r = await renderPage(hview, p, "2026-11-15", { route: { rest: [], query: {} } });
  const row = r.root.all().find((e) => e.tagName === "LI" && e.getAttribute("data-id") === "hx");
  assert.match(textOf(row.querySelector(".st")), /^No price yet/);
  assert.ok(row.querySelector(".st").querySelector(".muted"));
  assert.match(textOf(row), /kind not known/);
  assert.doesNotMatch(textOf(r.root), /pick a class/);
  const priced = r.root.all().find((e) => e.tagName === "LI" && e.getAttribute("data-id") === "h1");
  assert.match(textOf(priced.querySelector(".st")), /^\$/);
  assert.ok(row.closest("ul").classList.contains("hl-list"));
  assert.ok(r.root.all().some((e) => e.tagName === "STYLE" && /\.hl-list \.pill \{ white-space: normal; max-width: 100%/.test(textOf(e))));
  assert.equal(JSON.stringify(holdingsCompute(p, { today: "2026-11-15" })), before);
  assert.equal(r.saved.length, 0);
});

test("Holdings, a family with holdings and an empty plan: both draw", async () => {
  const f = await renderPage(hview, migrate(familyPlan(T)), T, { route: { rest: [], query: {} } });
  assert.ok(textOf(f.root).length > 0);
  const p = migrate(familyPlan(T)); p.holdings = []; p.accounts = [];
  const e = await renderPage(hview, p, T, { route: { rest: [], query: {} } });
  assert.match(textOf(e.root), /What you hold/);
});
