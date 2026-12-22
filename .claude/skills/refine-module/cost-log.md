# refine-module cost log

One line per session, appended at the end (SKILL.md "Cost"). Cost is at
API rates from `session_costs.py --session` (message.id-deduplicated).
Compare cost per question, not per session: batches differ in size.

**Repriced 2026-12-22.** Rows up to 2026-11-25 used wrong rates (main's
1-hour cache writes too low, Sonnet cache reads too high). Whole sessions
at official rates, follow-ups included, which later rows compare with:

| Session | Questions | Total | Per question | Main / analyst / implementers |
|---|---|---|---|---|
| 2026-11-02 TOP (row 11-01) | 17 | $8.97 | $0.53 | $3.04 / $2.65 / $3.28 |
| 2026-11-06 TOP | 18 | $11.86 | $0.66 | $4.48 / $3.35 / $4.03 |
| 2026-11-15 TOP (main on Fable) | 15 | $10.76 | $0.72 | $4.59 / $3.82 / $2.35 |
| 2026-11-25 Dancing Mad (3 cutoffs given) | 3 | $4.97 | n/a | $2.35 / $2.26 / $0.36 |

Trial target for the new tools (docs/refine-process-plan.md): about $6 for
15-18 questions, main under 30 requests, analyst under 40, and at least
70% of questions changing detection (was 52%).

| Date | Boss | Questions / answers encoded | Implementers (light) | Total | Per answer | Main / analyst / implementers | Light trial | Notes |
|---|---|---|---|---|---|---|---|---|
| 2026-10-28 | Dancing Mad | 15 asked / 15 answered (3 dismissed: after the pull was over) | 5 (0) | $24.70 | ~$1.65 per answer | $3.45 / $5.26 / $15.92 | not run | Baseline before the trims: general-purpose agents (~56k first context each), whole-header reads |
| 2026-10-30 | The Omega Protocol (P1-P3) | 10 + 7 follow-ups asked / 17 answered (Q4 header-only; MNK/DNC late mover not separable) | 3 + 2 follow-up (0) + 1 send-back | $17.34 | ~$1.02 per answer | $3.25 / $3.64 / $10.46 | not run (every group 3+ answers in 77-95 KB modules) | refine-worker agents (~15k first context); one send-back for a raise-timing ruling break in another report |
| 2026-11-01 | The Omega Protocol (P1-P3) | 14 asked / 14 answered (Q4, Q9, Q10 kept as-is; Q11 WAR and Q13 DRK not separable or ruling conflict) | 3 Sonnet in parallel, one wave (0) | $8.06 | ~$0.73 per answer (11 encoded) | $2.00 / $2.65 / $3.42 | pass: all 3 matched the answers first try, flagged the B Pull 12 ruling conflict and the one-pull Pull 19 signal instead of forcing them | refine-worker-light for every group; no follow-up round yet |
| 2026-11-06 | The Omega Protocol (P1-P4) | 12 asked / 12 answered (Q9 rot clip one-pull signal, Q11 needs cross-pull bearings: not coded) | 3 Sonnet in parallel, one wave (1 send-back, main-thread error: asked for a player-less Major the README forbids, reverted) | $9.31 | ~$0.85 per answer (11 encoded) | $2.30 / $3.35 / $3.67 | pass: all 3 matched the answers first try; P1 and P3 stopped at shared-tool and one-pull limits instead of forcing them | analyst 61 requests; no follow-up round yet |
| 2026-11-06 (follow-up) | The Omega Protocol (P1-P3) | 6 asked / 6 answered (Q6 Bladedance not separable, header only) | 2 Sonnet, two waves (shared Damage-Down reset rule first, then Wave Cannon mover; 1 send-back to widen the rule to every ultimate, nothing to apply) | session total $12.45 (+$3.14 for the round) | ~$0.63 per answer (5 encoded) | main $3.87 total | pass: both matched the answers first try | Damage-Down reset is now a standing FFXIV rule (README item 11) |
| 2026-11-15 | The Omega Protocol (P1-P5, mndNDbvQzyW97qTj) | 12 asked / 12 answered (Q3 rot swap and Q8 shared tower not separable, header only; Q2 holder not nameable, made player-less) | 3 Sonnet in parallel, one wave (0 send-backs) | $6.17 subagents + main unpriced (Fable 5.2: 23 requests, 115k avg context) | ~$0.62 per answer (10 encoded), main excluded | main n/a / $3.82 / $2.35 | pass: all 3 matched the answers first try; P3 declined the one-pull Q8 signal and reported thin margins (stack owner 13.9 vs 14.1y, tether mover 0.5y) instead of hiding them | first P4/P5 rulings; no follow-up round yet |
| 2026-11-15 (follow-up) | The Omega Protocol (P3, P5) | 3 asked / 3 answered (2 rulings only) | 1 Sonnet, resumed with SendMessage (0 send-backs) | session subagents $6.77 (+$0.60 for the round), main unpriced | ~$0.20 per answer (3 encoded), main excluded | main n/a | pass: measured first, found plain off-spot distance overlaps and built the narrower signed-south rule instead | a second VOD pull turned the player-less monitor error into a named holder; a ruling with no `mechanic` fails a mechanic-scoped --check, so give every ruling one |
| 2026-11-25 | Dancing Mad (cutoffs only, 6GDBJ1WY8br7zCHk Pulls 3/5/8) | 0 asked (user gave 3 cutoff answers up front) / 3 encoded (Pull 5 ruling only) | 2 Sonnet in parallel, one wave (0 send-backs) | $3.90 | ~$1.30 per answer | $1.22 / $2.26 / $0.42 | partial pass: both fixes matched the answers; the P4 fix had a gap (a wipe before any donut logs none, so "no donut after the death" read survivable), tightened by main to "donut before and none after" | the analyst read Pull 5 correctly (not a wipe: both healers were raised) and main overruled it on an ambiguous answer ("counts as a wipe here, but we did get a bit further"), pinning a wrong ruling the user then corrected. Read hedged answers back before encoding them |
