// modules/scenarios/advisor-plan/view.js -- DOM only. The advisor's assumptions in one form; then their
// plan against yours, which assumption makes the difference, what the fee costs, and their quoted chance
// against the one this app gets with the same assumptions. Runs on the PC when connected.
import { LEVERS, PATHS, chanceShown, verdictWords } from "../compare/compute.js";
import { knownChance } from "../../retirement/careful.js";
import { ADVISOR_LEVERS, ADVISOR_FIRST } from "./compute.js";
import { part, links } from "../../../core/ui/more.js";
import { needsWords } from "../../../core/words.js";
import { needsFirst } from "../../retirement/needs.js";

let pending = null;   // the confirmation shown on the next render

const STYLE = `
.ap-root .ap-figs { list-style: none; margin: 0; padding: 0; }
.ap-root .ap-figs li { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: var(--fs-sm); align-items: baseline; }
.ap-root .ap-figs li:last-child { border-bottom: 0; }
.ap-root .ap-figs .ap-h { color: var(--muted); font-size: var(--fs-xs); text-transform: uppercase; letter-spacing: .04em; }
.ap-root .ap-figs b { white-space: nowrap; text-align: right; min-width: 80px; }
.ap-root .ap-eff { list-style: none; margin: 0; padding: 0; }
.ap-root .ap-eff li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--line); }
.ap-root .ap-eff li:last-child { border-bottom: 0; }
.ap-root .ap-amt { color: var(--text-2); white-space: nowrap; }
.ap-root .ap-verdict { margin: 0 0 8px; }
.ap-root .ap-say { margin: 0; }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n / 10) * 10, cur);
  const thousand = (n) => fmt.money(Math.round(n / 1000) * 1000, cur);   // what is left, to the nearest $1,000 as on Compare (uz-z9)
  const pct = (x) => `${Math.round(x * 100)}%`;
  const root = ui.h("div", { class: "ap-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }
  const host = ui.h("div");
  root.append(host);
  host.append(ui.notice("info", "Running your plan and the advisor's..."));
  ctx.computeRemote("scenarios/advisor-plan", { today: fmt.today() }).then(draw, (e) => host.replaceChildren(ui.notice("error", `The comparison could not run: ${e}. Reload the page; if it keeps happening, check Will the money last? first.`)));

  function draw(d) {
    host.replaceChildren();
    if (!d.entered) host.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "Check an advisor's plan"),
      // plain sentences, no "engine" (un-n3, p12-11: 65 words)
      ui.h("p", { class: "lede" }, "Got a plan from an advisor? Type in the figures from their report; a box left empty keeps your own.")));
    // not ready: one button per missing piece and no form, so nothing can be typed that would then compare against nothing
    // (review round 1 N2: the form showed on a blank plan and its button said "Compared: their plan is below" over an empty page)
    if (!d.ready) {
      host.append(ui.card(null, ...needsFirst(ui, d.missing, "The boxes for the advisor's figures appear here once your own plan can run.", () => [ui.h("p", {}, needsWords("To compare, your plan needs", d.missing)),
        ui.h("p", { class: "muted small" }, "Fill these in first; the boxes for the advisor's figures appear here once your own plan can run."),
        ui.row(ui.h("a", { class: "btn", href: "#/retirement/projection" }, "Open Will the money last?"))])));
      return;
    }
    if (d.entered && d.theirs) {
      const y = d.yours, t = d.theirs;
      // the chance: Chance the money lasts' own figure for your plan when it ran on this visit, the advisor's moved from it by its
      // difference on the same pretend futures; else "about", to the nearest 5 (as Compare; stress test 2026-11-11, review-w7 2)
      const known = knownChance(ctx);
      const ys = chanceShown(y.chance, null, known), ts = chanceShown(y.chance, t.chance, known);
      const about = ys.about || ts.about;
      const row = (label, a, b) => ui.h("li", {}, ui.h("span", {}, label), ui.h("b", {}, a), ui.h("b", {}, b));
      // the verdict in words first, as on Compare (uz-z9, p12-02); a warning when the money stops lasting or the chance falls a lot
      const v = verdictWords(d.firm ? `${d.firm}'s plan` : "The advisor's plan", y, t, { money: thousand, planChance: ys, chance: ts });
      const verdict = v.tone === "bad" ? ui.notice("warn", v.text) : ui.h("p", { class: "ap-verdict" }, v.text);
      // the chance explained one tap away (uz-z9, p12-02: the note was 47 words)
      const chanceHow = about ? `Both are tried on the same ${PATHS} pretend futures, so the difference is fair; the chance is rounded to the nearest 5. Open Chance the money lasts for your plan's exact figure; this page then uses it.` : `Your chance is the one from Chance the money lasts; the advisor's goes up or down by how their version did against yours on the same ${PATHS} pretend futures.`;
      host.append(ui.card(d.firm ? `Your plan and ${d.firm}${/s$/i.test(d.firm) ? "'" : "'s"}` : "Your plan and the advisor's", verdict, ui.h("ul", { class: "ap-figs" },
        ui.h("li", {}, ui.h("span", {}), ui.h("span", { class: "ap-h" }, "Yours"), ui.h("span", { class: "ap-h" }, "Advisor's")),
        // the chance first, the straight-line run named as what it is (stress test 2026-11-11, RC-8: "Yes" over "37%")
        row("Chance it lasts", ys.text, ts.text),
        row("If markets do as well as average", y.success ? "lasts" : `runs out in ${y.failYear}`, t.success ? "lasts" : `runs out in ${t.failYear}`),
        row("Could spend a month", money(y.affordableMonthly), money(t.affordableMonthly)),
        row("Plans to spend a month", money(y.spendingMonthly), money(t.spendingMonthly)),
        row("Left at the end (average markets)", thousand(y.endReal), thousand(t.endReal))),
        ui.h("div", { class: "folds" }, part(ctx, { id: "how", kind: "how", says: `${PATHS} pretend futures`, body: [ui.h("p", { class: "small ap-say" }, "Could spend a month is the most each version could spend a month in retirement and still last. Left at the end is what is left in the last year if markets do as well as average."), ui.h("p", { class: "small ap-say" }, chanceHow)] })),
        ui.h("p", { class: "muted small" }, `The advisor's version: ${d.described.join("; ")}. Today's dollars.`)));
      if (d.effects.length) host.append(ui.card("What makes the difference", ui.h("p", { class: "muted small" }, "Each of their assumptions on its own, put into your plan: how much more or less room it leaves a month (what the plan could spend, less what it plans to spend)."),
        ui.h("ul", { class: "ap-eff" }, d.effects.map((e) => ui.h("li", {}, ui.h("span", {}, e.text[0].toUpperCase() + e.text.slice(1)), ui.h("span", { class: "ap-amt" }, `${e.roomMonthly >= 0 ? "+" : "−"}${money(Math.abs(e.roomMonthly))} a month`))))));
      if (d.feeCost) host.append(ui.card("What the fee costs", ui.row(ui.stat("Over the plan", money(d.feeCost.endReal), "less left at the end, today's dollars"), ui.stat("A month", money(d.feeCost.affordableMonthly), "less you could spend in retirement")),
        ui.h("p", { class: "muted small" }, `A fee of ${Math.round(d.fee * 1000) / 10}% a year comes out every year whatever the markets do. Whether the advice is worth it is your call; this is its price.`)));
      // the gap from the figure shown above, so the card and the table never disagree
      const gap = d.quotedChance !== null && ts.value !== null ? d.quotedChance - ts.value : null;
      if (gap !== null) host.append(ui.card("Their quoted chance", ui.h("p", {}, `They quote ${pct(d.quotedChance)}; with the same assumptions this app gets ${ts.text}. ${Math.abs(gap) < 0.05 ? "Close enough: different simulations differ by a few points." : gap > 0 ? "Theirs is higher. Worth asking whether their figure includes the fee, inflation on spending, and taxes, and how volatile they assume markets are." : "Theirs is lower: their simulation is more cautious than this one."}`)));
    }
    host.append(formCard(d));
    // each row the question it answers (un-n3, p12-19)
    host.append(links(ctx, [{ href: "#/scenarios/compare", ask: "What if I change one thing myself?", says: "Scenario compare" }, { href: "#/system/assumptions", ask: "What does my own plan assume?", says: "Assumptions" }]));
  }

  function formCard(d) {
    const A = plan.advisor ?? {};
    const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent");
    // first the few figures a report always gives (ADVISOR_FIRST: stock return, inflation, retirement age, spending), then
    // every other one under "More details (optional)", which opens by itself when it holds a figure (un-n3, p12-11: ~12 boxes)
    const fields = [];
    const order = [...ADVISOR_FIRST, ...ADVISOR_LEVERS.filter((k) => !ADVISOR_FIRST.includes(k))];
    for (const lv of order.map((k) => LEVERS.find((l) => l.key === k)).filter(Boolean)) for (const a of lv.person ? adults : [null]) {
      const k = lv.person ? `${lv.key}:${a.id}` : lv.key;
      // spending: what your plan spends before health cover (the engine's figure), the one an advisor's typed figure is set against
      const now = lv.key === "spendingMonthly" && d?.yours ? Math.round(d.yours.spendingMonthly) : lv.person ? lv.get(plan, a.id) : lv.get(plan);
      fields.push({ key: k, label: a ? `${a.name}: ${lv.label.charAt(0).toLowerCase() + lv.label.slice(1)}` : lv.label, type: lv.type, min: lv.min ?? 0, max: lv.max, step: lv.type === "number" ? "1" : undefined, more: !ADVISOR_FIRST.includes(lv.key), 
        // the person's own figure is the grey hint inside the empty box (un-n3, p12-11: a line under each box pushed Compare
        // off the first screen); the box's own "%" or "$" says the unit
        placeholder: lv.key !== "extraSavingMonthly" && now !== null && now !== undefined && now !== 0 ? `yours: ${lv.type === "percent" ? Math.round(now * 1000) / 10 : lv.type === "money" ? money(now).replace(/^[^\d]+/, "") : now}` : undefined,
        help: lv.key === "extraSavingMonthly" ? "what they recommend saving beyond what you save now" : undefined });
    }
    fields.push({ key: "fee", label: "Their fee a year", type: "percent", min: 0, max: 5, more: true, help: "the advisory fee, plus the funds' own costs if they say" }, { key: "quotedChance", label: "Chance of success they quote", type: "percent", min: 0, max: 100, more: true },
      { key: "firm", label: "Advisor or firm", type: "text", more: true, placeholder: "e.g. the firm's name" }, { key: "date", label: "Date of the plan", type: "date", more: true },
      { key: "notes", label: "Their recommendations", type: "textarea", rows: 3, more: true });
    const said = ui.h("div");   // a refusal, under the form's button
    const values = { firm: A.firm ?? "", date: A.date ?? "", fee: A.fee ?? null, quotedChance: A.quotedChance ?? null, notes: A.notes ?? "", ...(A.changes ?? {}) };
    const form = ui.form(fields, values, (v) => {
      const changes = {};
      for (const f of fields) if (!["firm", "date", "fee", "quotedChance", "notes"].includes(f.key) && v[f.key] !== null && v[f.key] !== undefined && v[f.key] !== "") changes[f.key] = v[f.key];
      // nothing from their report typed: nothing to compare, said at the button (stress test 2026-11-11, RC-1: "saved", and nothing compared)
      const nothing = !Object.keys(changes).length && !(v.fee > 0) && (v.quotedChance === null || v.quotedChance === undefined);
      if (nothing && !d.entered) {
        said.replaceChildren(ui.notice("error", "Type at least one figure from their report (a return, the spending, a retirement age or their fee), then tap Compare."));
        ctx.announce?.("Type at least one figure from their report, then tap Compare.");
        return;
      }
      said.replaceChildren();
      pending = nothing ? "Their figures are cleared: the page is empty again." : d.entered ? "Advisor's plan saved." : d.ready ? "Compared: their plan is below, next to yours." : "Saved. Their plan shows here once your own plan can run.";
      store.update((p) => { p.advisor = { firm: (v.firm ?? "").trim(), date: v.date || "", fee: v.fee ?? null, quotedChance: v.quotedChance ?? null, notes: v.notes ?? "", changes }; });
    }, { submitLabel: d.entered ? "Save changes" : "Compare" });
    if (!d.entered) return ui.card("From their report", form, said);
    return ui.h("details", { class: "card fold fold-card" }, ui.h("summary", {}, ui.h("h2", {}, "Their assumptions"), ui.h("span", { class: "fold-status" }, d.firm || "entered"), ui.h("span", { class: "fold-chev" }, "›")), form, said);
  }
}
