export const meta = {
  name: 'ux-fix-batch',
  description: 'Usability fix batch: each track is built in its own worktree, judged by a person-on-a-phone critic and a regression guard, fixed, and re-checked before the lead lands it',
  phases: [
    { title: 'Build', detail: 'reproduce each item on the old app, a short plan, then the change, tests and before/after screens' },
    { title: 'Critique', detail: 'two independent critics: a person on a phone (is it plainly better?) and a guard (did anything else move?)' },
    { title: 'Fix', detail: 'fix confirmed findings' },
    { title: 'Recheck', detail: 'a skeptic re-checks every finding and hunts regressions', model: 'sonnet' },
  ],
}

const SP = '$SP'
const REPO = '$REPO'
const BATCH = args?.batch
const BASE = args?.base
const BASEAPP = args?.baseApp
const TRACKS = args?.tracks
if (!BATCH || !BASE || !BASEAPP || !Array.isArray(TRACKS) || !TRACKS.length) throw new Error('pass args: { batch, base, baseApp, tracks: [{ key, ports, design, files, what }], keep? }')
const KEEP = args?.keep ?? ''
const RESUME = args?.resume ?? {}
const resumeNote = k => RESUME[k] ? `\n${RESUME[k]}` : ''
const PRE = args?.pre ?? {}
const BM = t => { const m = t.model || args?.buildModel; return m ? { model: m } : {} }
const CM = () => (args?.criticModel ? { model: args.criticModel } : {})
const call = (p, o) => (Object.prototype.hasOwnProperty.call(PRE, o.label) ? Promise.resolve(PRE[o.label]) : agent(p, o))
const dir = t => `${SP}/uxb/${BATCH}/${t.key}`
const wt = t => `${dir(t)}/wt`

const COMMON = `
You work on the personal financial planner in ${REPO} (shared branch claude/creative-build-b531q0). You act for the builder "claude-b", who is also doing the designer's work at the owner's request.
The owner is a layperson who uses the app on a 390 px phone. Their words, verbatim: (2026-11-26) "Get aggressive with UI/UX review and usability. Make it BETTER do not stop" ; "It should feel easy for a layman to open the app and go through it." ; "be aggressive with OPTIONALITY ... Default to less is more and allow more complexity or toggles. We want subtle optional complexity" ; "Public repo: no real names or data, no secrets, no GPL code." ; never stop to ask: decide sensibly and write the choice down.

Scratch space (never write scratch files into the repo): SP=${SP}. Shell variables do not survive between commands: write paths out.
Read first, in the worktree: AGENTS.md (the rules and the "Design rules"), docs/DESIGN_LOG.md (binding decisions: the November 2026 entries in full, the "Rule:" lines of the older ones), docs/OPTIONAL.md (simple first), docs/CONVENTIONS.md. What every design follows is ${SP}/gap/spec.md section 3 (lines 242-284). In short: one accent colour; green, amber and red only mean good, attention and bad; exactly one filled button per screen; no bar fixed to the bottom; one path with Next at the end of every page; technical sections last and folded; the first view shows the least a person needs and detail is one quiet tap away; plain words. Use core/ui/more.js (part, parts, rest, choice, links); no hand-written <details>. No new global CSS in a module: shared classes live in core/ui/base.css; a new size goes in a --fs-* token, never a bare px; a page's own dark colours go under both @media (prefers-color-scheme: dark) and :root[data-theme="dark"]; text on the accent is var(--on-accent).
Hard rules: never edit modules/registry.js by hand (npm run registry); never edit these folders (another builder's): goals/emergency-fund, goals/vehicle, goals/travel, goals/charitable, debt/student-loans, debt/consolidation, taxes/state, taxes/self-employment, taxes/filing-status, taxes/documents, balance/projection, balance/statement, cashflow/statement (you may read them and look at their pages); do not edit docs/TEAM.md, docs/WORKBOARD.md, docs/FEEDBACK.md, docs/DESIGN_LOG.md or AGENTS.md (the lead does: write what should go there into your track folder); never hand-edit tests/golden/**; tests/first-view.known.json counts may only go down (if a page's count must rise, say exactly why in your report instead of raising it); no model name or model id in any file or commit message; no real names, addresses, employers, balances or long digit runs (the leak guard refuses runs of 9 or more digits, emails, IPs); never push; never use --no-verify; never run git stash (the stash list is shared by every worktree); never kill processes by name pattern, only by the pid you started.
Browser checks: the kit ${SP}/ux/kit.mjs (read its header) starts the app from a worktree (serve(root, port)), builds invented households, opens a page as a phone in the sandbox, taps, types, goes back and takes screenshots. Chromium and Playwright are installed; install nothing. Save screenshots under your track folder and Read the PNGs. Stop every server you start (by its pid). Port 9900 belongs to a review that is running at the same time: never use or stop it.
Never use a dynamic import() in app code (tests/static-host.test.mjs refuses it: every file loads at boot). Do NOT run the whole "npm test" (it takes ten minutes and the lead runs it at landing). Run: the tests of every module you changed and of every module that imports a file you changed, with node --test --test-concurrency=2 <files>; node --test --test-concurrency=2 tests/first-view*.test.mjs tests/first-view/*.test.mjs tests/more.test.mjs tests/modules.test.mjs tests/wording*.test.mjs tests/static-host.test.mjs (those that exist); npm run -s check; node tools/leak-guard.mjs --worktree. Do not pipe checks into tail or anything that hides a failure. The machine has restarted before when memory ran out: one browser at a time, tests on named files only, stop servers when done.
`

const BUILD_SCHEMA = { type: 'object', properties: {
  commits: { type: 'array', items: { type: 'string' }, description: 'commit ids in the worktree, oldest first' },
  summary: { type: 'string', description: 'what a person using the app now gets, item by item, plain words, with an invented household where there are figures' },
  filesTouched: { type: 'array', items: { type: 'string' } },
  checks: { type: 'string', description: 'each check run and its exact result' },
  decisions: { type: 'string', description: 'choices made, and every test whose pinned words were changed on purpose' },
  notDone: { type: 'string', description: 'every item not done or found not real, and why' },
}, required: ['commits', 'summary', 'checks', 'notDone'] }

const FINDINGS_SCHEMA = { type: 'object', properties: {
  findings: { type: 'array', items: { type: 'object', properties: {
    id: { type: 'string' }, severity: { type: 'integer', description: '1 cosmetic .. 5 wrong money, lost data or a page made worse' },
    title: { type: 'string' }, steps: { type: 'string' }, evidence: { type: 'string' }, fix: { type: 'string' },
  }, required: ['id', 'severity', 'title', 'steps', 'evidence'] } },
  verdict: { type: 'string' },
}, required: ['findings', 'verdict'] }

const RECHECK_SCHEMA = { type: 'object', properties: {
  closed: { type: 'array', items: { type: 'string' } },
  open: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, severity: { type: 'integer' }, what: { type: 'string' } }, required: ['id', 'severity', 'what'] } },
  newProblems: { type: 'array', items: { type: 'object', properties: { severity: { type: 'integer' }, what: { type: 'string' }, evidence: { type: 'string' } }, required: ['severity', 'what'] } },
  readyToLand: { type: 'boolean' },
  head: { type: 'string', description: 'the worktree head commit you checked' },
}, required: ['closed', 'open', 'newProblems', 'readyToLand'] }

const buildPrompt = t => `${COMMON}
YOUR JOB: design and build: ${t.design}.
Worktree: create it with: mkdir -p ${dir(t)} && git -C ${REPO} worktree add --detach ${wt(t)} ${BASE}   (work only there). If ${wt(t)} already exists, an earlier run of you was cut off: read ${dir(t)}/build.md and design.md and the worktree's git log and status, and continue from there. Test-server ports for you: ${t.ports}. The app as it was before your change is the read-only copy ${BASEAPP} (commit ${BASE}): serve it on the last port of your range for before-and-after pictures; never edit it.
Files you may change: ${t.files}. If you must touch another file, keep it to the smallest additive change and list it in filesTouched. ${KEEP}
WHAT TO DO: ${t.what}
For each item: REPRODUCE it first on the old app (a screenshot named <item>-before.png under ${dir(t)}/shots/). If it is not real, or already fixed, say so in build.md and skip it. Then make the change that plainly makes it better for a layperson on a phone, in the shared piece where one exists rather than page by page.
A change to a shared piece (core/ui/**, core/app.js, core/format.js, index.html, a shared chart or frame) reaches every page: after it, look at twelve or more other pages that use it, before and after (390 px light; dark, 320 px and the Largest text size for four of them), and repair what it disturbed.
FIRST write a short plan to ${dir(t)}/design.md: per item, what the person sees now, what they will see (the exact words), the files, the tests that pin the present behaviour (grep the tests for the words before you change them), and how you will prove nothing else moved. Then build.
Deliver: the code; a test for every changed behaviour and every changed sentence (update the tests that pinned the old words: an intended change is not a regression, but list each in decisions); every compute output unchanged unless an item says otherwise (prove it: no compute.js in the diff, or an invariance test against ${BASE} across the invented households); first-view counts equal or lower (node qa/first-view-node.mjs <group>/<id> before and after); the README of a page whose behaviour changed; one line per commit at the top of "## Unreleased" in CHANGELOG.md, signed "- [design:claude-b] ...", in plain words, with an invented household's figures where there are figures; and, for every deliberate change of look or of a rule, an entry for docs/DESIGN_LOG.md written to ${dir(t)}/design-log.md in the log's own format (## 2026-11-26  <item> / Finding: ... / Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided. / Builder chose: ... / Changed: ... / Rule: ...) for the lead to add.
Then LOOK at it: phone 390 px and 320 px, light and dark, the Largest text size once, amounts hidden once, for at least two invented households (one nearly empty, one full); save <item>-after.png beside each before picture and Read both. Walk each changed page: open, use, save where there is a save, reload, Back.
Commit in the worktree, one commit per item or per coherent group. Each commit message: a plain subject, a short body, then these exact last lines:
Agent: claude-b
$(the two lines in ${SP}/handover/trailer.txt)
Commit with: git -c user.name=Claude -c user.email=noreply@anthropic.com commit ...
Write your builder's log to ${dir(t)}/build.md as you go (what exists now, decisions, checks with results, what is not done), so a restart loses nothing. Return the structured result.${resumeNote('build:' + t.key)}`

const criticPrompt = (t, kind) => `${COMMON}
YOUR JOB: you are an independent critic. A builder has just built this in the worktree ${wt(t)}: ${t.design} (commits on top of ${BASE}: see git -C ${wt(t)} log --oneline ${BASE}..HEAD and the diff). The brief the builder was given: ${t.what}
You have NOT seen the builder's own conclusions and must not read ${dir(t)}/build.md. Do not edit the worktree's tracked files; write scratch scripts and screenshots under ${dir(t)}/crit-${kind}/. Test-server ports for you: ${t.ports} (the ${kind === 'guard' ? 'first four' : 'next four'} of that range; never the last one). The app as it was before is the read-only copy ${BASEAPP} (commit ${BASE}): serve both and compare.
${kind === 'guard'
  ? `You are the GUARD: your question is "did anything move that should not have?". (1) Read the whole diff. No compute.js should change unless the brief says so; where one did, recompute by your own route for three invented households and check invariance where nothing new is typed. Nothing may write to the plan except through ctx.store.update on a save; opening or closing a part changes nothing. (2) Run the tests the builder should have run (the changed modules, every module that imports a changed shared file, the first-view, more, modules, wording and static-host tests, npm run -s check, node tools/leak-guard.mjs --worktree) and report any failure exactly. Were pinned words in tests changed only where the brief intended? Did any first-view count rise (node qa/first-view-node.mjs for each changed page, before and after)? (3) For every shared file in the diff (core/ui/**, core/app.js, core/format.js, index.html, a shared chart or frame), take twenty other pages that use it, as two invented households, in the old app and the new at 390 px (and 320 px, dark, the Largest text size and amounts hidden for five of them), compare the pairs (a script that diffs the two screenshots, then Read the pairs that differ most) and report every difference the brief did not intend. (4) Check the decided rules on the changed screens: one filled button, no bar fixed to the bottom, technical parts last and folded, no hand-written <details>, no new global CSS in a module, sizes in --fs-* tokens, dark colours under both selectors, taps at least 44 px, nothing off the right edge at 320 px, no dynamic import(), no model name anywhere, the other builder's thirteen folders untouched, the commit messages' last lines.`
  : `You are the PERSON ON A PHONE: your question is "is it plainly better for a layperson, and is anything now worse?". Use each changed page as a layperson would, with the browser kit, in the old app and the new, at 390 px and 320 px, light and dark, once at the Largest text size and once with amounts hidden, as at least three invented households (one nearly empty). For every item of the brief: Read the before and after screenshots side by side and say whether the new one is plainly better, the same, or worse, and why, in a layperson's terms. Then judge the changed screens whole: is the first view still simple; is the one thing that matters where the eye lands; are the words plain (quote any you object to and give better ones); is the next step obvious; is there a way back; does every save confirm itself where the eye is; does anything scroll sideways; is every tap at least 44 px; exactly one filled button; do Back and reload keep your place and your typing? Anything that looks unfinished, misaligned or inconsistent with the rest of the app is a finding. Be hard to please: the owner asked for BETTER, not for different.`}
Report only what you verified, with steps and evidence; severity 1 (cosmetic) to 5 (wrong money, lost data, a broken promise or a page made worse). Write the report to ${dir(t)}/critic-${kind}.md and return the structured findings (ids start with "${t.key}-${kind === 'guard' ? 'G' : 'P'}").`

const fixPrompt = (t, findings) => `${COMMON}
YOUR JOB: fix the confirmed problems in: ${t.design}, built in the worktree ${wt(t)} on top of ${BASE}. Test-server ports for you: ${t.ports}. The old app for comparison: ${BASEAPP}.
Two independent critics reported the findings below (full reports: ${dir(t)}/critic-guard.md and ${dir(t)}/critic-person.md; the builder's log: ${dir(t)}/build.md; the brief: ${t.what}). For each finding: reproduce it first; if it is real, fix it with a test that would have caught it; if it is not real, say why with evidence. Fix everything of severity 2 and up; severity 1 where it is cheap. Where the person critic says a change is not better than before, either make it plainly better or take that change out. Do not widen the brief.
Fold each fix into the commit it belongs to (the commits are local and unpushed: git commit --fixup + git -c sequence.editor=true rebase -i --autosquash ${BASE} is fine here), keeping the commit messages' last lines (Agent: claude-b and the two trailer lines) and the CHANGELOG lines. Rerun the checks listed above and look at the changed screens again on a phone. Keep ${dir(t)}/design-log.md true to what is now built.
Write ${dir(t)}/fix.md: per finding id, fixed / not real / left (with the reason), and the final commit ids. Return the structured result (commits = final ids, oldest first).
FINDINGS:
${JSON.stringify(findings, null, 1)}${resumeNote('fix:' + t.key)}`

const recheckPrompt = (t, findings) => `${COMMON}
YOUR JOB: you are a skeptic re-checking a fix round. This sits in the worktree ${wt(t)} on top of ${BASE}: ${t.design}. Do not edit tracked files; scratch under ${dir(t)}/recheck/. Test-server ports: ${t.ports} (not the last one). The old app for comparison: ${BASEAPP}.
For each finding below, re-run its steps on the code as it is now and say closed or open, with evidence (do not trust ${dir(t)}/fix.md; verify). Then hunt for regressions the fixes may have caused: run the changed modules' tests, the first-view, more, modules, wording and static-host tests, npm run -s check, node tools/leak-guard.mjs --worktree, and walk each changed page once on a 390 px phone (first view, open the changed part, save, reload, Back) and once at 320 px. readyToLand is true only if nothing of severity 3 or more is open and every check passed. Write ${dir(t)}/recheck.md and return the structured result.
FINDINGS:
${JSON.stringify(findings, null, 1)}`

const results = await pipeline(
  TRACKS,
  t => call(buildPrompt(t), { label: `build:${t.key}`, phase: 'Build', schema: BUILD_SCHEMA, ...BM(t) }),
  async (build, t) => {
    if (!build) return null
    const crits = await parallel([
      () => call(criticPrompt(t, 'person'), { label: `critic-person:${t.key}`, phase: 'Critique', schema: FINDINGS_SCHEMA, ...CM() }),
      () => call(criticPrompt(t, 'guard'), { label: `critic-guard:${t.key}`, phase: 'Critique', schema: FINDINGS_SCHEMA, model: 'sonnet' }),
    ])
    const findings = crits.filter(Boolean).flatMap(c => c.findings)
    return { build, findings }
  },
  async (prev, t) => {
    if (!prev) return null
    if (!prev.findings.length) return { ...prev, fix: null }
    const fix = await call(fixPrompt(t, prev.findings), { label: `fix:${t.key}`, phase: 'Fix', schema: BUILD_SCHEMA, ...BM(t) })
    return { ...prev, fix }
  },
  async (prev, t) => {
    if (!prev) return null
    const recheck = prev.findings.length
      ? await call(recheckPrompt(t, prev.findings), { label: `recheck:${t.key}`, phase: 'Recheck', schema: RECHECK_SCHEMA, model: 'sonnet' })
      : null
    return { key: t.key, design: t.design, build: prev.build, findingCount: prev.findings.length, findings: prev.findings.map(f => ({ id: f.id, severity: f.severity, title: f.title })), fix: prev.fix, recheck }
  },
)
return results.map((r, i) => r || { key: TRACKS[i].key, failed: true })
