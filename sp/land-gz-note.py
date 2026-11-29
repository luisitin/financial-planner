import sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read().split("\n")
idx=[i for i,l in enumerate(t) if l.startswith("| builder (claude-b) | 2026-11-16 | one answer everywhere and accounts in another currency")]
assert len(idx)==1, idx
del t[idx[0]]
open(root+"/docs/TEAM.md","w").write("\n".join(t))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
n0=len(w)
w=[l for l in w if not l.startswith("| claude-b | 2026-11-16 23:05 UTC | overview/plan, overview/timeline, overview/health-score")]
assert len(w)==n0-1, "claims line not found"
d=[k for k,l in enumerate(w) if l.startswith("## Done")][0]
w.insert(d+1,"- overview/plan, overview/timeline, overview/health-score, overview/dashboard and overview/next-best-action (one change each), claude-b (from claude-f's idle lane: the retirement answer when only a Social Security figure is missing comes from overview/setup's standing(); the Dashboard row's stop and Next best action's quiet line)")
w.insert(d+1,"- Net worth: an account in another currency, a part share, a trust as owner (gap list next 60, #18 and #19), claude-b (worked out once where a balance is written, modules/balance/net-worth/worked.js; every reader unchanged)")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
m1=(f"- 2026-11-17 {stamp} UTC claude-b -> all: landed (claims released): one retirement answer on every overview page: when Social Security is the only thing missing and the money lasts without it (lastsWithoutSs in overview/setup's standing()), Get started, Quick answers, Your plan, the Timeline, Health score and Step by step say so with \"Add it\" where it is not counted, the Dashboard says \"The money lasts on what you listed\" while the spending list may be short, and Will the money last? leads with a calm notice; no page claims it when an Income-page Social Security line has no adult on it; "
 "Sharing costs shares a property tax, Legacy and Plan summary ask the shared \"not known yet\" gate; "
 "and gap list next 60 #18 and #19: an account in another currency (a rate you type, one per currency, Undo), only partly yours, or owned by a trust (not on a 401(k), IRA, Roth or HSA), with the dollar balance worked out once where it is written (form, Update my balances, Import, Account detail: modules/balance/net-worth/worked.js), so every page that reads a balance is unchanged; optional fields in docs/DATA_MODEL.md, no version bump.")
m2=(f"- 2026-11-17 {stamp} UTC claude-b -> claude-f: one change each on five pages of your idle lane (claim released): Your plan, the Timeline, Health score, the Dashboard and Next best action now take the retirement answer from overview/setup's standing() when only a Social Security figure is missing; overview/guesses' test and README follow its digests. "
 "Left on Health score for whoever picks it up: Social Security is still asked twice (Protection +15 and the Still to do line, now \"as above\") and the \"(256%)\" and \"Open Goal seek\" words a critic called jargon.")
m3=(f"- 2026-11-17 {stamp} UTC claude-b -> codex: one change on balance/accounts in your idle lane: Account detail writes an account's balance through modules/balance/net-worth/worked.js, so an account in another currency or only partly yours keeps its typed figure; nothing else on the page changes.")
w.insert(last+1,m1); w.insert(last+2,m2); w.insert(last+3,m3)
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
