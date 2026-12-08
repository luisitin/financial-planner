// modules/balance/assets/view.js -- DOM only. What you own outside your money accounts: homes, cars and other things
// (read from Net worth and the property pages, which stay where they are changed) and a home inventory of belongings
// kept here (added, changed and removed on this page), with the things worth a look for an insurance claim.
import { compute, saveBelonging, removeBelonging, KINDS } from "./compute.js";
import { addToNetWorth, linkedWords } from "../../property/rental/running.js";
import { part, rest } from "../../../core/ui/more.js";

/** The kind a belonging's name points to ("Sofa" -> "furniture"), or "" when the name says nothing sure (p3-assets-kind-default:
 * the form never picks a kind nobody chose). Whole words only, first match wins; the person can always change it. */
const KIND_WORDS = [
  ["furniture", /\b(sofas?|couch(es)?|tables?|desks?|beds?|chairs?|dressers?|wardrobes?|bookcases?|bookshel(f|ves)|mattress(es)?|armchairs?|cabinets?|stools?)\b/],
  ["electronics", /\b(laptops?|computers?|pcs?|macbooks?|ipads?|tablets?|phones?|iphones?|smartphones?|tvs?|televisions?|monitors?|cameras?|consoles?|playstation|xbox|speakers?|headphones?|printers?)\b/],
  ["appliances", /\b(fridges?|refrigerators?|freezers?|washers?|dryers?|washing machines?|dishwashers?|ovens?|stoves?|microwaves?|vacuums?|air conditioners?)\b/],
  ["jewelry", /\b(rings?|necklaces?|bracelets?|earrings?|watch(es)?|rolex|pendants?|brooch(es)?|jewel(le)?ry)\b/],
  ["sports", /\b(bikes?|bicycles?|e-?bikes?|skis?|snowboards?|kayaks?|golf clubs?|treadmills?|surfboards?)\b/],
  ["instruments", /\b(guitars?|pianos?|violins?|drums?|drum kits?|cellos?|saxophones?|trumpets?|flutes?|ukuleles?)\b/],
  ["tools", /\b(drills?|saws?|lawn ?mowers?|mowers?|toolbox(es)?|tools?|generators?|ladders?|welders?)\b/],
  ["clothing", /\b(coats?|jackets?|handbags?|bags?|purses?|shoes?|boots?|suits?|dress(es)?)\b/],
  ["art", /\b(paintings?|prints?|sculptures?|antiques?|artworks?)\b/],
  ["collectibles", /\b(coins?|stamps?|cards?|comics?|figurines?)\b/],
  ["guns", /\b(guns?|rifles?|shotguns?|pistols?|firearms?)\b/],
];
export function guessKind(name) {
  const s = String(name ?? "").toLowerCase();
  if (!s.trim()) return "";
  for (const [kind, re] of KIND_WORDS) if (re.test(s)) return kind;
  return "";
}
/** The add form's boxes: four first (what, kind, paid, when), the other seven one quiet tap away (p3-assets-form-long). */
export const FIRST_BOXES = ["name", "kind", "paid", "bought"];

let pending = null;   // the confirmation shown on the next render
/** A green line as an item of a list (`cls` its own class): the line itself is the <li>, with no wrapper of the page's own,
 * so the shell, which keeps a line with Undo by its place among the page's nodes, puts it back where the row stood after a
 * look at another page and Back (e3-P8), not at the top of the page. */
const asItem = (ui, n, cls) => {
  const li = ui.h("li", { class: `${n.className} ${cls}` });
  for (const [k, v] of Object.entries(n.dataset ?? {})) li.dataset[k] = v;
  // (its words as new text, its buttons moved: a text node is never moved, for the stand-in DOM the tests draw into)
  li.append(...[...(n.childNodes ?? [])].map((c) => (c?.nodeType === 1 || c?.tagName ? c : String(c?.textContent ?? ""))));
  ui.reveal?.(li, { block: "nearest" });
  return li;
};
let editing = null;   // the id of the belonging being changed
let adding = false;   // the add form is open on a page that already has belongings

const STYLE = `
.as-root .as-meta { color: var(--muted); font-size: var(--fs-sm); }
.as-root .rec-foot { flex-wrap: wrap; gap: 8px; }
.as-root .as-checks { list-style: none; padding: 0; margin: 0; }
.as-root .as-checks li { padding: 10px 0; border-top: 1px solid var(--line); }
.as-root .as-checks li:first-child { border-top: 0; }
.as-root .as-checks a { display: inline-block; min-height: 44px; line-height: 44px; }
.as-root .card h3 { margin-top: 18px; }
.as-root .records li.as-note { border: 1px solid var(--ok); padding: 12px 14px; margin: 8px 0; }
`;

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta?.currency;
  const today = fmt.today();
  const d = compute(plan, { today });
  const money = (v) => fmt.money(v, cur);
  const year = (iso) => (iso ? iso.slice(0, 4) : "");
  const pct = (x) => `${(Math.abs(x) * 100).toFixed(1)}%`;
  const root = ui.h("div", { class: "as-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  // a removal's green line carries an Undo and is drawn where the row stood (in the list below); every other line as before
  const said = pending?.undo || pending?.inList ? pending : null;
  if (pending && !said) { const n = ui.notice(pending.kind ?? "ok", pending.text); root.append(n); if ((pending.kind ?? "ok") === "ok") setTimeout(() => n.remove(), 5000); }
  pending = null;
  const rerender = () => { page.replaceChildren(); render(page, ctx); };

  // how the figures are worked out: drawn last on every page, the empty one too, shut
  const how = () => part(ctx, { id: "how", kind: "how", card: true, body: [
    // (va/a2: the first sentence was the empty page's lede, p3-empty-pages-heading-sentence)
    ui.h("p", {}, "Each belonging is listed with what you paid, what it is worth now and which insurance covers it. For a belonging: your own figure if you gave one (an appraisal, or what one sells for used). Otherwise, what you paid minus an equal amount for each year you have owned it, spread over the years it lasts. Jewelry, art and other things that keep their value stay at what you paid."),
    ui.h("p", {}, "Why it matters: a policy that pays \"actual cash value\" pays about the worth now, after wear and age. One that pays \"replacement cost\" pays what a new one costs, and many pay the worth now first and the rest once you have replaced it. Your policy says which."),
    ui.h("p", {}, "Homes: the value on Net worth against what you paid, as a yearly rate. Cars: the share of its value a car loses in a year, set on the car costs page."),
    ui.h("p", { class: "muted small" }, "The years each kind of thing lasts are round examples. Change them to fit.")] });

  if (d.empty && !adding) {
    if (said) root.append(ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: () => { } } : {}));
    // (va/a2, p3-empty-pages-heading-sentence: the headline says the state, one short sentence says why the list matters)
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Nothing listed yet"),
      ui.h("p", { class: "lede" }, "List your home, your car and the things in your home; if there is ever a fire or a break-in, this list is what your insurer will ask for."),
      ui.row(ui.button("Add your first belonging", () => { adding = true; rerender(); }), ui.h("a", { class: "btn secondary", href: "#/balance/net-worth?add=belonging&back=balance/assets" }, "Add a home or car"))), how());
    return;
  }

  // the totals
  // the total says what it leaves out: a home or car entered only on its own page is not in net worth (round 8 batch 6)
  const leftOut = d.totals.left.filter((x) => !x.twin);
  // (one Net worth may already hold under another name is "may not be in your net worth yet": review 2026-11-06, UX 2)
  const leftWords = leftOut.length === 1 ? `; not ${leftOut[0].name} (${money(leftOut[0].value)}), which ${leftOut[0].maybe ? "may not be in your net worth yet" : `is only on ${leftOut[0].page}`}` : leftOut.length ? `; not ${leftOut.length} things only on their own pages (${money(leftOut.reduce((t, x) => t + x.value, 0))})` : "";
  if (!d.empty) root.append(ui.h("section", { class: "card" }, ui.row(
    ui.stat("Homes, cars and other things", money(d.totals.counted), `counted in your net worth${leftWords}`),
    // no belongings yet: no tile (va/a2, p3-assets-register: "None listed" was not an answer; the card below says so)
    d.items.length ? ui.stat("Your belongings", money(d.totals.worth), `worth about this now; you paid ${money(d.totals.paid)}`) : null)));

  // the checks "Worth a look" shows in sight (the first three, or all when fewer than three would be left over: core/ui/more.js
  // rest()); an insurance gap among them is not said again as a pill on its row (va/a2, p3-assets-register)
  const inSight = new Set((d.checks.length - 3 < 3 ? d.checks : d.checks.slice(0, 3)).map((c) => c.id));

  // things worth a look
  // (the first three; more than five fold the rest into one quiet row: p3-assets-form-long)
  if (d.checks.length) root.append(ui.card("Worth a look", ...rest(ctx, { id: "checks", items: d.checks, first: 3, noun: "things worth a look", one: "thing worth a look", list: "as-checks",
    row: (c) => ui.h("li", {}, ui.h("span", {}, c.text), c.go ? ui.h("div", {}, ui.h("a", { href: `#/${c.go.join("/")}` }, c.go[1] === "net-worth" ? "Open Net worth ›" : "Open Policies ›")) : null) })));

  // homes
  if (d.homes.length) root.append(ui.card(d.homes.length === 1 ? "Your home" : "Homes and land", ui.h("ul", { class: "records" }, d.homes.map((h) => ui.h("li", {},
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `${h.name}${h.rental ? " (rental)" : ""}`), ui.h("span", { class: "rec-value" }, money(h.value))),
    ui.h("div", { class: "rec-sub" }, h.paid !== null
      ? `Paid ${money(h.paid)}${h.bought ? ` in ${year(h.bought)}` : ""}: ${h.change >= 0 ? "up" : "down"} ${money(Math.abs(h.change))}${h.perYear !== null ? `, about ${pct(h.perYear)} a year` : ""}.`
      : "Add what you paid and when on the Home page to see how its value has moved."),
    // a home rented out insured by a policy on file as a homeowners one says so (review 2026-11-06, UX 11)
    h.policy || !inSight.has(`home-${h.accountId ?? h.entryId}`) ? ui.h("div", { class: "rec-sub" }, h.policy ? `Insured by ${h.policy.name}${h.policy.kind === "home" ? " (on file as a homeowners policy: check its kind on Policies)" : ""}.` : ui.h("span", { class: "pill warn" }, "No policy on file")) : null,
    // a rental only on Rental analysis: not in net worth, with the one tap that puts it there (or links the account Net
    // worth already has under its name), round 8 batch 6
    h.counted === false && h.rental ? ui.h("div", { class: "rec-sub" }, h.twin
      ? `Net worth also lists ${h.twin.name} (${money(h.twin.value)}). If it is this rental, link them so it is counted once.`
      : h.maybe?.length ? `Net worth may already list it under another name (${h.maybe.map((a) => `${a.name}, ${money(a.value)}`).join("; ")}): answer on Rental analysis.`
      : `Only on Rental analysis: not in your net worth yet.`) : null,
    ui.h("div", { class: "rec-foot" },
      h.counted === false && h.rental && h.entryId ? (h.twin
        ? ui.button("It's the same home", () => { pending = { text: linkedWords(h.twin.name, h.name) }; store.update((q) => { const r = (q.property ?? []).find((x) => x.id === h.entryId); if (r) r.accountId = h.twin.id; }); }, { class: "small" })
        : h.maybe?.length ? ui.h("a", { class: "btn small", href: "#/property/rental" }, "Answer on Rental analysis")
        : ui.button("Add it to net worth", () => { pending = { text: `${h.name} added to your net worth.` }; store.update((q) => { addToNetWorth(q, h.entryId, { today, uid: ui.uid }); }); }, { class: "small" })) : null,
      ui.h("a", { class: "btn secondary small", href: h.rental ? "#/property/rental" : "#/property/home" }, h.rental ? "Rental details" : "Home details")))))));

  // cars
  if (d.cars.length) root.append(ui.card(d.cars.length === 1 ? "Your car" : "Your cars", ui.h("ul", { class: "records" }, d.cars.map((c) => ui.h("li", {},
    ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, c.name), ui.h("span", { class: "rec-value" }, money(c.value))),
    ui.h("div", { class: "rec-sub" }, `Loses about ${money(c.lossYear)} a year (${pct(c.loss)} of its value).${c.paid !== null ? ` Paid ${money(c.paid)}${c.bought ? ` in ${year(c.bought)}` : ""}.` : ""}`),
    d.carPolicies.length || !inSight.has("cars") ? ui.h("div", { class: "rec-sub" }, d.carPolicies.length ? `Car insurance on file: ${d.carPolicies.map((p) => p.name).join(", ")}.` : ui.h("span", { class: "pill warn" }, "No car insurance on file")) : null,
    ui.h("div", { class: "rec-foot" }, ui.h("a", { class: "btn secondary small", href: "#/property/vehicles" }, "Car costs")))))));

  // other things counted in net worth
  if (d.others.length) root.append(ui.card("Other things you counted", ui.h("p", { class: "muted small" }, "Added on Net worth as an \"other asset\", so they are in your net worth."),
    ui.h("ul", { class: "records" }, d.others.map((o) => ui.h("li", {}, ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, o.name), ui.h("span", { class: "rec-value" }, money(o.value))))))));

  // belongings: the home inventory
  const inv = ui.card("Your belongings");
  root.append(inv);
  inv.append(ui.h("p", { class: "muted small" }, `A list of the things in your home for an insurance claim: what you paid, when, and where the receipt and photos are. These are not added to your net worth.${d.lastChanged ? ` Last changed ${fmt.date(d.lastChanged)}.` : ""}`));
  if (d.items.length) {
    const recs = ui.h("ul", { class: "records" });
    const note = () => asItem(ui, ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: () => { } } : {}), "as-note");
    if (said && !said.at) recs.append(note());
    for (const x of d.items) {
      if (editing === x.id) { recs.append(ui.h("li", {}, ui.h("h3", {}, `Change ${x.name}`), itemForm(x))); continue; }
      const worthText = x.worth === null ? "Add what you paid to see what it is worth now."
        : x.how === "yours" ? `Worth ${money(x.worth)} by your figure${x.valuedAt ? ` on ${fmt.date(x.valuedAt)}` : ""}.`
        : x.how === "estimate" ? (x.worth > 0 ? `Worth about ${money(x.worth)} now: loses about ${money(x.perYear)} a year over ${x.life} years.` : `Worth little now: it has passed the ${x.life} years it lasts.`)
        : x.life ? "Add the day you bought it to estimate what it is worth now." : "Keeps its value: worth what you paid until you add your own figure.";
      recs.append(ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, x.name), ui.h("span", { class: "rec-value" }, x.worth === null ? "?" : money(x.worth))),
        ui.h("div", { class: "rec-sub" }, [x.kindLabel, x.room, x.paid !== null ? `paid ${money(x.paid)}${x.bought ? ` on ${fmt.date(x.bought)}` : ""}` : null].filter(Boolean).join(" · ")),
        ui.h("div", { class: "rec-sub" }, worthText),
        ui.h("div", { class: "rec-sub" }, x.policy ? `Covered by ${x.policy.name}${x.special ? (x.listed ? ", listed on the policy." : ".") : "."}` : null,
          x.flags.includes("uncovered") ? ui.h("span", { class: "pill warn" }, "No policy picked") : null, " ",
          x.flags.includes("list-it") ? ui.h("span", { class: "pill warn" }, "Ask about listing it") : null),
        x.details || x.proof ? ui.h("div", { class: "rec-sub" }, [x.details, x.proof ? `Receipt and photos: ${x.proof}` : null].filter(Boolean).join(" · ")) : null,
        ui.h("div", { class: "rec-foot" }, ui.h("span", { class: "rec-actions" },
          ui.button("Edit", () => { editing = x.id; adding = false; rerender(); }, { class: "secondary small" }),
          // removed at once, no pop-up: the green line with Undo where the row stood (p3-nw-delete-no-undo)
          ui.button("Remove", () => {
            const at = d.items[d.items.indexOf(x) - 1]?.id ?? null;
            if (editing === x.id) editing = null;
            let undo = null;
            // (set before the change: the shell draws the page again at once)
            pending = { text: `${x.name} removed.`, at,
              undo: () => { const back = { text: `${x.name} is back.`, at: x.id, inList: true }; pending = back; const r = undo?.() ?? { done: 0, kept: 0 }; back.text = ui.undoneWords(r, back.text); return r; } };
            undo = ui.undoable(store, (q) => { removeBelonging(q, x.id); });
            if (!undo) pending = null;
          }, { class: "secondary small" })))));
      if (said?.at === x.id) recs.append(note());
    }
    inv.append(recs);
    if (said && said.at && !recs.querySelector(".as-note")) recs.append(note());
    if (adding) inv.append(ui.h("h3", {}, "Add a belonging"), itemForm(null));
    else if (!editing) inv.append(ui.row(ui.button("+ Add another belonging", () => { adding = true; rerender(); }, { class: "secondary" })));
  } else { if (said) inv.append(ui.notice("ok", said.text, said.undo ? { undo: said.undo, undone: () => { } } : {})); inv.append(itemForm(null)); }

  // how the figures are worked out
  root.append(how());

  function itemForm(x) {
    const policyOpts = [{ value: "", label: d.policies.length ? "None picked yet" : "No home or renters policy on file yet" }, ...d.policies.map((p) => ({ value: p.id, label: p.name }))];
    // no kind chosen for you: "Choose one" until a tap, or until the name says it ("Sofa" -> Furniture; p3-assets-kind-default)
    const start = x ?? { kind: "", life: "", policyId: d.policies.length === 1 ? d.policies[0].id : "", bought: "" };
    const kinds = Object.entries(KINDS).map(([value, k]) => ({ value, label: k.label }));
    const form = ui.form([
      { key: "name", label: "What it is", required: true, placeholder: "For example: laptop, sofa, engagement ring" },
      { key: "kind", label: "Kind", type: "select", required: true, missing: "Pick what kind of thing it is.", options: x ? kinds : [{ value: "", label: "Choose one" }, ...kinds] },
      { key: "paid", label: "What you paid", type: "money" },
      { key: "bought", label: "Day you bought it", type: "date" },
      { key: "room", label: "Where it is", placeholder: "For example: living room, garage", help: "optional; helps you go room by room", more: true },
      { key: "life", label: "Years it lasts", type: "number", min: 1, step: 1, help: "an example for this kind; leave blank if it keeps its value", more: true },
      { key: "value", label: "What it is worth now (optional)", type: "money", help: "your own figure or an appraisal; leave blank to estimate", more: true },
      { key: "policyId", label: "Insurance that covers it", type: "select", options: policyOpts, more: true },
      { key: "listed", label: "Listed by name on the policy", type: "checkbox", help: "some insurers call this a rider, floater or schedule", more: true },
      { key: "details", label: "Make, model, serial number", placeholder: "optional", more: true },
      { key: "proof", label: "Where the receipt and photos are", placeholder: "For example: phone photos, folder in the desk", more: true },
    ], start, (v) => {
      // (the kit holds back an empty required box first; these say the same where no kit check ran)
      if (!String(v.name ?? "").trim()) return ui.fieldError(form.querySelector('[name="name"]'), "Type what it is.");
      if (!KINDS[v.kind]) return ui.fieldError(form.querySelector('[name="kind"]'), "Pick what kind of thing it is.");
      if (v.bought && v.bought > today) { form.append(ui.notice("error", "That day is in the future. Pick the day you bought it.")); return; }
      if (v.paid !== null && v.paid < 0) { form.append(ui.notice("error", "What you paid cannot be below zero.")); return; }
      const id = x?.id ?? ui.uid();
      const name = String(v.name ?? "").trim() || "Something";
      pending = { text: x ? `${name} saved.` : `${name} added to your belongings.` };
      editing = null; adding = false;
      store.update((q) => { saveBelonging(q, { ...v, id, valuedAt: x && x.value === v.value ? x.valuedAt : today }, today); });
    }, { submitLabel: x ? "Save" : "Add it", onCancel: x || d.items.length || adding ? () => { editing = null; adding = false; rerender(); } : null,
      // a new belonging's folded boxes hold only this page's defaults (its one policy): the fold stays shut
      moreHeld: x ? undefined : false });
    // a new kind suggests its years, unless the years were typed
    const kind = form.querySelector('[name="kind"]'), life = form.querySelector('[name="life"]'), nameBox = form.querySelector('[name="name"]');
    let typed = !!x;
    life?.addEventListener("input", () => { typed = true; });
    kind?.addEventListener("change", () => { if (!typed && life) life.value = KINDS[kind.value]?.life ?? ""; });
    // leaving the name box while Kind still says "Choose one": the kind the name points to, if any (the person can change it)
    nameBox?.addEventListener("change", () => {
      if (!kind || kind.value) return;
      const k = guessKind(nameBox.value);
      if (!k) return;
      kind.value = k;
      if (!typed && life) life.value = KINDS[k]?.life ?? "";
    });
    return form;
  }
}
