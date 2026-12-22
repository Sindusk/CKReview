---
name: refine-module
description: Refine an existing WoW or FFXIV boss detection module against a log the user supplies. Runs the module on that report, finds the calls it isn't sure of (candidate pairs, player-less errors, unexplained deaths, generic cutoffs, kill errors, thresholds near their edge), asks numbered VOD questions, then applies the user's answers as narrow fixes with rulings, validates and commits. Use when the user gives a report to review or refine a boss's detection with, or answers VOD questions about one.
argument-hint: <report URL or code> [boss / fight name] [pull numbers]
---

# Refine a boss module with a reviewed log

`refine.js prepare` packs the facts → an analyst writes questions and
evidence → the user answers a batch → implementers make narrow fixes →
main reviews, rules, validates, commits, follows up.

**Main stays small.** Cost is requests × context, and main starts at ~79k
tokens against a worker's ~14k: it was 40% of the last four sessions
(docs/refine-process-plan.md). So main never reads headers, PITFALLS,
modules or raw tool dumps, leaves clerical work to `refine.js`, and puts
independent calls in one request. Target: under 30 requests.

`R` below is `node .claude/skills/refine-module/tools/refine.js`.

**The user's review is ground truth** (README philosophy 6). CLAUDE.md
applies throughout; the parts that bite here: MM:SS and "Pull X"; no
character names in code or docs (`--jobs`); rulings only from a VOD
review, new ones only, never edited; commit and push without asking,
never deploy; never refetch a removed log to check rulings.

**Agents:** analyst `refine-worker` (Opus), implementers
`refine-worker-light` (Sonnet). Don't pass `model`. A group whose Sonnet
fix came back wrong goes to `refine-worker` next time. A Haiku agent only
for clerical reading (tables, lookups), never for who was at fault. No
Workflow tool unless the user asks. Briefs: [briefs.md](briefs.md).

## 0. Identify the boss

- Fight names decide the boss, never the title: `meta.json` if on disk,
  else `node scripts/fetch-<ff|wow>-report.js <code> --meta-only`.
- Module paths: the tree at the top of
  [lib/mechanics/README.md](../../../lib/mechanics/README.md), or
  `wow/registry.ts`.
- Unknown which pulls the VOD covers? Ask now.
- **No `sheet.ts` beside the module** (lib/mechanics/fight-sheet.ts)?
  Ask once, with step 2's questions, whether they have a plan or diagram
  to paste. Draft the rest from the logs, by slot. Never send a list of
  strategy questions with no pull behind them: the user can't answer
  those (2026-12-22). A draft item is settled by a question about one
  pull at MM:SS that turns on it.

## 1. Prepare and analyze

1. Fetch only this fight if needed, in the background; snapshot a new
   report with `node scripts/validate.js --update sampledata/<game>/<code>`.
2. `R prepare <game> <code> "<fight>" --out <scratchpad>/<code>-pack.md`
3. Send briefs.md's **Analyst** brief with the pack's path. It returns the
   question list and an evidence file. Read the list, not the evidence.

**A pull is over** at the first error or death after which it can't lead
to a clear (the sheet's wipe conditions; a tank death; a failed tower
that kills; a Damage Down then a called reset; the cutoff). Nothing after
it is worth a question, unless the cutoff itself looks wrong.

## 2. Ask

CLAUDE.md's VOD format: one list, 1, 2, 3 …, by pull; each item "Pull X
MM:SS", what detection says with its players, the exact thing to look at.
About a dozen, spent where an answer can change a rule:
- first, calls whose answer changes detection, or tests a waiting signal
  or draft sheet item;
- at most three confirmations, only of rules with no ruling yet (30% of
  past questions just confirmed a call);
- none the log can't use either way (18% ended "can't tell").

## 3. Check the answers before encoding them

1. Map names with `node .claude/skills/refine-module/tools/pull-errors.js
   <game> <code> "<fight>" --roster`, never from memory. Save the answers,
   names replaced by jobs, to `<scratchpad>/<code>-answers.md`, numbered.
2. Compare each with its evidence
   (`python -I tools/docs.py <evidence> "Q<n>"`):
   - **Agree:** encode.
   - **Disagree** on who or where: pin the confirmed part, ask the rest.
   - **Hedged or contradictory** ("counts as a wipe, but we got further",
     "I guess"), or against the analyst's reading: **say back in one line
     what you'll encode, with the time, and wait.** An answer like that
     became a wrong ruling on 2026-11-25. Hold only that item.
   - **Can't settle:** keep the behavior, leave it unruled.
   - **One pull only:** no rule. Add it to the sheet's `waitingSignals`
     with its values.
3. A general statement ("that always ends the pull", "the taker moves")
   goes into the sheet as confirmed, with the date.

Confirmed as detected: a ruling only. Anything else: an implementer.

## 4. Implementers

- One per mechanic group, **at most three detection-changing answers
  each**: past 60 requests an agent rereads 130k of context every step.
  Two for one file run one after the other. Merge one-answer groups.
- `R brief <evidence> --questions … --answers <answers file> …` prints
  the brief; add only what the tool can't know.
- **Waves:** a fix to shared code (`common.ts`, `player-position`,
  `error-rules`) runs first and alone; review, check and `--update` it
  before the next wave. In a wave, parallel only when files don't overlap.
- They never edit rulings, `--update` or commit.

## 5. Validate and record

1. Every diff line in each summary must be an intended consequence, on
   every report of the boss. Send back anything else.
2. `R close <game> "<fight>" <mechanic…>`: scoped `--check` plus tsc.
   Cross-boss code: `--game <ff|wow>` instead.
3. Rulings: put the reviewed PINS in a `.jsonl`, `R rule <file>` (dry
   run), read them, `--write`. Pin ruleId + player; `name` or `t` only
   when the rule fires twice on that player. Only what the VOD confirmed.
   A broken existing ruling is reported, not rewritten.
4. `R close` again, then `--update` the reviewed folders.
5. Implementers update RULES IMPLEMENTED, VERIFIED and the DIGEST; check
   that they did, and add the "VOD review <date>" line. What generalizes
   goes into [PITFALLS.md](../../../lib/mechanics/PITFALLS.md), replacing
   an entry where it can.
6. Commit with the co-author trailer, push, say it's ready to deploy.

## 6. Follow up

Say what changed per answer and which cutoffs moved, and give the count
of unreviewed calls that moved in older reports with the one or two
riskiest. Then a short list, same format, only of new calls this VOD can
check that fall before their pull was over. Stop when the user says so.

## Cost

After the commit:

    python -I ~/Documents/CCT/cost-analysis/session_costs.py --session <id prefix> --no-splitrail

Add one line to [cost-log.md](cost-log.md): questions, how many changed
detection / confirmed / unsettled, send-backs, total, per question,
main / analyst / implementers. Compare before changing this procedure.
**A rule added here replaces one:** this file is read every session.
