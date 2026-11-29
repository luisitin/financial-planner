// modules/investments/holdings/first.js -- DOM only. The first step of every investment page that needs holdings, chosen by
// what is missing (usability review 2026-11-26, p6-empty-hops: a new phone tapped "Add holdings", then read "First add the
// account itself", then tapped again before the first box): no investment account -> straight to Net worth's add form for an
// investment; an account but no holdings -> the Holdings page, whose add form is open while the list is empty.
import { INVESTED_TYPES } from "./compute.js";

/** The one sentence every such page says under its purpose, with no investment account yet. */
export const FIRST_LINE = "Start with the account you invest in; then the funds inside it.";
/** The sentence once an investment account is in (c3 fix P14: the family, who have accounts, read "Start with the account"). */
export const NEXT_LINE = "Your accounts are in. Now the funds inside them.";

const hasInvested = (plan) => (plan?.accounts ?? []).some((a) => INVESTED_TYPES.includes(a.type));
/** firstAct(plan) -> { href, label }: the one filled button. */
export function firstAct(plan) {
  return hasInvested(plan) ? { href: "#/investments/holdings", label: "Type your first fund ›" } : { href: "#/balance/net-worth?add=investment", label: "Add an investment account ›" };
}
/** firstLine(plan) -> the sentence that goes with the button. */
export const firstLine = (plan) => (hasInvested(plan) ? NEXT_LINE : FIRST_LINE);

/** firstStep(ui, plan) -> [the sentence, the row with the one filled button], for a hero. */
export function firstStep(ui, plan) {
  const a = firstAct(plan);
  return [ui.h("p", {}, firstLine(plan)), ui.row(ui.h("a", { class: "btn", href: a.href }, a.label))];
}
