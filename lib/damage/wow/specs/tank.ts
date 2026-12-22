// lib/damage/wow/specs/tank.ts
//
// Tank checks (docs/archive/damage-analysis-plan.md, "WoW build order" step 6, first
// role batch, 2026-10-06). Which windows and resources matter was informed
// by WoWAnalyzer's spec modules (read, not copied: AGPL); every id and number
// here is from our own logs (lib/damage/wow/spell-data.ts and the pulls
// named below). Specs in the samples: Blood (15 players), Protection Paladin
// (42 player-pulls since its WoWAnalyzer audit pass), Brewmaster (9 player-pulls since its WoWAnalyzer audit pass), Vengeance (24 player-pulls since its
// WoWAnalyzer audit pass), Guardian Druid (27 since its pass) and
// Protection Warrior (23 since its pass).
//
// ── Protection Warrior ─────────────────────────────────────────────────
// WoWAnalyzer audit phase 3, 2026-10-17 (docs/wowa-audit/warrior-protection.md;
// specs/protwarrior.ts holds the model and every number, 23 player-pulls).
// The spec had no presses in the survey until the sweep (game.ts), so it
// had no checks of its own before this pass.
// - Avatar held: 90s less 1s per 20 Rage spent (exact on 124 intervals),
//   valued by its window; fires on none of the 23.
// - Shield Slam held: "Shield Slam!" (Shield Slam ready) ran out while
//   Revenge / Thunder Clap went out instead. Top players none, the weaker
//   23–97k.
// - Rage at the cap (the shared check): top 0–27k, the weaker up to 637k
//   (ProtWar#7 cpdvJRj9g3WAThzx, 38 casts at full Rage).
// - Thunder Blast and Burst of Power expire in procs.ts; Demolish
//   (Colossus) is a GCD press with a lock (game.ts).
// - Not judged: idle inside Avatar, Shield Charge and Demolish drift,
//   Revenge! expiries (top as weak), Ravager (never pressed).
//
// ── Guardian Druid ─────────────────────────────────────────────────────
// No spec check (WoWAnalyzer audit phase 3, 2026-10-17;
// docs/wowa-audit/druid-guardian.md has every number). Measured on 27
// Guardian player-pulls, all Mythic: the top Guardian#6 (mNkHXhaD6Y2tqQTg,
// Vashnik 100th), Guardian#5 (Ndh2H6Qw4Pp1qaMk, 99.7th), Guardian#12
// (aZ6NnwL8g9PdpGJ1, Entombed Sentinels 100th), Guardian#7 (L8yGzCABtm6Zx1YR,
// 99.3rd); Guardian#2, Guardian#11, Guardian#8, Guardian#3, Guardian#9; the weak
// Guardian#10 (7L3RKpavDA8T4MjY) and Guardian#4 (LCFp3wbHvQqNP4my); the
// static's Guardian#1 (16 pulls on seven bosses, gVDPhzp61Zm29HMw).
// Talents (casts and buffs): everyone plays Incarnation: Guardian of Ursoc
// (102558, which casts Wild Guardian 1269658), Gore, and Elune's Chosen
// (Lunar Beam 204066, Fury of Elune procs); Red Moon (1252871) on all but
// three (Guardian#11, Guardian#3 and Guardian#4 press Moonfire). Nobody casts
// Berserk or Convoke; Tooth and Claw shows nowhere; Galactic Guardian on
// those three.
// - Presses: none of the bear presses were in the spell survey, so every
//   Mangle and Thrash read as idle (4.5% GCD uptime on Guardian#12); game.ts
//   GUARDIAN_PRESSES. Top players now 86–93%, Guardian#1 66–81%: he casts
//   no Swipe and waits on Mangle / Thrash (Entombed Sentinels Pull 5
//   2:51, 3.3s after a Mangle).
// - Gap price runs high: an idle Guardian GCD is priced at the average
//   GCD (86–113k, Thrash's bleed and Moonfire / Red Moon ticks counted by
//   name), but the free press is a Swipe: 10k of hits plus a 21% Gore
//   chance on a ~50k Mangle. Not changed here (a role-wide valuation).
// - Tracked: Lunar Beam (tracked-cooldowns.ts), valued by its hits.
//   Gore expires in procs.ts (all four expiries in forced time).
// - Measured, not built: Incarnation drift (180s less 1s per 25 Rage
//   spent, fitted on 49 intervals with none under the line; seven of nine
//   top and middle tanks hold one use 32–67s, the weak 1–12s, Guardian#1
//   63–85s, so it doesn't separate; no whole use is lost on anyone); idle inside Incarnation (0–6 GCDs
//   short a window, top as weak); Red Moon drift (fires only on the two
//   top players who sync it with Lunar Beam); Rage at the cap (0–4 casts
//   a pull on top players, 21–23 on the weakest, ~150k at most).
//
// ── Blood Death Knight ─────────────────────────────────────────────────
// WoWAnalyzer audit phase 3, 2026-10-17 (docs/wowa-audit/deathknight-blood.md;
// specs/blood.ts holds the model and every number, 97 player-pulls).
// - Dancing Rune Weapon (buff 81256): the Rune Weapon copies the DK's
//   strikes, so a GCD short in the window loses that copy too. The bonus is
//   measured per window: the Rune Weapon's damage ÷ the DK's own damage in
//   it. Top players 6–63k a pull, the weaker 100–250k.
// - Dancing Rune Weapon drift is valued now (blood.ts
//   dancingRuneWeaponValue: the Rune Weapon's hits, 0.6–2.5M a use); it was
//   worth 0 and never showed. Reaper's Mark tracked for Deathbringer.
// - Free Death and Decay held (blood.ts): Crimson Scourge held with no
//   Death and Decay down, top 1–36k, weak up to 346k.
// - Blood Plague (55078) uptime.
// - Runic Power at the cap: removed for Blood (2026-10-17, for the user's
//   review). It read 0.34–1.56M on the top players by pricing casts that
//   generate none (Blood Boil, Death Grip); rebuilt from the real
//   generators it doesn't separate top from weak (blood.ts). The note
//   below is the case study's, from before. Death Strike isn't "mostly a
//   heal" in these logs: 20–30% of a top player's damage (Blood#11 20M,
//   180k a press).
// - Checked against WoWAnalyzer on qpZx3mWaG7gcDdYB pull 3 (DeathKnight#9;
//   reference ACmXHMFtaPLR9k8w's Blood#6, 99th percentile; 2026-10-13):
//   Runic Power wasted 354 vs 48 there; this check finds 115 vs 40 (only
//   casts made at the cap; passive gains while capped, Runic Attenuation
//   and Anti-Magic Shell absorbs, aren't seen). A per-cast rebuild
//   (gain per ability + passive per second, fitted on uncapped pairs) read
//   148 vs 13: no closer, not adopted. Even 354 is ~0.9M at his ~2.5k per
//   Runic Power. Runes wasted (21 vs 9) show up as idle: uptime 74% vs
//   86%, small delays 18.2s vs 6.8s. Same pace (0.90s vs 0.91s). Death
//   Strike timing and Marrowrend use (15 vs 12 flagged) aren't damage.
//
// ── Protection Paladin ─────────────────────────────────────────────────
// WoWAnalyzer audit phase 3, 2026-10-17 (docs/wowa-audit/paladin-protection.md;
// specs/protpaladin.ts holds the models and every number, 42 player-pulls).
// - Avenger's Shield held (protpaladin.ts): Grand Crusader (its reset,
//   6.0s) ran out unpressed while other presses went out. Top players
//   0–38k a pull, the weaker up to 508k (ProtPal#1 LnNK1CxVJZQ9kfX3, 13).
// - Sentinel and Divine Toll drift are valued now (both were worth 0 a
//   use): Sentinel by its window's bonus (0.32–0.67M), Divine Toll by its
//   shields and Divine Resonance's (0.08–0.15M); burstHold for Vashnik.
//   Neither fires on a top player.
// - Divine Purpose (223819, 12s) expires in procs.ts.
// - Sentinel (389539, the Protection Avenging Wrath): GCDs in the window.
//   Its bonus is read from the hits (observedWindowBonus). Top 0–19k a
//   pull, weak up to 69k.
// - Holy Power is logged on spenders only (Shield of the Righteous at 5 of
//   5 on 43 of 90 casts, nRGxQ1b8LdMvzC4D pull 6), which can't tell waste
//   from pooling. Not judged: rebuilt from the snapshots (as Retribution)
//   it reads 0–7% of generation, top as weak (ProtPal#3 286k, ProtPal#21 465k).
//   (WoWAnalyzer rates ProtPal#15 7.0% and the 99th-percentile ProtPal#6
//   3.7% wasted, both "perfect".)
// - Not judged: Hammer of Wrath in Sentinel (pressed at the same rate top
//   and weak), Hammer of Light (two Templar players, no top one), Holy
//   Armaments (its damage doesn't follow the presses).
// - Checked against WoWAnalyzer on qpZx3mWaG7gcDdYB pull 3 (ProtPal#15;
//   reference VWMbYPRyxCAmhZFj fight 9's ProtPal#6, 99th percentile;
//   2026-10-13): no new check. Sentinel 98%, Divine Toll 91%, defensives
//   and priority accuracy (81% vs 85%) close. Ability uptime 73.0% vs
//   83.4%: the app's small delays (19.3s) and gaps, 6.7k/s vs 3.1k/s est.
//   loss. Its 20.9s "gap" at 4:56–5:17 had a cast every second (melee
//   range on the slime). One combat potion of two (0.90M).
//
// ── Vengeance Demon Hunter ─────────────────────────────────────────────
// No spec check (WoWAnalyzer audit phase 3, 2026-10-17; specs/vengeance.ts
// holds the model and every number). Tracked: Sigil of Flame (30s) and
// Sigil of Spite (60s), each use valued by its own hits (they log under
// other ids than the casts) less the GCD it took, held for Vashnik's
// Venoms allowed (burstHold). Not judged, measured: Fury at the cap (the
// spenders are GCD-bound: top players cast Soul Cleave at 120 Fury back
// to back), Soul Fragment waste and Spirit Bomb fragment counts (top
// players as weak), the Metamorphosis window (6–338k a pull, top as weak).
// Sigil of Chains is a GCD press (game.ts).
//
// ── Brewmaster Monk ────────────────────────────────────────────────────
// WoWAnalyzer audit phase 3, 2026-10-17 (docs/wowa-audit/monk-brewmaster.md;
// specs/brewmaster.ts holds the model and every number, 9 player-pulls).
// - Breath of Fire reset lost (brewmaster.ts): each Keg Smash resets
//   Breath of Fire; a second Keg Smash before the Breath of Fire wastes
//   one (37–52k a press). Top players 1 a pull (Brewmaster#3 5), the weaker
//   6–15 (Brewmaster#8 656k).
// - Tracked: Exploding Keg (60s, now with its later hits and Fuel on the
//   Fire, burstHold for Vashnik's Venoms) and Invoke Niuzao (120s, valued
//   by its hits and the Flurry Strikes its window adds).
// - Not judged: Energy (17–25% of the top players' casts at 100, the
//   weaker 10–28%), Blackout Combo on Keg Smash, Touch of Death, Chi Burst.

import type { JobCheck } from "../../types";
import { burstGcdFindings, dotUptimeFindings, observedWindowBonus } from "./shared";
import { BLOOD_SPEC_CHECKS } from "./blood";
import { PROT_PALADIN_SPEC_CHECKS } from "./protpaladin";

const DANCING_RUNE_WEAPON_BUFF = 81256;
const BLOOD_PLAGUE = 55078;
const SENTINEL = 389539;

const bloodDrw: JobCheck = (ctx) => burstGcdFindings(ctx, {
  statusId: DANCING_RUNE_WEAPON_BUFF,
  name: "Dancing Rune Weapon",
  bonus: (c, w) => {
    const inW = (t: number) => t >= w.startMs && t <= w.endMs;
    const own = c.player.damageDone.filter((e) => !e.pet && inW(e.timestamp)).reduce((a, e) => a + (e.amount ?? 0), 0);
    const rune = c.player.damageDone.filter((e) => e.pet === "Rune Weapon" && inW(e.timestamp)).reduce((a, e) => a + (e.amount ?? 0), 0);
    return own > 0 ? rune / own : 0;
  },
  bonusBasis: "the Rune Weapon's damage in the window ÷ the DK's own",
});

const bloodPlague: JobCheck = (ctx) => dotUptimeFindings(ctx, { statusIds: [BLOOD_PLAGUE], name: "Blood Plague" });

const protPalSentinel: JobCheck = (ctx) => burstGcdFindings(ctx, {
  statusId: SENTINEL,
  name: "Sentinel",
  bonus: observedWindowBonus,
  bonusBasis: "the window's bonus read from the player's own hits, inside vs outside, capped at 30%",
  inference: true,
});

export { BREWMASTER_CHECKS } from "./brewmaster";
export { PROT_WARRIOR_CHECKS } from "./protwarrior";
export const BLOOD_CHECKS: JobCheck[] = [bloodDrw, bloodPlague, ...BLOOD_SPEC_CHECKS];
export const PROT_PALADIN_CHECKS: JobCheck[] = [protPalSentinel, ...PROT_PALADIN_SPEC_CHECKS];
