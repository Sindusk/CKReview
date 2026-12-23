# Week-one rehearsal: Red Hot and Deep Blue from logs alone

Run 2026-12-23 to find where the boss-building process is slow or wrong
before Evercold. An agent built the fight's detection in a scratch copy of
the repo with everything about this fight removed (module, tools, docs,
rulings), and no web or git access. It recognised the fight's name from
memory, so treat the result as slightly optimistic.

Reports: `jN3XDrf2z8PmLgRJ` (53 wipes, no kill) first, then
`d3vRbwfpNBLzJ2Xh` (3 wipes and a kill). `bVDR2mTL7YGvMxK1` (6 pulls) was
held out and only scored.

## Result

| | First pass | Second pass |
|---|---|---|
| Time | 20 min (13 with no kill, 7 once the kill arrived) | +13.5 min |
| Reviewed module's errors also found (same player, within 3s, before the cutoff) | 242 of 311 | 252 of 311 |
| … with the same severity | 213 | 231 |
| … on the held-out report alone | 17 of 19 | 17 of 19 |
| Wipes given a cutoff | 61 of 61 (55 within 5s of the reviewed one) | the same |
| Unexplained deaths before the cutoff, wipe report | 82 | 51 |

The second pass used the guide and tools as fixed below. The fixes came
from scoring these same reports, so only the held-out row is a fair test,
and it didn't move in players named.

Against the nine rulings (first pass): three fully right, two named the
right player plus others who were fine, four missed or left player-less.
It never blamed only the wrong person. The misses are who stood wrong for
a bait (Deep Impact, Cutback Blaze's aim, Vertical Blast, a buster on
non-tanks): what a VOD review supplies. So a week-one module can be ready
the same evening for avoidable hits, overlaps, stacks and cutoffs; bait
blame waits for the user's answers.

## What was slow or wrong, and what changed

- **Unexplained deaths were printed but never worked through.** Now
  grouped in `pull-errors.js --summary`, and a finishing criterion in
  `/build-module` section 7.
- **The "everyone alive" gate skipped whole resolutions** and hid overlaps.
  Section 5 now says what to judge with someone dead.
- **The guide assumed a research model and a kill.** Section 3 has a path
  for neither.
- **The survey tools didn't fit an unknown boss,** so the agent wrote its
  own. `analyze-report.js` gained `clock`, `moments`, `dd`,
  `resolutions --at` and `--jobs`.
- **A burn death was unexplained when its error came at the application.**
  Now matched to when the status landed.

Not fixed: `validate.js` diffs print character names (no `--jobs`), and
the called-wipe, collapse and fall rules are still retyped per boss from
`lindwurm-1.ts`.

## Found here, missing from the reviewed module

For the user to decide; none is a ruling and nothing was changed.
- In both players' Bailouts at once (`d3vR` Pull 4, 8:41 PCT).
- Deep Blue's Xtreme Wave dashing through the Watery Grave, which gives it
  Vulnerability Down (`jN3X` Pull 35 5:48; Pull 44 6:05, 6:22; `bVDR`
  Pull 1 6:22, Pull 6 6:14).
- Hot Aerial taken twice, or taken in another player's (`jN3X` Pull 15
  4:58, Pull 23 4:51; about 22 calls).
- A water player's cone running into the fire group at 4:19 (`jN3X`
  Pull 14, 19, 20, 27; 10 calls).
- Awesome Slab stack missed (`jN3X` Pull 25 5:05, Pull 49 5:05; 7 calls).
- The reviewed module names players for a Snap overlap even when the extra
  cone was a dead player's that moved to them (`jN3X` Pull 10 3:18). The
  rehearsal left those player-less. Unruled.
