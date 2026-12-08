// modules/overview/pages/compute.js -- PURE. The All-pages browser has no plan math; it
// only reads which pages carry notes so the list can flag them.
export function compute(plan) {
  return { noted: new Set(Object.keys(plan.pageNotes ?? {})) };
}

/**
 * topicRows(pages, groups, selfKey, isReady) -> [{ id, icon, title, count, ready, like }], one per topic that has at least one
 * of the offered `pages` (the caller's list: switched on and shown), in `groups` order (core/groups.js GROUPS).
 * `count`: the topic's own pages (a page another topic lists first through `also` is counted in its own topic only, as Help
 * and the menu count it: "Debt 8 pages"); `ready`: how many of them `isReady` says are ready; `like`: the first three titles
 * in the order the topic's own screen lists them (`also` pages that are offered and ready first, then by manifest order),
 * leaving out `selfKey` (All pages itself). The two-level All pages (vc-c2): the topics first, then one topic per screen.
 */
export function topicRows(pages, groups, selfKey = "overview/pages", isReady = () => true) {
  const list = pages ?? [];
  const keyOf = (m) => `${m.group}/${m.id}`;
  const out = [];
  for (const g of groups ?? []) {
    const own = list.filter((m) => m.group === g.id).sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
    if (!own.length) continue;
    const also = (g.also ?? []).map((k) => list.find((m) => keyOf(m) === k)).filter((m) => m && m.group !== g.id && isReady(m));
    out.push({
      id: g.id, icon: g.icon, title: g.title, count: own.length, ready: own.filter((m) => isReady(m)).length,
      like: [...also, ...own].filter((m) => keyOf(m) !== selfKey).slice(0, 3).map((m) => m.title),
    });
  }
  return out;
}

/** "A", "A and B", "A, B and C": the topic row's list of titles. A title that ends in "?" or "!" goes last, so no comma
 *  follows its mark ("Retirement contributions, Social Security and Will the money last?"). */
export const andList = (list) => {
  const marked = (x) => /[?!]$/.test(x);
  const xs = [...list.filter((x) => !marked(x)), ...list.filter(marked)];
  return xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
};
