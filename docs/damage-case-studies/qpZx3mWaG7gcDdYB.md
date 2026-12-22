# Case study: qpZx3mWaG7gcDdYB fight 5 (WoW)

Mythic Entombed Sentinels kill, 6:36, The Venomous Abyss; app Pull 3.
Log dated 2026-10-02 00:56 UTC. The user's first WoW damage study
(started 2026-10-13). The user drives the order of players; there's no VOD
for this kill, so top players' logs stand in for it.

## Data on disk

- `sampledata/wow/qpZx3mWaG7gcDdYB/` — the kill, refetched 2026-10-13
  (haste rating, haste buffs, startTime). Baselined.
- `sampledata/wow/NK1hBtW9rckdjq36/` — reference kill (fight 3, app Pull 2,
  5:26, 2026-10-04): the top Destruction Warlock (Player#13, also Demonology#1) and a
  99th-percentile Arms Warrior (Arms#6). Baselined.
- `sampledata/wow/3Vz6Qt2RyTPXwpJn/` — reference kill (fight 22, app
  Pull 1, 5:29), the user's pick (2026-10-13): 100th-percentile parses for
  Marksmanship (MM#11), Devastation (Player#5), Havoc (Havoc#6)
  and Arcane (Arcane#15). Three players died there (Falkeron 2:20, Player#4 2:25,
  Player#14 2:57, none raised). Baselined.
- `sampledata/wow/ACmXHMFtaPLR9k8w/` — reference kill (fight 15, app
  Pull 2, 5:03), the user's pick (2026-10-13): 99th-percentile parses for
  MM#18, Windwalker#17, Assassination#2, Retribution#13 (Retribution), Havoc#14, Arms#15,
  Blood#6; WoWAnalyzer pages for all saved. Baselined.
- `sampledata/wow/VWMbYPRyxCAmhZFj/` — reference kill (fight 9, app
  Pull 1, 5:20), the user's pick (2026-10-13): 99th-percentile ProtPal#6
  (Protection Paladin), Arms#6 (Arms), Windwalker#8 (Windwalker), Rogue#2
  (Subtlety), Arcane#20 (Arcane); Blueprint isn't on this fight. ProtPal#6's
  page saved. Baselined.
- `sampledata/wow/dBxtMyAc1zYHXQnK/` — reference kill (fight 18, app
  Pull 1, 5:52), the user's pick (2026-10-13): 100th-percentile Balance#12
  (Balance), 99th Player#1 (Marksmanship) and Player#3 (Havoc); pages saved.
  Baselined.
- `sampledata/wow/JZjf9x3mK76NzabP/` — reference kill (fight 9, app
  Pull 1, 5:30), the user's pick (2026-10-13): 99th-percentile Elemental#6
  (Elemental) and DemonHunter#4 (Havoc). Elemental#6's page saved. Baselined.
- `sampledata/wow/jmprxRc62fHCZy7g/` — reference kill (fight 25, app
  Pull 4, 6:15), the user's pick (2026-10-13): 99th-percentile BM#8
  (Beast Mastery); nobody else there is a 99th. Page saved. Baselined.
- `sampledata/wow/MAkCVqHfwx1vnDW8/` — reference kill (fight 9, app
  Pull 1, 5:00), the user's pick (2026-10-13): 99th-percentile Demonology#10
  (Demonology), Affliction#5 (Destruction), Catsneaks (Assassination), FrostDK#8
  (Frost DK); pages saved. Baselined.
- `sampledata/damage-wow/` — WoWAnalyzer Overview pages for every
  non-healer on the kill (16 pages).

## Players

Parse = Warcraft Logs DPS percentile on this kill, as the user pasted it
from the report's damage table (2026-10-13). References: the top player of
the spec in NK1hBtW9rckdjq36, 3Vz6Qt2RyTPXwpJn (100th percentile, user's
pick) or ACmXHMFtaPLR9k8w (99th, user's pick).

| Player | Spec | Parse | DPS | Reference | Status |
|---|---|---|---|---|---|
| Warlock#9 | Destruction Warlock | 57 | 227.9k | Player#13, Demonology#1 (NK) | **Done** |
| Demonology#7 | Demonology Warlock | 77 | 204.6k | Demonology#10 (MA) | **Done** |
| Arms#3 | Arms Warrior | 72 | 197.9k | Arms#6 (NK), Arms#15 (AC) | **Done** |
| Assassination#15 | Assassination Rogue | 75 | 195.0k | Assassination#2 (AC) | **Done** |
| Retribution#7 | Retribution Paladin | 71 | 194.8k | Retribution#13 (AC) | **Done** |
| MM#21 | Marksmanship Hunter | 47 | 188.9k | MM#11 (3V), MM#18 (AC) | **Done** (against MM#11) |
| Havoc#10 | Havoc Demon Hunter | 47 | 176.4k | Havoc#6 (3V), Havoc#14 (AC) | **Done** (against Havoc#6) |
| Arcane#17 | Arcane Mage | 33 | 175.9k | Arcane#15 (3V) | **Done** |
| Devastation#3 | Devastation Evoker | 51 | 172.3k | Player#5 (3V) | **Done** |
| BM#2 | Beast Mastery Hunter | 29 | 166.2k | BM#8 (jm) | **Done** |
| Arms#11 | Arms Warrior | 17 | 163.6k | Arms#6 (NK), Arms#15 (AC) | **Done** |
| Elemental#1 | Elemental Shaman | 30 | 163.1k | Elemental#6 (JZ) | **Done** |
| Balance#23 | Balance Druid | 6 | 152.4k | Balance#12 (dB) | **Done** |
| Windwalker#1 | Windwalker Monk | 14 | 150.4k | Windwalker#17 (AC) | **Done**, one open item |
| ProtPal#15 | Protection Paladin | 66 | 100.1k | ProtPal#6 (NK, VW) | **Done** |
| DeathKnight#9 | Blood Death Knight | 46 | 90.5k | Blood#6 (AC) | **Done** |
| RestoDruid#4 | Restoration Druid (healer) | 17 | 3.0k | — | not in scope |
| RestoSham#8 | Restoration Shaman (healer) | 27 | 2.3k | — | not in scope |
| RestoSham#3 | Restoration Shaman (healer) | 5 | 0.0k | — | not in scope |

## What was built (all committed)

- WoWAnalyzer extractor and audit (`tools/wowa-html.js`, `-audit.js`);
  every tool takes WoW codes; `tools/gcd-locks.js`.
- Engine: begin-cast pairing fix (same-instant queued casts); WoW GCD
  model through haste (`lib/damage/wow/haste.ts`); movement as its own
  category (blue; `DamageContext.movementWindows`, Entombed Sentinels
  windows measured); reference comparison shows the references' loss;
  `isAutoCast` (Bladestorm's Mortal Strikes); Bladestorm as a channel.
- Destruction: Summon Infernal 90s / Malevolence 60s, pre-pull Soul Fire,
  Backdraft waste (`castTimeProcFindings`), Havoc on the main target.
- Arms: Avatar / Colossus Smash drift recharged by Rage
  (`spentCooldownDrift`).

## Findings so far

- **Warlock#9:** 11.63M counted (2.97M movement). Against the top two
  Destruction Warlocks, ~14k/s of loss is the comparable part; the rest of
  the DPS gap is damage per GCD (gear ~6%, slime targeting 11% vs 3%).
  Havoc on Breath at 2:46 then attacked Breath (top players 0 of 9).
  Soul Fire's cooldown is ~45s (WoWAnalyzer's ~41s is wrong).
- **Arms#11 vs Arms#3 vs Arms#6:** Arms#11 4 Avatars (24% uptime) vs 7/6
  (43%/42%); 42% of casts at full Rage vs 36%/25%; Rage spent 3,500 vs
  4,552 / ~5,380 per 396s. The app now counts 1 Avatar + 1 Colossus Smash
  use lost for him.
- **Same-spec GCD pace (built 2026-10-13, user's choice;
  `lib/damage/pace.ts`, inference):** Arms#11 2.18M against Arms#3
  (1.13s vs 1.02s after ratings). With NK1hBtW9rckdjq36 loaded as a clear:
  Warlock#9 1.93M (vs Player#13), Balance#23 1.04M (vs Balance#4), DeathKnight#9 0.71M,
  ProtPal#15 0.47M. The old ~6–7M estimate double-counted idle the gap
  check already counts.

- **Devastation#3 (Devastation, Scalecommander):** 5.42M → 4.64M after four
  engine fixes (empowers read as cancelled, Dragonrage windows split by
  Animosity, Deep Breath's flight read as idle, channels counted as
  missing burst GCDs; they moved other casters' totals too). Dragonrage
  held 2:03 → 2:46 across Stasis: no lost use (WoWAnalyzer's 87% counts
  it). New: Strafing Run expired at 2:15 (one Deep Breath, ~0.25M). Record
  in the header of lib/damage/wow/specs/ranged.ts.

- **Devastation#3 vs Player#5 (3Vz6Qt2RyTPXwpJn):** rDPS 190k vs 281k.
  Est. loss 15.2k/s vs 11.0k/s, so ~4k/s is comparable play; the rest is
  damage per GCD and haste (rating haste 16.6% vs 34.7%: 31.8 vs 34.8 GCDs
  a minute). Empowers: release → next press + 0.5s per Disintegrate tick
  is ~27–28s for Fire Breath in both; Eternity Surge ~27s vs ~24–26s.
  Devastation#3's clear holds outside Stasis (Fire Breath 3:57 ~6s, Eternity
  Surge 3:54 ~10s and 5:04 ~4s) add up to under one use each: no empower
  check built. Disintegrate: 4.66 vs 4.93 ticks per cast (~6%, ~2M) and
  12.6 vs 16.6 casts a minute (Essence income, not built).
- **Dead-time fix (found on the reference):** a dead window closed at the
  player's next logged damage, and dead players' DoTs and pets keep
  logging; it now closes at the next cast. Devastation#3's 2:27 death went
  from 0.2s to 6.6s dead (battle res, 1.15M). The comparison also leaves
  reference players who died out of their spec's median.

- **MM#21 vs MM#11:** same pace (1.43s vs 1.44s) but 30.9 vs
  37.5 GCDs a minute: idle in his own mechanic windows (Murk 52%, Miasma
  40%, slime switch 29% vs 0–1%). Left as movement by the user's choice
  (lenient; docs/dps-analysis.md). Trueshot: no lost use (WoWAnalyzer's
  88% overstated). New combat potion check: his second potion from 5:04,
  0.89M; it also flags several players on all three kills.
- **GCD value fix (2026-10-13, found on Havoc#10):** hits logged under
  another id than their cast didn't count toward a GCD's value, so most
  players' gaps were underpriced; the numbers above predate it. Estimated
  loss per second now, own vs references: Warlock#9 46.2k vs 21.2k,
  Arms#11 30.8k vs 15.7k (Arms#3 13.0k), Devastation#3 20.6k vs 16.5k,
  MM#21 21.3k vs 8.2k, Havoc#10 28.2k vs 24.6k, Arcane#17 13.2k vs
  7.7k. Pace findings: Arms#11 3.46M, Warlock#9 3.23M, Balance#23 2.99M.
- **Havoc#10 vs Havoc#6:** Eternal Hunt wasted 4 of 6 (Eye Beam pressed
  just before The Hunt; the empowered one hits ~2×): new check, 0.58M.
  Metamorphosis 79% overstated (Stasis; no fourth use possible). Fury cap
  and small delays are a Havoc floor (Havoc#6 shows them too). Pace
  right for his haste; 47.8 vs 53.7 GCDs a minute.
- **Arcane#17 vs Arcane#15:** no new check. Excess is small GCD delays (9.5s
  vs 1.9s) and gaps; Touch of the Magi 84% overstated (held through
  Stasis to sync with Arcane Surge); Arcane Orb "bad" casts still beat his
  average GCD; casting through Stasis showed no payoff after it. The pace
  check's threshold went 3% → 5% (it flagged Arcane#15 on fit noise).
- **Retribution#7 vs Retribution#13 (ACmXHMFtaPLR9k8w):** est. loss 38.7k/s vs
  12.2k/s. New check: Holy Power lost at the cap, rebuilt from spender
  snapshots (33% vs 6%; WoWAnalyzer 41.9% vs 12.9%): 5.62M. Pace 1.15s vs
  1.02s (3.06M); second potion missed (1.77M). Cooldowns fine (Divine
  Toll at most one cast at the end).
- **DeathKnight#9 vs Blood#6 (ACmXHMFtaPLR9k8w):** no new check. Idle is
  the gap (uptime 74% vs 86%; 7.7k/s vs 3.5k/s est. loss); Runic Power
  waste 354 vs 48 per WoWAnalyzer, 115 vs 40 in the app, worth under 1M
  either way (Death Strike is mostly a heal). Same pace: his 0.90s base is
  the 99th-percentile Blood DK's too, so it's Blood's GCD, not a gap in
  the haste list. Missed second potion 0.83M.
- **Assassination#15 vs Assassination#2 (ACmXHMFtaPLR9k8w):** new: Vanish tracked for
  Assassination, valued by the Garrote it empowers (1.13M vs 0.35M), with
  a skipped opener use counted (openerUse): 0.78M. Same GCD rate (45.9 vs
  46.1/min); the app's gaps are an Energy floor for this spec (Assassination#2 reads
  more). The rest of the DPS gap is damage per GCD.
- **Windwalker#1 vs Windwalker#17 (ACmXHMFtaPLR9k8w):** cooldowns fine (Xuen, Zenith,
  Conduit); 39.6 vs 47.9 GCDs a minute (counted as gaps, 15.1k vs 8.5k/s
  est. loss). Main gap Fists of Fury (Open 1); Rising Sun Kick 5.9 vs 7.9
  a minute, Blackout Kick filler 10.3 vs 8.1.
- **Re-check against all eight reference kills (2026-10-13, last task).**
  Estimated loss per second, ours vs the spec's reference median (n =
  same-spec reference players): Warlock#9 49.4k vs 24.3k (6), Arms#11
  32.2k vs 10.1k (7), Arms#3 14.1k vs 10.1k (7), Retribution#7 33.2k vs 6.9k
  (3), Balance#23 38.6k vs 15.3k (10), Havoc#10 29.8k vs 21.9k (8),
  MM#21 18.8k vs 8.9k (9), Windwalker#1 15.3k vs 7.6k (6), Arcane#17 10.7k
  vs 2.1k (9), Elemental#1 11.3k vs 6.2k (7), BM#2 7.7k vs 0.6k (2),
  DeathKnight#9 6.9k vs 4.5k (10), ProtPal#15 6.2k vs 1.8k (4), Demonology#7 2.7k vs
  1.5k (3), Devastation#3 21.5k vs 26.1k (2), Assassination#15 15.7k vs 20.6k (6: the
  Assassination Energy floor). Every conclusion above held. The new
  references changed two checks:
  - **Pace check:** the fastest of many references drifted low
    (Balance#23's benchmark became a non-top Balance at 0.98s, 4.03M) and
    flagged the 99th-percentile DemonHunter#4. It now takes the median of the
    same-spec players: Balance#23 1.43M, Warlock#9 2.16M, BM#2
    1.37M with all references; Retribution#7 and Arms#11 drop out against the full
    set (still flagged on the pull alone, against Retribution#13 / Arms#3).
  - **Potions:** WoWAnalyzer calls one potion right on a 5:20 kill
    (ProtPal#6, 18s left) and flags a 5:29 one (MM#11, 26s): room left
    now must be 20s, not 10s.
  - Top players confirm the other new checks: Eternal Hunt misses on
    Havoc#14 (3 of 5), DemonHunter#4 (2 of 6), Player#3 (1 of 6), each also flagged by
    WoWAnalyzer; Vanish on Catsneaks (WoWAnalyzer 55%); Balance spenders
    outside Eclipse 4–9 on top Balance players; Holy Power 6% on
    Retribution#13.
- **ProtPal#15 vs ProtPal#6 (VWMbYPRyxCAmhZFj):** no new check; cooldowns,
  defensives and Holy Power close; idle 6.7k/s vs 3.1k/s; potion 0.90M.
  Every non-healer on the kill is now done.
- **Balance#23 vs Balance#12 (dBxtMyAc1zYHXQnK):** new check: Astral Power
  spenders outside Eclipse / Incarnation, not near the cap (26 vs 4;
  WoWAnalyzer 28 vs 4): 1.69M. Also pace (2.61M), 22 cancelled Starfires,
  idle (25.0k/s vs 12.0k/s est. loss).
- **Elemental#1 vs Elemental#6 (JZjf9x3mK76NzabP):** no new check; same
  cooldowns and spending; idle 10.3k/s vs 4.6k/s est. loss (small delays
  18.1s); movement larger (lenient). Died at the very end (6:33).
- **BM#2 vs BM#8 (jmprxRc62fHCZy7g):** rates match; the
  Focus-cap finding (888k, Barbed Shot at full Focus) was wrong: BM#8
  did it more. Barbed Shot now excluded for BM (1.73M → 0.90M). Left: pace
  (1.63M against the log's other BM, Player#9), Stasis idle (forced).
- **Demonology#7 vs Demonology#10 (MAkCVqHfwx1vnDW8):** no new check; rates match,
  the gap is talents (Shadow Nova). Implosion 48% is mostly Stasis.
- **Matches in ACmXHMFtaPLR9k8w:** Blood#6 ↔ DeathKnight#9, Assassination#2
  (Assassination) ↔ Assassination#15, Windwalker#17 (Windwalker) ↔ Windwalker#1, Arms#15 (Arms)
  ↔ Arms#11 / Arms#3, MM#18 (Marksmanship) ↔ MM#21, Havoc#14
  (Havoc) ↔ Havoc#10. User's WCL parses (2026-10-13): Warlock#9 57,
  Demonology#7 77, Arms#3 72, Assassination#15 75, Retribution#7 71, MM#21 47, Havoc#10 47,
  Arcane#17 33, Devastation#3 51, BM#2 29, Arms#11 17, Elemental#1 30,
  Balance#23 6, Windwalker#1 14, ProtPal#15 66, DeathKnight#9 46.
- **Wider streams (user, 2026-10-13: keep useful data):** the player-buff
  stream now also keeps every self-applied buff (Windwalker#1 1,320 → 3,364
  events, Hit Combo, Combo Strikes, Tigereye Brew, Rushing Wind Kick) and
  the fetch keeps each player's whole CombatantInfo (stats, talents, gear).
  All four study kills refetched (+~2.5MB each); baselines and every
  damage finding unchanged.
- Potion buffs added to the stream; all three kills refetched
  (2026-10-13) and baselines checked.

## Open

1. **Windwalker#1's Fists of Fury (user to decide).** 4.4 vs Windwalker#17's 7.2
   casts per unforced minute; unforced interval median 12.9s vs 7.7s. By
   WoWAnalyzer's stretches ~3.6s vs ~1.2s of each cycle is ready-but-
   unpressed (the rest is a shorter cooldown for Windwalker#17: haste, resets).
   Rough cost: ~2.4s × ~27 casts ≈ 5 Fists × (470k − 62k Blackout Kick)
   ≈ 2M. Not built: the resets aren't in the log. Checked 2026-10-13
   with Windwalker#1's unfiltered buffs (4,031 events, 80 ids): no buff lines
   up with early Fists, and interval + 1–3s per Blackout Kick (more in
   Zenith) still leaves the fastest Fists 3–4.4s apart against 8–17s
   typical, for Windwalker#17 too. WoW's cooldown reductions are server-side and
   not logged. Left: a reference-rate inference scaled by the cooldown
   difference (user to decide).
2. **Patch table for WoW** (docs/open-items.md): none yet.

## Next

Every non-healer on the kill is done against a 99th/100th-percentile
reference (2026-10-13). Left, at the user's call: the open items above
(Fists of Fury; the pace check's gear-haste conversion and WoW crit luck
in docs/open-items.md), and optional re-checks of earlier players against
the later reference kills (Arms#11 vs Arms#15 / Arms#6, MM#21 vs
MM#18 / Player#1, Havoc#10 vs Havoc#14 / DemonHunter#4 / Player#3, Warlock#9
vs Affliction#5, Assassination#15 vs Catsneaks). All references at once:
`damage-compare-wow sampledata/wow/qpZx3mWaG7gcDdYB --refs=NK1hBtW9rckdjq36,3Vz6Qt2RyTPXwpJn,ACmXHMFtaPLR9k8w,MAkCVqHfwx1vnDW8,jmprxRc62fHCZy7g,JZjf9x3mK76NzabP,dBxtMyAc1zYHXQnK,VWMbYPRyxCAmhZFj`.
