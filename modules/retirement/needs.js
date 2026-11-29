// modules/retirement/needs.js -- the view side, shared by the retirement pages that cannot work out their answer yet: one
// block with a short heading, one button for the first thing the plan still needs, and a checklist of the three things
// (2026-11-26 review; before it, one button for each thing missing, the first one filled). (Stress test
// 2026-11-11, RB2 and R-A9: the empty pages listed what was missing as plain text and sent a newcomer to Will the money last?,
// which listed the same things again before anything could be typed; some made the way on a small word inside a sentence.)
// It reads projection buildInputs' `missing` strings (the golden keys read them, so they stay as they are) and is DOM only.

// The three things every retirement answer rests on, in the order a newcomer types them, with the words the checklist says
// (usability review 2026-11-26, p7-empty-prereq-wall and p8-empty-four-chips: a 40-word "needs three things" sentence and
// four equal chips, one filled, on about fifteen pages; now one short block, one filled button for the first thing missing,
// and a three-line checklist with the done lines ticked).
export const NEEDS = Object.freeze([
  { key: "people", line: "Who lives here", label: "Add the people in your home ›", href: "#/household/people" },
  { key: "own", line: "What you own", label: "Add what you own ›", href: "#/balance/net-worth" },
  // the box is on Will the money last?, which opens its settings at the box for ?type=spending
  { key: "spend", line: "What you spend", label: "Add what you'll spend ›", href: "#/retirement/projection?type=spending" },
]);
/** needKey(text) -> "people" | "own" | "spend" for one projection `missing` string, or null (a plan longer than the history). */
export function needKey(text) {
  const t = String(text);
  if (/People page/.test(t)) return "people";
  if (/Net worth page/.test(t)) return "own";
  if (/spend in retirement/.test(t)) return "spend";
  return null;
}

/** needAct(text) -> { href, label } for one `missing` string, or null when no page types it (e.g. a plan longer than the history).
 * A birth date that does not work (everyone past the plan's end) is "Check the birth dates ›": the people are there. */
export function needAct(text) {
  const key = needKey(text);
  if (!key) return null;
  if (key === "people" && !/^a person with a birth date on the People page$/.test(String(text))) return { href: "#/household/people", label: "Check the birth dates ›" };
  const n = NEEDS.find((x) => x.key === key);
  return { href: n.href, label: n.label };
}

/** The block's heading: "This page needs 3 things first" while all three are missing, then "1 of 3 done", "2 of 3 done"
 * (c3 fix P15: "First, 3 things" had no verb). */
export const needsHead = (left, of = NEEDS.length) => (left >= of ? `This page needs ${of} things first` : `${of - left} of ${of} done`);
// no stylesheet of its own: the checklist is the kit's .steps list (44 px rows), the rest inline (no global CSS)
const HIDDEN = { position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };

/** needButtons(ui, missing, { quiet }) -> one block for a page that cannot answer yet, or null when nothing in `missing` is
 * typed on a page (the page then shows its own way on): a short heading, ONE button for the first thing missing (filled, or
 * outlined with `quiet` when the page already shows a filled button above: the Social Security notice's "Add Social Security";
 * whole-app sweep x3, 2026-11-16), then the three lines "Who lives here", "What you own", "What you spend": done ones ticked,
 * the missing ones links to where each is typed (the first one highlighted, the same place as its button). With one thing
 * left the checklist is not drawn: "2 of 3 done" and the button say it (c3 fix P15: two struck-through rows for one ask). */
export function needButtons(ui, missing, { quiet = false } = {}) {
  const list = (missing ?? []).map(String);
  const byKey = new Map();
  for (const m of list) { const k = needKey(m); if (k && !byKey.has(k)) byKey.set(k, needAct(m)); }
  if (!byKey.size) return null;
  const first = NEEDS.find((n) => byKey.has(n.key));
  const act = byKey.get(first.key);
  const h = ui.h;
  const rows = NEEDS.map((n, i) => {
    const done = !byKey.has(n.key);
    const next = n.key === first.key;
    const num = h("span", { class: "num", "aria-hidden": "true" }, done ? "\u2713" : String(i + 1));
    const lbl = h("span", { class: "lbl" }, n.line);
    if (done) return h("li", { class: "done" }, num, lbl, h("span", { style: HIDDEN }, ": done"));
    const a = byKey.get(n.key);
    return h("li", { class: next ? "next" : null }, h("a", { class: "step-link", href: a.href }, num, lbl, h("span", { class: "chev", "aria-hidden": "true" }, "›")));
  });
  const one = byKey.size === 1 && NEEDS.length > 1;
  return h("div", { class: "needs-block", "data-needs": [...byKey.keys()].join(" ") },
    h("p", { class: "needs-head", style: { margin: "0 0 8px", fontWeight: "650" } }, needsHead(byKey.size)),
    ui.row(h("a", { class: quiet ? "btn secondary" : "btn", href: act.href }, act.label)),
    one ? null : h("ol", { class: "steps", style: { marginTop: "12px" }, "aria-label": "What this page needs" }, ...rows));
}

/**
 * unknownHero(ui, words, { title }) -> the hero for a plan with nothing saved for retirement and nothing going in (projection's
 * retirementUnknown; `words` from its unknownWords): the page's title, the one sentence, and one filled link to Net worth, as Will
 * the money last?, Goal seek and What matters most show it (whole-app sweep x3, 2026-11-16: twelve pages said "runs out at 65").
 */
export function unknownHero(ui, words, { title = "We don't know yet", quiet = false } = {}) {
  return ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, title), ...unknownBody(ui, words, { quiet }));
}
/** The hero's inside alone (the sentence and the link), for a page whose hero is already drawn while its answer is worked out.
 * `quiet`: the link outlined, under the Social Security notice's filled "Add Social Security" (as Will the money last? does). */
export function unknownBody(ui, words, { quiet = false } = {}) {
  return [ui.h("p", { class: "lede" }, words), ui.row(ui.h("a", { class: quiet ? "btn secondary" : "btn", href: "#/balance/net-worth" }, "Add what you own ›"))];
}

/** needsFirst(ui, missing, lead, fallback, { quiet }) -> the nodes a page that cannot answer yet shows: its one purpose line
 * (`lead`, or nothing) and the block, or `fallback()` (the page's own words and way on) when no line of the block applies.
 * The pages' old list of what is missing ("It needs the same answers as ...:") is not drawn beside the block: the block's
 * checklist says it. */
export function needsFirst(ui, missing, lead, fallback, { quiet = false } = {}) {
  const block = needButtons(ui, missing, { quiet });
  if (!block) return fallback();
  return [lead ? ui.h("p", { class: "lede" }, lead) : null, block].filter(Boolean);
}
