# Open Items

Decisions waiting on the user, concrete todos, and pointers to plans in
progress or not yet started. Ask the user before picking an item up, and delete it here once
it's resolved.

What doesn't go here (trimmed 2026-10-15):
- **VOD questions** about a boss live in that module's header, in an
  `OPEN QUESTIONS (VOD needed …)` block (table below). `/refine-module`
  reads the header when a VOD of that boss comes in.
- **Builder's choices not yet confirmed** (thresholds, constants) and
  **review history** (what a case study matched, built, rejected) live in
  the module headers, next to the code they describe.

## Decisions waiting on the user


- **Dancing Mad: hide Raid errors after the pull's cutoff too?** Player
  errors after the cutoff are already hidden. The user's expected readings
  suggest yes; not decided.
- **Mitigation "tight" (2026-10-14).** "Tight" follows the optimizer (good
  on the median, worst pull under 15%), so a hit over 30% typical with a
  bad worst pull (Red Hot's Plunging Snap, 37% / 5%) isn't flagged or
  planned. Counting it would change the optimizer's tier 2.
- **WoW same-spec pace: gear-haste conversion (proposed 2026-10-13).**
  `lib/damage/pace.ts` scales a peer's base GCD by rating haste from the
  pull's own calibration (~33 rating per 1%), which also absorbs talent
  haste. Same-spec players share talent haste, so only gear haste should
  separate them: 44 rating per 1% with the diminishing-returns bands
  (docs/dps-analysis.md, "WoW secondary stats"). Arms#11 vs Arms#3:
  ×1.022 by gear against ×1.034 from the calibration, so the expectation
  is a little too fast. Proposal: the published conversion in the pace
  check; the calibration stays as the GCD fallback. Stage 0 of
  [wow-sim-plan.md](wow-sim-plan.md) (talent haste known) would settle it
  properly.
- **WoW crit luck: talent library vs measured rates.** Gear crit
  undershoots what players crit by +2.6 to +26.4 points on
  qpZx3mWaG7gcDdYB (table in docs/dps-analysis.md). Recommendation:
  measured, per ability from the player's own hits across the other loaded
  pulls (leave-one-out, the FFXIV fallback in `lib/damage/crit-rates.ts`);
  needs several pulls of the player. Nothing built; the dialog shows no
  crit luck for WoW. A talent library is now part of the sim plan, but
  only for budget effects; crit is a damage modifier (its stage 3).
- **WoW patch dates.** No WoW patch/hotfix table (FFXIV has
  `lib/damage/ffxiv/patches.ts`), so every WoW check uses current rules.
  The source of dates is still to be agreed.
- **WoW cooldowns with no direct damage** (Combustion, Bestial Wrath,
  Breath of Eons): the old note said their drift is "found, marked
  inference, not valued", but `checks.ts` skips any cooldown whose
  per-use value is 0, so no finding is shown at all. Show them as
  unvalued findings, or keep skipping?
- **Statics values never tuned with the user:** death-chain gap 10s and
  end window 15s, `MIN_CHANCES` 5, `COMPARE_SESSIONS` 3
  (`lib/static-review-data.ts` header).
- **WoW healers judged on healing, not damage (user decision 2026-10-15,
  deferred: "in due time", no plan doc yet).** In the Damage tab, WoW
  healers should be judged on healing, their version of DPS. FFXIV
  healers stay damage-first. Today `lib/damage/wow/specs/healer.ts` only
  prices mostly-overheal heal GCDs as lost filler damage. Raw HPS alone
  misleads (healing is capped by incoming damage, healers snipe each
  other's heals, overheal inflates it), so the discussed shape is:
  - effective healing in the seconds after each raid hit, reusing the
    mitigation analysis's hit timeline;
  - healing cooldowns lined up with damage events (cooldown drift for
    healing);
  - mana: running out before the kill, or ending it with a lot unspent;
  - a same-spec top parse on the same boss as the reference, as damage
    uses;
  - damage and wasted heal GCDs kept as a secondary line.

  It depends on talent effects from [wow-sim-plan.md](wow-sim-plan.md)
  stage 0. QuestionablyEpic (the healers' gear and stat tool) has **no
  licence** (checked 2026-10-15: no LICENSE file, none in package.json),
  so it's all rights reserved. It can be read as a reference only, through
  that plan's clean-room process; reusing any of its code needs the
  author's permission.

## Todos

**Data to fetch** (neither report has a folder under `sampledata/wow/`):
- **The Coiled Altar:** pulls 18-30 of wThYvpJkbK6Pjrdc, especially the
  kill (no kill baseline yet), then re-check every threshold and Minor
  volume (`node scripts/fetch-wow-report.js wThYvpJkbK6Pjrdc --fight 23
  ... --fight 35`).
- **Ula'tek:** pulls 21-24 of JZp82Rm7TzycM94a (`--fight 25 --fight 26
  --fight 27 --fight 28`), then `--check` and `--update`.

**Damage:**
- **Viper (and likely Ninja) GCD tier.** The skill-speed-420 Viper on
  qjCMx4bRfgNKwX9T fight 16 (2.12s with Swiftscaled) reads 2.10; its
  intervals cluster at 2.087 and 2.131. Needs a look at which VPR GCDs the
  intervals pair up (`lib/damage/timeline.ts` header).
- **Dancing Mad per-player busy windows** (tower soaks, debuff carriers,
  baits) aren't in its damage context, so gaps during a mechanic are
  labelled but counted. Candidate: the DRK's 4.6–4.9s idle after LB3 in
  Limit Cut, every pull.
- **Unverified, waiting for a sample:** FFXIV WHM and MCH damage checks;
  mitigation catalog entries for Warrior, Machinist (Dismantle), Red Mage,
  Ninja, Monk, Summoner; the WoW specs listed as unverified in their spec
  headers (`lib/damage/wow/specs/`). Fetch a sample when a static or
  reference clear includes one and check its findings before anyone relies
  on them.
- **Stale "unverified" labels** in `lib/damage/ffxiv/jobs/melee.ts`
  (Monk, Dragoon, Ninja, Reaper), `ranged.ts` (Bard) and `caster.ts`
  (BLM, SMN): those jobs have since been checked against xivanalysis.
  Update the labels.
- **Oath Gauge start disagrees:** `lib/mitigation/tanking.ts` simulates it
  from 0 at pull start, `lib/damage/ffxiv/jobs/gauges.ts` from full. Pick
  one.
- **Confirm with players** (no VOD needed, just ask): the Paladin's 1.3s
  gap holding Passage of Arms on jN3XDrf2z8PmLgRJ (Passage of Arms is now
  out of GCD downtime, so rerun the kill first; probably moot); the PCT
  holding only one Hammer in every Starry Muse on dQ8wmb1VhKt6yBXk.
- **Nothing reviewed with players yet.** The user will refine each job or
  spec with the people who play it; snapshots and rulings come once
  findings survive player feedback.

**Detection:**
- **Exdeath: non-tank Thunder III recheck.** Two non-tanks marked was an
  unexplained failure; `exdeath.ts` now keeps only marks caused by
  Thunder III (47884). Rerun over the FFXIV samples to see whether the
  observation survives, then fix or delete the header note (~152-159).
- **Fallback model for WoW.** Enabled for FFXIV only; turn it on when a
  WoW boss without a module is tested (Nymrissa Wavecaller).
- **Statics group duties that look loose:** Hungering Pyre's detected
  group is 11 players, Guillotine's 7 for a 5-player soak. Check against
  a real raid plan before trusting those names (`assignments.ts`).
- **Statics, Lost Explorers report B (8PQFgdDh3R9BW71t), needs WoW VODs:**
  pull 1 3:07 late fish, pull 2 1:05 unfed cycle now on the carrier,
  pulls 4 2:33 / 9 2:37 shard sets on non-tanks, pulls 11 7:17 / 15 7:12
  enrage cycles treated as no fish chance.

## Open VOD questions, by module header

Each file below ends its header with an `OPEN QUESTIONS (VOD needed;
moved from docs/open-items.md 2026-10-15)` block. Items marked
**[STALE?]** look answered by later rulings or code: confirm with the user
and delete them from the header.

| Boss | Header | Notes |
|---|---|---|
| Entombed Sentinels | `lib/mechanics/wow/va/entombed-sentinels.ts` | groups the user doesn't know; no VODs |
| Vashnik | `lib/mechanics/wow/va/vashnik.ts` | same |
| Sszorak | `lib/mechanics/wow/va/sszorak.ts` | ask once the user's group reaches it |
| Nek'zali | `lib/mechanics/wow/va/nekzali.ts` | 6 pulls only |
| The Lost Explorers | `lib/mechanics/wow/va/lost-explorers.ts` | |
| The Twin Fangs | `lib/mechanics/wow/va/twin-fangs.ts` | |
| The Coiled Altar | `lib/mechanics/wow/va/coiled-altar.ts` | |
| Ula'tek | `lib/mechanics/wow/va/ulatek.ts` | |
| Midnight Falls (deprecated) | `lib/mechanics/wow/vs-dr-mqd/midnightfalls.ts` | record only |
| Fallback model | `lib/mechanics/fallback.ts` | |
| Vamp Fatale | `lib/mechanics/ffxiv/arcadion/vamp-fatale.ts` | |
| Red Hot and Deep Blue | `lib/mechanics/ffxiv/arcadion/red-hot-deep-blue.ts` | 2 [STALE?] |
| The Tyrant | `lib/mechanics/ffxiv/arcadion/tyrant.ts` | 3 [STALE?]; A1-A29, N1-N9 reviewed since |
| FRU P2 Usurper of Frost | `lib/mechanics/ffxiv/fru/usurper-of-frost.ts` | 3 [STALE?] |
| FRU P3 Oracle of Darkness | `lib/mechanics/ffxiv/fru/oracle-of-darkness.ts` | 2 [STALE?] |
| FRU P4 Enter the Dragon | `lib/mechanics/ffxiv/fru/enter-the-dragon.ts` | |
| FRU P5 Pandora | `lib/mechanics/ffxiv/fru/pandora.ts` | 1 [STALE?] |
| TOP P1 Pantokrator | `lib/mechanics/ffxiv/top/pantokrator-conga.ts` | |
| Dancing Mad P1 | `lib/mechanics/ffxiv/dancingmad/phase1.ts` | 1 [STALE?] |
| Dancing Mad Forsaken | `lib/mechanics/ffxiv/dancingmad/forsaken.ts` | 1 [STALE?] |
| Dancing Mad Limit Cut | `lib/mechanics/ffxiv/dancingmad/limitcut.ts` | |
| Dancing Mad Black Hole | `lib/mechanics/ffxiv/dancingmad/blackhole.ts` | |
| Dancing Mad Exdeath | `lib/mechanics/ffxiv/dancingmad/exdeath.ts` | see the todo above |
| Dancing Mad Stompies | `lib/mechanics/ffxiv/dancingmad/stompies.ts` | |
| Dancing Mad P5 Ultima Kefka | `lib/mechanics/ffxiv/dancingmad/ultima-kefka.ts` | |
| FFXIV roles | `lib/mechanics/ffxiv/roles.ts` | 1 [STALE?] |

## Plans in progress or not started

- [xiva-audit-plan.md](xiva-audit-plan.md): xivanalysis audit, job by job.
  Phases 1–2 done for all 21 jobs; phase 3 ongoing. Status per job:
  [xiva-audit/STATUS.md](xiva-audit/STATUS.md); next session starts from
  [xiva-audit/HANDOFF-phase3.md](xiva-audit/HANDOFF-phase3.md).
- [wowa-audit-plan.md](wowa-audit-plan.md): WoWAnalyzer audit (reference only,
  AGPL). Phase 3 done for every spec 2026-10-17; waiting on the user's review
  of the `wrong` / `no-damage` rows and held questions
  ([wowa-audit/PHASE3-SEQUENCE.md](wowa-audit/PHASE3-SEQUENCE.md)). Open question:
  should consumables and gear at the pull stay out of scope? Status per spec:
  [wowa-audit/STATUS.md](wowa-audit/STATUS.md).
- [wow-sim-plan.md](wow-sim-plan.md): WoW simulation pipeline (talent
  effects, budget model, simc as a dev-only oracle). Four questions for
  the user before stage 0.
- [wow-replay-plan.md](wow-replay-plan.md): the WoW replay works
  (2026-10-17). Open: a VOD check of facing, AoE cones and lines and the
  other bosses' shape tables, sharper map art, hitboxes, fetch size.
- Mitigation: what-if sandbox, a published plan to compare against, a WoW
  port (`lib/mitigation/plan.ts` header).
- Damage: automatic search for comparable clears
  (`lib/damage/reference-clears.ts` header).
- **Evercold preparation** (options given 2026-12-23; early access
  2027-02-19, launch 02-23, Evolved Mode Live Letter early January).
  Launch-day fixes done 2026-12-23: 8.0's start date, unlisted buffs
  fetched, level-100 sync, 7.x skill data kept apart. Next, in order:
  1. Reborn / Evolved from casts at `kitModeOf`'s marked line: a classic
     combo id means Reborn, an id from `sampledata/datamining/`'s reports
     means Evolved, neither stays unknown. Unproven until an 8.0 log: that
     FFLogs logs the ids the benchmark has.
  2. A patch comparison script: every action and status id we use, 7.5
     against 8.0 (name, recast, level, tooltip) through XIVAPI's
     `?version=`; try it on 7.4 against 7.5.
  3. Shared FFXIV module helpers: `buildLife`, `inRaiseGrace` and the like
     are copied across 8-20 modules. Baselines must not move.
  4. A timed rehearsal of the boss skills on a reviewed boss (Red Hot and
     Deep Blue), from logs alone, scored against its rulings.

  No Evolved rotation or charge-waste rules yet: the benchmark doesn't show
  what spends a charge.

## App

- **VOD coverage built 2026-10-11, awaiting the user's check in the app**
  ([archive/vod-coverage-plan.md](archive/vod-coverage-plan.md)). It adds
  auto-swap to a synced VOD that covers the picked pull, the no-coverage
  card, sidebar ranges, and "Re-sync from this pull" for stream dropouts.
  Open points:
  - Not exercised against real split VODs or a real dropout yet.
  - A VOD's length is recorded from the playback loop the first time
    `getDuration() > 0`. If YouTube briefly reports the previous video's
    length right after a `loadVideoById` swap, the wrong length would
    stick. The readiness poll relies on the same signal and works, so
    this is unlikely. If a sidebar range looks wrong, check this first.
- **Analysis views waiting on the user's review in the running app:**
  Mitigation Analysis findings layout (2026-10-14), the optimizer
  (2026-10-11), the Tanking panel (2026-10-11/12). Their unconfirmed
  choices are listed in the headers of `lib/mitigation/findings.ts`,
  `optimize.ts`, `plan.ts`, `tanking.ts` and `tanking-plan.ts`.
- **Statics:**
  - Importing a different log keeps the previous report's VOD list on
    screen, and it gets saved into the new session.
  - Sessions are ordered by `addedAt`, so out-of-order imports show dates
    that don't ascend.
  - The MVP pedestal ranks by raw counts rather than per-pull rates.
- **Severity picker.** `AddErrorDialog`'s picker is a native `<select>`, so
  it shows text only, with no icons.
- **Stale reference.** The `lib/spec-data.ts` comment near line 165
  references the dead `ckreviewv9.png`.

## Workflow backlog (deferred ideas, in recommended order)

1. **Try the workflow skills on the next boss** (`/research-boss`,
   2026-10-18; `/build-module` and `/refine-module`, 2026-10-12) and fix
   whatever step the session stumbles on.
2. **A shared FFXIV "jumped off to call the wipe" helper** (user idea,
   2026-10-12). Jumping off the arena is a common way to call a wipe, but
   whether it is one depends on the fight. A general helper could live in
   an FFXIV common module, for modules to opt into per fight. Background:
   until 2026-10-12, Dancing Mad's phase1.ts applied its jump rule to every
   FFXIV fight. It is now gated to Dancing Mad (user: a fight's module must
   not affect other fights).
3. **Fixture curation.** Keep the smallest set of reports that exercises
   every rule's known failure modes.
4. **Baselines for cross-pull strategy output** (Black Hole lanes, kick
   chains) in `expectations/`. Do this only if a regression slips through.

CI was explicitly rejected: sample data and expectations are local by
design.
