// modules/retirement/ss-notice.js -- DOM only, shared by the retirement pages (projection, monte-carlo, historical,
// withdrawal-strategy). With no Social Security in the plan every one of them looks far worse than it is ("26%: weak",
// "Runs out in 2061") and only a grey sentence said why. This notice says so first, with the two answers: add it, or say
// you will not get it (saved as the setup's own "none", so the Dashboard and these pages agree and it never asks again).
import { ssMissingFor, lastsWithoutSs } from "../overview/setup/compute.js";
import { nameOf, isYou } from "../../core/words.js";

let pending = null;   // the confirmation, shown on the next render (the shell re-renders after store.update)

/** Does the notice show its filled "Add Social Security"? (A page passes it on as `quiet` to its own buttons: one filled button.) */
export const ssAsks = (plan) => ssMissingFor(plan).length > 0;

/**
 * ssNotice(ctx, { proj }) -> the notice card, or null. `proj`: the page's own Will the money last? answer, handed in by that page
 * only. When that answer stands without the figure (overview/setup lastsWithoutSs, the one rule every overview page asks), the
 * page does not look worse than it is: the notice says the money lasts even so, in the calm (info) look, with the same two
 * answers (z1 fix round, critic P3: "looks worse than it is" sat right above "The money lasts"). The other pages keep their words:
 * their chances and years still look worse without it.
 */
export function ssNotice(ctx, { proj = null } = {}) {
  const { ui, store, plan } = ctx;
  if (pending) { const msg = pending; pending = null; const n = ui.notice("ok", msg); setTimeout(() => n.remove(), 5000); return n; }
  const missing = ssMissingFor(plan);
  if (!missing.length) return null;
  const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent");
  const self = adults.find((p) => p.role === "self");
  // one missing figure in a household of two: name whose it is, so "I won't" never marks the other person
  const one = missing.length === 1 && adults.length > 1 ? missing[0] : null;
  const isMe = one && self && one.id === self.id;
  const who = one ? `${one.name}'s Social Security is` : "Social Security is";
  const label = !one ? (missing.length === 1 ? "I won't get Social Security" : "We won't get Social Security") : isMe ? "I won't get Social Security" : `${one.name} won't get Social Security`;
  const names = missing.map((m) => m.name).filter(Boolean).join(" and ");
  let stands = null;
  if (proj) { try { stands = lastsWithoutSs(plan, { today: ctx.fmt?.today?.() ?? null, proj }); } catch { stands = null; } }
  const ask = `Add an estimate (ssa.gov shows ${one && !isMe ? "theirs" : "yours"}), or say ${one && !isMe ? `${one.name} will` : "you will"} not get it.`;
  return ui.card(null,
    stands ? ui.notice("info", `${who} not counted yet. The money lasts even without it. ${ask}`) : ui.notice("warn", `${who} not counted yet, so this page looks worse than it is. ${ask}`),
    ui.row(ui.h("a", { class: "btn", href: "#/retirement/social-security" }, "Add Social Security"),
      ui.button(label, () => {
        pending = `Saved: no Social Security for ${names || "you"}. Change it on the Social Security page.`;
        store.update((p) => { p.guide = p.guide ?? {}; p.guide.setup = p.guide.setup ?? {}; p.guide.setup.ss = p.guide.setup.ss ?? {}; for (const m of missing) p.guide.setup.ss[m.id] = "none"; });
      }, { class: "secondary" })));
}

// ---------------------------------------------------------------- the same, as one row under a page's answer (ul-l2)
// p8-projection-top-notice-above-answer, p7-historical-notice-above-title: the card above sat over the page's title and its
// answer, with its own filled button, and said "looks worse than it is" above "70 of 70" and "100 of 100 ... Strong". Chance the
// money lasts, If history repeated and How much to take out draw this row instead, directly under their answer, as Will the money
// last? draws its own (projection/view.js ssRow): "Sam's Social Security is not counted yet." with "Add it ›" and a quiet "Sam
// won't get it" (saved as Get started's own "none", with the kit's Undo). It has no filled button, so the page's own stays the one.
let linePending = null;   // { text, undo?, putBack? }: the green line after "won't get it" (or its Undo), drawn on the next render

/** The tones of the row: "worse" (amber: the answer could get better with the figure), "best" (the answer is already the best it
 * can be: a calm line that says so), "plain" (a calm line with no claim: the page has no answer to weigh yet). */
export const SS_LINE_TONES = Object.freeze(["worse", "best", "plain"]);

/**
 * ssLineWords(plan, tone) -> { say, wont, names } or null when no figure is missing. say: the row's sentence; wont: the quiet
 * button's words. One missing in a household of two names that person ("Sam's Social Security is not counted yet.", "Sam won't
 * get it"; the person who uses the app: "I won't get it"); both missing, or one adult alone: "Your Social Security ...", "We won't
 * get it" / "I won't get it".
 */
export function ssLineWords(plan, tone = "plain") {
  const missing = ssMissingFor(plan);
  if (!missing.length) return null;
  const adults = (plan.household?.people ?? []).filter((p) => p.role !== "dependent");
  const self = adults.find((p) => p.role === "self");
  const one = missing.length === 1 && adults.length > 1 ? missing[0] : null;
  const me = one && ((self && one.id === self.id) || isYou(one.name));
  const whose = one ? nameOf(one.name) : "your";
  const who = `${whose.charAt(0).toUpperCase()}${whose.slice(1)} Social Security is not counted yet`;
  const wont = one ? `${me ? "I" : one.name} won't get it` : missing.length > 1 ? "We won't get it" : "I won't get it";
  const say = tone === "worse" ? `${who}, so this page looks worse than it is.` : tone === "best" ? `${who}. The money lasts even without it.` : `${who}.`;
  return { say, wont, names: missing.map((m) => m.name).filter(Boolean).join(" and "), missing };
}

/**
 * ssLine(ctx, { tone }) -> the row (amber notice for "worse", a small calm line otherwise), the green line of a save just made
 * (with Undo), or null. Drawn by the page where its answer is, at the same time as the answer (so nothing jumps).
 */
export function ssLine(ctx, { tone = "plain" } = {}) {
  const { ui, store, plan } = ctx;
  if (linePending) {
    const p = linePending;
    linePending = null;
    return p.putBack || !p.undo ? ui.notice("ok", p.text)
      : ui.notice("ok", p.text, { undo: p.undo, undone: (r) => { linePending = { text: ui.undoneWords ? ui.undoneWords(r, "Put back: Social Security is not counted yet, as before.") : "Put back.", putBack: true }; } });
  }
  const w = ssLineWords(plan, SS_LINE_TONES.includes(tone) ? tone : "plain");
  if (!w) return null;
  const save = () => {
    const pend = { text: `Saved: no Social Security for ${w.names || "you"}. Change it on the Social Security page.` };
    linePending = pend;
    const write = (p) => { p.guide = p.guide ?? {}; p.guide.setup = p.guide.setup ?? {}; p.guide.setup.ss = p.guide.setup.ss ?? {}; for (const m of w.missing) p.guide.setup.ss[m.id] = "none"; };
    if (ui.undoable) { const u = ui.undoable(store, write); if (u) pend.undo = u; } else store.update(write);
  };
  // inline looks only (no style sheet: its text would be read as the row's words); every tap target 44 px high
  const links = ui.h("span", { class: "ss-links", style: { display: "inline-flex", flexWrap: "wrap", alignItems: "center", columnGap: "16px", maxWidth: "100%", verticalAlign: "middle" } },
    ui.h("a", { href: "#/retirement/social-security", class: "ss-add", style: { display: "inline-block", padding: "12px 0", whiteSpace: "nowrap" } }, "Add it \u203a"),
    ui.h("button", { type: "button", class: "secondary ss-wont", onClick: save, style: { background: "none", border: "0", color: "var(--muted)", fontWeight: "400", padding: "0", minHeight: "44px", textAlign: "left", whiteSpace: "nowrap" } }, w.wont));
  const words = [ui.h("span", { class: "ss-say" }, w.say), " ", links];
  if (tone !== "worse") return ui.h("div", { class: "small ss-line", dataset: { ss: tone }, style: { marginTop: "12px" } }, ...words);
  const n = ui.notice("warn", words);
  n.classList?.add?.("ss-line");
  if (n.dataset) n.dataset.ss = tone;
  return n;
}
