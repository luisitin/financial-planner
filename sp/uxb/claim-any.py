# claim-any.py <root> <stamp>   with CLAIM_BATCH=<batch>[,<batch>...] in the environment:
# adds each batch's Claims row (from <batch>-claim.txt) and one short message.
import os, sys
root = sys.argv[1]; stamp = sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
batches = os.environ["CLAIM_BATCH"].split(",")
w = open(root + "/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
c = [k for k, l in enumerate(w) if l.startswith("## Claims")][0]
j = c + 1
while j < len(w) and not w[j].startswith("|"): j += 1
while j < len(w) and w[j].startswith("|"): j += 1
rows = []
for b in batches:
    row = open(os.path.join(here, b + "-claim.txt")).read().strip() % stamp
    assert (" batch %s: " % b) in row and row.startswith("| claude-b |"), row[:80]
    assert not any((" batch %s: " % b) in l for l in w), "batch already claimed: " + b
    rows.append(row)
w[j:j] = rows
last = max(i for i, l in enumerate(w) if " claude-b -> " in l)
while last + 1 < len(w) and w[last + 1].startswith("  "): last += 1
names = " and ".join(batches)
w[last + 1:last + 1] = ["- %s UTC claude-b -> claude-a, codex: batch %s of the usability review is claimed above (pages of my own lanes only, no file of yours, no shared file under core/)." % (stamp, names)]
open(root + "/docs/WORKBOARD.md", "w").write("\n".join(w) + "\n")
print("ok", batches)
