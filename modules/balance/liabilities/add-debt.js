// modules/balance/liabilities/add-debt.js -- pure. The short debt form's one write (d2 item 1, j2-F19, p4-cards-add-3pages):
// a loan or card added on Debts itself writes, in one store.update, exactly what Net worth's "Add something you owe" and then
// Debts' "rate and payments" form wrote before: the account, then its debts row, with our guesses marked the same way.
import { markGuess, saveField } from "../../../core/estimate/index.js";
import { escrowKept } from "../../overview/guesses/estimators/home.js";
import { unmarkOnAdd } from "../net-worth/one-figure.js";
import { ACCOUNT_TYPES } from "../net-worth/compute.js";

/** The kinds as chips, in the order a person meets them: the chip's words, the account type it saves, the name it gets when
 * none is typed. "Other" is Net worth's "Something else I owe". */
export const DEBT_CHIPS = [
  { type: "credit", label: "Credit card", name: "Credit card" },
  { type: "loan", label: "Car loan", name: "Car loan" },
  { type: "mortgage", label: "Mortgage", name: "Mortgage" },
  { type: "student_loan", label: "Student loan", name: "Student loan" },
  { type: "other_liability", label: "Other", name: "Loan" },
];
/** The account type a chip (or ?add=<x> in the address) stands for; anything else is a credit card. */
export const chipType = (x) => (DEBT_CHIPS.some((c) => c.type === x) ? x : x === "debt" || x === "card" ? "credit" : "credit");
/** The name a debt gets when the box is left empty: the kind's own ("Credit card"), then "Credit card 2", "Credit card 3". */
export function defaultName(plan, type) {
  const base = DEBT_CHIPS.find((c) => c.type === type)?.name ?? ACCOUNT_TYPES[type]?.label ?? "Loan";
  const taken = new Set((Array.isArray(plan?.accounts) ? plan.accounts : []).map((a) => String(a?.name ?? "").trim().toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  for (let i = 2; i < 100; i++) if (!taken.has(`${base} ${i}`.toLowerCase())) return `${base} ${i}`;
  return base;
}

/**
 * addDebt(draft, input, today) -> { account, debt } written into draft.
 *   input: { accountId, debtId, type, name, institution, ownerId, owed, rate, minPayment, creditLimit, guess: { balance, rate,
 *            minPayment }, held }
 *   guess.<f>: our estimate when that box was left empty over our gray figure (null when typed); `held`: escrowBefore(plan)
 *   read before the save, as the Debts form read it.
 * The account is as Net worth's add form saved it ({ id, name, type, institution, balance, asOf: today, ownerId, history: [] },
 * the balance our guess marked when it was ours, a kind kept as one figure listed item by item again); the debts row as the
 * Debts form saved it ({ id, accountId, rate, minPayment, extra: 0, termMonths: null, startDate: "", securedBy: "",
 * creditLimit }), each of rate and payment through saveField (marked our guess when it was ours), then escrowKept.
 */
export function addDebt(draft, input, today) {
  const g = input.guess ?? {};
  const balance = g.balance ? g.balance.value : Number(input.owed);
  draft.accounts = Array.isArray(draft.accounts) ? draft.accounts : [];
  const account = { id: input.accountId, name: input.name, type: input.type, institution: input.institution ?? "", balance, asOf: today, ownerId: input.ownerId ?? "", history: [] };
  draft.accounts.push(account);
  if (g.balance) markGuess(draft, `accounts[${account.id}].balance`, g.balance, today);
  unmarkOnAdd(draft, draft.accounts.at(-1));
  draft.debts = Array.isArray(draft.debts) ? draft.debts : [];
  const rate = g.rate ? g.rate.value : input.rate ?? 0, minPayment = g.minPayment ? g.minPayment.value : input.minPayment ?? 0;
  const debt = { id: input.debtId, accountId: account.id, rate, minPayment, extra: 0, termMonths: null, startDate: "", securedBy: "", creditLimit: input.type === "credit" ? input.creditLimit ?? null : null };
  draft.debts.push(debt);
  const row = draft.debts.at(-1);
  saveField(draft, `debts[${row.id}].rate`, { value: rate, guessed: !!g.rate }, g.rate ?? null, today);
  saveField(draft, `debts[${row.id}].minPayment`, { value: minPayment, guessed: !!g.minPayment }, g.minPayment ?? null, today);
  escrowKept(draft, input.held ?? {}, today);
  return { account, debt: row };
}
