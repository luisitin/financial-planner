// modules/reports/export/view.js -- DOM only. Every table as a file a spreadsheet opens: what you typed
// in, then what the pages work out, each with its size and a download button; the whole plan as one file
// comes first, right under the hero ("Save a copy: ...", usability review 2026-11-26). Only lists with rows in them are shown with a download; the empty ones wait in one shut part (core/ui/more.js).
// An empty plan shows one sentence and one filled way to start. Downloads happen in the browser; nothing is sent anywhere.
import { compute, datasetCsv } from "./compute.js";
import { parts } from "../../../core/ui/more.js";

let pending = null;   // the confirmation shown after a download starts (the shell may re-render)

export function render(root, ctx) {
  const { ui, fmt, plan } = ctx;
  const today = fmt.today();
  const d = compute(plan, { today });
  const say = ui.h("div", { "aria-live": "polite" });
  const save = (name, text, type) => {
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([text], { type }));
      a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      pending = ["ok", `${name} is downloading. Open it with Excel, Numbers or Google Sheets.`];
    } catch (e) { pending = ["error", `The file could not be made: ${e.message}. Reload the page and try again.`]; }
    say.replaceChildren(ui.notice(...pending));
  };
  const empty = d.total === 0;
  // a plan with lists says what the page is for in a person's words, "save a copy" (usability review 2026-11-26, j8-save-copy,
  // p12-15), and the whole plan comes first; every download stays outlined (logged), so the hero says why it has no filled button
  const n = d.datasets.filter((x) => x.rows).length;
  root.append(ui.h("section", { class: "card accent hero", ...(empty ? {} : { dataset: { noFilled: "downloads" } }) },
    ui.h("h1", {}, empty ? "Export" : `Save a copy: your whole plan and ${n} list${n === 1 ? "" : "s"}`),
    ui.h("p", { class: "lede" }, empty ? "Any table in the app as a file a spreadsheet opens (CSV), made on this device: nothing is sent anywhere."
      : "Made on this device; nothing is sent anywhere. A spreadsheet opens the lists (CSV files)."),
    empty ? ui.h("p", {}, "There is nothing to export yet: start with your accounts on the Net worth page.") : null,
    empty ? ui.row(ui.h("a", { class: "btn", href: "#/balance/net-worth" }, "Add your accounts ›")) : null));
  root.append(say);
  if (pending) { say.append(ui.notice(...pending)); pending = null; }
  // the lists with rows in them come first, each with its download; a list with nothing in it has no dead button: the empty
  // ones wait in one shut part ("What you could export later" on an empty plan, "Empty lists" otherwise)
  const download = (x) => ui.button("Download CSV", () => save(`planner-${x.id}-${today}.csv`, datasetCsv(plan, x.id, today), "text/csv;charset=utf-8"), { class: "secondary small" });
  const group = (title, kind, note) => {
    const list = d.datasets.filter((x) => x.kind === kind && x.rows);
    return list.length ? ui.h("section", { class: "card" }, ui.h("h2", {}, title), ui.h("p", { class: "muted small" }, note),
      ui.h("ul", { class: "records" }, list.map((x) => ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, x.title), ui.h("span", { class: "rec-value" }, `${x.rows.toLocaleString("en-US")} row${x.rows === 1 ? "" : "s"}`)),
        ui.h("div", { class: "rec-sub" }, x.what),
        ui.h("div", { class: "rec-foot" }, ui.h("span", { class: "rec-actions" }, download(x))))))) : null;
  };
  const typed = group("What you typed in", "typed", "The lists you keep in the app, as they are today: to check the numbers your own way, share them with an advisor, or keep a copy.");
  const worked = group("What the app works out", "worked", "The plan's own figures, as the pages show them today (money in today's dollars).");
  const none = d.datasets.filter((x) => !x.rows);
  // the whole plan as one file: its own card right under the hero, or the last thing in the shut part on an empty plan (it still downloads)
  const whole = (tag) => [ui.h(tag, {}, empty ? "The whole plan, as one file" : "A copy of the whole plan"),
    ui.h("p", { class: "muted small" }, "Everything in one JSON file: what Settings saves as a backup, and what Settings can load back in."),
    ui.row(ui.button("Download the plan (JSON)", () => save(`plan-${today}.json`, JSON.stringify(plan, null, 2), "application/json"), { class: "secondary" }))];
  if (!empty) root.append(ui.h("section", { class: "card" }, ...whole("h2")));
  if (typed) root.append(typed);
  if (worked) root.append(worked);
  // a shut part must be worth a tap (docs/OPTIONAL.md R14): one or two empty lists are named in one quiet line instead
  const few = !empty && none.length > 0 && none.length < 3;
  if (few) root.append(ui.h("p", { class: "muted small" }, `Nothing to download yet in ${none.map((x) => x.title).join(" and ")}.`));
  if (none.length && !few) root.append(parts(ctx, { id: "empty", kind: "item", title: empty ? "What you could export later" : "Empty lists",
    says: `${none.length} list${none.length === 1 ? "" : "s"}`,
    body: () => [ui.h("ul", { class: "records" }, none.map((x) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, x.title), ui.h("span", { class: "rec-value" }, "nothing yet")),
      ui.h("div", { class: "rec-sub" }, x.what)))),
      ...(empty ? whole("h3") : [])] }));
}
