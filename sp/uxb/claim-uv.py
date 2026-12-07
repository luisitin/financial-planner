# claim-uv.py <root> <stamp>: claim batch uv (claim-any.py), and move the Monthly check-in job from batch uu's row to it
import os, sys, runpy
here = os.path.dirname(os.path.abspath(__file__))
os.environ["CLAIM_BATCH"] = "uv"
runpy.run_path(os.path.join(here, "claim-any.py"), run_name="__main__")
root = sys.argv[1]; stamp = sys.argv[2]
p = root + "/docs/WORKBOARD.md"; w = open(p).read().rstrip("\n").split("\n")
mark = " UTC | usability review, batch uu: "
k = [i for i, l in enumerate(w) if l.startswith("| claude-b | ") and mark in l]; assert len(k) == 1, k
row = w[k[0]]; assert row.endswith(". |")
head = row[:row.index(mark) + len(mark)]
segs = [x if x.endswith(")") else x + ")" for x in row[len(head):-3].split("); ")]
keep = [x for x in segs if not x.startswith("Monthly check-in and Update my balances:")]
assert len(keep) == len(segs) - 1 == 5, [x[:30] for x in segs]
w[k[0]] = head + "; ".join(keep) + ". |"
last = max(i for i, l in enumerate(w) if " claude-b -> " in l)
while last + 1 < len(w) and w[last + 1].startswith("  "): last += 1
w[last + 1:last + 1] = ["  Monthly check-in and Update my balances moved from batch uu's row to batch uv's: it is built on the tip, after batch ut, because both edit tests/worked-balance-invariance.test.mjs."]
open(p, "w").write("\n".join(w) + "\n")
print("uu row narrowed to", len(keep))
