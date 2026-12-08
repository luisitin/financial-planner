// tests/vb-b3-timeline.test.mjs -- usability batch vb, track b3 (review finding p1-timeline-length): the Life timeline shows
// its first six years that have a moment (and any later year with a warning), the rest one tap away as "N more years"
// (rest(), docs/OPTIONAL.md R19); one filled button on every first view; the empty plan's first card is a headline and one
// short sentence, the long one in "How this is worked out". Invented households only (qa/fixtures).
import { test } from "node:test";
import assert from "node:assert/strict";
import { familyPlan } from "../qa/fixtures/family-plan.mjs";
import { renterDebtPlan } from "../qa/fixtures/renter-debt-plan.mjs";
import { retiredCouplePlan } from "../qa/fixtures/retired-couple-plan.mjs";
import { renderPage, textOf } from "../qa/fixtures/fake-dom.mjs";
import { migrate, emptyPlan } from "../core/schema/migrate.js";
import { openAll } from "../core/ui/more.js";
import { compute } from "../modules/overview/timeline/compute.js";

const T = "2026-11-26";
const VIEW = new URL("../modules/overview/timeline/view.js", import.meta.url);
const classes = (e) => String(e.getAttribute?.("class") ?? "").split(/\s+/);
const filled = (root) => root.all().filter((e) => (e.tagName === "BUTTON" || (e.tagName === "A" && classes(e).includes("btn"))) && !e.disabled
  && !["secondary", "danger", "link", "chip", "ghost"].some((c) => classes(e).includes(c)));
const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;
const yearsIn = (ul) => ul ? ul.children.filter((li) => classes(li).includes("tl-year")) : [];
const lists = (root) => {
  const sec = root.all().find((e) => e.tagName === "SECTION" && textOf(e).startsWith("Year by year"));
  const part = sec.all().find((e) => e.tagName === "DETAILS");
  const shown = sec.all().find((e) => e.tagName === "UL" && classes(e).includes("tl") && !part?.all().includes(e));
  return { sec, part, shown, hidden: part?.all().find((e) => e.tagName === "UL" && classes(e).includes("tl")) ?? null };
};
const chip = (root, label) => root.all().find((e) => e.tagName === "BUTTON" && classes(e).includes("chip") && textOf(e).startsWith(label));

// the chip picked is a module-level memory: put "Everything" back before each drawing
async function draw(plan) {
  const r = await renderPage(VIEW, plan, T);
  chip(r.root, "Everything")?.click();
  return r;
}

test("one filled button on every first view: 'See your plan ›' under the tiles, 'Add the people in your household ›' on an empty plan", async () => {
  for (const make of [familyPlan, renterDebtPlan, retiredCouplePlan]) {
    const { root } = await draw(make(T));
    const f = filled(root);
    assert.equal(f.length, 1, make.name);
    assert.equal(textOf(f[0]), "See your plan ›");
    assert.equal(f[0].getAttribute("href"), "#/overview/plan");
    // in the hero, after its tiles; none inside a part
    const hero = root.all().find((e) => classes(e).includes("hero"));
    assert.ok(hero.all().includes(f[0]));
    assert.ok(!root.querySelectorAll("details").some((d) => d.all().includes(f[0])));
  }
  const { root } = await draw(emptyPlan());
  const f = filled(root);
  assert.equal(f.length, 1);
  assert.equal(textOf(f[0]), "Add the people in your household ›");
  assert.equal(f[0].getAttribute("href"), "#/household/people");
});

test("the empty plan: a headline that says what to do first, at most 25 words under it, the old sentence whole in 'How this is worked out'", async () => {
  const { root } = await draw(emptyPlan());
  const hero = root.all().find((e) => classes(e).includes("hero"));
  assert.equal(textOf(hero.all().find((e) => e.tagName === "H1")), "Your timeline starts with your household");
  const lede = textOf(hero.all().find((e) => classes(e).includes("lede")));
  assert.equal(lede, "Add each person with a birth date, and this page lays out the years that change your money.");
  assert.ok(words(textOf(hero)) - words("Your timeline starts with your household") <= 25);
  const how = root.querySelectorAll("details").find((d) => d.dataset?.part === "how" || d.getAttribute("data-part") === "how");
  assert.ok(how, "the 'how' part");
  assert.match(textOf(how), /^How this is worked out/);
  assert.match(textOf(how), /Every moment from today to the end of the plan that changes your money: retiring, Social Security, Medicare, the last mortgage payment, a child growing up, the year the savings could carry you\. It starts from the people in your household and their birthdays\./);
  assert.ok(!hero.all().includes(how));
});

test("the family: six years and any later year with a warning shown, the rest in 'N more years'; nothing lost under Everything or Money", async () => {
  const plan = familyPlan(T);
  const d = compute(migrate(structuredClone(plan)), { today: T });
  const r = await draw(plan);
  for (const label of ["Everything", "Money"]) {
    chip(r.root, label).click();
    const topic = label === "Everything" ? "all" : "money";
    const want = d.years.filter((y) => y.events.some((e) => topic === "all" || e.topic === topic || e.kind === "now"));
    const { shown, part, hidden } = lists(r.root);
    assert.ok(part, `${label}: a part`);
    const n = yearsIn(shown).length, m = yearsIn(hidden).length;
    assert.ok(n >= 6 && m >= 3, `${label}: ${n} shown, ${m} hidden`);
    assert.equal(n + m, want.length, `${label}: shown + hidden = years with a moment`);
    assert.equal(textOf(part.children[0]).replace(/\s*›$/, ""), `${m} more year${m === 1 ? "" : "s"}`);
    // the years in order, each once
    const got = [...yearsIn(shown), ...yearsIn(hidden)].map((li) => Number(textOf(li).slice(0, 4))).sort((a, b) => a - b);
    assert.deepEqual(got, want.map((y) => y.year));
  }
  // the chip changes the lists
  chip(r.root, "Everything").click();
  const all = yearsIn(lists(r.root).hidden).length;
  chip(r.root, "Money").click();
  assert.notEqual(yearsIn(lists(r.root).hidden).length, all);
  chip(r.root, "Everything").click();
});

test("R19: a year with a warning or a 'bad' card stays among the years shown, in its place", async () => {
  const plan = familyPlan(T);
  const d = compute(migrate(structuredClone(plan)), { today: T });
  const warned = d.years.filter((y) => y.events.some((e) => e.tone === "warn" || e.tone === "bad")).map((y) => y.year);
  assert.ok(warned.length);
  const r = await draw(plan);
  const shown = yearsIn(lists(r.root).shown).map((li) => Number(textOf(li).slice(0, 4)));
  for (const y of warned) assert.ok(shown.includes(y), `${y} shown`);
  assert.deepEqual(shown, [...shown].sort((a, b) => a - b));
  const late = warned.find((y) => !d.years.filter((x) => x.events.length).slice(0, 6).some((x) => x.year === y));
  assert.ok(late, "the family has a warned year after its sixth");
});

test("every moment's title is in the page's text once the part is open, for each household", async () => {
  for (const make of [familyPlan, renterDebtPlan, retiredCouplePlan]) {
    const plan = make(T);
    const d = compute(migrate(structuredClone(plan)), { today: T });
    const { root } = await draw(plan);
    openAll(root);
    const t = textOf(root);
    for (const y of d.years) for (const e of y.events) assert.ok(t.includes(e.title), `${make.name}: ${e.title}`);
  }
});

test("a short list folds nothing: the retired couple's four years all shown, no part", async () => {
  const { root } = await draw(retiredCouplePlan(T));
  const { shown, part } = lists(root);
  assert.equal(part, undefined);
  assert.equal(yearsIn(shown).length, 4);
});

test("across the cut: every 'N quiet years' line is true (no year with a moment in between) and 'retirement begins' is drawn once", async () => {
  for (const make of [familyPlan, renterDebtPlan]) {
    const plan = make(T);
    const d = compute(migrate(structuredClone(plan)), { today: T });
    const { root } = await draw(plan);
    for (const label of ["Everything", "Money"]) {
      chip(root, label)?.click();
      const topic = label === "Everything" ? "all" : "money";
      const busy = new Set(d.years.filter((y) => y.events.some((e) => topic === "all" || e.topic === topic || e.kind === "now")).map((y) => y.year));
      const { shown, hidden } = lists(root);
      for (const ul of [shown, hidden].filter(Boolean)) {
        const kids = ul.children;
        kids.forEach((li, j) => {
          if (!classes(li).includes("tl-gap")) return;
          const n = Number(textOf(li).match(/^(\d+) quiet year/)[1]);
          const next = kids.slice(j + 1).find((x) => classes(x).includes("tl-year"));
          const y = Number(textOf(next).slice(0, 4));
          for (let q = y - n; q < y; q++) assert.ok(!busy.has(q), `${make.name} ${label}: ${q} is not quiet`);
          assert.ok(busy.has(y - n - 1), `${make.name} ${label}: the year before the gap has a moment`);
        });
      }
      const bands = [shown, hidden].filter(Boolean).flatMap((ul) => ul.children.filter((li) => classes(li).includes("tl-era")));
      assert.ok(bands.length <= 1, `${make.name} ${label}: ${bands.length} bands`);
    }
    chip(root, "Everything").click();
  }
});
