// modules/system/diagnostics/view.js -- DOM only. "Is everything working?": the plan's own check (with a fix where one is
// safe), every page's sums run on the plan, where the plan is kept, the PC and the AI helper; versions and connection
// details folded last.
import { compute, applyFix, checkPages, STORAGE_LIMIT } from "./compute.js";

let pending = null;      // the confirmation shown on the next render
let pageCheck = null;    // { at (the plan's updatedAt), result } so a re-render does not run every page again

const STYLE = `
.dg-root .pill { margin-left: 0; white-space: nowrap; }
.dg-root .pill.bad { color: var(--bad); border-color: var(--bad); background: var(--bad-soft); }
.dg-root .dg-err { font-family: ui-monospace, monospace; font-size: 12px; overflow-wrap: anywhere; color: var(--muted); }
.dg-root .rec-actions { flex: 1 1 auto; flex-wrap: wrap; justify-content: flex-end; }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store, modules, api, ai } = ctx;
  const today = fmt.today();
  const d = compute(plan, { today });
  const root = ui.h("div", { class: "dg-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  // a fix carries its Undo and stays until the next change (no pop-up: ue-e1); other lines go after 4 seconds
  if (pending) { const said = typeof pending === "string" ? { text: pending } : pending; pending = null; const n = ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: (r) => { pending = ui.undoneWords(r, "Your plan is back as it was before the fix."); } } : {}); root.append(n); if (!said.undo) setTimeout(() => n.remove(), 4000); }

  const pill = (kind, text) => ui.h("span", { class: `pill ${kind}` }, text);
  const titleOf = (key) => modules?.get?.(key)?.title ?? key;
  const open = (key, label) => ui.h("a", { class: "btn secondary small", href: `#/${key}` }, label ?? `Open ${titleOf(key)}`);
  const bad = d.issues.filter((x) => x.level === "bad").length;
  const c = d.counts;
  const empty = !c.people && !c.accounts && !c.income && !c.expenses;

  // the summary: one line each, filled in as the checks answer
  const line = (title, sub) => {
    const value = ui.h("span", { class: "rec-value" }, pill("", "Checking…"));
    const subEl = ui.h("div", { class: "rec-sub" }, sub ?? "");
    const li = ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, title), value), subEl);
    return { li, set: (kind, text, more) => { value.replaceChildren(pill(kind, text)); if (more !== undefined) subEl.textContent = more; } };
  };
  const L = { plan: line("Your plan"), pages: line("Every page's sums"), kept: line("Where your plan is kept"), pc: line("The PC"), ai: line("The AI helper") };
  root.append(ui.h("section", { class: "card" }, ui.h("h2", {}, "Is everything working?"),
    ui.h("p", { class: "muted small" }, "A check of your plan and of the parts of the app that keep and use it. Nothing here changes your plan unless you press a button under a problem and confirm."),
    empty ? ui.h("div", { class: "notice info" }, ui.h("p", {}, "Your plan is empty, so there is nothing to check yet. Start with the people in your household, then what you own, earn and spend."), ui.row(ui.h("a", { class: "btn", href: "#/household/people" }, "Add the people"))) : null,
    ui.h("ul", { class: "records" }, Object.values(L).map((x) => x.li))));
  if (empty) L.plan.set("", "Empty", "Nothing to check yet: add the people in your household first.");
  else L.plan.set(d.issues.length ? (bad ? "bad" : "warn") : "ok", d.issues.length ? `${d.issues.length} to look at` : "No problems", d.issues.length ? "Listed below, with a fix where there is a safe one." : "The links checked between people, accounts, goals and policies point somewhere; dates are real dates; amounts are numbers.");
  const backend = store.backend?.() ?? "local";
  const sandbox = store.sandbox?.() ?? false;
  L.kept.set(sandbox ? "accent" : backend === "server" ? "ok" : "warn", sandbox ? "Pretend plan" : backend === "server" ? "On your PC" : "This browser only",
    sandbox ? "A pretend plan for trying things out, kept in this browser only; your real plan is untouched." : backend === "server" ? "Every device that connects to your PC sees the same plan; this browser keeps a copy for when it is offline." : "Other devices cannot see it, and clearing this browser's data would remove it: connect to your PC (Settings), or export a copy now and then.");

  // the plan's own check
  const problems = ui.card("Problems in your plan");
  if (!d.issues.length) problems.append(ui.notice("ok", "No problems found in your plan."));
  else problems.append(ui.h("ul", { class: "records" }, d.issues.map((x) => ui.h("li", {},
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${x.text}.`), ui.h("span", { class: "rec-value" }, pill(x.level === "bad" ? "bad" : "warn", x.level === "bad" ? "Problem" : "Check"))),
    x.names ? ui.h("div", { class: "rec-sub" }, x.names) : null,
    ui.h("div", { class: "rec-foot" }, ui.h("span", { class: "rec-actions" },
      x.fix ? ui.button(x.fix.label, () => {
        // at once, with an Undo (no pop-up: ue-e1): the green line says how many items it changed
        let text = "";
        // the line names the fix and what it touched, not only a count (e1-P8)
        const undo = ui.undoable(store, (q) => { const n = applyFix(q, x.key); text = `${x.fix.label}: done${x.names ? `, for ${x.names}` : ""} (${n === 1 ? "1 item" : `${n} items`} changed).`; });
        pending = undo ? { text, undo } : "Nothing needed changing.";
      }, { class: "small" }) : null,
      x.page ? open(x.page) : null))))));
  if (!(empty && !d.issues.length)) root.append(problems);

  // every page's sums on the plan (run once per version of the plan, after the page is shown)
  const pagesCard = ui.card("Every page's sums", ui.h("p", { class: "muted" }, "Running each page's numbers on your plan…"));
  root.append(pagesCard);
  const list = [...(modules?.values?.() ?? [])];
  const byStatus = (s) => list.filter((m) => m.status === s).length;
  const showPages = (r) => {
    L.pages.set(r.failed.length ? "bad" : "ok", r.failed.length ? `${r.failed.length} failed` : `All ${r.ran} work`, r.failed.length ? "Some pages could not work out their numbers: listed below." : `${r.ran} pages worked out their numbers from your plan without an error.`);
    pagesCard.replaceChildren(ui.h("h2", {}, "Every page's sums"),
      r.failed.length ? ui.h("ul", { class: "records" }, r.failed.map((f) => ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, f.title), ui.h("span", { class: "rec-value" }, pill("bad", "Error"))),
        ui.h("div", { class: "rec-sub" }, "This page could not work out its numbers from your plan. Open it to see what it shows; if it stays broken, the message below helps whoever fixes the app."),
        ui.h("div", { class: "dg-err" }, f.error),
        ui.h("div", { class: "rec-foot" }, ui.h("span", { class: "rec-actions" }, open(f.key, "Open the page")))))) : ui.notice("ok", `All ${r.ran} pages worked out their numbers from your plan.`),
      ui.h("p", { class: "muted small" }, `${list.length} pages in the app: ${[[byStatus("usable"), "ready"], [byStatus("stub"), "partly built"], [byStatus("planned"), "still to come"]].filter(([k]) => k > 0).map(([k, w]) => `${k} ${w}`).join(", ")}. Pages that run long simulations check themselves when you open them.`));
  };
  const at = plan.meta?.updatedAt ?? "";
  let timer = null;
  if (pageCheck && pageCheck.at === at) showPages(pageCheck.result);
  else timer = setTimeout(() => {
    const result = checkPages(list.map((m) => ({ key: `${m.group}/${m.id}`, title: m.title, compute: m.compute, heavy: m.heavy, status: m.status })), plan, today);
    pageCheck = { at, result };
    showPages(result);
  }, 30);

  // what is in the plan (its size is in the technical fold, and a problem when near the browser's room)
  const kb = d.size.chars / 1024;
  const n = (k, one, many) => `${c[k]} ${c[k] === 1 ? one : many}`;
  if (!empty) root.append(ui.card("What is in your plan",
    ui.h("p", {}, `${n("people", "person", "people")}, ${n("accounts", "account", "accounts")}, ${n("goals", "goal", "goals")}, ${n("income", "income item", "income items")} and ${n("expenses", "spending item", "spending items")}; ${c.transactions ? `${c.transactions.toLocaleString("en-US")} ${c.transactions === 1 ? "transaction" : "transactions"}` : "no transactions yet"}.`)));

  // the PC and the AI helper (asked after the page is shown)
  const details = ui.h("ul", { class: "records" });
  const detail = (title, value) => details.append(ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, title), ui.h("span", { class: "rec-value" }, value))));
  const foldStatus = ui.h("span", { class: "fold-status" }, "checking…");
  let storageOk = true;
  try { localStorage.setItem("planner.diagnostics", "1"); localStorage.removeItem("planner.diagnostics"); } catch { storageOk = false; }
  detail("Plan version", `${d.schema.plan} (this app: ${d.schema.app})`);
  detail("Plan size", `about ${kb < 1024 ? `${Math.max(1, Math.round(kb))} KB` : `${(kb / 1024).toFixed(1)} MB`} of ${Math.round(STORAGE_LIMIT / 1024 / 1024)} MB`);
  detail("This browser can keep data", storageOk ? "Yes" : "No");
  detail("Online", navigator.onLine ? "Yes" : "No");
  root.append(ui.h("details", { class: "card fold fold-card" }, ui.h("summary", {}, ui.h("h2", {}, "Versions and connection"), foldStatus, ui.h("span", { class: "fold-chev" }, "›")),
    details, ui.h("p", { class: "muted small" }, "For whoever looks after the app. The app's own tests run on the PC, not here.")));
  (async () => {
    let ok = false;
    try { ok = await api.ready(); } catch { ok = false; }
    const h = api.health;
    L.pc.set(ok ? "ok" : backend === "server" ? "bad" : "", ok ? "Connected" : "Not connected", ok ? `Your PC answers${h?.plan ? " and keeps your plan" : ""}.` : backend === "server" ? "Your plan is kept on the PC but it does not answer now: changes stay in this browser until it does." : "This app is not connected to a PC. That is fine on one device; Settings connects it.");
    if (ok) { detail("App version", h?.version ?? "-"); detail("Server", api.base() || "-"); detail("Asks for a sign-in code", h?.authRequired ? "Yes" : "No"); }
    let st = "off";
    try { st = await ai.status(); } catch { st = "unreachable"; }
    const on = String(st).startsWith("on");
    L.ai.set(on ? "ok" : st === "off" ? "" : "warn", on ? "Working" : st === "off" ? "Turned off" : st === "no models" ? "No model" : "Not answering",
      on ? "The AI helper answers. It explains and sorts; your numbers never come from it." : st === "off" ? "Pages work without it; Settings turns it on." : st === "no models" ? "The AI program answers but has no model installed (see Settings)." : "The AI program does not answer: is it running on the PC? Pages work without it.");
    const s = await ai.settings().catch(() => null);
    if (s) detail("AI helper", `${s.provider}${on ? `, ${String(st).replace(/^on \(|\)$/g, "")}` : ""}`);
    foldStatus.textContent = `${ok ? "connected" : "not connected"}, AI ${on ? "on" : st === "off" ? "off" : "not answering"}`;
  })();

  return () => { if (timer) clearTimeout(timer); };
}
