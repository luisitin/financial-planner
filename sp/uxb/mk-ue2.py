import json, re
SP = "$SP"
J = "/root/.claude/projects/-home-user-financial-planner/2234e302-4c80-5956-aeae-fba4dcd3dfbc/subagents/workflows/wf_3ceadbe6-fa8/journal.jsonl"
a = json.load(open(SP + "/uxb/ue-args.json"))
ids, pre = {}, {}
for l in open(J):
    try: d = json.loads(l)
    except Exception: continue
    if d.get("type") == "started": ids[d["agentId"]] = d.get("label")
    if d.get("type") == "result" and ids.get(d["agentId"], "").startswith("build:"): pre[ids[d["agentId"]]] = d["result"]
assert sorted(pre) == ["build:e1", "build:e2", "build:e3"], sorted(pre)
a["pre"] = pre
a["base"] = "6a1ff21"
a["note"] = "NOTE FROM THE LEAD (2026-11-30): this track was first built on 521adb8. Since then another track landed (the way on: the quiet row at the foot of a page now leads to the next page of its topic; a helper tests/ud-d1-words-back.mjs puts its changed words back for stored digests), and the lead moved this worktree's commits onto the new tip 6a1ff21, so their ids differ from those in build.md: the worktree's own log (git log --oneline 6a1ff21..HEAD) is the truth. The base copy for before-and-after pictures is now at 6a1ff21 too. Where build.md or a test says 521adb8, it means the old base; a stored digest made from 521adb8 stays valid unless a test says otherwise. The lead ran the wide test list in this worktree after the move: one failure is known and is NOT yours to fix or to count: tests/ud-d3-invariance.test.mjs (\"the words did change somewhere\") fails only because it compares with the folder ../../base, which here is a newer base than that test expects; in the real checkout it skips. Every other failure in that list is real."
more = {
 "e2": [
  "items (6) Forecast (p2-forecast-first-view, p2-forecast-pay-twice, p2-forecast-chart-labels, and the proof that p2-forecast-alarm-on-nothing still holds: run tests/uc-c3-empty-pages.test.mjs), (7) p2-income-statement-first-view and (8) p2-budget-first-view without a bank file and p2-budget-over-wording",
  "items (9) one meaning of 'bills' on Subscriptions, Irregular expenses (sinking-funds) and Budget's words (Bills itself is done), (10) the small ones not yet done: p2-recurring-fold-length, the typing-first empty state on the pages other than Bills, p2-subscriptions-polish, p2-sinking-add-handoff, p2-shared-costs-title, p2-fold-labels-and-statuses, and (11) removals with Undo on your pages ('Not a bill' on Bills, the remove on Sharing costs, and any other of yours that still asks through a pop-up). Then the looks the first run skipped on the pages it built: one pass at the Largest text size and one with amounts hidden over Bills, Budget, Paycheck, Where the money goes and Budget (50/30/20), repairing what they show",
 ],
 "e3": [
  "items (3) p3-assets-kind-default and p3-assets-form-long on What you own, (4) the rest of p3-months-disagree (Cash on hand's own line about money set aside for goals, in the words Net worth now uses), (5) p3-liq-first-view, and (10) removals with Undo on Accounts, What you own and the rental page (Net worth is done)",
  "items (6) p3-purchase-empty-wrong on Buying a home and Renovation, (7) p3-home-year-cost-silent and p3-home-ahead-unlabelled on Your home, (8) j2-F28 in modules/goals/house, (9) j2-F29 the life insurance first view, and (11) the words items (p3-realestate-word, p3-proj-precision, p3-todays-dollars-two-meanings). Last: the first run's log says three stored-digest tests fail because Net worth's layout changed on purpose. Do not rewrite a stored digest wholesale. Read how batch ud handled the same thing (tests/ud-d3-words-back.mjs and the commit f20b979 on the base), then make those tests pass in the same spirit: read the changed words back where that is enough, and where the page's layout itself changed leave only that page's drawn text out of the comparison while keeping every figure the page works out in it, and prove in build.md that no figure moved (the compute outputs' digests against the base copy, plan by plan)",
 ],
}
for t in a["tracks"]:
    if t["key"] in more: t["more"] = more[t["key"]]
json.dump(a, open(SP + "/uxb/ue2-args.json", "w"))
b = json.load(open(SP + "/uxb/ue-args.json")); b["base"] = "6a1ff21"; json.dump(b, open(SP + "/uxb/ue-args.json", "w"))
s = open(SP + "/uxb/ux-fix-batch-ue.js").read().split("\n")
assert s[11].startswith("const A = ")
s[11] = "const A = " + json.dumps(a, ensure_ascii=False)
s = "\n".join(s)
old1 = "  t => call(buildPrompt(t), { label: `build:${t.key}`, phase: 'Build', schema: BUILD_SCHEMA, ...BM(t) }),\n"
new1 = """  async t => {
    let b = await call(buildPrompt(t), { label: `build:${t.key}`, phase: 'Build', schema: BUILD_SCHEMA, ...BM(t) })
    if (!b) return null
    const rounds = Array.isArray(t.more) ? t.more : []
    for (let i = 0; i < rounds.length; i++) {
      const r = await call(roundPrompt(t, rounds[i]), { label: `build${i + 2}:${t.key}`, phase: 'Build', schema: BUILD_SCHEMA, ...BM(t) })
      if (!r) { log(`build${i + 2}:${t.key} returned nothing: the track stops here and waits for a resume`); return null }
      b = { ...r, summary: `${b.summary}\\n\\nNEXT ROUND\\n${r.summary}` }
    }
    return b
  },
"""
assert old1 in s; s = s.replace(old1, new1)
old2 = "    const findings = crits.filter(Boolean).flatMap(c => c.findings)\n"
new2 = "    if (crits.some(c => !c)) { log(`a critic of ${t.key} returned nothing: the track stops here and waits for a resume`); return null }\n    const findings = crits.flatMap(c => c.findings)\n"
assert old2 in s; s = s.replace(old2, new2)
old3 = "const criticPrompt = (t, kind) => `${COMMON}"
new3 = """const roundPrompt = (t, round) => `${buildPrompt(t)}
THIS RUN: an earlier run of you built part of this track and ran out of room. Its commits are in the worktree and its log is ${dir(t)}/build.md; each item's plan is in ${dir(t)}/design.md and its before picture in ${dir(t)}/shots/. Build ONLY these now, in this order, and nothing else: ${round}. Stop when they are done: another run takes whatever is left of the track. Do not redo or restyle what is already committed. Keep build.md, design.md and design-log.md as one growing record: add to them, never rewrite what is there. Spend your room carefully so it does not run out again: read the plan for each item and the files it names, not every file of every page; one before and one after picture per item, plus one 320 px dark look per page; commit after each item and write its lines in build.md before you start the next. At the end run the tests named above for everything this run changed, plus this wide list, and repair what your own changes broke: node --test --test-concurrency=3 tests/*invariance*.test.mjs modules/overview/guide/module.test.mjs modules/ai/glossary/module.test.mjs and the module.test.mjs beside every modules/*/*/invariance*.json. Return the structured result with commits = every commit in the worktree above ${BASE}, oldest first, and a summary of what this run built.`
const criticPrompt = (t, kind) => `${COMMON}"""
assert old3 in s; s = s.replace(old3, new3, 1)
s = s.replace("name: 'ux-fix-batch-ue'", "name: 'ux-fix-batch-ue2'")
old4 = "Scratch space (never write scratch files into the repo): SP=${SP}."
assert s.count(old4) == 1; s = s.replace(old4, "${A.note || ''}\n" + old4)
open(SP + "/uxb/ux-fix-batch-ue2.js", "w").write(s)
print("written", len(s))
