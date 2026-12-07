// qa/first-view-lib.mjs -- the first-view check (docs/OPTIONAL.md, check N): every usable page's view.js drawn in Node with
// the real UI kit on the stand-in DOM (qa/fixtures/fake-dom.mjs), for four invented households, and what a person meets
// before any tap counted: everything outside a shut <details>, in the phone markup. Budgets per kind of page and the
// pages' kinds live in tests/first-view.kinds.mjs; the counts a page may not rise above in tests/first-view.known.json.
//
//   tests/first-view/1..6.test.mjs   six shards of `npm test` (defineShard below), run side by side by node --test
//   node qa/first-view-node.mjs      every page in one run: a table, the totals, and --write to rewrite the counts file
//
// What it draws: the page as it opens for someone who has opened nothing (planner.more empty, every switch off, the
// route's query empty), for `family`, `renterDebt`, `retiredCouple` (qa/fixtures) and the empty plan; the path's steps
// once more with ?guide=plan; the steps that open a section once more with their guide in the address. The clock is
// held at TODAY so a count never rises because the calendar moved.
//
// What it counts, outside every shut <details> (.only-wide, .vh, [hidden], aria-hidden, display:none, option, style,
// script skipped): words; money and percent figures; boxes a person types in or picks from (not ticks, files or
// buttons); .stat tiles; filled buttons (a button, a.btn or submit whose background is the accent once core/ui/base.css,
// the page's own <style> and its inline style are applied, as qa/first-view.mjs reads it in a browser; a chip is not one);
// sections that open (parts; wave 1's form line "More details (optional)" counted apart); list rows; and, reported
// only, the words behind shut sections (proof that nothing was deleted).
//
// The structure checks (S1..S19, docs/OPTIONAL.md section 13): structure(root, ...) for one drawing; S8, S9, S13, S14, S16 need
// more than one drawing and run in measurePage; S17 ("More on this": wayOn on each household's drawing, nowhereNext once
// per page), S18 (one filled button: oneAction on each household's drawing) and S19 (the first card: firstCard on each
// household's drawing, at most FIRST_CARD.words words under its headline) run there too.
//
// Each node --test file is its own process: the globals set here (the stand-in DOM, a held clock, location) never reach
// another file's tests.
import { FakeElement, fullSelectors, specificity } from "./fixtures/fake-dom.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// every element knows real selectors here: a page's own querySelector(".form-actions button[type=submit]") finds what a
// browser finds (the stand-in alone matches only ".a", [k="v"] and a tag)
fullSelectors();
export const TODAY = "2026-11-13";
export const HOUSEHOLDS = ["family", "renterDebt", "retiredCouple", "empty"];
export const PLAN_HOUSEHOLDS = ["family", "renterDebt", "retiredCouple"];
const KNOWN_FILE = path.join(ROOT, "tests", "first-view.known.json");

// ---------------------------------------------------------------- the stand-in browser around a page
{
  const Real = Date, AT = new Real(`${TODAY}T12:00:00`).getTime();
  // new Date() and Date.now() say TODAY at noon; a date with arguments is a real date
  class HeldDate extends Real { constructor(...a) { if (a.length) super(...a); else super(AT); } static now() { return AT; } }
  globalThis.Date = HeldDate;
  const loc = { hash: "", search: "", href: "http://localhost/", pathname: "/", origin: "http://localhost", host: "localhost", replace() { }, assign() { }, reload() { } };
  globalThis.location = globalThis.location ?? loc;
  const g = globalThis;
  Object.assign(g.window, { location: g.location, scrollTo() { }, scrollBy() { }, innerHeight: 844, innerWidth: 390, scrollY: 0, matchMedia: () => ({ matches: false, addEventListener() { }, removeEventListener() { } }) });
  g.matchMedia = g.matchMedia ?? g.window.matchMedia;
  g.scrollTo = g.scrollTo ?? (() => { }); g.scrollY = g.scrollY ?? 0; g.innerHeight = g.innerHeight ?? 844; g.innerWidth = g.innerWidth ?? 390;
  g.addEventListener = g.addEventListener ?? (() => { }); g.removeEventListener = g.removeEventListener ?? (() => { });
  g.requestAnimationFrame = g.requestAnimationFrame ?? ((f) => setTimeout(f, 0));
  Object.assign(g.document, { getElementById: () => null, addEventListener() { }, removeEventListener() { }, querySelectorAll: () => [], activeElement: null });
}

// ---------------------------------------------------------------- the app, loaded once per process
let APP = null;
let RESTING = [];   // the pages a guide never sends anyone on from (modules/overview/guide/compute.js), read by loadApp
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
export async function loadApp() {
  if (APP) return APP;
  const [ui, fmt, { migrate, emptyPlan }, { GROUPS }, viewMod, est, registry, { familyPlan }, { renterDebtPlan }, { retiredCouplePlan }, journeys] = await Promise.all([
    imp("core/ui/dom.js"), imp("core/format.js"), imp("core/schema/migrate.js"), imp("core/groups.js"), imp("core/view.js"), imp("core/estimate/index.js"),
    imp("modules/registry.js").then((m) => m.default), imp("qa/fixtures/family-plan.mjs"), imp("qa/fixtures/renter-debt-plan.mjs"), imp("qa/fixtures/retired-couple-plan.mjs"),
    imp("modules/overview/guide/journeys.js")]);
  const { RESTING: resting } = await imp("modules/overview/guide/compute.js");
  RESTING = resting ?? [];
  const modules = new Map();
  const loadErrors = {};
  for (const e of registry) {
    try { const m = (await e.load()).default; m.id = e.id; m.group = e.group; modules.set(`${e.group}/${e.id}`, m); }
    catch (err) { loadErrors[`${e.group}/${e.id}`] = String(err.message); }
  }
  const usable = [...modules.values()].filter((m) => m.status !== "planned" && !m.placeholder).map((m) => `${m.group}/${m.id}`).sort();
  const GUESS = est.mergeEstimators([...modules.values()].map((m) => ({ from: `${m.group}/${m.id}`, estimators: m.estimators, tables: m.guessTables })));
  const raw = { family: () => familyPlan(TODAY), renterDebt: () => renterDebtPlan(), retiredCouple: () => retiredCouplePlan(), empty: () => emptyPlan() };
  const plans = Object.fromEntries(Object.entries(raw).map(([k, f]) => [k, migrate(structuredClone(f()))]));
  APP = { ui, fmt, migrate, GROUPS, viewMod, est, GUESS, modules, usable, loadErrors, plans, journeys: journeys.JOURNEYS, PATH_ID: journeys.PATH_ID };
  return APP;
}
export const planOf = (who) => structuredClone(APP.plans[who]);

// a page's error after its draw (a promise it did not wait for) is said against the page being drawn; one that comes
// later still is kept in `lateAfter` with the last page drawn (the shard prints them)
let drawing = null, lastKey = "";
export const lateAfter = [];
const late = (e) => { const msg = String(e?.message ?? e).slice(0, 160); if (drawing) drawing.late.push(msg); else lateAfter.push(`${lastKey}: ${msg}`); };
process.on("unhandledRejection", late);
process.on("uncaughtException", late);
// A page may fill itself in a moment after its first paint (a timer of a few milliseconds: Diagnostics runs every
// page's sums 30 ms later). While a page draws, its short timers (600 ms or less, and the ones they set) are kept in
// `timers`, and the drawing is counted once they have all run, at most SETTLE_MS later. A longer one (a green line
// taken away after 4 s) is the page's own business and not waited for.
// SETTLE_MS is counted in this process's own processor time, not on the wall clock: on a machine busy with other work a
// page still working out a figure (Will the money last?'s bad-run answer) was counted half drawn and failed a rule it
// passes on a quiet one ("What this answer rests on holds 0 figures", seen in three checkers' runs). SETTLE_WALL_MS is
// the wall-clock stop for a page that never comes to rest.
const realSetTimeout = globalThis.setTimeout, realClearTimeout = globalThis.clearTimeout;
let timers = null;
const owner = new Map();
globalThis.setTimeout = function (fn, ms = 0, ...a) {
  if (!timers || typeof fn !== "function" || !(Number(ms) <= 600)) return realSetTimeout(fn, ms, ...a);
  const set = timers;
  const id = realSetTimeout((...x) => { set.delete(id); owner.delete(id); fn(...x); }, ms, ...a);
  set.add(id); owner.set(id, set);
  return id;
};
globalThis.clearTimeout = function (id) { owner.get(id)?.delete(id); owner.delete(id); return realClearTimeout(id); };
export const SETTLE_MS = 3000, SETTLE_WALL_MS = 20000;
const cpuMs = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const tick = (ms = 0) => new Promise((r) => realSetTimeout(r, ms));
const AI_DEFAULTS = { provider: "ollama", host: "127.0.0.1", port: 11434, model: "", baseUrl: "", apiKey: "", source: "defaults" };

/**
 * draw(key, who, { query, boxes }) -> { root, ctx, calls, late, error, ms }: the page's render(root, ctx) with a ctx built
 * as the shell builds it (core/app.js makeCtx), the plan migrated as the store holds it, store.update recorded (never
 * applied, never redrawn), ctx.computeRemote answered after the page's first paint as the shell does, and the drawing
 * awaited until every answer it asked for has been drawn. `boxes`: every form's "More details (optional)" open (the
 * kit's setMoreOpen, the switch "Show every box in forms").
 */
export async function draw(key, who, { query = {}, boxes = false } = {}) {
  const app = await loadApp();
  const m = app.modules.get(key);
  const t0 = performance.now();
  const plan = planOf(who);
  const calls = { update: 0, redraw: 0, go: 0, saved: [] };
  const waits = new Set();
  const safe = (mm, params) => { if (typeof mm?.compute !== "function") return null; try { return mm.compute(plan, params ?? {}); } catch (e) { return { error: String(e) }; } };
  const store = {
    get: () => plan, update: (fn) => { calls.update++; const d = structuredClone(plan); try { fn(d); } catch { } calls.saved.push(JSON.stringify(d)); },
    backend: () => "local", sandbox: () => true, replace() { }, syncState: () => ({ state: "local" }), eraseDevice() { },
  };
  const ctx = {
    route: { group: m.group, id: m.id, rest: [], query: { ...query } }, plan, store, ui: app.ui, fmt: app.fmt, GROUPS: app.GROUPS, modules: app.modules,
    api: { base: () => "", health: null, ready: () => Promise.resolve(false), headers: () => ({}) },
    // the AI helper as a phone with no computer finds it (core/ai.js): nothing set up, nothing reached
    ai: { settings: async () => ({ ...AI_DEFAULTS }), status: async () => "unreachable", models: async () => { throw new Error("No AI helper is set up on this device."); },
      chat: async () => { throw new Error("No AI helper is set up on this device."); }, set() { }, planSummary: () => "" },
    // every page as its manifest has it (core/features.js with nothing switched on this device or the computer)
    features: { key: (x) => `${x.group}/${x.id}`, enabled: (x) => x.enabledByDefault !== false, set() { }, sourceOf: () => "default", overrides: {} }, isReady: (x) => x.status !== "planned",
    view: app.viewMod.view, live: app.viewMod.reach, shown: (x) => app.viewMod.shown(x, (y) => y.status !== "planned"),
    computeOf: (k, params) => { const mm = app.modules.get(k); return mm ? safe(mm, params) : null; },
    computeRemote: (k, params) => {
      const mm = app.modules.get(k);
      const p = (async () => { await tick(); return mm ? safe(mm, params) : null; })();
      waits.add(p); p.finally(() => waits.delete(p)).catch(() => { });
      return p;
    },
    go: () => { calls.go++; }, layer: () => () => { }, back: () => false, redraw: () => { calls.redraw++; },
    guess: (k, { plan: on, ...opts } = {}) => { try { return app.est.estimate(on && typeof on === "object" ? on : plan, k, { estimators: app.GUESS.estimators, tables: app.GUESS.tables, today: app.fmt.today(), ...opts }); } catch { return null; } },   // (opts.plan: a draft, as core/app.js)
    openSearch() { }, cameFrom: () => null, replace() { }, announce() { }, module: m,
  };
  { let got = false, val = null; Object.defineProperty(ctx, "derived", { configurable: true, enumerable: true, get: () => { if (!got) { got = true; val = safe(m); } return val; }, set: (v) => { got = true; val = v; } }); }
  const root = new FakeElement("div");
  root.dataset.page = key;
  const me = { late: [] };
  drawing = me; lastKey = key;
  app.ui.setMoreOpen?.(!!boxes);
  let error = null, unsettled = false;
  const mine = (timers = new Set());
  try {
    await m.render(root, ctx);
    const until = cpuMs() + SETTLE_MS, wallUntil = performance.now() + SETTLE_WALL_MS;
    for (let i = 0; ; i++) {
      if (waits.size) await Promise.allSettled([...waits]);
      if (!waits.size && !mine.size && i >= 1) break;   // one turn of the event loop has run every promise the draw started
      if (cpuMs() > until || performance.now() > wallUntil) { unsettled = true; break; }
      await tick(mine.size ? 2 : 0);
    }
  } catch (e) { error = String(e?.message ?? e).slice(0, 160); }
  finally { app.ui.setMoreOpen?.(false); if (timers === mine) timers = null; }
  if (drawing === me) drawing = null;
  return { root, ctx, calls, late: me.late, error, unsettled, ms: performance.now() - t0 };
}

// ---------------------------------------------------------------- what a person meets before any tap
const classes = (el) => String(el.className ?? "").split(/\s+/).filter(Boolean);
const has = (el, c) => !!el && classes(el).includes(c);
const isEl = (n) => n instanceof FakeElement;
const isOpen = (el) => el.hasAttribute("open");
/** Not drawn on a phone, or never seen: skipped with everything inside. */
export function unseen(el) {
  if (el.hidden || el.hasAttribute("hidden") || /^(OPTION|STYLE|SCRIPT|TEMPLATE|NOSCRIPT)$/.test(el.tagName)) return true;
  if (has(el, "only-wide") || has(el, "vh")) return true;
  if (el.getAttribute("aria-hidden") === "true") return true;
  return el.style?.display === "none";
}
const BOX_TYPES_NOT = new Set(["checkbox", "radio", "hidden", "file", "submit", "button", "reset", "image"]);
export const isBox = (el) => (el.tagName === "INPUT" && !BOX_TYPES_NOT.has(el.getAttribute("type") ?? "text")) || el.tagName === "SELECT" || el.tagName === "TEXTAREA";
// ---- filled buttons, as a person sees them: a button, a.btn or submit whose background after the cascade (core/ui/base.css,
// then the page's own <style>, then its inline style) is the accent; a chip that is on is a choice, not an action
const BASE_CSS = (() => { try { return fs.readFileSync(path.join(ROOT, "core", "ui", "base.css"), "utf8"); } catch { return ""; } })();
/** Does an @media condition hold on a phone 390 px wide, light, touch? */
const onPhone = (cond) => cond.split(/\s*,\s*/).some((one) => one.split(/\s+and\s+/i).every((c) => {
  const t = c.trim().toLowerCase();
  if (t === "screen" || t === "all" || t === "only screen") return true;
  let m = /\(\s*min-width\s*:\s*([\d.]+)px\s*\)/.exec(t); if (m) return 390 >= Number(m[1]);
  m = /\(\s*max-width\s*:\s*([\d.]+)px\s*\)/.exec(t); if (m) return 390 <= Number(m[1]);
  if (/\(\s*pointer\s*:\s*coarse\s*\)|\(\s*hover\s*:\s*none\s*\)|\(\s*prefers-color-scheme\s*:\s*light\s*\)/.test(t)) return true;
  return false;   // print, dark, reduced motion, a fine pointer ...
}));
/** The rules of a style sheet that set a background: [{ sel, spec, bg }], in order; @media kept when it holds on a phone. */
export function backgroundRules(css) {
  const out = [];
  const text = String(css).replace(/\/\*[\s\S]*?\*\//g, "");
  const walk = (src, on) => {
    let i = 0;
    while (i < src.length) {
      const open = src.indexOf("{", i); if (open < 0) break;
      const head = src.slice(i, open).trim();
      let depth = 1, j = open + 1; for (; j < src.length && depth; j++) { if (src[j] === "{") depth++; else if (src[j] === "}") depth--; }
      const body = src.slice(open + 1, j - 1);
      if (head.startsWith("@media")) walk(body, on && onPhone(head.slice(6)));
      else if (head.startsWith("@supports")) walk(body, on);
      else if (!head.startsWith("@") && on) {
        let bg = null;
        for (const d of body.split(";")) { const m = /^\s*(background(?:-color)?)\s*:\s*(.+?)\s*$/i.exec(d); if (m) bg = m[2].replace(/\s*!important$/, ""); }
        if (bg !== null) for (const sel of head.split(",")) out.push({ sel: sel.trim(), spec: specificity(sel.trim()), bg });
      }
      i = j;
    }
  };
  walk(text, true);
  return out;
}
const BASE_RULES = backgroundRules(BASE_CSS);
const rulesOf = new WeakMap();
const topOf = (el) => { let e = el; while (e.parentNode) e = e.parentNode; return e; };
/** The background a browser would give el, as the CSS value ("var(--accent)", "none", "var(--panel)" ...), or "". */
export function backgroundOf(el) {
  const inline = el.style?.background ?? el.style?.backgroundColor;
  if (inline !== undefined && inline !== null && inline !== "") return String(inline);
  const top = topOf(el);
  let rules = rulesOf.get(top);
  if (!rules) { rules = [...BASE_RULES]; for (const st of [top, ...top.all()].filter((e) => e.tagName === "STYLE")) rules.push(...backgroundRules(st.textContent)); rulesOf.set(top, rules); }
  let best = null, bestAt = -1;
  rules.forEach((r, at) => {
    if (!el.matches(r.sel)) return;
    if (!best || r.spec[0] > best.spec[0] || (r.spec[0] === best.spec[0] && (r.spec[1] > best.spec[1] || (r.spec[1] === best.spec[1] && (r.spec[2] > best.spec[2] || (r.spec[2] === best.spec[2] && at > bestAt)))))) { best = r; bestAt = at; }
  });
  return best ? best.bg : "";
}
export const isFilled = (el) => (el.tagName === "BUTTON" || (el.tagName === "A" && has(el, "btn")) || (el.tagName === "INPUT" && el.getAttribute("type") === "submit"))
  && !el.disabled && !has(el, "chip") && !el.closest(".chips") && /^var\(--accent\)$/.test(backgroundOf(el).trim());
export const FIG = /(\$\s?\d[\d,]*(\.\d+)?|\d[\d,.]*\s?%)/g;
const wordsIn = (t) => t.split(" ").filter((x) => /[A-Za-z0-9]/.test(x)).length;
const squeeze = (s) => String(s).replace(/\s+/g, " ").trim();
/** The text nodes and elements under root in order, with whether each sits behind a shut section. */
function walk(root, fn) {
  const go = (n, shut) => {
    if (!isEl(n)) { fn(n, shut, true); return; }
    if (unseen(n)) return;
    fn(n, shut, false);
    if (n.tagName === "DETAILS") { const open = isOpen(n); for (const k of n.childNodes) go(k, shut || (!open && !(isEl(k) && k.tagName === "SUMMARY"))); return; }
    for (const k of n.childNodes) go(k, shut);
  };
  for (const k of root.childNodes) go(k, false);
}
/** The counts of one drawing (see the header). */
export function count(root) {
  const c = { words: 0, figs: 0, boxes: 0, tiles: 0, filled: 0, parts: 0, moreLines: 0, rows: 0, behind: 0 };
  walk(root, (n, shut, text) => {
    if (text) {
      const t = squeeze(n.data ?? "");
      if (!t) return;
      if (shut) c.behind += wordsIn(t);
      else { c.words += wordsIn(t); c.figs += (t.match(FIG) ?? []).length; }
      return;
    }
    if (shut) return;
    if (isBox(n)) c.boxes++;
    if (isFilled(n)) c.filled++;
    if (has(n, "stat")) c.tiles++;
    if (n.tagName === "DETAILS") { if (has(n, "form-more")) c.moreLines++; else c.parts++; }
    if ((n.tagName === "LI" && has(n.parentNode, "records") && !has(n, "rec-form")) || (n.tagName === "TR" && n.parentNode?.tagName === "TBODY")) c.rows++;
  });
  return c;
}
/** Every text node under root (shut sections and hidden ones included), squeezed; for S12 and S13. */
const allText = (root) => { const out = []; const go = (n) => { if (!isEl(n)) { const t = squeeze(n.data ?? ""); if (t) out.push(t); return; } if (/^(STYLE|SCRIPT)$/.test(n.tagName)) return; for (const k of n.childNodes) go(k); }; go(root); return out; };
const all = (root, pred) => root.all().filter(pred);
const inShut = (el, stop) => { for (let p = el.parentNode; p && p !== stop; p = p.parentNode) if (isEl(p) && p.tagName === "DETAILS" && !isOpen(p) && !(el.closest?.("summary") && el.closest("summary").parentNode === p)) return p; return null; };
/** The nearest shut part (details[data-part]) around el, or null. */
const partAround = (el, stop) => { for (let p = el.parentNode; p && p !== stop; p = p.parentNode) if (isEl(p) && p.tagName === "DETAILS" && p.dataset?.part !== undefined && !isOpen(p)) return p; return null; };
const summaryOf = (d) => d.children.find((k) => k.tagName === "SUMMARY") ?? null;
const titleOf = (d) => squeeze(summaryOf(d)?.querySelector(".fold-title")?.textContent ?? summaryOf(d)?.textContent ?? "");

// ---------------------------------------------------------------- the structure checks on one drawing
/** The vocabulary (docs/OPTIONAL.md "The vocabulary") and the titles a test, a guide step or the owner pins (R24). */
export const VOCABULARY = ["How this is worked out", "Set my own numbers", "The figures", "More details (optional)", "More on this", "Show details"];
export const PINNED_TITLES = ["Figures the plan cannot see", "Retirement settings", "The split to aim for", "What a paycheck withholds", "See or change each bill",
  "Where these numbers come from", "Advanced", "What is still being built", "Show details", "How this is done",
  // a title that names a fixed thing a person must see, which no vocabulary phrase would name (R24), each with its reason:
  "One-time payments",             // debt/payoff (gap #3): the person's saved one-off payments and their two forms, not our guess overridden
  "Good places to keep papers",    // household/documents (opt spec 6.1): advice on where to keep originals and a copy (FEMA), not a sum worked out
  "Just one number",               // cashflow/expenses (owner 2026-11-07; uc-c2 item 9 named it): the owner's shortcut, drawn after the list and before "How" (c2-P9)
  "Last year's return",            // taxes/estimated (opt spec 6.1): the paper the safe-harbor boxes come from; on the empty plan its only own part
  "What paying late costs",        // taxes/estimated (gap #15): the late cost in dollars, an answer a person looks for by name, not the page's sum
  "Moving a balance to a 0% card", // debt/credit-cards (opt spec 6.1, its tests): the 0% transfer's months and fee, an option a person must recognize
  "If payments are too much",      // debt/credit-cards (opt spec 6.1, its tests): where free help is when the cards are too much, not a sum
  "Keep your credit safe",         // debt/credit-score (gap #18): the freeze and the fraud alert, each person's ticks and days
  "Fix a mistake on your report",  // debt/credit-score (gap #18): how to dispute an error with the bureaus, by name, beside the page's own working
  "How to ask for a lower price",  // cashflow/subscriptions (gap #6): the steps Bills' link of that name promises and opens (?show=lower), not a sum
  "Which costs are shared",        // cashflow/shared-costs (gap #22): a tick per cost on Expenses, its Save; not numbers, so not "Set my own numbers"
  "Bills split with others",       // cashflow/shared-costs (gap next-60 #17): the person's own list of bills shared outside the couple and who owes whom; the page's second "own" part, and its only one for one adult, where a named part needs this pin
  "Health costs rise",             // system/assumptions (gap #10): one choice, read with its status as a sentence ("Health costs rise · with prices"); the whole page is the household's own numbers, so "Set my own numbers" would name the page, not this row
  "Your earlier plan",             // balance/net-worth (gap #35): read with its status as a sentence ("Your earlier plan · ahead by $12,400"); a comparison with a plan kept months ago, not how today's figure is worked out
  "How the pretend futures end",   // retirement/monte-carlo (gap next-60 #36): the picture of how the runs end, beside "8 more numbers"; fixed while the number of runs is a choice
  "Never run the savings down",    // retirement/historical (gap next-60 #53): the rate that never touches the starting money, worst and middle start; a named idea, not the page's sum
  "A quick rule of thumb",         // retirement/fire (gap next-60 #53, its hand-written fold through the helper): the 25-times rule, a comparison; was "The 25-times rule, a quick check", whose number moves with the withdrawal rate (now the status, "25 times spending")
  "Years to independence at each saving rate", // retirement/fire (gap next-60 #53): the brief's own title for the table of years at 10% to 70% of take-home pay
  "Combine two categories",        // transactions/categories (gap list next 60 #16; R24's own part with no figure, its test: two picks and the part's Save): everything filed under one category moves to another, so not "Set my own numbers"
  "Watch a shop or category",      // cashflow/spending (gap #13; R24's own part with no figure, its test: one pick): a shop or a category to watch, so not "Set my own numbers"
  "Compare two offers",            // debt/refinance (gap list, next 60, item 1): two lenders' quotes side by side, an option a person looks for by name; not our guess overridden, so not "Set my own numbers"
  "After-tax money into Roth",     // investments/limits (gap list, next 60, item 28): the room for after-tax 401(k) money and two yes/no picks about the plan, no figure to type, so not "Set my own numbers"
  "Five questions about how much ups and downs suit you", // investments/glide-path (gap list, next 60, item 14): the brief's own title; five picks and a Save, no figure to type (its test), so not "Set my own numbers"
  "Which path to measure against", // investments/glide-path (opt spec 6.1, C17): the opt spec's own title; one pick of three (its test: no box), so not "Set my own numbers"
  "Try a trade",                   // investments/rebalance (gap list, next 60, item 50): a sale and a buy tried and never saved, a name a person looks for; not our guess overridden, so not "Set my own numbers"
  "Gains you could take tax-free", // taxes/projection (gap list, next 60, item 25): the years with room under the 0% federal rate for long-term gains, a named idea a person looks for; not "N more years" (it answers with the years with room, not the rest of the list) nor how the tax is worked out
  "Chance of reaching each goal",  // goals/goals (gap list, next 60, item 12): each goal's chance by its date, a name a person looks for; not the page's sum, so not "How this is worked out"
  "Import a positions file",       // investments/holdings (opt spec 6.1, done with gap list, next 60, item 8): the brokerage file's importer, a tool a person looks for by name; one own part on its page, so no "Set my own numbers"
  "Earlier budgets",               // cashflow/budget (gap list, next 60, item 40): the budgets kept when it was started over, a list a person looks for by name, each row opening to read; not "N more ..." (it is no rest of the envelopes)
  "By paycheck",                   // cashflow/budget (gap list, next 60, item 40): the month's budget by the paychecks that land in it, a view a person looks for by name; not "N more ..." (it is no rest of a list) nor how the page's answer is worked out
  "Month by month",                // investments/dividends (gap list, next 60, item 8): the brief's own title; the next twelve months' dividends as bars, what came in and the two yields, a calendar a person looks for by name, not "N more months"
  "Add or take out money each year", // investments/backtest (gap list, next 60, item 52): the brief's own title; an amount put in or taken out every year, tried and never saved, a question a person asks by name; not our guess overridden, so not "Set my own numbers"
  "Ups and downs over longer stretches", // investments/risk (gap list, next 60, item 52): the brief's own title; the spread of 1-, 5- and 10-year stretches, the return for each unit of ups and downs and how the parts move together, beside "6 more mixes"; not the page's sum, so not "How this is worked out"
  "Your target mix",               // investments/allocation (opt spec 6.1, C17, done with gap list, next 60, item 49): the opt spec's own title for the target form, the page's one own part on a plan with no holdings, so not "Set my own numbers" beside "Regions and sectors"
  "Mix by account",                // investments/allocation (opt spec 6.1, C17): the hand-written fold's title kept through the helper; each account's own mix, not "N more accounts" (it lists every account)
  "Gain on each holding since you bought it", // investments/performance (gap list, next 60, item 48; was "Which holdings drove it", which read as what drove the stretch measured, critic P2): each holding's gain since bought, best and worst; not "N more holdings" (it lists every holding, with its share of the whole)
  "Work done on the home",         // property/home (gap list, next 60, item 56): the person's own dated list of jobs and their costs, a record a person looks for by name; not our guess overridden, so not "Set my own numbers"
  "Electric or gas for your miles", // property/vehicles (gap list, next 60, item 56): the two cars' running costs for the person's miles and the years to make up the price, a comparison a person looks for by name; not our guess overridden
  "Growing it",                    // household/kids-money (gap list, next 60, item 57): the brief's own title; what each child's money could become by 18 at a share of the allowance and a rate picked by chips (no box: its test), so not "Set my own numbers"; not how the page's answer is worked out (that is its own row)
  "Costs you may be missing",      // career/business (gap list, next 60, item 6): the brief's "Costs people often forget to count", shortened to keep to one line at 390 px; nine costs a self-employed person often leaves out, each counted or one tap from its box, a list a person looks for by name; not how the page's answer is worked out, nor "N more ..."
  "Costs from your bank lines",    // career/business (gap list, next 60, item 6): the brief's own title; the ledger lines tied to the business added up by the page's kinds, with "Use these", a name a person looks for; not our guess overridden, so not "Set my own numbers"
  "The business",                  // career/business (opt spec 6.1, done with gap list, next 60, item 6): the opt spec's own title for the business's figures and its expenses; on the empty plan its only own part
  "One figure or item by item",    // balance/net-worth and cashflow/income (gap list, next 60, item 11): the brief's own words; a choice per kind of account or income (two chips each, no box), so not "Set my own numbers"
  "Try Roth conversions too",      // retirement/withdrawal-order (gap list, next 60, item 23): the five orders searched together with Roth conversions, the best three beside the plan as it is, each with "Use this mix"; a pick from a list and no box (its test), so not "Set my own numbers"; not how the page's answer is worked out
  "Who gets what",                 // estate/legacy (gap list, next 60, item 15): the brief's own words; who would receive what today, as bars, a question a person asks by name (Choices to take to a lawyer's row of the same name is an item); not how the page's answer is worked out, nor "N more ..."
  // the usability review of 2026-11-26 (track a2): the last folds written by hand, drawn by the helper under the titles they had
  "How steady is each job?",       // career/human-capital: an own part with no figure to type (a pick from a list per earner, its test), read with its status as question and answer ("How steady is each job? · both average"); the title the page has had since it was built
  "The last 12 months",            // career/side-income: the twelve month boxes of one side income and their Save, shut while none is typed; a fixed span a person types by name (one per side income), never our guess overridden, so not "Set my own numbers"
  "Forms and records",             // career/side-income: the tax forms, the 1099 thresholds and what to keep, a list a person looks for by name; not how the page's sum is worked out, and no count to say ("N more ...")
  "What this answer rests on",     // retirement/projection: every number behind the answer with a way to try each; guide steps, the notice above it and four test files name it; "How this is worked out" is the page's other part
  "All the numbers",               // system/assumptions: the rest of the page's own numbers under its first four; the page is the household's numbers, so "Set my own numbers" would name the page, not this row
  "When each debt ends",           // balance/liabilities (F-024, the numbers drawn): each debt's months as bars on one scale, a question a person asks by name; read with its status as a sentence ("When each debt ends · all by Mar 2039"); not the page's sum, nor "N more ..."
  "Saved totals",                  // balance/net-worth (F-024): the dated totals the line by the Net worth figure is drawn from, each with its Remove; the button beside it says "Save today's totals" and its green line "Today's totals saved", so the list is named the same; none of them is shown above it, so "N more saved totals" would be untrue
];
const NEVER_TITLES = /^(more|details|other|more options|expert|simple mode|go deeper)$/i;
const STATE_WORDS = /\b(set|guess|guesses|guessed|fix|filled)\b/i;
const STATE_OK = /^(\d+ to fix|not set yet|set by you|\d+ set by you|our guess|\d+ we guessed|\d+ filled in)$/;
const ORDER = { more: 0, own: 1, figures: 1, how: 2, item: 3, tech: 4, links: 5 };
/**
 * structure(root, { key, moved }) -> [{ id, what }]: the checks one drawing can answer. Parts (drawn by core/ui/more.js:
 * details[data-part]) answer S1 to S4, S6, S7 and S15; every shut <details> answers S5 (nothing that must be seen is
 * folded away); every text answers S12. `moved` lists notices a page may keep in a part (MOVED_NOTICES, with a reason).
 */
export function structure(root, { key = "", moved = [] } = {}) {
  const out = [];
  const say = (id, what) => out.push({ id, what: what.slice(0, 160) });
  const partsAll = all(root, (e) => e.tagName === "DETAILS" && e.dataset?.part !== undefined);
  // S1: no part inside a part (a part's rows may open: kind "item"; a form's "More details (optional)" is not a part)
  for (const p of partsAll) for (let a = p.parentNode; a && a !== root; a = a.parentNode) if (isEl(a) && a.tagName === "DETAILS" && a.dataset?.part !== undefined && p.dataset.kind !== "item") { say("S1", `"${titleOf(p)}" sits inside "${titleOf(a)}"`); break; }
  // S2: at most five parts; three or more in one card; the order more, own/figures, how
  const counted = partsAll.filter((p) => !["item", "links"].includes(p.dataset.kind));
  if (counted.length > 5) say("S2", `${counted.length} parts on one page (at most 5)`);
  const loose = counted.filter((p) => !p.closest?.("[data-parts]") && !all(root, (e) => e.dataset?.parts !== undefined).some((c) => c.all().includes(p)));
  if (counted.length >= 3 && loose.length > 2) say("S2", `${loose.length} parts outside the one parts card`);
  for (const card of all(root, (e) => e.dataset?.parts !== undefined)) {
    const kinds = card.all().filter((e) => e.tagName === "DETAILS" && e.dataset?.part !== undefined).map((e) => e.dataset.kind);
    for (let i = 1; i < kinds.length; i++) if ((ORDER[kinds[i]] ?? 9) < (ORDER[kinds[i - 1]] ?? 9)) { say("S2", `parts out of order: ${kinds.join(", ")}`); break; }
  }
  const ownCount = partsAll.filter((p) => p.dataset.kind === "own").length;
  for (const p of partsAll) {
    const s = summaryOf(p), title = titleOf(p), kind = p.dataset.kind;
    const status = squeeze(s?.querySelector(".fold-status")?.textContent ?? "");
    // S3: a status of at most 20 characters, never cut, in the four spellings for the person's state
    if (status.length > 20) say("S3", `"${title}": status "${status}" is ${status.length} characters (at most 20)`);
    if (/…|\.\.\./.test(status)) say("S3", `"${title}": status "${status}" is cut`);
    const state = status.split(" · ")[0];
    if (STATE_WORDS.test(state) && !STATE_OK.test(state)) say("S3", `"${title}": status "${status}" spells the person's state its own way`);
    // S4: a title from the vocabulary, a pinned one, an item's own name, or a named "own" part on a page with several
    const ok = kind === "item" || VOCABULARY.includes(title) || PINNED_TITLES.includes(title) || /^\d+ more \S/.test(title)
      || (kind === "own" && ownCount > 1 && title.split(" ").length >= 2 && title.split(" ").length <= 4);
    if (NEVER_TITLES.test(title) || (title === "Advanced" && key !== "system/settings") || !ok) say("S4", `"${title}" (kind ${kind}) is not a title of the vocabulary`);
    const body = p.children.find((k) => has(k, "fold-body")) ?? p;
    // S6: inside a part, a filled button only as its own form's Save
    for (const b of body.all().filter(isFilled)) if (!(b.getAttribute("type") === "submit" && b.closest("form"))) say("S6", `"${title}" holds a filled button "${squeeze(b.textContent)}" that is not its form's Save`);
    // S7: a part is worth a tap: two figures, three rows or forty words (a body built later is checked once built; the
    // links card folded on a step is R6's, not a part of the page's own)
    if (body.childNodes.length && kind !== "links") {
      const text = allText(body).join(" "), figs = (text.match(FIG) ?? []).length, w = wordsIn(text);
      const rows = body.all().filter((e) => e.tagName === "LI" || e.tagName === "TR" || has(e, "field") || has(e, "stat")).length;
      if (figs < 2 && rows < 3 && w < 40) say("S7", `"${title}" holds ${figs} figures, ${rows} rows, ${w} words: show it instead`);
    }
  }
  // S5: nothing that must be seen is behind a shut section: a notice, a guess mark or a hint worth money behind any shut
  // <details>; a required box behind a shut part (an add form behind "+ Add another ..." keeps its required boxes, R20)
  for (const el of all(root, (e) => has(e, "notice") || has(e, "guess") || e.dataset?.guess !== undefined || e.dataset?.worth !== undefined || (isBox(e) && e.hasAttribute("required")))) {
    const d = inShut(el, root);
    if (!d) continue;
    if (isBox(el) && !has(el, "guess") && el.dataset?.guess === undefined && !partAround(el, root)) continue;
    const words = squeeze(el.textContent).slice(0, 60);
    if (moved.some((m) => words.startsWith(m))) continue;
    const what = has(el, "notice") ? `a ${classes(el).filter((c) => c !== "notice").join(" ") || "plain"} notice "${words}"` : isBox(el) ? `a required box "${el.getAttribute("name")}"` : `a marked line "${words}"`;
    say("S5", `${what} is inside the shut "${titleOf(d)}"`);
  }
  // S9 (one drawing): a folded box of a form is never required and never shows our guess
  for (const fm of all(root, (e) => e.tagName === "DETAILS" && has(e, "form-more"))) for (const b of fm.all().filter((e) => (isBox(e) && e.hasAttribute("required")) || has(e, "guess") || e.dataset?.guess !== undefined)) say("S9", `"More details (optional)" folds ${isBox(b) ? `the required box "${b.getAttribute("name")}"` : "a guess"}`);
  // S12: no text reads null, undefined, NaN or [object Object]
  for (const t of allText(root)) if (/\bundefined\b|\bNaN\b|\[object Object\]|\bnull\b/.test(t)) say("S12", `text reads "${t.slice(0, 80)}"`);
  // S15: no box of the helper's own inside the parts card, outside a form
  for (const card of all(root, (e) => e.dataset?.parts !== undefined)) for (const b of card.all().filter((e) => /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName))) if (!b.closest("form")) say("S15", `a ${b.tagName.toLowerCase()} in the parts card outside a form`);
  return out;
}
/** S10: an adopted view draws no <details> by hand (every one is a part or wave 1's form line). */
export function handWritten(root) {
  return all(root, (e) => e.tagName === "DETAILS" && e.dataset?.part === undefined && !has(e, "form-more")).map((d) => ({ id: "S10", what: `a <details> by hand: "${titleOf(d)}"` }));
}

// ---------------------------------------------------------------- S18: the first view shows one filled button, the next step
/**
 * The states where docs/DESIGN_LOG.md chose no filled button, each with its source. A page marks such a state on its hero
 * with ui.h(..., { dataset: { noFilled: "<id>" } }) (data-no-filled in a browser); oneAction then lets it pass.
 */
export const NO_FILLED = {
  "does-not-apply": "a page that does not apply says so in one plain sentence with one quiet way (design log 2026-11-26 'Empty debt pages: one way, in plain words; a renter is told what the page is for')",
  "asking": "no filled button over a question the page asks first (design log 2026-11-26 'Federal estimate asks before it says overdue'; tests/uk-k6-federal-ask.test.mjs, tests/uc-c3-empty-pages.test.mjs)",
  "at-the-bank": "an answer acted on at the bank has none (design log 2026-11-26 'uf-f3 item 6: Rebalance'; the log marks it a judgement for the lead)",
  "chips": "the first card is two sentences and one row of chips, and the chips are its actions (design log 2026-11-26 'Compare what-ifs and Advisor's plan: a short start')",
  "downloads": "every download is outlined (design log 2026-11-26 'If something happens: Ready to print only when it is; Export shows only what can be downloaded'; tests/ul-l4-packet-export.test.mjs)",
};
/** The first data-no-filled reason a person could see (outside shut sections, summaries read), or null. */
export function noFilledReason(root) {
  let found = null;
  walk(root, (n, shut, text) => {
    if (found !== null || text || shut) return;
    const r = n.dataset?.noFilled;
    if (typeof r === "string" && r !== "") found = r;
  });
  return found;
}
/**
 * oneAction(c, root) -> [] or [{ id: "S18", what }]: a household's first view (counts c of drawing root) shows at least one
 * filled button, unless the page marks the state data-no-filled with a reason in NO_FILLED. Run by measurePage only.
 */
export function oneAction(c, root) {
  if (!c || c.error || c.filled > 0) return [];
  const r = root ? noFilledReason(root) : null;
  if (r !== null && Object.hasOwn(NO_FILLED, r)) return [];
  if (r !== null) return [{ id: "S18", what: `data-no-filled="${r}" is not a reason in NO_FILLED (qa/first-view-lib.mjs); use one of: ${Object.keys(NO_FILLED).join(", ")}` }];
  return [{ id: "S18", what: "no filled button on the first view (a button inside a shut part does not count). Make the page's next step a filled button: its form's Add or Save when the form is open, else a link with class btn to where the person goes next. Where the design log chose no filled button for this state, mark the hero data-no-filled with a reason from NO_FILLED (docs/CONVENTIONS.md)" }];
}

// ---------------------------------------------------------------- S17: "More on this", each row a question with its page's name
const targetOf = (href) => String(href ?? "").replace(/^#\/?/, "").split(/[?#]/)[0];
const normS17 = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9$%]+/g, " ").trim();
const inLinks = (el) => { for (let p = el.parentNode; p; p = p.parentNode) if (isEl(p) && (p.dataset?.links !== undefined || (p.tagName === "DETAILS" && p.dataset?.kind === "links"))) return true; return false; };
const seenAll = (el) => { for (let p = el; p; p = p.parentNode) if (isEl(p) && unseen(p)) return false; return true; };
/**
 * wayOn(root, { key }) -> [{ id: "S17", what }] (docs/OPTIONAL.md R33): every row of "More on this" (a[href] inside
 * section[data-links] or details[data-kind=links], shut or open) is a question that names the page it leads to as the
 * menu shows it, on the line under it (alone, or after the row's answer: "23% on the next dollar · Bracket explorer"), or
 * is that name itself ("Will the money last?"); it leads to a page of the menu, never to this one. A "More on this" or
 * "Next" card drawn by hand (an h2 of those words outside the links card) counts once. Needs loadApp() first.
 */
export function wayOn(root, { key = "" } = {}) {
  const out = [];
  const say = (what) => out.push({ id: "S17", what: what.slice(0, 300) });
  const cards = root.all().filter((e) => e.dataset?.links !== undefined || (e.tagName === "DETAILS" && e.dataset?.kind === "links"));
  const rows = [...new Set(cards.flatMap((c) => c.all().filter((e) => e.tagName === "A" && e.hasAttribute("href"))))];
  for (const a of rows) {
    const ask = squeeze(a.querySelector(".t")?.textContent ?? a.textContent ?? "");
    const under = squeeze(a.querySelector(".d")?.textContent ?? "");
    const href = a.getAttribute("href"), target = targetOf(href);
    const title = APP?.modules.get(target)?.title;
    if (!title) { say(`"More on this" row "${ask}" leads to ${href}, which is not a page in the menu`); continue; }
    if (target === key) { say(`"More on this" row "${ask}" leads to this page itself`); continue; }
    if (!ask.includes("?")) { say(`"More on this" row "${ask}" is not a question: ask what ${title} answers, in the person's words`); continue; }
    if (!(normS17(under).includes(normS17(title)) || normS17(ask) === normS17(title))) say(`"More on this" row "${ask}" does not name its page: put "${title}" under it (says: "${title}", or "<answer> · ${title}")`);
  }
  for (const h2 of root.all().filter((e) => e.tagName === "H2" && ["More on this", "Next"].includes(squeeze(e.textContent)))) {
    if (inLinks(h2) || !seenAll(h2)) continue;
    const card = h2.parentNode ?? h2;
    const n = card.all().filter((e) => e.tagName === "A" && e.hasAttribute("href")).length;
    say(`"${squeeze(h2.textContent)}" is drawn by hand with ${n} links: draw it with links() from core/ui/more.js, each row a question with the page's name under it`);
  }
  return out;
}
/**
 * nowhereNext({ key, kind, drewCard, src }) -> null or the S17 entry for an answer page with no way on: kind "answer",
 * not a resting page (RESTING), no "More on this" drawn for any household and no links( call in its view.js (a page that
 * draws its card only for data the households lack is not counted). Pure, apart from RESTING read by loadApp().
 */
export function nowhereNext({ key = "", kind = "", drewCard = false, src = "" } = {}) {
  if (kind !== "answer" || RESTING.includes(key) || drewCard || /\blinks\(/.test(String(src))) return null;
  return { id: "S17", who: "-", what: "an answer page with nowhere to go next: end it with \"More on this\" (links()), two to five rows, each a question with the page's name under it" };
}
const hasCard = (root) => root.all().some((e) => e.dataset?.links !== undefined || (e.tagName === "DETAILS" && e.dataset?.kind === "links")
  || (e.tagName === "H2" && ["More on this", "Next"].includes(squeeze(e.textContent)) && seenAll(e)));

// ---------------------------------------------------------------- S19: the first card, a headline and about 25 words
// ui.stat puts a zero-width space after each comma so a long figure wraps there: dropped, so "$1,234,567" stays one word
// (as count() reads it) and a headline reads as a person sees it
const squeezeCard = (s) => squeeze(String(s).replace(/​/g, ""));
const NOT_A_BOX = new Set(["hidden", "checkbox", "radio"]);
/** What ends the first card's words: the kind of stopper el is, or null. */
function cardStopper(el) {
  const t = el.tagName;
  if (t === "BUTTON" || (t === "A" && has(el, "btn"))) return "button";
  if ((t === "INPUT" && !NOT_A_BOX.has(el.getAttribute("type") ?? "text")) || t === "SELECT" || t === "TEXTAREA") return "box";
  if (t === "DETAILS") return "part";
  if (t === "FORM") return "form";
  if (t === "UL" || t === "OL" || t === "TABLE" || has(el, "records")) return "list";
  if (has(el, "stat")) return "tile";
  if (has(el, "row") || has(el, "grid")) return "tiles";
  if (has(el, "chips")) return "chips";
  if (t === "SVG" || t === "CANVAS" || has(el, "chart") || has(el, "bars") || has(el, "progress") || el.getAttribute("role") === "progressbar") return "picture";
  if (has(el, "card") || el.dataset?.parts !== undefined || el.dataset?.links !== undefined) return "card";
  return null;
}
/** Read one card: its heading (given, or found on the way: an h1-h3, or a .stat met before any text) and its words. */
function readCard(card, given = null) {
  let heading = given, stop = null, words = 0, after = 0, seenText = false;
  const text = [];
  const inside = (x, a) => { for (let p = x.parentNode; p; p = p.parentNode) if (p === a) return true; return false; };
  const go = (n, inNotice) => {
    if (!isEl(n)) {
      const t = squeezeCard(n.data ?? "");
      if (!t || inNotice || (heading && inside(n, heading))) return;
      if (stop) { after += wordsIn(t); return; }
      seenText = true; words += wordsIn(t); text.push(t); return;
    }
    if (unseen(n)) return;
    if (!stop && !heading && /^H[1-3]$/.test(n.tagName)) { heading = n; return; }
    if (!stop && !heading && !seenText && has(n, "stat")) { heading = n; return; }
    // a stopper ends the words; its own words are neither the card's words nor loose text after it
    if (n !== card && n !== heading) { const s = cardStopper(n); if (s) { stop ??= s; return; } }
    const notice = inNotice || has(n, "notice");
    for (const k of n.childNodes) go(k, notice);
  };
  go(card, false);
  return { heading, words, stop: stop ?? "end", text: text.join(" "), after };
}
/**
 * firstCard(root) -> null or { heading, words, stop, text, after } (docs/OPTIONAL.md S19): the first element with class
 * card or hero a person meets (unseen ones and the inside of a shut <details> skipped, its summary read); null when the
 * page opens on its parts or links card, or has no card. heading: its first h1-h3, else a .stat met before any text, else
 * the first p, div, strong or b holding text of its own. words: the words after the heading and before the first stopper
 * (a button, a box, a part, a form, a list, a tile or a row of them, chips, a picture, a card inside it), a notice's not
 * counted; stop: that stopper's kind ("end": none); text: the words counted; after: loose words after the stopper.
 */
export function firstCard(root) {
  let found = null;
  const go = (n, shut) => {
    if (found || !isEl(n) || unseen(n)) return;
    if (!shut) {
      if (n.dataset?.parts !== undefined || n.dataset?.links !== undefined) { found = { none: true }; return; }
      if (has(n, "card") || has(n, "hero")) { found = { el: n }; return; }
    }
    if (n.tagName === "DETAILS" && !isOpen(n)) { for (const k of n.childNodes) if (isEl(k) && k.tagName === "SUMMARY") go(k, shut); return; }
    for (const k of n.childNodes) go(k, shut);
  };
  for (const k of root.childNodes) go(k, false);
  if (!found || found.none) return null;
  const card = found.el;
  let r = readCard(card);
  if (!r.heading) {   // no h1-h3 and no leading tile: the block that holds the card's first words is its heading
    const seen = (e) => { for (let p = e; p && p !== card; p = p.parentNode) if (unseen(p) || has(p, "notice") || (p.tagName === "DETAILS" && !isOpen(p))) return false; return true; };
    const first = card.all().find((e) => /^(P|DIV|STRONG|B)$/.test(e.tagName) && seen(e) && e.childNodes.some((k) => !isEl(k) && squeezeCard(k.data ?? "")));
    if (first) r = readCard(card, first);
  }
  return { heading: r.heading ? squeezeCard(r.heading.textContent) : "", words: r.words, stop: r.stop, text: r.text, after: r.after };
}
const normTitle = (s) => squeeze(String(s ?? "").toLowerCase().replace(/[^a-z0-9\s]/g, ""));
/** S19 for one household's drawing (run by measurePage): over heroWords words under the first card's headline. */
const heroCheck = (fc, heroWords) => {
  if (!fc || fc.words <= heroWords) return [];
  return [{ id: "S19", what: `the first card says ${fc.words} words under "${fc.heading.slice(0, 60)}" (at most ${heroWords}, aim 25): keep one sentence of about 25 words that answers the page's question; move the rest into a shut part of core/ui/more.js (How this is worked out, N more ...), never below the button and never deleted` }];
};

// ---------------------------------------------------------------- a page, every household and every check
const srcOf = (key, file) => { try { return fs.readFileSync(path.join(ROOT, "modules", key, file), "utf8"); } catch { return ""; } };
export const adoptedSource = (key) => /core\/ui\/more\.js/.test(srcOf(key, "view.js"));
/** Every step of every guide that opens a section of its page: [{ journey, step, page, opens, ask }]. */
export function opensSteps() {
  const out = [];
  for (const j of journeyList()) for (const s of j.steps ?? []) {
    if (s.opens) out.push({ journey: j.id, step: s.key, page: s.page, opens: s.opens, ask: s.ask ?? "" });
    if (s.alt?.opens) out.push({ journey: j.id, step: s.key, page: s.alt.page, opens: s.alt.opens, ask: s.alt.ask ?? "" });
  }
  return out;
}
const journeyList = () => (Array.isArray(APP.journeys) ? APP.journeys : Object.values(APP.journeys ?? {}));
export const pathPages = () => [...new Set((journeyList().find((j) => j.id === APP.PATH_ID)?.steps ?? []).map((s) => s.page))];
const labelOf = (b) => squeeze(b.closest("label")?.querySelector(".field-label")?.textContent ?? b.getAttribute("aria-label") ?? b.getAttribute("name") ?? "");
const flip = (d) => { const s = summaryOf(d); try { s?.dispatch("click", { isTrusted: false }); } catch { } d.open = !isOpen(d); try { d.dispatch("toggle", { newState: isOpen(d) ? "open" : "closed" }); } catch { } };

/**
 * measurePage(key, { moved, kind, heroWords }) -> { key, households: { who: counts | { error } }, checks: [{ id, who, what }], late, guide,
 * notes, adopted, hero: { who: { words, heading, stop, after } | null }, ms }. Draws the page for the empty plan, renterDebt and retiredCouple (counts and the one-drawing
 * checks); then on a step of the path with ?guide=plan (S16: no open "More on this" card); on a step that opens a section,
 * with its guide (S14); an adopted view twice more, as it is and with every part and form line open (S13); then for the
 * family last, whose drawing is then opened and shut section by section (S8): opening changes a page's own state (a page
 * keeps what was opened), so nothing is drawn after it but the forms with a "More details (optional)", each submitted
 * shut and open on fresh drawings (S9).
 */
export async function measurePage(key, { moved = [], kind, heroWords = 40 } = {}) {
  const app = await loadApp();
  const t0 = performance.now();
  const r = { key, households: {}, checks: [], late: [], notes: [], hero: {}, ms: 0 };
  const title = app.modules.get(key)?.title ?? "";
  const add = (who, list) => { for (const c of list) r.checks.push({ ...c, who }); };
  let adopted = adoptedSource(key);
  let drewCard = false;
  const take = (who, d) => {
    if (d.late.length) r.late.push(...d.late.map((x) => `${who}: ${x}`));
    if (d.unsettled) r.notes.push(`${who}: still drawing after ${SETTLE_MS / 1000} s of work (counted as it stood then)`);
    if (d.error) { r.households[who] = { error: d.error }; return; }
    r.households[who] = count(d.root);
    add(who, oneAction(r.households[who], d.root));
    // S19: the first card, a headline that is the answer and about 25 words before its first button, tile, list or part
    const fc = firstCard(d.root);
    r.hero[who] = fc ? { words: fc.words, heading: fc.heading, stop: fc.stop, after: fc.after } : null;
    add(who, heroCheck(fc, heroWords));
    if (fc && PLAN_HOUSEHOLDS.includes(who) && title && normTitle(fc.heading) === normTitle(title) && r.households[who].figs > 0)
      r.notes.push(`${who}: the first card's headline is only the page's name "${title}" while ${r.households[who].figs} figures show: say the answer (R3)`);
    if (fc && fc.after > 40) r.notes.push(`${who}: ${fc.after} more words sit in the first card after its first ${fc.stop}: keep them short too`);
    if (all(d.root, (e) => e.dataset?.part !== undefined).length) adopted = true;
    add(who, structure(d.root, { key, moved }));
    if (adopted) add(who, handWritten(d.root));
    add(who, wayOn(d.root, { key }));
    if (hasCard(d.root)) drewCard = true;
  };
  for (const who of ["empty", "renterDebt", "retiredCouple"]) take(who, await draw(key, who));
  // S16: on a step of the path the "More on this" card is one shut row
  if (pathPages().includes(key)) {
    const d = await draw(key, "family", { query: { guide: APP.PATH_ID } });
    if (!d.error) {
      r.guide = count(d.root);
      for (const el of all(d.root, (e) => e.dataset?.links !== undefined || (e.tagName === "H2" && squeeze(e.textContent) === "More on this"))) {
        if (inShut(el, d.root) || unseen(el)) continue;
        add("family", [{ id: "S16", what: "the \"More on this\" card is open on a step of the path (one shut row there)" }]);
        break;
      }
    }
  }
  // S14: a section a guide step opens is drawn, holds a box, and the box the step names is its first
  for (const s of opensSteps().filter((x) => x.page === key)) {
    const d = await draw(key, "family", { query: { guide: s.journey, step: s.step } });
    if (d.error) { add("family", [{ id: "S14", what: `${s.journey}/${s.step}: the page cannot draw (${d.error})` }]); continue; }
    const fold = all(d.root, (e) => e.tagName === "DETAILS" && squeeze(summaryOf(e)?.textContent ?? "").includes(s.opens))[0];
    if (!fold) { add("family", [{ id: "S14", what: `${s.journey}/${s.step}: no section "${s.opens}" on the page` }]); continue; }
    const boxes = fold.all().filter((e) => isBox(e) || (e.tagName === "BUTTON" && has(e, "chip")));
    const named = boxes.filter((b) => isBox(b) && labelOf(b) && s.ask.toLowerCase().includes(labelOf(b).toLowerCase()));
    if (!boxes.length) add("family", [{ id: "S14", what: `${s.journey}/${s.step}: "${s.opens}" holds no box` }]);
    else if (named.length && boxes[0] !== named[0]) add("family", [{ id: "S14", what: `${s.journey}/${s.step}: the box the step names, "${labelOf(named[0])}", is not the first in "${s.opens}"` }]);
  }
  // S13: an adopted view holds the same words, figures and box names with every part and form line open
  const drewOne = ["renterDebt", "retiredCouple"].find((w) => !r.households[w]?.error) ?? "family";
  if (adopted) {
    const { openAll } = await imp("core/ui/more.js");
    const words = (root) => { openAll(root); return JSON.stringify([allText(root), root.all().filter(isBox).map((b) => b.getAttribute("name"))]); };
    const a = await draw(key, drewOne), b = await draw(key, drewOne, { boxes: true });
    if (!a.error && !b.error && words(a.root) !== words(b.root)) add(drewOne, [{ id: "S13", what: "the words differ with every part and form line open (the switches change what a page says)" }]);
    // S7 once every lazy body is built
    for (const c of structure(a.root, { key, moved }).filter((x) => x.id === "S7")) add(drewOne, [c]);
  }
  // the family, then S8 on its drawing (or a fresh one of another household when the family cannot be drawn)
  const fam = await draw(key, "family");
  take("family", fam);
  const drew = !fam.error ? "family" : PLAN_HOUSEHOLDS.find((w) => !r.households[w]?.error) ?? null;
  const d = !fam.error ? fam : drew ? await draw(key, drew) : null;
  if (d && !d.error) {
    const before = d.calls.update;
    for (const det of all(d.root, (e) => e.tagName === "DETAILS")) { flip(det); flip(det); }
    await tick();
    if (d.calls.update > before) add(drew, [{ id: "S8", what: `opening and shutting its sections saved the plan ${d.calls.update - before} time(s)` }]);
    if (d.calls.redraw || d.calls.go) r.notes.push(`opening and shutting its sections asked for ${d.calls.redraw} redraw(s) and ${d.calls.go} move(s)`);
    // S9: what Save writes does not depend on whether "More details (optional)" is open
    const formsOf = (root) => all(root, (x) => x.tagName === "FORM" && x.all().some((y) => y.tagName === "DETAILS" && has(y, "form-more")));
    for (let i = 0; i < formsOf(d.root).length; i++) {
      const send = async (open) => {
        const e = await draw(key, drew);
        const f = formsOf(e.root)[i];
        if (!f) return "gone";
        f.all().find((y) => y.tagName === "DETAILS" && has(y, "form-more")).open = open;
        try { f.dispatch("submit"); } catch { }
        await tick();
        return JSON.stringify(e.calls.saved);
      };
      if (await send(false) !== await send(true)) add(drew, [{ id: "S9", what: `form ${i + 1}: Save writes a different plan with "More details (optional)" open` }]);
    }
  }
  r.adopted = adopted;
  // S17: an answer page ends with a way on (after every household is read; no extra drawing)
  if (kind) { const c = nowhereNext({ key, kind, drewCard, src: srcOf(key, "view.js") }); if (c) r.checks.push(c); }
  // S11 lives in the page's own module test (it has the page's save handler): an adopted page must have one, named "S11"
  if (adopted && !/(test|it)\(\s*["'`][^"'`]*\bS11\b/.test(srcOf(key, "module.test.mjs"))) r.checks.push({ id: "S11", who: "-", what: "the page uses the helper but its module.test.mjs has no test named \"S11\" (after a save only the saved part changes)" });
  for (const x of r.late) r.checks.push({ id: "L", who: x.split(":")[0], what: `an error after the draw: ${x}` });
  r.ms = performance.now() - t0;
  return r;
}

// ---------------------------------------------------------------- the rule: within budget, or not above the page's entry
export const ceil10 = (n) => Math.ceil(n / 10) * 10;
const FIELDS = ["words", "figs", "boxes", "tiles", "filled", "parts"];
const NAMES = { words: "words", figs: "money and % figures", boxes: "boxes", tiles: "tiles", filled: "filled buttons", parts: "sections that open" };
/** The worst of the plan households (and the empty plan) for one page: { plan: { field: [n, who] }, empty: {...} }. */
export function worst(r) {
  const out = { plan: {}, empty: {} };
  for (const f of [...FIELDS, "rows"]) for (const who of PLAN_HOUSEHOLDS) { const c = r.households[who]; if (!c || c.error) continue; if (!out.plan[f] || c[f] > out.plan[f][0]) out.plan[f] = [c[f], who]; }
  const e = r.households.empty;
  if (e && !e.error) for (const f of FIELDS) out.empty[f] = [e[f], "empty"];
  return out;
}
/** The budget a page's kind gives one field (a list with no rows on the screen is an empty list: its add form may show). */
export function budgetFor(kind, BUDGETS, f, c) {
  const b = BUDGETS[kind] ?? {};
  if (f === "boxes" && kind === "list" && c && !c.rows) return b.boxesEmptyList ?? b.boxes;
  return b[f] ?? null;
}
/** What the counts file would hold for this page now (for --write), or null when it meets every budget. */
export function entryFor(r, kind, { BUDGETS, EMPTY_BUDGET }) {
  const w = worst(r), e = {};
  const over = (scope, budgetOf) => {
    const o = {};
    for (const f of FIELDS) { const v = w[scope][f]; if (!v) continue; const b = budgetOf(f, r.households[v[1]]); if (b !== null && b !== undefined && v[0] > b) o[f] = f === "words" ? ceil10(v[0]) : v[0]; }
    return Object.keys(o).length ? o : null;
  };
  const plan = over("plan", (f, c) => budgetFor(kind, BUDGETS, f, c));
  if (plan) e.plan = plan;
  const empty = over("empty", (f) => EMPTY_BUDGET[f] ?? null);
  if (empty) e.empty = empty;
  const checks = {};
  for (const c of r.checks) checks[c.id] = (checks[c.id] ?? 0) + 1;
  if (Object.keys(checks).length) e.checks = checks;
  // S19: the worst first card among the households that fired it, rounded up to ten (a count that may only go down)
  const heroWho = [...new Set(r.checks.filter((c) => c.id === "S19").map((c) => c.who))];
  if (heroWho.length) e.hero = ceil10(Math.max(...heroWho.map((who) => r.hero?.[who]?.words ?? 0)));
  const cannot = HOUSEHOLDS.filter((who) => r.households[who]?.error);
  if (cannot.length) e.cannotDraw = cannot;
  return Object.keys(e).length ? e : null;
}
/**
 * judge(r, kind, entry, budgets) -> { fails: [...], notes: [...] }: a count above its budget with no entry, or above
 * its entry, fails; a count below its entry is a note ("lower me"), never a failure. Drawing errors and structure checks
 * the same: a household that cannot draw, or a check that fails more often than the entry says, fails.
 */
export function judge(r, kind, entry, { BUDGETS, EMPTY_BUDGET, FIRST_CARD = { words: 40 } }) {
  const fails = [], notes = [];
  const w = worst(r), ent = entry ?? {};
  const field = (scope, f, b) => {
    const v = w[scope][f]; if (!v || b === null || b === undefined) return;
    const allowed = ent[scope]?.[f];
    const [n, who] = v, where = scope === "empty" ? "on the empty plan" : `(${who})`;
    if (allowed === undefined) { if (n > b) fails.push(`${NAMES[f]}: ${n} on the first view ${where}; the ${scope === "empty" ? "empty plan's" : `${kind} page's`} budget is ${b}`); return; }
    if (n > allowed) fails.push(`${NAMES[f]}: ${n} on the first view ${where}, above this page's entry ${allowed} in tests/first-view.known.json (budget ${b}): a count there may only go down`);
    else if (n <= b) notes.push(`lower me: ${NAMES[f]} ${n} ${where} is within the budget ${b} now: delete "${f}" from this page's "${scope}" entry`);
    else if ((f === "words" ? ceil10(n) : n) < allowed) notes.push(`lower me: ${NAMES[f]} ${n} ${where}, the entry says ${allowed}: lower "${scope}.${f}" to ${f === "words" ? ceil10(n) : n}`);
  };
  for (const f of FIELDS) field("plan", f, budgetFor(kind, BUDGETS, f, w.plan[f] ? r.households[w.plan[f][1]] : null));
  for (const f of FIELDS) field("empty", f, EMPTY_BUDGET[f] ?? null);
  for (const scope of ["plan", "empty"]) for (const f of Object.keys(ent[scope] ?? {})) if (!w[scope][f] && !HOUSEHOLDS.some((who) => r.households[who]?.error)) notes.push(`lower me: "${scope}.${f}" has an entry but nothing to count`);
  // drawing
  for (const who of HOUSEHOLDS) {
    const err = r.households[who]?.error;
    if (err && !(ent.cannotDraw ?? []).includes(who)) fails.push(`cannot draw for ${who}: ${err}`);
    if (!err && (ent.cannotDraw ?? []).includes(who)) notes.push(`draws now for ${who}: take "${who}" off this page's "cannotDraw" (node qa/first-view-node.mjs --write)`);
  }
  // structure
  const by = {};
  for (const c of r.checks) (by[c.id] ??= []).push(c);
  for (const [id, list] of Object.entries(by)) {
    const allowed = ent.checks?.[id] ?? 0;
    if (list.length > allowed) fails.push(`${id}: ${list.length} time(s)${allowed ? `, the entry allows ${allowed}` : ""}. ${list.slice(0, 3).map((c) => `${c.who}: ${c.what}`).join("; ")}`);
  }
  // S19's words: never above the page's "hero" (its count of drawings rides on the checks above)
  if (ent.hero !== undefined) {
    const heroes = Object.entries(r.hero ?? {}).filter(([, x]) => x).sort((a, b) => b[1].words - a[1].words);
    const [who, top] = heroes[0] ?? ["-", { words: 0 }];
    if (top.words > ent.hero) fails.push(`first card: ${top.words} words under the headline (${who}), above this page's entry ${ent.hero} in tests/first-view.known.json (budget ${FIRST_CARD.words}): a count there may only go down`);
    else if (top.words <= FIRST_CARD.words) notes.push(`lower me: first card ${top.words} words (${who}) is within the budget ${FIRST_CARD.words} now: delete "hero" from this page's entry`);
    else if (ceil10(top.words) < ent.hero) notes.push(`lower me: first card ${top.words} words (${who}), the entry says ${ent.hero}: lower "hero" to ${ceil10(top.words)}`);
  }
  for (const [id, n] of Object.entries(ent.checks ?? {})) { const now = by[id]?.length ?? 0; if (now < n) notes.push(`lower me: ${id} happens ${now} time(s), the entry says ${n}${now ? "" : " (delete it)"}`); }
  for (const x of r.notes) notes.push(x);
  return { fails, notes };
}

// ---------------------------------------------------------------- the counts file
export function readKnown() { try { return JSON.parse(fs.readFileSync(KNOWN_FILE, "utf8")); } catch { return {}; } }
export function writeKnown(entries) {
  const keys = Object.keys(entries).filter((k) => !k.startsWith("_")).sort();
  const lines = keys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(entries[k])}`);
  const head = `  "_read": ${JSON.stringify(entries._read ?? "")}`;
  fs.writeFileSync(KNOWN_FILE, `{\n${[head, ...lines].join(",\n")}\n}\n`);
  return KNOWN_FILE;
}

// ---------------------------------------------------------------- one shard of npm test
/**
 * defineShard(test, n, kindsFile): one node:test test per page of shard n (tests/first-view.kinds.mjs), each drawing
 * the page for every household and failing on a count above its budget or entry; claude-a's folders print their to-do
 * lines and never fail; a last test prints the shard's time (at most 15 s on the builders' 4-core machine: split a shard
 * that passes it).
 */
export async function defineShard(test, n, K) {
  const t0 = performance.now(), c0 = process.cpuUsage();
  await loadApp();
  const known = readKnown();
  const pages = Object.entries(K.KINDS).filter(([, [, s]]) => s === n).map(([k]) => k).sort();
  const totals = { pages: 0, over: 0, lane: 0 };
  for (const key of pages) {
    const [kind] = K.KINDS[key];
    const lane = K.CLAUDE_A_LANE.includes(key);
    test(`${key} (${kind})${lane ? " claude-a's folder: to-do lines only" : ""}`, async (t) => {
      const r = await measurePage(key, { moved: K.MOVED_NOTICES[key] ?? [], kind, heroWords: K.FIRST_CARD.words });
      const v = judge(r, kind, lane ? null : known[key], K);
      totals.pages++;
      if (lane) { totals.lane++; for (const x of [...v.fails, ...v.notes]) t.diagnostic(`to-do (claude-a's folder): ${x}`); return; }
      if (known[key]) totals.over++;
      for (const x of v.notes) t.diagnostic(x);
      if (v.fails.length) throw new Error(`${key}: ${v.fails.length} problem(s) on the first view:\n  ${v.fails.join("\n  ")}\nA deliberate change: node qa/first-view-node.mjs --write, then read the diff of tests/first-view.known.json like code.`);
    });
  }
  test(`shard ${n}: ${pages.length} pages, its time`, (t) => {
    const s = (performance.now() - t0) / 1000, c = process.cpuUsage(c0), cpu = (c.user + c.system) / 1e6;
    for (const x of lateAfter) t.diagnostic(`an error well after a page's draw: ${x}`);
    t.diagnostic(`shard ${n}: ${pages.length} pages (${totals.over} with an entry in the counts file, ${totals.lane} in claude-a's folders) in ${s.toFixed(1)} s (${cpu.toFixed(1)} s of processor time); at most 15 s on the builders' 4-core machine, else split it`);
  });
}
