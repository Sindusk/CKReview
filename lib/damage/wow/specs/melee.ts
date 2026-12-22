// lib/damage/wow/specs/melee.ts
//
// Melee checks (docs/archive/damage-analysis-plan.md, "WoW build order" step 6, third
// role batch, 2026-10-06). Which cooldowns and windows matter was informed
// by WoWAnalyzer (read, not copied: AGPL); every id is from our own logs
// (lib/damage/wow/spell-data.ts, the status the spec's cooldown puts on
// them). Sample players per spec: Arms 19, Windwalker 10, Havoc 9,
// Retribution 8, Assassination 6, Subtlety 4, Unholy 3 (31 player-pulls
// since its audit pass, below), Frost DK 2, Fury 2
// (18 player-pulls since its audit pass, below),
// Feral, Survival and Outlaw 1 each (fewer than 3: unverified; Feral has
// 14 player-pulls, Survival 13 and Outlaw 17 since their audit passes,
// below).
//
// Every melee spec gets:
// - its main cooldown's window (burstGcdFindings): GCDs that fit vs GCDs
//   pressed. The window's bonus is read from the player's own hits
//   (observedWindowBonus, capped at 30%), so it's inference.
// - its main resource capped (primaryResourceCapFindings): Rage, Fury,
//   Runic Power, Energy or Focus, whichever the player's casts log most;
//   spenders are every cast that logged a cost of it. Energy and Focus
//   regenerate, and their spenders cost them, so most of that waste stays
//   invisible: the check sees only non-spending casts made at the cap.
// Tracked cooldowns are in tracked-cooldowns.ts.
//
// Windwalker, checked against WoWAnalyzer on qpZx3mWaG7gcDdYB pull 3
// (Windwalker#1; reference ACmXHMFtaPLR9k8w's Windwalker#17, 99th percentile; checked
// 2026-10-13):
// - Matched: Invoke Xuen and Zenith 100%, Celestial Conduit 5/5 for both;
//   potions 2/2. GCDs a minute 39.6 vs 47.9 (WW's GCD is a fixed 1.0s),
//   counted as gaps and delays.
// - Fists of Fury 65% vs 84%, 4.4 vs 7.2 casts per unforced minute:
//   built in the WoWAnalyzer audit's phase 3 (2026-10-17) as "Fists of
//   Fury held", with the cooldown rebuilt from what the log shows (haste,
//   Heart of the Jade Serpent, Blackout Kicks, critical kicks), and
//   "Zenith Stomp unused" beside it. Both live in windwalker.ts, whose
//   header has the models and measurements. Most of the gap WoWAnalyzer
//   counted sits in Vitriolic Stasis (forced): the check finds 394k on
//   Windwalker#1 here, none on Windwalker#17.
// - Not adopted: Touch of Karma 1 cast vs 3 (a defensive); Combo Strikes
//   mastery breaks 3 vs 0; proc grades similar.
//
// Assassination, checked against WoWAnalyzer on qpZx3mWaG7gcDdYB pull 3
// (Assassination#15; reference ACmXHMFtaPLR9k8w's Assassination#2, 99th percentile; checked
// 2026-10-13):
// - Matched: Vanish 61%, opener use skipped (tracked-cooldowns.ts, Vanish
//   with openerUse and the Garrote it empowers: 784k). Potions 2/2.
// - Similar to the reference: Envenom (20 bad vs 25), Rupture, Garrote,
//   Fan of Knives on one target (56% vs 51%), Deathmark, Kingsbane.
// - Not adopted: Energy waste 4.0% vs 0.7% (both "perfect"; regen waste
//   isn't in the log).
// - A floor: GCD gaps. Assassination waits on Energy; Assassination#15 presses 45.9
//   GCDs a minute to Assassination#2's 46.1 and reads 15.6k/s estimated loss to
//   Assassination#2's 23.4k/s. The four top parses fetched in the audit sit at
//   73–80% GCD uptime too.
// - WoWAnalyzer audit phase 3 (2026-10-17, docs/wowa-audit/
//   rogue-assassination.md; WoWAnalyzer's Assassination is stale):
//   "Rupture off every enemy", "Garrote off every enemy" and "Rupture
//   refreshed early" are in assassination.ts, whose header has the bleed
//   durations, the models and the numbers (top players 0–111k a pull,
//   weaker up to 457k). Vanish drift now prices a player with no Vanish
//   Garrote at 2× their ordinary one (tracked-cooldowns.ts; Assassination#6 read 0).
//   Re-run on the top players: Vanish, Deathmark, Energy at the cap and
//   the Kingsbane window fire little or not at all; Kingsbane drift reads
//   777k on Assassination#7 (z8rQ23NBy4LwM6PZ, burst opened at 0:19). Combo points
//   at the cap and low-point Envenoms fire on the top players as much and
//   aren't built.
//
// Retribution, checked against WoWAnalyzer on qpZx3mWaG7gcDdYB pull 3
// (Retribution#7; reference ACmXHMFtaPLR9k8w fight 15's Retribution#13, 99th
// percentile, page saved; checked 2026-10-13):
// - Matched: Holy Power wasted 41.9% vs 12.9% (holyPowerWaste rebuilds
//   33% vs 6% after forced time: 5.62M vs 1.14M); ability uptime 80.1% vs
//   91.3%; one combat potion of two (potion.ts, 1.77M). The pace check
//   finds his base GCD 1.15s against 1.02s from Retribution#13 (3.06M).
// - Cooldowns: Avenging Wrath, Execution Sentence 100%; Wake of Ashes 89%
//   (its holds were in Stasis; no lost use). Divine Toll 90%: ~27s of holds
//   outside Stasis cost at most a cast just before the kill (tracked since
//   the audit: 132k here).
// - Not adopted: Expurgation 88% vs 92% (small).
// - WoWAnalyzer audit phase 3 (2026-10-17, docs/wowa-audit/
//   paladin-retribution.md): retribution.ts holds the models and numbers.
//   The tracked cooldowns now have a value per use (Avenging Wrath and
//   Execution Sentence were worth 0, so their drift never showed), Divine
//   Toll is tracked (a clean 60s on Retribution), and all four honor the
//   fight's hold windows (Vashnik's Imbibes, Ula'tek's Hearts). New:
//   "Divine Arbiter expired unused". Re-run on the top players: Holy Power
//   capped reads 3–13% of generation on them (0.36–3.29M; Retribution#6, 100th on
//   Vashnik, the most) against 19–33% on the weaker (Retribution#7 5.62M here), as
//   WoWAnalyzer has it (Retribution#13 12.9%): a real, common loss, kept. The
//   window and pace checks fire on the top players little or not at all.
//
// Arms, WoWAnalyzer audit phase 3 (2026-10-17, docs/wowa-audit/
// warrior-arms.md; WoWAnalyzer's Arms is "Foundation" support and grades
// almost nothing): "Colossus Smash drift" revalued by the window's armor
// (it had read 10–24% from unmitigated hits; the after-armor ratio is
// ×1.3–1.6) and "Bladestorm outside Colossus Smash" are in arms.ts, whose
// header has the models and numbers. Every sample player is Slayer with
// Colossus Smash; the Colossus, Demolish, Ravager and Champion's Spear
// rules fire on nothing. Rend and Deep Wounds uptime measured and not
// built (Rend ~3k/s; Deep Wounds fires on the top players as much).
//
// Fury, WoWAnalyzer audit phase 3 (2026-10-17, docs/wowa-audit/
// warrior-fury.md; WoWAnalyzer's Fury is "Foundation" support and grades
// almost nothing; no case study). Measured on 18 player-pulls (top Fury#9,
// Fury#14, Fury#4, Fury#18; weak Fury#5, Fury#11, Fury#13,
// Fury#2), 16 Slayer and 2 Mountain Thane. fury.ts holds the models and
// numbers: "Rampage held while unenraged" (top 0–116k, Fury#8 285k; weak
// up to 575k), Recklessness drift (72s less 1s per 40 Rage spent, valued
// by its window at 1.7–4.0M a use; fires on none of the 18) in place of
// the tracked fixed 41s that was worth 0 a use, and Fury's own Rage cap
// check: the shared one read 0.47–1.01M on the top players from casts
// inside Recklessness (where Crushing Blow and Bloodbath out-hit Rampage
// ~2×) and Bladestorm's own Bloodthirsts (game.ts now reads those as the
// channel's, not presses); outside both it reads top 0–81k, weak 19–294k.
// Odyn's Fury drift is now valued by its hits under all three ids with
// burstHold (tracked-cooldowns.ts; top none, Fury#8 103k, Fury#11
// 338k). The Recklessness window stays (top 0–79k, weak 18–252k).
//
// Frost Death Knight, WoWAnalyzer audit phase 3 (2026-10-17, docs/wowa-audit/
// deathknight-frost.md; WoWAnalyzer's Frost lags a patch and grades only a
// guide). No case study; measured on 31 player-pulls (top FrostDK#9,
// FrostDK#8, FrostDK#14, FrostDK#3; the static's DeathKnight#9 on 16). frostdk.ts holds
// the models and numbers: "Killing Machine lost" (expiries and Empower Rune
// Weapon pressed at two stacks, valued as an Obliterate with it less one
// without; moved there from procs.ts), "Rime overwritten", "Frostscythe on
// one enemy", and Breath of Sindragosa / Frostwyrm's Fury held with the
// wait for the next Pillar excused up to its break-even. The tracked
// Pillar of Frost now has a value per use (its window) and Reaper's Mark
// counts its hits under all three ids. Frost gets no Runic Power cap
// check: the shared one read 0.08–2.49M on the top players as on the weak,
// from casts that generate nothing, and rebuilt properly the overflow is
// 10–27% of generation on every player, a GCD-bound floor (frostdk.ts).
// The Pillar of Frost window stays: top 0–31k, weaker up to 95k a pull.
//
// Unholy Death Knight, WoWAnalyzer audit phase 3 (2026-10-17, docs/wowa-audit/
// deathknight-unholy.md; WoWAnalyzer's Unholy lags a patch and grades only a
// guide). No case study; measured on 31 player-pulls (top Unholy#13, Unholy#12,
// Unholy#2, Unholy#15; weak Unholy#9, Unholy#6, Unholy#1, Unholy#21).
// unholy.ts holds the models and numbers: "Dread Plague off every enemy" and
// "Virulent Plague off every enemy" (valued by ticks and the Erupts the
// strikes burst from it; Blightfall without a Putrefy after it leaves Dread
// Plague off: top 0–160k, weak up to 1.85M), "Strike without a Lesser Ghoul"
// (top 0–4 a pull, weak 17–37) and "Sudden Doom lost" (expired or gained at
// two stacks, priced at what it adds to the coil). The tracked Dark
// Transformation and Army of the Dead now have a value per use (both were
// worth 0). Unholy gets no Runic Power cap check: every cast it could see at
// the cap generates none (unholy.ts). An Unholy GCD now counts the plague
// Erupts and the Lesser Ghouls' Orders its presses set off (game.ts). The
// Dark Transformation window stays: top 0k, weak up to 170k a pull.
//
// Feral Druid, WoWAnalyzer audit phase 3 (2026-10-17, docs/wowa-audit/
// druid-feral.md; no case study). Measured on 14 player-pulls of 13
// players fetched for it (top Feral#1, Feral#11, Feral#10, Feral#8, Feral#7;
// weak Feral#2, Feral#3, Feral#4, Feral#5, Feral#9). feral.ts
// holds the models and numbers: "Rip off every enemy" (top none, weak up
// to 241k), "Ferocious Bite below 5 points" (top 0–37k, weak up to 332k),
// the window check for Incarnation players (the one here is Berserk's),
// and the tracked cooldowns' values per use (Tiger's Fury, Berserk,
// Incarnation, Convoke, Feral Frenzy were all worth 0, so their drift
// never showed; Convoke is 120s, Incarnation newly tracked). Clearcasting
// and Apex Predator's Craving expire in procs.ts. Lunar Inspiration's
// Moonfire is a GCD press (game.ts: Feral#8's gaps and delays 6.74M →
// 2.76M). Kept after re-running on the top players: the Berserk window
// (top 0.04–0.52M, Feral#8 the most; weak 0.02–0.29M: it prices idle the
// gap check also sees, at the window's bonus) and Energy at the cap (top
// 0.05–0.82M, Feral#1 the most from seven Tiger's Furies pressed at 120
// Energy; weak 0.35–1.07M). Tiger's Fury grants no Energy now (the next
// cast shows only regen), so a TF at the cap wastes only the regen.
//
// Subtlety Rogue, WoWAnalyzer audit phase 3 (2026-10-17, docs/wowa-audit/
// rogue-subtlety.md; no case study). Measured on 41 player-pulls (top
// Subtlety#25, Subtlety#21, Subtlety#1, Subtlety#22, Subtlety#7, Subtlety#3, Subtlety#17;
// weak Subtlety#23, Subtlety#5, Subtlety#10, Subtlety#12, Subtlety#9, Subtlety#16). subtlety.ts holds
// the models and numbers: "Big finisher without Ancient Arts" (Secret
// Technique, Coup de Grace or a Darkest Night Eviscerate pressed without
// the buff that echoes it, net of a builder first and a GCD's delay; top
// 0–0.87M but Subtlety#17 2.58M, weak 0.27–4.37M),
// "Secret Technique just before Shadow Dance" (top none but Subtlety#17 142k,
// weak up to 646k) and the Shadow Dance window (top 0–39k, weak up to
// 222k). Its Energy cap check skips the clones' Secret Technique casts
// (282449), which read as casts at the cap (top players 1.08–1.12M, now
// 0–251k). Tracked cooldowns: Shadow Blades and Goremaw's Bite were worth
// 0 a use (their hits log under other ids) and now count them; Shadow
// Dance is tracked (two charges, a fixed 20.0s recharge fitted to every
// player). None fires on the top players. The Shadow Blades window stays
// (top 0–39k, weak 0–82k). Nobody presses Rupture, so the Assassination
// bleed models have nothing to judge here.
//
// Enhancement Shaman, WoWAnalyzer audit phase 3 (2026-10-17, docs/wowa-audit/
// shaman-enhancement.md; no case study, not in the user's raids). Measured
// on 23 player-pulls (top Enhancement#5, Enhancement#2, Enhancement#6, Enhancement#17, fetched for it;
// weak Enhancement#10, Enhancement#8, Enhancement#1, Enhancement#14, Enhancement#9; the static's Elemental#1 on four
// pulls). Every player is the same Stormbringer / Ascendance build; nobody
// presses Doom Winds (a buff Ascendance and spenders give). Enhancement has
// no MELEE_WINDOWS entry: burstGcdFindings on Ascendance never fired
// (presses inside come every ~0.96s against the 1.1–1.25s modelled GCD), so
// enhancement.ts prices the gap check's idle inside it instead ("Idle in
// Ascendance": top 0–25k, weak up to 404k). And no primaryResourceCapFindings:
// its casts log only Mana; Maelstrom Weapon is a buff stack, read by
// "Maelstrom Weapon capped" (a non-spending press at 10 stacks: top
// 118–291k, weak up to 1.01M). Tracked (tracked-cooldowns.ts): Ascendance
// 120s valued by its window (3.5–7.5M a use; top none, Enhancement#8 5.96M) and
// Voltaic Blaze 10s (top 42–147k, weak up to 774k), both burstHold for
// Vashnik's Imbibes. Flame Shock uptime (top none). Stormsurge expiry
// (procs.ts). game.ts: a Stormstrike's Thorim's spender and Storm
// Unleashed's Crash Lightning are its twins (one GCD, not two).
//
// Survival Hunter, WoWAnalyzer audit phase 3 (2026-10-17, docs/wowa-audit/
// hunter-survival.md; WoWAnalyzer's Survival lags a patch and its priority
// checker is off; no case study, not in the user's raids). Measured on 13
// player-pulls of 12 players (top Survival#8, Survival#12, Survival#3, Survival#5,
// fetched for it; weak Survival#1, Survival#9, Survival#2, Survival#11, Survival#10,
// and the 20th-percentile Survival#4, Survival#7, Survival#6). survival.ts
// holds the models and numbers: "Tip of the Spear wasted" (a Kill Command at
// two stacks or more; top 0–66k, weak up to 319k), "Spender without Tip of
// the Spear" (top 0–151k, weak up to 334k) and "Takedown held" (cooldown 60,
// 75 or 90s by talent, read per player; valued by its hits and window,
// 0.70–1.58M a use; top 0–215k, weak up to 910k), which replaces the tracked
// Takedown (worth 0 a use), and "Moonlight Chakram expired unused" (15s on
// Survival, against Marksmanship's 17s in procs.ts; Survival#7 535k, top
// none). Survival gets no Focus cap check: Focus never
// limits it (0–11 casts a pull under a Raptor Strike's 30), and the shared
// check read 0.61–1.30M on the top players from Kill Commands at the cap.
// The Kill Command's pet hit is now its press's damage (game.ts). The
// Takedown window stays (top none, weak 0–45k).
//
// Outlaw Rogue, WoWAnalyzer audit phase 3 (2026-10-17, docs/wowa-audit/
// rogue-outlaw.md; WoWAnalyzer's Outlaw lags a patch and grades only a
// guide; no case study, not in the user's raids). Measured on 17
// player-pulls (top Outlaw#8, Outlaw#10, Outlaw#13, Outlaw#3, Outlaw#16,
// Outlaw#14; weak Outlaw#7, Outlaw#5, Outlaw#15, Outlaw#11), all Trickster.
// outlaw.ts holds the models and numbers: "Finisher below 6 combo points"
// (after a builder, without Opportunity; top 0–159k, weak up to 342k).
// Outlaw gets no Energy cap check: Energy never limits it, and the shared
// one read 0.07–1.32M on the top players (Blade Rush at the cap, Adrenaline
// Rush at 200, which raises the cap). Opportunity's expiry is in procs.ts,
// and Preparation is a GCD press (game.ts: ~0.3M of the top players'
// "gaps"). Adrenaline Rush, Killing Spree and Blade Rush stay untracked: no
// Restless Blades rule fits the log. The Adrenaline Rush window stays (one
// finding in 17, Outlaw#11 66k).
//
// Havoc, checked against WoWAnalyzer on qpZx3mWaG7gcDdYB pull 3
// (Havoc#10; reference 3Vz6Qt2RyTPXwpJn's Havoc#6, 100th percentile,
// page saved; checked 2026-10-13):
// - Matched: Eternal Hunt 2 good of 6 (eternalHunt below); potions 2/2.
// - Overstated: Metamorphosis 79% (0:09, 2:53, 5:23): the 2:08 → 2:53 hold
//   ran into Stasis, and 5:23 instead of 4:53 still leaves no fourth use
//   before the kill. Eye Beam 99%, The Hunt 100%, Essence Break 93% (the
//   app: one use, 88k).
// - A floor, not his mistake: Fury at the cap (2.24M, mostly Reaver's
//   Glaive) and small GCD delays (2.64M); Havoc#6 shows 2.32M and 3.64M.
//   WoWAnalyzer rates both players' Fury waste good (13.7% / 17.5%).
// - WoWAnalyzer audit phase 3 (2026-10-17, docs/wowa-audit/
//   demonhunter-havoc.md): "Eye Beam held" (cooldown rebuilt from Cycle of
//   Hatred stacks and the Metamorphosis reset) and "Death Sweep reset
//   unused" (the Blade Dance / Death Sweep reset each Eye Beam leaves) are in
//   havoc.ts, whose header has the models and numbers. Reaver's Glaive
//   (442294) wasn't in the spell survey, so each press read as an idle
//   GCD; game.ts now marks it on-GCD. Most of the delays above were that:
//   Havoc#10's GCD delays went from 6.27M to 3.29M, Havoc#13's (99.9th) from
//   4.79M to 2.29M. Left unbuilt: Blade Dance / Death Sweep held, for want of
//   a cooldown model (9.5 presses an unforced minute against 10.8–12.7).

import type { JobCheck } from "../../types";
import { finding } from "../../checks";
import { forcedPart } from "../../timeline";
import { burstGcdFindings, k, observedWindowBonus, primaryResourceCapFindings, spenderSnapshotWaste, spentCooldownDrift } from "./shared";
import { WINDWALKER_CHECKS } from "./windwalker";
import { HAVOC_CHECKS } from "./havoc";
import { ARMS_CHECKS } from "./arms";
import { RETRIBUTION_CHECKS } from "./retribution";
import { FROST_DK_CHECKS } from "./frostdk";
import { ASSASSINATION_CHECKS } from "./assassination";
import { FERAL_CHECKS } from "./feral";
import { SUBTLETY_CHECKS } from "./subtlety";
import { ENHANCEMENT_CHECKS } from "./enhancement";
import { FURY_CHECKS } from "./fury";
import { UNHOLY_CHECKS } from "./unholy";
import { SURVIVAL_CHECKS } from "./survival";
import { OUTLAW_CHECKS } from "./outlaw";

const window = (statusId: number, name: string): JobCheck => (ctx) => burstGcdFindings(ctx, {
  statusId, name,
  bonus: observedWindowBonus,
  bonusBasis: "the window's bonus read from the player's own hits, inside vs outside, capped at 30%",
  inference: true,
});

// Main cooldown buff per spec (status id as logged on the player).
const MELEE_WINDOWS: Record<string, [number, string]> = {
  "Arms Warrior":           [107574, "Avatar"],
  "Fury Warrior":           [1719, "Recklessness"],
  "Retribution Paladin":    [31884, "Avenging Wrath"],
  "Havoc Demon Hunter":     [162264, "Metamorphosis"],
  "Windwalker Monk":        [123904, "Invoke Xuen"],
  "Frost Death Knight":     [51271, "Pillar of Frost"],
  "Unholy Death Knight":    [1235391, "Dark Transformation"],
  "Assassination Rogue":    [385627, "Kingsbane"],
  "Subtlety Rogue":         [121471, "Shadow Blades"],
  "Outlaw Rogue":           [13750, "Adrenaline Rush"],
  "Feral Druid":            [106951, "Berserk"],
  "Survival Hunter":        [1250646, "Takedown"],
};

// Arms: Avatar and Colossus Smash recharge with Rage spent (shared.ts
// spentCooldownDrift has the measurement). Colossus Smash's window is a
// buff on the Warrior (208086, 13 on Arms#3's 13 casts), not an enemy
// debuff, and it lowers armor rather than raising damage, so its drift
// lives in arms.ts with its own value per use. Bladestorm's cooldown
// can't be rebuilt (11–20s comebacks); its placement against Colossus
// Smash is arms.ts's.
const ARMS_SPENT: JobCheck[] = [
  (ctx) => spentCooldownDrift(ctx, {
    name: "Avatar", actionIds: [107574], baseMs: 90_000, resourceType: 1, scale: 10, unitsPerSecond: 20,
    firstUseOffsetMs: 3_000, window: { buffId: 107574 },
  }),
  // Colossus Smash's drift is in arms.ts, valued by its armor window.
];

// Havoc's Eternal Hunt: The Hunt (370965) grants Empowered Eye Beam
// (1271144; in the buff stream since 2026-10-17, 12s: Havoc#13's from the
// 4:29 Hunt on LckJC7GMhQvD6rdw ran out at 4:41), consumed by the next Eye Beam. On
// 3Vz6Qt2RyTPXwpJn the 100th-percentile Havoc#6 pressed Eye Beam 0.3–4.2s
// after every Hunt, for 1.8–2.6× an ordinary Eye Beam (median ~2.1×).
// Havoc#10 (qpZx3mWaG7gcDdYB pull 3) pressed Eye Beam just before four of
// his six Hunts, so the next came 15–20s later at ordinary damage
// (WoWAnalyzer: 2 good, 4 bad); 6.7s after still counted (2.65×). An Eye
// Beam within EMPOWERED_MS of the Hunt counts as empowered (the buff's
// length isn't logged; 6.7s in, 15.1s out). Lost per miss: the player's own
// empowered average less their ordinary average (both measured; 2.1× the
// ordinary when they had no empowered one). Inference.
const THE_HUNT = 370965;
const EMPOWERED_MS = 10_000;
const EMPOWERED_RATIO = 2.1;
const eternalHunt: JobCheck = (ctx) => {
  const hunts = ctx.player.casts.filter((c) => c.abilityId === THE_HUNT && c.timestamp < ctx.endMs).map((c) => c.timestamp);
  const beams = ctx.player.casts.filter((c) => c.abilityName === "Eye Beam").map((c) => c.timestamp).sort((a, b) => a - b);
  if (hunts.length === 0 || beams.length < 3) return [];
  const hits = ctx.player.damageDone.filter((h) => !h.pet && h.abilityName === "Eye Beam");
  const dmgOf = (i: number) => hits.filter((h) => h.timestamp >= beams[i] && h.timestamp < Math.min(beams[i + 1] ?? Infinity, beams[i] + 4_000))
    .reduce((a, h) => a + (h.amount ?? 0), 0);
  const empowered = new Set<number>();
  const missed: number[] = [];
  for (const h of hunts) {
    const i = beams.findIndex((t) => t > h);
    if (i >= 0 && beams[i] - h <= EMPOWERED_MS) empowered.add(i);
    else if (forcedPart(h, h + EMPOWERED_MS, ctx.forced).ms < EMPOWERED_MS / 2) missed.push(h);
  }
  if (missed.length === 0) return [];
  const avg = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;
  const ordinary = avg(beams.map((_, i) => i).filter((i) => !empowered.has(i)).map(dmgOf));
  const boosted = empowered.size ? avg([...empowered].map(dmgOf)) : ordinary * EMPOWERED_RATIO;
  const per = Math.max(0, boosted - ordinary);
  const clock = (ms: number) => { const t = Math.round(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
  return [finding(ctx, {
    kind: "proc-lost", startMs: missed[0], endMs: missed[missed.length - 1] + EMPOWERED_MS, forced: false, inference: true,
    label: "Eternal Hunt not used",
    lostDamage: missed.length * per,
    basis: `${missed.length} × (${k(boosted)} empowered Eye Beam${empowered.size ? ` (${empowered.size} here)` : ` (${EMPOWERED_RATIO}× assumed)`} − ${k(ordinary)} ordinary)`,
    detail: `No Eye Beam within ${EMPOWERED_MS / 1000}s of The Hunt at ${missed.map(clock).join(", ")} (${hunts.length - missed.length} of ${hunts.length} used)`,
    moments: missed.map((t) => ({ startMs: t, endMs: t + EMPOWERED_MS, detail: `The Hunt at ${clock(t)}: no Eye Beam within ${EMPOWERED_MS / 1000}s` })),
  })];
};

// Retribution's Holy Power (type 9), logged on spenders only
// (shared.ts spenderSnapshotWaste has the method and its check).
const holyPowerWaste: JobCheck = (ctx) => spenderSnapshotWaste(ctx, { type: 9, name: "Holy Power" });

export const MELEE_CHECKS: Record<string, JobCheck[]> = {
  ...Object.fromEntries(Object.entries(MELEE_WINDOWS).map(([spec, [id, name]]) => [spec, [
    window(id, name),
    // Frost DK: no Runic Power cap check (see the header's Frost Death Knight notes).
    // Subtlety: its own Energy cap check, without the clones' Secret Technique casts (subtlety.ts).
    // Fury: its own Rage cap check, outside Recklessness (fury.ts).
    // Unholy DK: no Runic Power cap check either (unholy.ts header).
    // Survival: no Focus cap check; Focus never limits it (survival.ts header).
    // Outlaw: no Energy cap check; Energy never limits it (outlaw.ts header).
    ...(spec === "Frost Death Knight" ? FROST_DK_CHECKS : spec === "Subtlety Rogue" ? SUBTLETY_CHECKS
      : spec === "Fury Warrior" ? FURY_CHECKS : spec === "Unholy Death Knight" ? UNHOLY_CHECKS
      : spec === "Survival Hunter" ? SURVIVAL_CHECKS : spec === "Outlaw Rogue" ? OUTLAW_CHECKS
      : [primaryResourceCapFindings]),
    ...(spec === "Arms Warrior" ? [...ARMS_SPENT, ...ARMS_CHECKS] : []),
    ...(spec === "Havoc Demon Hunter" ? [eternalHunt, ...HAVOC_CHECKS] : []),
    ...(spec === "Retribution Paladin" ? [holyPowerWaste, ...RETRIBUTION_CHECKS] : []),
    ...(spec === "Windwalker Monk" ? WINDWALKER_CHECKS : []),
    ...(spec === "Assassination Rogue" ? ASSASSINATION_CHECKS : []),
    ...(spec === "Feral Druid" ? FERAL_CHECKS : []),
  ]])),
  // Enhancement: no MELEE_WINDOWS entry and no resource cap check (see the
  // header's Enhancement notes); its checks are all enhancement.ts's.
  "Enhancement Shaman": ENHANCEMENT_CHECKS,
};
