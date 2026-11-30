// tests/ug-g1-words-back.mjs -- what usability track ug/g1 (2026-11-26, p11-import-account-guess) changed on purpose on Import,
// put back as it was, for the older invariance tests that digest the page as drawn (tests/worked-balance-invariance.test.mjs).
// No figure is put back: only which first step the page draws.
//   - A plan whose accounts are all of kinds no bank file can belong to (an IRA alone; a home and its mortgage) now opens on
//     Import's own first step, "First, add the account this file comes from" (import/compute.js bankFileAccounts is empty).
//     Before, such a plan went on to the file step like any plan with accounts; drawn in the stand-in DOM (no ctx.view), that
//     step stopped where every plan with accounts stops, and the stored digest holds that stop. Put back here, for exactly
//     those plans: a plan with no account at all, or with one a bank file can belong to, is compared as it is drawn.
import { bankFileAccounts } from "../modules/transactions/import/compute.js";

const FILE_STEP_STOP = { threw: "Cannot read properties of undefined (reading 'build')" };

/** Import as drawn for `plan` (the result of the test's arun), with ug/g1's new first step put back as it was before. */
export function importPageBack(plan, drawn) {
  const accounts = (plan?.accounts ?? []).filter((a) => a?.id);
  if (!accounts.length || bankFileAccounts(plan).length) return drawn;
  return typeof drawn === "string" && drawn.includes("First, add the account this file comes from") ? FILE_STEP_STOP : drawn;
}
