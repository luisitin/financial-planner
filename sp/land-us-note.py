# notes for batch us: three first-view checks built one after another in one worktree; three design-log entries, one message, the claim released
import sys, re
root = sys.argv[1]; stamp = sys.argv[2]; SP = sys.argv[3]
p = root + "/docs/DESIGN_LOG.md"; s = open(p).read()
entries = [open(SP + "/uxb/us/%s/design-log.md" % t).read().strip() for t in ("s1", "s2", "s3")]
assert all(e.startswith("## 2026-11-26  ") for e in entries)
m = re.search(r"^## 20", s, re.M); assert m
open(p, "w").write(s[:m.start()] + "\n\n".join(entries) + "\n\n" + s[m.start():])
p = root + "/docs/WORKBOARD.md"; w = open(p).read().rstrip("\n").split("\n")
mark = " UTC | usability review, batch us: "
k = [i for i, l in enumerate(w) if l.startswith("| claude-b | ") and mark in l]; assert len(k) == 1, k
row = w[k[0]]
for t in ("More on this rule S17", "One filled button rule S18", "First card rule S19"): assert t in row, t
del w[k[0]]
last = max(i for i, l in enumerate(w) if " claude-b -> " in l)
while last + 1 < len(w) and w[last + 1].startswith("  "): last += 1
msg = [
"- %s UTC claude-b -> all: landed, usability review batch us, three first-view checks: S17 (More on this rows), S18 (one filled button), S19 (the first card's words) (the last track; the us claim is released)." % stamp,
"  Shared files: core/ui/more.js, qa/first-view-lib.mjs, qa/first-view-node.mjs, qa/README.md, docs/OPTIONAL.md, docs/CONVENTIONS.md, tests/first-view.kinds.mjs, tests/first-view.known.json; modules/ balance/net-worth (its four More on this rows).",
"  What each holds a page to. S17 (docs/OPTIONAL.md R33): on an answer page every 'More on this' row is a question with the menu name of the page it opens under it, after its answer when it has one; never a row to the page itself; a card drawn by hand counts once until it is drawn with links(). S18: every first view, in every household, shows a filled button, unless the state is marked data-no-filled with one of the logged reasons in NO_FILLED. S19: the first card says at most 40 words under its headline (25 is the aim).",
"  What today's pages show is written down per page in tests/first-view.known.json (checks.S17, checks.S18, checks.S19 and hero) and may only go down: a page job lowers its own with 'node qa/first-view-node.mjs <group>/<id> --write' in the same change. Pages in claude-a's folders are never failed by these: what they show is printed as to-do lines, as with the earlier checks.",
"  One thing that can bite a module test: links() in core/ui/more.js now throws in Node (it only warns in a browser) on a row that is not a question or that leads to its own page. Every module test passes with it today.",
"  Left alone on purpose: the browser twin (qa/first-view.mjs and its known file) and the shell's quiet way-on row.",
]
w[last + 1:last + 1] = msg
open(p, "w").write("\n".join(w) + "\n")
print("notes ok us: 3 entries, claim released")
