// modules/debt/mortgage/view.js -- DOM only. The mortgage today, what extra or biweekly
// payments would save, a recast, when mortgage insurance can go, the year-by-year balance.
import { compute, loanHome, setMortgageStart, seeLoanWords, startChoices } from "./compute.js";
import { twoDates } from "../payoff/compute.js";
import { part, links } from "../../../core/ui/more.js";
import { purchaseDateFrom } from "../../property/home/compute.js";
import { rateText } from "../../balance/liabilities/view.js";
// the loan's own home only (a second loan with no home of its own never writes to the main home): ok when a Net worth home account (or the rental) is there to hold the year
const homeFor = (plan, loanId) => { const h = loanHome(plan, loanId); return { ok: !!h && !!h.account, account: h?.account ?? null, entry: h?.entry ?? null }; };
const listWords = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

let pending = null;   // the confirmation shown on the next render
const state = { extra: null, lump: 0, shown: null };   // shown: the loan the what-ifs were typed for

/** Someone who rents: no mortgage, no home on file, and a rent among the bills (d2 item 7, p4-mortgage-renter-empty). */
export const renting = (plan) => !(plan.accounts ?? []).some((a) => a?.type === "mortgage" || a?.type === "property") && (plan.expenses ?? []).some((e) => e?.category === "housing" && Number(e.amount) > 0);
/**
 * The empty hero of the two home-loan pages (Mortgage, Refinance) when no mortgage is on file (d2 item 7): a renter is told
 * plainly what the page is for, with one quiet way to saving for a home; anyone else gets one filled button that opens the short
 * debt form on Debts set to Mortgage, and comes back.
 */
export function homeLoanEmpty(ctx, { title, back, what }) {
  const { ui, plan } = ctx;
  // marked: the design log chose no filled button for a renter here (2026-11-26 'Empty debt pages'; qa/first-view-lib.mjs NO_FILLED)
  if (renting(plan)) return ui.h("section", { class: "card accent hero", dataset: { noFilled: "does-not-apply" } }, ui.h("h1", {}, title),
    ui.h("p", { class: "lede" }, `This page is for a home loan. You rent, so there is nothing to work out here yet.`),
    ui.row(ui.h("a", { class: "btn secondary", href: "#/goals/house" }, "Saving to buy a home ›")));
  return ui.h("section", { class: "card accent hero" }, ui.h("h1", {}, title),
    ui.h("p", { class: "lede" }, what),
    ui.row(ui.h("a", { class: "btn", href: `#/balance/liabilities?add=mortgage&back=${back}` }, "Add your mortgage")));
}
export const MORTGAGE_EMPTY = "Add your mortgage: what you owe, what you pay a month and its rate. This page then shows what paying a little extra, paying every two weeks or a lump sum would do.";

/** The hero's headline (d2 item 6): "Paid off in January 2046". */
export const headWords = (d, monthYear, monthsText) => (d.base.endDate ? `Paid off in ${monthYear(d.base.endDate)}` : Number.isFinite(d.base.months) ? `Paid off in ${monthsText(d.base.months)}` : "Not paid off at this payment");

export function render(root, ctx) {
  const { ui, fmt, plan } = ctx;
  const cur = plan.meta.currency;
  // several mortgages (a home and a rental, round 8 batch 6): the one picked rides in the address (#/debt/mortgage?loan=<id>), so
  // Back returns to the other and the menu opens the home's (review 2026-11-06, UX 6); the what-ifs belong to one loan
  const which = ctx.route?.query?.loan ?? null;
  if (state.shown !== which) { state.extra = null; state.lump = 0; state.shown = which; }
  const d = compute(plan, { today: fmt.today(), extra: state.extra ?? undefined, lump: state.lump, ...(which ? { accountId: which } : {}) });
  // the others a tap away, as outlined buttons (UX 6: a 16 px link)
  const pick = d.others?.length ? ui.h("div", { class: "row" }, ...d.others.map((o) => ui.h("a", { class: "btn secondary", href: `#/debt/mortgage?loan=${encodeURIComponent(o.id)}` }, `${seeLoanWords(o.name)} ›`))) : null;
  const monthsText = (m) => fmt.yearsMonthsWords(Number.isFinite(m) ? m : NaN);   // "2 years 7 months", never "2 yr 7 mo"

  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }
  if (!d.hasData && !d.mortgage) { root.append(homeLoanEmpty(ctx, { title: "Mortgage", back: "debt/mortgage", what: MORTGAGE_EMPTY })); if (pick) root.append(pick); return; }
  if (!d.hasData) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "Mortgage"),
      ui.h("p", { class: "lede" }, d.mortgage ? `${d.mortgage.name} is on file but needs its interest rate and required payment before this page can work out the schedule.` : MORTGAGE_EMPTY),
      // straight to the form that does it: this loan's rate and payment, or Net worth's add form set to Mortgage with a way back (DP-3)
      ui.row(ui.h("a", { class: "btn", href: d.mortgage ? `#/balance/liabilities/${encodeURIComponent(d.mortgage.id)}?back=debt/mortgage` : "#/balance/liabilities?add=mortgage&back=debt/mortgage" }, d.mortgage ? "Add the rate and payment" : "Add your mortgage")), pick));
    return;
  }
  const m = d.mortgage;
  const monthYear = (iso) => { const t = new Date(`${String(iso).slice(0, 10)}T12:00:00`); return Number.isNaN(t.getTime()) ? String(iso) : t.toLocaleDateString(plan.meta.locale, { month: "long", year: "numeric" }); };
  let rolled = null;
  // only once a plan is saved on Pay off debts (d2-P7: "On your payoff plan it ends in March 2039" stood here while Pay off
  // debts, with no plan saved, said "Mortgage gone by January 2046")
  if (plan.debtPlan?.order) try { rolled = twoDates(plan, { today: fmt.today() })[m.id] ?? null; } catch { rolled = null; }
  // the what-if's answer said in the hero while an extra is typed (ux x5, p4-mortgage-headline-static: typing 200 left the
  // top alone and added a tile far below); the headline itself stays what is true if nothing changes. Filled by drawAnswers.
  const extraLine = ui.h("p", { "aria-live": "polite", hidden: true, dataset: { extraLine: "" } });
  // the page's one step (ux x5, j66): brings the what-if into view with its box ready; it writes nothing
  let whatIf = null, extra = null;
  const tryExtra = ui.button("Try paying a little extra", () => { whatIf?.scrollIntoView?.({ block: "center" }); extra?.input?.focus?.({ preventScroll: true }); });
  // the headline is the answer (d2 item 6, p4-mortgage-headline): when it is paid off and the interest still to come
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, headWords(d, monthYear, monthsText)),
    ui.h("p", { class: "lede" }, `${fmt.money(d.base.totalInterest, cur)} of interest still to come.`),
    // the home it is on, when there is more than one loan or it is a rental's (UX 6)
    d.home && (d.others?.length || d.home.rental) ? ui.h("p", { class: "muted" }, `On ${d.home.name}${d.home.rental ? ", which you rent out" : ""}`) : null,
    ui.h("p", { class: "muted small" }, `${m.name}: ${fmt.money(m.balance, cur)} left at ${rateText(fmt, m.rate)} interest, ${fmt.money(m.payment, cur)} a month${m.escrow > 0.5 ? `, of which ${fmt.money(m.escrow, cur)} is property tax and home insurance${m.escrowOurs ? " (our guess)" : ""}; the other ${fmt.money(m.toLoan, cur)} pays the loan` : ""}.`),
    extraLine,
    // the payoff plan's date, which the Timeline and the Plan summary show: said here with the reason (round 4, 2026-11-02)
    pick,
    rolled ? ui.h("p", {}, `On your payoff plan it ends in ${monthYear(rolled.plan)} instead: ${rolled.from.length ? `once the ${listWords(rolled.from)} ${rolled.from.length > 1 ? "are" : "is"} paid off, ${rolled.from.length > 1 ? "their payments move" : "its payment moves"} onto ${d.others?.length ? "this loan" : "the mortgage"}` : "the plan's payments move onto it"}${rolled.extra > 0 ? `, with the ${fmt.money(rolled.extra, cur)} extra a month` : ""}.`) : null,
    // its own 44 px row, not a 19 px link at the end of the sentence (FF8); the what-if's button first, the one filled
    ui.row(tryExtra, rolled ? ui.h("a", { class: "btn secondary", href: "#/debt/payoff" }, "Open my payoff plan") : null),
  ));
  // how the years left were worked out, in one plain line, and a way to change the year the home was bought
  const st = d.start;
  if (st) {
    // the years the page shows (the payment against the balance), so the card and the hero above agree (verify 2026-11-07)
    const loanYears = Math.max(1, Math.round(st.yearsLeft ?? 0)), years = st.worked && Number.isFinite(st.pageMonths) ? Math.max(1, Math.round(st.pageMonths / 12)) : loanYears;
    const yearsWords = `${years} ${years === 1 ? "year is" : "years are"}`;
    // the year typed for this home (Home's purchase date or Get started's box), whatever the loan's start was worked from
    const home = homeFor(plan, m.id);
    const typedYear = Number(/^(\d{4})/.exec(String(home.entry?.purchaseDate ?? ""))?.[1]) || null;
    let ours = null;
    try { ours = !typedYear && ctx.guess ? ctx.guess("home.boughtYear") : null; } catch { ours = null; }
    if (st.via === "stale") {
      // a year told that long ago cannot be this loan's start: ask when it was last refinanced (the same answer Get started keeps)
      root.append(ui.card("When did you last refinance?",
        ui.h("p", {}, `You told us you bought in ${st.stale}. A loan from then would be paid off by now, so this one was probably refinanced, or is a newer loan.${st.date ? ` Until you tell us when, we count it like most owners your age, from about ${st.year}: about ${yearsWords} left.` : " We used the usual balance and a full 30 years until you tell us."}`),
        // only the spans you were about 20 or older in (2026-11-07: "2010 to 2019" was offered to a 25-year-old)
        ui.row(...startChoices(plan, fmt.today()).map(([v, label]) => ui.h("button", { class: "btn secondary", type: "button", onClick: () => { pending = "Got it: we counted the loan from then."; ctx.store.update((p) => setMortgageStart(p, v)); } }, label)))));
    } else {
      const who = st.via === "typed" ? `the year you told us you bought, ${st.year}` : st.via === "tap" ? `when you said you took out the loan, about ${st.year}` : st.via === "loan" ? `the loan's start on Debts, ${st.year}` : `the year we guess you bought, ${st.year}`;
      const loanWords = st.term && st.term !== 360 ? `a ${Math.round(st.term / 12)}-year loan` : "a usual 30-year loan";
      // (a balance and payment typed: nothing to explain, so no card: d2 item 6, a one-line card nobody asked for)
      const lines = !st.worked ? []
        // a typed payment far above the usual one: the balance is held at the home's value, so it is paid off sooner than the loan's term
        : st.apart ? [`At ${fmt.money(m.payment, cur)} a month, the ${fmt.money(m.balance, cur)} ${st.owedGuess ? "we have for this loan" : "you owe"} is paid off in about ${yearsWords.replace(" is", "").replace(" are", "")}. A usual 30-year loan from ${st.year} would have about ${loanYears} ${loanYears === 1 ? "year" : "years"} left.`, st.owedGuess ? "A payment this size usually means you owe more than our guess. Type what you still owe on Debts and every page follows." : "The payment is our guess. Type what you pay a month on Debts and every page follows."]
        // a balance of ours above what that loan still owes (owners this age often refinanced or borrowed against the home since): paid at
        // that loan's own principal and interest, so it runs a little longer (2026-11-07)
        : st.longer ? [`At this payment about ${yearsWords} left: ${Math.max(1, years - loanYears)} more than a 30-year loan from ${st.year} would have (${st.via === "typed" ? "the year you told us you bought" : st.via === "tap" ? "when you said you took out the loan" : "the year we guess you bought"}). Owners your age have often refinanced or borrowed against the home since then, so ${st.owedGuess ? "our guess of what you owe" : "what you owe"} is more than that loan would still owe.`, "Type what you owe and what you pay a month on Debts, and every page follows."]
        : [`About ${yearsWords} left on ${loanWords}, counted from ${who}.`, st.via === "guess" && ours?.why ? `${ours.why} Bought in another year? Change it below and every page follows.` : st.via === "tap" ? "The year you bought the home is below; the loan stays counted from when you took it out." : st.via === "loan" ? "Change the start date or the loan's length on Debts and every page follows." : "Change the year below and every page follows."];
      if (lines.length) root.append(ui.card("How the years left were worked out", ...lines.map((t) => ui.h("p", {}, t)), st.apart ? ui.row(ui.h("a", { class: "btn secondary", href: `#/balance/liabilities/${encodeURIComponent(m.id)}?back=debt/mortgage` }, st.owedGuess ? "Type what you still owe ›" : "Type what you pay ›")) : null));
    }
    // the year bought: on this home's Home page entry (a rental's loan has its own on Rental analysis); the box and its label show
    // the year typed for the home, also when a refinance answered is what the loan is counted from (verify 2026-11-07)
    if ((st.worked || st.via === "typed" || st.via === "stale") && home.ok) {
      const yearForm = ui.form([{ key: "year", label: "Year you bought it", type: "text", placeholder: ours?.value ? String(ours.value) : "", help: typedYear ? "Four digits, like 2019. Blank goes back to our guess." : "Four digits, like 2019." }], { year: typedYear ?? "" }, (v) => {
        const typed = String(v.year ?? "").trim(), thisYear = Number(fmt.today().slice(0, 4));
        if (typed !== "" && (!/^\d{4}$/.test(typed) || Number(typed) < 1950 || Number(typed) > thisYear)) { const n = ui.notice("error", `Type the year as four digits between 1950 and ${thisYear}, like 2019, or leave it blank for our guess.`); root.prepend(n); setTimeout(() => n.remove(), 6000); return false; }
        const wasYear = typedYear;
        const date = purchaseDateFrom({ year: typed === "" ? null : Number(typed), date: home.entry?.purchaseDate ?? "" }, { year: wasYear, date: home.entry?.purchaseDate ?? "" }, thisYear);
        pending = typed === "" ? "Back to our guess for the year." : `Got it: bought in ${typed}.`;
        ctx.store.update((p) => {
          p.property = p.property ?? [];
          let e = p.property.find((x) => x.id === home.entry?.id) ?? null;
          if (!e) { e = { id: ui.uid(), kind: "home", accountId: home.account.id }; p.property.push(e); }
          if (date) e.purchaseDate = date; else delete e.purchaseDate;
        });
      }, { submitLabel: typedYear ? "Save" : "Use this year" });
      const box = yearForm.querySelector('input[name="year"]');
      if (box) { box.setAttribute("inputmode", "numeric"); box.setAttribute("maxlength", "4"); box.setAttribute("autocomplete", "off"); }
      root.append(ui.h("details", { class: "card fold fold-card" }, ui.h("summary", {}, ui.h("h2", {}, "Change the year you bought it"), ui.h("span", { class: "fold-status" }, typedYear ? String(typedYear) : st.via === "guess" ? `${st.year}, our guess` : ours?.value ? `${ours.value}, our guess` : "not given"), ui.h("span", { class: "fold-chev" }, "›")), yearForm));
    }
  }
  // The what-if boxes are the kit's money boxes ($ in front, commas) and change only the answers under them, as you type: the
  // whole page used to be rebuilt when a box was left, so the tap on the next box was lost and the keyboard closed (x-1, x-4)
  // $0 shows as an empty box with a grey 0 (typing 200 into a box holding 0 read "0200")
  extra = ui.moneyBox({ name: "extra", value: d.withExtra.extra || "", placeholder: "0", min: 0, label: "Extra each month" });
  const lump = ui.moneyBox({ name: "lump", value: state.lump || "", min: 0, placeholder: "e.g. 20,000", label: "Lump sum" });
  whatIf = ui.card("What if I pay more?", ui.h("div", { class: "form" },
    ui.field("Extra each month", extra.box, "on top of the required payment. A what-if only: nothing is saved here; the extra you really pay is set on Debts."),
    // plain words (spec 13.1, C10): what the money does first; "recast", the word a lender uses, in the help line
    ui.field("Pay a lump sum to lower the monthly payment", lump.box, "the lender works out a lower payment with the same end date (a \"recast\"); lenders charge a small fee")),
  );
  root.append(whatIf);
  const answers = ui.h("div");
  root.append(answers);
  const drawAnswers = (x) => {
    // the hero's line: what the extra typed does to the end date, empty at 0
    const w = x.withExtra;
    extraLine.textContent = w.extra > 0 ? `With ${fmt.money(w.extra, cur)} more a month: ${w.endDate ? `paid off in ${monthYear(w.endDate)}` : Number.isFinite(w.months) ? `paid off in ${monthsText(w.months)}` : "still not paid off at this payment"}.` : "";
    extraLine.hidden = !(w.extra > 0);
    // a tile alone gets a title (d2-P20: "Half a payment every two weeks" sat in an untitled card under "What if")
    const alone = !(x.withExtra.extra > 0) && !x.recast && !x.pmi?.rental && !x.pmi?.applies;
    answers.replaceChildren(ui.card(alone ? "Another way" : null, ui.h("div", { "aria-live": "polite" }, ui.row(
      // no "no change" tile before an extra is typed (p4-mortgage-nochange-tile)
      !(x.withExtra.extra > 0) ? null : ui.stat(`Extra ${fmt.money(x.withExtra.extra, cur)} a month`, x.withExtra.monthsSaved ? `${monthsText(x.withExtra.monthsSaved)} sooner` : "no change", x.withExtra.interestSaved ? `saves ${fmt.money(x.withExtra.interestSaved, cur)} of interest; ends ${x.withExtra.endDate ? monthYear(x.withExtra.endDate) : `in ${monthsText(x.withExtra.months)}`}` : x.withExtra.extra > 0 ? "too small to change the end date" : "type an extra amount above"),
      ui.stat("Half a payment every two weeks", x.biweekly.monthsSaved ? `${monthsText(x.biweekly.monthsSaved)} sooner` : "-", `26 half-payments a year is one extra payment; saves ${fmt.money(x.biweekly.interestSaved, cur)}`),
      x.recast ? ui.stat(`After a ${fmt.money(x.recast.lump, cur)} lump sum`, `${fmt.money(x.recast.newPayment, cur)} a month`, `${fmt.money(x.recast.monthlySaving, cur)} a month less, same end date`) : null,
      x.pmi?.rental ? ui.stat("Owed against its value", fmt.pct(x.pmi.ltv, 0), `of ${x.pmi.homeName}'s ${fmt.money(x.pmi.homeValue, cur)} today`)
      : x.pmi?.applies ? ui.stat("Mortgage insurance", x.pmi.basis !== "price" ? `you owe ${fmt.pct(x.pmi.ltv, 0)} now` : x.pmi.monthsUntilDrop === 0 ? "you can ask to end it" : `${monthsText(x.pmi.monthsUntilDrop)} to go`, x.pmi.basis === "price"
        ? `you owe ${fmt.pct(x.pmi.ltv, 0)} of the ${fmt.money(x.pmi.basisValue, cur)} you paid. You can ask the lender to end it at 80% (${fmt.money(x.pmi.dropAtBalance, cur)})${x.pmi.dateDrop && x.pmi.monthsUntilDrop ? `, around ${monthYear(x.pmi.dateDrop)}` : ""}; it ends by itself at 78%${x.pmi.dateAuto && x.pmi.monthsUntilAuto ? `, around ${monthYear(x.pmi.dateAuto)}` : ""}`
        : `Extra insurance the lender charges until you owe 80% or less of the home's price. You owe ${fmt.pct(x.pmi.ltv, 0)} of its ${fmt.money(x.pmi.homeValue, cur)} value now. Enter what you paid on Your home to see the dates`) : null,
    ))));
    // the first six years, then "N more years" (docs/OPTIONAL.md R19): a 30-year loan used to put 30 rows on the first view
    // every year behind one quiet row (p4-mortgage-yearlist: six "Year N" rows sat on the first view of an answer page)
    if (x.schedule.length) answers.append(part(ctx, { id: "years", kind: "item", title: "Year by year", says: `${x.schedule.length} ${x.schedule.length === 1 ? "year" : "years"}`, card: true, lazy: x.schedule.length > 40, body: () => [
      x.withExtra.extra > 0 ? ui.h("p", { class: "muted small" }, `With the extra ${fmt.money(x.withExtra.extra, cur)} a month.`) : null,
      ui.h("ul", { class: "records" }, x.schedule.map((y) => ui.h("li", {},
        ui.h("div", { class: "rec-head" }, ui.h("span", { class: "rec-title" }, `Year ${y.year}`), ui.h("span", { class: "rec-value" }, `${fmt.money(y.endBalance, cur)} left`)),
        ui.h("div", { class: "rec-sub" }, `${fmt.money(y.principalPaid, cur)} paid off · ${fmt.money(y.interestPaid, cur)} interest`))))] }));
  };
  drawAnswers(d);
  // a box that cannot be read (or is below 0) keeps the last answer; an empty one is $0
  const readBox = (inp) => !inp.value.trim() ? 0 : inp.checkValidity() ? ui.moneyValue(inp) : null;
  const follow = () => {
    const e = readBox(extra.input), l = readBox(lump.input);
    if (e === null || l === null) return;
    state.extra = e; state.lump = l;
    drawAnswers(compute(plan, { today: fmt.today(), extra: e, lump: l, ...(which ? { accountId: which } : {}) }));
  };
  extra.input.addEventListener("input", follow); lump.input.addEventListener("input", follow);
  // the hint has its way on (walk 2026-11-11: a dead end)
  if (!d.home) root.append(ui.h("div", { class: "notice info" }, "Add your home with what it is worth to see when mortgage insurance can end.",
    ui.h("div", { class: "row", style: { marginTop: "8px" } }, ui.h("a", { class: "btn secondary", href: "#/balance/net-worth?add=property&back=debt/mortgage" }, "Add your home"))));
  // "More on this" (d2 item 11, p4-mortgage-no-way-on): each row the question it answers; Refinance first
  const deeper = links(ctx, MORTGAGE_LINKS);
  if (deeper) root.append(deeper);
}
/** The rows of Mortgage's "More on this" (d2 item 11). */
export const MORTGAGE_LINKS = [
  { href: "#/debt/refinance", ask: "Would a new loan cost less?", says: "Refinance" },
  { href: "#/debt/payoff", ask: "When will all my debts be gone?", says: "Pay off debts" },
];
