// modules/system/help/view.js -- DOM only. Simple first (p13-help-redesign): one sentence and the search over every page,
// then the questions people ask (one tap opens an answer where it is), then every page by topic one quiet tap away (a part of
// core/ui/more.js), then the first steps with what is done (a step with nothing to do neither ticked nor counted).
import { compute, directory, tryAnswer, stepsToShow } from "./compute.js";
import { respellLine } from "../../../core/search.js";
import { demoHref } from "../../../core/demo/names.js";
import { part } from "../../../core/ui/more.js";
import { whereKept, whereAnswer } from "./where.js";

const STYLE = `
.hp-root .hp-steps { list-style: none; margin: 0; padding: 0; }
.hp-root .hp-steps li { border-bottom: 1px solid var(--line); }
.hp-root .hp-steps li:last-child { border-bottom: 0; }
.hp-root .hp-steps a { display: flex; gap: 12px; align-items: flex-start; padding: 11px 0; min-height: 44px; color: inherit; text-decoration: none; }
.hp-root .hp-mark { flex: none; width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; font-weight: 700; border: 2px solid var(--line-2); color: var(--muted); }
.hp-root .hp-done .hp-mark { background: var(--ok); border-color: var(--ok); color: var(--on-accent); }
.hp-root .hp-none .hp-mark { border-style: dashed; }
.hp-root .hp-none .hp-t { color: var(--text-2); }
.hp-root .hp-t { font-weight: 650; }
.hp-root .hp-d { color: var(--text-2); font-size: var(--fs-sm); }
.hp-root .hp-pages { list-style: none; margin: 0; padding: 0; }
.hp-root .hp-pages li { border-bottom: 1px solid var(--line); }
.hp-root .hp-pages li:last-child { border-bottom: 0; }
.hp-root .hp-pages a { display: block; padding: 10px 0; min-height: 44px; color: inherit; text-decoration: none; }
.hp-root .hp-pages a .hp-t { color: var(--accent); }
.hp-root .hp-soon { color: var(--muted); font-size: var(--fs-sm); font-weight: 400; }
.hp-root .hp-search { width: 100%; min-height: 44px; }
.hp-root .hp-qs { list-style: none; margin: 0; padding: 0; }
.hp-root .hp-qs > li { border-bottom: 1px solid var(--line); }
.hp-root .hp-qs > li:last-child { border-bottom: 0; }
.hp-root button.hp-open { width: 100%; min-height: 44px; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 0; border: 0; border-radius: 0; background: transparent; color: inherit; font-weight: 650; text-align: left; filter: none; }
.hp-root button.hp-open .hp-st { color: var(--muted); font-weight: 400; font-size: var(--fs-sm); margin-left: auto; white-space: nowrap; }
.hp-root button.hp-open .hp-chev { flex: none; color: var(--muted); transition: transform .15s; }
.hp-root button.hp-open[aria-expanded="true"] .hp-chev { transform: rotate(90deg); }
.hp-root .hp-a { padding: 0 0 12px; }
.hp-root .hp-a > p { margin: 0 0 12px; color: var(--text-2); }
.hp-root .hp-a > p:last-child { margin-bottom: 0; }
.hp-root .hp-a .chips { margin: 0 0 2px; }
.hp-root .hp-a a.chip { display: inline-flex; align-items: center; text-decoration: none; }
.hp-root .hp-a a.chip[aria-current] { border-color: var(--accent); color: var(--accent-ink); }
@media print { .hp-root .hp-a[hidden] { display: block !important; content-visibility: visible !important; } }
`;

// One row that opens in place: a question and its answer, or a topic and its pages. A button with aria-expanded; the
// answer is hidden "until found", so the browser's find-in-page still reaches it and opens it. Opening writes nothing.
let seq = 0;
function opener(ui, label, status, body) {
  const id = `hp-a-${++seq}`;
  const box = ui.h("div", { class: "hp-a", id, hidden: "until-found" }, ...[body].flat());
  const btn = ui.h("button", { type: "button", class: "hp-open", "aria-expanded": "false", "aria-controls": id },
    ui.h("span", {}, label), status ? ui.h("span", { class: "hp-st" }, status) : null, ui.h("span", { class: "hp-chev", "aria-hidden": "true" }, "›"));
  const set = (open) => {
    btn.setAttribute?.("aria-expanded", open ? "true" : "false");
    if (open) box.removeAttribute?.("hidden"); else box.setAttribute?.("hidden", "until-found");
  };
  btn.addEventListener?.("click", () => set(btn.getAttribute?.("aria-expanded") !== "true"));
  box.addEventListener?.("beforematch", () => set(true));
  return ui.h("li", { class: "hp-q" }, btn, box);
}

export function render(page, ctx) {
  const { ui, plan, modules, GROUPS, features } = ctx;
  const d = compute(plan);
  const steps = stepsToShow(plan);
  const root = ui.h("div", { class: "hp-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  const manifests = [...modules.values()].filter((m) => ctx.shown(m)).map((m) => ({ group: m.group, id: m.id, title: m.title, purpose: m.purpose, status: m.status, placeholder: m.placeholder, order: m.order, aliases: m.aliases, enabled: features.enabled(m) }));
  const link = (g, id) => `#/${g}/${id}`;

  // the first card: one sentence, where the plan is kept (help/where.js, the sentence Backups and Settings say too:
  // p13-where-kept), and the search over every page; what it finds shows right under it
  const box = ui.h("input", { type: "search", class: "hp-search", placeholder: "e.g. pay off the card", "aria-label": "Find a page" });
  const results = ui.h("div", {});
  function entry(p) {
    return ui.h("li", {}, ui.h("a", { href: link(p.group, p.id) }, ui.h("div", { class: "hp-t" }, p.title, p.planned ? ui.h("span", { class: "hp-soon" }, " · coming soon") : null), p.purpose ? ui.h("div", { class: "hp-d" }, p.purpose) : null));
  }
  const draw = () => {
    const dir = directory(manifests, GROUPS, box.value);
    results.replaceChildren();
    if (!dir.query) return;
    results.append(dir.results.length
      ? ui.h("div", {}, dir.meant ? ui.h("p", { class: "muted" }, respellLine({ typed: dir.typed, query: dir.meant })) : null, ui.h("p", { class: "muted small" }, `${dir.results.length} page${dir.results.length === 1 ? "" : "s"}`), ui.h("ul", { class: "hp-pages" }, dir.results.map(entry)))
      : ui.h("p", { class: "muted" }, `No page matches "${dir.query}". Try one word, like "tax" or "home".`));
  };
  box.addEventListener("input", draw);
  root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Help"),
    ui.h("p", { class: "lede" }, "Pick a question below, or type what you want to do."),
    ui.h("p", { class: "muted small" }, whereKept(ctx.live?.pc)),
    ui.field("Find a page", box), results));

  // questions
  // The household's view (core/view.js): no "coming soon" answer, no AI helper answer unless it answers. Where the plan is kept
  // is said as it is for this device in both views (where.js, the sentence Backups and Settings say too: p13-where-kept).
  const faq = (ctx.view.build ? d.faq : d.faq.filter((f) => !/Coming soon/.test(f.q) && (ctx.live.ai || !/AI helper/.test(f.q))))
    .map((f) => (/^Where is my plan kept/.test(f.q) ? { ...f, a: whereAnswer(!!ctx.live.pc) } : f));
  // "Can I try it without my numbers?": the answer's words follow what is on screen (a pretend family, or the person's
  // plan), and the three pretend families sit under it as plain links. Each opens the app again with the sandbox in the
  // address (core/demo/names.js demoHref), so the plan on this page is never touched by it.
  const where = { pathname: globalThis.location?.pathname ?? "", search: globalThis.location?.search ?? "" };
  const answer = (f) => {
    // one way on under an answer (`link`: a page, drawn only while this household is offered it)
    const to = f.link ? modules.get(f.link.key) : null;
    if (to && to.status !== "planned" && features.enabled(to) && ctx.shown(to)) return [ui.h("p", {}, f.a), ui.h("div", { class: "chips" }, ui.h("a", { class: "chip", href: link(to.group, to.id) }, f.link.label))];
    if (!f.demos) return [ui.h("p", {}, f.a)];
    const t = tryAnswer(ctx.store?.demo?.() ?? null);
    return [ui.h("p", {}, t.a), ui.h("div", { class: "chips" }, t.chips.map((c) => ui.h("a", { class: "chip", href: demoHref(c.id, where), "aria-current": c.current ? "true" : null }, c.current ? `${c.label} (open now)` : c.label)))];
  };
  root.append(ui.card("Questions people ask", ui.h("ul", { class: "hp-qs" }, faq.map((f) => opener(ui, f.q, null, answer(f))))));

  // every page by topic, one quiet tap away: a part (kind "item", its own name), built when first opened; each topic a row
  // that opens to its pages. The count of a topic is the pages on this phone that are switched on: the number Settings'
  // Pages gives as "N of M on" (settings/compute.js topicPages, p13-settings-pages-list)
  const dir = directory(manifests, GROUPS);
  const own = (s) => s.pages.length - (s.also ?? 0), ready = (s) => s.ready - (s.alsoReady ?? 0);
  const topicStatus = (s) => (ready(s) === own(s) ? `${own(s)} page${own(s) === 1 ? "" : "s"}` : `${ready(s)} of ${own(s)} ready`);
  if (dir.sections.length) root.append(part(ctx, { id: "topics", kind: "item", card: true, lazy: true,
    title: "Every page, by topic", says: `${dir.sections.length} topic${dir.sections.length === 1 ? "" : "s"}`,
    body: () => ui.h("ul", { class: "hp-qs" }, dir.sections.map((s) => opener(ui, `${s.icon} ${s.title}`, topicStatus(s), ui.h("ul", { class: "hp-pages" }, s.pages.map(entry))))) }));

  // the first steps, after the questions (p13-help-done-false): a step with nothing to do (no debts) is neither ticked nor
  // counted and says so; all done is one line
  if (steps.all) root.append(ui.card(null, ui.h("p", { class: "muted", style: { margin: 0 } }, "Your plan has the basics: every first step is done.")));
  else root.append(ui.card(`First steps: ${steps.done} of ${steps.total} done`,
    // (numbered among the counted steps only: a step with nothing to do takes a dash, not a number)
    ui.h("ol", { class: "hp-steps" }, ((n) => steps.steps.map((s) => [s, s.none ? 0 : ++n]))(0).map(([s, num]) => ui.h("li", { class: s.done ? "hp-done" : s.none ? "hp-none" : null }, ui.h("a", { href: link(...s.go) },
      ui.h("span", { class: "hp-mark", "aria-hidden": "true" }, s.done ? "✓" : s.none ? "–" : String(num)),
      ui.h("span", {}, ui.h("div", { class: "hp-t" }, s.title), ui.h("div", { class: "hp-d" }, s.done ? `Done. ${s.why}` : s.why))))))));
}
