// modules/overview/pages/view.js -- searchable directory of every page, grouped by topic,
// with status and phase. Routes: #/overview/pages (the topics, one row each), #/overview/pages/topic-<group id> (one
// topic's pages), and in the build view #/overview/pages/phase-<n>, #/overview/pages/ready, #/overview/pages/soon.
import { PHASES, phaseOf } from "../../../core/phases.js";
import { matches } from "../../../core/search.js";
import { matchScore } from "../../../core/search.js";   // its own line: the gate before main moves edits the line above as it stands (qa/flows/static-skew.mjs)
import { respell, respellLine } from "../../../core/search.js";   // one slip forgiven when nothing matches (vc-c1), on its own line as above
import { topicRows, andList } from "./compute.js";
/** The short line under a page another topic lists first (d1-P8: "Debts" stood bare among rows that each say what the page is
 * for); three words, and the head line two fewer, so the page's first view says no more than before (tests/first-view.known.json). */
const ALSO_LINE = { "balance/liabilities": "Loans and cards" };

export function render(root, ctx) {
  const { ui, modules, GROUPS, isReady, features, route, derived } = ctx;
  const build = ctx.view.build;   // the household's view lists only pages that work: no ready/soon filter, no phases (core/view.js)
  const initial = route.rest[0] ?? "all";
  let filter = !build ? "all" : initial.startsWith("phase-") ? initial : (["ready", "soon"].includes(initial) ? initial : "all");
  // the search is kept in the address (?q=), so Back to this page finds the same word and results (stress test 2026-11-11,
  // p-overview-home/x-2)
  let q = typeof route.query?.q === "string" ? route.query.q : "";
  // two levels (vc-c2, p1-pages-wall): with no word typed the page lists the topics, one row each; a topic's row opens
  // #/overview/pages/topic-<id>, that topic's pages with their full sentences. An unknown topic draws the topics.
  const topicId = initial.startsWith("topic-") ? initial.slice(6) : null;
  const offered = () => [...modules.values()].filter((m) => features.enabled(m) && ctx.shown(m));
  const rows = () => topicRows(offered(), GROUPS, "overview/pages", isReady);
  const one = topicId ? GROUPS.find((g) => g.id === topicId && rows().some((r) => r.id === g.id)) ?? null : null;
  const quiet = (href, text) => ui.h("a", { href, style: { display: "inline-flex", alignItems: "center", minHeight: "44px", fontWeight: "600" } }, text);

  const search = ui.h("input", { type: "search", value: q, placeholder: "e.g. mortgage, Roth", "aria-label": "Search pages" });
  const chipDefs = [["all", "All"], ["ready", "Ready now"], ["soon", "Coming soon"]];
  const chips = ui.h("div", { class: "chips" });
  const phaseSel = ui.h("select", { "aria-label": "Phase", style: { width: "auto", minHeight: "44px", padding: "4px 10px", borderRadius: "999px", fontSize: "13px", fontWeight: "600" }, onChange: () => { filter = phaseSel.value === "" ? "all" : `phase-${phaseSel.value}`; draw(); } },
    ui.h("option", { value: "" }, "Any phase"), PHASES.map((p) => ui.h("option", { value: String(p.n) }, `Phase ${p.n}: ${p.title}`)));
  const head = ui.h("p", { class: "muted" });
  const list = ui.h("div");

  function draw() {
    chips.innerHTML = "";
    if (build) for (const [k, label] of chipDefs) chips.append(ui.h("button", { type: "button", class: `chip${filter === k ? " on" : ""}`, onClick: () => { filter = k; phaseSel.value = ""; draw(); } }, label));
    if (build) chips.append(phaseSel);
    phaseSel.value = filter.startsWith("phase-") ? filter.slice(6) : "";
    phaseSel.classList.toggle("on", filter.startsWith("phase-"));
    list.innerHTML = "";
    let qq = q.trim().toLowerCase();
    let shown = 0;
    // the topics, one row each: only 'All' with no word typed (the build view's other filters list flat, as before)
    if (!qq && filter === "all" && !one) {
      const tr = rows();
      list.append(ui.card("By topic", ui.h("ul", { class: "page-list" }, tr.map((r) => ui.h("li", {}, ui.h("a", { href: `#/overview/pages/topic-${r.id}`, class: "row-link" },
        ui.h("span", { class: "ic ic-sm" }, r.icon),
        ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, r.title), ui.h("div", { class: "d" }, `${build ? `${r.ready} of ${r.count} ready` : `${r.count} page${r.count === 1 ? "" : "s"}`}, like ${andList(r.like)}`))))))));
      shown = tr.reduce((n, r) => n + r.count, 0);
      head.textContent = `${shown} pages.`;
      return;
    }
    // nothing matches: one slip forgiven (core/search.js respell); the list is drawn for the word the pages use
    let fix = null;
    if (qq) {
      const topicOf = (m) => GROUPS.find((g) => g.id === m.group)?.title ?? "";
      const pool = offered().filter((m) => (filter === "ready" ? isReady(m) : filter === "soon" ? !isReady(m) : true));
      fix = respell(pool, qq, { groupTitle: (m) => topicOf(m) });
      if (fix) qq = fix.query;
    }
    // pages named for the word come first, in one short card above the topics (x-2: "mortgage" listed Life timeline
    // before the page called Mortgage, which sat under the keyboard). Named = core/search.js matchScore under 1: the
    // page's name or one of its phrases holds the word as whole words, never inside another word ("car" is not
    // Medicare); the closest first (wave 1, 2026-11-11: N5 on All pages)
    if (qq) {
      const topic = (m) => GROUPS.find((g) => g.id === m.group)?.title ?? "";
      const best = [...modules.values()].filter((m) => features.enabled(m) && ctx.shown(m))
        .filter((m) => (filter === "ready" ? isReady(m) : filter === "soon" ? !isReady(m) : true))
        .map((m) => ({ m, s: matchScore(m, topic(m), qq) })).filter((x) => x.s >= 0 && x.s < 1)
        .sort((a, b) => a.s - b.s || (a.m.order ?? 100) - (b.m.order ?? 100)).slice(0, 4).map((x) => x.m);
      if (best.length) list.append(ui.card("Best match", ui.h("ul", { class: "page-list" }, best.map((m) => ui.h("li", {}, ui.h("a", { href: `#/${m.group}/${m.id}`, class: "row-link" },
        ui.h("span", { class: "ic ic-sm" }, m.icon ?? GROUPS.find((g) => g.id === m.group)?.icon ?? ""),
        ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, m.title), ui.h("div", { class: "d" }, m.purpose ?? ""))))))));
    }
    for (const g of GROUPS) {
      if (one && !qq && filter === "all" && g.id !== one.id) continue;   // one topic's screen
      const pages = [...modules.values()].filter((m) => m.group === g.id && features.enabled(m) && ctx.shown(m)).sort((a, b) => (a.order ?? 100) - (b.order ?? 100)).filter((m) => {
        if (filter === "ready" && !isReady(m)) return false;
        if (filter === "soon" && isReady(m)) return false;
        if (filter.startsWith("phase-") && Number(m.phase ?? 10) !== Number(filter.slice(6))) return false;
        if (qq && !matches(m, g.title, qq)) return false;   // core/search.js: plain words, first person, aliases
        return true;
      });
      // a page another topic also lists first (core/groups.js `also`: Debts under Debt, b2-P14): its row with what it is for (d1-P8), while
      // no word is typed; it stays in its own topic too, and is counted there once
      const also = qq || filter.startsWith("phase-") || filter === "soon" ? [] : (g.also ?? []).map((k) => modules.get(k)).filter((m) => m && m.group !== g.id && features.enabled(m) && ctx.shown(m) && isReady(m));
      if (!pages.length && !also.length) continue;
      shown += pages.length;
      list.append(ui.card(`${g.icon} ${g.title}`, ui.h("ul", { class: "page-list" }, also.map((m) => ui.h("li", {}, ui.h("a", { href: `#/${m.group}/${m.id}`, class: "row-link" },
        ui.h("span", { class: "ic ic-sm" }, m.icon ?? g.icon), ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, m.title), ui.h("div", { class: "d" }, ALSO_LINE[`${m.group}/${m.id}`] ?? ""))))), pages.map((m) => {
        const key = `${m.group}/${m.id}`;
        const ready = isReady(m);
        // A small icon on every row (the page's own, or its topic's) so titles line up (pass 2).
        // The whole row is the link (tester F-006).
        return ui.h("li", {}, ui.h("a", { href: `#/${key}`, class: "row-link" },
          ui.h("span", { class: "ic ic-sm" }, m.icon ?? g.icon),
          ui.h("span", { class: "body" }, ui.h("div", { class: "t" }, m.title, derived.noted.has(key) ? ui.h("span", { class: "pill accent" }, "your notes") : null), ui.h("div", { class: "d" }, m.purpose ?? "")),
          build ? ui.h("span", { class: "st" }, ready ? ui.h("span", { class: "pill ok" }, "ready") : ui.h("span", { class: "pill" }, `soon · phase ${m.phase ?? "?"}`)) : null));
      }))));
    }
    const shownQ = `“${fix ? fix.query : q.trim()}”`;
    if (!shown) list.append(ui.card(null, ui.muted(qq ? `No page matches ${shownQ}. Try another word, like mortgage, Roth or budget.` : "No pages match this filter.")));
    const p = filter.startsWith("phase-") ? phaseOf(filter.slice(6)) : null;
    if (one && !qq && filter === "all") { head.textContent = `${one.icon} ${one.title}: ${shown} page${shown === 1 ? "" : "s"}.`; return drawNext(); }
    head.textContent = qq ? (shown ? `${fix ? `${respellLine(fix)} ` : ""}${shown} page${shown === 1 ? "" : "s"} match${shown === 1 ? "es" : ""} ${shownQ}.` : "")
      : p ? `Phase ${p.n}: ${p.title}. ${p.blurb}` : (filter === "ready" ? "Pages you can use today." : filter === "soon" ? "Pages that are planned. Open one to leave notes on what it should do." : `${shown} pages.`);
  }
  // the foot of a topic's screen: on to the next topic that has pages, or back to the topics after the last
  function drawNext() {
    const tr = rows();
    const next = tr[tr.findIndex((r) => r.id === one.id) + 1];
    list.append(ui.h("p", {}, next ? quiet(`#/overview/pages/topic-${next.id}`, `Next topic: ${next.title} ›`) : quiet("#/overview/pages", "‹ All topics")));
  }
  // the word goes into the address once typing rests (Safari allows 100 address changes in 30 seconds; one per key would
  // use them up and break Back with the menu open: wave 1, breaker S4), and at once when the box is left or a result opened
  let keep = null;
  const keepWord = () => {
    clearTimeout(keep); keep = null;
    try { const base = location.hash.split("?")[0]; const want = q.trim() ? `${base}?q=${encodeURIComponent(q.trim())}` : base; if (location.hash !== want) history.replaceState(history.state, "", want); } catch { /* the address is a nicety */ }
  };
  search.addEventListener("input", () => { q = search.value; draw(); clearTimeout(keep); keep = setTimeout(keepWord, 400); });
  search.addEventListener("change", keepWord);
  list.addEventListener("click", () => { if (keep) keepWord(); }, true);
  if (one) root.append(ui.h("p", { style: { margin: "0 0 8px" } }, quiet("#/overview/pages", "‹ All topics")));
  root.append(ui.card(null, ui.field("Find a page", search), ui.h("div", { style: { height: "10px" } }), build ? chips : null, head));
  root.append(list);
  draw();
  return () => clearTimeout(keep);   // leaving the page: a word still waiting is not written over the next page's address
}
