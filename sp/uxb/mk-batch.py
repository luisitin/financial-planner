#!/usr/bin/env python3
# mk-batch.py <batch> <base> <port0> <plan.json> <jobkey>=<trackkey> ... : a lean-batch script, worktrees, args and the claims row from the plan
import sys, json, os, subprocess, re
SP = "$SP"
REPO = "$REPO"
batch, base, port0, planf = sys.argv[1], sys.argv[2][:12], int(sys.argv[3]), sys.argv[4]
pairs = [a.split("=") for a in sys.argv[5:]]
plan = json.load(open(planf)); jobs = {j["key"]: j for j in plan["jobs"]}
s = open(SP + "/uxb/ux-lean-batch-ui.js").read()
a = s.index("const TRACKS = {"); b = s.index("\n}\nconst K = ")
rows = []; segs = []; seen = set()
for n, (jk, tk) in enumerate(pairs):
    j = jobs[jk]
    for p in j["pages"]:
        assert p not in seen, ("page twice in the batch", p); seen.add(p)
        assert os.path.isdir(SP + "/uxb/plan/wt/modules/" + p), ("no such module", p)
    lo = port0 + 10 * n
    files = j["files"]
    title = j["title"].strip().rstrip(".")
    assert ";" not in title and "(" not in title and ")" not in title, title
    rows.append("  %s: {\n    base: '%s', ports: '%d to %d', files: %s,\n    what: %s,\n  }," % (tk, base, lo, lo + 9, json.dumps(files), json.dumps(j["brief"] + "\n\nWHAT MUST STAND (from docs/DESIGN_LOG.md): " + j["ownerLines"] + "\nKNOWN RISKS: " + j["risk"])))
    segs.append("%s (%s)" % (title, ", ".join("modules/" + p for p in j["pages"])))
    d = SP + "/uxb/%s/%s" % (batch, tk); os.makedirs(d, exist_ok=True)
    if not os.path.isdir(d + "/wt"):
        r = subprocess.run(["git", "-C", REPO, "worktree", "add", "--detach", d + "/wt", base], capture_output=True, text=True)
        assert r.returncode == 0, r.stderr
    json.dump({"job": jk, "title": title, "pages": j["pages"], "findings": j["findings"]}, open(d + "/job.json", "w"), indent=1)
s = s[:a] + "const TRACKS = {\n" + "\n".join(rows) + s[b:]
s = s.replace("name: 'ux-lean-batch-ui'", "name: 'ux-lean-batch-%s'" % batch).replace("/uxb/ui/", "/uxb/%s/" % batch).replace("tests/ui-", "tests/%s-" % batch).replace("|| 'i1'", "|| '%s'" % pairs[0][1])
assert "/uxb/ui/" not in s and "tests/ui-" not in s
out = SP + "/uxb/ux-lean-batch-%s.js" % batch
open(out, "w").write(s)
json.dump({"batch": batch, "base": base}, open(SP + "/uxb/%s-args.json" % batch, "w"))
row = "| claude-b | %%s UTC | usability review, batch %s: %s. |" % (batch, "; ".join(segs))
open(SP + "/uxb/%s-claim.txt" % batch, "w").write(row + "\n")
json.dump({tk: jk for jk, tk in pairs}, open(SP + "/uxb/%s-tracks.json" % batch, "w"))
print(out); print(row[:400])
