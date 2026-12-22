// lib/damage/wow/specs/havoc.ts
//
// Havoc Demon Hunter's own checks, beside the shared ones melee.ts gives it
// (Metamorphosis window, Fury at the cap, Eternal Hunt, the tracked Essence
// Break, The Hunt and Metamorphosis cooldowns). Built in the WoWAnalyzer
// audit's phase 3 (docs/wowa-audit/demonhunter-havoc.md), every rule valued
// as damage lost. Measured 2026-10-17 on Entombed Sentinels Mythic kills:
// the top parses Havoc#13 (LckJC7GMhQvD6rdw, 99.9th), Havoc#9
// (Vr8dLPtFYWA4G1yg, 99.5th), Havoc#11 (GndQ9VFWtLzNjKpk, 98.9th), Havoc#8
// (baRCnPv62YQ1dJZN, 98.6th) and Havoc#14 (ACmXHMFtaPLR9k8w), with the other
// Havoc players on those kills; the weaker Havoc#10 (qpZx3mWaG7gcDdYB, 47th,
// the case study, and his static's 16 pulls in gVDPhzp61Zm29HMw) and Havoc#7
// (v8bmgMAdcnBCj9Ya). Spell ids are from those logs' masterData.
//
// Talents: every one of the 16 sample players runs Aldrachi Reaver with
// Demonic, Cycle of Hatred, Furious Gaze, Essence Break, Initiative, Exergy
// and Eternal Hunt; Havoc#7 alone is Fel-scarred. None takes Inertia or
// Unbound Chaos.
//
// ── Eye Beam held (eyeBeamHeld) ────────────────────────────────────────
// Eye Beam (198013) is the spec's biggest cooldown: with Demonic it opens a
// Metamorphosis window (162264) of ~8s besides its own beam (hits 198030,
// 1287949). Its cooldown isn't a fixed recast, and not what WoWAnalyzer
// models (a cut per spender): Cycle of Hatred (1214887) is a buff that
// stacks to four in the first three Eye Beams and stays, and each stack
// takes EYE_BEAM_STACK_MS off the 40s base. On the five top players the
// casts after four stacks came 20.0–32.3s apart, the shortest exactly 20.0s
// whether 4 or 14 spenders came between, and haste doesn't move it; the
// second Eye Beam (three stacks) came 25.1–29.4s after the first. A
// Metamorphosis cast (200166) resets it (a talent, Chaotic Transformation
// by its effect; the log can't name it):
// the Aldrachi players pressed Eye Beam 0.3–3.7s after one, but Havoc#7
// never did (cast at 0:09.8, next beam 0:39.6), so the reset applies only
// for a player whose log shows an early beam after a Metamorphosis cast.
// Rebuilt this way, no cast on any of the 16 players came before the ready
// time.
//
// Held = ready → next Eye Beam (or the pull's end), less forced time,
// movement, the context's hold windows and EYE_BEAM_ALLOW_MS a cycle (the
// top players' ordinary 0–3.8s: a Vengeful Retreat or Reaver's Glaive
// first, the Metamorphosis cast's own GCD). A held second costs that share
// of a use: held ÷ the player's average cooldown (not the reset cycles) ×
// what a use is worth, read from the player's own Demonic windows (a
// Metamorphosis window that an Eye Beam opened and no Metamorphosis cast
// joined): the damage in it less the player's rate outside Metamorphosis
// over the same time. That holds the beam, the Annihilations and Death
// Sweeps it upgrades and the window's haste.
//
// Held for The Hunt: with Eternal Hunt, The Hunt empowers the next Eye Beam
// (Empowered Eye Beam, 1271144, gone at the beam; melee.ts eternalHunt), so
// a ready Eye Beam held for a Hunt pays up to a point. A hold that ends in
// an empowered beam, with The Hunt pressed after the beam was ready, is
// excused up to its break-even: (the player's empowered − ordinary beam) ÷
// a held second's worth, and never past one cooldown. Havoc#13 held 7.7s at
// 0:57 for The Hunt at 1:03.8; every top player does this.
//
// Measured (lost a pull): top Entombed Sentinels kills Havoc#13, Havoc#9,
// Havoc#8 none; Havoc#14 20k; Havoc#11 87k and Havoc#2 88k (both 4:31 on
// GndQ9VFWtLzNjKpk: a beam pressed 5–8s after the Metamorphosis reset);
// Havoc#12 12k, Havoc#3 25k, Havoc#15 47k. Weaker: Havoc#10 59k on the
// case study (6:07: ready, pressed at 6:17, 1.9s past forced time and the
// allowance) and 0–432k on each of his static's 16 pulls, 1.39M in all (432k
// at Entombed Sentinels Pull 1, 1:44 and 4:27; 316k at Coiled Altar 2:51 and
// 3:00); Havoc#4 (Vashnik) 232k; Havoc#7 123k. A use was worth 0.17–1.42M
// (median ~0.8M). Eye Beam is well kept by everyone (case study 99%): this
// is a small loss, not a habit.
//
// ── Death Sweep reset unused (sweepResetUnused) ────────────────────────
// Each Eye Beam leaves a buff, logged as "Eternal Hunt" (1271092; one per
// beam on all 16 players), applied as the beam ends. The next Blade Dance
// (188499) or Death Sweep (210152) takes it (removed ~0.5s after the press)
// and its cooldown comes back at once: the top five pressed the second
// Death Sweep 0.2–2.5s after the removal for 73 of 76 resets (Havoc#9
// 3.1s, and 12.4s and one run out, both in forced time; Havoc#14 7.7s, in
// forced time), against a shortest
// unreset interval of 4.3–5.9s in Metamorphosis. That's WoWAnalyzer's
// "two Death Sweeps per Eye Beam" rule, whose own count is broken (it
// judges each window one Eye Beam late) but whose premise holds.
// A reset whose next press didn't come within RESET_USE_MS (about the
// natural cooldown, so the reset bought nothing), or a buff that ran out
// with no press, lost one Death Sweep for the GCD that took its place:
// the player's Death Sweep − their Annihilation (201427) per press, or
// Blade Dance − Chaos Strike (162794) outside Metamorphosis. Mostly it's a
// first Death Sweep pressed late in the ~8s window, so the reset lands
// after it closes (Havoc#10 4:05 on the case study: first sweep 7.4s in,
// window over 1.1s later). Not counted: a reset whose next RESET_USE_MS is
// mostly forced time, or the pull's last seconds.
// Measured: top five none; Havoc#2 154k, Havoc#16 240k (2:45 at 5.3s, 3:58),
// Havoc#7 146k. Havoc#10 317k on the case study (0:36, 5:50; his 2:31 and
// 4:12 ran into forced time) and 2.94M over his static's 16 pulls (754k at
// Coiled Altar: 2:37, 3:02 expired, 4:15, 4:38; 454k at Kith'ix Pull 2).

import type { PlayerEvent } from "@/types/PlayerInfo";
import type { DamageFinding, JobCheck, Moment } from "../../types";
import { finding, type PlayerCheckContext } from "../../checks";
import { holdWindowsFor, mergeWindows, overlapMs, type Window } from "../../timeline";
import { k, s, statusWindows } from "./shared";

const EYE_BEAM = 198013;
const METAMORPHOSIS_CAST = 200166;
const METAMORPHOSIS = 162264;
const CYCLE_OF_HATRED = 1214887;
const EMPOWERED_EYE_BEAM = 1271144;
const THE_HUNT = 370965;

const EYE_BEAM_BASE_MS = 40_000;
const EYE_BEAM_STACK_MS = 5_000;
const CYCLE_MAX_STACKS = 4;
const EYE_BEAM_ALLOW_MS = 3_000;
const EYE_BEAM_SPAN_MS = 4_000;
const MIN_HELD_MS = 250;
const RESET_SEEN_MS = 1_000;
const BLADE_DANCE = 188499;
const DEATH_SWEEP = 210152;
const CHAOS_STRIKE = 162794;
const ANNIHILATION = 201427;
const SWEEP_RESET = 1271092;   // logged as "Eternal Hunt": the buff each Eye Beam leaves
const RESET_CONSUME_MS = 1_500;
const RESET_USE_MS = 5_000;

const clock = (ms: number) => {
  const t = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};
const inside = (ws: Window[], t: number) => ws.some((w) => t >= w.startMs && t <= w.endMs);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : NaN);

/** One press per spell per instant (a press can log twice), before the pull's end. */
function presses(ctx: PlayerCheckContext, id: number): PlayerEvent[] {
  const out: PlayerEvent[] = [];
  for (const c of ctx.player.casts.filter((c) => !c.fake && c.abilityId === id && c.timestamp < ctx.endMs).sort((a, b) => a.timestamp - b.timestamp)) {
    if (out.length && c.timestamp - out[out.length - 1].timestamp < 100) continue;
    out.push(c);
  }
  return out;
}

/** Cycle of Hatred stacks just after t (a stack the cast itself adds counts toward the next cooldown). */
function cycleStacksAt(ctx: PlayerCheckContext, t: number): number {
  let st = 0;
  for (const b of (ctx.player.buffs ?? []).filter((b) => b.abilityId === CYCLE_OF_HATRED).sort((a, b) => a.timestamp - b.timestamp)) {
    if (b.timestamp > t + 300) break;
    if (b.buffStatus === "applied") st = 1;
    else if (b.buffStatus === "stack") st++;
    else if (b.buffStatus === "stackRemoved") st = Math.max(0, st - 1);
    else if (b.buffStatus === "removed") st = 0;
  }
  return Math.min(CYCLE_MAX_STACKS, st);
}

/** The player's Demonic windows: Metamorphosis windows an Eye Beam opened, with no Metamorphosis cast inside. */
function demonicWindows(ctx: PlayerCheckContext, beams: number[], metaCasts: number[]): Window[] {
  return statusWindows(ctx, METAMORPHOSIS).filter((w) => w.endMs <= ctx.endMs
    && beams.some((t) => Math.abs(t - w.startMs) <= 150)
    && !metaCasts.some((t) => t >= w.startMs - 1_500 && t <= w.endMs));
}

/** One Eye Beam use's worth: its Demonic window's damage over the player's rate outside Metamorphosis. */
function eyeBeamUseValue(ctx: PlayerCheckContext, beams: number[], metaCasts: number[]): { value: number; basis: string } | undefined {
  const demonic = demonicWindows(ctx, beams, metaCasts);
  if (demonic.length < 3) return undefined;
  const meta = statusWindows(ctx, METAMORPHOSIS);
  const excluded = mergeWindows([...ctx.forced, ...meta]);
  const outsideMs = ctx.endMs - overlapMs(0, ctx.endMs, excluded);
  if (outsideMs < 30_000) return undefined;
  const hits = ctx.player.damageDone.filter((e) => e.timestamp < ctx.endMs);
  const outsideRate = hits.filter((e) => !inside(excluded, e.timestamp)).reduce((a, e) => a + (e.amount ?? 0), 0) / outsideMs;
  const gains = demonic.map((w) => hits.filter((e) => e.timestamp >= w.startMs && e.timestamp < w.endMs).reduce((a, e) => a + (e.amount ?? 0), 0)
    - outsideRate * (w.endMs - w.startMs));
  const value = avg(gains);
  if (!(value > 0)) return undefined;
  const len = avg(demonic.map((w) => w.endMs - w.startMs));
  return { value, basis: `${k(value)} a use (its ${s(len)} Demonic window over ${k(outsideRate * 1000)}/s outside Metamorphosis, ${demonic.length} windows)` };
}

const eyeBeamHeld: JobCheck = (ctx) => {
  const beams = presses(ctx, EYE_BEAM).map((c) => c.timestamp);
  if (beams.length < 5) return [];
  const metaCasts = presses(ctx, METAMORPHOSIS_CAST).map((c) => c.timestamp);
  const use = eyeBeamUseValue(ctx, beams, metaCasts);
  if (!use) return [];

  // Empowered (Eternal Hunt) vs ordinary beams, for the hold-for-The-Hunt excuse.
  const beamHits = ctx.player.damageDone.filter((e) => !e.pet && e.abilityName === "Eye Beam");
  const beamDmg = beams.map((t, i) => beamHits.filter((e) => e.timestamp >= t && e.timestamp < Math.min(beams[i + 1] ?? Infinity, t + EYE_BEAM_SPAN_MS))
    .reduce((a, e) => a + (e.amount ?? 0), 0));
  const empowered = statusWindows(ctx, EMPOWERED_EYE_BEAM);
  const isEmp = beams.map((t) => empowered.some((w) => t >= w.startMs && t <= w.endMs + 150));
  const empV = avg(beamDmg.filter((_, i) => isEmp[i]));
  const ordV = avg(beamDmg.filter((_, i) => !isEmp[i]));
  const hunts = presses(ctx, THE_HUNT).map((c) => c.timestamp);

  type Cycle = { prev: number; ready: number; next: number; cdMs: number; reset: boolean };
  const cdAt = (t: number) => EYE_BEAM_BASE_MS - EYE_BEAM_STACK_MS * cycleStacksAt(ctx, t);
  // The reset is a talent (Chaotic Transformation): only a player who has
  // pressed Eye Beam early after a Metamorphosis cast gets it.
  const resets = beams.some((prev, i) => i + 1 < beams.length && beams[i + 1] < prev + cdAt(prev) - RESET_SEEN_MS
    && metaCasts.some((t) => t > prev && t < beams[i + 1]));
  const cycles: Cycle[] = beams.map((prev, i) => {
    const cdMs = cdAt(prev);
    const next = beams[i + 1] ?? ctx.endMs;
    const reset = resets ? metaCasts.find((t) => t > prev && t < next && t < prev + cdMs) : undefined;
    return { prev, ready: reset ?? prev + cdMs, next, cdMs, reset: reset !== undefined };
  });
  const cooldown = avg(cycles.map((c) => c.cdMs));
  const perMs = use.value / cooldown;
  // The fight's hold windows, each only for the last average cooldown before its target.
  const excluded = mergeWindows([...ctx.forced, ...(ctx.movement ?? []), ...holdWindowsFor(ctx.context?.cooldownHoldWindows?.(ctx.pull), cooldown)]);

  const moments: Moment[] = [];
  let heldMs = 0, excusedMs = 0;
  for (const [i, c] of cycles.entries()) {
    if (c.next <= c.ready) continue;
    let held = c.next - c.ready - overlapMs(c.ready, c.next, excluded) - EYE_BEAM_ALLOW_MS;
    if (held <= 0) continue;
    // Held for The Hunt: the beam that ended the hold was empowered by a Hunt pressed after it was ready.
    let excused = 0;
    const last = i + 1 >= beams.length;
    if (!last && isEmp[i + 1] && hunts.some((h) => h > c.ready && h <= c.next) && empV > ordV) {
      excused = Math.min(held, (empV - ordV) / perMs, cooldown);
      held -= excused;
    }
    excusedMs += excused;
    if (held < MIN_HELD_MS) continue;
    heldMs += held;
    moments.push({ startMs: c.ready, endMs: c.next, lostDamage: held * perMs,
      detail: `Eye Beam ready at ${clock(c.ready)}${c.reset ? " (Metamorphosis reset it)" : ""}, ${last ? "not pressed again" : `pressed at ${clock(c.next)}`}: ${s(held)} held` +
        (excused > 0 ? ` (${s(excused)} more excused: held for The Hunt)` : "") });
  }
  if (moments.length === 0) return [];
  const lost = heldMs * perMs;
  return [finding(ctx, {
    kind: "cooldown-drift", startMs: moments[0].startMs, endMs: moments[moments.length - 1].endMs, forced: false, inference: true,
    label: "Eye Beam held",
    lostDamage: lost,
    basis: `held time (past ${s(EYE_BEAM_ALLOW_MS)} a cycle, outside forced time and movement) ÷ ${s(cooldown)}, the player's average Eye Beam cooldown, × ${use.basis}` +
      (excusedMs > 0 ? `; ${s(excusedMs)} held for The Hunt excused up to its break-even (empowered ${k(empV)} vs ordinary ${k(ordV)} beam)` : ""),
    detail: `Eye Beam sat ready ${s(heldMs)} past the allowance in ${moments.length} cycle${moments.length > 1 ? "s" : ""} (cooldown 40s less 5s per Cycle of Hatred stack; Metamorphosis resets it)`,
    moments,
  })];
};

// ── Death Sweep reset unused ───────────────────────────────────────────

/** The player's average damage per press of a spell, by hit name. */
function perPress(ctx: PlayerCheckContext, id: number, name: string): number {
  const n = presses(ctx, id).length;
  const dmg = ctx.player.damageDone.filter((e) => !e.pet && e.timestamp < ctx.endMs && e.abilityName === name).reduce((a, e) => a + (e.amount ?? 0), 0);
  return n >= 3 ? dmg / n : NaN;
}

const sweepResetUnused: JobCheck = (ctx) => {
  const events = (ctx.player.buffs ?? []).filter((b) => b.abilityId === SWEEP_RESET && b.timestamp < ctx.endMs).sort((a, b) => a.timestamp - b.timestamp);
  if (events.length < 4) return [];
  const dances = [...presses(ctx, BLADE_DANCE), ...presses(ctx, DEATH_SWEEP)].sort((a, b) => a.timestamp - b.timestamp);
  const sweep = perPress(ctx, DEATH_SWEEP, "Death Sweep"), annihilation = perPress(ctx, ANNIHILATION, "Annihilation");
  const dance = perPress(ctx, BLADE_DANCE, "Blade Dance"), strike = perPress(ctx, CHAOS_STRIKE, "Chaos Strike");
  if (!(sweep > annihilation)) return [];
  const inMetaWorth = sweep - annihilation;
  const outMetaWorth = dance > strike ? dance - strike : inMetaWorth;
  const meta = statusWindows(ctx, METAMORPHOSIS);
  const forced = mergeWindows(ctx.forced);
  const clockS = (ms: number) => `${clock(ms)}`;

  const moments: Moment[] = [];
  let open: number | undefined;
  for (const e of events) {
    if (e.buffStatus === "applied") { open = e.timestamp; continue; }
    if (e.buffStatus !== "removed" || open === undefined) continue;
    const gained = open; open = undefined;
    const r = e.timestamp;
    const consumer = [...dances].reverse().find((c) => c.timestamp <= r + 50 && c.timestamp >= r - RESET_CONSUME_MS);
    const from = consumer ? r : gained;
    const next = dances.find((c) => c.timestamp > (consumer?.timestamp ?? r) + 100);
    const gap = (next?.timestamp ?? ctx.endMs) - r;
    if (consumer && gap <= RESET_USE_MS) continue;
    if (r + RESET_USE_MS > ctx.endMs) continue;
    if (overlapMs(from, r + RESET_USE_MS, forced) >= (r + RESET_USE_MS - from) / 2) continue;
    const inMeta = inside(meta, r);
    const worth = inMeta ? inMetaWorth : outMetaWorth;
    moments.push({ startMs: from, endMs: next?.timestamp ?? ctx.endMs, lostDamage: worth,
      detail: consumer
        ? `Eye Beam's reset taken by the ${consumer.abilityName} at ${clockS(consumer.timestamp)}: the next ${next ? `came at ${clockS(next.timestamp)}, ${s(gap)} later` : "never came"}${inMeta && next && !inside(meta, next.timestamp) ? ", after Metamorphosis ended" : ""}`
        : `Eye Beam's reset (gained at ${clockS(gained)}) ran out with no Blade Dance or Death Sweep` });
  }
  if (moments.length === 0) return [];
  return [finding(ctx, {
    kind: "proc-lost", startMs: moments[0].startMs, endMs: moments[moments.length - 1].endMs, forced: false, inference: true,
    label: "Death Sweep reset unused",
    lostDamage: moments.reduce((a, m) => a + (m.lostDamage ?? 0), 0),
    basis: `${moments.length} × (${k(sweep)}, the player's Death Sweep − ${k(annihilation)}, their Annihilation, in Metamorphosis; ${k(dance)} Blade Dance − ${k(strike)} Chaos Strike outside it)`,
    detail: `${moments.length} of the Blade Dance / Death Sweep resets Eye Beam grants went unused (no second press within ${s(RESET_USE_MS)})`,
    moments,
  })];
};

export const HAVOC_CHECKS: JobCheck[] = [eyeBeamHeld, sweepResetUnused];
