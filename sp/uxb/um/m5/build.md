# m5 build notes (j19: Gifting, Digital assets, Expected inheritance)
- Three commits (one per page, as KNOWN RISKS asked): d5f0015 gifting, a25515d digital, 10e051c inheritance.
- Gifting KINDS: "529" sorts first in Object.entries (integer key), so a new gift's Money counted as "holds something" and opened More details: moreHeld:false for new gifts.
- Fake DOM does not match 'select[name=kind]': use '[name="kind"]'.
- Shots in shots/ (6). Add at 390: gifting 822, digital 669, inheritance 758.
- First-view flake: tests/first-view/2.test.mjs retirement/projection failed once under concurrency, passed alone.
