// modules/retirement/contributions/lead.js -- pure, no DOM: what the page's first card says, from what the plan holds
// (usability review 2026-11-26, p7-contributions-ask: the page opened on a three-way question with a filled "Yes, it
// matches" button, never saying what the plan has). The view draws the hero from leadOf; no money figure is made here.
import { nameOf, NameIn, verbFor } from "../../../core/words.js";

/** Nothing goes in, said the same in every state that has accounts and no ask of its own. */
export const NOTHING_IN = "Nothing goes into retirement accounts in this plan";
/** The match in one sentence (state "ask"). */
export const MATCH_WORDS = "Many employers add money when you put some in, called a match: free money worth getting in full.";

/**
 * Which card an entry of Next best action's `ask` list gets on this page, as view.js draws them: "start" (a 401(k) on file
 * and the match known or a plan said), "noAccount", "newJob", "guessed" (a row that is our guess, short of the match) or
 * "generic" (a 401(k) on file and nothing going in: "does the job add money?"). `accounts`: the plan's accounts; `rows`: its
 * contributions. null when there is no ask.
 */
export function askKind(a, { accounts = [], rows = [] } = {}) {
  if (!a) return null;
  if (!a.noAccount && (a.kind === "known" || a.kind === "plan") && a.match && (a.accounts ?? []).some((id) => accounts.some((x) => x.id === id))) return "start";
  if (a.noAccount) return "noAccount";
  if (a.newJob) return "newJob";
  if (a.kind === "guessed" && rows.some((r) => r.id === a.rowId)) return "guessed";
  return "generic";
}

/**
 * The first card's state and words. In: whether there are rows (`hasRows`), what goes in a year (`totalYearly`, the page's
 * own figure), the number of rows that stay in the bank (`bankRows`), whether any retirement or investment account is on
 * file (`hasAccounts`), the first ask (or null), the plan's accounts (for the 401(k) names), its rows (`rows`) and the bank
 * line the view words (`bankLine`). -> { state, headline, sentence }; in "saving" both are null (the view keeps its money).
 * Order: bank rows, money going in, the ask, accounts on file, else nothing on file.
 */
export function leadOf({ totalYearly = 0, bankRows = 0, hasAccounts = false, ask = null, accounts = [], rows = [], bankLine = null } = {}) {
  const yearly = Number(totalYearly) || 0;
  if (bankRows > 0 && !(yearly > 0)) return { state: "bank", headline: NOTHING_IN, sentence: bankLine };
  if (yearly > 0) return { state: "saving", headline: null, sentence: null };
  const kind = askKind(ask, { accounts, rows });
  if (kind === "noAccount" && !hasAccounts) return { state: "noAccount", headline: "No retirement account in the plan yet", sentence: "One tap below adds your 401(k) to the plan. An IRA, Roth or HSA goes on Net worth." };
  if (kind === "generic") {
    const ids = ask.accounts ?? [];
    const several = ids.length > 1;
    const names = ids.map((id) => accounts.find((x) => x.id === id)?.name).filter(Boolean);
    const said = ask.saidPlan ? `You said ${nameOf(ask.name)} job has a retirement plan. ` : "";
    const which = several ? `${NameIn(ask.name)} ${verbFor(ask.name, "has", "have")} ${ids.length} 401(k)s${names.length ? ` (${names.join(", ")})` : ""}. ` : "";
    return { state: "ask", headline: `Nothing goes into ${nameOf(ask.name)} ${several ? "401(k)s" : "401(k)"} in this plan`, sentence: `${said}${which}${MATCH_WORDS}` };
  }
  if (kind) return { state: "answer", headline: NOTHING_IN, sentence: "What you put in each paycheck, and what an employer adds, grows your savings until you retire." };
  if (hasAccounts) return { state: "none", headline: NOTHING_IN, sentence: `Still putting money into an IRA, a Roth or another account? Add it below. If not, nothing is needed here.` };
  return { state: "empty", headline: "No retirement accounts in the plan yet", sentence: "First add your 401(k), IRA, Roth or HSA on Net worth, then say here what goes into each one." };
}
