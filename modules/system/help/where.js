// modules/system/help/where.js -- PURE. The one sentence that says where the plan is kept (p13-where-kept), used by Help (its
// first card and the question "Where is my plan kept?"), Backups (its intro) and Settings ("Your data", PC connection), so the
// three pages can never say three different things again.
//
// What is true (core/store.js, docs/PLAN.md "On a static host"):
// - opened from the web address with no computer connected (store.backend() "local"): the plan lives only in this browser on
//   this device; another browser or phone does not see it, and there are no earlier copies;
// - served by the owner's own computer, or connected to it in Settings (store.backend() "server"): the computer keeps the one
//   plan every device at home opens, and every change is also kept on this device as a working copy.
// A computer that runs the app on its own while this device is not connected keeps a different plan, not a second copy of
// this one, so the sentence never says it does. The Dashboard's own hero line (modules/overview/dashboard/view.js PRIVACY)
// says the same thing in its own words.

/** No computer connected: the plan is on this device only. Five words: Settings' empty first view is at its allowed count. */
export const WHERE_HERE = "This device keeps your plan.";
/** Connected to the owner's computer: the computer keeps the plan, this device a working copy. */
export const WHERE_PC = "Your own computer keeps your plan; this device keeps a copy.";

/** whereKept(pc) -> the sentence for this device: `pc` true while the owner's computer keeps the plan (store.backend() "server"). */
export const whereKept = (pc) => (pc ? WHERE_PC : WHERE_HERE);

/** Help's answer to "Where is my plan kept?": the sentence first, then only what follows from it. */
export const whereAnswer = (pc) => (pc
  ? `${WHERE_PC} Phones and laptops at home open that same plan through your computer. Nothing is sent to a company; there is no account to sign up for.`
  : `${WHERE_HERE} It is kept in this browser only, so another browser or phone does not see it. Nothing is sent to a company and there is no account to sign up for. Settings has a "Download a copy" button if you want a copy somewhere else.`);
