// modules/insurance/disability/view.js -- DOM only. The answer first (usability review 2026-11-26, p10-04): a headline that
// is the household's verdict (compute's answerOf), one line with the figures behind it (one per earner for a couple) and one
// filled button for the next step. Below it, a shut part for each person who earns: what their disability cover pays
// against their pay, whether the household could still pay the must-pay bills, whether the cash lasts through the waiting
// period, Social Security disability, and the policy terms to fill in; then how it is worked out, with the odds.
import { compute, answerOf, TARGET_SHARE, ODDS_TEXT, SSDI_WAIT_MONTHS, DEFAULT_WAIT_DAYS, DEFAULT_UNTIL_AGE } from "./compute.js";
import { nameIn, NameIn, nameOf, NameOf, NamesIn, verbFor, isYou } from "../../../core/words.js";
import { part, parts } from "../../../core/ui/more.js";

let pending = null;   // the confirmation shown on the next render

const STYLE = `
.di-root .di-verdict { font-weight: 650; margin: 6px 0 2px; }
.di-root .di-verdict.ok { color: var(--ok); } .di-root .di-verdict.bad { color: var(--bad); } .di-root .di-verdict.warn { color: var(--warn); }
.di-root .di-checks { list-style: none; margin: 8px 0 0; padding: 0; }
.di-root .di-checks li { display: flex; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--line); }
.di-root .di-checks li:last-child { border-bottom: 0; }
.di-root .di-checks .di-ic { flex: none; width: 22px; text-align: center; }
.di-root .di-checks .di-t { font-weight: 600; }
.di-root .di-checks .di-d { color: var(--text-2); font-size: var(--fs-sm); }
.di-root .di-line { margin: 0 0 6px; }
.di-root .di-body h3 { margin: 12px 0 4px; }
`;

const TERMS = [
  { key: "waitDays", label: "Waiting period (days)", type: "number", min: 0, step: "1", help: `the days you must be off work before it pays; leave blank for ${DEFAULT_WAIT_DAYS}` },
  { key: "untilAge", label: "Pays until age", type: "number", min: 1, step: "1", help: `usually 65 or 67; leave blank for ${DEFAULT_UNTIL_AGE}` },
  { key: "paidBy", label: "Who pays the premium", type: "select", options: [{ value: "employer", label: "The employer (the benefit is taxed)" }, { value: "me", label: "Me, from my pay after tax (the benefit is tax-free)" }] },
  { key: "offset", label: "Pays less once Social Security disability pays (most work plans do)", type: "checkbox" },
];

export function render(page, ctx) {
  const { ui, fmt, store, plan } = ctx;
  const cur = plan.meta.currency;
  const money = (n) => fmt.money(Math.round(n), cur);
  const pct = (x) => `${Math.round(x * 100)}%`;
  const d = compute(plan, { today: fmt.today() });
  const root = ui.h("div", { class: "di-root" }, ui.h("style", {}, STYLE));
  page.append(root);
  if (pending) { const n = ui.notice("ok", pending); root.append(n); setTimeout(() => n.remove(), 4000); pending = null; }

  if (!d.count) {
    root.append(ui.h("section", { class: "card accent hero" },
      ui.h("h1", {}, "If you could not work"),
      ui.h("p", { class: "lede" }, `An illness or injury that keeps you from working is more likely than dying young: ${ODDS_TEXT} of today's 20-year-olds will be disabled before retirement age. This page checks what your disability insurance would pay and whether the bills would still get paid.`),
      ui.h("p", { class: "muted small" }, "It needs pay on the Income page for someone who has not retired yet."),
      ui.row(ui.h("a", { class: "btn", href: "#/cashflow/income" }, "Add your pay"))));
    return;
  }

  // the answer first: the household's verdict, one line per earner when there are two or more, one filled way on
  const a = answerOf(d);
  const many = d.earners.length > 1;
  const short = d.earners.filter((e, i) => a.earners[i].level !== "covered");
  const one = d.earners[0], lv = a.earners[0].level;
  const title = !many
    ? (lv === "none" ? `If ${nameIn(one.name)} could not work, nothing would replace ${isYou(one.name) ? "your" : "the"} pay` : `${NameOf(one.name)} disability insurance covers ${pct(one.share)} of pay`)
    : a.state === "covered" ? "Each of you has the disability insurance most planners aim for"
    : a.earners.every((x) => x.level === "none") ? "If either of you could not work, nothing would replace the pay"
    : short.length === 1 ? `${NameIn(short[0].name)} ${verbFor(short[0].name, "needs", "need")} more disability insurance` : `${NamesIn(short.map((e) => e.name))} need more disability insurance`;
  const lineOf = (e, level) => {
    if (!many) return level === "none" ? `Most planners aim for insurance that pays ${pct(TARGET_SHARE)} of pay: about ${money(e.target)} of the ${money(e.grossMonthly)} a month ${nameIn(e.name)} ${verbFor(e.name, "earns", "earn")} before tax.`
      : level === "part" ? `It pays ${money(e.benefitMonthly)} a month; most planners aim for ${pct(TARGET_SHARE)}: about ${money(e.extraNeeded)} a month more would get there.`
      : `It pays ${money(e.benefitMonthly)} a month of ${money(e.grossMonthly)} pay before tax: at or above the ${pct(TARGET_SHARE)} most planners aim for.`;
    const who = `If ${nameIn(e.name)} could not work: `;
    return who + (level === "none" ? `no insurance on file; ${pct(TARGET_SHARE)} of pay is about ${money(e.target)} a month.`
      : level === "part" ? `insurance pays ${money(e.benefitMonthly)} a month, ${pct(e.share)} of pay; about ${money(e.extraNeeded)} more would reach ${pct(TARGET_SHARE)}.`
      : `insurance pays ${money(e.benefitMonthly)} a month, ${pct(e.share)} of pay.`);
  };
  root.append(ui.h("section", { class: "card accent hero" },
    ui.h("h1", {}, title),
    ...d.earners.map((e, i) => ui.h("p", { class: many ? "lede di-line" : "lede" }, lineOf(e, a.earners[i].level))),
    ui.row(a.state === "covered" ? ui.h("a", { class: "btn", href: "#/insurance/policies" }, "Your policies") : ui.h("a", { class: "btn", href: "#/insurance/policies" }, "Add a disability policy"))));
  for (const w of d.warnings) root.append(ui.notice("warn", w));

  // each earner's detail, one shut part each; then how it is worked out (the odds live there)
  root.append(parts(ctx, ...d.earners.map((e, i) => ({ id: `earner-${e.id}`, kind: "item", title: `If ${nameIn(e.name)} could not work`, says: a.earners[i].level === "none" ? "no insurance" : `covers ${pct(e.share)}`, body: () => earnerBody(e) }))));
  root.append(part(ctx, { id: "how", kind: "how", card: true, body: () => [
    ui.h("p", {}, `${ODDS_TEXT[0].toUpperCase()}${ODDS_TEXT.slice(1)} of today's 20-year-olds will be unable to work for a while before retirement age. Disability insurance replaces part of the pay while you cannot work.`),
    ui.h("p", {}, `Most planners aim for insurance that pays ${pct(TARGET_SHARE)} of pay before tax, the usual benefit of a plan through work. A benefit is taxed when the employer pays the premium; bought with your own pay after tax, it is tax-free.`),
    ui.h("p", {}, "The must-pay bills are the expenses marked must-pay on the Expenses page. Against them the page sets the rest of the household's take-home pay and the insurance after tax, then checks whether your cash lasts until the money starts."),
  ] }));
  root.append(ui.card("More on this", ui.row(ui.h("a", { class: "btn secondary", href: "#/insurance/policies" }, "Your policies"), ui.h("a", { class: "btn secondary", href: "#/scenarios/stress-tests" }, "Stress tests"))));

  function earnerBody(e) {
    const card = ui.h("div", { class: "di-body" });
    card.append(ui.row(
      ui.stat("Coverage would pay", `${money(e.benefitMonthly)}`, e.policies.length ? `a month, ${pct(e.share)} of pay; ${money(e.afterTaxMonthly)} after tax` : "no disability insurance on file"),
      ui.stat("Pay now", money(e.grossMonthly), `a month before tax; about ${money(e.takeHomeMonthly)} take-home pay`),
    ));
    const good = e.share >= TARGET_SHARE - 0.005;
    card.append(ui.h("p", { class: `di-verdict ${good ? "ok" : e.policies.length ? "warn" : "bad"}` }, good ? `Covers ${pct(e.share)} of pay: at or above the ${pct(TARGET_SHARE)} most planners aim for.` : e.policies.length ? `Covers ${pct(e.share)} of pay; most planners aim for ${pct(TARGET_SHARE)}. About ${money(e.extraNeeded)} a month more would get there.` : `Nothing would replace ${nameOf(e.name)} pay. Most planners aim for ${pct(TARGET_SHARE)} of it: about ${money(e.target)} a month.`));

    const checks = ui.h("ul", { class: "di-checks" });
    const check = (ok, title, text) => checks.append(ui.h("li", {}, ui.h("span", { class: "di-ic" }, ok === null ? "•" : ok ? "✅" : "⚠️"), ui.h("div", {}, ui.h("div", { class: "di-t" }, title), ui.h("div", { class: "di-d" }, text))));
    const h = e.household;
    if (h.essentialMonthly > 0) {
      const others = h.othersMonthly > 0 ? `the rest of the household's take-home pay (about ${money(h.othersMonthly)})` : "";
      const from = [others, e.policies.length ? `the insurance (${money(e.afterTaxMonthly)} after tax)` : ""].filter(Boolean).join(" and ");
      check(h.shortMonthly <= 0, h.shortMonthly <= 0 ? "The must-pay bills would still be paid" : `The must-pay bills would be ${money(h.shortMonthly)} a month short`, `Must-pay bills are about ${money(h.essentialMonthly)} a month${from ? `; ${from} would cover ${pct(h.coveredShare)} of them` : "; nothing else would come in"}.${h.shortMonthly > 0 ? " Savings would have to fill the gap." : ""}`);
    }
    if (e.wait.covered !== null) {
      const waitText = e.wait.days === null ? `Social Security disability, if approved, starts after ${SSDI_WAIT_MONTHS} full months` : `the insurance starts paying after ${e.wait.days} days (about ${fmt.monthsWords(e.wait.months)})`;
      const detail = e.wait.shortMonthly <= 0 ? "the rest of the household's pay covers the must-pay bills meanwhile." : `until then, the bills you must pay are ${money(e.wait.shortMonthly)} a month more than the rest of the household earns, about ${money(e.wait.needed)} in all. Your usable cash is ${money(e.wait.cash)}${e.wait.covered ? "." : `, enough for about ${Math.round(e.wait.lastsMonths * 10) / 10} months.`}`;
      check(e.wait.covered, e.wait.covered ? "The household gets through the wait" : "Your cash would run out before the money starts", `${waitText[0].toUpperCase()}${waitText.slice(1)}; ${detail}`);
    }
    if (e.ssdiMonthly > 0) check(null, `Social Security disability: about ${money(e.ssdiMonthly)} a month, if approved`, `It starts after ${SSDI_WAIT_MONTHS} full months off work and only for a condition expected to last a year or more; many first applications are turned down. ${e.policies.some((x) => x.offset) ? `Once it pays, the work plan pays less by the same amount, so together they come to about ${money(e.withSsdiMonthly)} after tax.` : `With the insurance, about ${money(e.withSsdiMonthly)} a month after tax.`}`);
    else check(null, "Social Security disability", "Add Social Security figures on the Social Security page to see what it might pay.");
    if (e.extraNeeded > 0) check(null, "Closing the gap", `An individual policy that pays about ${money(e.extraNeeded)} a month usually costs ${money(e.costRange[0])} to ${money(e.costRange[1])} a year. Ask first whether work offers extra coverage you can buy: it is usually cheaper. If you buy the policy with your own money, its benefit is tax-free.`);
    card.append(checks);

    // the terms of each policy, which the Policies form does not ask (a heading inside the part, never a fold inside a fold)
    if (e.policies.length) {
      card.append(ui.h("h3", {}, "Policy terms"), ui.h("p", { class: "muted small" }, e.policies.length === 1 ? `Now: ${e.policies[0].waitDays} days' wait, pays to ${e.policies[0].untilAge}.` : `${e.policies.length} policies.`));
      for (const x of e.policies) {
        const stored = plan.insurance.policies.find((y) => y.id === x.id) ?? {};
        card.append(ui.h("h3", {}, x.name), ui.form(TERMS, { waitDays: stored.waitDays ?? "", untilAge: stored.untilAge ?? "", paidBy: stored.paidBy ?? (x.throughWork ? "employer" : "me"), offset: stored.offset ?? x.throughWork }, (v) => {
          pending = `${x.name} saved.`;
          store.update((p) => { const t = p.insurance.policies.find((y) => y.id === x.id); if (t) Object.assign(t, { waitDays: v.waitDays ?? null, untilAge: v.untilAge ?? null, paidBy: v.paidBy, offset: !!v.offset }); });
        }, { submitLabel: "Save" }));
      }
    }
    return card;
  }
}
