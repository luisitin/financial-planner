# Re-check of round 1 (Will the money last?), head e1b2fe7f11269acaeed74c4ac99735eef87a4720

Closed: c1-P1, c1-P2, c1-P3, c1-P5, c1-P6, c1-P7, c1-P8, c1-P9, c1-P12, c1-P13, c1-P14, c1-P15, c1-P16, c1-G2, c1-G3, c1-G4

## Open
- c1-P4 (severity 3): Off the path the couple's filled button is now on screen (y 602-646 at 390x844). On the path (?guide=plan) it sits at 828-872 for Pat and Lee (old 645-689, so only 16 px shows) and 763-807 for the family (old 535-579). At 320x568 it is at 605-668 (path 830-893), under the fold, as in the old app. Next on the path is 1667, under R6's 1688. The builder left 320 and the path as known.
- c1-P10 (severity 2): Social Security row: for the family "Add it ›" still drops to a second line; otherwise one block with a muted link.
- c1-P11 (severity 2): Chart: caption added and Ruth at 320 fixed, but the retired couple at 390 still shows "2050 2054" nearly touching; chart words stay 11 px at Largest text.
- c1-P18 (severity 1): Sam's chosen monthly figure is not carried into the Retirement contributions form that Start saving opens.

## New problems
- severity 2: After a reload the headline is "Checking your plan against bad years..." and the sentence under it reads "Even in a bad run of years your money could pay about  a month." The figure is empty while the check runs. Evidence: recheck/log-a.json fam62 step 3 (family, reload after Keep Ana 62)
- severity 3: On the path the couple's filled button is at the fold, about 180 px lower than in the old app (same finding as P4, path part). Evidence: recheck/log-f.json vs log-fbase.json: patLeeG filled 828-872 vs 645-689
