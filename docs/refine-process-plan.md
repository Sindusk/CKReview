# Refine process plan (approved 2026-12-22)

From a review of all 13 `/refine-module` sessions (2026-10-15 to
2026-11-25). Goals in order: tokens, accuracy, speed, then readiness for
Evercold.

**Verdict: keep the foundation, strengthen it.** Analyst, questions, VOD
answers, implementers, rulings is the right loop. The waste is in what
agents do by hand inside it, and the accuracy problems are missing inputs
(strategy, wipe conditions), not a bad loop.

## Status (2026-12-22)

**Built:** Phase 0; Phase 1 items 1-5; Phase 2; Phase 3 "Before the
action lists". The skill and briefs already use them.

**Not done:**
- The trial review (see Order and gate). Nothing here is measured yet;
  the cost targets are estimates.
- Phase 1 item 6, the Haiku trial.
- The `draft` rows in `top/sheet.ts` and `dancingmad/sheet.ts`. The user
  can't answer them in the abstract (2026-12-22): don't send that list
  again. A row is confirmed only when a VOD review settles it. Detection reads only `TOP_CONGA` from a sheet so far; wipe
  conditions feed the analyst, not detection.
- Evercold unknowns, each marked where it belongs in `lib/ffxiv-kit.ts` or
  `lib/ffl-job-data.ts`: how FFLogs marks the mode, both new jobs' subType
  spelling and ids (an unknown spelling is read as a melee DPS), icons,
  and the launch hour. Key `JOB_CHECKS`, `TRACKED_COOLDOWNS`, the gauges
  and the mitigation catalog by mode before adding any Evolved rule.

## What the sessions show

**Cost**, repriced from the transcripts at official rates, retro and
tooling subagents left out:

| Period | Sessions | Average | Shape |
|---|---|---|---|
| 10-15 to 10-28 | 7 | $17.15 | one main thread, 200-390k average context (two include unrelated work) |
| 10-28, 10-30 | 2 | $24.10 | first subagent versions, all Opus (includes retro work in main) |
| 11-02 to 11-25 | 4 | $9.14 | trimmed agents, Sonnet implementers |

In the last four, main is 40%, the analyst 33%, implementers 27%. The
three full reviews cost $0.53-0.72 per question.

`cost-log.md` is off: its price table charges 1-hour cache writes at $5/M
(official $8, which the main thread uses) and Sonnet cache reads at $0.20
(official $0.10). It understates main and overstates implementers.

**Where the tokens go**
- **Main:** about 50 requests a session, starting at 79k context (a
  worker starts at about 14k), growing to 125-200k. After the answers
  come in it does clerical work: briefs, rulings, checks, headers.
- **Analyst:** 58-69 requests. It rereads the probe plumbing
  (`probe-pulls.js`, `kit.js`, `job-labels.js`, `player-position.ts`)
  and writes new one-off probes each time.
- **Implementers:** raw `sed`/`grep`/`Read` of 75-120 KB modules is 43%
  of their carried context; `docs.py fn` was used 14 times against 124
  shell reads. Phase 3 of TOP alone took 62 requests in two sessions.
- **Batching:** only 12% of `refine-worker` requests and 26% of light
  ones made more than one call.
- Not a problem: cache expiry while waiting for answers (no cold restarts).

**Question yield**, the last four TOP reviews with follow-ups (67
questions, hand-classified): 35 changed detection (52%), 20 only
confirmed it (30%), 12 couldn't be settled or coded (18%).

**Accuracy**
- **Most answers are "X was off their spot" or "X should have flexed".**
  The same Party Synergy attribution was reworked in every TOP session
  from 10-23 to 11-06. The user supplied priorities and diagrams one at a
  time, after wrong calls.
- **"When is the pull over" is relearned per mechanic**: Limit Cut,
  Pantokrator, the Fire, Celestriad, Hello World each took a VOD round.
- **An ambiguous answer became a wrong ruling.** Dancing Mad 11-25 Pull 5:
  "counts as a wipe here, but we did get a bit further" was pinned as a
  wipe. The analyst had read it correctly and was overruled, and
  `cost-log.md` still records the opposite lesson.
- **38% of rulings aren't checked: 176 of 459** are for 14 reports no
  longer on disk, so `validate.js` skips them.
- **101 rulings have no `boss`**, so `docs.py rulings --boss` hides them.
  96 are Dancing Mad mechanics, against 29 tagged with that boss.
- `pantokrator-conga.ts` and `synergy-order.ts`, edited in most TOP
  sessions, have no DIGEST.
- Every refine session was FFXIV. WoW has 2 rulings, neither checkable now.

**Speed:** analyst 12-17 min, the answer round 16-28 min, tools only 1-6
min of an agent's time. Fewer requests is the speed lever too. The
longest wait is the VOD review itself, so low-yield questions cost most.

## Phase 0: restore the safety net

1. ~~Refetch the ruled pulls of missing reports.~~ **Rejected (user,
   2026-12-22):** removed logs stay removed; skipped rulings are accepted.
   Now a rule in CLAUDE.md.
2. `docs.py rulings --boss`: infer the boss from `mechanic` when the
   field is missing. No existing ruling is edited.
3. Dancing Mad baselines: explain GKnDWAxdbmhNaV7c's one extra exposure
   entry, capture Hbd3BmMhwGAaF1px.
4. Fix the price table in `session_costs.py` (cache-write lifetime,
   Sonnet reads, 5.6 models, Fable), restate `cost-log.md`, and correct
   its Pull 5 lesson.

**Done when:** TOP and Dancing Mad pass `--check` on the reports on disk.

## Phase 1: tokens

1. **`refine.js prepare <code>`**, one script for the analyst's fixed
   opening: fetch, snapshot, summary, prior rulings, and per pull the
   first unrecoverable point, candidate pairs, player-less errors,
   unexplained deaths and near-threshold values. The analyst starts from
   one compact file and spends its requests on judgment.
2. **`spots` probe**, generic: for an event id, each player's position,
   their usual spot in clean pulls, and the distance off it. This is what
   most of the TOP probes rebuild. Add a one-screen probe API to
   `docs.py` so nobody rereads the plumbing.
3. **`refine.js brief | rule | close`** for main's clerical work: fill
   implementer briefs from question numbers, append validated new rulings
   from the PINS lines (append only, after main has reviewed them), run
   the checks and print one verdict.
4. **Implementers:** at most three detection-changing answers each, so
   the hot module splits (one after the other when they share a file).
   `prepare` lists each rule's function, so the brief names what to open
   with `docs.py fn`. Briefs ask for independent calls in one request.
5. DIGESTs for the two helper modules; `docs.py check` covers helpers.
6. **Haiku 5.5 trial**, clerical steps only (evidence tables, DIGEST
   refreshes): $0.10/$0.50 per M under 100k context. Never attribution.

**Target (estimate):** about $6 for a 15-18 question review, down from
$9-12; main under 30 requests, analyst under 40.

## Phase 2: accuracy

1. **Strategy sheet per fight**, asked once before the first refine:
   priorities, flex rules, spots, diagrams, per static. Stored as data
   beside the module, keyed by **slot, not job**, and read by both
   detection and `spots`. Learned orders fill the gaps and are shown to
   the user to confirm.
2. **Wipe-condition table per mechanic**: which deaths or misses end the
   pull, until when a raise saves it. Drafted from logs (did any pull
   recover?), confirmed in one pass, then used by detection and by the
   analyst's "pull is over" step.
3. **Read back ambiguous answers.** An answer with a hedge, or one that
   contradicts the log or the analyst, gets a one-line restatement before
   it becomes a ruling. Cutoff answers always restate the time.
4. **Waiting-signals list** per module: one-pull signals not coded, with
   the measured values. `prepare` tests them on each new report, so a
   second sighting surfaces itself.
5. **Question budget:** lead with questions that can change a rule, then
   at most three confirmations, for rules with no ruling yet. Report the
   moved, unreviewed calls in older reports as a count with the riskiest
   few named.

**Target:** at least 70% of questions change detection; no ruling
rewritten; no attribution reworked in three sessions running.

## Phase 3: Evercold

Launch is 2027-02-23; full action lists are rumored for a January Live
Letter. There are no potencies or skill names to work from, so **no
rotation work yet**.

Mechanic detection reads boss casts, debuffs and positions, so most of it
survives Evolved mode. The exposed parts:

| Exposed today | Where |
|---|---|
| Bastion and Zephyr missing from the job table | `lib/ffl-job-data.ts` |
| Job-name lists and pairings | `roles.ts`, `forsaken.ts`, `OWC_ORDER` in `omega-reconfiguredd.ts` |
| Invulnerabilities listed separately per module | `omega.ts`, `ultima-kefka.ts` |
| Tank stance ids, two still unconfirmed | `phase1.ts` |
| Patch table ends at 7.5 | `lib/damage/ffxiv/patches.ts` |
| Rotation, burst, mitigation and tanking rules | `lib/damage/ffxiv/`, `lib/mitigation/` |

**Before the action lists (January)**
1. One **kit registry**: role, invulnerability, stance, raise, knockback
   immunity and mitigation per job, mode and patch. Modules ask "is this
   an invuln", never a skill name. Output on today's logs must not change.
2. Key strategy by slot (Phase 2.1), so a player changing job or mode
   doesn't break attribution.
3. **Unknown kit = say nothing:** an unknown job or mode still gets
   mechanic detection, while damage and mitigation show "not supported
   yet" instead of Reborn advice.

**When the lists are out:** fill the registry, then rank the jobs your
static will play. Rotation rules follow only for those.

**First Evercold logs**
1. Metadata first: how does FFLogs mark Evolved against Reborn? Unknown
   today. If it doesn't, infer it from mode-only skill ids.
2. Check raise timing, Damage Down, position density and enmity on one log.
   Every module relies on them.
3. New bosses start with the strategy sheet and wipe table filled in at
   `/build-module`, so the first refine isn't spent on them.

## Order and gate

Phase 0, then Phase 1 items 1-3, then **one real review as a trial**.
Compare cost per question, share of questions that changed detection, and
send-backs with the figures above. Keep what paid off, drop what didn't,
then Phase 2. The kit registry can run beside it, since it touches other
files. Each new rule added to the skill should replace one: the skill and
briefs are read every session.
