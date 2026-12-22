// The Omega Protocol (Ultimate) -- Phase 3: Omega Reconfigured.
// Filename deliberately follows the requested omega-reconfiguredd.ts.
// Entry point: detectOmegaReconfiguredErrors. Self-gates on the transition's
// first cast (31561) and runs to Phase 4's first cast (31559).
//
// ── DIGEST (read first; detail in the sections it names) ─────────────────
// What: TOP P3 (~4:29-4:45 into the pull to +177.6s): transition (rings, arms,
//   centre, Sniper shares), Hello World (4 Latent Defect cycles: towers, rots,
//   defamation/stack, Remote/Local tethers, Patch), Critical Error (nothing
//   detectable), Oversampled Wave Cannon monitors, Ion Efflux. Self-gates on
//   cast 31561; ends at 31559. Owns all of P3; P2 and P4 are neighbours.
// Rules (ruleId, severity: meaning; targeted = exposure when assigned):
//   ffxiv-top3-avoidable   Major on death else Minor  rings, arms, centre
//   ffxiv-top3-sniper      Major if a death follows, else Minor  at marker
//     expiry: spread over 2+, shares together, unmarked player in no share
//   ffxiv-top3-tower       Major, targeted (4 carriers/cycle)  empty tower,
//     both carriers in one, tower taken without its rot
//   ffxiv-top3-rot-pass    Major  missed/late hand-off behind an empty tower
//     or uncleansed defect: the taker, or the holder if they moved > HOLDER_MOVED
//   ffxiv-top3-stack       Major, targeted (Remote, cycles 1-3)  in no stack
//     (not when the stack's owner stood in another's defamation: theirs; a lone
//     owner > OWNER_FAR 14.5y from the centre is named instead, and their
//     death is the cutoff "Stack Owner Died Alone")
//   ffxiv-top3-defamation  Major if a death follows, else Minor  extra player
//     in a defamation (extras/owner; owner = the holder whose 20y circle
//     reaches the group, a raised 0-damage holder counts; of two owners
//     hitting each other, only the one that also hit strangers; not extras
//     > 20y from the empty tower when the owner missed their tower)
//   ffxiv-top3-patch       Major (early break Minor if none died), targeted
//     (4 tethered)  early/overlapping breaks (early: the partner who walked
//     TETHER_MOVER 0.3y further, else both), 4th-cycle Remote with Local
//     pair, timeout with both alive
//   ffxiv-top3-rot-clip    Major if victim died else Minor  rot explosion on
//     someone else (new holder steps away; who is named depends on movement)
//   ffxiv-top3-rot-contact Major  rot gained outside a hand-off (swap: both;
//     else receiver or nearest holder, whoever walked further)
//   ffxiv-top3-monitor     Major if a death follows, else Minor  picked twice,
//     all alive: circle over two (+ a tank south of the DNC there, 2y), else
//     the one holder > 1.0y south of the SE holder spot (clean max +0.2y,
//     failed +1.5y), else player-less (unpicked living no longer named). Layout: see RULES IMPLEMENTED. With
//     2 tanks, 2 healers, caster, ranged, a MNK (M2) and another melee: players
//     > 5y off their conga spot ("Monitor Layout: Off the Spot", OWC_ORDER, by
//     slot from sheet.ts TOP_CONGA), instead of the above
//   ffxiv-top3-hello-world Raid  empty tower, uncleansed defect, timeout,
//     missed requirement, early break or resolution killing 3+, a lone stack
//     owner's death, two rots (red + blue) on one player at once
//   ffxiv-top3-transition  Raid  dead 3s after Hello World's cast, or killed
//     by its raidwide
//   ffxiv-top3-wall (Major) / -enrage / -called-wipe / -collapse  generic Raid,
//     only before the mechanic Raid (collapse: 4 dead, pull over within 20s)
// Cutoffs: only the earliest mechanic Raid is kept. Over 29 P3 wipes: uncleansed
//   defect 10, empty tower 5, Patch overlap 5, collapse 3, resolution killed 3+
//   2, enrage 2, Dead at Hello World 2. Raises date by Weakness (fru/common.ts
//   raisedAt): a player raised just before Hello World but not yet acting
//   reads dead at the duty handout (KCX2 Pull 38 SCH, cut at 5:11.1).
// Key thresholds: HOLDER_MOVED 700 (7y): clean holders median 0.1y, p95 2.9y,
//   max 5.3y of 176 hand-offs; failures DNC 9.9y (holder), DRK 2.0y / MNK
//   0.4y (taker). CLIP_LOOKBACK_MS 5000, CLIP_RANGE/CONTACT_RANGE 8y. Clean
//   hand-off 0.6-4.0s after resolution; LATE_PASS_MS 4600 (4.8/5.4/6.9s left
//   a defect). Remote break clean 0.13-1.5s after the resolution Magic
//   Vulnerability Up ends (0.09s early: five died); Local 1.8-3.5s after
//   Remote (BREAK_GAP_MS 1000); cycle 4 Local first (REMOTE4_EARLY_MS 1000).
//   Rot 27s, defect 10s, cycle ~21s. Monitors clean: all eight once.
// Strategy/assumptions: NAUR; duty rotation Defamation+rot -> Remote ->
//   Stack+rot -> Local, rot colour stays with the duty; owner hands its rot
//   to the partner who shared its hit. User rule: the taker moves to the rot
//   holder, the holder stays still. No Damage Down in P3.
// Sections (Grep the heading text):
//   "VERIFIED AGAINST LOGS (2026-10-14)"  reports, clock, ids, findings, VOD
//   "RULES IMPLEMENTED"  rule list incl. not-built
//   "GUIDE-DERIVED MODEL (2026-10-14)"  pre-log research (logs win)
//   "SOURCES CHECKED 2026-10-14"  guides used
//   "SHAPE AND CLOCK"  "TRANSITION: WAVE REPEATER / COLOSSAL BLOW / CENTER HAZARD"
//   "TRANSITION: SNIPER / HIGH-POWERED SNIPER CANNON"
//   "HELLO, WORLD: STATUS KEY AND ROTATING DUTIES"
//   "HELLO WORLD: COLORED TOWERS AND ROT EXPIRY"
//   "HELLO WORLD: DEFAMATION / STACK AND DEBUGGERS"
//   "HELLO WORLD: REGRESSION / PATCH"  "CRITICAL ERROR"
//   "OVERSAMPLED WAVE CANNON / MONITORS"  "STRATEGY AGREEMENT"
//   "WHAT ENDS A PULL"  "OPEN QUESTIONS / SOURCE DISAGREEMENTS FOR LOG VERIFICATION"
// Unbuilt, one case on disk: Pull 22 6:38 (user lean: RDM took the wrong tower, GNB
//   right) the only shared-tower pair; a swap contact (Pull 3 5:31) can't be split.
// Open items: the OPEN QUESTIONS list (11): Overflow Debugger consumption,
//   Patch stack count, monitor targeting, hazard spell id; 9: settled (the
//   GNB's own clip in KCX2 Pull 35, as detected); 10: arm deaths
//   after a ring death unbuilt; 11: never-broken Remote tethers leave no one
//   named. Not built: Critical Error, raw-damage deaths, which tether partner
//   moved, monitor layout for other job sets (tank-before-DNC only), cycle-4
//   stacks (Pull 12 unsettled, strat uses eyes). Rot clip on a new holder:
//   WtGX Pull 15 6:25 the user blames the carrier who walked in (RDM, gap 8.3y
//   -> 5.2y over 3s) but the module names the victim; only that one clip shows
//   it (clipmove probe, 17 reports), so unbuilt. A rot-clip death does not end
//   the pull generally (one case). Probe: tools/ffxiv/top/omega-reconfigured-layout.js,
//   omega-reconfigured-clipmove.js. Probe: tools/ffxiv/top/omega-reconfigured-layout.js.
// ── END DIGEST ───────────────────────────────────────────────────────────
//
// -- VERIFIED AGAINST LOGS (2026-10-14) --
// Four reports of one static (not the user's; no VOD; NAUR strats; omega.ts
// group A's eight jobs: WAR MT, DRK OT, WHM H1, SCH H2, PCT R1, DNC R2, RDM
// M1, DRG M2, with a stand-in OT in some C pulls and a stand-in H1 in some D
// pulls). Only the pulls that reached P3 (A/B/C refetched with
// --from-minutes 2.0 --to-minutes 8.0, which keeps their P2 span; D/E
// --min-minutes 5 --from-minutes 4.0 --to-minutes 8.0). Letters follow
// omega-mf.ts. Cited as D36 +109.2 (report letter, the report's own pull
// number, seconds from the 31561 cast):
//   A = BKQ92ndywPaLtbMm: 4 P3 pulls (A37 A41 A46 A50), no P3 clear.
//   B = 8hnVr24MtBqNvRAb: 9 P3 pulls, P3 clear B66.
//   C = ZPpBNMGyrnzJ2LRC: 9 P3 pulls, P3 clears C19 C23 C28.
//   D = VbczXNA7m3RJHjdx: 12 P3 pulls, P3 clears D5 D13 D24 D26 D30 D42.
//   E = 8tLjB2zVD1mvwdWX: 8 P3 pulls, P3 clears E19 E20 E27.
//   No full kill; the 13 P3 clears (all wiped in P4) are the baseline.
// Clock, from 31561 (4:29-4:45 into the pull), every pull within ~0.3s:
// Wave Repeater rings +5 to +20; Colossal Blow +17.0/+19.5 (its cast is
// logged only when it hits someone); Sniper markers (19s) at -0.1, cannons
// at +18.5-19.8; Hello World +32.2 (Code Smells, 3s), duties at +35.2;
// Latent Defect +55.4 / +76.4 / +97.5 / +118.5, its towers, defamations and
// stacks cast 1.0-1.1s later and hitting 0.6s after that; Critical Error
// +140.7; Oversampled Wave Cannon +162.1-162.4; Ion Efflux begins +178.2
// (hits ~+179) unless Omega Reconfigured died first; Phase 4's 31559 ~+177.6.
// Log IDs: rings 31567-31570, Colossal Blow 31566, the lethal centre is
// "Bleeding" 1003078 from Environment (B66 +22.0, the MT; raised in time),
// Sniper / High-powered 31571 / 31572 with markers 1003425 / 1003426. Hello
// World: Code Smells 1003436-1003439, 1003503 (Local), 1003441 (Remote);
// Critical Synchronization (stack) 1003524, Overflow (defamation) 1003525,
// Underflow (red rot) 1003526, Performance (blue rot) 1003429, Local /
// Remote Regression 1003529 / 1003530 (10s tethers); Latent Defect
// (defamation requirement, 27s, the first Local pair) 1003527, Latent
// Synchronization Bug (stack requirement, 69s, everyone else) 1003434;
// Debuggers 1003430-1003433 (permanent); towers red 31583 / blue 31584 with
// defects 1003528 / 1003435 (10s); stack hit 31574, defamation hit 31575;
// rot explosions 31578 / 31579; penalties: empty tower 31585 / 31586,
// uncleansed defect 31581 / 31582, tether timeout 32505, missed stack
// requirement 31576 (31577 never seen); Patch 31587 with Thrice-come Ruin
// 1002530 and Magic Vulnerability Up 1003516 (two stacks per break, 0.96s);
// the resolution's Magic Vulnerability Up 1002941. Oversampled Wave Cannon:
// boss 31595 (right) / 31596 (left), one 31597 cast per picked player,
// monitors' Loading 1003452 / 1003453. Ion Efflux 31560.
// There is NO Damage Down in Phase 3: avoidables are Minor unless they kill.
// Findings:
// - Transition: rings hit A37 (four), A50 (two), B29, B35, D17, D32, E12;
//   arms A37, A41, A46, C9, C11 (after the cannon left them low), E12; all
//   died. A marked Sniper player's death fires their cannon at a random
//   player at once (B35 +9.8 onto the MT; A37, A50, A46, C9, D17 onto a
//   share pair or spread, who then died): fallout. Spreads overlapped in
//   C24 (MT and R1 died); both shares landed together in B23 (four in one,
//   three in the other; three died). A46 and C9 had a player dead at Hello
//   World (no duties: a slot empty all rotation); everyone else killed in
//   the transition was raised in time.
// - Hello World works as the model says. Each player goes Defamation + rot
//   -> Remote -> Stack + rot -> Local; the rot color stays with the duty
//   all pull (defamation red or blue at random). The tower's cast target is
//   its soaker. Each owner hands its rot to the partner who shared its hit
//   (defamation -> Local, stack -> Remote) 0.6-4.0s after the resolution in
//   every clean cycle; the old carriers' rots run out together 27s after
//   they got them and cleanse their defects. A rot's expiry does no damage
//   to its holder; 31578/31579 damage means it clipped someone (B56 +128.0,
//   D10 +107.5, D17 +63.0: each victim died). Fourth cycle: stacks hold
//   three (owner, Remote, Local), defamations only their owner.
// - Uncleansed defects (10 cutoffs), three causes: the holder died before
//   their rot ran out (a dead holder's defect runs its full 10s: A41, B18
//   and D32 to Patch with correct timing, B29 and C11 alone in their stack, C21
//   in a defamation); a late hand-off (B36 4.9s, D10 5.5s, D36 7.1s: the rot
//   ran out after the defect); no hand-off (B56: OT never got the rot).
// - Empty towers (5): both carriers stacked away from their towers (C24),
//   a duty player who never got the rot (C25, D55), the carrier in the
//   other color's tower (E2), both carriers in one tower (E17).
// - Tethers: clean Remote breaks came 1.1-3.5s after the casts, at least
//   0.13s after the resolution's Magic Vulnerability Up ended; Local 1.8-3.5s
//   after Remote; fourth cycle Local at -1.2/-1.3 and Remote +2.2 to +4.5.
//   A Remote pair already apart when the tether appeared broke it before the
//   towers and the whole party died at the resolution (B23 C1, E12 C2, E16
//   C1); B35 broke 0.09s before the vulnerability ended (five died); B45
//   broke Remote with Local in the fourth cycle (eight died); E15's Local
//   pair closed before Remote. Both timeouts (B35, D17) came after deaths.
// - Missed stacks: a Remote player in no stack left its owner alone (B29,
//   C11, C25, D17); the owner died each time.
// - Rots by contact outside a hand-off: D17 +50.3 and E15 +72.1 (swaps),
//   E2 +38.4; none in any clear.
// - Critical Error consumed every Overflow Debugger at the cast (open
//   question 1) and applied no fresh Overflow in any of the 15 pulls that
//   reached it: nothing to detect.
// - Oversampled Wave Cannon (open question 3): one cast per picked player;
//   clean = all eight once (C19 C28 D13 D26 E20). A player picked twice died
//   in 10 of 11 pulls, and 8 of those still cleared. A living player no
//   cannon picked (B66, C17, D24, D42, E27) or a circle over two players
//   (D30, E19) explains the double; B63 C23 D5 had nine casts with nobody
//   left out.
// - Ion Efflux killed B63 (2.5% HP left) and C17 (0.1%).
// Cutoffs (first Raid error) over the 29 P3 wipes: uncleansed defect 10,
// empty tower 5, Patch overlapped 5, collapse 3 (A37 and A50 in the rings,
// B23 after the shares' three deaths and the H1 to Hello World's raidwide),
// resolution killed 3+ 2 (D17, D20), enrage 2, dead at Hello World 2 (A46,
// C9). Every wipe has one; the 13 clears have none.
// Their Majors: the centre (B66) and the Oversampled Wave Cannon doubles.
// Replay (2026-10-18, bNcrLh7Y4dkHxM9q fight 17, a kill; 31561 at 4:36.8):
// players log every 3s through the transition, with an 11s gap over the
// rings (4:44.8-4:55.8), so ring and arm positions can't be checked there.
// Tethers: 224 Local / 225 Remote, 200 / 201 their preparation from the
// Code Smells; the Regression statuses end at the breaks. Tower helpers
// log their spot at the resolution. Loading 1003452 right / 1003453 left.
// Built in replay.ts.
// VOD review 2026-11-01 (user): nbKLdqJkapxmNfzt Pulls 12, 17; rulings in
// expectations/rulings.json (Pull 12's cycle-4 stack unsettled).
// VOD review 2026-11-15 (user): mndNDbvQzyW97qTj Pulls 1, 7, 12, 28; rulings
// in expectations/rulings.json. Unsettled, left as detected and unruled:
// Pull 3 5:31 rot swap ("a car crash", SAM or RDM); Pull 22 6:38 shared blue
// tower (the user leans RDM, who left the south tower's spot, but it is the
// only shared-tower case on disk). Pull 1 7:25 and Pull 13 7:23 monitors: the
// DRK holder "should have been more north" (1.6y / 1.7y south of the SE spot,
// clean max +0.2y): now named (see ffxiv-top3-monitor, HOLDER_SOUTH).
// VOD review 2026-11-06 (user): WtGX1fYHyJMx3Pr7 Pulls 2, 6, 15, 17, 24, 31;
// rulings in expectations/rulings.json. Open: Pull 15 6:25 rot clip was the
// red-rot RDM moving in, not the DNC (one clip on disk shows the signal, not
// built), and that death ended the pull.
// VOD review (2026-10-30, KCX2qW4khczmZ9T1, the user's static: GNB DRK SCH
// SGE MNK SAM DNC RDM):
// - Hand-offs: the taker walks to the holder, the holder stays put. Over
//   176 cycle 1-3 hand-offs in all 15 TOP reports on disk the holder's net
//   move from the resolution (+0.5s) to the hand-off was median 0.1y, p95
//   2.9y, max 5.3y (KCX2 Pull 38 C1). Pull 38 C3 (6:17-6:25): the DNC walked
//   9.9y in to the GNB (6.5s late: "that pass was on the DNC"); the DRK
//   stayed (1.9y) and the SCH walked toward the GNB instead, taking the
//   GNB's red by contact 6:25.8 (SCH 10.2y in 3s, GNB 7.3y) and the DRK's
//   rot ran out unpassed: both on the SCH ("SCH would be responsible for
//   picking up the rot from DRK").
// - Clips, Pull 35 5:43.0 (cycle 1): the SCH took the MNK's red 4.7s after
//   the resolution and stayed 1.5y from it; the RDM took the SAM's blue,
//   then walked from 8.9y to 4.0y of the DRK; the GNB took the DRK's blue
//   at +3.0s, stood 0.1y from it until 1.5s before the expiry, then stepped
//   to 4.9y and was still hit. MNK, DRK and SAM stayed put. "RDM and SCH
//   made the mistakes here": the RDM and SCH clips are theirs; the GNB's is
//   its own too (follow-up: "should have been further north"). Neither Remote pair (GNB/RDM) nor Local broke before the
//   deaths; the timeout came at 5:45.3 with three of the four dead.
// - Transition (Pull 11): the MNK's 4:49 ring death confirmed ("going in far
//   too early for the ring"; no uptime). The 5:01.9 arm deaths (SCH, DNC)
//   after it: "the group is mostly just progging here", no rule.
// - Raises date by Weakness (fru/common.ts raisedAt): Pull 38's SCH, raised
//   0.7s before Hello World but first acting 6.1s later, read as dead at the
//   duty handout and cut the pull at 5:11.1; hjgk42MDf81arFVY Pull 30's SCH
//   the same (5:11.2).
//
// -- RULES IMPLEMENTED --
// ffxiv-top3-avoidable (Major on death, else Minor): rings, arms, centre.
// ffxiv-top3-sniper: at the markers' expiry, all eight alive: a spread over
//   2+ (all named), the two shares together (both holders), an unmarked
//   player in no share.
// ffxiv-top3-tower (targeted: each cycle's four carriers): an empty tower
//   names its color's carrier who didn't take it, or both carriers in one
//   tower; a tower taken without its rot (Wrong Tower).
// ffxiv-top3-rot-pass: when an empty tower or uncleansed defect traces back
//   to a missing or late hand-off, the taker; the holder (the owner whose hit
//   they shared) instead when they walked over HOLDER_MOVED (7y) from the
//   resolution to the hand-off (user, 2026-10-30, KCX2qW4khczmZ9T1 Pull 38
//   6:23.8 / 6:25.8: "The person who takes the rot is the one who should be
//   moving"; the DNC walked 9.9y in, the DRK stayed). Both without positions.
// ffxiv-top3-stack (targeted: Remote players, cycles 1-3): in no stack. Not
//   when every lone stack owner stood in someone else's defamation (user,
//   2026-11-06, WtGX Pull 6 5:58: the MNK in the SCH's defamation took the
//   stack alone; the GNB at its spot "is correct"; Pull 28, no defamation on
//   the MNK, the SCH's miss stands). A lone owner more than OWNER_FAR (14.5y)
//   from the centre is named instead of the Remote player nearest them (user,
//   2026-11-15, Pull 12 5:57: "MNK was wrong, too far from the DRK"): clean
//   owners 10.2-13.9y (229 stacks, 17 reports); lone owners 14.9 (Pull 12),
//   15.1 (WtGX Pull 6), 15.8 (WtGX Pull 28, Pull 3), 15.0 / 14.1 (LG64
//   Pull 48: one named, one stays the partner's). The owner's death on that
//   stack is a raid cutoff "Stack Owner Died Alone" (cycle res +0.1s; Pull 12
//   5:57.8, WtGX Pull 28 moves 8s earlier; both pulls then ran 11s to an
//   Uncleansed Defect). The owner is not in the rule's exposure (Remote only).
// Two rots on one player (raid cutoff "Two Rots on One Player", user,
//   2026-11-15, Pull 28 5:56.6 DRK+MNK: "two rots at the same time is
//   effectively a wipe"): any overlap of red and blue rot on one player. All
//   on disk: MNDN Pull 3 5:31.4 (SAM+RDM), Pull 28 5:56.6 (DRK+MNK), nbKL
//   Pull 10 5:47.5 (DRK+SAM; already over at 5:08.9, 2 dead); the first two
//   wiped 6s / 15s later, no clean hand-off in 176 overlaps the colours. Probe
//   omega-reconfigured-doublerot.js. Pull 3 5:31.4 contact (SAM vs RDM) was
//   VOD-checked and can't be split ("car crash"): both stay named.
// ffxiv-top3-defamation: an extra player in a defamation (the extras; the
//   owner when it hit 3+; both owners when they hit each other, except when
//   only one circle also hit strangers: then that one alone). Owner = the
//   holder in the group, or when that holder is 20y+ from a member and has a
//   circle of their own, a holder whose 0-damage hit (raised, Transcendent)
//   is in the group (user, 2026-11-06, WtGX Pull 15 6:36: the DNC's defamation
//   at r8.5 hit four and the RPR, whose own r16 one hit nobody: "RPR was
//   correct"). Not the extras when the owner missed their own tower and the
//   extras would have been beyond DEFAM_RADIUS (20y) of the empty tower's spot
//   (TOWER_SPOTS): user, 2026-11-15, Pull 7 6:18: DRK late to the west tower,
//   SGE / SAM (21.6y / 22.2y from it) "seemed correct". KCX2 Pull 20 5:40 (post-cutoff) moves the same way.
// ffxiv-top3-patch (targeted: the four tethered players): a Remote break
//   before the towers or before the resolution's vulnerability ended, a Local
//   break within 1s of the Remote one, a fourth-cycle Remote break with the
//   Local pair (both partners named); a timeout with both alive. An early
//   break names the partner who walked TETHER_MOVER (0.3y) further over the 3s
//   before it (user, 2026-11-15, Pull 1 6:01: DRK moved, DNC "does not move";
//   Pull 24 matches: DRK 1.1y vs DNC 0.1y; Pull 1: 0.5y vs 0.0 (weak: positions
//   are logged on events only)); a tie or no positions names both.
//   Q8 (Pull 22 6:38 GNB/RDM Shared a Tower, user leaned RDM went to the
//   wrong tower, GNB right) NOT built: the only shared-tower case on disk.
// ffxiv-top3-rot-clip: a rot explosion on someone else. A victim who took
//   that color in the carrier's last 10s is the new holder and steps away:
//   the victim alone when the carriers stayed within HOLDER_MOVED over the
//   5s before the expiry, the carriers who walked further alone, else both
//   (user, 2026-10-30, KCX2 Pull 35 5:43.0: "RDM and SCH made the
//   mistakes"). Victim and the carrier near them when the victim held no
//   such rot. ffxiv-top3-rot-contact: a rot gained outside a hand-off: a
//   swap names both; else the receiver or the nearest holder, whichever
//   walked further over the 3s before (KCX2 Pull 38 6:25.8: the SCH 10.2y,
//   the GNB 7.3y; the only non-swap contact on disk, so thin), both without
//   positions.
// ffxiv-top3-monitor: a player picked twice, all alive: a circle over two
//   (both; plus any living non-holder tank standing > OWC_TANK_SOUTH (2y)
//   south of a non-holder DNC in that circle: user, 2026-11-01, nbKLdq Pull 17
//   7:20.5 "DNC and WAR should be swapped"), else the living players no
//   cannon picked, else player-less. LAYOUT (learned from 16 reports' clean
//   volleys, snapshot -1s, arena centre 100,100, mirrored in x with the boss
//   side; Loading holders take the four diagonal corners ~(+-10, +-9..12)):
//   the five non-holders fill N (-1,-19), NW (-9,-11), W-N (-18,-5), W-S
//   (-18,5), S (-1,19) in a fixed job order: WHM, caster (RDM/PCT), RPR/VPR/
//   WAR/DRK, DRG, DNC, SCH (no contradiction over ~45 clean pulls; a tank is
//   always north of the DNC). The user's call on Pull 17: SAM belonged NW
//   (north, slightly east of where it stood), WAR and DNC swapped with the DNC
//   at the southern wall spot. SAM's rank is unknown (one report), so only the
//   tank/DNC order is coded; the rest of the order is not.
//   THIS STATIC (user, 2026-11-06, WtGX Pull 17 7:22: DRK east as 3rd
//   non-holder, MNK east late, GNB southwest as 2nd holder; SGE and RPR "on
//   their spots" are not errors): slot order H1 R2 M1 MT OT M2 R1 H2 (the
//   conga; that night SGE RDM RPR GNB DRK MNK DNC SCH; no contradiction over
//   Pulls 17, 24, 31, 32). Non-holders fill N, NW, W-N,
//   W-S, S in it; holders (3) the corners NE, SE, SW in it, boss-R frame
//   (x mirrored for boss L). "Monitor Layout: Off the Spot": more than
//   OWC_OFF_SPOT (5y) from the spot at the snapshot -1s, only when every slot
//   has one certain player (monitorOrder) and 3 hold; replaces the
//   circle-overlap naming.
//   The living players no cannon picked are no longer named (NAME_UNPICKED
//   false; user, 2026-11-15, Pull 1 7:25: SCH and MNK "correct", a holder
//   (DRK) faced its monitor the wrong way, so the cannon cleaved inside; facing
//   isn't logged): player-less "Monitor Picked Twice" unless exactly one
//   holder stands > HOLDER_SOUTH (1.0y) south of the SE holder spot (10,9),
//   boss-R frame: that holder is named "Monitor Holder Too Far South" (user,
//   2026-11-15, Pull 1 7:25 DRK "should have been more north"; Pull 13 7:23
//   "DRK should have been more north to make sure 2 other players get hit,
//   not the GNB's fault"; Pull 27 7:20 GNB same spot, unasked). Measured over
//   18 reports / 77 volleys, probe omega-reconfigured-holderspots.js: clean
//   holders at that spot -5.3..+0.2y in y (n 49), failed volleys +1.5..+1.8y;
//   the other two holder spots are noisy (clean +2.3y, failed +1.7y), unused.
// ffxiv-top3-stack covers cycles 1-3 only; cycle 4's stacks are unchecked. The
//   user could not name who was wrong on nbKLdq Pull 12 6:39.3 (DRK took the
//   4th-cycle stack alone inside the red tower and died; the other stack had
//   RPR/WHM/WAR; SAM and SCH in neither): "the strategy is to use eyes". No
//   attribution, no rule.
// ffxiv-top3-hello-world (Raid): empty tower, uncleansed defect, timeout,
//   missed requirement, an early break that killed 3+, a resolution that
//   killed 3+. ffxiv-top3-transition (Raid): dead 3s after Hello World's
//   cast (when the duties land; the log gives duties to the dead too) or
//   killed by its raidwide (user, 2026-10-24, LG64YVQy2KZbtpN8 Pull 48:
//   "any player dead going into Hello World is effectively unresolvable";
//   B66's MT, raised 0.8s after the cast, was in time). Only the earliest
//   mechanic Raid is kept.
// ffxiv-top3-wall, -enrage (Ion Efflux hits that killed), -called-wipe,
//   -collapse (4 dead, pull over within 20s): the earliest, only before the
//   mechanic Raid.
// Not built: Critical Error (never failed); raw-damage deaths (Hello
// World's raidwide, Patch with correct timing, autos); which partner of a
// tether pair moved (rots use displacement, above); monitor facing (not in
// the log). The monitor layout is built for the user's static only.
//
// -- GUIDE-DERIVED MODEL (2026-10-14) --
// Written before any report was analyzed; VERIFIED AGAINST LOGS above wins.
// Comment-only research, including P2->P3 transition. All failure signals
// are guide-inferred. No local reports were analyzed. Scope: 6.31
// Ultimate script, sync 635. Patch 6.35 (2023-03-07) corrected Omega
// autoattacking during Hello World's Magic Vulnerability Up; launch
// guides/pre-fix pulls can differ in dangerous autoattack overlaps.
// Avoid assuming all "Debugger" buffs have the same removal semantics.
//
// -- SOURCES CHECKED 2026-10-14 --
// [IV] Lavender/Meru: transition, Hello World and two monitor layouts:
// https://www.icy-veins.com/ffxiv/the-omega-protocol-ultimate-phase-3-guide
// [EL] Tuufless: transition death effects, Astoh monitors, debugger use:
// https://ffxiv.tuufless.com/elemental/top/03_omega_reconfigured/
// Author source: github.com/tuufless/FFXIV-Elemental-Raid-Macros,
// main/_elemental/top/03_omega_reconfigured.en.md.
// [TH] LPDU geometry and monitor duties:
// https://thaliak.com/ultimates/top/
// [OCE] North spreads, stack-in/defamation-out movement, own monitors:
// https://materiaraiding.com/resources/visitorsguide
// [SE] Official 6.35 Hello World autoattack correction:
// https://na.finalfantasyxiv.com/lodestone/topics/detail/549b10141c2add85f11595f5ba39127cc0433327
// [CB] Encounter action timeline (artificial phase anchors):
// https://github.com/quisquous/cactbot/blob/main/ui/raidboss/data/06-ew/ultimate/the_omega_protocol.txt
// [BM] Candidate game IDs, tower/monitor geometry and role rotation:
// https://github.com/awgil/ffxiv_bossmod/blob/master/BossMod.Ultimate/Endwalker/Ultimate/TOP/TOPEnums.cs
// Same directory P3HelloWorld.cs and P3OversampledWaveCannon.cs read.
// IDs are decimal game actions, not yet verified FFLogs abilities.
// Raw status IDs usually gain 1000000 in FFLogs; verify by name/stream.
//
// -- SHAPE AND CLOCK --
// Merge follows both P2 deaths; ~32-33s untargetable dodge, then Hello
// World's four iterations, Critical Error, monitors, Ion Efflux enrage.
// Reconfigured reaches 0 HP to advance; P4 reuses/revives this boss actor
// [IV], so an enemy death alone does not imply encounter completion.
// CB offsets from P3 merge anchor (400 is NOT a pull timestamp):
// +14.3/+16.4/+18.4/+20.4 first four-ring sequence;
// +22.4/+24.5/+26.6/+28.7 second sequence;
// +26.4/+28.9 arm sets; +27.3 high-powered/+28.4 sniper (approximate);
// +32.3 targetable, +41.3 Hello World; +64.4/+85.4/+106.5/+127.8
// Latent Defect resolves; Patch times depend on player movement;
// +150.1 Critical Error; +171.4 monitors; +177.4 enrage begins,
// +187.4 Ion Efflux impact (~155s after targetability, not after merge).
// P3 autos 31744 continue during Hello World; MT/ST swaps or sustained
// single-MT plans are both seen in guides. No separate swap debuff.
//
// -- TRANSITION: WAVE REPEATER / COLOSSAL BLOW / CENTER HAZARD --
// Candidates: Wave Repeater casts/damage 31567/31568/31569/31570;
// Colossal Blow cast/damage 31566; center event object 0x1EB821 [BM].
// What happens: lethal center zone; two sets of four outward pulses.
// BM radii: 0-6y circle, then 6-12y, 12-18y, 18-24y donuts.
// Arena radius ~20y, so final ring covers the edge. Floor markings do
// not exactly match the pulse radii [EL]. Three arms per wave, six
// total, positioned around the arena; first three and second three
// explode in order. Colossal Blow radius 11y with ~2s cast [BM].
// Correct play: start outside, enter the just-cleared inner annulus
// before final ring, exit back out; dodge first arms, then enter their
// cleared region for second arms while preserving cannon spots.
// Failure modes:
//   Ring/arm hit -> LOG SIGNAL: resolving damage plus Damage Down/death;
//     FAULT: dodger unless early cannon death forced the situation;
//     CONSEQUENCE: Major for death/Damage Down, else Minor.
//   Early center return -> LOG SIGNAL: center-hazard damage/status or
//     ability-less death while zone remains; FAULT: entrant if known;
//     CONSEQUENCE: Major. Exact hazard spell remains unresolved.
// Removal: hazards resolve/disappear by script; center lasts beyond
// cannon resolution. Guides do not give its exact removal event.
// Not errors: standing in a prior explosion after it resolves, stepping
// between pulses, different arm-gap starting sectors.
//
// -- TRANSITION: SNIPER / HIGH-POWERED SNIPER CANNON --
// Candidates: damage 31571/31572, both 6y circles [BM]; Fodder player
// statuses 3425/3426 respectively; Magic Vulnerability Up on shares.
// What happens: four solo Sniper marks, two High-powered marks, two
// unmarked players. Four spreads and two two-person shares at expiry,
// overlapping the second arm/ring sequence; all eight need shields.
// Correct play: unmarked partners share High-powered; everyone else
// stays clear. EL pairs north/spreads south; IV pairs SW/SE and spreads
// W/NW/NE/E; OCE north spreads. Positions depend on raid convention.
// Failure modes:
//   Spread/share overlap -> LOG SIGNAL: extra 31571/31572 hits and
//     vulnerability/death; FAULT: wrong assigned spot, not automatically
//     all victims; CONSEQUENCE: Major, potentially Raid on early cascade.
//   Missing share -> LOG SIGNAL: one 31572 recipient/high damage;
//     FAULT: absent assigned unmarked helper if known; CONSEQUENCE:
//     Major when lethal. Correctly paired low-HP death is not a mechanic
//     mistake; it belongs to shielding/healing review.
// Removal [EL]: solo mark expiry fires normally; solo carrier death
// immediately fires Sniper at a RANDOM other player. High-powered
// expiry OR death resolves its stack at the carrier. This death
// behavior is guide-derived, not confirmed from FFLogs.
// Not errors: one intended cannon per player, intended partner share,
// north versus south spread layouts, stationary shielding before dodge.
// Death-triggered retarget victims are fallout, not new culprits.
//
// -- HELLO, WORLD: STATUS KEY AND ROTATING DUTIES --
// Candidates: Hello World cast/raidwide 31573; Latent Defect cast 31599.
// Initial preparation auras (3s grace for rot/stack/defamation):
//   Synchronization Code Smell 3436 -> Critical Synchronization 3524;
//   Overflow Code Smell 3437 -> Critical Overflow 3525;
//   Underflow Code Smell 3438 -> Critical Underflow 3526 (red rot);
//   Performance Code Smell 3439 -> Critical Performance 3429 (blue rot);
//   Local Code Smell 3503 -> Local Regression 3529 (red/green tether);
//   Remote Code Smell 3441 -> Remote Regression 3530 (blue tether).
// Cleansing requirements: Latent Defect 3527 requires defamation;
// Latent Synchronization Bug 3434 requires stack (EL gives 70s timer).
// Debuggers: Synchronization 3430, Overflow 3431, Underflow 3432,
// Performance 3433. Distinguish requirement auras from active bugs.
// What happens: two red rot/two blue rot carriers; one color is paired
// with the two defamations, the other with two stacks. Four others form
// one Local pair and one Remote pair. Color-to-AOE pairing stays fixed.
// Four cycles; each has two red/two blue towers (16 towers total).
// Every player progresses through four duties, two players per duty:
//   Defamation+rot -> Remote tether -> Stack+rot -> Local tether
//   -> Defamation+rot (same cycle, different initial entry point).
// Correct play: match CURRENT duty and color, not initial role/job.
// Latent requirements are removed by intentionally receiving the right
// attack, not by a healer dispel. Death removal is not a successful clear.
// Not errors: initial raidwide, receiving the planned defamation/stack,
// gaining a rot from the intended predecessor, planned role changes.
//
// -- HELLO WORLD: COLORED TOWERS AND ROT EXPIRY --
// Candidates: red/blue tower cast/damage 31583/31584 (6y radius);
// empty red/blue penalties 31585/31586; tower player auras Cascading
// Latent Defect 3528 / Latent Performance Defect 3435; their expiry
// wipe actions 31581/31582. Red/blue rot expiry damage 31578/31579 (5y).
// What happens: each tower needs a carrier of matching rot. Soaking
// applies a 10s defect that must be cleansed by matching rot expiry
// while the holder is ALIVE. Rot lasts 27s [EL]; contact gives the next
// holder a fresh timer while the previous carrier still resolves theirs.
// Unlike a baton removed from the old player, transfer does not simply
// erase the old carrier's scheduled explosion. Opposite-color contact
// can overwrite rot unless the receiver has that color's debugger [EL].
// Correct play: carriers take matching-color tower; defamations outer
// edge, stacks inner edge. Tether players wait until carriers are set.
// After tower/stack/defamation hits, pass rot within ~3-4s. Next tower
// is ~21s later; new rot must expire before its tower defect at +31s.
// Original carriers remain isolated through their own expiry; no rot
// transfer on fourth towers, but final rot explosions still happen.
// Failure modes:
//   Empty tower -> LOG SIGNAL: 31585/31586 raid penalty, absent soak;
//     FAULT: matching assigned carrier if known; CONSEQUENCE: Raid
//     with Major for the proven missing carrier.
//   Wrong-color/late rot -> LOG SIGNAL: defect still present at expiry,
//     31581/31582 raid wipe, mismatched aura or rot timer too late;
//     FAULT: wrong soaker or delayed pass pair if reconstructable;
//     CONSEQUENCE: Major plus Raid. Correct tower hit alone is no proof.
//   Accidental transfer/overwrite -> LOG SIGNAL: unexpected rot apply,
//     old color removed before its deadline; FAULT: collision party by
//     movement lanes, ambiguous pair if unresolved; CONSEQUENCE: Major
//     if it breaks cleansing or gives Damage Down, Raid at actual penalty.
//   Rot explosion clips -> LOG SIGNAL: 31578/31579 on non-carrier;
//     FAULT: early movement/nearby player by plan; CONSEQUENCE: Major.
// Removal: expiry explodes, grants color debugger, clears matching
// defect; ordinary dispels are not a solution. EL explicitly requires
// a living carrier. Early-on-death rot detonation is still unverified.
// Not errors: intended rot damage, contact during planned pass, free
// contact once both relevant immunity buffs actually exist.
//
// -- HELLO WORLD: DEFAMATION / STACK AND DEBUGGERS --
// "Defamation" is Critical Overflow Bug, not a separate spell name.
// Candidates: Overflow damage 31575 (20y radius); Synchronization
// damage 31574 (5y shared circle); missed requirements 31577/31576
// (BM lists Damage Down, while guides describe lethal expiry).
// What happens: two defamations and two two-person stacks per cycle.
// Defamation covers its Local tether partner; stack covers its Remote
// tether partner. The hit clears that partner's latent requirement and
// grants them the corresponding active bug for the following cycle.
// Correct play: only the intended tether partner shares the attack;
// keep opposite sides out of the large defamations. Fourth cycle Local
// players AVOID defamations, join the stack area and break tether first.
// They already have Overflow Debugger and must preserve it for Critical
// Error. There is no obligatory rot pass after the fourth cycle.
// Failure modes:
//   Wrong/missed receiver -> LOG SIGNAL: unexpected next bug holder,
//     unresolved latent requirement, 31576/31577; FAULT: absent/misplaced
//     partner or bad aimer by plan; CONSEQUENCE: Major, likely Raid.
//   Extra defamation / overlapping stack -> LOG SIGNAL: multiple damage
//     hits, unexpected active bug or debugger removal; FAULT: position
//     error only when established; CONSEQUENCE: Major and eventual Raid.
// Removal: active bug expiry triggers attack and debugger; hit removes
// latent requirement. EL describes Overflow Debugger consumed by the
// NEXT would-be Overflow application; IV describes lasting immunity.
// Other debugger consumption is not assumed identical to Overflow.
// Not errors: intended split damage, intended defamation receiver,
// fourth-cycle extra stack-side players, preserved immunity.
//
// -- HELLO WORLD: REGRESSION / PATCH --
// Candidates: Patch normal raid damage 31587; failed tether wipe 32505;
// Local/Remote active tether game IDs 224/225 (prep 200/201).
// What happens: Local breaks by approaching; Remote by separating.
// Each break damages the party, with short vulnerability/Ruin lockout.
// Correct play cycles 1-3: transfer rot promptly, Remote pair breaks
// after stack vulnerability ends, Local breaks after Patch lockout ends.
// Fourth: Local breaks first at stack area; Remote waits then separates.
// Failure modes:
//   Too-early/overlapping break -> LOG SIGNAL: two Patch hits inside
//     vulnerability/Ruin interval, Doom/lethal damage; FAULT: initiating
//     pair/individual if movement identifies them; CONSEQUENCE: Major
//     plus Raid when lethal. Both pairs contribute to relative distance.
//   Tether times out -> LOG SIGNAL: 32505 raidwide rather than 31587;
//     FAULT: unresolved pair, callout duties not inherently in damage
//     log; CONSEQUENCE: Raid, Major only on evidenced pair members.
// Removal: proper distance change ends Regression and triggers Patch;
// timeout wipes. Death-triggered breaks and exact stack type unsettled.
// Not errors: repeated expected all-party Patch damage; one-second
// vulnerability/Ruin at each correct break; visible preparation tether.
//
// -- CRITICAL ERROR --
// Candidate cast/raidwide 31588. All players must retain Overflow
// Debugger; Critical Error attempts to apply fresh Overflow to everyone.
// Failure -> LOG SIGNAL: new 3525 after this cast, later 31575 during
// monitors; FAULT: fourth-cycle extra defamation recipient if known;
// CONSEQUENCE: Major plus Raid when overlap cannot be resolved.
// EL: death removes debugger, so raised players also get fresh Overflow;
// that is fallout from the death, not a second independent mechanic error.
// Removal: debugger blocks application and may be consumed; fresh
// Overflow lasts ~21s [EL], lining up with monitors. Not dispellable in
// any referenced plan. Raidwide damage itself is unavoidable/not error.
//
// -- OVERSAMPLED WAVE CANNON / MONITORS --
// Candidates: boss right/left casts 31595/31596; resolving damage 31597
// (7y victim-centered circles); player Loading right/left 3452/3453.
// What happens: one boss half-plane monitor plus three player monitors.
// Each selects TWO random eligible players on its firing side; if too
// few, missing selections are random elsewhere [EL/IV]. Eight intended
// hits total; every player, including each monitor holder, takes one.
// BM models side-selection as a 180-degree half-plane (40y search cone),
// not direct damaging half-room cleaves. Selected targets emit circles.
// Correct play: arrange exactly two eligible players for each monitor,
// spread >7y from other victims, respect left/right relative to facing.
// Monitor holder can be a target of someone else's monitor. Attacks can
// turn the holder at snapshot; controlled facing matters.
// IV same-side: boss takes non-monitor 2/3, all three monitors opposite.
// IV 1/2 split and EL Astoh: two monitors boss-side, one opposite;
// exact numbered positions/facings vary. TH/LPDU likewise has 2+1 split.
// EL conga N->S H1 H2 MT ST D1 D2 D3 D4; count separately among three
// monitors and five non-monitors. EL permits slight angle adjustments;
// OCE uses H1 D3 D1 MT ST D2 D4 H2 and different corner offsets.
// Failure modes:
//   Bad angle/position -> LOG SIGNAL: two monitor hits, extra circle
//     victims, Ruin/Doom/vulnerability or fallback random selection;
//     FAULT: incorrectly aimed holder or misplaced assigned recipient,
//     not merely every double-hit victim; CONSEQUENCE: Major plus Raid.
//   Circle overlap -> LOG SIGNAL: 31597 multiple victim circles;
//     FAULT: wrong spread spacing by layout; CONSEQUENCE: Major.
// Removal: Loading expiry fires monitor; death cleanup not proof of
// resolution. Monitor source owner may not survive into helper damage.
// Not errors: intended monitor damage/debuff, angled Astoh variants,
// same-side versus split layouts, brief GCD hold to preserve facing.
//
// -- STRATEGY AGREEMENT --
// IV/EL/TH agree on four spreads plus two shares in transition, four
// colored-tower rounds with alternating duties, early rot handoffs,
// sequential Patch breaks, final-cycle Local change and eight monitor
// recipients. North/south transition assignments, rot movement lanes,
// conga order and monitor layout differ. OCE keeps MT through Hello
// World while IV recommends a tank swap; neither is a mechanic error.
//
// -- WHAT ENDS A PULL --
// Ion Efflux 31560 completes ~+187.4 merge anchor: Raid DPS failure.
// Empty HW tower, uncleansed tower defect and timed-out tether are
// explicit early Raid penalties. Wrong rotation can doom future towers
// even before the penalty; distinguish confirmed impossibility from risk.
// Transition death can immediately reroute a cannon; monitor double hits
// and post-Critical Error defamations normally wipe. Wall/reset deaths
// after a cutoff are fallout. No player blame for raw healing/mit deaths.
//
// -- OPEN QUESTIONS / SOURCE DISAGREEMENTS FOR LOG VERIFICATION --
// 1. Overflow Debugger: EL single-use versus IV lasting immunity. Which
//    application consumes it? Do other Debuggers also consume on use?
// 2. Patch: IV says two Thrice-come Ruin stacks; EL says one; TH elsewhere
//    refers to Twice-come Ruin. Verify aura IDs, counts, scope and duration.
// 3. Monitors: IV says boss hits "all" on side, EL/TH/BM select two.
//    Confirm two targets plus splash, fallback selection and source owner.
//    EL also describes boss facing east/west later despite initially
//    saying north. Is this monitor direction rather than actor facing?
// 4. Verify solo cannon death retarget and high-powered death explosion;
//    any rot/defect/tether early-on-death effects and their raid fallout?
// 5. BM calls missed latent stack/defamation penalties Damage Down;
//    guides call them fatal. Check 31576/31577 survival and aura effects.
// 6. Exact transfer distance/timer reset, 27s rot / 10s defect / ~21s
//    cycles, final tower counts, fourth-cycle Patch order and grace times?
// 7. TH's monitor conga repeats M1/M2 and omits tanks: apparent typo,
//    not an eight-slot plan. Obtain actual slots, markers and chosen layout.
// 8. Identify center-hazard spell/removal, status namespace and Damage
//    Down on each avoidable, plus actor reuse/phase transition signals.
// 9. SETTLED (user, 2026-10-30 follow-up) KCX2 Pull 35 5:43.0: the GNB's
//    clip by the DRK's blue is the GNB's own ("The GNB should have been
//    further north"), as detected; ruled.
// 10. (2026-10-30) Arm deaths after a ring death (KCX2 Pull 11 5:01.9, SCH
//    and DNC; the user: "Pull is a bit of a mess at this point, since the
//    MNK is dead... mostly just progging"): still each a Major avoidable.
//    No rule built; KCX2 Pull 38's SCH died to an arm 4:59 with nobody dead
//    before and the pull still went to cycle 3, so "fallout after a death"
//    isn't a safe rule yet.
// 11. (2026-10-30) Remote tethers never broken before deaths (Pull 35: GNB
//    and RDM, 6.7s after the cast against clean +1.1-3.5s): the timeout
//    error needs both alive, so no one is named. Unbuilt.

import type { PlayerInfo, PlayerEvent } from "@/types/PlayerInfo";
import type { DeathEvent } from "@/types/DeathEvent";
import type { PullError, EnemyEvent } from "@/types/PullError";
import type { ReportedOccurrence } from "@/lib/mechanics/occurrences";
import { getFFJobAbbr } from "@/lib/ffl-job-data";
import { interpolatePlayerPosition } from "@/lib/mechanics/player-position";
import { detectFFRoles } from "@/lib/mechanics/ffxiv/roles";
import { TOP_CONGA } from "@/lib/mechanics/ffxiv/top/sheet";
import { kFmt, joinNames, playerError, raidMarker, playerlessMinor, clusterByGap, debuffIntervals, type Interval } from "@/lib/mechanics/wow/common";
import { DEATH_EVENT_LAG_MS, PREVIEW_AMOUNT, type Life, bodyHit, buildLife, castsOf, uniq, realAmount, allAlive, resetCluster, diedHoldingDamageDown } from "../fru/common";

export const TOP3_AVOIDABLE_RULE_ID   = "ffxiv-top3-avoidable";
export const TOP3_SNIPER_RULE_ID      = "ffxiv-top3-sniper";
export const TOP3_TRANSITION_RULE_ID  = "ffxiv-top3-transition";
export const TOP3_TOWER_RULE_ID       = "ffxiv-top3-tower";
export const TOP3_ROT_PASS_RULE_ID    = "ffxiv-top3-rot-pass";
export const TOP3_ROT_CONTACT_RULE_ID = "ffxiv-top3-rot-contact";
export const TOP3_ROT_CLIP_RULE_ID    = "ffxiv-top3-rot-clip";
export const TOP3_DEFAMATION_RULE_ID  = "ffxiv-top3-defamation";
export const TOP3_STACK_RULE_ID       = "ffxiv-top3-stack";
export const TOP3_PATCH_RULE_ID       = "ffxiv-top3-patch";
export const TOP3_HELLO_WORLD_RULE_ID = "ffxiv-top3-hello-world";
export const TOP3_MONITOR_RULE_ID     = "ffxiv-top3-monitor";
export const TOP3_WALL_RULE_ID        = "ffxiv-top3-wall";
export const TOP3_ENRAGE_RULE_ID      = "ffxiv-top3-enrage";
export const TOP3_CALLED_WIPE_RULE_ID = "ffxiv-top3-called-wipe";
export const TOP3_COLLAPSE_RULE_ID    = "ffxiv-top3-collapse";

const MERGE          = 31561; // the transition's first cast: Phase 3 starts here
const P4_START       = 31559; // Phase 4's opening cast, after Omega Reconfigured dies
const HELLO_WORLD    = 31573;
// The Code Smells turn into duties this long after the cast.
const HW_DUTY_MS     = 3000;
const LATENT_DEFECT  = 31599; // each Hello World cycle's cast, ~1.1s before the towers
const RINGS          = [31567, 31568, 31569, 31570]; // Wave Repeater's four rings
const COLOSSAL_BLOW  = 31566; // the arms
const CENTER_BLEED   = 1003078; // "Bleeding" from Environment: the lethal centre
const SNIPER         = 31571;
const HP_SNIPER      = 31572;
const SNIPER_FODDER  = 1003425;
const HP_FODDER      = 1003426;
const STACK_HIT      = 31574; // Critical Synchronization Bug
const DEFAM_HIT      = 31575; // Critical Overflow Bug
const MISSED_REQ     = [31576, 31577]; // a latent stack / defamation requirement ran out
const PATCH          = 31587;
const PATCH_TIMEOUT  = 32505;
const STACK_BUG      = 1003524;
const DEFAM_BUG      = 1003525;
const LOCAL          = 1003529;
const REMOTE         = 1003530;
const HW_AURAS       = [1003436, 1003437, 1003438, 1003439, 1003503, 1003441]; // the six Code Smells
const OWC            = 31597; // Oversampled Wave Cannon, one cast per selected player
const OWC_BOSS       = [31595, 31596];
const OWC_LOADING    = [1003452, 1003453]; // monitor holders, right / left
// Non-holders stand N->S tank, then DNC (wall spots y -5/+5, DNC south of any
// tank). Over 16 reports' non-holder tank vs DNC at the snapshot -1s, tank minus
// DNC y: clean -9.2y .. -31.7y (-0.4y worst on an unreviewed pull). Failure +7.5y
// (user, 2026-11-01, Pull 17 7:20.5: WAR and DNC should be swapped). Units 1/100 y.
const OWC_TANK_SOUTH = 200;
// This static's full layout (user, 2026-11-06, WtGX Pull 17 7:22: "DRK should
// have been east, the 3rd non-monitor player; MNK east, late; GNB southwest, the
// second monitor player"). The order is the raid's conga by slot (sheet.ts
// TOP_CONGA: H1 R2 M1 MT OT M2 R1 H2), derived from clean Pull 24 and dirty
// 31/32 plus Pull 17, no contradiction. Non-holders
// fill N, NW, W-N, W-S, S in that order and holders the corners NE, SE, SW (the
// "boss R" frame, x mirrored for boss L; yalms from the centre). Clean
// non-holders stand 0.3-3.3y off their spot (Pulls 24, 31); failures 5.0y
// (Pull 32 MNK, unreviewed), 8.3y (Pull 23 GNB, unreviewed), 18-21y (Pull 17).
// Keyed by slot since 2026-12-22 (it was eight job names, one of them RPR, so
// the SAM pulls never used it): mndNDbvQzyW97qTj's six volleys now go through it
// and put everyone within 4.6y, so no error moved on the 18 reports on disk.
const OWC_ORDER = TOP_CONGA;
// roles.ts can't split M1 from M2 in this fight (its signal is a Dancing Mad
// cast), and the learned conga is cross-pull, out of this detector's reach. The
// static's M2 has always been the MNK; without exactly one, the layout is off
// (nbKLdqJkapxmNfzt's SAM + RPR, and every other static's melee pair).
const OWC_M2_JOB = "Monk";
const OWC_SPOTS_FREE = [[-1, -19], [-9, -11], [-18, -5], [-18, 5], [-1, 19]];
const OWC_SPOTS_HOLD = [[10, -9], [10, 9], [-10, 10]];
const OWC_OFF_SPOT = 5;
const DEFAM_RADIUS = 2000; // a defamation reaches 20y (units 1/100 y)
const ION_EFFLUX     = 31560;

type Color = "red" | "blue";
const COLORS: Color[] = ["red", "blue"];
const COL: Record<Color, { rot: number; defect: number; tower: number; empty: number; uncleansed: number; rotHit: number }> = {
  red:  { rot: 1003526, defect: 1003528, tower: 31583, empty: 31585, uncleansed: 31581, rotHit: 31578 },
  blue: { rot: 1003429, defect: 1003435, tower: 31584, empty: 31586, uncleansed: 31582, rotHit: 31579 },
};
const ROT_NAME: Record<Color, string> = { red: "Critical Underflow Bug (red rot)", blue: "Critical Performance Bug (blue rot)" };

const EPISODE_MS          = 3000;
const RESOLUTION_MS       = 1500;
// A rot handed over later than this after the resolution runs out after the
// next tower's 10s defect (27s rot, 21s cycle, defect at +0.6): clean passes
// 0.6-4.0s; 4.8s (B36), 5.4s (D10) and 6.9s (D36) each left the next defect
// uncleansed. Used only to describe; the failure itself is the penalty.
const LATE_PASS_MS        = 4600;
const PASS_WINDOW_MS      = 8000;
// Cycles 1-3: the Remote pair breaks first, once the resolution's Magic
// Vulnerability Up (1002941, ~0.9s from the hits) is gone. Clean breaks came
// 0.13s (E19 C1, D5 C2) to ~1.5s after it ended, +1.1s to +3.5s after the
// casts; failures: before the towers (B23 C1, E12 C2, E16 C1: the party died
// at the resolution) and 0.09s before it ended (B35 C1, +0.8s: five died to
// the Patch).
const RESOLUTION_VULN     = 1002941;
// Cycle 4: Local breaks first (-1.2/-1.3 in every clear), Remote after:
// clean +2.2 (C17) to +4.5; B45 broke both at -1.3 (six died to Patch).
const REMOTE4_EARLY_MS    = 1000;
// Local after Remote, cycles 1-3: clean gap 1.8s (B56 C3) to 3.5s. Two
// breaks inside one Patch lockout (~1s) stack its Ruin and vulnerability.
const BREAK_GAP_MS        = 1000;
const RAID_DEATHS         = 3;
const CALLED_WIPE_END_MS  = 12_000;
const CALLED_WIPE_COUNT   = 3;
const CALLED_WIPE_WINDOW  = 10_000;
const COLLAPSE_DEAD_COUNT = 4;
const COLLAPSE_END_MS     = 20_000;
const RESET_AFTER_DEATH_MS = 10_000;
const SILENT_HIT_MS       = 3500;
const CONTACT_RANGE       = 800; // centi-yalms: the nearest holder of a jumped rot
const CLIP_RANGE          = 800; // a rot explosion is 5y; positions are interpolated
// Hand-offs: the taker walks to the rot holder; the holder stays put (user,
// 2026-10-30, KCX2 Pull 38 6:17-6:25: "The person who takes the rot is the
// one who should be moving. The DNC should have stayed still and allowed the
// GNB to take the rot"). A holder whose net displacement from the resolution
// (+0.5s) to the hand-off exceeds this walked away from their spot and owns
// the failed hand-off; otherwise the taker does. Clean holders over all 15
// reports on disk (176 cycle 1-3 hand-offs): median 0.1y, p95 2.9y, max 5.3y
// (KCX2 Pull 38 C1); failures: the DNC 9.9y (Pull 38 C3, holder's fault),
// the DRK 2.0y and the MNK 0.4y (Pull 38 C3, Pull 35 C1: taker's fault).
const HOLDER_MOVED        = 700;
/** Name the living players no cannon picked? Off since the Pull 1 VOD check: they were correct, a holder's cannon was aimed wrong. */
const NAME_UNPICKED = false;
/** A monitor holder this far (units 1/100 y) south of the SE holder spot is off it: clean max +0.2y, failures +1.5y. */
const HOLDER_SOUTH = 100;
/** An early tether break: the partner who walked this much further (units 1/100 y) is the mover. */
const TETHER_MOVER = 30;
/** A lone stack owner this far from the arena centre (units 1/100 y) stood off the stack ring. */
const OWNER_FAR = 1450;
/** The four tower spots (N, S, E, W; units 1/100 y, arena centre 10000,10000). */
const TOWER_SPOTS: [number, number][] = [[10000, 8600], [10000, 11400], [11400, 10000], [8600, 10000]];
const MOVE_OPTS           = { windowMs: 2000, maxSpanMs: 3000 };
// A clip by an expiring rot: the carrier's stillness over this long before
// the expiry decides it the same way (the new holder steps away).
const CLIP_LOOKBACK_MS    = 5000;
const ORDINAL = ["first", "second", "third", "fourth"];

const sec = (ms: number) => (ms / 1000).toFixed(1);
const heldAt = (ivs: Interval[], t: number) => ivs.some((i) => i.start <= t && i.end > t);
const names = (ns: string[]) => joinNames(uniq(ns));
/** Net displacement (centi-yalms) between two moments, undefined without positions. */
function movedBy(p: PlayerInfo, from: number, to: number): number | undefined {
  const a = interpolatePlayerPosition(p, from, MOVE_OPTS), b = interpolatePlayerPosition(p, to, MOVE_OPTS);
  return a && b ? Math.hypot(b.x - a.x, b.y - a.y) : undefined;
}
const yd = (cy: number) => `${(cy / 100).toFixed(1)}y`;

/** Phase 3: the transition's first cast to Phase 4's first (or the pull's end). */
function phase3Window(casts: EnemyEvent[]): { start: number; end: number } {
  const start = casts.find((c) => c.abilityId === MERGE)?.timestamp ?? Infinity;
  const end = casts.filter((c) => c.abilityId === P4_START && c.timestamp > start).reduce((m, c) => Math.min(m, c.timestamp), Infinity);
  return { start, end };
}

/** Hits by `ids` on living players in [from, to], grouped by caster and instance. */
function groupsOf(players: PlayerInfo[], life: Life, ids: number[], from: number, to: number): Map<string, { players: PlayerInfo[]; hits: PlayerEvent[] }> {
  const out = new Map<string, { players: PlayerInfo[]; hits: PlayerEvent[] }>();
  for (const p of players) {
    for (const e of p.damageTaken) {
      if (!ids.includes(e.abilityId) || e.timestamp < from || e.timestamp > to || bodyHit(e) || !life.hitAlive(p, e.timestamp)) continue;
      const k = `${e.abilityId}:${e.source ?? "?"}#${e.sourceInstance ?? -1}`;
      const g = out.get(k) ?? { players: [], hits: [] };
      if (!g.players.includes(p)) g.players.push(p);
      g.hits.push(e);
      out.set(k, g);
    }
  }
  return out;
}


// ── Transition ──────────────────────────────────────────────────────────────

type Avoidable = { name: string; hit: string; why: string };
const RING_WHY = "Rings pulse out from the centre in two sets of four: start outside, step in just after each ring, never return to the centre.";
const AVOIDABLE: Record<number, Avoidable> = {
  ...Object.fromEntries(RINGS.map((id) => [id, { name: "Wave Repeater", hit: "Hit by a Wave Repeater ring", why: RING_WHY }])),
  [COLOSSAL_BLOW]: { name: "Colossal Blow", hit: "Hit by an arm's Colossal Blow",
    why: "Arms explode in two sets of three (11y): dodge the first, then move into its cleared area." },
  [CENTER_BLEED]: { name: "Centre Hazard", hit: "Stepped into the lethal centre",
    why: "The centre stays lethal for the whole transition, after the rings." },
};

/** Avoidable hits: no Damage Down in Phase 3, so Major only when it killed. */
function detectAvoidable(players: PlayerInfo[], life: Life, from: number, to: number): PullError[] {
  const errors: PullError[] = [];
  const ids = Object.keys(AVOIDABLE).map(Number);
  for (const p of players) {
    const hits = p.damageTaken.filter((e) => ids.includes(e.abilityId) && e.timestamp >= from && e.timestamp <= to && !bodyHit(e) &&
      life.hitAlive(p, e.timestamp) && (realAmount(e) > 0 || (e.amount ?? 0) >= PREVIEW_AMOUNT));
    for (const g of clusterByGap(hits, (e) => e.timestamp, EPISODE_MS)) {
      const kinds = uniq(g.map((e) => AVOIDABLE[e.abilityId]));
      const total = g.reduce((s, e) => s + realAmount(e), 0);
      const death = life.diedFrom(p, g[g.length - 1].timestamp);
      errors.push(playerError(p, {
        ruleId: TOP3_AVOIDABLE_RULE_ID, severity: death ? "Major" : "Minor", name: `Hit by ${uniq(kinds.map((k) => k.name)).join(" / ")}`,
        description: `${kinds.map((k, i) => (i === 0 ? k.hit : k.hit.charAt(0).toLowerCase() + k.hit.slice(1))).join(", and ")} (${g.length > 1 ? `${g.length} hits, ` : ""}${total > 0 ? kFmt(total) : "lethal"}).${death ? " They died." : ""} ${uniq(kinds.map((k) => k.why)).join(" ")}`,
        timestamp: g[0].timestamp, abilityId: g[0].abilityId, abilityName: g[0].abilityName,
      }));
    }
  }
  return errors;
}

const SNIPER_WHY = "Spreads stand apart; each High-powered share takes its holder plus one unmarked player, clear of the spreads and the other share.";

/**
 * Sniper Cannon at the markers' expiry, with all eight alive (a marked
 * player's death fires their cannon at a random player at once: B35 +9.8,
 * C9, D17, all fallout): a spread that hit two or more names every player
 * in it (C24: MT and R1, both died); two shares on top of each other name
 * both holders (B23: four in one, three in the other, three died); an
 * unmarked player in no share names them.
 */
function detectSniper(players: PlayerInfo[], life: Life, from: number, to: number): PullError[] {
  const expiry = players.flatMap((p) => p.debuffs.filter((e) => (e.abilityId === SNIPER_FODDER || e.abilityId === HP_FODDER) && e.debuffStatus === "removed" && e.timestamp >= from && e.timestamp <= to))
    .map((e) => e.timestamp).sort((a, b) => b - a)[0];
  if (expiry === undefined || !allAlive(players, life, expiry - 500)) return [];
  const holders = (id: number) => players.filter((p) => debuffIntervals(p, id).some((i) => Math.abs(i.end - expiry) <= 500));
  const hp = holders(HP_FODDER), marked = new Set([...hp, ...holders(SNIPER_FODDER)]);
  const spreads = [...groupsOf(players, life, [SNIPER], expiry - 500, expiry + RESOLUTION_MS).values()];
  const shares = [...groupsOf(players, life, [HP_SNIPER], expiry - 500, expiry + RESOLUTION_MS).values()];
  const died = players.filter((p) => p.damageTaken.some((e) => (e.abilityId === SNIPER || e.abilityId === HP_SNIPER) &&
    e.timestamp >= expiry - 500 && e.timestamp <= expiry + RESOLUTION_MS && !bodyHit(e) && life.diedFrom(p, e.timestamp)));
  const outcome = died.length ? ` ${names(died.map((p) => p.name))} died.` : "";
  const sev = died.length ? "Major" : "Minor";
  const errors: PullError[] = [];
  for (const g of spreads.filter((s) => s.players.length >= 2)) {
    for (const p of g.players) {
      errors.push(playerError(p, {
        ruleId: TOP3_SNIPER_RULE_ID, severity: sev, name: "Sniper Cannon Overlap",
        description: `One spread hit ${names(g.players.map((q) => q.name))}; either could be off their spot.${outcome} ${SNIPER_WHY}`,
        timestamp: g.hits[0].timestamp, abilityId: SNIPER, abilityName: "Sniper Cannon",
      }));
    }
  }
  const inShares = (p: PlayerInfo) => shares.filter((g) => g.players.includes(p)).length;
  const together = hp.filter((p) => inShares(p) >= 2);
  if (together.length >= 2) {
    for (const p of together) {
      errors.push(playerError(p, {
        ruleId: TOP3_SNIPER_RULE_ID, severity: sev, name: "Shares Together",
        description: `Both High-powered holders (${names(together.map((q) => q.name))}) stood together, so both shares hit the same players.${outcome} ${SNIPER_WHY}`,
        timestamp: expiry, abilityId: HP_SNIPER, abilityName: "High-Powered Sniper Cannon",
      }));
    }
  }
  for (const p of players.filter((q) => !marked.has(q) && !inShares(q))) {
    if (!shares.length) break;
    errors.push(playerError(p, {
      ruleId: TOP3_SNIPER_RULE_ID, severity: sev, name: "Missed the Share",
      description: `Unmarked but in no High-powered share, so a holder took theirs alone.${outcome} ${SNIPER_WHY}`,
      timestamp: expiry, abilityId: HP_SNIPER, abilityName: "High-Powered Sniper Cannon",
    }));
  }
  // C24: the two spreads each hit both players; one error each.
  return firstPer(errors, (e) => `${e.player}|${e.name}`);
}


// ── Hello World ─────────────────────────────────────────────────────────────

/** One Hello World cycle as names. */
type Cycle = {
  k: number;                       // 1..4
  res: number;                     // the tower / defamation / stack casts
  defam: string[]; stack: string[]; // the cycle's owners
  local: string[]; remote: string[]; // tethered this cycle
  rot: Map<string, Color[]>;       // rot held at the casts
  towers: { color: Color; players: PlayerInfo[] }[];
  defams: { owner?: string; players: PlayerInfo[]; hits: PlayerEvent[] }[];
  stacks: { owner?: string; players: PlayerInfo[]; hits: PlayerEvent[] }[];
};

function readCycles(players: PlayerInfo[], life: Life, casts: EnemyEvent[], start: number, end: number): Cycle[] {
  const lds = castsOf(casts, LATENT_DEFECT, end).filter((c) => c.timestamp > start);
  const rots = new Map(players.map((p) => [p.name, { red: debuffIntervals(p, COL.red.rot), blue: debuffIntervals(p, COL.blue.rot) }]));
  return lds.map((ld, i) => {
    const res = casts.find((c) => [COL.red.tower, COL.blue.tower, STACK_HIT, DEFAM_HIT].includes(c.abilityId) && c.timestamp > ld.timestamp && c.timestamp - ld.timestamp <= 2500)?.timestamp ?? ld.timestamp + 1100;
    const holding = (id: number) => players.filter((p) => heldAt(debuffIntervals(p, id), res - 1000)).map((p) => p.name);
    const tethered = (id: number) => players.filter((p) => debuffIntervals(p, id).some((iv) => iv.start >= ld.timestamp - 2000 && iv.start <= res + 500)).map((p) => p.name);
    const rot = new Map<string, Color[]>();
    for (const p of players) {
      const r = rots.get(p.name)!;
      const held = COLORS.filter((c) => heldAt(r[c], res));
      if (held.length) rot.set(p.name, held);
    }
    // Owner of a hit group: the bug holder in it. With two holders in one group
    // (4th cycle: each hit the other) it is the one whose circle reaches the
    // rest of the group (smallest max distance to the non-holders), the other
    // holder owning the group left over (user, 2026-11-06, WtGX Pull 15 6:36:
    // the DNC's defamation at r8.5 hit four; the RPR's at r16 hit no one).
    const owned = (id: number, bug: number, radius?: number) => {
      const gs = [...groupsOf(players, life, [id], res - 300, res + RESOLUTION_MS).values()].map((g) => ({
        ...g, owner: g.players.find((p) => heldAt(debuffIntervals(p, bug), res - 1000))?.name,
      }));
      const taken = new Set<string>();
      const at = (p: PlayerInfo) => interpolatePlayerPosition(p, res + 600, { windowMs: 2000, maxSpanMs: 3000 });
      const all = players.filter((p) => heldAt(debuffIntervals(p, bug), res - 1000));
      for (const g of [...gs].sort((a, b) => b.players.length - a.players.length)) {
        // A holder can be missing from its own group (the raised DNC under
        // Transcendent takes 0 damage and reads dead): any holder counts, and
        // one whose 20y circle can't reach every member isn't the owner.
        const reach = (h: PlayerInfo) => { const a = at(h); return Math.max(0, ...g.players.filter((o) => o !== h).map((o) => { const b = at(o); return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity; })); };
        const fits = radius === undefined ? [] : all.filter((h) => !g.players.includes(h) && reach(h) <= radius && h.damageTaken.some((e) => e.abilityId === id && g.hits.some((x) => x.sourceInstance === e.sourceInstance && x.source === e.source)));
        const free = fits.filter((h) => !taken.has(h.name));
        const def = all.find((h) => h.name === g.owner);
        // ...and only when the default owner is accounted for by a circle of
        // their own (WtGX Pull 15: the RPR's, hitting only itself).
        if (free.length && def && reach(def) > (radius ?? 0) && gs.some((o) => o !== g && o.players.includes(def))) {
          g.owner = [...free].sort((a, b) => reach(a) - reach(b))[0].name;
        }
        if (g.owner) taken.add(g.owner);
      }
      return gs;
    };
    const towers = COLORS.flatMap((c) => [...groupsOf(players, life, [COL[c].tower], res - 300, res + RESOLUTION_MS).values()].map((g) => ({ color: c, players: g.players })));
    return {
      k: i + 1, res, defam: holding(DEFAM_BUG), stack: holding(STACK_BUG), local: tethered(LOCAL), remote: tethered(REMOTE),
      rot, towers, defams: owned(DEFAM_HIT, DEFAM_BUG, DEFAM_RADIUS), stacks: owned(STACK_HIT, STACK_BUG),
    };
  });
}

const TOWER_WHY = "Rot carriers with a defamation or stack take their rot's color tower; the rot expiring on them, alive, cleanses its defect.";
const PASS_WHY = "Defamations pass rot to their Local partner, stacks to their Remote, within ~3s; one taken over ~4.6s late can't cleanse the next defect.";
const STACK_WHY = "The stack hit clears the Remote partner's requirement and hands them the next stack; unhit, that stack goes missing.";
const DEFAM_WHY = "Defamations go to the edge with only their Local partner inside 20y (4th cycle: nobody).";
const PATCH_WHY = "Remote breaks after the stack vuln, Local ~2s later (cycle 4: Local first).";
const CLIP_WHY = "An expiring rot explodes on its holder (5y): split apart after a hand-off.";
const CONTACT_WHY = "Rots jump on contact; carriers keep clear outside planned hand-offs.";

/** The defamation's rot color in this pull, from the first cycle's owners. */
function defamColor(cycles: Cycle[]): Color | undefined {
  const c1 = cycles[0];
  if (!c1) return undefined;
  const held = c1.defam.flatMap((n) => c1.rot.get(n) ?? []);
  return COLORS.find((c) => held.filter((x) => x === c).length > held.length / 2);
}

/** Who should have passed `color` to `receiver` at the cycle before `cy`: the owner of the hit they shared. */
function passGiver(cycles: Cycle[], cy: Cycle, receiver: string, color: Color, dColor: Color | undefined): string | undefined {
  const prev = cycles[cy.k - 2];
  if (!prev || !dColor) return undefined;
  const groups = color === dColor ? prev.defams : prev.stacks;
  return groups.find((g) => g.owner && g.owner !== receiver && g.players.some((p) => p.name === receiver))?.owner
    // Missed the shared hit: the owner whose group lacked its partner.
    ?? groups.find((g) => g.owner && g.players.length === 1)?.owner;
}

type HWOut = { errors: PullError[]; raids: PullError[] };

function detectHelloWorld(players: PlayerInfo[], life: Life, deaths: DeathEvent[], casts: EnemyEvent[], cycles: Cycle[], start: number, end: number, occurrences?: ReportedOccurrence[]): HWOut {
  const errors: PullError[] = [];
  const raids: PullError[] = [];
  const byName = new Map(players.map((p) => [p.name, p]));
  const P = (n: string) => byName.get(n)!;
  const dColor = defamColor(cycles);
  const dutyColor = (cy: Cycle, n: string): Color | undefined => !dColor ? undefined : cy.defam.includes(n) ? dColor : cy.stack.includes(n) ? (dColor === "red" ? "blue" : "red") : undefined;
  const rotIv = (n: string, c: Color) => debuffIntervals(P(n), COL[c].rot);
  const passError = (cy: Cycle, receiver: string, color: Color, why: string, t: number) => {
    const giver = passGiver(cycles, cy, receiver, color, dColor);
    // Who failed it: the holder if they walked off their spot during the
    // hand-off window (HOLDER_MOVED), else the taker; both without positions.
    const prev = cycles[cy.k - 2];
    let blamed = uniq([receiver, ...(giver ? [giver] : [])]);
    let who = `Hand-off between ${giver ? names([giver, receiver]) : receiver}; either could have missed it.`;
    if (giver && prev) {
      const from = prev.res + 500;
      const held = rotIv(giver, color).find((iv) => iv.start <= prev.res && iv.end > prev.res);
      const to = Math.min(t > prev.res ? t : Infinity, held?.end ?? Infinity, prev.res + PASS_WINDOW_MS);
      const m = life.alive(P(giver), to) ? movedBy(P(giver), from, to) : undefined;
      if (m !== undefined && m > HOLDER_MOVED) {
        blamed = [giver];
        who = `${giver} held the rot but walked ${yd(m)} off their spot during the hand-off; the holder stays put and ${receiver} comes to them.`;
      } else if (m !== undefined) {
        blamed = [receiver];
        who = `${giver} held the rot in place (moved ${yd(m)}); ${receiver}, the taker, had to walk to them and take it in time.`;
      }
    }
    for (const n of blamed) {
      errors.push(playerError(P(n), {
        ruleId: TOP3_ROT_PASS_RULE_ID, severity: "Major", name: "Rot Hand-off Failed",
        description: `${why} ${who} ${PASS_WHY}`,
        timestamp: t, abilityId: COL[color].rot, abilityName: ROT_NAME[color],
      }));
    }
  };

  for (const cy of cycles) {
    const nth = ORDINAL[cy.k - 1] ?? `${cy.k}th`;
    const aliveAt = (n: string) => life.alive(P(n), cy.res - 500);
    const missedOwn = new Set<string>(); // carriers whose own tower went empty (below)

    // Towers: who carried each color with a duty, and who was in each tower.
    for (const c of COLORS) {
      const expected = [...cy.rot].filter(([n, cs]) => cs.includes(c) && dutyColor(cy, n) === c).map(([n]) => n);
      occurrences?.push({ mechanicKey: TOP3_TOWER_RULE_ID, timestamp: cy.res, players: expected });
      const empty = casts.find((x) => x.abilityId === COL[c].empty && x.timestamp >= cy.res - 500 && x.timestamp <= cy.res + RESOLUTION_MS);
      if (!empty) continue;
      const inC = new Set(cy.towers.filter((t) => t.color === c).flatMap((t) => t.players.map((p) => p.name)));
      const missing = expected.filter((n) => aliveAt(n) && !inC.has(n));
      const shared = cy.towers.filter((t) => t.color === c && t.players.filter((p) => expected.includes(p.name)).length >= 2).flatMap((t) => t.players.map((p) => p.name)).filter((n) => expected.includes(n));
      const parts: string[] = [];
      if (missing.length) {
        for (const n of missing) {
          missedOwn.add(n);
          const other = cy.towers.find((t) => t.color !== c && t.players.some((p) => p.name === n));
          errors.push(playerError(P(n), {
            ruleId: TOP3_TOWER_RULE_ID, severity: "Major", name: `Missed the ${c === "red" ? "Red" : "Blue"} Tower`,
            description: `Carried the ${c} rot with a ${dutyColor(cy, n) === dColor ? "defamation" : "stack"} in the ${nth} cycle but ${other ? `stood in a ${other.color} tower` : "took no tower"}, so a ${c} tower went empty (unresolvable). ${TOWER_WHY}`,
            timestamp: cy.res, abilityId: COL[c].tower, abilityName: c === "red" ? "Cascading Latent Defect" : "Latent Performance Defect",
          }));
        }
        parts.push(`${names(missing)} didn't take it`);
      } else if (shared.length >= 2) {
        for (const n of shared) {
          errors.push(playerError(P(n), {
            ruleId: TOP3_TOWER_RULE_ID, severity: "Major", name: "Shared a Tower",
            description: `Both ${c} carriers (${names(shared)}) took the same ${c} tower in the ${nth} cycle, leaving the other empty. ${TOWER_WHY}`,
            timestamp: cy.res, abilityId: COL[c].tower, abilityName: c === "red" ? "Cascading Latent Defect" : "Latent Performance Defect",
          }));
        }
        parts.push(`${names(shared)} both stood in the other one`);
      } else {
        // A duty player without the rot: the previous cycle's hand-off, unless
        // they were dead for it (or for Hello World itself).
        const dutyNoRot = [...cy.defam, ...cy.stack].filter((n) => dutyColor(cy, n) === c && !(cy.rot.get(n) ?? []).includes(c));
        for (const n of dutyNoRot) {
          const prev = cycles[cy.k - 2];
          if (prev && aliveAt(n) && life.alive(P(n), prev.res + 1000)) {
            passError(cy, n, c, `${n} had the ${nth} cycle's ${dutyColor(cy, n) === dColor ? "defamation" : "stack"} but never got the ${c} rot, so no one could take a ${c} tower.`, cy.res);
            parts.push(`${n} never got the ${c} rot`);
          } else parts.push(`${n} had no ${c} rot (dead for the hand-off)`);
        }
        const dead = expected.filter((n) => !aliveAt(n));
        if (dead.length) parts.push(`${names(dead)} ${dead.length > 1 ? "were" : "was"} dead`);
        if (expected.length + dutyNoRot.length < 2 && !dutyNoRot.length) parts.push("a carrier was missing (dead when Hello World handed out the duties)");
      }
      raids.push(raidMarker(TOP3_HELLO_WORLD_RULE_ID, `${c === "red" ? "Red" : "Blue"} Tower Empty`,
        `A ${c} tower went empty in Hello World's ${nth} cycle${parts.length ? ` (${parts.join("; ")})` : ""}. Unresolvable; treated as the cutoff.`,
        cy.res, COL[c].empty, c === "red" ? "Cascading Latent Defect" : "Latent Performance Defect"));
    }

    // Stacks (cycles 1-3): a Remote player in no stack.
    if (cy.k <= 3) {
      occurrences?.push({ mechanicKey: TOP3_STACK_RULE_ID, timestamp: cy.res, players: cy.remote });
      const inStack = new Set(cy.stacks.flatMap((g) => g.players.map((p) => p.name)));
      const alone = cy.stacks.filter((g) => g.players.length === 1 && g.owner).map((g) => g.owner!);
      // A stack owner who stood in another's defamation was off the layout: the
      // stack miss is theirs (their Stood in a Defamation), not the partner's
      // who waited at the spot (user, 2026-11-06, WtGX Pull 6 5:58: GNB correct,
      // MNK in the SCH's defamation took the stack alone; Pull 28, SCH misses
      // with the MNK in no defamation: still the partner's).
      const offLayout = (o: string) => cy.defams.some((d) => d.owner !== o && d.players.some((p) => p.name === o) && !(cy.k <= 3 && cy.local.includes(o)));
      const ownerOff = alone.length > 0 && alone.every(offLayout);
      // A lone owner far off the stack ring is the one who missed: the partner
      // stood where the stack goes (user, 2026-11-15, Pull 12 5:57: "MNK was
      // wrong, too far away from the DRK; the DRK was properly positioned").
      // The Remote player's owner is the nearest lone owner. Clean owners
      // stand 10.2-13.9y from the centre (229 stacks, 17 reports, p95 13.3);
      // lone owners 14.9 (Pull 12), 15.1 (WtGX Pull 6), 15.8 (WtGX Pull 28,
      // MNDN Pull 3); LG64 Pull 48's two lone owners 15.1 / 14.1.
      const ringR = (n: string) => { const q = interpolatePlayerPosition(P(n), cy.res + 600, MOVE_OPTS); return q ? Math.hypot(q.x - 10000, q.y - 10000) : undefined; };
      const ownerFor = (n: string) => {
        const q = interpolatePlayerPosition(P(n), cy.res + 600, MOVE_OPTS);
        if (!q) return undefined;
        return alone.map((o) => ({ o, q: interpolatePlayerPosition(P(o), cy.res + 600, MOVE_OPTS) })).filter((x) => x.q)
          .map((x) => ({ o: x.o, d: Math.hypot(x.q!.x - q.x, x.q!.y - q.y) })).sort((a, b) => a.d - b.d)[0]?.o;
      };
      const farOwners = new Set<string>();
      for (const n of cy.remote.filter((x) => aliveAt(x) && !inStack.has(x) && life.hitAlive(P(x), cy.res + 600) && !ownerOff)) {
        const ownerDied = alone.filter((o) => life.diedFrom(P(o), cy.res));
        const own = ownerFor(n);
        if (own && (ringR(own) ?? 0) > OWNER_FAR) {
          if (farOwners.has(own) || !aliveAt(own)) continue;
          farOwners.add(own);
          errors.push(playerError(P(own), {
            ruleId: TOP3_STACK_RULE_ID, severity: "Major", name: "Missed the Stack",
            description: `Took the ${nth} cycle's stack ${yd(ringR(own)!)} from the centre (the stack ring is 10-14y), too far from ${n}, who was left in no stack${ownerDied.includes(own) ? "; they died" : ""}. ${STACK_WHY}`,
            timestamp: cy.res, abilityId: STACK_HIT, abilityName: "Critical Synchronization Bug",
          }));
          continue;
        }
        errors.push(playerError(P(n), {
          ruleId: TOP3_STACK_RULE_ID, severity: "Major", name: "Missed the Stack",
          description: `Remote-tethered in the ${nth} cycle but in no stack${alone.length ? `: ${names(alone)} took theirs alone${ownerDied.length ? " and died" : ""}` : ""}. ${STACK_WHY}`,
          timestamp: cy.res, abilityId: STACK_HIT, abilityName: "Critical Synchronization Bug",
        }));
      }
      // The lone owner's death ends the pull (user, 2026-11-15, Pull 12 5:57:
      // "the pull is over on MNK death"): their rot and the next stack go
      // with them, and the Uncleansed Defect / tether penalties follow.
      if (!ownerOff) {
        for (const o of alone) {
          const dead = life.diedFrom(P(o), cy.res);
          if (dead && cy.remote.some((x) => !inStack.has(x) && aliveAt(x))) {
            raids.push(raidMarker(TOP3_HELLO_WORLD_RULE_ID, "Stack Owner Died Alone",
              `${o} took the ${nth} cycle's stack alone, their partner in no stack, and died. Unresolvable; treated as the cutoff.`,
              cy.res + 100, STACK_HIT, "Critical Synchronization Bug"));
          }
        }
      }
    }

    // Tower spots (centre 100,100; N/S/E/W at 14y) nobody stood in: the empty ones.
    const emptySpots = (() => {
      const taken = new Set<number>();
      for (const t of cy.towers) for (const p of t.players) {
        const q = interpolatePlayerPosition(p, cy.res, MOVE_OPTS);
        if (!q) continue;
        let best = 0, bd = Infinity;
        TOWER_SPOTS.forEach((s, i) => { const d = Math.hypot(q.x - s[0], q.y - s[1]); if (d < bd) { bd = d; best = i; } });
        taken.add(best);
      }
      return TOWER_SPOTS.filter((_, i) => !taken.has(i));
    })();
    const beyondEmptyTowers = (p: PlayerInfo) => {
      const q = interpolatePlayerPosition(p, cy.res + 600, MOVE_OPTS);
      return !!q && emptySpots.length > 0 && emptySpots.every((s) => Math.hypot(q.x - s[0], q.y - s[1]) > DEFAM_RADIUS);
    };

    // Defamations: anyone besides the owner and (cycles 1-3) one Local partner.
    const defamErrs: PullError[] = [];
    for (const g of cy.defams) {
      if (!g.owner) continue;
      const partner = cy.k <= 3 ? g.players.find((p) => cy.local.includes(p.name) && p.name !== g.owner) : undefined;
      const extra = g.players.filter((p) => p.name !== g.owner && p !== partner);
      if (!extra.length) continue;
      // An owner who missed their own tower was not at the edge spot the
      // defamation is planned for: victims who would have been beyond 20y of
      // the empty tower had the owner stood in it are not at fault (user,
      // 2026-11-15, Pull 7 6:18: DRK late to the west tower, SGE/SAM 21.6y /
      // 22.2y from it "seemed correct").
      if (missedOwn.has(g.owner) && extra.every(beyondEmptyTowers)) continue;
      const died = uniq(cy.defams.flatMap((d) => d.players).filter((p) => life.diedFrom(p, cy.res)));
      const sev = died.length ? "Major" : "Minor";
      const outcome = died.length ? ` ${names(died.map((p) => p.name))} died.` : "";
      // Owners standing in each other's circle: when only one of the circles
      // also reached other players (a stranger beyond the owner pair and the
      // Local partner), that owner alone is at fault and the other, whose
      // circle hit only the intruder, is correct (user, 2026-11-06, WtGX Pull 15
      // 6:36.2: the DNC's r8.5 defamation hit GNB/DRK/MNK/RDM and the RPR; the
      // RPR's r16 one reached no one: "RPR was correct").
      const reach = (d: { owner?: string; players: PlayerInfo[] }) => d.players.filter((p) => p.name !== d.owner && !cy.defam.includes(p.name) && !(cy.k <= 3 && cy.local.includes(p.name))).length;
      const pairOwners = extra.filter((p) => cy.defam.includes(p.name));
      const otherReach = pairOwners.map((o) => cy.defams.find((d) => d.owner === o.name)).filter((d): d is NonNullable<typeof d> => !!d).map(reach);
      const pairKnown = pairOwners.length > 0 && otherReach.length === pairOwners.length;
      if (pairKnown && reach(g) === 0 && otherReach.some((r) => r > 0)) continue;
      const owners = pairKnown && reach(g) > 0 && otherReach.every((r) => r === 0) ? [] : pairOwners;
      const blamed = owners.length ? [P(g.owner), ...owners] : extra.length >= RAID_DEATHS ? [P(g.owner)] : extra;
      for (const p of blamed) {
        const desc = owners.length
          ? `The ${nth} cycle's defamations (${names([g.owner, ...owners.map((q) => q.name)])}) stood together and hit each other${extra.length > owners.length ? ` and ${names(extra.filter((q) => !owners.includes(q)).map((q) => q.name))}` : ""}.`
          : extra.length >= RAID_DEATHS ? `Took their ${nth}-cycle defamation into the group: it hit ${names(extra.map((q) => q.name))}.`
          : `Stood in ${g.owner}'s ${nth}-cycle defamation${partner ? ` (only ${partner.name} belonged in it)` : ""}.`;
        defamErrs.push(playerError(p, {
          ruleId: TOP3_DEFAMATION_RULE_ID, severity: sev, name: owners.length ? "Defamations Together" : extra.length >= RAID_DEATHS ? "Defamation Into the Group" : "Stood in a Defamation",
          description: `${desc}${outcome} ${DEFAM_WHY}`,
          timestamp: cy.res, abilityId: DEFAM_HIT, abilityName: "Critical Overflow Bug",
        }));
      }
    }
    errors.push(...firstPer(defamErrs, (e) => `${e.player}`));

    // Tethers: breaks out of order.
    occurrences?.push({ mechanicKey: TOP3_PATCH_RULE_ID, timestamp: cy.res, players: [...cy.remote, ...cy.local] });
    const breakOf = (pair: string[], id: number) => {
      if (pair.length !== 2 || !pair.every(aliveAt)) return undefined;
      const ends = pair.map((n) => debuffIntervals(P(n), id).find((iv) => iv.start >= cy.res - 3500 && iv.start <= cy.res + 500)?.end ?? Infinity);
      const t = Math.min(...ends);
      // A tether that ended at a member's death broke because of it.
      if (pair.some((n) => deaths.some((d) => d.player === n && t >= d.timestamp - 1500 && t <= d.timestamp + 300))) return undefined;
      return t === Infinity ? undefined : t;
    };
    const rmT = breakOf(cy.remote, REMOTE), lT = breakOf(cy.local, LOCAL);
    const vulnUp = (t: number) => players.some((p) => debuffIntervals(p, RESOLUTION_VULN).some((iv) => iv.start <= cy.res + 700 && iv.end > cy.res && iv.end > t));
    const early: { pair: string[]; t: number; what: string }[] = [];
    if (cy.k <= 3) {
      if (rmT !== undefined && (rmT < cy.res || vulnUp(rmT))) {
        early.push({ pair: cy.remote, t: rmT, what: rmT < cy.res
          ? `broke the Remote tether ${sec(cy.res - rmT)}s before the ${nth} cycle's towers (never together), so Patch hit mid-resolution`
          : `broke the Remote tether ${sec(rmT - cy.res)}s after the ${nth} cycle's towers, before the stack's vuln wore off` });
      } else if (rmT !== undefined && lT !== undefined && lT - rmT < BREAK_GAP_MS) {
        early.push({ pair: cy.local, t: lT, what: `closed the Local tether ${lT < rmT ? "before" : `${sec(lT - rmT)}s after`} the Remote break in the ${nth} cycle, inside the first Patch's lockout` });
      }
    } else if (rmT !== undefined && rmT - cy.res < REMOTE4_EARLY_MS) {
      early.push({ pair: cy.remote, t: rmT, what: `broke the Remote tether ${rmT < cy.res ? `${sec(cy.res - rmT)}s before` : `${sec(rmT - cy.res)}s after`} the fourth cycle's towers, with the Local pair (Remote goes second here)` });
    }
    for (const x of early) {
      const killed = uniq(players.flatMap((p) => p.damageTaken.filter((e) => !bodyHit(e) && life.diedFrom(p, e.timestamp) && (
        (e.abilityId === PATCH && e.timestamp >= x.t && e.timestamp <= x.t + 3000) ||
        (x.t < cy.res && [COL.red.tower, COL.blue.tower, STACK_HIT, DEFAM_HIT].includes(e.abilityId) && e.timestamp >= cy.res && e.timestamp <= cy.res + RESOLUTION_MS))).map(() => p)));
      // The partner who walked further over the 3s before the break moved it
      // early; the other stood still (user, 2026-11-15, Pull 1 6:01: "the DRK
      // is moving too early, causing the break too fast; the DNC does not move
      // until the time is right"). Over the 3s before the break: Pull 1 DRK
      // 0.5y vs DNC 0.0; Pull 24 DRK 2.3 vs DNC 0.0; Pull 12 DRK 2.2 vs RDM
      // 0.0 (positions are sparse: logged only on events); no clean case to
      // set a clean extreme, so any lead of TETHER_MOVER (0.3y) counts and
      // positions missing or a tie name both.
      const mv = x.pair.map((n) => movedBy(P(n), x.t - 3000, x.t));
      const lead = mv.length === 2 && mv[0] !== undefined && mv[1] !== undefined && Math.abs(mv[0] - mv[1]) >= TETHER_MOVER ? (mv[0] > mv[1] ? 0 : 1) : -1;
      for (const [i, n] of x.pair.entries()) {
        if (lead >= 0 && i !== lead) continue;
        errors.push(playerError(P(n), {
          ruleId: TOP3_PATCH_RULE_ID, severity: killed.length ? "Major" : "Minor", name: "Tether Broken Too Early",
          description: `${names(x.pair)} ${x.what}.${killed.length >= RAID_DEATHS ? ` ${killed.length} died.` : killed.length ? ` Died: ${names(killed.map((p) => p.name))}.` : ""} ${lead >= 0 ? `${n} walked ${yd(mv[lead]!)} over the 3s before the break, ${x.pair[1 - lead]} ${yd(mv[1 - lead]!)}; the one who moves early is at fault.` : "Either may have moved."} ${PATCH_WHY}`,
          timestamp: x.t, abilityId: PATCH, abilityName: "Patch",
        }));
      }
      if (killed.length >= RAID_DEATHS) {
        raids.push(raidMarker(TOP3_HELLO_WORLD_RULE_ID, "Patch Overlapped",
          `The early tether break in Hello World's ${nth} cycle killed ${killed.length} (${names(killed.map((p) => p.name))}). Unresolvable; treated as the cutoff.`,
          x.t, PATCH, "Patch"));
      }
    }

    // A resolution that killed several (defamations together, missing stack partners...).
    const resKilled = uniq(players.flatMap((p) => p.damageTaken.filter((e) => [COL.red.tower, COL.blue.tower, STACK_HIT, DEFAM_HIT].includes(e.abilityId) &&
      e.timestamp >= cy.res && e.timestamp <= cy.res + RESOLUTION_MS && !bodyHit(e) && life.diedFrom(p, e.timestamp)).map(() => p)));
    if (resKilled.length >= RAID_DEATHS) {
      raids.push(raidMarker(TOP3_HELLO_WORLD_RULE_ID, "Hello World Resolution Failed",
        `Hello World's ${nth} cycle killed ${resKilled.length} (${names(resKilled.map((p) => p.name))}) at the towers, defamations and stacks. Unresolvable; treated as the cutoff.`,
        cy.res + 600, DEFAM_HIT, "Critical Overflow Bug"));
    }
  }

  // Uncleansed defects: whose defect ran its full 10s, and why.
  for (const c of COLORS) {
    const pens = castsOf(casts, COL[c].uncleansed, end).filter((x) => x.timestamp > start);
    for (const pen of clusterByGap(pens, (x) => x.timestamp, 2000).map((g) => g[0])) {
      const t = pen.timestamp;
      const cy = cycles.find((x) => t - x.res >= 9000 && t - x.res <= 12_000);
      const parts: string[] = [];
      for (const p of players) {
        const def = debuffIntervals(p, COL[c].defect).find((iv) => iv.start >= t - 11_000 && iv.start <= t - 9000 && iv.end >= t - 300);
        if (!def) continue;
        const rot = rotIv(p.name, c).find((iv) => iv.start <= def.start + 500 && iv.end > def.start - 500);
        const until = Math.min(rot?.end ?? t, t);
        if (!life.alive(p, until - 100)) { parts.push(`${p.name} died before their ${c} rot ran out`); continue; }
        if (!rot) {
          if (cy && dutyColor(cy, p.name) === c && cy.k > 1) {
            passError(cy, p.name, c, `${p.name} took a ${c} tower in the ${ORDINAL[cy.k - 1]} cycle without ever getting the ${c} rot, so nothing could cleanse its defect.`, cy.res);
            parts.push(`${p.name} never got the ${c} rot`);
          } else {
            errors.push(playerError(p, {
              ruleId: TOP3_TOWER_RULE_ID, severity: "Major", name: "Wrong Tower",
              description: `Took a ${c} tower${cy ? ` in the ${ORDINAL[cy.k - 1]} cycle` : ""} without a ${c} rot, so nothing could cleanse its defect. ${TOWER_WHY}`,
              timestamp: def.start, abilityId: COL[c].tower, abilityName: c === "red" ? "Cascading Latent Defect" : "Latent Performance Defect",
            }));
            parts.push(`${p.name} took a ${c} tower without the ${c} rot`);
          }
        } else if (rot.end > t - 300 && cy && cy.k > 1) {
          const prev = cycles[cy.k - 2];
          passError(cy, p.name, c, `${p.name} got the ${c} rot ${sec(rot.start - prev.res)}s after the ${ORDINAL[cy.k - 2]} cycle's resolution (clean hand-offs 0.6-4.0s), so it ran out after their next tower's defect.`, rot.start);
          parts.push(`${p.name}'s ${c} rot came ${sec(rot.start - prev.res)}s after the hand-off cue`);
        } else parts.push(`${p.name}'s defect stayed`);
      }
      raids.push(raidMarker(TOP3_HELLO_WORLD_RULE_ID, `${c === "red" ? "Red" : "Blue"} Defect Uncleansed`,
        `A ${c} tower's defect ran out uncleansed${cy ? ` after Hello World's ${ORDINAL[cy.k - 1]} cycle` : ""}${parts.length ? ` (${parts.join("; ")})` : ""}: a raid-wide penalty. Treated as the cutoff point.`,
        t, COL[c].uncleansed, pen.abilityName));
    }
  }

  // Tethers that timed out, and latent requirements that ran out.
  for (const pen of clusterByGap(castsOf(casts, PATCH_TIMEOUT, end).filter((x) => x.timestamp > start), (x) => x.timestamp, 2000).map((g) => g[0])) {
    const pair = players.filter((p) => [LOCAL, REMOTE].some((id) => debuffIntervals(p, id).some((iv) => Math.abs(iv.end - pen.timestamp) <= 1000)));
    const alive = pair.filter((p) => life.alive(p, pen.timestamp - 500));
    if (alive.length === pair.length) {
      for (const p of pair) {
        errors.push(playerError(p, {
          ruleId: TOP3_PATCH_RULE_ID, severity: "Major", name: "Tether Timed Out",
          description: `${names(pair.map((q) => q.name))} never broke their tether; it ran out into the raid-wide Patch. ${PATCH_WHY}`,
          timestamp: pen.timestamp, abilityId: PATCH_TIMEOUT, abilityName: "Patch",
        }));
      }
    }
    raids.push(raidMarker(TOP3_HELLO_WORLD_RULE_ID, "Tether Timed Out",
      `A Hello World tether ran out${pair.length ? ` (${names(pair.map((p) => p.name))}${alive.length < pair.length ? `; ${names(pair.filter((p) => !alive.includes(p)).map((p) => p.name))} dead` : ""})` : ""}: the raid-wide Patch. Treated as the cutoff point.`,
      pen.timestamp, PATCH_TIMEOUT, "Patch"));
  }
  for (const pen of clusterByGap(castsOf(casts, MISSED_REQ, end).filter((x) => x.timestamp > start), (x) => x.timestamp, 2000).map((g) => g[0])) {
    raids.push(raidMarker(TOP3_HELLO_WORLD_RULE_ID, "Latent Requirement Unmet",
      `${pen.abilityName}: a player's stack or defamation requirement ran out without the matching hit. Treated as the cutoff point.`,
      pen.timestamp, pen.abilityId, pen.abilityName));
  }

  errors.push(...detectRotClips(players, life, start, end), ...detectRotContact(players, cycles, casts, start, end));

  // A player holding both rot colours at once ends the pull: the rots then
  // can't be cleansed in the rotation (user, 2026-11-15, Pull 28 6:11: "If
  // anyone has 2 rots at the same time, it's effectively a mistake and a
  // wipe"). Every case on disk (18 reports, 176 clean hand-offs): 3 pulls,
  // all wiped in P3 afterwards (MNDN Pull 3 5:31.4 -> Red Tower Empty 6s
  // later; Pull 28 5:56.6 -> Patch 15s later; NBKL Pull 10 5:47.5 -> Blue
  // Defect Uncleansed 38s later); no clean hand-off ever overlaps the colours.
  const dbl = players.flatMap((p) => debuffIntervals(p, COL.red.rot).flatMap((r) => debuffIntervals(p, COL.blue.rot)
    .map((b) => ({ p, t: Math.max(r.start, b.start), e: Math.min(r.end, b.end) })).filter((x) => x.e > x.t && x.t > start && x.t <= end)));
  if (dbl.length) {
    const first = Math.min(...dbl.map((x) => x.t));
    const who = dbl.filter((x) => x.t - first <= 1000).map((x) => x.p.name);
    raids.push(raidMarker(TOP3_HELLO_WORLD_RULE_ID, "Two Rots on One Player",
      `${names(who)} held both rot colours at once. The rotation can't recover from it; treated as the cutoff point.`,
      first, COL.red.rot, ROT_NAME.red));
  }
  return { errors, raids };
}

/** A rot explosion on someone other than its holder: both named. */
function detectRotClips(players: PlayerInfo[], life: Life, start: number, end: number): PullError[] {
  const errors: PullError[] = [];
  for (const c of COLORS) {
    for (const v of players) {
      for (const e of v.damageTaken) {
        if (e.abilityId !== COL[c].rotHit || e.timestamp < start || e.timestamp > end || bodyHit(e) || !life.hitAlive(v, e.timestamp)) continue;
        // Both original carriers' rots run out in the same millisecond: keep
        // the ones standing near the victim when there's a position.
        const expiring = players.filter((p) => p !== v && debuffIntervals(p, COL[c].rot).some((iv) => iv.end >= e.timestamp - 1000 && iv.end <= e.timestamp + 300));
        const at = e.x !== undefined && e.y !== undefined ? { x: e.x, y: e.y } : interpolatePlayerPosition(v, e.timestamp, { windowMs: 2000, maxSpanMs: 3000 });
        const close = at ? expiring.filter((p) => { const q = interpolatePlayerPosition(p, e.timestamp, { windowMs: 2000, maxSpanMs: 3000 }); return q && Math.hypot(q.x - at.x, q.y - at.y) <= CLIP_RANGE; }) : [];
        const carriers = close.length ? close : expiring;
        if (!carriers.length) continue;
        const died = !!life.diedFrom(v, e.timestamp);
        // A victim who took this color within the carrier's last 10s is the
        // new holder: they step away, the old carrier stays (user,
        // 2026-10-30, KCX2 Pull 35 5:43.0: "RDM and SCH made the mistakes
        // here": the SCH took the MNK's red 4.8s late and stayed 1.5y from
        // it; the RDM walked from the SAM 8.9y to 4.0y of the DRK). The
        // carriers' moves over the 5s before the expiry (HOLDER_MOVED): all
        // still, the victim alone; any walked, those carriers alone.
        const exp = Math.min(...carriers.map((p) => debuffIntervals(p, COL[c].rot).find((iv) => iv.end >= e.timestamp - 1000 && iv.end <= e.timestamp + 300)?.end ?? e.timestamp));
        const newHolder = debuffIntervals(v, COL[c].rot).some((iv) => iv.start < e.timestamp && iv.start >= exp - 10_000);
        const moves = carriers.map((p) => movedBy(p, exp - CLIP_LOOKBACK_MS, exp));
        const walked = carriers.filter((_, i) => (moves[i] ?? 0) > HOLDER_MOVED);
        const still = moves.every((m) => m !== undefined && m <= HOLDER_MOVED);
        const blamed = !newHolder ? [v, ...carriers] : walked.length ? walked : still ? [v] : [v, ...carriers];
        const why = !newHolder ? "Either could have moved."
          : walked.length ? `${names(walked.map((q) => q.name))} walked off their spot into the new holder; the old carrier stays put.`
          : still ? `${v.name} had just taken the ${c} rot and didn't step away from the old carrier, who stayed put; the new holder steps away.`
          : "Either could have moved.";
        for (const p of blamed) {
          errors.push(playerError(p, {
            ruleId: TOP3_ROT_CLIP_RULE_ID, severity: died ? "Major" : "Minor", name: "Rot Explosion Clipped",
            description: `${names(carriers.map((q) => q.name))}'s ${c} rot ran out next to ${v.name} and hit them (${realAmount(e) > 0 ? kFmt(realAmount(e)) : "lethal"})${died ? `; ${v.name} died` : ""}. ${why} ${CLIP_WHY}`,
            timestamp: e.timestamp, abilityId: e.abilityId, abilityName: e.abilityName,
          }));
        }
      }
    }
  }
  return firstPer(errors, (e) => `${e.player}@${Math.round(e.timestamp / 1000)}`);
}

/**
 * A rot gained outside the hand-offs (clears: none): the receiver and the
 * giver, a player who gained the receiver's color at the same moment (a
 * swap, D17 +50.3, E15 +72.1) or else the nearest holder of the color.
 */
function detectRotContact(players: PlayerInfo[], cycles: Cycle[], casts: EnemyEvent[], start: number, end: number): PullError[] {
  const hw = castsOf(casts, HELLO_WORLD, end).find((c) => c.timestamp > start);
  if (!hw) return [];
  const gains = players.flatMap((p) => COLORS.flatMap((c) => debuffIntervals(p, COL[c].rot).filter((iv) => iv.start > hw.timestamp + 5000 && iv.start <= end &&
    !cycles.some((cy) => iv.start >= cy.res - 200 && iv.start <= cy.res + PASS_WINDOW_MS)).map((iv) => ({ p, c, t: iv.start }))));
  const errors: PullError[] = [];
  const done = new Set<PlayerInfo>();
  for (const g of gains) {
    if (done.has(g.p)) continue;
    const swap = gains.find((x) => x.p !== g.p && x.c !== g.c && Math.abs(x.t - g.t) <= 200 && heldAt(debuffIntervals(g.p, COL[x.c].rot), x.t - 300));
    let giver = swap?.p;
    if (!giver) {
      const at = interpolatePlayerPosition(g.p, g.t, { windowMs: 2000, maxSpanMs: 3000 });
      const holders = players.filter((p) => p !== g.p && heldAt(debuffIntervals(p, COL[g.c].rot), g.t - 300));
      const near = at && holders.map((p) => ({ p, q: interpolatePlayerPosition(p, g.t, { windowMs: 2000, maxSpanMs: 3000 }) }))
        .filter((x) => x.q).map((x) => ({ p: x.p, d: Math.hypot(x.q!.x - at.x, x.q!.y - at.y) })).sort((a, b) => a.d - b.d)[0];
      if (near && near.d <= CONTACT_RANGE) giver = near.p;
    }
    const pair = giver ? [g.p, giver] : [g.p];
    pair.forEach((p) => done.add(p));
    // Not a swap: whoever walked further over the 3s before the contact walked
    // into the other (user, 2026-10-30, KCX2 Pull 38 6:25.8: "The person who
    // takes the rot is the one who should be moving": the SCH walked 10.2y into
    // the GNB, who moved 7.3y taking the DNC's rot; the only non-swap contact
    // on disk). Both without positions.
    let who = pair;
    if (giver && !swap) {
      const mr = movedBy(g.p, g.t - 3000, g.t), mg = movedBy(giver, g.t - 3000, g.t);
      if (mr !== undefined && mg !== undefined) who = [mr >= mg ? g.p : giver];
    }
    for (const p of who) {
      errors.push(playerError(p, {
        ruleId: TOP3_ROT_CONTACT_RULE_ID, severity: "Major", name: "Rot Spread by Contact",
        description: `${swap ? `${names(pair.map((q) => q.name))} touched and swapped rots` : `${g.p.name} picked up the ${g.c} rot${giver ? ` from ${giver.name}` : ""}`}${who.length === 1 && giver && !swap ? ` (${who[0].name} walked into the other)` : ""} outside a hand-off, leaving the rotation with the wrong carriers. ${CONTACT_WHY}`,
        timestamp: g.t, abilityId: COL[g.c].rot, abilityName: ROT_NAME[g.c],
      }));
    }
  }
  return errors;
}

/** One error per key: the first wins. */
function firstPer(errors: PullError[], key: (e: PullError) => string): PullError[] {
  const seen = new Set<string>();
  return errors.filter((e) => { const k = key(e); if (seen.has(k)) return false; seen.add(k); return true; });
}


// ── Oversampled Wave Cannon ─────────────────────────────────────────────────

const MONITOR_WHY = "Two per side gives everyone one cannon; a player off the layout leaves a side short and someone takes two.";

/** The eight players in OWC_ORDER; undefined unless each slot has one certain player. */
function monitorOrder(players: PlayerInfo[]): PlayerInfo[] | undefined {
  const melee = players.filter((p) => p.rangeType === "Melee" && p.role === "DPS");
  if (players.length !== 8 || melee.length !== 2 || melee.filter((p) => p.className === OWC_M2_JOB).length !== 1) return undefined;
  if (!["Ranged", "Caster"].every((r) => players.filter((p) => p.role === "DPS" && p.rangeType === r).length === 1)) return undefined;
  if (!["Tank", "Healer"].every((r) => players.filter((p) => p.role === r).length === 2)) return undefined;
  const slot = new Map(detectFFRoles(players).map((a) => [a.slot, a.player]));
  slot.set("M1", melee.find((p) => p.className !== OWC_M2_JOB)!);
  slot.set("M2", melee.find((p) => p.className === OWC_M2_JOB)!);
  const order = OWC_ORDER.flatMap((s) => slot.get(s) ?? []);
  return order.length === 8 ? order : undefined;
}

/**
 * A player picked twice, all eight alive. Living players no cannon picked
 * stood outside the layout (B66 R2, D24 H2, C17 H1, E27 H2, D42 H1): named.
 * Two players who took each other's circle (D30, 6y apart): both named.
 * Otherwise player-less (B63, C23, D5: nine cannons, nobody left out).
 */
function detectMonitors(players: PlayerInfo[], life: Life, casts: EnemyEvent[], start: number, end: number): PullError[] {
  const boss = castsOf(casts, OWC_BOSS, end).find((c) => c.timestamp > start);
  if (!boss) return [];
  const shots = casts.filter((c) => c.abilityId === OWC && Math.abs(c.timestamp - boss.timestamp) <= 3000);
  const t = shots[0]?.timestamp ?? boss.timestamp;
  if (!allAlive(players, life, t - 500)) return [];
  const hits = players.map((p) => ({ p, hits: p.damageTaken.filter((e) => e.abilityId === OWC && Math.abs(e.timestamp - t) <= 2500 && !bodyHit(e)) }));
  const doubled = hits.filter((h) => uniq(h.hits.map((e) => e.sourceInstance)).length >= 2);
  if (!doubled.length) return [];
  const died = doubled.filter((h) => h.hits.some((e) => life.diedFrom(h.p, e.timestamp))).map((h) => h.p);
  const sev = died.length ? "Major" : "Minor";
  const outcome = `${names(doubled.map((h) => h.p.name))} took two${died.length === doubled.length ? " and died" : died.length ? ` (${names(died.map((p) => p.name))} died)` : ""}`;
  // One cannon that hit two or more: those players stood inside each
  // other's 7y circle (D30: the tanks 6y apart; E19).
  const byShot = new Map<number, PlayerInfo[]>();
  for (const h of hits) for (const e of h.hits) byShot.set(e.sourceInstance ?? -1, uniq([...(byShot.get(e.sourceInstance ?? -1) ?? []), h.p]));
  const crossed = uniq([...byShot.values()].filter((ps) => ps.length >= 2).flat());
  // This static's layout (OWC_ORDER): the players off their spot, if any, are
  // the error; those on theirs who got two circles are not.
  const holderOf = (p: PlayerInfo) => OWC_LOADING.some((id) => heldAt(debuffIntervals(p, id), t - 500));
  let layoutChecked = false; // every player placed against the spots and none off one
  const order = monitorOrder(players);
  if (order && players.filter(holderOf).length === 3) {
    const sg = boss.abilityId === 31595 ? 1 : -1;
    const byRank = (hold: boolean) => order.filter((p) => holderOf(p) === hold);
    const off: PullError[] = [];
    for (const [hold, spots] of [[true, OWC_SPOTS_HOLD], [false, OWC_SPOTS_FREE]] as const) {
      byRank(hold).forEach((p, i) => {
        const q = interpolatePlayerPosition(p, t - 1000, { windowMs: 2000, maxSpanMs: 3000 });
        const s = spots[i];
        if (!q || !s) return;
        const d = Math.hypot((q.x / 100 - 100) * sg - s[0], q.y / 100 - 100 - s[1]);
        if (d <= OWC_OFF_SPOT) return;
        off.push(playerError(p, {
          ruleId: TOP3_MONITOR_RULE_ID, severity: sev, name: "Monitor Layout: Off the Spot",
          description: `Stood ${d.toFixed(0)}y from ${hold ? "monitor holder" : "non-holder"} spot ${i + 1} of ${spots.length} (${hold ? "holders go NE, SE, SW" : "non-holders N, NW, W-N, W-S, S"} in job order ${order.map((x) => getFFJobAbbr(x.className ?? "")).join(" ")}):${outcome}. ${MONITOR_WHY}`,
          timestamp: t, abilityId: OWC, abilityName: "Oversampled Wave Cannon",
        }));
      });
    }
    if (off.length) return off;
    layoutChecked = players.every((p) => interpolatePlayerPosition(p, t - 1000, { windowMs: 2000, maxSpanMs: 3000 }));
  }
  if (crossed.length >= 2) {
    // E19: the pair under one circle wasn't the doubled player; only one of
    // the two was picked, which left a side short.
    const short = !crossed.some((p) => doubled.some((h) => h.p === p));
    const errs = crossed.map((p) => playerError(p, {
      ruleId: TOP3_MONITOR_RULE_ID, severity: sev, name: "Monitor Circles Overlapped",
      description: `Within 7y of ${names(crossed.filter((x) => x !== p).map((x) => x.name))} (either could be off): one circle hit both${short ? ` and only one was picked` : ""}: ${outcome}. ${MONITOR_WHY}`,
      timestamp: t, abilityId: OWC, abilityName: "Oversampled Wave Cannon",
    }));
    // Layout order (user, 2026-11-01, Pull 17 7:20.5): non-holders stand N->S
    // with the tank before the DNC; see OWC_TANK_SOUTH.
    const isHolder = (p: PlayerInfo) => OWC_LOADING.some((id) => heldAt(debuffIntervals(p, id), t - 500));
    const yAt = (p: PlayerInfo) => interpolatePlayerPosition(p, t - 1000, { windowMs: 2000, maxSpanMs: 3000 })?.y;
    const dnc = crossed.find((p) => p.className === "Dancer" && !isHolder(p));
    const dy = dnc ? yAt(dnc) : undefined;
    if (dnc && dy !== undefined) {
      for (const p of players) {
        const py = p.role === "Tank" && !crossed.includes(p) && life.alive(p, t - 500) && !isHolder(p) ? yAt(p) : undefined;
        if (py === undefined || py - dy <= OWC_TANK_SOUTH) continue;
        errs.push(playerError(p, {
          ruleId: TOP3_MONITOR_RULE_ID, severity: sev, name: "Monitor Layout: Tank South of the Dancer",
          description: `Stood ${((py - dy) / 100).toFixed(0)}y south of ${dnc.name}, who was in the overlapping circle; the tank takes the northern wall spot and the dancer the southern one. ${outcome}. ${MONITOR_WHY}`,
          timestamp: t, abilityId: OWC, abilityName: "Oversampled Wave Cannon",
        }));
      }
    }
    return errs;
  }
  // With the layout checked and everyone on their spot, the unpicked are not
  // the fault: a holder aimed a cannon the wrong way (facing isn't logged),
  // so player-less (user, 2026-11-15, Pull 1 7:25: "SCH and MNK are both
  // correct, the DRK faces the monitor the wrong way"; Pull 1's holders sat
  // within 3.0y of their clean spots, Pulls 13 / 27 within ~2y).
  const left = layoutChecked || !NAME_UNPICKED ? [] : hits.filter((h) => !h.hits.length).map((h) => h.p);
  if (left.length) {
    return left.map((p) => playerError(p, {
      ruleId: TOP3_MONITOR_RULE_ID, severity: sev, name: "Outside the Monitor Layout",
      description: `No cannon picked them, so a side came up short: ${outcome}. ${MONITOR_WHY}`,
      timestamp: t, abilityId: OWC, abilityName: "Oversampled Wave Cannon",
    }));
  }
  // A failed volley with exactly one holder south of the SE holder spot (the
  // (10,9) spot, boss-R frame): that holder is the one (user, 2026-11-15,
  // Pull 1 7:25 "DRK faces the monitor the wrong way... should have been more
  // north" and Pull 13 7:23 "DRK should have been more north to make sure 2
  // other players get hit; not the GNB's fault"). Measured over 18 reports,
  // 77 volleys: holders nearest that spot sit -5.3..+0.2y of it in y in clean
  // volleys (n 49), +1.5..+1.8y in failed ones (Pulls 1, 13, 27 + one more);
  // the other two holder spots are noisy (clean to +2.3y) and not used.
  const southOf = hits.map((h) => h.p).filter((p) => {
    if (!holderOf(p)) return false;
    const q = interpolatePlayerPosition(p, t - 1000, { windowMs: 2000, maxSpanMs: 3000 });
    if (!q) return false;
    const x = (q.x / 100 - 100) * (boss.abilityId === 31595 ? 1 : -1), y = q.y / 100 - 100;
    const near = OWC_SPOTS_HOLD.map((s, i) => ({ i, d: Math.hypot(x - s[0], y - s[1]) })).sort((a, b) => a.d - b.d)[0];
    return near.i === 1 && y - OWC_SPOTS_HOLD[1][1] > HOLDER_SOUTH / 100;
  });
  if (southOf.length === 1) {
    return [playerError(southOf[0], {
      ruleId: TOP3_MONITOR_RULE_ID, severity: sev, name: "Monitor Holder Too Far South",
      description: `Held a monitor too far south of their holder spot, so the cannon didn't land on the intended players: ${outcome}. ${MONITOR_WHY}`,
      timestamp: t, abilityId: OWC, abilityName: "Oversampled Wave Cannon",
    })];
  }
  return [playerlessMinor(TOP3_MONITOR_RULE_ID, "Monitor Picked Twice",
    hits.some((h) => !h.hits.length)
      ? `${outcome}; ${names(hits.filter((h) => !h.hits.length).map((h) => h.p.name))} no cannon picked, but they weren't necessarily at fault: a holder may have aimed a cannon the wrong way (not in the log). ${MONITOR_WHY}`
      : `${outcome}, nobody left out (${shots.length} cannons): someone stood on the wrong side; the log can't say who. ${MONITOR_WHY}`,
    t, OWC, "Oversampled Wave Cannon")];
}


// ── Cutoffs ─────────────────────────────────────────────────────────────────

function calledWipeDeaths(deaths: DeathEvent[], pullEnd: number): Set<DeathEvent> {
  const silent = deaths.filter((d) => !d.killingAbilityGameId);
  const out = new Set<DeathEvent>();
  for (const d of silent) {
    if (pullEnd - d.timestamp <= CALLED_WIPE_END_MS) out.add(d);
    const near = resetCluster(silent.filter((x) => Math.abs(x.timestamp - d.timestamp) <= CALLED_WIPE_WINDOW), deaths);
    if (near.length >= CALLED_WIPE_COUNT) near.forEach((x) => out.add(x));
  }
  return new Set(resetCluster([...out], deaths));
}

/** A silent death mid-phase, not right after another death and with no hit just before: the deathwall. */
function detectWallDeaths(players: PlayerInfo[], deaths: DeathEvent[], called: Set<DeathEvent>): PullError[] {
  const errors: PullError[] = [];
  for (const d of deaths) {
    if (d.killingAbilityGameId || called.has(d)) continue;
    const p = players.find((x) => x.name === d.player);
    if (!p) continue;
    // Damage Down reset (user, 2026-11-06, TOP Pull 24 1:59: standing rule).
    if (diedHoldingDamageDown(p, d)) continue;
    if (deaths.some((k) => k !== d && k.timestamp <= d.timestamp && d.timestamp - k.timestamp <= RESET_AFTER_DEATH_MS)) continue;
    if (p.damageTaken.some((e) => (e.amount ?? 0) > 0 && e.timestamp <= d.timestamp && d.timestamp - e.timestamp <= SILENT_HIT_MS)) continue;
    errors.push(playerError(p, {
      ruleId: TOP3_WALL_RULE_ID, severity: "Major", name: "Walked Into the Wall",
      description: "Died with no killing blow mid-phase, with nothing before it: walked into the deathwall at the arena's edge.",
      timestamp: d.timestamp - DEATH_EVENT_LAG_MS, abilityId: 0, abilityName: "Deathwall",
    }));
  }
  return errors;
}


/**
 * The Omega Protocol Phase 3 (Omega Reconfigured) errors. Self-gates on the
 * transition's first cast (31561, which no other fight casts) and runs to
 * Phase 4's first cast. Only the earliest mechanic Raid is kept (one
 * failure, one cutoff); a generic cutoff only before it.
 */
export function detectOmegaReconfiguredErrors(
  players: PlayerInfo[], deathEvents: DeathEvent[], enemyCasts: EnemyEvent[], occurrences?: ReportedOccurrence[],
): PullError[] {
  const { start, end: p4 } = phase3Window(enemyCasts);
  if (start === Infinity) return [];
  const lastEvent = Math.max(0, ...players.flatMap((p) => [...p.damageTaken, ...p.casts].map((e) => e.timestamp)), ...enemyCasts.map((c) => c.timestamp));
  const end = Math.min(p4, lastEvent);
  const deaths = deathEvents.filter((d) => d.timestamp <= p4);
  const life = buildLife(players, deaths);
  const p3Deaths = deaths.filter((d) => d.timestamp >= start - 1000);
  const called = calledWipeDeaths(p3Deaths, p4 === Infinity ? lastEvent : Infinity);
  const hw = castsOf(enemyCasts, HELLO_WORLD, end).find((c) => c.timestamp > start);
  const transitionEnd = hw?.timestamp ?? end;

  const raids: PullError[] = [];
  const errors: PullError[] = [
    ...detectAvoidable(players, life, start, end),
    ...detectSniper(players, life, start, transitionEnd),
  ];
  // A player dead when Hello World hands out the duties leaves a slot empty
  // (C9). The log hands duties to the dead too, and one killed by Hello
  // World's own raidwide is just as gone: "any player dead going into Hello
  // World is effectively unresolvable" (user, 2026-10-24, LG64YVQy2KZbtpN8
  // Pull 48: the MNK dead since the cannons, the raised DNC killed by it).
  // Raised before the duties land 3s after the cast is in time (B66: the
  // MT raised 0.8s after it, a P3 clear).
  if (hw) {
    const missing = players.filter((p) => !p.debuffs.some((e) => HW_AURAS.includes(e.abilityId) && Math.abs(e.timestamp - hw.timestamp) <= 1500)
      || !life.alive(p, hw.timestamp + HW_DUTY_MS)
      || p.damageTaken.some((e) => e.abilityId === HELLO_WORLD && Math.abs(e.timestamp - hw.timestamp) <= 3000 && life.diedFrom(p, e.timestamp)));
    if (missing.length && missing.length < players.length) {
      raids.push(raidMarker(TOP3_TRANSITION_RULE_ID, "Dead at Hello World",
        `${names(missing.map((p) => p.name))} ${missing.length > 1 ? "were" : "was"} dead at Hello World's duty handout, leaving ${missing.length > 1 ? "their slots" : "a slot"} empty all rotation. Unresolvable; treated as the cutoff.`,
        hw.timestamp, HELLO_WORLD, "Hello, World"));
    }
    const cycles = readCycles(players, life, enemyCasts, start, end);
    const out = detectHelloWorld(players, life, deaths, enemyCasts, cycles, start, end, occurrences);
    errors.push(...out.errors);
    raids.push(...out.raids);
  }
  errors.push(...detectMonitors(players, life, enemyCasts, start, end));
  errors.push(...detectWallDeaths(players, p3Deaths.filter((d) => d.timestamp >= start), called));

  const firstMech = raids.sort((a, b) => a.timestamp - b.timestamp)[0];
  if (firstMech) errors.push(firstMech);

  // Generic cutoffs, only the earliest and only before the mechanic Raid.
  const generic: PullError[] = [];
  const efflux = players.flatMap((p) => p.damageTaken.filter((e) => e.abilityId === ION_EFFLUX && e.timestamp >= start && e.timestamp <= end && !bodyHit(e) && life.diedFrom(p, e.timestamp)))
    .sort((a, b) => a.timestamp - b.timestamp);
  if (efflux.length) {
    const cast = castsOf(enemyCasts, ION_EFFLUX, end).filter((c) => c.timestamp > start).pop();
    const left = cast?.hitPoints !== undefined && cast.maxHitPoints ? ` Omega still had ${(100 * cast.hitPoints / cast.maxHitPoints).toFixed(1)}% HP left.` : "";
    generic.push(raidMarker(TOP3_ENRAGE_RULE_ID, "Ion Efflux (Enrage)",
      `Ion Efflux, Phase 3's enrage, went off: Omega Reconfigured wasn't down in time.${left}`, efflux[0].timestamp, ION_EFFLUX, "Ion Efflux"));
  }
  const calledList = p3Deaths.filter((d) => called.has(d)).sort((a, b) => a.timestamp - b.timestamp);
  if (calledList.length >= CALLED_WIPE_COUNT) {
    generic.push(raidMarker(TOP3_CALLED_WIPE_RULE_ID, "Wipe Called",
      `${calledList.length} players died with no killing blow (${joinNames(uniq(calledList.map((d) => d.player)))}): the wipe was called and the raid reset into the deathwall.`,
      calledList[0].timestamp - DEATH_EVENT_LAG_MS, 0, "Deaths"));
  }
  if (p4 === Infinity) {
    const outAt = (t: number) => players.filter((p) => !life.alive(p, t));
    const collapseT = life.outIntervals.map((w) => w.start).filter((t) => t >= start).sort((a, b) => a - b)
      .find((t) => outAt(t).length >= COLLAPSE_DEAD_COUNT && lastEvent - t <= COLLAPSE_END_MS);
    if (collapseT !== undefined) {
      const who = outAt(collapseT).map((p) => p.name);
      generic.push(raidMarker(TOP3_COLLAPSE_RULE_ID, "Party Collapse",
        `${who.length} players were dead at once (${joinNames(who)}). Treated as the cutoff point.`,
        collapseT + DEATH_EVENT_LAG_MS, 0, "Deaths"));
    }
  }
  const marker = generic.sort((a, b) => a.timestamp - b.timestamp)[0];
  if (marker && marker.timestamp < (firstMech?.timestamp ?? Infinity)) errors.push(marker);
  return errors.sort((a, b) => a.timestamp - b.timestamp);
}
