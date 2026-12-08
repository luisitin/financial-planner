import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePayee, prettyPayee, matchRule, applyRules, ruleFor, ruleText, compute, ruleFiles } from "./compute.js";
import { emptyPlan } from "../../../core/schema/migrate.js";

test("normalizePayee strips statement noise so the same merchant compares equal", () => {
  assert.equal(normalizePayee("AMAZON MKTPL*2K3AB1 AMZN.COM/BILL WA"), "amazon mktpl amzn wa", ".com/bill is a web address, dropped");
  assert.equal(normalizePayee("KROGER #0421 DAYTON OH"), "kroger dayton oh");
  assert.equal(normalizePayee("NETFLIX.COM 866-579-7172 CA"), "netflix ca");
  assert.equal(normalizePayee("POS DEBIT 09/01 STARBUCKS 1234"), "starbucks");
  assert.equal(normalizePayee(""), "");
  assert.equal(prettyPayee("KROGER #0421 DAYTON OH"), "Kroger Dayton");
  assert.equal(prettyPayee("Zelle payment to Bo Rivera 20812"), "Zelle Rivera");
  assert.equal(prettyPayee("12345"), "12345", "nothing left after cleaning: keep the raw text");
});
test("matchRule: contains, direction, account", () => {
  const tx = { payee: "Netflix", rawPayee: "NETFLIX.COM 866-579-7172 CA", amount: -15.49, accountId: "chk" };
  assert.equal(matchRule({ contains: "netflix", category: "subscriptions" }, tx), true);
  assert.equal(matchRule({ contains: "NetFlix.com", category: "subscriptions" }, tx), true, "the rule text is normalised too");
  assert.equal(matchRule({ contains: "netflix", direction: "in", category: "x" }, tx), false);
  assert.equal(matchRule({ contains: "netflix", direction: "out", category: "x" }, tx), true);
  assert.equal(matchRule({ contains: "netflix", accountId: "visa", category: "x" }, tx), false);
  assert.equal(matchRule({ contains: "", category: "x" }, tx), false);
  assert.equal(matchRule({ contains: "hulu", category: "x" }, tx), false);
});
test("applyRules files uncategorized transactions, renames payee, counts hits, leaves categorised alone unless forced", () => {
  const rules = [{ id: "r1", contains: "kroger", category: "groceries", payee: "Kroger" }, { id: "r2", contains: "kroger", category: "other" }];
  const txs = [
    { id: "a", payee: "Kroger Dayton", rawPayee: "KROGER #0421 DAYTON OH", amount: -50, category: "" },
    { id: "b", payee: "Kroger Dayton", rawPayee: "KROGER #0421 DAYTON OH", amount: -20, category: "dining" },
    { id: "c", payee: "Shell", rawPayee: "SHELL OIL 57442", amount: -48, category: "" },
  ];
  const r = applyRules(rules, txs);
  assert.equal(r.changed, 1);
  assert.deepEqual(r.hits, { r1: 1 }, "the first matching rule wins");
  assert.equal(r.txs[0].category, "groceries"); assert.equal(r.txs[0].payee, "Kroger"); assert.equal(r.txs[0].rawPayee, "KROGER #0421 DAYTON OH");
  assert.equal(r.txs[1].category, "dining", "already categorised: untouched");
  assert.equal(r.txs[2].category, "");
  assert.equal(txs[0].category, "", "input not mutated");
  const forced = applyRules(rules, txs, { force: true });
  assert.equal(forced.txs[1].category, "groceries"); assert.equal(forced.changed, 2);
});
test("ruleFor builds the rule the Categorize page saves", () => {
  const r = ruleFor("AMAZON MKTPL*2K3AB1 AMZN.COM/BILL WA", "shopping");
  assert.equal(r.contains, "amazon mktpl", "cut at the code: the words before it"); assert.equal(r.category, "shopping"); assert.equal(r.payee, "Amazon Mktpl"); assert.equal(r.wholeWords, true); assert.equal(r.direction, "any");
  assert.equal(matchRule(r, { rawPayee: "AMAZON MKTPL*9Z9 AMZN.COM/BILL WA", payee: "x", amount: -1 }), true, "next month's Amazon line matches");
});
test("compute lists rules with match counts and how many uncategorized they would fix", () => {
  const p = emptyPlan();
  p.rules.push({ id: "r1", contains: "kroger", category: "groceries" });
  p.transactions.push({ id: "a", payee: "Kroger", rawPayee: "KROGER 1", amount: -5, category: "" }, { id: "b", payee: "Kroger", rawPayee: "KROGER 2", amount: -5, category: "groceries" }, { id: "c", payee: "Shell", rawPayee: "SHELL", amount: -5, category: "" });
  const d = compute(p);
  assert.equal(d.count, 1); assert.equal(d.rules[0].matches, 2); assert.equal(d.rules[0].categoryLabel, "Groceries"); assert.equal(d.uncategorised, 2); assert.equal(d.wouldFix, 1);
});

test("ruleText: the shop's own name, so a rule saved from one file files the next (another branch, the card's file)", () => {
  assert.equal(ruleText("KROGER #0388 DAYTON OH"), "kroger");
  assert.equal(ruleText("SHELL OIL 57442 DAYTON OH"), "shell oil", "the words before the code, two at most");
  assert.equal(ruleText("SOUTHWEST AIRLINES 52621 DALLAS TX"), "southwest airlines", "never just 'southwest' (Southwest Gas)");
  assert.equal(ruleText("NETFLIX.COM LOS GATOS CA"), "netflix");
  assert.equal(ruleText("BEST BUY 00012 DAYTON OH"), "best buy", "a short first word keeps the second");
  assert.equal(ruleText("COMCAST CABLE COMM"), "comcast cable comm", "no code, no state: up to three words, as before");
  assert.equal(ruleText("Online Transfer to SAV 1234"), "transfer to sav", "a word that only says what kind of line it is keeps the words after it");
  const r = ruleFor("KROGER #0388 DAYTON OH", "groceries");
  for (const raw of ["KROGER #0421", "KROGER #0388 CENTERVILLE OH", "KROGER 0421 DAYTON OH"]) assert.equal(matchRule(r, { rawPayee: raw, payee: "x", amount: -20 }), true, raw);
  assert.equal(matchRule(ruleFor("SHELL OIL 57442 DAYTON OH", "transport"), { rawPayee: "SHELL OIL 12345 XENIA OH", payee: "x", amount: -40 }), true);
  assert.equal(matchRule(ruleFor("NETFLIX.COM LOS GATOS CA", "subscriptions"), { rawPayee: "NETFLIX.COM", payee: "x", amount: -15 }), true);
});
test("review: rules made from a bank line match whole words; a payment service keeps its shop; a common first word keeps the second", async () => {
  const { ruleFor, ruleText, ruleName, matchRule, payeeWords } = await import("./compute.js");
  const shell = ruleFor("SHELL OIL 57442 DAYTON OH", "transport");
  assert.equal(shell.contains, "shell oil"); assert.equal(shell.wholeWords, true); assert.equal(shell.payee, "Shell Oil");
  assert.equal(matchRule(shell, { rawPayee: "ZELLE TO SHELLEY JONES", amount: -50 }), false, "not inside another word");
  assert.equal(matchRule(shell, { rawPayee: "SHELL OIL 12345 CENTERVILLE OH", amount: -40 }), true, "another branch");
  assert.equal(matchRule({ contains: "shell", category: "x" }, { rawPayee: "ZELLE TO SHELLEY", amount: -1 }), true, "a rule typed by hand still matches any part, as before");
  assert.equal(matchRule({ contains: "shell", wholeWords: true, category: "x" }, { rawPayee: "ZELLE TO SHELLEY JONES", amount: -1 }), false, "whole words only");
  for (const [from, other] of [["SOUTHWEST AIRLINES 52621 DALLAS TX", "SOUTHWEST GAS CORP 1234"], ["FRONTIER AIRLINES 4221234 DENVER CO", "FRONTIER COMM 80055"], ["DELTA AIR 0062 ATLANTA GA", "DELTA DENTAL INS 4411"]])
    assert.equal(matchRule(ruleFor(from, "travel"), { rawPayee: other, amount: -80 }), false, `${from} never files ${other}`);
  assert.equal(payeeWords("PAYPAL *NETFLIX"), "paypal netflix");
  const pp = ruleFor("PAYPAL *NETFLIX", "subscriptions");
  assert.equal(pp.contains, "paypal netflix"); assert.equal(pp.payee, "Netflix");
  assert.equal(matchRule(pp, { rawPayee: "PAYPAL *EBAY", amount: -80 }), false, "another PayPal shop is not a subscription");
  assert.equal(matchRule(pp, { rawPayee: "PAYPAL *NETFLIX", amount: -15.49 }), true);
  assert.equal(ruleName("SQ *BLUE BOTTLE 1234"), "Blue Bottle");
  assert.equal(ruleText("AMERICAN AIRLINES 0012345"), "american airlines", "never just 'american' (American Express)");
  assert.equal(ruleName("ONLINE TRANSFER TO SAV 1234"), "Transfer Sav", "a kind-of-line rule keeps the old name");
  assert.equal(ruleText("UBER *EATS"), "uber eats");
});

// ---------------------------------------------------------------- gap #24 (2026-11-14): "then add the tag"
test("gap #24 fix F2: a forced run leaves a split purchase's category and parts alone, and reports only what it did", () => {
  const split = { id: "s", payee: "BIG BOX STORE 114", amount: -300, category: "groceries", tags: [], splits: [{ category: "shopping", amount: -100 }, { category: "groceries", amount: -200 }] };
  const whole = { id: "w", payee: "BIG BOX STORE 220", amount: -20, category: "groceries", tags: [] };
  // a rule that only re-files: nothing to do on the split purchase, so no change and no hit for it
  const refile = [{ id: "r1", contains: "big box", category: "fun" }];
  const a = applyRules(refile, [split, whole], { force: true });
  assert.equal(a.txs[0], split, "untouched"); assert.equal(a.txs[1].category, "fun");
  assert.equal(a.changed, 1); assert.deepEqual(a.hits, { r1: 1 });
  // a rule that also tags: the tag is added, the category and the parts stay
  const b = applyRules([{ ...refile[0], tag: "Trip" }], [split, whole], { force: true });
  assert.equal(b.txs[0].category, "groceries"); assert.deepEqual(b.txs[0].splits, split.splits); assert.deepEqual(b.txs[0].tags, ["trip"]);
  assert.equal(b.changed, 2); assert.deepEqual(b.hits, { r1: 2 });
  // parts that do not add up are not a split: the line is re-filed like any other
  const broken = { ...split, splits: [{ category: "shopping", amount: -100 }, { category: "groceries", amount: -150 }] };
  assert.equal(applyRules(refile, [broken], { force: true }).txs[0].category, "fun");
});
test("gap #24 test 5: a rule with a tag adds it to each line it files, on import too, never twice; a rule without one does what it did", async () => {
  const rules = [{ id: "r1", contains: "delta air", category: "travel", tag: "#Trip" }, { id: "r2", contains: "kroger", category: "groceries" }];
  const txs = [
    { id: "a", payee: "DELTA AIR 0061234", amount: -412.3, category: "" },
    { id: "b", payee: "DELTA AIR 0069876", amount: -88, category: "", tags: ["Trip", "work"] },
    { id: "c", payee: "KROGER #0421", amount: -54.12, category: "", tags: [] },
    { id: "d", payee: "DELTA AIR 0061111", amount: -50, category: "gifts" },   // already filed: left alone, as before
  ];
  const r = applyRules(rules, txs);
  assert.deepEqual(r.txs[0].tags, ["trip"]); assert.equal(r.txs[0].category, "travel");
  assert.deepEqual(r.txs[1].tags, ["Trip", "work"], "it has the tag already");
  assert.deepEqual(r.txs[2].tags, []); assert.equal(r.txs[2].category, "groceries");
  assert.equal(r.txs[3], txs[3]);
  assert.equal(r.changed, 3); assert.deepEqual(r.hits, { r1: 2, r2: 1 });
  // without a tag anywhere the result is what it always was
  const plain = rules.map(({ tag, ...x }) => x);
  assert.deepEqual(applyRules(plain, txs).txs.map((t) => t.tags), [undefined, ["Trip", "work"], [], undefined]);
  // on import: a bank file's new lines pass the rules first
  const { prepareImport } = await import("../import/compute.js");
  const p = emptyPlan(); p.accounts = [{ id: "chk", name: "Checking", type: "checking", balance: 0 }]; p.rules = rules;
  const prep = prepareImport(p, "Date,Description,Amount\n2026-07-03,DELTA AIR 0061234,-412.30\n2026-07-05,KROGER #0421,-54.12\n", { accountId: "chk" });
  const byPayee = Object.fromEntries(prep.add.map((t) => [t.rawPayee, t]));
  assert.deepEqual(byPayee["DELTA AIR 0061234"].tags, ["trip"]); assert.equal(byPayee["DELTA AIR 0061234"].category, "travel");
  assert.deepEqual(byPayee["KROGER #0421"].tags ?? [], []);
});

test("gap #24 on the page: 'And add the tag' waits under More details (optional); saving it keeps one clean tag and says what it does", async () => {
  const { renderPage, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const page = (plan) => renderPage(new URL("./view.js", import.meta.url).href, plan, "2026-11-13");
  const p = emptyPlan();
  const r = await page(p);
  const f = r.root.querySelector("form"), more = f.querySelector(".form-more");
  assert.ok(more && !more.hasAttribute("open"));
  // gap #42: the amount's two boxes and the narrowing choices joined it (the form opens with three boxes)
  assert.deepEqual(more.querySelectorAll("input").map((c) => c.getAttribute("name")), ["amountValue", "amountTo", "tag"]);
  assert.deepEqual(more.querySelectorAll("select").map((c) => c.getAttribute("name")), ["match", "amountIs", "direction", "accountId"]);
  f.querySelector('[name="contains"]').value = "delta air"; f.querySelector('[name="category"]').value = "travel"; f.querySelector('[name="tag"]').value = " #Trip ";
  f.reset = () => {};   // the stand-in form has no reset (the add form clears itself after a save)
  f.dispatch("submit");
  assert.equal(r.saved[0].rules[0].tag, "trip");
  const r2 = await page(r.saved[0]);
  assert.deepEqual(r2.root.querySelectorAll(".notice.ok").map((n) => textOf(n)), ["Rule added. It adds #trip to each line it files from now on."]);
  assert.match(r2.text(), /adds #trip/);
  // a rule saved without a tag has no tag field, and the line is the old one
  const r3 = await page(emptyPlan());
  const f3 = r3.root.querySelector("form");
  f3.querySelector('[name="contains"]').value = "kroger"; f3.querySelector('[name="category"]').value = "groceries";
  f3.reset = () => {};
  f3.dispatch("submit");
  assert.equal("tag" in r3.saved[0].rules[0], false);
  assert.deepEqual((await page(r3.saved[0])).root.querySelectorAll(".notice.ok").map((n) => textOf(n)), ["Rule added."]);
});

// ---------------------------------------------------------------- gap next-60 #42 (2026-11-15): invariance
// Nothing new typed, nothing moves. Every invented household (qa/fixtures/*-plan.mjs, the 14 households, the phone-built
// ones, the empty plan) is given six months of invented bank lines (qa/fixtures/bank-lines.mjs), every bank file in
// qa/fixtures read in, and rules of every shape saved before this change (typed, Categorize's whole-word ones, direction,
// account, a name, a tag, a category of "", a text that cleans to nothing). For each, the rules page's compute(), the rules
// run over every line (as the page's button does, and forced), which rule fits which line, every bank file imported through
// the rules, Categorize's compute() and the AI categorizer's filing give the very output they gave at 461df76: a digest per
// plan written down from that commit's code (invariance.json). To write them again after a deliberate change:
// PRINT=1 node --test modules/transactions/rules/module.test.mjs
async function invariancePlans() {
  const fs = await import("node:fs"), path = await import("node:path"), { fileURLToPath, pathToFileURL } = await import("node:url");
  const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
  const { migrate } = await import("../../../core/schema/migrate.js");
  const { ARCHETYPES } = await import("../../../qa/households/lib/catalog.mjs");
  const phone = await import("../../../qa/fixtures/phone-households.mjs");
  const { withBankLines, splitSome, tagSome } = await import("../../../qa/fixtures/bank-lines.mjs");
  const { prepareImport } = await import("../import/compute.js");
  const { categoriesOf } = await import("../categories/compute.js");
  const out = [];
  const dir = path.join(ROOT, "qa", "fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith("-plan.mjs")).sort()) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, fn] of Object.entries(m)) if (typeof fn === "function" && /Plan$/.test(name)) out.push({ name: `fixture ${f}:${name}`, plan: fn("2026-11-13") });
  }
  for (const a of ARCHETYPES) out.push({ name: `${a.id}/base`, plan: a.build() });
  for (const [name, fn] of Object.entries(phone)) out.push({ name: `phone ${name}`, plan: fn() });
  out.push({ name: "empty plan", plan: emptyPlan() });
  const csvs = fs.readdirSync(dir).filter((x) => x.endsWith(".csv") && !x.startsWith("positions-")).sort().map((f) => [f, fs.readFileSync(path.join(dir, f), "utf8")]);
  return out.map(({ name, plan }, i) => {
    let q = withBankLines(migrate(structuredClone(plan)), i + 1);
    if (i % 3 === 1) q = splitSome(q, "other");
    if (i % 4 === 2) q = tagSome(q);
    const chk = q.accounts.find((a) => a.type === "checking"), card = q.accounts.find((a) => a.type === "credit");
    // the bank files' lines join the plan (no rules yet), so the rules below meet real bank text too
    for (const [f, text] of csvs) { const prep = prepareImport(q, text, { accountId: /card/.test(f) ? card.id : chk.id, importId: f.replace(/\W/g, "") }); q.transactions.push(...prep.add); }
    const cats = categoriesOf(q), spend = cats.filter((c) => c.kind === "expense").map((c) => c.id), pay = cats.find((c) => c.kind === "income")?.id ?? "";
    const s = (k) => spend[(k + i) % spend.length];
    q.rules = [
      { id: "o1", contains: "corner market", direction: "out", category: s(0), payee: "Corner Market", hits: 0, createdAt: "2026-10-01" },
      { id: "o2", contains: "kettle", direction: "any", category: s(1), tag: "coffee", hits: 2 },
      { id: "o3", contains: "payroll", direction: "in", category: pay, hits: 0 },
      { id: "o4", contains: "transit", direction: "any", accountId: card.id, category: s(2), hits: 0 },
      { id: "o5", contains: "pharmacy", direction: "any", category: "", payee: "Pharmacy", hits: 0 },
      { id: "o6", contains: "lakeview", direction: "out", accountId: chk.id, category: s(3), payee: "Lakeview", tag: "#Books, Fun", hits: 0 },
      { ...ruleFor("KROGER #0421 DAYTON OH", s(4)), id: "o7", hits: 1, createdAt: "2026-10-02" },
      { ...ruleFor("NETFLIX.COM 866-579-7172 CA", s(5)), id: "o8", hits: 0 },
      { ...ruleFor("SHELL OIL 57442 DAYTON OH", s(6)), id: "o9", hits: 0 },
      { ...ruleFor("AMAZON MKTPL*2K3AB1 AMZN.COM/BILL WA", s(7)), id: "o10", hits: 0, tag: "online" },
      { id: "o11", contains: "kroger", direction: "any", category: s(8), hits: 0 },
      { id: "o12", contains: "Green Cart", direction: "out", category: s(9), payee: "Green Cart", hits: 0 },
      { id: "o13", contains: "#0421", direction: "any", category: s(10), hits: 0 },   // cleans to nothing: fits every line, as before
    ];
    if (i % 5 === 3) q.rules.reverse();
    return { name, plan: q, csvs, ids: { chk: chk.id, card: card.id }, spend };
  });
}
async function invarianceDigests() {
  const crypto = await import("node:crypto");
  const { prepareImport } = await import("../import/compute.js");
  const cat = await import("../categorize/compute.js");
  const ai = await import("../../ai/categorizer/compute.js");
  const { a3Back } = await import("../../../tests/va-a3-words-back.mjs");   // (va/a3: Categorize's sure flag and pay guess, added on purpose, taken out before the digest)
  const dig = (x) => crypto.createHash("sha256").update(JSON.stringify(x)).digest("base64url").slice(0, 22);
  const out = {};
  for (const { name, plan: q, csvs, ids, spend } of await invariancePlans()) {
    const txs = q.transactions;
    const fits = q.rules.map((r) => txs.slice(0, 260).map((t) => (matchRule(r, t) ? 1 : 0)).join("")).join("/");
    const imports = csvs.map(([f, text]) => { const p = prepareImport(q, text, { accountId: /card/.test(f) ? ids.card : ids.chk, importId: `again${f.length}` }); return { add: p.add, ruled: p.ruled, ruleHits: p.ruleHits }; });
    const draft = structuredClone(q);
    const choices = ai.groupsFor(q, "open").slice(0, 6).map((g, k) => ({ key: g.key, ids: g.ids, rawPayee: g.rawPayee, category: spend[k % spend.length] }));
    let n = 0;
    const filed = ai.applyChoices(draft, choices, { uid: () => `u${++n}`, today: "2026-11-15" });
    out[name] = dig({ compute: compute(q), run: applyRules(q.rules, txs), forced: applyRules(q.rules, txs, { force: true }), fits, imports, categorize: a3Back(cat.compute(q)), filed, rules: draft.rules, lines: draft.transactions.map((t) => [t.payee, t.rawPayee, t.category]) });
  }
  return out;
}
test("gap #42 invariance: with nothing new typed, every rule saved before does what it did at 461df76, byte for byte, for every invented household", async () => {
  const fs = await import("node:fs");
  const file = new URL("./invariance.json", import.meta.url);
  const now = await invarianceDigests();
  if (process.env.PRINT) { fs.writeFileSync(file, JSON.stringify({ note: "digests of the rules' output at 461df76 (gap next-60 #42); module.test.mjs says how to write them again", plans: now }, null, 1) + "\n"); return; }
  const was = JSON.parse(fs.readFileSync(file, "utf8")).plans;
  assert.ok(Object.keys(now).length >= 30, `${Object.keys(now).length} plans`);
  assert.deepEqual(Object.keys(now).sort(), Object.keys(was).sort());
  for (const k of Object.keys(was)) assert.equal(now[k], was[k], k);
});
test("gap #42 invariance: the new fields at their defaults (contains, any amount, no other texts, no more tags) change nothing", async () => {
  const { fitsRule } = await import("./compute.js");
  let lines = 0;
  for (const { name, plan: q } of await invariancePlans()) {
    const dflt = q.rules.map((r) => ({ ...r, match: "contains", amount: null, anyOf: [], tags: [] }));
    assert.equal(JSON.stringify(applyRules(dflt, q.transactions)), JSON.stringify(applyRules(q.rules, q.transactions)), name);
    assert.equal(JSON.stringify(applyRules(dflt, q.transactions, { force: true })), JSON.stringify(applyRules(q.rules, q.transactions, { force: true })), name);
    for (const t of q.transactions.slice(0, 120)) q.rules.forEach((r, k) => { assert.equal(fitsRule(dflt[k], t), matchRule(r, t)); assert.equal(fitsRule(r, t), matchRule(r, t)); });
    lines += applyRules(q.rules, q.transactions).changed;
  }
  assert.ok(lines > 1000, `${lines} lines filed across the households`);
});

// ---------------------------------------------------------------- gap #42: how the words match
const tx = (rawPayee, amount = -20, more = {}) => ({ id: rawPayee, payee: more.payee ?? rawPayee, rawPayee, amount, accountId: "chk", category: "", tags: [], ...more });
test("gap #42 match kinds: contains as before; starts with and is exactly read the bank's text and the name shown, noise left out", async () => {
  const { fitsRule, textFits } = await import("./compute.js");
  const coffee = tx("SQ *COFFEE 1234", -4.5), shop = tx("COFFEE HOUSE ANNEX", -6), named = tx("SQ *COFFEE 5678", -4.5, { payee: "Coffee" });
  // contains: any part, as before
  assert.equal(fitsRule({ contains: "coffee", category: "x" }, shop), true);
  // starts with: the description's first words, capitals and codes not counted
  const starts = { contains: "SQ", match: "starts", category: "x" };
  assert.equal(fitsRule(starts, coffee), true); assert.equal(fitsRule(starts, shop), false);
  assert.equal(fitsRule({ contains: "coffee", match: "starts", category: "x" }, shop), true);
  assert.equal(fitsRule({ contains: "coff", match: "starts", category: "x" }, shop), true, "a typed rule: any start, like contains takes any part");
  assert.equal(fitsRule({ contains: "coff", match: "starts", wholeWords: true, category: "x" }, shop), false, "a rule from a bank line: whole words");
  assert.equal(fitsRule({ contains: "coffee house", match: "starts", wholeWords: true, category: "x" }, shop), true);
  // is exactly: the whole description, or the whole name shown, store numbers and dates never counting
  const exact = { contains: "sq *coffee 0000", match: "exact", category: "x" };
  assert.equal(fitsRule(exact, coffee), true, "the store number does not count"); assert.equal(fitsRule(exact, shop), false);
  assert.equal(fitsRule({ contains: "Coffee", match: "exact", category: "x" }, named), true, "the name shown");
  assert.equal(fitsRule({ contains: "Coffee", match: "exact", category: "x" }, shop), false, "not a longer name");
  assert.equal(fitsRule({ contains: "Coffee", match: "exact", category: "x" }, coffee), false, "not with the card service in front");
  // other spellings (a merge): matched the same way
  const both = { contains: "sq coffee", anyOf: ["coffee house annex"], match: "exact", category: "x" };
  assert.equal(fitsRule(both, coffee), true); assert.equal(fitsRule(both, shop), true); assert.equal(fitsRule(both, tx("COFFEE HOUSE")), false);
  assert.equal(fitsRule({ contains: "zzz", anyOf: ["annex"], category: "x" }, shop), true, "contains reads the other texts too");
  // a text with nothing left after cleaning never fits a starts or exact rule; a kind this version cannot read fits nothing
  assert.equal(textFits({ match: "exact" }, "#1234", coffee), false); assert.equal(textFits({ match: "starts" }, "", coffee), false);
  assert.equal(fitsRule({ contains: "coffee", match: "sounds like", category: "x" }, shop), false);
  assert.equal(fitsRule({ contains: "", match: "starts", category: "x" }, shop), false, "no text: no rule, as before");
});

// ---------------------------------------------------------------- gap #42: the amount
test("gap #42 amount kinds: the size of the line in cents (in or out alike), exactly, at least, at most, between either way round", async () => {
  const { amountFits, fitsRule } = await import("./compute.js");
  assert.equal(amountFits(undefined, -15.49), true); assert.equal(amountFits(null, 3), true, "absent or null: any amount");
  assert.equal(amountFits({ is: "exactly", value: 15.49 }, -15.49), true); assert.equal(amountFits({ is: "exactly", value: 15.49 }, -15.5), false);
  assert.equal(amountFits({ is: "exactly", value: 0.1 + 0.2 }, 0.3), true, "compared in cents, so 0.1 + 0.2 is 30 cents");
  assert.equal(amountFits({ is: "exactly", value: 15.49 }, 15.49), true, "money in of the same size: direction says in or out");
  assert.equal(amountFits({ is: "atLeast", value: 100 }, -100), true); assert.equal(amountFits({ is: "atLeast", value: 100 }, -99.99), false);
  assert.equal(amountFits({ is: "atMost", value: 20 }, -20), true); assert.equal(amountFits({ is: "atMost", value: 20 }, -20.01), false);
  assert.equal(amountFits({ is: "between", value: 10, to: 20 }, -10), true); assert.equal(amountFits({ is: "between", value: 10, to: 20 }, -20), true);
  assert.equal(amountFits({ is: "between", value: 20, to: 10 }, -15), true, "either way round"); assert.equal(amountFits({ is: "between", value: 10, to: 20 }, -9.99), false);
  // a condition this version cannot read fits no line (a rule never files by a condition it cannot read)
  for (const bad of [{}, { is: "about", value: 10 }, { is: "exactly" }, { is: "exactly", value: "" }, { is: "exactly", value: "ten" }, { is: "between", value: 10 }, 15]) assert.equal(amountFits(bad, -10), false, JSON.stringify(bad));
  assert.equal(amountFits({ is: "atLeast", value: 1 }, "x"), false, "a line with no amount");
  // with the words: a $15.49 Netflix line, not the $22.99 one
  const r = { contains: "netflix", category: "subscriptions", amount: { is: "exactly", value: 15.49 } };
  assert.equal(fitsRule(r, tx("NETFLIX.COM", -15.49)), true); assert.equal(fitsRule(r, tx("NETFLIX.COM", -22.99)), false);
});

// ---------------------------------------------------------------- gap #42: several actions, in order
test("gap #42 actions and order: a filing rule ends the walk; a rule that only renames or tags does its part and the next one files", () => {
  const lines = [tx("SQ *COFFEE 1234", -4.5), tx("KROGER #0421", -54.12, { tags: ["Food"] }), tx("CORNER MARKET", -12, { category: "groceries" })];
  // one rule doing all three things at once: the category, the name, two tags
  const all = applyRules([{ id: "a", contains: "kroger", category: "groceries", payee: "Kroger", tag: "food", tags: ["Weekly", "food"] }], lines);
  assert.deepEqual([all.txs[1].category, all.txs[1].payee, all.txs[1].tags], ["groceries", "Kroger", ["Food", "weekly"]], "a tag it has already is not added twice");
  assert.equal(all.changed, 1); assert.deepEqual(all.hits, { a: 1 });
  // first match wins: the first filing rule that fits files the line; the one under it is never tried
  const two = applyRules([{ id: "f1", contains: "coffee", category: "dining" }, { id: "f2", contains: "sq", category: "fun", payee: "Square" }], lines);
  assert.equal(two.txs[0].category, "dining"); assert.equal(two.txs[0].payee, "SQ *COFFEE 1234", "the second rule's name is not used"); assert.deepEqual(two.hits, { f1: 1 });
  // a rule that only renames (no category) lets the rule under it file the line, and its name wins over the filing rule's
  const merge = { id: "m", contains: "sq coffee", match: "exact", payee: "Coffee" };
  const w = applyRules([merge, { id: "f", contains: "coffee", category: "dining", payee: "Coffee Shop" }], lines);
  assert.deepEqual([w.txs[0].category, w.txs[0].payee, w.txs[0].rawPayee], ["dining", "Coffee", "SQ *COFFEE 1234"]);
  assert.deepEqual(w.hits, { f: 1, m: 1 }); assert.equal(w.changed, 1);
  // ... but under a filing rule that fits first, it is never reached (the order is the person's)
  const under = applyRules([{ id: "f", contains: "coffee", category: "dining", payee: "Coffee Shop" }, merge], lines);
  assert.equal(under.txs[0].payee, "Coffee Shop"); assert.deepEqual(under.hits, { f: 1 });
  // the first rename-only rule's name wins over a later one's; their tags add up
  const names = applyRules([{ id: "n1", contains: "coffee", payee: "Coffee", tag: "treat" }, { id: "n2", contains: "sq", payee: "Square", tags: ["card"] }], lines);
  assert.deepEqual([names.txs[0].category, names.txs[0].payee, names.txs[0].tags], ["", "Coffee", ["treat", "card"]]);
  assert.deepEqual(names.hits, { n1: 1, n2: 1 }); assert.equal(names.changed, 1);
  // a line already filed: only rules that file nothing reach it (unless forced); a filing rule above does not stop them
  const filed = applyRules([{ id: "f", contains: "corner", category: "fun" }, { id: "n", contains: "corner market", payee: "Corner Market" }], lines);
  assert.deepEqual([filed.txs[2].category, filed.txs[2].payee], ["groceries", "Corner Market"]);
  const forced = applyRules([{ id: "f", contains: "corner", category: "fun" }, { id: "n", contains: "corner market", payee: "Corner Market" }], lines, { force: true });
  assert.deepEqual([forced.txs[2].category, forced.txs[2].payee], ["fun", "CORNER MARKET"], "forced: the filing rule fits first and ends the walk");
  // nothing to do: the line is the same object; tags only
  const same = applyRules([{ id: "n", contains: "coffee", payee: "SQ *COFFEE 1234" }], lines);
  assert.equal(same.txs[0], lines[0]); assert.equal(same.changed, 0); assert.deepEqual(same.hits, {});
  const tagOnly = applyRules([{ id: "t", contains: "kroger", tag: "food" }], lines);
  assert.equal(tagOnly.txs[1], lines[1], "it has the tag already"); 
  assert.deepEqual(applyRules([{ id: "t", contains: "coffee", tag: "treat" }], lines).txs[0].tags, ["treat"]);
  // inputs untouched
  assert.equal(lines[0].payee, "SQ *COFFEE 1234"); assert.equal(lines[0].category, "");
});
test("gap #42 a split purchase under a rename-only rule: renamed, its parts and category kept", () => {
  const split = { id: "s", payee: "BIG BOX STORE 114", amount: -300, category: "groceries", tags: [], splits: [{ category: "shopping", amount: -100 }, { category: "groceries", amount: -200 }] };
  const r = applyRules([{ id: "n", contains: "big box", payee: "Big Box" }, { id: "f", contains: "big box", category: "fun" }], [split], { force: true });
  assert.deepEqual([r.txs[0].payee, r.txs[0].category, r.txs[0].splits], ["Big Box", "groceries", split.splits]);
  assert.equal(r.changed, 1); assert.deepEqual(r.hits, { f: 1, n: 1 });
});
test("gap #42 matchRule is 'would this rule file the line': a rule that only renames files nothing, so Categorize never suggests it", async () => {
  const { fitsRule, ruleFiles } = await import("./compute.js");
  const merge = { id: "m", contains: "netflix", payee: "Netflix" };
  const line = tx("NETFLIX.COM 866", -15.49);
  assert.equal(fitsRule(merge, line), true); assert.equal(ruleFiles(merge), false); assert.equal(matchRule(merge, line), false);
  assert.equal(ruleFiles({ contains: "x", category: "" }), true, "a category of \"\" (only by editing the file) still files, as before");
  const p = emptyPlan();
  p.rules = [merge, { id: "f", contains: "netflix", category: "subscriptions" }];
  p.transactions = [{ ...line, id: "n1" }];
  const { compute: categorize } = await import("../categorize/compute.js");
  assert.deepEqual(categorize(p).groups.map((g) => [g.suggestion?.category, g.suggestion?.why]), [["subscriptions", "a rule matches"]]);
  const d = compute(p);
  assert.deepEqual(d.rules.map((r) => r.matches), [1, 1], "the page counts the lines each rule fits"); assert.equal(d.wouldFix, 1);
  p.rules = [merge];
  assert.equal(compute(p).wouldFix, 0, "a rename alone is not filing: no 'File N now'");
});

// ---------------------------------------------------------------- gap #42: the order
test("gap #42 moveRule: one place up or down, the same list at an end or for an unknown rule", async () => {
  const { moveRule } = await import("./compute.js");
  const rules = [{ id: "a" }, { id: "b" }, { id: "c" }];
  assert.deepEqual(moveRule(rules, "b", -1).map((r) => r.id), ["b", "a", "c"]);
  assert.deepEqual(moveRule(rules, "b", 1).map((r) => r.id), ["a", "c", "b"]);
  assert.equal(moveRule(rules, "a", -1), rules); assert.equal(moveRule(rules, "c", 1), rules); assert.equal(moveRule(rules, "z", 1), rules); assert.equal(moveRule(rules, "b", 0), rules);
  assert.deepEqual(rules.map((r) => r.id), ["a", "b", "c"], "a new list; the old one untouched");
  // the order decides: Kroger's second rule files once it is moved above the first
  const lines = [tx("KROGER #0421", -54.12)];
  const two = [{ id: "r1", contains: "kroger", category: "groceries" }, { id: "r2", contains: "kroger", category: "household" }];
  assert.equal(applyRules(two, lines).txs[0].category, "groceries");
  assert.equal(applyRules(moveRule(two, "r2", -1), lines).txs[0].category, "household");
});

// ---------------------------------------------------------------- gap #42: every sentence
test("gap #42 words: one sentence per case (saved, refused, moved, the order line, a rule's row)", async () => {
  const { savedWords, REFUSED, movedWords, orderWords, amountWords, whenWords, andList } = await import("./compute.js");
  assert.equal(savedWords({ added: true, files: true }), "Rule added.");
  assert.equal(savedWords({ added: false, files: true }), "Rule saved.");
  assert.equal(savedWords({ added: true, files: true, tags: ["trip"] }), "Rule added. It adds #trip to each line it files from now on.");
  assert.equal(savedWords({ added: false, files: true, tags: ["trip", "work"] }), "Rule saved. It adds #trip and #work to each line it files from now on.");
  assert.equal(savedWords({ added: true, files: false, name: "Coffee" }), "Rule added. It shows each line it fits as Coffee; your other rules still pick the category.");
  assert.equal(savedWords({ added: true, files: false, tags: ["trip"] }), "Rule added. It adds #trip to each line it fits; your other rules still pick the category.");
  assert.equal(savedWords({ added: false, files: false, name: "Coffee", tags: ["a", "b", "c"] }), "Rule saved. It shows each line it fits as Coffee and adds #a, #b and #c; your other rules still pick the category.");
  assert.deepEqual(REFUSED, {
    nothing: "Pick a category, a name to show or a tag: a rule needs something to do.",
    noAmount: "Type the amount, or pick “Any amount”.",
    noTo: "Type the second amount for “Between”.",
  });
  assert.equal(movedWords(-1, 0, 5), "Moved up. It is now the first rule, tried before all the others.");
  assert.equal(movedWords(-1, 1, 5), "Moved up. It is now rule 2 of 5.");
  assert.equal(movedWords(1, 4, 5), "Moved down. It is now the last rule, tried after all the others.");
  assert.equal(movedWords(1, 2, 5), "Moved down. It is now rule 3 of 5.");
  assert.equal(orderWords(false), "Rules are tried from the top. The first one that fits a line files it.");
  assert.equal(orderWords(true), "Rules are tried from the top. The first one that fits a line files it. A rule that only renames, like a merge, lets the rules under it file the line.");
  assert.deepEqual([{ is: "exactly", value: 15.49 }, { is: "atLeast", value: 100 }, { is: "atMost", value: 20 }, { is: "between", value: 20, to: 10 }, null, { is: "about", value: 3 }].map(amountWords),
    ["exactly $15.49", "$100 or more", "$20 or less", "$10 to $20", "", "an amount to fix"]);
  assert.equal(whenWords({ contains: "kroger" }), '"kroger"', "as before");
  assert.equal(whenWords({ contains: "amzn", match: "starts" }), 'starts with "amzn"');
  assert.equal(whenWords({ contains: "sq coffee", anyOf: ["coffee", "coffee co"], match: "exact" }), 'exactly "sq coffee", "coffee" or "coffee co"', "critic F6: 'exactly', not 'is'");
  assert.deepEqual([andList([]), andList(["a"]), andList(["a", "b"]), andList(["a", "b", "c"])], ["", "a", "a and b", "a, b and c"]);
});

// ---------------------------------------------------------------- gap #42 on the page
async function rulesPage(plan) {
  const { renderPage, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const r = await renderPage(new URL("./view.js", import.meta.url).href, plan, "2026-11-15");
  const button = (label) => r.root.querySelectorAll("button").find((b) => textOf(b) === label) ?? null;
  const form = () => { const f = r.root.querySelector("form"); if (f) f.reset = () => {}; return f; };
  const set = (f, name, value) => { f.querySelector(`[name="${name}"]`).value = value; };
  const notices = () => r.root.querySelectorAll(".notice.ok").map((n) => textOf(n));
  // the boxes outside "More details (optional)"
  const shown = (f) => f.all().filter((e) => /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !e.closest(".form-more")).map((e) => e.getAttribute("name"));
  return { ...r, button, form, set, notices, shown, textOf };
}
/** The page with a store that keeps what was saved, drawn again on demand (draw() -> a fresh root), as the shell does. */
async function liveRules(plan0) {
  const { FakeElement, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const ui = await import("../../../core/ui/dom.js"), fmt = await import("../../../core/format.js"), { migrate } = await import("../../../core/schema/migrate.js");
  const { render } = await import("./view.js");
  let cur = migrate(structuredClone(plan0));
  const store = { get: () => cur, update: (fn) => { const d = structuredClone(cur); fn(d); cur = d; } };
  return {
    get plan() { return cur; }, textOf,
    draw: () => { const root = new FakeElement("main"); render(root, { ui, fmt: { ...fmt, today: () => "2026-11-15" }, plan: cur, route: { rest: [] }, store }); return root; },
    button: (root, label) => root.querySelectorAll("button").find((b) => textOf(b) === label) ?? null,
    notices: (root) => root.querySelectorAll(".notice.ok").map((n) => textOf(n)),
  };
}
const withRules = (rules, transactions = []) => { const p = emptyPlan(); p.accounts = [{ id: "chk", name: "Checking", type: "checking", balance: 0 }]; p.rules = rules; p.transactions = transactions; return p; };
test("gap #42 on the page: the form opens with three boxes; the new choices wait under More details (optional)", async () => {
  const r = await rulesPage(emptyPlan());
  const f = r.form();
  assert.deepEqual(r.shown(f), ["contains", "category", "payee"]);
  assert.equal(f.querySelector('[name="category"]').hasAttribute("required"), false, "a rule may only rename or tag");
  const more = f.querySelector(".form-more");
  assert.ok(more && !more.hasAttribute("open"));
  assert.match(r.textOf(more), /How the words must match .*Contains them \(usual\).*Starts with them.*Is exactly them.*Capitals, store numbers and dates never count\./);
  assert.match(r.textOf(more), /And the amount is .*Any amount.*Exactly.*At least.*At most.*Between/);
  assert.match(r.textOf(more), /And add tags .*One or more, with commas between/);
  assert.equal(f.querySelector('[name="anyOf"]'), null, "other spellings only on a rule that has them");
});
test("gap #42 on the page: a rule that only renames, a rule on the amount, and every refusal", async () => {
  // only a name: no category key at all, and the green line says the other rules still pick the category
  let r = await rulesPage(emptyPlan()), f = r.form();
  r.set(f, "contains", "sq coffee"); r.set(f, "payee", "Coffee"); r.set(f, "match", "exact");
  f.dispatch("submit");
  const saved = r.saved[0].rules[0];
  assert.equal("category" in saved, false); assert.equal(saved.payee, "Coffee"); assert.equal(saved.match, "exact");
  assert.deepEqual((await rulesPage(r.saved[0])).notices(), ["Rule added. It shows each line it fits as Coffee; your other rules still pick the category."]);
  // the amount, and two tags
  r = await rulesPage(emptyPlan()); f = r.form();
  r.set(f, "contains", "netflix"); r.set(f, "category", "subscriptions"); r.set(f, "amountIs", "exactly"); r.set(f, "amountValue", "15.49"); r.set(f, "tag", "Fun, #Streaming");
  f.dispatch("submit");
  const n = r.saved[0].rules[0];
  assert.deepEqual([n.amount, n.tag, n.tags, "match" in n], [{ is: "exactly", value: 15.49 }, "fun", ["streaming"], false]);
  const again = await rulesPage(r.saved[0]);
  assert.deepEqual(again.notices(), ["Rule added. It adds #fun and #streaming to each line it files from now on."]);
  // (va/a7: a rule made today says "new"; the count reads "N transactions match")
  assert.match(again.text(), /"netflix" → Subscriptions new exactly \$15\.49 · adds #fun, #streaming · 0 transactions match/);
  r = await rulesPage(emptyPlan()); f = r.form();
  r.set(f, "contains", "rent"); r.set(f, "category", "housing"); r.set(f, "amountIs", "between"); r.set(f, "amountValue", "2000"); r.set(f, "amountTo", "1500");
  f.dispatch("submit");
  assert.deepEqual(r.saved[0].rules[0].amount, { is: "between", value: 2000, to: 1500 });
  // refusals: nothing saved (the red line goes at the box: REFUSED, tested above)
  for (const [what, boxes] of [["nothing to do", { contains: "x" }], ["no amount", { contains: "x", category: "fun", amountIs: "atLeast" }],
    ["no second amount", { contains: "x", category: "fun", amountIs: "between", amountValue: "10" }]]) {
    r = await rulesPage(emptyPlan()); f = r.form();
    for (const [k, v] of Object.entries(boxes)) r.set(f, k, v);
    f.dispatch("submit");
    assert.equal(r.saved.length, 0, what);
  }
  // a box its choice hides is not read: a figure left in "Amount" under "Any amount", or in "And up to" under "At least",
  // saves nothing out of sight (critic F2, 2026-11-15)
  r = await rulesPage(emptyPlan()); f = r.form();
  r.set(f, "contains", "x"); r.set(f, "category", "fun"); r.set(f, "amountValue", "10"); r.set(f, "amountTo", "20");
  f.dispatch("submit");
  assert.equal("amount" in r.saved[0].rules[0], false);
  r = await rulesPage(emptyPlan()); f = r.form();
  r.set(f, "contains", "x"); r.set(f, "category", "fun"); r.set(f, "amountIs", "atLeast"); r.set(f, "amountValue", "10"); r.set(f, "amountTo", "20");
  f.dispatch("submit");
  assert.deepEqual(r.saved[0].rules[0].amount, { is: "atLeast", value: 10 });
});
test("critic F2 (2026-11-15): the amount's boxes follow its choice: none under Any amount, one for a figure, two for Between", async () => {
  const r = await rulesPage(emptyPlan()), f = r.form();
  const seen = () => ["amountValue", "amountTo"].filter((k) => { const lab = f.querySelector(`[name="${k}"]`).closest(".field"); return !lab.hidden && lab.style.display !== "none"; });
  const label = (k) => r.textOf(f.querySelector(`[name="${k}"]`).closest(".field").querySelector(".field-label"));
  assert.deepEqual(seen(), [], "Any amount: no empty boxes");
  for (const [kind, want] of [["exactly", ["amountValue"]], ["atLeast", ["amountValue"]], ["atMost", ["amountValue"]], ["between", ["amountValue", "amountTo"]], ["", []]]) {
    r.set(f, "amountIs", kind); f.querySelector('[name="amountIs"]').dispatch("change");
    assert.deepEqual(seen(), want, kind || "any");
  }
  assert.deepEqual([label("amountValue"), label("amountTo")], ["Amount", "And up to"]);
  // a rule on the amount opens with its boxes shown
  const e = await rulesPage(withRules([{ id: "a", contains: "rent", category: "housing", direction: "any", amount: { is: "between", value: 1500, to: 2000 }, hits: 0 }]));
  e.root.querySelectorAll("li").find((li) => li.getAttribute("role") === "button").click();
  const g = e.form();
  assert.deepEqual(["amountValue", "amountTo"].map((k) => g.querySelector(`[name="${k}"]`).closest(".field").style.display), ["", ""]);
  // money in or out reads as a choice, not a fragment (critic F7)
  assert.match(r.textOf(f.querySelector('[name="direction"]').closest(".field")), /^Money In or out Only going out Only coming in$/);
});
test("gap #42 on the page: a rule saved before, opened and saved with nothing changed, is saved with the very same fields", async () => {
  const old = { id: "r1", contains: "kroger", category: "groceries", payee: "Kroger", direction: "out", accountId: "chk", tag: "food", hits: 4, createdAt: "2026-09-01" };
  const r = await rulesPage(withRules([old]));
  r.root.querySelectorAll("li").find((li) => li.getAttribute("role") === "button").click();
  const f = r.form();
  assert.equal(f.querySelector(".form-more").hasAttribute("open"), true, "it holds something (money out only, one account, a tag): open");
  f.dispatch("submit");
  assert.equal(JSON.stringify(r.saved[0].rules[0]), JSON.stringify(old));
});
test("gap #42 on the page: the order line, numbered rows, and Move up keeps the rule's form open with its green line", async () => {
  const rules = [{ id: "a", contains: "kroger", category: "groceries", direction: "any", hits: 0 }, { id: "b", contains: "kroger fuel", category: "transport", direction: "any", hits: 0 }];
  const r = await rulesPage(withRules(rules));
  // (va/a7: a green line left from the test before now sits at the top of "Your rules", before the order line)
  assert.match(r.text(), /Your rules (Rule [^.]*\.[^.]*\. )?Rules are tried from the top\. The first one that fits a line files it\. 1 "kroger" → Groceries .* 2 "kroger fuel" → Car, gas, transit/);
  assert.equal(r.button("Move up"), null, "nothing open yet: no move buttons");
  r.root.querySelectorAll("li").filter((li) => li.getAttribute("role") === "button")[1].click();
  assert.equal(r.button("Move down"), null, "the last rule cannot go down"); assert.ok(r.button("Remove this rule"));
  // the moves sit in one quiet row over the form, Remove under it (critic F4, 2026-11-15)
  const order = r.root.all().filter((x) => x.tagName === "BUTTON" || x.tagName === "FORM").map((x) => (x.tagName === "FORM" ? "form" : r.textOf(x))).filter((x) => ["form", "Move up", "Remove this rule"].includes(x));
  assert.deepEqual(order, ["Move up", "form", "Remove this rule"]);
  r.button("Move up").click();
  assert.deepEqual(r.saved[0].rules.map((x) => x.id), ["b", "a"]);
  const after = await rulesPage(r.saved[0]);
  assert.deepEqual(after.notices(), ["Moved up. It is now the first rule, tried before all the others."]);
  assert.match(after.text(), /Edit rule/); assert.ok(after.button("Move down")); assert.equal(after.button("Move up"), null);
  assert.equal(after.form().querySelector('[name="contains"]').value, "kroger fuel", "the moved rule's own form");
  // a rule that only renames adds the second sentence
  const m = await rulesPage(withRules([{ id: "m", contains: "sq coffee", match: "exact", payee: "Coffee", hits: 0 }, ...rules]));
  assert.match(m.text(), /A rule that only renames, like a merge, lets the rules under it file the line\. 1 exactly "sq coffee" → shown as Coffee/);
});
test("gap #42 S11: after a save only the saved part changes: a move opens nothing else; the rules past six stay folded as they were", async () => {
  const rules = Array.from({ length: 9 }, (_, i) => ({ id: `r${i}`, contains: `shop ${String.fromCharCode(97 + i)}`, category: "fun", direction: "any", hits: 0 }));
  const r = await rulesPage(withRules(rules));
  const part = r.root.querySelector("details[data-part]") ?? r.root.querySelectorAll("details").find((x) => x.dataset?.part === "rules");
  assert.ok(part, "the rules past six behind one row"); assert.equal(part.hasAttribute("open"), false);
  assert.match(r.textOf(part), /^3 more rules/);
  r.root.querySelectorAll("li").filter((li) => li.getAttribute("role") === "button")[2].click();
  r.button("Move down").click();
  const after = await rulesPage(r.saved[0]);
  const parts = after.root.querySelectorAll("details").filter((x) => !x.classList.contains("form-more"));
  assert.deepEqual(parts.map((x) => [x.dataset.part, x.hasAttribute("open")]), [["rules", false]], "no part opened or shut by the save");
  assert.deepEqual(after.notices(), ["Moved down. It is now rule 4 of 9."]);
});

// ---------------------------------------------------------------- gap #42: payee names that look alike, and merging them
const line = (id, payee, amount, more = {}) => ({ id, date: more.date ?? "2026-10-01", amount, payee, rawPayee: more.rawPayee ?? payee.toUpperCase(), accountId: "chk", category: more.category ?? "", tags: more.tags ?? [], note: "", ...more });
const coffeePlan = () => withRules([{ id: "f", contains: "coffee", category: "dining", direction: "any", hits: 0 }], [
  line("c1", "SQ *COFFEE 1234", -4.5, { rawPayee: "SQ *COFFEE 1234", date: "2026-10-02" }),
  line("c2", "SQ *COFFEE 1234", -5.25, { rawPayee: "SQ *COFFEE 1234", date: "2026-10-09", category: "dining" }),
  line("c3", "SQ *COFFEE 1234", -3.75, { rawPayee: "SQ *COFFEE 1234", date: "2026-10-16", tags: ["treat"] }),
  ...[1, 2, 3, 4, 5].map((k) => line(`k${k}`, "Coffee", -4 - k, { rawPayee: `COFFEE ${k}`, date: `2026-10-2${k}`, category: "dining" })),
  line("t1", "Coffee House Annex", -9, { rawPayee: "COFFEE HOUSE ANNEX 77" }),
  line("x1", "Zelle Rivera", -50, { rawPayee: "ZELLE TO RIVERA" }), line("x2", "Zelle Rivera Bo", -60, { rawPayee: "ZELLE TO RIVERA BO" }),
  line("tr", "Coffee", -100, { transferId: "x", category: "transfer" }),
]);
test("gap #42 shopKey: the shop a name stands for, without store numbers, card services, states, or the kind of line", async () => {
  const { shopKey } = await import("./compute.js");
  const cases = { "SQ *COFFEE 1234": "coffee", "Coffee": "coffee", "KROGER #0421 DAYTON OH": "kroger", "Kroger Dayton": "kroger dayton", "PAYPAL *NETFLIX": "netflix",
    "NETFLIX.COM 866-579-7172 CA": "netflix", "TST* PINE STREET DINER": "pine street diner", "AMAZON MKTPL*2K3AB1 AMZN.COM/BILL WA": "amazon mktpl", "POS DEBIT STARBUCKS": "starbucks",
    "Zelle Rivera": "", "Online Transfer to SAV": "", "Card Payment": "", "PAYPAL": "", "#1234": "", "AB 12": "", "": "",
    // critic F3 (2026-11-15): a company ending and an apostrophe never make another shop
    "NETFLIX INC": "netflix", "ACME CORP": "acme", "Acme Widgets LLC": "acme widgets", "TRADER JOE'S": "trader joes", "Trader Joe’s": "trader joes", "Trader Joes #123": "trader joes" };
  for (const [x, want] of Object.entries(cases)) assert.equal(shopKey(x), want, x);
});
test("gap #42 lookAlike: spellings of one shop, grouped; the shop's own tidy name suggested; transfers and people's names left out", async () => {
  const { lookAlike } = await import("./compute.js");
  const g = lookAlike(coffeePlan());
  assert.deepEqual(g, [{ key: "coffee", names: [{ name: "Coffee", count: 5 }, { name: "SQ *COFFEE 1234", count: 3 }], lines: 8, into: "Coffee" }],
    "Coffee House Annex is another shop; the transfer named Coffee is not counted; Zelle lines are people, not shops");
  // a name the app made from a bank text is that text's shop: "Kroger Dayton" (from "KROGER #0421 DAYTON OH") is Kroger; a name
  // that only starts like another is another shop, and a name the person typed is joined by its own words only
  const p = withRules([], [line("a", "Kroger Dayton", -10, { rawPayee: "KROGER #0421 DAYTON OH" }), line("b", "Kroger", -20, { rawPayee: "KROGER #0388" }), line("c", "Kroger", -30, { rawPayee: "KROGER #0388" }),
    line("d", "KROGER FUEL #12", -40, { rawPayee: "KROGER FUEL #12" }), line("e", "Weekly food shop", -80, { rawPayee: "KROGER #0388" }),
    line("f", "Netflix Los Gatos", -15.49, { rawPayee: "NETFLIX.COM LOS GATOS CA" }), line("g", "Netflix", -15.49, { rawPayee: "NETFLIX.COM 866-579-7172 CA" }),
    line("h", "Delta Air", -300, { rawPayee: "DELTA AIR 0062" }), line("i", "Delta", -90, { rawPayee: "DELTA" }), line("j", "Delta Dental", -90, { rawPayee: "DELTA DENTAL" })]);
  const k = lookAlike(p);
  assert.deepEqual(k.map((x) => [x.into, x.names.map((n) => n.name)]), [["Kroger", ["Kroger", "Kroger Dayton"]], ["Netflix", ["Netflix", "Netflix Los Gatos"]]],
    "Kroger Fuel, Delta Air and Delta Dental are other names; the person's own 'Weekly food shop' stays theirs");
  // no tidy name: the rule's name for the most used spelling
  assert.deepEqual(lookAlike(withRules([], [line("a", "SQ *BLUE BOTTLE 1234", -5), line("b", "SQ *BLUE BOTTLE 1234", -5), line("c", "BLUE BOTTLE #9", -6)])).map((x) => x.into), ["Blue Bottle"]);
  assert.deepEqual(lookAlike(withRules([], [line("a", "Coffee", -5), line("b", "Coffee", -6)])), [], "one spelling: nothing to merge");
  assert.deepEqual(lookAlike(emptyPlan()), []);
});
test("gap #42 mergePayees: the lines show one name, amounts dates categories and tags untouched, and a rule at the top keeps new lines that way", async () => {
  const { mergePayees, lookAlike } = await import("./compute.js");
  const before = coffeePlan(), p = structuredClone(before);
  const res = mergePayees(p, { names: ["Coffee", "SQ *COFFEE 1234"], into: "Coffee", id: "m1", today: "2026-11-15" });
  assert.equal(res.renamed, 3);
  assert.deepEqual(p.rules[0], { id: "m1", contains: "sq coffee", match: "exact", payee: "Coffee", direction: "any", hits: 3, createdAt: "2026-11-15" });
  assert.deepEqual(p.rules.slice(1), before.rules, "the other rules as they were, under it");
  p.transactions.forEach((t, i) => {
    const b = before.transactions[i];
    assert.deepEqual([t.id, t.date, t.amount, t.category, t.tags, t.accountId, t.rawPayee], [b.id, b.date, b.amount, b.category, b.tags, b.accountId, b.rawPayee], t.id);
    assert.equal(t.payee, ["c1", "c2", "c3"].includes(t.id) ? "Coffee" : b.payee, t.id);
  });
  assert.deepEqual(lookAlike(p), [], "nothing left to merge");
  // next month's line: the merge names it, and the rule under it still files it
  const next = applyRules(p.rules, [{ id: "n", payee: "SQ *COFFEE 5678", rawPayee: "SQ *COFFEE 5678", amount: -4.5, category: "", accountId: "chk" }]);
  assert.deepEqual([next.txs[0].payee, next.txs[0].category], ["Coffee", "dining"]); assert.deepEqual(next.hits, { f: 1, m1: 1 });
  // a second merge into the same name adds its spelling to that rule
  p.transactions.push(line("z", "COFFEE BAR", -3, { rawPayee: "COFFEE BAR" }));
  const again = mergePayees(p, { names: ["COFFEE BAR"], into: "Coffee", id: "m2" });
  assert.equal(again.rule.id, "m1"); assert.deepEqual(p.rules[0].anyOf, ["coffee bar"]); assert.equal(p.rules[0].hits, 4); assert.equal(p.rules.length, 2);
  // several spellings into a new name: one rule, its other texts in anyOf; nothing to merge: nothing changed
  const q = structuredClone(before);
  mergePayees(q, { names: ["Coffee", "SQ *COFFEE 1234"], into: "Corner Coffee", id: "m3" });
  assert.deepEqual([q.rules[0].contains, q.rules[0].anyOf, q.transactions.filter((t) => t.payee === "Corner Coffee").length], ["coffee", ["sq coffee"], 8]);
  assert.equal(q.transactions.find((t) => t.id === "tr").payee, "Coffee", "a transfer keeps its name");
  const r = structuredClone(before);
  assert.deepEqual(mergePayees(r, { names: ["Coffee"], into: "Coffee", id: "m4" }), { rule: null, renamed: 0 }); assert.deepEqual(r, before);
  assert.deepEqual(mergePayees(r, { names: ["#1234"], into: "Coffee", id: "m5" }), { rule: null, renamed: 0 }, "no line by that name, no letters for a rule");
});
test("gap #42 merge Undo: takes back exactly what the merge did (rule and names), and leaves a change made since", async () => {
  const { mergePayees } = await import("./compute.js");
  const { changesOf, takeBack } = await import("../../../core/ui/undo.js");
  const before = coffeePlan(), p = structuredClone(before);
  mergePayees(p, { names: ["Coffee", "SQ *COFFEE 1234"], into: "Coffee", id: "m1", today: "2026-11-15" });
  const changes = changesOf(before, p);
  const undone = structuredClone(p);
  assert.deepEqual(takeBack(undone, changes), { done: changes.length, kept: 0 });
  assert.deepEqual(undone, before, "the plan exactly as before the merge");
  // the person renamed one line again in between: that line keeps its new name, the rest goes back
  const later = structuredClone(p);
  later.transactions.find((t) => t.id === "c1").payee = "My cafe";
  const r = takeBack(later, changes);
  assert.equal(r.kept, 1); assert.equal(later.transactions.find((t) => t.id === "c1").payee, "My cafe");
  assert.equal(later.transactions.find((t) => t.id === "c2").payee, "SQ *COFFEE 1234"); assert.equal(later.rules[0].id, "f");
});
test("gap #42 words: the merge's lines, its Undo, the refusal and the card's sentence", async () => {
  const { mergedWords, MERGE_UNDONE, chooseRefused, ALIKE_WORDS } = await import("./compute.js");
  assert.equal(mergedWords(3, "Coffee"), "Merged: 3 lines now show as Coffee. A rule keeps new ones that way.");
  assert.equal(mergedWords(1, "Coffee"), "Merged: 1 line now shows as Coffee. A rule keeps new ones that way.");
  assert.equal(mergedWords(3, "Coffee", false), "Merged: 3 lines now show as Coffee.");
  assert.equal(MERGE_UNDONE, "Undone: the lines have their old names again and your rules are as they were.");
  assert.equal(chooseRefused("Coffee"), "Check a name that is not already Coffee.");
  assert.equal(ALIKE_WORDS, "The same shop can come spelled more than one way. Merge them to see one name; amounts and dates stay as they are.");
});
test("gap #42 on the page: 'Payee names that look alike', Merge saved only on the tap, with Undo; Choose the name", async () => {
  const r = await rulesPage(coffeePlan());
  assert.match(r.text(), /Payee names that look alike The same shop can come spelled more than one way\. Merge them to see one name; amounts and dates stay as they are\. Coffee and SQ \*COFFEE 1234 8 lines Merge as “Coffee” Choose the name/);
  assert.equal(r.saved.length, 0, "drawing it saves nothing");
  r.button("Merge as “Coffee”").click();
  assert.equal(r.saved.length, 1);
  const p = r.saved[0];
  assert.deepEqual(p.transactions.filter((t) => t.payee === "Coffee").length, 9); assert.equal(p.rules[0].payee, "Coffee"); assert.equal("category" in p.rules[0], false);
  const after = await rulesPage(p);
  assert.deepEqual(after.notices(), ["Merged: 3 lines now show as Coffee. A rule keeps new ones that way. Undo"], "with its Undo under the words");
  assert.doesNotMatch(after.text(), /Payee names that look alike/, "nothing left to merge: the card goes, the green line stays");
  assert.match(after.text(), /A rule that only renames, like a merge, lets the rules under it file the line\. 1 exactly "sq coffee" → shown as Coffee/);
  // Undo, with a store that keeps what was saved (as the app's does), the page drawn again after each save
  const live = await liveRules(coffeePlan());
  live.button(live.draw(), "Merge as “Coffee”").click();
  const drawn = live.draw();
  assert.equal(live.plan.transactions.filter((t) => t.payee === "Coffee").length, 9);
  live.button(drawn, "Undo").click();
  assert.deepEqual(live.plan.transactions, coffeePlan().transactions); assert.deepEqual(live.plan.rules, coffeePlan().rules, "the plan exactly as before the merge");
  assert.deepEqual(live.notices(live.draw()), ["Undone: the lines have their old names again and your rules are as they were."]);
  assert.match(live.textOf(live.draw()), /Payee names that look alike/, "the names to merge are back");
  // Choose the name: a name box and a tick per spelling, all on; Merge saves
  const c = await rulesPage(coffeePlan());
  assert.equal(c.root.querySelectorAll("form").length, 0, "the add form is folded (a rule is on file) and no choose form yet");
  c.button("Choose the name").click();
  const f = c.root.querySelectorAll("form").find((x) => x.querySelector('[name="into"]'));
  assert.equal(f.querySelector('[name="into"]').value, "Coffee"); assert.deepEqual([f.querySelector('[name="n0"]').checked, f.querySelector('[name="n1"]').checked], [true, true]);
  assert.match(c.textOf(f), /Show them all as .*Coffee \(5 lines\) .*SQ \*COFFEE 1234 \(3 lines\)/);
  f.querySelector('[name="n1"]').checked = false;
  f.dispatch("submit");
  assert.equal(c.saved.length, 0, "only Coffee ticked, already Coffee: refused");
  f.querySelector('[name="n1"]').checked = true; f.querySelector('[name="into"]').value = "Corner Coffee";
  f.dispatch("submit");
  assert.equal(c.saved[0].transactions.filter((t) => t.payee === "Corner Coffee").length, 8);
  assert.deepEqual((await rulesPage(c.saved[0])).notices(), ["Merged: 8 lines now show as Corner Coffee. A rule keeps new ones that way. Undo"]);
});
test("gap #42 Categorize keeps a merged name when it files the payee (filing never undoes a merge)", async () => {
  const { renamedTo, mergePayees } = await import("./compute.js");
  const p = withRules([], [line("a", "Kroger Dayton", -50, { rawPayee: "KROGER #0421 DAYTON OH" }), line("b", "Kroger", -20, { rawPayee: "KROGER #0388" })]);
  mergePayees(p, { names: ["Kroger Dayton", "Kroger"], into: "Kroger Store", id: "m" });
  assert.equal(renamedTo(p.rules, p.transactions[0]), "Kroger Store"); assert.equal(renamedTo([], p.transactions[0]), null);
  // the Categorize page as the shell draws it (its AI helper answering nothing), a category picked on the merged payee's row
  const { FakeElement, textOf } = await import("../../../qa/fixtures/fake-dom.mjs");
  const ui = await import("../../../core/ui/dom.js"), fmt = await import("../../../core/format.js"), { migrate } = await import("../../../core/schema/migrate.js");
  const { render } = await import("../categorize/view.js");
  const plan = migrate(structuredClone(p)), saved = [], root = new FakeElement("main");
  render(root, { ui, fmt: { ...fmt, today: () => "2026-11-15" }, plan, route: { rest: [], query: {} }, view: { build: false }, live: { ai: false },
    ai: { settings: async () => ({ provider: "none" }), status: async () => "off" }, store: { get: () => plan, update: (fn) => { const d = structuredClone(plan); fn(d); saved.push(d); } } });
  await new Promise((r) => setTimeout(r, 0));
  const sel = root.querySelectorAll("select").find((s) => /Kroger Store/.test(s.getAttribute("aria-label") ?? ""));
  assert.ok(sel, textOf(root));
  sel.value = "groceries"; sel.dispatch("change");
  const filed = saved[0].transactions.filter((t) => t.category === "groceries");
  assert.ok(filed.length >= 1); for (const t of filed) assert.equal(t.payee, "Kroger Store");
});

// ---------------------------------------------------------------- gap #42 critics' findings (2026-11-15)
test("critic F1 (person): Move up / Move down keeps what was typed in the rule's form (not saved) and its More details as it was", async () => {
  const rules = [{ id: "a", contains: "power", category: "utilities", direction: "out", hits: 0 }, { id: "b", contains: "corner", category: "dining", payee: "Corner Coffee", direction: "any", hits: 0 }];
  const live = await liveRules(withRules(rules));
  let root = live.draw();
  root.querySelectorAll("li").filter((li) => li.getAttribute("role") === "button")[1].click();
  let f = root.querySelector("form");
  f.querySelector('[name="payee"]').value = "Corner Cafe EDITED";
  f.querySelector(".form-more").setAttribute("open", "");   // the person opened More details
  f.querySelector('[name="tag"]').value = "treat";
  f.querySelector('[name="amountIs"]').value = "atMost";
  f.querySelector('[name="amountValue"]').value = "12.5";
  live.button(root, "Move up").click();
  assert.deepEqual(live.plan.rules.map((x) => x.id), ["b", "a"]);
  assert.equal(live.plan.rules[0].payee, "Corner Coffee", "a move saves the order only");
  root = live.draw();
  assert.deepEqual(live.notices(root), ["Moved up. It is now the first rule, tried before all the others."]);
  f = root.querySelector("form");
  assert.deepEqual(["payee", "tag", "amountIs", "contains"].map((k) => f.querySelector(`[name="${k}"]`).value), ["Corner Cafe EDITED", "treat", "atMost", "corner"]);
  assert.equal(Number(String(f.querySelector('[name="amountValue"]').value).replace(/[^\d.]/g, "")), 12.5);
  assert.equal(f.querySelector(".form-more").hasAttribute("open"), true, "More details stays open");
  assert.ok(live.button(root, "Move down")); assert.equal(live.button(root, "Move up"), null);
  // Save changes then saves what was typed
  f.reset = () => {};
  f.dispatch("submit");
  assert.deepEqual([live.plan.rules[0].payee, live.plan.rules[0].tag, live.plan.rules[0].amount], ["Corner Cafe EDITED", "treat", { is: "atMost", value: 12.5 }]);
  // opening another rule after a move shows that rule as saved, nothing carried over
  root = live.draw();
  root.querySelectorAll("li").filter((li) => li.getAttribute("role") === "button")[1].click();
  assert.equal(root.querySelector("form").querySelector('[name="contains"]').value, "power");
  assert.equal(root.querySelector("form").querySelector('[name="tag"]').value, "");
});
test("critic F2 (money): 'File N now' changes only the lines it files; a filed line keeps its name, one typed by hand too", async () => {
  const { fileOpen } = await import("./compute.js");
  const tx = (id, payee, more = {}) => ({ id, date: "2026-10-01", payee, rawPayee: payee, amount: -9, accountId: "chk", category: "", tags: [], ...more });
  const lines = [tx("1", "Kroger Dayton", { rawPayee: "KROGER #0421 DAYTON OH", category: "groceries" }), tx("2", "Mom's groceries", { rawPayee: "KROGER #0421 DAYTON OH", category: "groceries" }),
    tx("3", "Gym", {}), tx("4", "KROGER #0421 DAYTON OH", {}), tx("5", "Corner Cafe", {})];
  // a rule that only renames (a merge's, or one typed with no category) above two that file
  const rules = [{ id: "m", contains: "kroger dayton oh", match: "exact", payee: "Kroger", direction: "any", hits: 0 }, { id: "c", contains: "cafe", payee: "Cafe", tag: "treat", direction: "any", hits: 0 },
    { id: "g", contains: "gym", category: "fitness", direction: "any", hits: 0 }, { id: "k", contains: "kroger", category: "groceries", direction: "any", hits: 0 }];
  const r = fileOpen(rules, lines);
  const by = Object.fromEntries(r.txs.map((t) => [t.id, t]));
  assert.equal(by["1"], lines[0], "filed: the very same object"); assert.equal(by["2"], lines[1], "a name typed by hand stays");
  assert.equal(by["5"], lines[4], "no rule files it: a rename alone is not filing");
  assert.deepEqual([by["3"].category, by["4"].category, by["4"].payee], ["fitness", "groceries", "Kroger"], "the lines it files, named by the merge on the way");
  assert.equal(r.changed, 2); assert.deepEqual(r.hits, { g: 1, k: 1, m: 1 });
  assert.equal(r.changed, compute(withRules(rules, lines)).wouldFix, "the button's count is what it does");
  // with no rule that only renames it is the old run, byte for byte
  const old = rules.slice(2);
  assert.deepEqual(fileOpen(old, lines), applyRules(old, lines));
  // on the page
  const page = await rulesPage(withRules(rules, lines));
  page.button("File these 2 now").click();   // (va/a7: the button's words in the first card)
  const saved = Object.fromEntries(page.saved[0].transactions.map((t) => [t.id, t]));
  assert.deepEqual([saved["1"].payee, saved["2"].payee, saved["5"].payee, saved["4"].payee], ["Kroger Dayton", "Mom's groceries", "Corner Cafe", "Kroger"]);
  assert.deepEqual((await rulesPage(page.saved[0])).notices(), ["Filed 2 transactions by your rules."]);
});
test("critic F1 (money): the AI categorizer never gives a rule that only renames a category; it adds a rule of its own", async () => {
  const ai = await import("../../ai/categorizer/compute.js");
  const p = withRules([{ id: "m", contains: "kroger", match: "exact", payee: "Kroger Store", direction: "any", hits: 3 }],
    [{ id: "9", date: "2026-10-01", payee: "KROGER 0999", rawPayee: "KROGER 0999", amount: -9, accountId: "chk", category: "" }]);
  const res = ai.applyChoices(p, [{ key: "k", ids: ["9"], rawPayee: "KROGER 0999", category: "groceries" }], { uid: () => "new", today: "2026-11-15" });
  assert.deepEqual(p.rules[0], { id: "m", contains: "kroger", match: "exact", payee: "Kroger Store", direction: "any", hits: 3 }, "the rename rule as it was");
  assert.deepEqual([res.rulesChanged, res.rulesAdded], [[], 1]);
  assert.deepEqual([p.rules[1].id, p.rules[1].category, ruleFiles(p.rules[1])], ["new", "groceries", true]);
  assert.equal(p.transactions[0].category, "groceries");
  // the next import: the rename rule names the line, the AI's rule files it
  const next = applyRules(p.rules, [{ id: "n", payee: "KROGER 1234", rawPayee: "KROGER 1234", amount: -5, accountId: "chk", category: "" }]);
  assert.deepEqual([next.txs[0].payee, next.txs[0].category], ["Kroger Store", "groceries"]);
});
test("critic F3 (person): every spelling of one shop in one record: NETFLIX INC with Netflix and NETFLIX.COM; TRADER JOE'S with Trader Joes #123", async () => {
  const { lookAlike, mergePayees } = await import("./compute.js");
  const p = withRules([], [line("a", "NETFLIX.COM 8871", -15.49, { rawPayee: "NETFLIX.COM 8871" }), line("b", "Netflix", -15.49, { rawPayee: "Netflix" }), line("c", "NETFLIX INC", -15.49, { rawPayee: "NETFLIX INC" }),
    line("d", "Trader Joes #123", -42.1, { rawPayee: "Trader Joes #123" }), line("e", "TRADER JOE'S", -55.2, { rawPayee: "TRADER JOE'S" }), line("f", "Corner Coffee", -4.5, { rawPayee: "Corner Coffee" }),
    line("g", "Power Co", -120, { rawPayee: "Power Co" }), line("h", "Payroll Acme", 2500, { rawPayee: "Payroll Acme" })]);
  const g = lookAlike(p);
  assert.deepEqual(g.map((x) => [x.into, x.names.map((n) => n.name)]), [["Netflix", ["Netflix", "NETFLIX INC", "NETFLIX.COM 8871"]], ["Trader Joes", ["TRADER JOE'S", "Trader Joes #123"]]]);
  // one tap merges all three: nothing is left over that the person would think was done
  const q = structuredClone(p);
  mergePayees(q, { names: g[0].names.map((n) => n.name), into: "Netflix", id: "m" });
  assert.deepEqual(q.transactions.filter((t) => /netflix/i.test(t.rawPayee)).map((t) => t.payee), ["Netflix", "Netflix", "Netflix"]);
  assert.deepEqual(lookAlike(q).map((x) => x.into), ["Trader Joes"]);
  assert.deepEqual([q.rules[0].contains, q.rules[0].anyOf], ["netflix inc", ["netflix"]]);
});
test("critic F1 (money): after a merge, the AI categorizer keeps the merged name and adds its own filing rule under the merge", async () => {
  const { mergePayees } = await import("./compute.js");
  const ai = await import("../../ai/categorizer/compute.js");
  const filed = { category: "groceries" };
  const p = withRules([], [line("1", "Kroger", -4, { rawPayee: "Kroger", ...filed }), line("2", "Kroger Dayton", -5, { rawPayee: "KROGER #0421 DAYTON OH", ...filed }), line("3", "Kroger Dayton", -7, { rawPayee: "KROGER #0421 DAYTON OH", ...filed })]);
  mergePayees(p, { names: ["Kroger", "Kroger Dayton"], into: "Kroger Store", id: "m" });
  const merge = structuredClone(p.rules[0]);
  p.transactions.push(line("9", "KROGER 0999", -9, { rawPayee: "KROGER 0999" }));
  // the AI page's row says what the name will be
  const row = ai.review(p, ai.groupsFor(p, "open"), { kroger: { category: "groceries", confidence: 0.9 } }).rows.find((r) => r.ids.includes("9"));
  assert.equal(row.rename, "Kroger Store");
  const res = ai.applyChoices(p, [{ key: "k", ids: ["9"], rawPayee: "KROGER 0999", category: "groceries" }], { uid: () => "new", today: "2026-11-15" });
  assert.deepEqual(p.rules[0], merge, "the merge's rule only renames, as it did");
  assert.deepEqual([res.rulesChanged, res.rulesAdded, p.rules.length, p.rules[1].category], [[], 1, 2, "groceries"]);
  assert.deepEqual([p.transactions[3].payee, p.transactions[3].category], ["Kroger Store", "groceries"]);
  // the merged lines themselves are never renamed by the AI's choice either
  const all = ai.applyChoices(p, [{ key: "k2", ids: ["1", "2"], rawPayee: "KROGER #0421 DAYTON OH", category: "dining" }], { uid: () => "new2", today: "2026-11-15" });
  assert.deepEqual(p.transactions.slice(0, 2).map((t) => [t.payee, t.category]), [["Kroger Store", "dining"], ["Kroger Store", "dining"]]);
  assert.deepEqual(all.rulesChanged.filter((c) => c.contains === merge.contains), []);
});
