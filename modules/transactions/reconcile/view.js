// modules/transactions/reconcile/view.js -- DOM only. Check a bank or card statement against the ledger: pick the
// account, type the statement's first and last day and its starting and ending balance, and see whether the lines on
// file add up to the same change. A gap comes with what could explain it, and a link to the page that fixes it; a
// match can be saved, so the next statement starts where this one ended. Pressing Check changes nothing; only
// "Save as checked" and "Remove" change the plan.
import { compute, reconcile, recordOf, saveRecord, nextStart, suggestPeriod } from "./compute.js";
import { signedAmount } from "../ledger/compute.js";
import { bankFileAccounts } from "../import/compute.js";

let pending = null;   // the confirmation shown on the next render
let input = null;     // { accountId, from, to, startBalance, endBalance } as last checked, kept while the app is open

const STYLE = `
.rc-root .rc-lines { margin: 6px 0 0; }
.rc-root .rec-sub b { font-weight: 600; }
.rc-root td.align-right, .rc-root th.align-right { white-space: nowrap; }
.rc-root .rc-save { margin-top: 12px; }
.rc-root .rc-result > .row + p, .rc-root .rc-result > .row + .notice { margin-top: 12px; }
.rc-root .rc-result, .rc-root > .notice { scroll-margin-top: calc(var(--topbar) + 8px); }
.rc-root .rc-hints .rec-foot { justify-content: flex-start; }
`;

/** The page that fixes each kind of hint ("edge" and "start" need none: the bank's dates, or the form above). */
const ACTIONS = {
  twice: [["Open Duplicates", () => "#/transactions/duplicates"]],
  missing: [["Import a bank file", () => "#/transactions/import"], ["Add it by hand", (a) => `#/transactions/ledger/account/${a}`]],
  extra: [["Open the Ledger", (a) => `#/transactions/ledger/account/${a}`]],
  sign: [["Open the Ledger", (a) => `#/transactions/ledger/account/${a}`]],
  pair: [["Open the Ledger", (a) => `#/transactions/ledger/account/${a}`]],
  elsewhere: [["Open the Ledger", (a) => `#/transactions/ledger/account/${a}`]],
};

export function render(page, ctx) {
  const { ui, fmt, plan, store } = ctx;
  const cur = plan.meta?.currency;
  const d = compute(plan);
  const root = ui.h("div", { class: "rc-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  // a removed check carries its Undo and stays until the next change (p11-native-confirm); other lines go after 5 seconds
  // a check just removed (or put back) has its line where its row stood, in Statements checked, kept open (e1-P6)
  let rowLine = null;
  if (pending) {
    const said = typeof pending === "string" ? { text: pending } : pending; pending = null;
    if (said.at !== undefined && (said.notice || said.back) && d.records.length) rowLine = { at: said.at, n: said.notice ? said.notice((t, at) => { pending = { back: t, at }; }) : ui.notice("ok", said.back) };
    else { const n = said.notice ? said.notice((t) => { pending = t; }) : ui.notice("ok", said.back ?? said.text); root.append(n); if (!said.notice) setTimeout(() => n.remove(), 5000); }
  }
  const money = (v) => fmt.money(v, cur, "en-US", 2);
  const signed = (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${money(Math.abs(v))}`;
  const days = (from, to) => `${fmt.date(from)} to ${fmt.date(to)}`;

  if (!d.ready) {
    root.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Nothing to check yet"),
      ui.h("p", { class: "lede" }, "Once your bank's transactions are in the app, this page checks them against a statement and shows what could explain any difference."),
      ui.row(ui.h("a", { class: "btn", href: "#/transactions/import" }, "Import a bank file"))));
    return;
  }

  // the statement
  // a fresh statement for an account starts the day after its last checked one, at that one's ending balance
  const fresh = (accountId) => { const s = nextStart(plan, accountId); return { accountId, from: s?.from ?? "", startBalance: s?.startBalance ?? null, to: "", endBalance: null }; };
  const rerender = () => { page.replaceChildren(); render(page, ctx); };
  // only the accounts that hold transactions (import/compute.js bankFileAccounts keeps every one of them): a statement is
  // checked against lines on file, so an account with none has nothing to check (ug/g1, p11-import-account-guess)
  const held = new Set(bankFileAccounts(plan).filter((a) => a.count > 0).map((a) => a.id));
  const listed = d.accounts.filter((a) => held.has(a.id));
  if (!input || input.fresh || !listed.some((a) => a.id === input.accountId)) input = fresh(listed.some((a) => a.id === input?.accountId) ? input.accountId : listed[0].id);
  const acct = d.accounts.find((a) => a.id === input.accountId);
  // below zero: a typed minus, or the tick on its own words' row, folded under one quiet line (the phone's number pad has no
  // minus key on some phones); each tick names its balance, so the two never read the same (uo/o4, p11-reconcile-form)
  const belowZero = (end) => (acct?.liability ? `The card owed me money at the ${end} (a credit balance)` : `The ${end === "start" ? "starting" : "ending"} balance was below zero (overdrawn)`);
  const abs = (n) => (n === null || n === undefined || n === "" ? n : Math.abs(Number(n)));
  const one = listed.length === 1;   // the only account: chosen and said in words, no box (ug/g1)
  // the days filled in where still empty: the last month that ended with a line on file, or the month after the last check
  // (a suggestion: the words under the dates ask for the statement's own); never a balance (va/a8, p11-reconcile-form-first)
  const sug = !input.from || !input.to ? suggestPeriod(plan, input.accountId, fmt.today()) : null;
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const monthName = sug ? `${monthNames[Number(sug.month.slice(5, 7)) - 1]}${sug.month.slice(0, 4) === String(fmt.today()).slice(0, 4) ? "" : ` ${sug.month.slice(0, 4)}`}` : "";
  const options = listed.map((a) => ({ value: a.id, label: `${a.name} (${a.lines} ${a.lines === 1 ? "transaction" : "transactions"})` }));
  const form = ui.form([
    ...(one ? [] : [{ key: "accountId", label: "Account", type: "select", options }]),
    { key: "from", label: "First day on the statement", type: "date", required: true },
    { key: "startBalance", label: "Starting balance", type: "money", required: true, help: acct?.liability ? "called \"Previous balance\" on most card statements: what you owed on the first day, like 640.22" : "often called \"Beginning balance\", like 2,103.77" },
    // the rare case asked in words, so the balances keep the phone's number pad, which has no minus key (stress test T8)
    { key: "startNeg", label: belowZero("start"), type: "checkbox", more: true },
    { key: "to", label: "Last day on the statement", type: "date", required: true, ...(sug ? { help: `Filled in for ${monthName}; change them to your statement's own dates.` } : {}) },
    { key: "endBalance", label: "Ending balance", type: "money", required: true, ...(acct?.liability ? { help: "called \"New balance\": what you owed on the last day" } : {}) },
    { key: "endNeg", label: belowZero("end"), type: "checkbox", more: true },
  ], { ...input, from: input.from || sug?.from || "", to: input.to || sug?.to || "", startBalance: abs(input.startBalance), startNeg: Number(input.startBalance) < 0, endBalance: abs(input.endBalance), endNeg: Number(input.endBalance) < 0 }, (v) => {
    // ticked (or a typed minus) makes the balance negative; signedAmount is the Ledger's rule for a line typed by hand
    input = { accountId: v.accountId ?? input.accountId, from: v.from, to: v.to, startBalance: signedAmount(v.startNeg ? "out" : "in", v.startBalance), endBalance: signedAmount(v.endNeg ? "out" : "in", v.endBalance) };
    rerender();
    page.querySelector(".rc-result, .rc-root > .notice.error")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, { submitLabel: "Check", moreLabel: "A balance below zero?", moreOpen: Number(input.startBalance) < 0 || Number(input.endBalance) < 0 ? true : undefined });   // a ticked balance is never hidden
  form.querySelector("select[name=accountId]")?.addEventListener("change", (e) => { input = fresh(e.target.value); rerender(); });
  const last = acct?.last;
  const prefilled = !!last && input.from === nextStart(plan, acct.id)?.from;
  // the first card says where the account stands as an answer; the result of a Check is drawn above it (the answer first)
  const statementCard = ui.h("section", { class: "card" },
    ui.h("h1", {}, last ? `${acct.name} was last checked up to ${fmt.date(last.to)}, ending at ${money(last.endBalance)}.` : `${acct.name} has not been checked against a statement yet.`),
    ui.h("p", { class: "muted small" }, `Type four things from your ${one ? `${acct.name} ` : ""}statement (its first and last day, its starting and ending balance) and this page checks them against your transactions.`),
    prefilled ? ui.h("p", { class: "muted small" }, "The first day and starting balance below are filled in from it; make sure they match your new statement.") : null,
    form);

  const r = input.to ? reconcile(plan, input) : null;
  if (!r?.ready) root.append(statementCard);
  if (r && !r.ready) root.append(ui.notice("error", r.why === "dates" ? "The last day must be on or after the first day. Check both dates on the statement." : "Type both balances from the statement."));
  if (r?.ready) {
    const n = r.lines.length;
    const differ = r.liability ? (r.gap > 0 ? "the statement says you owe more" : "the statement says you owe less") : (r.gap > 0 ? "the statement ends higher" : "the statement ends lower");
    const same = r.overlaps.filter((x) => x.same), other = r.overlaps.filter((x) => !x.same);
    root.append(ui.h("section", { class: "card rc-result" }, ui.h("h2", {}, r.matches ? "It matches: your transactions agree with the statement" : `Off by ${money(Math.abs(r.gap))}: ${differ}`),
      ui.row(
        ui.stat("Change on the statement", signed(r.statementChange), r.liability ? `you owed ${money(r.startBalance)}, then ${money(r.endBalance)}` : `${money(r.startBalance)} to ${money(r.endBalance)}`),
        ui.stat("Change in your transactions", signed(r.ledgerChange), `${n} ${n === 1 ? "transaction" : "transactions"} from ${days(input.from, input.to)}`),
        ui.stat("Difference", money(Math.abs(r.gap)), r.matches ? "they agree to the cent" : differ)),
      r.minus ? ui.h("p", { class: "muted small" }, "You typed the balances with a minus sign; they are read as what you owe, as in the rest of the app.") : null,
      r.liability ? ui.h("p", { class: "muted small" }, "For a card or loan the balance is what you owe: spending raises it, payments lower it, so a minus here means you owe less.") : null,
      !r.matches && n && r.newest && r.newest < input.to ? ui.h("p", { class: "muted small" }, `The newest ${acct.name} transaction in the app is from ${fmt.date(r.newest)}; anything after that isn't counted yet.`) : null,
      r.matches && same.length ? ui.notice("info", `You saved this statement as checked before${same[0].at ? ` (on ${fmt.date(same[0].at)})` : ""}. Saving again replaces it.`) : null,
      r.matches && other.length ? ui.notice("warn", `You already checked a statement for some of these days (${other.map((x) => days(x.from, x.to)).join(" and ")}). Saving keeps both.`) : null,
      r.matches ? ui.h("div", { class: "row rc-save" }, ui.button("Save as checked", () => {
        const rec = recordOf(r, input, { id: ui.uid(), today: fmt.today() });
        pending = `Saved: ${acct.name}'s statement from ${days(input.from, input.to)} is checked. The next one is ready to fill in below.`;
        input = { accountId: acct.id, fresh: true };   // set before the update: the shell draws the page again after it
        store.update((q) => { q.reconciliations = saveRecord(q.reconciliations, rec); });
      })) : null));

    if (!r.matches && !n) root.append(ui.h("div", { class: "notice warn" },
      ui.h("div", {}, `There are no ${acct.name} transactions in the app from ${days(input.from, input.to)}. Bring in this statement's transactions first, then check again.`),
      ui.h("div", { class: "row rc-save" }, ui.h("a", { class: "btn", href: "#/transactions/import" }, "Import a bank file"))));
    else if (!r.matches) {
      const titleOf = (h) => {
        if (h.ids.length) return h.ids.map((id) => r.lines.find((t) => t.id === id) ?? (plan.transactions ?? []).find((t) => t.id === id)).filter(Boolean).map((t) => `${t.payee || "No description"}, ${fmt.date(t.date)}`).join(" and ");
        if (h.kind === "swap") return "Two digits swapped?";
        if (h.kind === "start") return "The starting balance?";
        return r.hints.length > 1 ? "None of these? Something missing from the app" : "Something missing from the app?";
      };
      // a line's own amount is shown signed, as the ledger stores it; so is the missing line; a typed balance's slip is a size
      const valueOf = (h) => (!h.amount ? "" : h.ids.length || h.kind === "missing" ? signed(h.amount) : money(Math.abs(h.amount)));
      const linksOf = (h) => {
        const on = h.kind === "elsewhere" ? (plan.transactions ?? []).find((t) => t.id === h.ids[0])?.accountId ?? acct.id : acct.id;
        const list = h.kind === "swap" && h.ids.length ? ACTIONS.extra : ACTIONS[h.kind];
        return list ? ui.h("div", { class: "rec-foot" }, ui.h("span", { class: "rec-actions" }, list.map(([label, href]) => ui.h("a", { class: "btn secondary small", href: href(on) }, label)))) : null;
      };
      root.append(ui.card("Where to look", ui.h("ul", { class: "records rc-hints" }, r.hints.map((h) => ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, titleOf(h)), ui.h("span", { class: "rec-value" }, valueOf(h))),
        ui.h("div", { class: "rec-sub" }, `${h.text[0].toUpperCase()}${h.text.slice(1)}.`),
        linksOf(h))))));
    }
    // the form stays open under the answer and where to look, to change a number and check again
    root.append(statementCard);

    if (n) {
      const owe = r.liability;
      const rows = r.lines.map((t) => ({ ...t, shown: signed(t.amount) }));
      root.append(ui.h("details", { class: "card fold fold-card", open: r.matches ? null : true },
        ui.h("summary", {}, ui.h("h2", {}, `Transactions from ${days(input.from, input.to)}`), ui.h("span", { class: "fold-status" }, `${rows.length}`), ui.h("span", { class: "fold-chev" }, "›")),
        ui.h("p", { class: "muted small" }, `Go down the statement and find each of these on it. Where the statement prints a balance, the balance at the end of each day here should match it.${owe ? " A card's statement usually shows purchases without a minus and payments with one; here they are the other way round, as money out of and into your pocket." : ""}`),
        ui.h("ul", { class: "records only-narrow rc-lines" }, rows.map((t) => ui.h("li", {},
          ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, t.payee || "No description"), ui.h("span", { class: "rec-value" }, t.shown)),
          ui.h("div", { class: "rec-sub" }, `${fmt.date(t.date)}${t.dayEnd ? ` · ${owe ? "you owe at the end of the day" : "balance at the end of the day"}: ${money(t.running)}` : ""}`)))),
        ui.h("div", { class: "only-wide" }, ui.table([
          { key: "date", label: "Date", render: (t) => fmt.date(t.date) },
          { key: "payee", label: "Description", render: (t) => t.payee || "No description" },
          { key: "shown", label: "Amount", align: "right" },
          { key: "running", label: owe ? "You owe at day's end" : "Balance at day's end", align: "right", render: (t) => (t.dayEnd ? money(t.running) : "") },
        ], rows))));
    }
  }

  // saved reconciliations
  if (d.records.length) root.append(ui.h("details", { class: "card fold fold-card", open: rowLine ? true : null },
    ui.h("summary", {}, ui.h("h2", {}, "Statements checked"), ui.h("span", { class: "fold-status" }, `${d.records.length}`), ui.h("span", { class: "fold-chev" }, "›")),
    ui.h("ul", { class: "records" }, ui.atRow(d.records.map((x, xi) => ui.h("li", {},
      ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, x.accountName)),
      ui.h("div", { class: "rec-sub" }, `${days(x.from, x.to)} · ended at ${money(x.endBalance)}${x.liability ? " owed" : ""} · ${x.lines} ${x.lines === 1 ? "transaction" : "transactions"}${x.at ? ` · checked ${fmt.date(x.at)}` : ""}`),
      ui.h("div", { class: "rec-foot" }, ui.h("span", { class: "rec-actions" }, ui.button("Remove", () => {
        const latest = d.accounts.find((y) => y.id === x.accountId)?.last?.id === x.id;
        // the form was filled in from this check and nothing was checked yet: fill it in again without it
        if (latest && input?.accountId === x.accountId && !input.to) input = { accountId: x.accountId, fresh: true };
        // at once, with an Undo: the green line says what stays the same and, for the latest, what the next one starts from
        pending = ui.removeWithUndo(store, (q) => { q.reconciliations = (q.reconciliations ?? []).filter((y) => y.id !== x.id); }, `the check of ${x.accountName}'s statement from ${days(x.from, x.to)}`,
          { text: `Removed the check of ${x.accountName}'s statement from ${days(x.from, x.to)}. Your transactions are unchanged${latest ? "; the next statement no longer starts from this one" : ""}.`, back: `The check of ${x.accountName}'s statement is back.`, at: xi });
      }, { class: "secondary small" }))))), rowLine?.n, rowLine?.at))));
}
