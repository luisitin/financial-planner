// modules/system/audit/view.js -- DOM only. The change log: the PC's copies of the plan (GET /api/plan/backups, then
// each copy from GET /api/plan/backups/<name>) and the plan on the PC now (GET /api/plan), each brought up to date
// once and compared in order by compute.js's entryFor(). Read-only: nothing here changes the plan; Backups is where a
// copy is put back. Each visit starts fresh (the shell runs the cleanup this returns before every redraw and page).
import { listOf, entryFor, firstOf, prepare, asPlan } from "./compute.js";

const FIRST = 10;     // saves shown first, and added by "Show earlier changes"
const AT_ONCE = 4;    // copies asked for at the same time
let visit = 0;        // a new visit ignores answers from the last one
let names = null;     // the copies' names, newest first (null = not asked yet)
let now = null;       // the plan on your computer now, brought up to date
let failed = null;    // why the list, the plan or a copy could not be read
let want = FIRST;     // how many saves to show
let copies = {};      // name -> the copy brought up to date, or null when damaged; dropped once both its saves are known
let saves = {};       // name -> the save made at that copy's time (entryFor), kept for the visit

const STYLE = `
.au-root .au-change { margin: 6px 0 0; }
.au-root .au-change b { font-weight: 600; }
.au-root .au-day { margin: 18px 0 4px; font-size: var(--fs-sm); color: var(--muted); font-weight: 600; }
.au-root .au-day:first-child { margin-top: 4px; }
`;

export function render(page, ctx) {
  draw(page, ctx);
  return () => { visit++; names = null; now = null; failed = null; want = FIRST; copies = {}; saves = {}; };
}

function draw(page, ctx) {
  const { ui, fmt, store, api, modules } = ctx;
  const root = ui.h("div", { class: "au-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  const mine = visit;
  const redraw = () => { if (!root.isConnected || mine !== visit) return; page.replaceChildren(); draw(page, ctx); };
  const get = (p) => fetch(`${api.base()}${p}`, { headers: api.headers(), cache: "no-store" });

  // the heading starts as the page's name and becomes the answer in the branch that knows it (p13-audit-words); every draw
  // starts fresh, so a branch that does not set it keeps the name (not connected, asking, reading, failed)
  const head = ui.h("h1", {}, "What changed in your plan");
  const sandboxed = store.sandbox();
  // a save's day and time, as Backups writes a copy's, so the last change and the newest copy read alike
  // (the AM or PM kept on the time's line with a no-break space, as Backups' heading does)
  const short = (iso) => new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }).replace(/ ([AP]M)$/, "\u00a0$1");
  root.append(ui.h("section", { class: "card" }, head,
    ui.h("p", { class: "lede" }, "Each time your plan is saved, your computer keeps a copy of how it was just before. Putting the copies in order shows what every save changed, newest first.")));
  // in the sandbox, a quiet line under the heading of the card that lists changes, not above every state (p13-sandbox-words)
  const pretend = (text) => (store.sandbox() ? ui.notice("info", `You are trying things out on a pretend plan. ${text}`) : null);

  // the sandbox keeps its pretend plan in this browser, so the store is "local" there; the PC may still answer.
  // No PC address at all (the phone link, nothing typed on Settings): there is nobody to ask, in the sandbox too
  if ((store.backend() !== "server" && !store.sandbox()) || !api.base()) {
    root.append(ui.card("Not connected to your computer", ui.h("p", { class: "muted" }, "Your computer keeps the record of changes, and this device is not connected to it right now. Until it is, your changes are saved on this device only and do not show here."),
      ui.row(ui.h("a", { class: "btn", href: "#/system/settings" }, "Connect to your computer"))));
    return;
  }
  if (failed) {
    root.append(ui.card("Changes", ui.notice("error", "Your computer did not send the record of changes. Make sure your computer is on and the planner is running on it, then tap Try again."),
      ui.h("details", {}, ui.h("summary", {}, "Show details"), ui.h("p", { class: "muted small" }, failed)),
      ui.row(ui.button("Try again", () => { failed = null; redraw(); }))));
    return;
  }
  if (names === null || now === null) {
    root.append(ui.card("Changes", ui.h("p", { class: "muted" }, "Asking your computer for its copies…")));
    // the plan is asked for only when there are copies (a fresh PC has neither, and its 404 would be noise)
    get("/api/plan/backups").then((r) => (r.ok ? r.json() : Promise.reject(new Error(`the list: your computer answered ${r.status}`))))
      .then((l) => (listOf(l.backups ?? []).length ? get("/api/plan").then((r) => (r.ok ? r.json() : r.status === 404 ? {} : Promise.reject(new Error(`the plan: your computer answered ${r.status}`)))) : Promise.resolve({}))
        .then((p) => { if (mine !== visit) return; names = l.backups ?? []; now = prepare(p); }))
      .catch((e) => { if (mine === visit) failed = String(e.message ?? e); })
      .finally(redraw);
    return;
  }

  const list = listOf(names);   // newest first
  if (!list.length) {
    // a fresh computer's first save makes no copy (server.mjs keeps a copy only of a plan file already there), so "after your first save"
    // in the sandbox no change is ever recorded: its plan stays in this browser (core/store.js) and the computer copies only its
    // own plan file (server.mjs writePlan), so the promise would never come true (p13-backups-sandbox)
    head.textContent = sandboxed ? "A pretend plan keeps no record" : "Nothing has changed yet";
    root.append(ui.card("Changes", pretend("Nothing is recorded for your real plan yet."), ui.h("p", { class: "muted" }, sandboxed ? "Changes you try on the pretend plan never show here."
      : "Nothing yet. Change something on any page, then come back; each change after your first save shows here.")));
    return;
  }
  const slice = list.slice(0, Math.min(want, list.length));
  // the plans needed: a save's own copy and the one after it (the plan now for the newest), until the save is known
  const need = new Set();
  slice.forEach((b, i) => { if (!(b.name in saves)) { need.add(b.name); if (i > 0) need.add(slice[i - 1].name); } });
  const missing = slice.filter((b) => need.has(b.name) && !(b.name in copies));
  if (missing.length) {
    const one = (b) => get(`/api/plan/backups/${encodeURIComponent(b.name)}`).then(async (r) => {
      if (mine !== visit) return;
      if (r.ok) { const p = asPlan(await r.json().catch(() => null)); copies[b.name] = p ? prepare(p) : null; return; }
      if (r.status === 422) { copies[b.name] = null; return; }   // damaged
      if (r.status === 404) { names = null; saves = {}; copies = {}; return; }   // removed as newer copies came: start the list again
      throw new Error(`a copy: your computer answered ${r.status}`);
    });
    (async () => { for (let i = 0; i < missing.length && mine === visit && names !== null; i += AT_ONCE) await Promise.all(missing.slice(i, i + AT_ONCE).map(one)); })()
      .catch((e) => { if (mine === visit) failed = String(e.message ?? e); })
      .finally(redraw);
  } else {
    slice.forEach((b, i) => {
      if (b.name in saves) return;
      saves[b.name] = entryFor({ when: b.when, plan: copies[b.name] }, { plan: i === 0 ? now : copies[slice[i - 1].name] });
    });
    // a copy's plan is dropped once both saves it belongs to are known; the oldest shown is kept for the next ones
    slice.slice(0, -1).forEach((b) => { if (copies[b.name]) delete copies[b.name]; });
  }

  const known = slice.filter((b) => b.name in saves).map((b) => saves[b.name]);
  if (!known.length) {
    root.append(ui.card("Changes", ui.h("p", { class: "muted" }, "Reading the copies your computer keeps…")));
    return;
  }
  const entries = known.filter((e) => e.unreadable || e.count);
  const quiet = known.length - entries.length;
  // the answer: the last save that changed something, when its time is known and its copy could be read
  if (!entries.length) head.textContent = "Nothing you can see changed";
  else if (entries[0].when && !entries[0].unreadable) head.textContent = `${sandboxed ? "Your real plan's last change" : "Last change"}: ${short(entries[0].when)}`;

  // the time of a save; with seconds when another save shown has the same minute
  const minute = (iso) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const minutes = entries.filter((e) => e.when).map((e) => `${e.when.slice(0, 10)} ${minute(e.when)}`);
  const at = (iso) => (minutes.filter((m) => m === `${iso.slice(0, 10)} ${minute(iso)}`).length > 1 ? new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" }) : minute(iso));
  const dayOf = (iso) => new Date(iso).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const cur = ctx.plan?.meta?.currency;
  const more = (n) => (n > 0 ? ` and ${n} more` : "");
  const name = (l) => [l.text, Number.isFinite(l.amount) ? fmt.money(l.amount, cur, undefined, 2) : null, l.date ? fmt.date(l.date) : null].filter(Boolean).join(", ")
    + (l.fields?.length ? ` (${l.fields.slice(0, 3).join(", ")}${more(l.fields.length - 3)})` : "");
  const names3 = (labels) => { const f = firstOf(labels); return f.shown.map(name).join("; ") + (f.more ? `; and ${f.more} more` : ""); };
  const pageTitle = (key) => modules?.get?.(key)?.title ?? key;
  const line = (c) => {
    const parts = [];
    if (c.added.length) parts.push(`added ${names3(c.added)}`);
    if (c.removed.length) parts.push(`removed ${names3(c.removed)}`);
    if (c.changed.length) parts.push(`changed ${names3(c.changed)}`);
    const details = c.pages ? c.details.map((k) => `your note on ${pageTitle(k)}`) : c.details;
    if (details.length && !(details.length === 1 && details[0] === "changed")) parts.push(`changed ${details.slice(0, 4).join(", ")}${more(details.length - 4)}`);
    else if (details.length) parts.push("changed");
    return ui.h("p", { class: "rec-sub au-change" }, ui.h("b", {}, `${c.label}: `), parts.join(". "));
  };

  // grouped by day, a heading above each day's saves
  const days = [];
  entries.forEach((e, i) => {
    const d = e.when ? dayOf(e.when) : "";
    if (!days.length || days[days.length - 1].d !== d) days.push({ d, saves: [] });
    const twin = e.unreadable && entries[i - 1]?.unreadable;   // one damaged copy spoils the saves on both sides of it
    days[days.length - 1].saves.push(ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, e.when ? at(e.when) : "A save"),
        ui.h("span", { class: "rec-value" }, e.unreadable ? ui.h("span", { class: "pill warn" }, "can't show") : `${e.count} ${e.count === 1 ? "change" : "changes"}`)),
      e.by ? ui.h("div", { class: "rec-sub" }, `On ${e.by}`) : null,
      e.unreadable ? ui.h("p", { class: "rec-sub au-change" }, twin ? "See the save above." : "A saved copy from about this time is damaged, so this save's changes can't be shown. Your plan itself is fine.") : e.changes.map(line)));
  });
  const items = days.flatMap((x) => [ui.h("h3", { class: "au-day" }, x.d), ui.h("ul", { class: "records" }, x.saves)]);
  const shownSaves = known.length;
  const loadingMore = missing.length > 0;
  root.append(ui.card(shownSaves === 1 ? "Your last save" : `Your last ${shownSaves} saves`,
    pretend("The changes below are your real plan's."),
    entries.length ? ui.h("div", {}, items) : ui.h("p", { class: "muted" }, shownSaves === 1 ? "Your plan was saved, but nothing in it changed." : "Your plan was saved, but nothing in it changed in these saves."),
    quiet && entries.length ? ui.h("p", { class: "muted small" }, `${quiet} ${quiet === 1 ? "save" : "saves"} changed nothing you can see and ${quiet === 1 ? "is" : "are"} left out.`) : null,
    loadingMore ? ui.h("p", { class: "muted" }, "Loading earlier changes…")
      : list.length > slice.length ? ui.row(ui.button("Show earlier changes", () => { want += FIRST; redraw(); }, { class: "secondary" }))
      : ui.h("p", { class: "muted small" }, `That's everything. Your computer keeps only the most recent copies of your plan, so changes from before ${dayOf(list[list.length - 1].when)} no longer show.`)));

  root.append(ui.card("Undo a change", ui.h("p", { class: "muted" }, "Open Backups (Earlier copies of your plan) and put back the copy with the same time as the change. It holds your plan as it was just before it. This also undoes every change saved after it. Your plan as it is now is kept as a copy first, so you can switch back."),
    ui.row(ui.h("a", { class: "btn secondary", href: "#/system/backups" }, "Open Backups"))));
}
