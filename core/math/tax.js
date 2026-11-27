// core/math/tax.js -- US federal income tax. PURE and parameter-driven: every function takes the
// year's `params` (one entry of FEDERAL in modules/taxes/federal/data/federal.js, or an indexed
// copy from paramsFor) so the same code serves this year's estimate, the bracket explorer and
// the year-by-year retirement projection.
//
// What is modelled: ordinary brackets, standard deduction with the age/blindness allowance or
// itemized deductions (from 2026 with the limit in the 37% bracket and the charity deduction for
// people who do not itemize), the 2025-2028 senior deduction, long-term gains and qualified
// dividends stacked on ordinary income at 0/15/20% (the worksheet's last step included), a net
// capital loss of up to 3,000 against any income, the taxation of Social Security benefits (the IRS
// worksheet), the net investment income tax, the additional Medicare tax on wages, the child tax
// credit with its phase-out and refundable part, the child and dependent care credit (careCredit below). Married filing
// separately with `inputs.separate` is worked as two returns, one per spouse, and added up (separateTax). The alternative
// minimum tax only when `inputs.amt` asks for it (minimumTaxOn below; the Federal estimate's own return). Not modelled:
// the earned income credit, education credits (the 20% business deduction and self-employment tax come from the pages
// that pass them in: qbiDeduction here, the 15.3% on the Self-employment page).

export const FILING_STATUSES = [
  { id: "single", label: "Single" },
  { id: "married_joint", label: "Married filing jointly" },
  { id: "married_separate", label: "Married filing separately" },
  { id: "head_of_household", label: "Head of household" },
  { id: "qualifying_surviving", label: "Qualifying surviving spouse" },
];
export const statusLabel = (id) => FILING_STATUSES.find((s) => s.id === id)?.label ?? "Single";

const money = (n) => Math.round((Number(n) || 0) * 100) / 100;
const pos = (n) => Math.max(0, Number(n) || 0);

/** The year's parameters: the table for that year, or the latest earlier year indexed for inflation (the thresholds the law does not index stay put). */
export function paramsFor(tables, year, { inflation = 0.025 } = {}) {
  const years = Object.keys(tables).map(Number).sort((a, b) => a - b);
  if (!years.length) throw new Error("no tax tables");
  const base = years.filter((y) => y <= year).pop() ?? years[0];
  const factor = year > base ? Math.pow(1 + inflation, year - base) : 1;
  const p = indexParams(tables[base], factor, year);
  return p;
}

/** A copy of `params` with the indexed figures scaled by `factor` (brackets, deductions, gains thresholds, the wage base); Social Security thresholds, NIIT/Medicare thresholds and the credit phase-outs are fixed in law. */
export function indexParams(params, factor, year = null) {
  const round = (n, to) => factor === 1 ? n : Math.round((n * factor) / to) * to;   // a table's own year keeps its published figures exactly
  const status = {};
  for (const [k, s] of Object.entries(params.status)) {
    status[k] = { ...s, brackets: s.brackets.map((b) => round(b, 25)), standardDeduction: round(s.standardDeduction, 50), extraAllowance: round(s.extraAllowance, 50), ltcgBrackets: s.ltcgBrackets ? s.ltcgBrackets.map((b) => round(b, 50)) : null };
  }
  const out = { ...params, year: year ?? params.year, indexed: factor !== 1, status, ssWageBase: params.ssWageBase ? round(params.ssWageBase, 300) : null };
  if (year !== null && (year < 2025 || year > 2028)) delete out.seniorDeduction;   // the OBBB senior deduction runs 2025-2028
  return out;
}

/** The standard deduction for a status, with the extra allowance for each person 65 or older and for blindness. */
export function standardDeduction(status, params, { ages65plus = 0, blind = 0 } = {}) {
  const s = params.status[status] ?? params.status.single;
  return s.standardDeduction + (ages65plus + blind) * s.extraAllowance;
}

/** The ordinary brackets for a status as rows { rate, from, to } (to = Infinity for the top one). */
export function bracketsFor(status, params) {
  const s = params.status[status] ?? params.status.single;
  const rows = [];
  let from = 0;
  params.rates.forEach((rate, i) => { const to = s.brackets[i] ?? Infinity; rows.push({ rate, from, to }); from = to; });
  return rows;
}

/**
 * Tax on ordinary taxable income through the brackets.
 * -> { tax, layers: [{ rate, from, to, amount, tax }], bracketRate, roomInBracket, nextRate }
 */
export function taxOnOrdinary(taxable, status, params) {
  const t = pos(taxable);
  const rows = bracketsFor(status, params);
  let tax = 0, bracketRate = rows[0].rate, roomInBracket = rows[0].to, nextRate = rows[1]?.rate ?? rows[0].rate;
  const layers = [];
  for (let i = 0; i < rows.length; i++) {
    const b = rows[i];
    if (t <= b.from && i > 0) break;
    const amount = Math.min(t, b.to) - b.from;
    if (amount <= 0 && i > 0) break;
    const lt = amount * b.rate; tax += lt;
    layers.push({ rate: b.rate, from: b.from, to: b.to, amount, tax: lt });
    bracketRate = b.rate; roomInBracket = b.to - t; nextRate = rows[i + 1]?.rate ?? b.rate;
  }
  return { tax, layers, bracketRate, roomInBracket: Number.isFinite(roomInBracket) ? roomInBracket : Infinity, nextRate };
}

/**
 * Tax on qualified dividends and long-term gains, stacked on top of ordinary taxable income:
 * 0% while total taxable income sits under the first threshold, 15% to the second, 20% above.
 * -> { tax, layers: [{ rate, amount, tax }] }
 */
export function taxOnQualified(ordinaryTaxable, qualifiedTaxable, status, params) {
  const s = params.status[status] ?? params.status.single;
  const q = pos(qualifiedTaxable), o = pos(ordinaryTaxable);
  const tops = [...(s.ltcgBrackets ?? [0, 0]), Infinity];
  const rates = params.ltcgRates ?? [0, 0.15, 0.2];
  const layers = [];
  let tax = 0, from = o, left = q;
  for (let i = 0; i < rates.length && left > 0; i++) {
    const top = tops[i];
    if (from >= top) continue;
    const amount = Math.min(left, top - from);
    const lt = amount * rates[i]; tax += lt; layers.push({ rate: rates[i], amount, tax: lt });
    from += amount; left -= amount;
  }
  return { tax, layers };
}

/**
 * The taxable part of Social Security benefits (the IRS Social Security Benefits Worksheet):
 * provisional income = other income + tax-exempt interest + half the benefits; nothing below the
 * base, up to half between the base and the second threshold, up to 85% above it.
 */
export function taxableSocialSecurity(benefits, otherIncome, taxExemptInterest, status, params) {
  const b = pos(benefits);
  if (b <= 0) return 0;
  const th = params.ssTaxation?.[status] ?? params.ssTaxation?.single ?? { base: 25000, extra: 9000 };
  const provisional = (Number(otherIncome) || 0) + pos(taxExemptInterest) + b / 2;   // a capital loss can take "other income" below zero (worksheet line 3)
  const over = provisional - th.base;
  if (over <= 0) return 0;
  const over2 = Math.max(0, over - th.extra);
  const half = Math.min(b / 2, Math.min(over, th.extra) / 2);
  return Math.min(0.85 * b, half + 0.85 * over2);
}

/**
 * The child and dependent care credit's applicable percentage (IRC 21(a)(2)) for an AGI, as a fraction. Each phase in
 * `params.careCredit.phaseDowns` takes 1 percentage point off for each `per` dollars "or fraction thereof" of AGI over
 * `over`, not below `floorPct`; on a joint return a phase's `joint` figures replace them. Sources (read 2026-11-02): 26
 * U.S.C. 21(a)(2) as rewritten by P.L. 119-21 sec. 70405 for tax years after 2025 (50%, to 35% by 1 point per $2,000 over
 * $15,000, then to 20% by 1 point per $2,000 over $75,000, $4,000 over $150,000 joint), https://uscode.house.gov/us/usc/t26/s21/;
 * the prior text (35% to 20% by 1 point per $2,000 over $15,000) in that page's Amendments note, used to 2025; checked
 * against the 2025 Form 2441 line 8 table and the draft 2026 instructions' "2026 Phaseout Schedule"
 * (https://www.irs.gov/pub/irs-dft/i2441--dft.pdf). A qualifying surviving spouse is not a joint return: the other column.
 */
export function careCreditRate(agi, status, params) {
  const c = params.careCredit;
  if (!c) return 0;
  const a = Math.round((Number(agi) || 0) * 100) / 100;   // to the cent, so a float sum cannot add a step
  const steps = (x, per) => (x > 0 ? Math.ceil(x / per) : 0);
  let pts = c.startPct;
  for (const ph of c.phaseDowns ?? []) {
    const j = status === "married_joint" && ph.joint ? ph.joint : ph;
    pts = Math.max(ph.floorPct, pts - steps(a - j.over, j.per));
  }
  return pts / 100;
}

/**
 * The child and dependent care credit before the limit of the tax (IRC 21; Form 2441 Part II, lines 2 to 9 and Part III
 * lines 27 to 31). care = { expenses (paid in the year for qualifying persons: children under 13, or a spouse or dependent
 * who cannot care for themselves), persons (how many qualifying persons), benefits (dependent care benefits excluded from
 * pay, Form 2441 line 25, e.g. a dependent care FSA), earnedLow (the smaller earned income on a joint return, else the
 * filer's: lines 4 and 5) }.
 *   limit    = $3,000 for one person, $6,000 for two or more (21(c)), less the benefits excluded (line 29; 21(c) last sentence)
 *   expenses = the expenses less the benefits excluded (line 30: what the benefits paid cannot count again), at most the limit
 *   base     = the smallest of that and earnedLow (line 6; 21(d)(1))
 *   rate     = careCreditRate(agi) (line 8), credit = base x rate (line 9)
 * None on a separate return: 21(e)(2) allows it to a married person only on a joint return. A spouse living apart who keeps
 * the child's home (21(e)(4)) could claim it; the plan does not know that, so it gives none (the safe side).
 * -> { persons, expenses, benefits, earned, cap, limit, qualified, base, rate, tentative } | null when there is nothing to work
 */
export function careCredit(care, agi, status, params) {
  if (!care || !params.careCredit || status === "married_separate") return null;
  const persons = Math.max(0, Math.round(Number(care.persons) || 0)), expenses = pos(care.expenses);
  if (!(persons > 0 && expenses > 0)) return null;
  const C = params.careCredit;
  // what is excluded is never more than the year's limit (129(a)(2)(A), Form 2441 line 21): an election passed in before the
  // limit only takes the limit off (the rest of it is pay, line 26)
  const benefits = Math.min(pos(care.benefits), C.benefitLimit ?? Infinity), earned = pos(care.earnedLow);
  const cap = persons >= 2 ? C.expenseLimit.twoOrMore : C.expenseLimit.one;
  const limit = Math.max(0, cap - benefits);
  const qualified = Math.min(Math.max(0, expenses - benefits), limit);
  const base = Math.min(qualified, earned);
  const rate = careCreditRate(agi, status, params);
  return { persons, expenses, benefits, earned, cap, limit, qualified, base, rate, tentative: base * rate };
}

/**
 * federalTax(inputs, params) -> the year's federal income tax.
 * inputs: {
 *   filingStatus, wages, otherOrdinary (interest, pensions, IRA withdrawals, Roth conversions, short-term gains, business),
 *   qualifiedIncome (qualified dividends + net long-term gains), socialSecurity (gross benefits), taxExemptInterest,
 *   capitalLoss (the allowed net capital loss, 0 to -3,000 or -1,500 separately: Schedule D line 21, taken off any income),
 *   adjustments (above the line: HSA, deductible IRA, ...), studentLoanInterest (the student loan interest deduction: off AGI
 *   like an adjustment, but not off the income Social Security is tested on; optional, in the result's adjustments), itemized (total itemized deductions after their caps, or 0),
 *   charitableCash (cash gifts to charity: from 2026 deductible up to 1,000 / 2,000 joint by people who do not itemize),
 *   ages65plus (you and a spouse), blind, dependentsUnder17, otherDependents, investmentIncome (for NIIT; default qualified income),
 *   medicareWages (Medicare wages for the 0.9% additional Medicare tax: pay before pre-tax 401(k) saving, W-2 box 5; default wages),
 *   qbiDeduction (the 20% business deduction before its taxable-income limit, IRC 199A: taken after AGI, at most 20% of
 *   taxable income less net capital gain), qbiMinimum (the floor on it for an active business, IRC 199A(i); default 0),
 *   care (the child and dependent care credit: { expenses, persons, benefits, earnedLow }, see careCredit; absent = none),
 *   withheld, paid (estimated payments),
 *   amt (optional: { table (the year's AMT figures: exemption, phaseOutStart, phaseOutRate, rate28From), salt (the state and
 *   local taxes deducted on Schedule A), preference (the incentive-option spread) }: the alternative minimum tax is worked out
 *   (minimumTaxOn) and added before the credits, Form 1040 line 17; absent = none, and the result is what it always was)
 * }
 */
/**
 * Whether `inputs` are two returns added up: married filing separately with `inputs.separate`, or two unmarried partners each
 * on a Single return (`filingStatus` "single", `partners: true` and `inputs.separate`; IRS Pub. 501). -> boolean
 */
export const isSeparateReturns = (inputs) => Array.isArray(inputs?.separate) && inputs.separate.length > 0
  && (inputs.filingStatus === "married_separate" || (inputs.filingStatus === "single" && inputs.partners === true));

export function federalTax(inputs, params) {
  if (isSeparateReturns(inputs)) return separateTax(inputs, params);
  const status = params.status[inputs.filingStatus] ? inputs.filingStatus : "single";
  const wages = pos(inputs.wages), otherOrdinary = pos(inputs.otherOrdinary), qualified = pos(inputs.qualifiedIncome), ss = pos(inputs.socialSecurity);
  const exempt = pos(inputs.taxExemptInterest), adjustments = pos(inputs.adjustments), itemized = pos(inputs.itemized);
  // the student loan interest deduction (Schedule 1 line 21) comes off AGI but not off the income Social Security is tested
  // on: the Social Security Benefits Worksheet adds up Schedule 1 lines 11 to 20, 23 and 25 only (Pub. 915 (2025) Worksheet 1
  // line 7; "don't reduce your other income by ... interest on education loans"). Optional, 0 when absent.
  const loanInterest = pos(inputs.studentLoanInterest);
  const ages65plus = Math.min(2, Math.max(0, Math.round(Number(inputs.ages65plus) || 0))), blind = Math.min(2, Math.max(0, Math.round(Number(inputs.blind) || 0)));
  const capitalLoss = Math.min(0, Number(inputs.capitalLoss) || 0), charitableCash = pos(inputs.charitableCash);
  const ordinary = wages + otherOrdinary;
  const otherIncome = ordinary + qualified + capitalLoss - adjustments;
  const taxableSS = taxableSocialSecurity(ss, otherIncome, exempt, status, params);
  const gross = ordinary + qualified + ss;
  const agi = ordinary + qualified + capitalLoss + taxableSS - adjustments - loanInterest;   // Form 1040 line 11; a capital loss can take it below zero
  const std = standardDeduction(status, params, { ages65plus, blind });
  // the senior deduction (2025-2028): 6,000 a person 65 or older, each person's amount cut by 6% of the income over the threshold; married people only on a joint return
  let senior = 0;
  if (params.seniorDeduction && ages65plus > 0 && status !== "married_separate") {
    const sd = params.seniorDeduction;
    const th = sd.phaseOutThreshold[status] ?? sd.phaseOutThreshold.single;
    senior = Math.max(0, sd.perPerson - Math.max(0, agi - th) * sd.phaseOutRate) * ages65plus;
  }
  // from 2026: itemized deductions lose 2/37 of the smaller of themselves and the income over the 37% bracket's start (IRC §68)
  let itemizedLimit = 0;
  if (params.itemizedLimit && itemized > 0) {
    const [num, den] = params.itemizedLimit.fraction ?? [2, 37];
    const top = bracketsFor(status, params).at(-1).from;
    itemizedLimit = (num / den) * Math.min(itemized, Math.max(0, agi - senior - top));
  }
  const itemizedAfter = itemized - itemizedLimit;
  // from 2026: people who take the standard deduction also deduct cash gifts to charity, up to 1,000 (2,000 joint) (IRC §170(p))
  const charityCap = params.charity?.nonItemizerCap?.[status] ?? params.charity?.nonItemizerCap?.single ?? 0;
  const nonItemizerCharity = Math.min(charitableCash, charityCap);
  // a married person filing separately whose spouse itemizes must itemize too (IRC 63(c)(6)(A)): `forceItemize`
  const useItemized = inputs.forceItemize === true || itemizedAfter > std + nonItemizerCharity;
  const deduction = (useItemized ? itemizedAfter : std + nonItemizerCharity) + senior;
  // the 20% business deduction comes after AGI (Form 1040 line 13), at most 20% of taxable income before it less the net
  // capital gain, which counts qualified dividends (IRC 199A(a), 1(h)(11)); the active-business minimum (199A(i)) overrides that limit
  const beforeQbi = Math.max(0, agi - deduction);
  const qbi = Math.max(Math.min(pos(inputs.qbiDeduction), 0.2 * Math.max(0, beforeQbi - Math.min(qualified, beforeQbi))), pos(inputs.qbiMinimum));
  const taxableIncome = Math.max(0, beforeQbi - qbi);
  const qualifiedTaxable = Math.min(qualified, taxableIncome);
  const ordinaryTaxable = taxableIncome - qualifiedTaxable;
  const ord = taxOnOrdinary(ordinaryTaxable, status, params);
  const qual = taxOnQualified(ordinaryTaxable, qualifiedTaxable, status, params);
  // the gains worksheet's last line: never more than the regular tax on all of taxable income
  const incomeTax = qualifiedTaxable > 0 ? Math.min(ord.tax + qual.tax, taxOnOrdinary(taxableIncome, status, params).tax) : ord.tax;
  const qualifiedTax = incomeTax - ord.tax;
  // the child and dependent care credit comes first: it is limited to the tax (Form 2441 line 11 and its Credit Limit
  // Worksheet: Form 1040 line 18, the tax before the extra taxes), nothing of it is refunded (21 has no refundable part
  // after 2021) and nothing carries forward. The child tax credit's own limit then counts it (Schedule 8812 Credit Limit
  // Worksheet A: line 18 less Schedule 3 lines 1 to 6, the care credit being line 2), so a care credit can turn some of the
  // child credit into its refundable part.
  // the alternative minimum tax, only when asked for (`inputs.amt`): the part of the tax worked out the other way that is
  // over the regular tax (Form 6251 line 11), added before the credits (Form 1040 line 17; line 18 = 16 + 17), so the care
  // credit and the child tax credit are limited by the two together (Form 2441's and Schedule 8812's credit limit
  // worksheets start from line 18; IRC 26(a))
  const minimumTax = inputs.amt && inputs.amt.table ? minimumTaxOn({ filingStatus: status, agi, deduction: { amount: deduction, standard: std, itemizedLimit, senior, used: useItemized ? "itemized" : "standard", qbi }, income: { qualified }, ordinaryTaxable, incomeTax }, inputs.amt.table, { salt: inputs.amt.salt, preference: inputs.amt.preference }, params) : null;
  const taxBeforeCredits = minimumTax ? incomeTax + minimumTax.amt : incomeTax;
  const care = careCredit(inputs.care, agi, status, params);
  const careCreditAmount = care ? Math.min(care.tentative, taxBeforeCredits) : 0;
  const taxAfterCare = taxBeforeCredits - careCreditAmount;
  // credits: child tax credit, phased out $50 per $1,000 (or part) of income over the threshold; the refundable part needs earned income
  let childTaxCredit = 0, refundable = 0;
  const kids = Math.max(0, Math.round(Number(inputs.dependentsUnder17) || 0)), others = Math.max(0, Math.round(Number(inputs.otherDependents) || 0));
  if (kids + others > 0) {
    const full = kids * (params.childTaxCredit ?? 2000) + others * 500;
    const th = params.childTaxCreditPhaseOut?.[status] ?? 200000;
    const reduced = Math.max(0, full - Math.ceil(Math.max(0, agi - th) / 1000) * 50);
    childTaxCredit = Math.min(reduced, taxAfterCare);
    // earned income (IRC 32(c)(2)(A), Schedule 8812's Earned Income Worksheet): wages + self-employment earnings, a loss included
    const earned = Math.max(0, wages + (Number(inputs.selfEmployment) || 0));
    refundable = Math.min(reduced - childTaxCredit, kids * (params.additionalChildTaxCredit ?? 1700), 0.15 * Math.max(0, earned - 2500));
  }
  // the extra taxes: net investment income tax and the additional Medicare tax on wages
  const investment = inputs.investmentIncome === undefined || inputs.investmentIncome === null ? qualified : pos(inputs.investmentIncome);
  const niitTh = params.niitThreshold?.[status] ?? 200000;
  const niit = 0.038 * Math.min(investment, Math.max(0, agi - niitTh));
  const medTh = params.additionalMedicareThreshold?.[status] ?? 200000;
  // the 0.9% additional Medicare tax is on Medicare wages, which include 401(k) deferrals (IRC 3101(b)(2), 3121(v)(1)(A))
  const medicareWages = inputs.medicareWages === undefined || inputs.medicareWages === null ? wages : pos(inputs.medicareWages);
  const additionalMedicare = 0.009 * Math.max(0, medicareWages - medTh);
  const totalTax = Math.max(0, taxAfterCare - childTaxCredit) + niit + additionalMedicare - refundable;
  const withheld = pos(inputs.withheld), paid = pos(inputs.paid);
  const out = {
    year: params.year ?? null, filingStatus: status,
    income: { wages, ordinary, qualified, capitalLoss, socialSecurity: ss, taxableSocialSecurity: taxableSS, taxExemptInterest: exempt, gross },
    // the student loan interest deduction is in `adjustments`; named on its own only when there is some, so a result without
    // it keeps the shape it had before the input existed
    agi, adjustments: adjustments + loanInterest, ...(loanInterest > 0 ? { studentLoanInterest: loanInterest } : {}),
    deduction: { standard: std, itemized: itemizedAfter, itemizedBeforeLimit: itemized, itemizedLimit, charity: useItemized ? 0 : nonItemizerCharity, used: useItemized ? "itemized" : "standard", senior, amount: deduction, qbi },
    taxableIncome, ordinaryTaxable, qualifiedTaxable,
    ordinaryTax: ord.tax, qualifiedTax, incomeTax, layers: ord.layers, qualifiedLayers: qual.layers,
    credits: { childTaxCredit, refundable, careCredit: careCreditAmount, care: care ? { ...care, credit: careCreditAmount } : null },
    niit, additionalMedicare, totalTax: money(totalTax),
    effectiveRate: gross > 0 ? totalTax / gross : 0,
    bracketRate: ord.bracketRate, roomInBracket: ord.roomInBracket, nextRate: ord.nextRate,
    withheld, paid, balance: money(totalTax - withheld - paid),
  };
  if (minimumTax) out.minimumTax = minimumTax;   // only when asked for: a result without it keeps the shape it had
  return out;
}

/**
 * minimumTaxOn(r, A, { preference, salt }, params) -> the alternative minimum tax (Form 6251) on a return worked by
 * federalTax (`r`: its filingStatus, agi, deduction, income.qualified, ordinaryTaxable, incomeTax), with `A` the year's
 * figures ({ exemption, phaseOutStart, phaseOutRate, rate28From }, by filing status). Moved here from Equity compensation
 * (its amt() now calls minimumTax below), so the Federal estimate and Equity compensation work it one way.
 *   AMT income (line 4) = AGI less the deductions taken and the 20% business deduction (line 1b, which may be below zero),
 *     + the standard deduction (not allowed for the AMT, IRC 56(b)(1)(E); line 2a) or, itemizing, the state and local taxes
 *     deducted (56(b)(1)(A)(ii)) less the limit on itemized deductions, which does not apply to the AMT (56(b)(1)(F)),
 *     + the deduction for people 65 and over (line 1a: "treated as a personal exemption that is added back", Instructions for
 *     Form 6251, 2025 and the 2026 draft), + the incentive-option spread (56(b)(3); line 2i).
 *   Filing separately, past the point where the exemption is gone the phase-out rate times the excess is added, at most the
 *     exemption (IRC 55(d); the 2026 draft instructions, Line 4: over 640,200, 50% of the excess, at most 70,100).
 *   Exemption (line 5) = the full amount less `phaseOutRate` x (AMT income - the start), at least 0.
 *   Tentative (line 7) = 26% of the excess up to the 28% line, 28% above; qualified dividends and long-term gains keep
 *     their own rates (Part III, stacked on the regular ordinary taxable income), never more than the flat figure.
 *   AMT (line 11) = tentative - the regular income tax (line 10), at least 0.
 * -> { status, amti, exemptionFull, exemption, excess, line28, tentative, regular, amt, addBack, addBackKind ("standard" |
 *    "salt"), senior, preference, phaseOutStart, phaseOutRate }
 */
export function minimumTaxOn(r, A, { preference = 0, salt = 0 } = {}, params) {
  const status = A.exemption[r.filingStatus] !== undefined ? r.filingStatus : "single";
  const standard = r.deduction.used === "standard";
  const addBack = standard ? r.deduction.standard : (Number(salt) || 0) - (r.deduction.itemizedLimit ?? 0);
  const senior = Number(r.deduction.senior) || 0;
  const pref = Number(preference) || 0;
  let amti = r.agi - r.deduction.amount - (r.deduction.qbi ?? 0) + addBack + senior + pref;   // line 4; below zero means none
  if (status === "married_separate") {
    const ex = A.exemption.married_separate, gone = A.phaseOutStart.married_separate + ex / A.phaseOutRate;
    if (amti > gone) amti += Math.min(A.phaseOutRate * (amti - gone), ex);
  }
  const exemptionFull = A.exemption[status];
  const exemption = Math.max(0, exemptionFull - A.phaseOutRate * Math.max(0, amti - A.phaseOutStart[status]));
  const excess = Math.max(0, amti - exemption);
  const line = status === "married_separate" ? A.rate28From.married_separate : A.rate28From.all;
  const flat = (x) => 0.26 * Math.min(x, line) + 0.28 * Math.max(0, x - line);
  const q = Math.min(r.income.qualified, excess);
  const tentative = q > 0 ? Math.min(flat(excess), flat(excess - q) + taxOnQualified(r.ordinaryTaxable, q, status, params).tax) : flat(excess);
  return { status, amti, exemptionFull, exemption, excess, line28: line, tentative, regular: r.incomeTax, amt: Math.max(0, tentative - r.incomeTax),
    addBack, addBackKind: standard ? "standard" : "salt", senior, preference: pref, phaseOutStart: A.phaseOutStart[status], phaseOutRate: A.phaseOutRate };
}

/**
 * minimumTax(inputs, params, A, { preference, salt }) -> minimumTaxOn's figures for the return `inputs` gives (worked on
 * the return without its own minimum tax: the regular tax is line 10). When `inputs.amt` is there (the Federal estimate's
 * own return), its spread is already part of the year and is added to `preference`, and its state and local taxes stand
 * in for a `salt` not given. Equity compensation's amt() is this.
 */
export function minimumTax(inputs, params, A, { preference = 0, salt } = {}) {
  const own = inputs?.amt ?? null;
  const r = federalTax(own ? { ...inputs, amt: undefined } : inputs, params);
  return minimumTaxOn(r, A, { preference: (Number(own?.preference) || 0) + (Number(preference) || 0), salt: salt ?? own?.salt ?? 0 }, params);
}

/** The amounts of `inputs` that add up across two separate returns (the others, such as ages and dependents, belong to one). */
export const SEPARATE_FIELDS = ["wages", "medicareWages", "otherOrdinary", "qualifiedIncome", "capitalLoss", "socialSecurity", "taxExemptInterest", "adjustments", "studentLoanInterest", "itemized", "charitableCash", "investmentIncome", "selfEmployment", "qbiDeduction", "qbiMinimum", "withheld", "paid"];

/**
 * Married filing separately is two returns (IRS Pub. 501: "you generally report only your own income, credits, and
 * deductions"), one per spouse, each on the separate schedule. `inputs.separate` holds each spouse's inputs ({ personId,
 * name, ...inputs }); the top-level amounts are their sums. A page that changes a top-level amount (say $1,000 more
 * income) has the difference land on one return: the spouse whose id is in `inputs.separateTo`, else the first. If one
 * spouse itemizes, the other must too (IRC 63(c)(6)(A)). The result is the two returns added up, with `separate` holding
 * each; the bracket figures (bracketRate, roomInBracket, nextRate, layers) are that one spouse's.
 */
function separateTax(inputs, params) {
  // two unmarried partners: each return is Single, and the married-only rules (63(c)(6)(A): itemize if the spouse does) do not apply
  const status = inputs.filingStatus === "single" && inputs.partners === true ? "single" : "married_separate";
  const parts = inputs.separate.map((x) => ({ ...x, filingStatus: status, separate: undefined, partners: undefined }));
  const target = Math.max(0, parts.findIndex((x) => x.personId != null && x.personId === inputs.separateTo));
  for (const k of SEPARATE_FIELDS) {
    if (inputs[k] === undefined || inputs[k] === null) continue;
    const delta = (Number(inputs[k]) || 0) - parts.reduce((s, x) => s + (Number(x[k]) || 0), 0);
    if (Math.abs(delta) > 1e-9) parts[target] = { ...parts[target], [k]: (Number(parts[target][k]) || 0) + delta };
  }
  let results = parts.map((x) => federalTax(x, params));
  if (status === "married_separate" && results.some((r) => r.deduction.used === "itemized") && results.some((r) => r.deduction.used !== "itemized"))
    results = parts.map((x, i) => results[i].deduction.used === "itemized" ? results[i] : federalTax({ ...x, forceItemize: true }, params));
  const sum = (f) => results.reduce((s, r) => s + (Number(f(r)) || 0), 0);
  const me = results[target];
  const gross = sum((r) => r.income.gross), totalTax = money(sum((r) => r.totalTax));
  // the alternative minimum tax: each return its own (each part's `amt`); the household's is the two added up, only when a
  // part asked for it, so a result without it keeps the shape it had
  const amtParts = results.some((r) => r.minimumTax) ? { minimumTax: { amt: sum((r) => r.minimumTax?.amt), tentative: sum((r) => r.minimumTax?.tentative), regular: sum((r) => r.incomeTax), amti: sum((r) => r.minimumTax?.amti), separate: true } } : {};
  return {
    year: params.year ?? null, filingStatus: status, ...(status === "single" ? { partners: true } : {}),
    income: Object.fromEntries(Object.keys(me.income).map((k) => [k, sum((r) => r.income[k])])),
    agi: sum((r) => r.agi), adjustments: sum((r) => r.adjustments), ...(results.some((r) => r.studentLoanInterest > 0) ? { studentLoanInterest: sum((r) => r.studentLoanInterest || 0) } : {}),
    deduction: { standard: sum((r) => r.deduction.standard), itemized: sum((r) => r.deduction.itemized), itemizedBeforeLimit: sum((r) => r.deduction.itemizedBeforeLimit), itemizedLimit: sum((r) => r.deduction.itemizedLimit), charity: sum((r) => r.deduction.charity), used: results.some((r) => r.deduction.used === "itemized") ? "itemized" : "standard", senior: sum((r) => r.deduction.senior), amount: sum((r) => r.deduction.amount), qbi: sum((r) => r.deduction.qbi) },
    taxableIncome: sum((r) => r.taxableIncome), ordinaryTaxable: sum((r) => r.ordinaryTaxable), qualifiedTaxable: sum((r) => r.qualifiedTaxable),
    ordinaryTax: sum((r) => r.ordinaryTax), qualifiedTax: sum((r) => r.qualifiedTax), incomeTax: sum((r) => r.incomeTax), layers: me.layers, qualifiedLayers: me.qualifiedLayers,
    credits: { childTaxCredit: sum((r) => r.credits.childTaxCredit), refundable: sum((r) => r.credits.refundable), careCredit: sum((r) => r.credits.careCredit), care: null },
    niit: sum((r) => r.niit), additionalMedicare: sum((r) => r.additionalMedicare), totalTax,
    effectiveRate: gross > 0 ? totalTax / gross : 0,
    bracketRate: me.bracketRate, roomInBracket: me.roomInBracket, nextRate: me.nextRate,
    withheld: sum((r) => r.withheld), paid: sum((r) => r.paid), balance: money(sum((r) => r.balance)),
    separate: results.map((r, i) => ({ ...r, personId: parts[i].personId ?? null, name: parts[i].name ?? null })), separateTo: parts[target].personId ?? null,
    ...amtParts,
  };
}

/** What the next `delta` dollars of ordinary income really cost, as a rate (the bracket, plus Social Security and gains bumped along, plus phase-outs). */
export function marginalRate(inputs, params, delta = 1000) {
  const a = federalTax(inputs, params).totalTax;
  const b = federalTax({ ...inputs, otherOrdinary: pos(inputs.otherOrdinary) + delta }, params).totalTax;
  return Math.max(0, (b - a) / delta);
}

/**
 * The least amount of AGI that is a whole number of every step of the care credit's applicable percentage for `status`
 * (4,000 on a joint return from 2026, else 2,000; 0 without the credit). A probe of the next dollar's cost this wide always
 * crosses the same number of steps: over 1,000, a step of 1 point (30 on one child's 3,000) lands in some 1,000s and not
 * others, so the next dollar would read 12 cents at one pay and 15 at the next.
 */
export function careStep(status, params) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  return (params?.careCredit?.phaseDowns ?? []).reduce((l, ph) => {
    const per = status === "married_joint" && ph.joint ? ph.joint.per : ph.per;
    return per > 0 ? (l ? l * per / gcd(l, per) : per) : l;
  }, 0);
}

/**
 * The largest x in [lo, hi] with f(x) <= 0, for f non-decreasing with f(lo) <= 0 < f(hi) (f may return Infinity
 * for "not allowed"). Secant steps inside the bracket, a bisection every third step so a stuck end cannot stall
 * it; stops when the bracket is under `tol` wide or f is within `ftol` of zero (either side).
 */
export function largestAtOrUnder(f, lo, flo, hi, fhi, tol = 1e-6, ftol = 1e-9) {
  for (let k = 0; k < 200 && hi - lo > tol; k++) {
    let x = Number.isFinite(fhi) && Number.isFinite(flo) && fhi !== flo ? lo - flo * (hi - lo) / (fhi - flo) : (lo + hi) / 2;
    if (!(x > lo && x < hi) || k % 3 === 2) x = (lo + hi) / 2;
    const fx = f(x);
    if (Math.abs(fx) <= ftol) return x;   // on the line, within the tolerance either side
    if (fx < 0) { lo = x; flo = fx; } else { hi = x; fhi = fx; }
  }
  return lo;
}

/**
 * The largest extra ordinary income (a Roth conversion, say) that keeps ORDINARY taxable income at or under `taxableTop` (a bracket's
 * top), to a fraction of a cent; 0 if already at or over. Qualified dividends and long-term gains are stacked on top of ordinary
 * income, so they do not use up the ordinary brackets (IRS Pub. 550, "Qualified dividends"; the Qualified Dividends and Capital Gain
 * Tax Worksheet): only taxable income less the qualified part counts here. Follow-up 2026-11-07 (5b R4): it counted all taxable
 * income, so $32,000 of dividends and gains left a retiree "no room" under the 10% rate.
 */
export function roomUnder(inputs, params, taxableTop) {
  const base = pos(inputs.otherOrdinary);
  const over = (c) => federalTax({ ...inputs, otherOrdinary: base + c }, params).ordinaryTaxable - taxableTop;
  const f0 = over(0);
  if (f0 >= 0) return 0;
  let lo = 0, flo = f0, hi = -f0, fhi = over(hi);
  while (fhi <= 0 && hi < 1e15) { lo = hi; flo = fhi; hi = hi * 2 + 1; fhi = over(hi); }   // deductions still unused: reach further
  if (fhi <= 0) return hi;
  return largestAtOrUnder(over, lo, flo, hi, fhi);
}

/** The taxable-income top of the bracket with `rate` for a status (Infinity for the top rate). */
export function bracketTop(rate, status, params) {
  const row = bracketsFor(status, params).find((b) => Math.abs(b.rate - rate) < 1e-9);
  return row ? row.to : Infinity;
}
