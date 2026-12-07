# extra(root, stamp, text): one more message line on the workboard, after the newest claude-b message
def extra(root, stamp, text):
    p = root + "/docs/WORKBOARD.md"; w = open(p).read().rstrip("\n").split("\n")
    last = max(i for i, l in enumerate(w) if " claude-b -> " in l)
    while last + 1 < len(w) and w[last + 1].startswith("  "): last += 1
    w[last + 1:last + 1] = ["- %s UTC %s" % (stamp, text)]
    open(p, "w").write("\n".join(w) + "\n")
    print("extra message ok")
