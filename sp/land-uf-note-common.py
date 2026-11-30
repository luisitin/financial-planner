# shared by the note scripts of batch uf: main(track, title_start, headline, body_lines)
import sys, re, subprocess
def main(track, title_start, headline, body):
    root = sys.argv[1]; stamp = sys.argv[2]; SP = sys.argv[3]
    import json
    BASE = json.load(open(SP + "/uxb/uf-args.json"))["base"]
    p = root + "/docs/DESIGN_LOG.md"; s = open(p).read()
    entry = open(SP + "/uxb/uf/%s/design-log.md" % track).read().strip()
    m = re.search(r"^## 20", s, re.M); assert m
    open(p, "w").write(s[:m.start()] + entry + "\n\n" + s[m.start():])
    names = subprocess.run(["git", "-C", SP + "/uxb/uf/%s/wt" % track, "diff", "--name-only", BASE + "..HEAD"], capture_output=True, text=True).stdout.split()
    mods = sorted({"/".join(n.split("/")[1:3]) for n in names if n.startswith("modules/") and n.count("/") >= 3})
    shared = sorted({n for n in names if not n.startswith("modules/") and not n.startswith("docs/") and n != "CHANGELOG.md" and not n.startswith("tests/")})
    assert mods
    p = root + "/docs/WORKBOARD.md"; w = open(p).read().rstrip("\n").split("\n")
    mark = " UTC | usability review, batch uf: "
    k = [i for i, l in enumerate(w) if l.startswith("| claude-b | ") and mark in l]; assert len(k) == 1, k
    row = w[k[0]]; assert row.endswith(". |"), row[-20:]
    head = row[:row.index(mark) + len(mark)]
    segs = [x if x.endswith(")") else x + ")" for x in row[len(head):-3].split("); ")]
    keep = [x for x in segs if not x.startswith(title_start)]
    assert len(keep) == len(segs) - 1, (title_start, [x[:30] for x in segs])
    if keep: w[k[0]] = head + "; ".join(keep) + ". |"
    else: del w[k[0]]
    last = max(i for i, l in enumerate(w) if " claude-b -> " in l)
    while last + 1 < len(w) and w[last + 1].startswith("  "): last += 1
    left = "the claim is narrowed to what has not landed" if keep else "the last track; the uf claim is released"
    msg = ["- %s UTC claude-b -> all: landed, usability review batch uf, %s (%s)." % (stamp, headline, left),
           "  Shared files: " + (", ".join(shared) if shared else "none") + "; modules/ " + ", ".join(mods) + "."] + body
    w[last + 1:last + 1] = msg
    open(p, "w").write("\n".join(w) + "\n")
    print("notes ok", track, len(mods), "modules", len(keep), "tracks still claimed")
