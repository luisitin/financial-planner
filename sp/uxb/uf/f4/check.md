# f4 check of 8d1cc43 (above 47dd369)

P4: CLOSED. familyBank: Forecast Dec 1 counts "Electric, water, gas -260"; spending 16729, lowest 11037 Dec 6; leftOut = Streamwell 15.99 and Ironworks Gym 39 (in Streaming), Tidewater Power 62 (in Electric, water, gas). Bills maybe = the same three, $116.99/month ("$117").
Hand check family: Dec 5323 + Jan 5543 + Feb 5863 = 16729. Hand check 10-student + regular charges: (2050 x 3) + 13 x 75 + 3 x 62 = 7311, matches.
My scripts (check/my.mjs, two.mjs, p4.mjs, st.mjs, car.mjs) over 144 plans (140 with a forecast): (i) no violations; (ii) 842 typed lines, only 3 apparent misses (Car payment in the card-gap plan) are stood in by the Toyota charge via debtId, counted once; (iii) pairing:false deep-equals base b6bfb65 for all; (iv) 31 households move vs base, all with bank charges Bills pairs/leaves out (explained by README/CHANGELOG: counted once, as Bills); no unexplained movement. Left-out set equals Bills' maybe set everywhere.
Tests: 983 pass 0 fail 12 todo (forecast, recurring, importers, tests list); 572 pass 0 fail 2 todo for importer modules. check OK; leak-guard OK. uf-f3-invariance.json byte-identical to b4e7175. Stored digests untouched; digests tests pin pairing:false with comments.
Notes: ue-e2-fix-bills "Next due" assertion loosened to doesNotMatch (comment says why). Forecast Visa payment $400 vs Bills Visa $190 (counted from Debts vs required minimum) predates this commit.
Screens: 390 px, no sideways scroll (sw=cw), same three charges named on both.
Message: Agent: claude-b + the two trailer lines, no model; one CHANGELOG line.
