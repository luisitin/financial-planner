// modules/reports/statements/view.js -- DOM only. The three statements as a printable sheet: the
// balance sheet (by kind and by owner), the income statement (a year from the plan, and the last
// twelve months from the bank files), and the cash-flow statement.
import { marked, guessFoot, reportFrame, printSheet, rtable, section, list, settleReport } from "../report-kit.js";

// the answer on top (usability review 2026-11-26, p12-04), as the Retirement report does: one line that is the answer, a short
// version, then printing. Screen only: the printed sheet keeps its opening paragraph, which the answer repeats on screen, so the
// screen hides that paragraph inside the sheet (the paper keeps it; report-kit's print rules hide this card)
const ANSWER_CSS = `
.fs-answer h1 { font-size: 24px; line-height: 1.25; }
.fs-answer .fs-short { margin: 4px 0 12px; padding-left: 20px; color: var(--text-2); }
.fs-answer .fs-short li { margin: 4px 0; }
@media screen { .fs-host .rp-sheet > .rp-lead { display: none; } }
`;

/**
 * statementsAnswer(d, { money }) -> { head, lines }: the statements' answer from their own compute (`d`, ready), every figure as
 * the compute returns it (nothing summed here): `head` the net worth (or, with no accounts, what a year from the plan leaves);
 * `lines` what you own and owe, a year of money in and out, what goes to saving and what is left, the bank files, a line each,
 * under 20 words. A head or line that rests on our guesses ends "(partly our guesses)".
 */
export function statementsAnswer(d, { money }) {
  const b = d.balance, i = d.income, c = d.cashflow, a = d.actual;
  const owns = b.groups.length > 0 || b.short.accounts.length > 0 || b.long.accounts.length > 0;
  const bal = b.ours ? "partly" : null, inc = i?.ours ? "partly" : null;
  const head = owns
    ? marked(b.netWorth >= 0 ? `Your net worth is ${money(b.netWorth)}` : `You owe ${money(-b.netWorth)} more than you own`, bal)
    : i ? marked(i.net >= 0 ? `A year from the plan leaves ${money(i.net)} over` : `A year from the plan comes up ${money(-i.net)} short`, inc)
    : "Financial statements";
  const left = i ? (i.net >= 0 ? `${money(i.net)} is left over` : `the year comes up ${money(-i.net)} short`) : null;
  const lines = [
    owns ? `${marked(`You own ${money(b.assets)} and ${b.liabilities >= 0.5 ? `owe ${money(b.liabilities)}` : "owe nothing"}`, bal)}.` : null,
    i && c ? `${marked(`In a year from the plan, ${money(i.total)} comes in, ${money(c.taxes)} goes to tax and ${money(i.expensesTotal)} is spent`, inc)}.` : null,
    i ? `${marked(c && c.saving >= 0.5 ? `${money(c.saving)} goes to retirement and goals; ${left}` : `Nothing goes to retirement or goals; ${left}`, inc)}.` : null,
    a ? `Your bank files, the last ${a.months} full month${a.months === 1 ? "" : "s"}: ${money(a.in)} came in and ${money(a.out)} went out.` : null,
    !i ? "Add what comes in and what you spend for a year of money in and out." : null,
  ].filter(Boolean);
  return { head, lines };
}

export function render(page, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const longDate = (iso) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const monthYear = (ym) => new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const host = ui.h("div", { class: "fs-host" }, ui.notice("info", "Drawing up the statements..."));
  page.append(host);
  settleReport(ctx.computeRemote("reports/statements", { today: fmt.today() }), host, ui, "financial statements", (d) => {
    host.replaceChildren();
    if (!d || !d.ready) {
      // nothing to put on the sheet yet: what it is, what to add first, one verb button (review 2026-11-26, p12-08)
      host.append(ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, "Financial statements"),
        ui.h("p", { class: "lede" }, "What you own and owe, and what a year of money in and out leaves, on one sheet to print. First add what you own on Net worth, or what comes in on Income."),
        ui.row(ui.h("a", { class: "btn", href: "#/balance/net-worth" }, "Add what you own \u203a"), ui.h("a", { class: "btn secondary", href: "#/cashflow/income" }, "Add what comes in \u203a"))));
      return;
    }
    const { wrap, sheet } = reportFrame(ui, { title: "Financial statements" });
    wrap.querySelector(".row")?.remove();   // the kit's own print button: this page's is under the answer (as the Retirement report does)
    const ans = statementsAnswer(d, { money });
    host.append(ui.h("section", { class: "card accent hero fs-answer" }, ui.h("style", {}, ANSWER_CSS),
      ui.h("h1", {}, ans.head),
      ui.h("ul", { class: "fs-short", "aria-label": "The short version" }, ans.lines.map((t) => ui.h("li", {}, t))),
      ui.row(ui.button("Print or save as PDF", () => printSheet("Financial statements", sheet)), d.income ? null : ui.h("a", { class: "btn secondary", href: "#/cashflow/income" }, "Add what comes in \u203a"))), wrap);
    const b = d.balance;
    const line = (label, amount, opts = {}) => ({ label, amount, ...opts });
    const stmt = (rows) => rtable(ui, [{ label: "", get: (r) => (r.bold ? ui.h("b", {}, r.label) : r.indent ? ui.h("span", { style: { paddingLeft: "14px", display: "inline-block" } }, r.label) : r.label) }, { label: "", num: true, get: (r) => (r.amount === null ? "" : r.bold ? ui.h("b", {}, money(r.amount)) : money(r.amount)) }], rows);
    sheet.append(ui.h("h1", {}, "Financial statements"), ui.h("p", { class: "rp-sub" }, `${plan.meta?.name ? `${plan.meta.name} · ` : ""}prepared ${longDate(d.today)}`),
      ui.h("p", { class: "rp-lead" }, [`${ans.head}.`, ...ans.lines].join(" ")));

    // the balance sheet
    const bs = [];
    for (const g of b.groups) { bs.push(line(g.label, null, { bold: true })); for (const a of g.accounts) bs.push(line(marked(`${a.name}${a.owner !== "Joint" ? ` (${a.owner})` : ""}`, a.ours), a.balance, { indent: true })); }
    bs.push(line(marked("Total you own", b.ours?.assets), b.assets, { bold: true }));
    if (b.short.accounts.length) { bs.push(line("Owed within a year (cards)", null, { bold: true })); for (const a of b.short.accounts) bs.push(line(marked(a.name, a.ours), a.balance, { indent: true })); }
    if (b.long.accounts.length) { bs.push(line("Owed over years (loans)", null, { bold: true })); for (const a of b.long.accounts) bs.push(line(marked(a.name, a.ours), a.balance, { indent: true })); }
    bs.push(line(marked("Total you owe", b.ours?.liabilities), b.liabilities, { bold: true }), line(marked("Net worth", b.ours?.netWorth), b.netWorth, { bold: true }));
    sheet.append(section(ui, `What you own and owe (the balance sheet), ${longDate(d.today)}`, stmt(bs),
      b.byOwner.length > 1 ? rtable(ui, [{ label: "Whose", get: (o) => o.name }, { label: "Owns", num: true, get: (o) => money(o.assets) }, { label: "Owes", num: true, get: (o) => (o.liabilities ? money(o.liabilities) : "-") }, { label: "Net worth", num: true, get: (o) => money(o.netWorth) }], b.byOwner) : null));

    // the income statement
    if (d.income) {
      const i = d.income, is = [line("Income", null, { bold: true }), ...i.lines.map((l) => line(marked(l.label, l.ours), l.yearly, { indent: true })), line(marked("Total income", i.ours?.total), i.total, { bold: true }),
        i.businessCosts > 0.5 ? line("Business costs", i.businessCosts) : null,
        i.careLost > 0.5 ? line("Child care account money it would lose", i.careLost) : null,
        i.rentCosts > 0.5 ? line("Rental running costs (Rental analysis)", i.rentCosts) : null,
        i.rentLoan > 0.5 ? line("Rental loan payment (Rental analysis)", i.rentLoan) : null,
        line("Taxes", null, { bold: true }), line("Federal income tax", i.federalTax, { indent: true }), line("Social Security and Medicare", i.payrollTax, { indent: true }),
        i.stateTax > 0.5 ? line("State income tax", i.stateTax, { indent: true }) : null,
        line("Spending", null, { bold: true }), ...i.expenses.map((e) => line(marked(e.label, e.ours), e.yearly, { indent: true })), line(marked("Total spending", i.ours?.expensesTotal), i.expensesTotal, { bold: true }),
        line("Saved for retirement", i.retirementSaving), line("Saved for goals", i.goalSaving),
        i.debtExtra > 0.5 ? line("Extra on debts (Pay off debts)", i.debtExtra) : null,
        i.held > 0.5 ? line("Uneven pay not counted on, after its tax (Side income)", i.held) : null,
        line(i.net >= 0 ? "Left over" : "Short", Math.abs(i.net), { bold: true })].filter(Boolean);
      sheet.append(section(ui, "A year of money in and out, from the plan (the income statement)", stmt(is), ui.h("p", { class: "rp-sub" }, "From the Income, Expenses, Contributions and Goals pages, at today's amounts: the same month as the Dashboard's leftover figure, a year of it. Local income tax is not included.")));
    }
    if (d.actual) sheet.append(section(ui, `The bank files: ${monthYear(d.actual.from)} to ${monthYear(d.actual.to)}`,
      stmt([line("Money in", d.actual.in), line("Money out", d.actual.out), line(d.actual.net >= 0 ? "Kept" : "Short", Math.abs(d.actual.net), { bold: true })]),
      ui.h("p", { class: "rp-sub" }, `${d.actual.months} complete month${d.actual.months === 1 ? "" : "s"} of transactions${d.actual.rate !== null ? `: ${fmt.pct(d.actual.rate, 0)} of what came in was kept` : ""}. Transfers between your own accounts are left out.`)));

    // the cash-flow statement
    if (d.cashflow) {
      const c = d.cashflow;
      sheet.append(section(ui, "Where a year's money goes (the cash-flow statement)",
        stmt([line("Everyday money", null, { bold: true }), line("Income", c.income, { indent: true }), line("Taxes", c.taxes, { indent: true }), line("Spending, loan payments as typed", c.living, { indent: true }),
          c.businessCosts > 0.5 ? line("Business costs", c.businessCosts, { indent: true }) : null,
          c.held > 0.5 ? line("Uneven pay not counted on, after its tax", c.held, { indent: true }) : null,
          c.careLost > 0.5 ? line("Child care account money it would lose", c.careLost, { indent: true }) : null,
          c.rentCosts > 0.5 ? line("Rental running costs (Rental analysis)", c.rentCosts, { indent: true }) : null,
          c.rentLoan > 0.5 ? line("Rental loan payment (Rental analysis)", c.rentLoan, { indent: true }) : null,
          line("Everyday cash (pay in, bills out)", c.fromLiving, { bold: true }),
          line("Put to work", null, { bold: true }), line("Retirement accounts", c.retirement, { indent: true }), line("Goals", c.goals, { indent: true }),
          c.debtExtra > 0.5 ? line("Extra on debts", c.debtExtra, { indent: true }) : null,
          line(c.net >= 0 ? "Left in cash" : "Taken from cash", Math.abs(c.net), { bold: true })].filter(Boolean)),
        c.debt.payments > 0 ? ui.h("p", {}, `Of the ${money(c.debt.payments)} a year of loan and card payments on the Debts page, about ${money(c.debt.interest)} is interest and ${money(c.debt.principal)} pays down what you owe.`) : null,
        list(ui, [c.netWorthGrowth >= 0 ? `Net worth grows by about ${money(c.netWorthGrowth)} a year from saving and paying down debt, before investment returns and changes in what the house is worth.` : `Net worth shrinks by about ${money(-c.netWorthGrowth)} a year: more goes out than comes in, so savings are used up, before investment returns and changes in what the house is worth.`])));
    }
    if (d.balance.ours || d.income?.ours || d.balance.groups.some((g) => g.accounts.some((a) => a.ours)) || [...d.balance.short.accounts, ...d.balance.long.accounts].some((a) => a.ours) || (d.income?.lines ?? []).some((l) => l.ours) || (d.income?.expenses ?? []).some((e) => e.ours)) sheet.append(guessFoot(ui));
    sheet.append(ui.h("p", { class: "rp-foot" }, `Prepared with Financial Planner on ${longDate(d.today)} from the balances and amounts in the plan. Money owed and money going out are taken off the totals above them.`));
  });
}
