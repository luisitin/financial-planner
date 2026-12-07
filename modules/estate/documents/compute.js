// modules/estate/documents/compute.js -- PURE. The papers every adult should have (a will, powers of
// attorney for money and for health care, a living will, a HIPAA release), the ones that depend on the
// household (a guardian for children under 18, a trust), each one's status, and the reasons to look at
// a signed one again: it is old, or a child was born or someone joined the household after it was signed.
import { ageOn } from "../../../core/math/dates.js";
import { nameIn, NameOf, verbFor } from "../../../core/words.js";

/** The documents, who needs each, and what it does, in plain words. */
export const KINDS = {
  will:       { label: "Will", per: "adult", what: "Says who gets what you own and who carries it out (the executor). Without one, state law decides." },
  guardian:   { label: "Guardian for the children", per: "household", when: "minors", what: "Named in the will: who raises the children if both parents die. Without it a court chooses." },
  poaFinance: { label: "Financial power of attorney", per: "adult", what: "Lets someone you trust pay the bills and run your accounts if you cannot." },
  poaHealth:  { label: "Health care power of attorney", per: "adult", what: "Names who makes medical decisions for you if you cannot speak for yourself (a health care proxy)." },
  livingWill: { label: "Living will", per: "adult", what: "Your wishes about life support and end-of-life care (an advance directive)." },
  hipaa:      { label: "HIPAA release", per: "adult", what: "Lets doctors talk to the people you name about your health." },
  trust:      { label: "Living trust", per: "household", optional: true, what: "Passes what you own without probate (the court process) and privately. Worth it in some states, with property in more than one state, or for complicated families." },
  letter:     { label: "Letter of instruction", per: "household", optional: true, what: "Not a legal paper: where everything is, the accounts, the passwords plan, funeral wishes. It saves the family weeks." },
};
export const STATUS = { done: "Signed", started: "In progress", none: "Not yet" };
/** Look at signed documents again after this many years (the usual advice: every three to five). */
export const REVIEW_YEARS = 5;

/**
 * compute(plan, { today }) -> {
 *   items: [{ key (kind or kind:personId), kind, label, what, personId, personName, optional, status, updatedAt, where, notes, stale, reasons: [text], id (stored row) }],
 *   required, done, share, minors: [names], warnings
 * }
 */
export function compute(plan, params = {}) {
  const today = params.today ?? null;
  const people = plan.household?.people ?? [];
  const adults = people.filter((p) => p.role !== "dependent");
  const minors = people.filter((p) => p.role === "dependent" && (!p.birthDate || !today || ageOn(p.birthDate, today) < 18));
  const rows = plan.estate?.documents ?? [];
  const find = (kind, personId) => rows.find((r) => r.kind === kind && (r.personId ?? "") === (personId ?? "")) ?? null;
  const items = [];
  for (const [kind, k] of Object.entries(KINDS)) {
    if (k.when === "minors" && !minors.length) continue;
    const owners = k.per === "adult" ? (adults.length ? adults : [{ id: "", name: "You" }]) : [{ id: "", name: "" }];
    for (const o of owners) {
      const r = find(kind, o.id);
      const status = STATUS[r?.status] ? r.status : r?.done ? "done" : "none";
      const updatedAt = r?.updatedAt || "";
      const reasons = [];
      if (status === "done" && updatedAt && today) {
        const years = ageOn(updatedAt, today);
        if (years >= REVIEW_YEARS) reasons.push(`signed ${years} years ago`);
        // someone in the household was born after it was signed
        for (const p of people) if (p.birthDate && p.birthDate > updatedAt && (kind === "will" || kind === "guardian" || kind === "trust")) reasons.push(`${nameIn(p.name)} ${verbFor(p.name, "was", "were")} born after it was signed`);
      }
      items.push({ key: o.id ? `${kind}:${o.id}` : kind, kind, label: k.label, what: k.what, personId: o.id, personName: o.name, optional: !!k.optional, status, updatedAt, where: r?.where ?? "", notes: r?.notes ?? "", who: kind === "guardian" ? String(r?.who ?? "").trim() : "", stale: reasons.length > 0, reasons, id: r?.id ?? null });
    }
  }
  const required = items.filter((x) => !x.optional);
  const done = required.filter((x) => x.status === "done").length;
  const warnings = [];
  const g = items.find((x) => x.kind === "guardian");
  // a guardian chosen (the form's first answer, kept in notes) but not yet in a signed will: say so, never "No guardian is
  // named" just after the person typed one (attack on review N14)
  const chosen = g && g.status !== "done" ? g.who : "";   // the name typed in "Who would raise the children?", never old notes
  const kids = minors.map((m) => m.name).join(" and "), them = minors.length > 1 ? "them" : minors[0]?.name;
  if (minors.length && g?.status !== "done") warnings.push(chosen
    ? `You chose who would raise ${kids}. Until a signed will names them, a court would still choose who raises ${them} if both parents died.`
    : `No guardian is named for ${kids}. If both parents died, a court would choose who raises ${them}.`);
  return { items, required: required.length, done, share: required.length ? done / required.length : 0, minors: minors.map((m) => m.name), warnings };
}

/**
 * A paper's name as people say it (usability review 2026-11-26, p10-12: rows read "Will: You"). A paper each adult needs
 * reads "Your will" when one adult (or nobody yet) is on file, "Ruth's will" for each of a couple ("Your will" for an adult
 * left unnamed, "You" or "Me"); a household paper keeps its own name ("Guardian for the children"). Pure; words only.
 * @param {object} x an item of compute()
 * @param {boolean} single true when the plan has at most one adult (`adultCount(d) <= 1`)
 */
export function paperName(x, single) {
  if (KINDS[x?.kind]?.per !== "adult") return x?.label ?? "";
  const l = String(x.label ?? "");
  const lower = /^[A-Z][A-Z]/.test(l) ? l : l.charAt(0).toLowerCase() + l.slice(1);   // "HIPAA release" keeps its capitals
  return `${single ? "Your" : NameOf(x.personName)} ${lower}`;
}
/** The same name inside a sentence ("Mark your will signed"). */
export const paperNameIn = (x, single) => { const n = paperName(x, single); return n.startsWith("Your ") ? `y${n.slice(1)}` : n; };
/** How many adults the list is drawn for (one set of per-adult papers each; nobody on file counts as one). */
export const adultCount = (d) => (d?.items ?? []).filter((x) => x.kind === "will").length;
/**
 * The headings of the list, by whose papers they are: "Your papers" (one adult) or "For each of you" (a couple), "For the
 * household" (only what is the household's own: the guardian), "Worth having" (the optional ones). Each group keeps the
 * list's order; an empty group is left out. Pure.
 * @returns {[string, object[]][]}
 */
export function paperGroups(d) {
  const items = d?.items ?? [], single = adultCount(d) <= 1;
  return [
    [single ? "Your papers" : "For each of you", items.filter((x) => !x.optional && KINDS[x.kind]?.per === "adult")],
    ["For the household", items.filter((x) => !x.optional && KINDS[x.kind]?.per !== "adult")],
    ["Worth having", items.filter((x) => x.optional)],
  ].filter(([, list]) => list.length);
}

/**
 * The paper to start with, for the page's filled button (stress test MR-7: Needs attention's "Name a guardian" opened a
 * page with no button on its first screen). The guardian when there are children and none is named; otherwise the first
 * essential paper not signed, in the list's order; null when every essential is signed.
 * @param {{items: object[]}} d compute()'s result
 */
export function nextPaper(d) {
  const open = (d.items ?? []).filter((x) => !x.optional && x.status !== "done");
  const pick = open.find((x) => x.kind === "guardian") ?? open[0];
  if (!pick) return null;
  return { key: pick.key, kind: pick.kind, label: pick.kind === "guardian" ? (pick.who ? "Put the guardian in your will" : "Name a guardian in your will") : `Start here: ${pick.label}${pick.personName ? ` for ${nameIn(pick.personName)}` : ""}` };
}
