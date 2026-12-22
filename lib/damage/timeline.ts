// lib/damage/timeline.ts
//
// Per-pull and per-player building blocks for the damage checks: time
// windows, the wipe collapse, death windows, raid-wide downtime, GCD uses
// and the player's observed damage values. All times are ms into the pull.
//
// ── GCD uses ───────────────────────────────────────────────────────────
// A GCD starts at its begin-cast when it has one (the "cast" event lands
// ~0.5s before the cast bar ends, docs/archive/damage-analysis-plan.md "Data check
// findings"), else at the cast. It locks the next GCD for
// max(recast × speed factor, cast time). The speed factor is the player's
// GCD tier ÷ 2.5s: their skill or spell speed plus any always-on haste
// (Fuka, Swiftscaled). The tier is read from the clusters of intervals
// between two plain 2.5s GCDs (gcdTierMs), not their mode or mean.
//
// WoW (DamageGame's optional hooks, lib/damage/wow/game.ts): `fake` casts
// are skipped; a channel's lock runs to its last tick (channelLocks); the
// base is the player's most common recast (1.5s hasted, or 1.0s fixed and
// never scaled); and GCDs inside haste windows (Bloodlust, Power Infusion)
// get their own factor (speedProfile). With the hooks unset, FFXIV's output
// is unchanged (checked byte for byte on dQ8wmb1VhKt6yBXk, 2026-10-06).
//
// ── Raid downtime ──────────────────────────────────────────────────────
// Inferred from the log: any stretch of RAID_DOWNTIME_MIN_MS+ in which no
// player landed a direct hit on an enemy, plus the time before the first
// hit. With eight players attacking, a stretch like that means nothing was
// targetable (a transition, a jump). It is the fallback awareness every
// fight gets, with or without a DamageContext.
//
// Open (from docs/open-items.md 2026-10-15): gcdTierMs on Viper. The
// skill-speed-420 Viper recorder (qjCMx4bRfgNKwX9T fight 16, so 2.12s with
// Swiftscaled) reads 2.10 (the old mode read 2.14): its 2.5s-recast
// intervals cluster at 2.087 and 2.131, neither on 2.12. Ninja (2.10)
// likely has the same issue. Needs a look at which VPR GCDs the intervals
// pair up.

import type { Pull } from "@/types/Pull";
import type { PlayerInfo, PlayerEvent } from "@/types/PlayerInfo";
import type { DamageGame, ForcedWindow, GameAction } from "./types";

export type Window = { startMs: number; endMs: number };

export const RAID_DOWNTIME_MIN_MS = 3_000;
// A wipe's log runs on with the raid dead; stop at the 6th death within
// 15s (docs/dps-analysis.md, method step 2).
export const COLLAPSE_DEATHS = 6;
export const COLLAPSE_WINDOW_MS = 15_000;

// ── Windows ────────────────────────────────────────────────────────────

export function mergeWindows<T extends Window>(windows: T[]): Window[] {
  const sorted = [...windows].filter((w) => w.endMs > w.startMs).sort((a, b) => a.startMs - b.startMs);
  const out: Window[] = [];
  for (const w of sorted) {
    const last = out[out.length - 1];
    if (last && w.startMs <= last.endMs) last.endMs = Math.max(last.endMs, w.endMs);
    else out.push({ startMs: w.startMs, endMs: w.endMs });
  }
  return out;
}

/** ms of [startMs, endMs] covered by `windows` (which must not overlap; merge first). */
export function overlapMs(startMs: number, endMs: number, windows: Window[]): number {
  let sum = 0;
  for (const w of windows) {
    const s = Math.max(startMs, w.startMs), e = Math.min(endMs, w.endMs);
    if (e > s) sum += e - s;
  }
  return sum;
}

export function inWindows(t: number, windows: Window[]): boolean {
  return windows.some((w) => t >= w.startMs && t < w.endMs);
}

/** How much of [startMs, endMs] is forced, and the cause covering most of it. */
export function forcedPart(startMs: number, endMs: number, forced: ForcedWindow[]): { ms: number; cause?: string } {
  const ms = overlapMs(startMs, endMs, mergeWindows(forced));
  if (ms <= 0) return { ms: 0 };
  let best: { cause: string; ms: number } | undefined;
  for (const w of forced) {
    const o = overlapMs(startMs, endMs, [w]);
    if (o > 0 && (!best || o > best.ms)) best = { cause: w.cause, ms: o };
  }
  return { ms, cause: best?.cause };
}

/**
 * A fight's cooldownHoldWindows (DamageContext) as they apply to one
 * cooldown of recharge `rechargeMs`: each window keeps only
 * [max(start, target − recharge), end], target being the window's targetMs
 * (the Heart, the Imbibe) or its end. Holding a button for a burst can pay
 * for at most one recharge before it: held longer, a use is lost whatever
 * it lands in (Windwalker's and Demonology's own burst excuses cap the same
 * way). A long cooldown (Avenging Wrath, Avatar) keeps the whole 30s
 * window; a 15s Implosion gets 15s of it. For a variable or charge-based
 * cooldown, pass the player's average recharge, as the reader prices it.
 * Measured 2026-10-17 on gVDPhzp61Zm29HMw Ula'tek Pull 1, lost with no
 * windows / uncapped / capped: Demonology#7's Implosion 4.08M / 0.93M / 2.22M,
 * BM#2's Bestial Wrath (30s) 881k / 30k / 696k, Arms#11's Avatar
 * + Colossus Smash 2.10M / 0 / 0, Retribution#7's Avenging Wrath (60s) 3.12M /
 * 0 / 3.12M. The rest of the sample pulls are in types.ts
 * cooldownHoldWindows.
 */
export function holdWindowsFor(holds: ForcedWindow[] | undefined, rechargeMs: number): ForcedWindow[] {
  if (!holds || !(rechargeMs > 0)) return [];
  return holds
    .map((w) => ({ ...w, startMs: Math.max(w.startMs, (w.targetMs ?? w.endMs) - rechargeMs) }))
    .filter((w) => w.endMs > w.startMs);
}

/**
 * GCD uptime: the share of the time the player could have been pressing
 * GCDs that a GCD lock covered. Each GCD counts from its start for its lock,
 * cut at the next GCD. Excluded time (dead, boss untargetable, a limit
 * break) counts on neither side, so a death or a jump doesn't lower it.
 */
export function gcdUptime(
  uses: GcdUse[], factorAt: (t: number) => number, excluded: Window[], endMs: number,
): { pct: number; activeMs: number; eligibleMs: number } {
  const out = mergeWindows(excluded);
  const eligibleMs = endMs - overlapMs(0, endMs, out);
  const shown = uses.filter((u) => u.startMs < endMs);
  let activeMs = 0;
  shown.forEach((u, i) => {
    const end = Math.min(u.startMs + gcdLockMs(u, factorAt(u.startMs)), shown[i + 1]?.startMs ?? endMs, endMs);
    if (end > u.startMs) activeMs += end - u.startMs - overlapMs(u.startMs, end, out);
  });
  return { pct: eligibleMs > 0 ? Math.min(1, activeMs / eligibleMs) : 0, activeMs, eligibleMs };
}

// ── Pull-wide ──────────────────────────────────────────────────────────

/** The 6th death within 15s, or undefined if the raid never collapsed. */
export function wipeCollapseMs(pull: Pull): number | undefined {
  if (pull.result === "Kill") return undefined;
  const times = pull.deathEvents.map((d) => d.timestamp).sort((a, b) => a - b);
  for (let i = COLLAPSE_DEATHS - 1; i < times.length; i++) {
    if (times[i] - times[i - (COLLAPSE_DEATHS - 1)] <= COLLAPSE_WINDOW_MS) return times[i];
  }
  return undefined;
}

export function raidDowntime(pull: Pull, endMs: number, game: DamageGame): ForcedWindow[] {
  const hits = pull.players
    .flatMap((p) => p.damageDone)
    .filter((e) => !e.isDoT && !game.isTickAbility(e.abilityId) && e.timestamp < endMs)
    .map((e) => e.timestamp)
    .sort((a, b) => a - b);
  if (hits.length === 0) return [{ startMs: 0, endMs, cause: "nothing to attack" }];
  const out: ForcedWindow[] = [{ startMs: 0, endMs: hits[0], cause: "before the first hit" }];
  for (let i = 1; i < hits.length; i++) {
    if (hits[i] - hits[i - 1] >= RAID_DOWNTIME_MIN_MS) {
      out.push({ startMs: hits[i - 1], endMs: hits[i], cause: "boss untargetable" });
    }
  }
  if (endMs - hits[hits.length - 1] >= RAID_DOWNTIME_MIN_MS) {
    out.push({ startMs: hits[hits.length - 1], endMs, cause: "boss untargetable" });
  }
  return out.filter((w) => w.endMs > w.startMs);
}

// ── Per player ─────────────────────────────────────────────────────────

/** Death → first sign of activity after it (there is no raise event). */
export function deadWindows(player: PlayerInfo, pull: Pull, endMs: number): Window[] {
  // Back alive at the next cast only: a dead player's DoTs, pets and
  // passive effects keep logging damage and healing (3Vz6Qt2RyTPXwpJn
  // fight 22: three players died at 2:20–2:57 and their windows closed at
  // the next DoT tick, so the rest of the pull read as 40M+ of idle).
  const activity = player.casts.filter((e) => !e.fake)
    .map((e) => e.timestamp)
    .sort((a, b) => a - b);
  const out: Window[] = [];
  for (const d of pull.deathEvents.filter((x) => x.player === player.name && x.timestamp < endMs)) {
    const back = activity.find((t) => t > d.timestamp);
    out.push({ startMs: d.timestamp, endMs: Math.min(back ?? endMs, endMs) });
  }
  return mergeWindows(out);
}

export type GcdUse = {
  startMs:     number;
  castMs:      number;      // cast time after speed; 0 for instants
  action:      GameAction;
  abilityName: string;
  target?:     string;      // the cast's target name, when it has one
  statusLock?: boolean;     // castMs is a DamageGame.lockStatus duration, not a cast time
};

/**
 * The begin-cast a completed cast belongs to: the latest one of the same
 * ability before it, within its cast time + slackMs. Not the earliest: a
 * cast cancelled and restarted 0.6s later (AST Fall Malefic,
 * jN3XDrf2z8PmLgRJ Vamp pull 8, 3:15) would otherwise take the cancelled
 * begin and hide the cancel.
 */
const SAME_INSTANT_MS = 20;

export function latestBegin(begins: PlayerEvent[], cast: PlayerEvent, slackMs: number, used?: Set<PlayerEvent>): PlayerEvent | undefined {
  let found: PlayerEvent | undefined;
  for (const x of begins) {
    if (x.timestamp > cast.timestamp) break;
    if (used?.has(x) || x.abilityId !== cast.abilityId) continue;
    // A begin in the same instant as this cast, with a cast time of its own,
    // is the NEXT cast of the spell starting as this one lands (WoW queues
    // it: qpZx3mWaG7gcDdYB pull 3, Destruction's Chaos Bolt landed and the
    // next one began at 0:40.49). Taking it orphaned the 0:41.89 Chaos Bolt,
    // whose 1.4s cast then read as idle, and its own begin as cancelled.
    // Only when an earlier begin of the spell ends at this cast (this cast
    // is its landing): Evoker empowers log their cast at the start, beside
    // the empowerstart, and nothing earlier ends there (same pull,
    // Devastation#3's Fire Breath at 0:04.80). Skipping those read 35 empowers
    // as cancelled.
    if (cast.timestamp - x.timestamp <= SAME_INSTANT_MS && (x.durationMs ?? 0) > SAME_INSTANT_MS &&
        begins.some((y) => y !== x && y.abilityId === x.abilityId && y.timestamp < x.timestamp &&
          Math.abs(y.timestamp + (y.durationMs ?? 0) - cast.timestamp) <= SAME_INSTANT_MS)) continue;
    if (cast.timestamp <= x.timestamp + (x.durationMs ?? 0) + slackMs) found = x;
  }
  return found;
}

export function gcdUses(player: PlayerInfo, game: DamageGame): GcdUse[] {
  const begins = [...(player.beginCasts ?? [])].sort((a, b) => a.timestamp - b.timestamp);
  const used = new Set<PlayerEvent>();
  const out: GcdUse[] = [];
  const auto = game.isAutoCast?.(player);
  for (const c of player.casts) {
    if (c.fake) continue; // made by the log (WoW), not pressed
    if (auto?.(c)) continue; // fired by another ability (Bladestorm's Mortal Strikes)
    const action = game.action(c.abilityId);
    if (!action?.onGcd) continue;
    const b = latestBegin(begins, c, 300, used);
    if (b) used.add(b);
    out.push({ startMs: b?.timestamp ?? c.timestamp, castMs: b?.durationMs ?? 0, action, abilityName: c.abilityName, target: c.target });
  }
  // Presses the log doesn't write (DamageGame.unloggedPresses): no begin-cast,
  // their lock from the event when it isn't the plain GCD (a fixed lock, not
  // a hasted cast time: statusLock keeps it out of the haste fit).
  for (const c of game.unloggedPresses?.(player) ?? []) {
    const action = game.action(c.abilityId);
    if (!action?.onGcd) continue;
    out.push({ startMs: c.timestamp, castMs: c.durationMs ?? 0, action, abilityName: c.abilityName, target: c.target,
      ...(c.durationMs ? { statusLock: true } : {}) });
  }
  out.sort((a, b) => a.startMs - b.startMs);
  if (game.isChannel) channelLocks(player, game, out);
  if (game.lockStatus) statusLocks(player, game, out);
  return out;
}

// Longest lock a status can hold. Mistweaver's Mana Tea channels a third of
// a second per stack: up to 7.1s (Mistweaver#2 ZjVtM1vFcrp7w3WC, Mistweaver#7
// Ftj4vwHf9RazPcqV 6.9s at 20 stacks); at 6s the whole channel read as idle.
const STATUS_LOCK_MAX_MS = 10_000;

/** DamageGame.lockStatus: the lock runs to the first removal of the status after the cast. */
function statusLocks(player: PlayerInfo, game: DamageGame, uses: GcdUse[]): void {
  for (const u of uses) {
    const id = game.lockStatus!(u.action.id);
    if (id === undefined) continue;
    const end = (player.buffs ?? []).find((e) => e.abilityId === id && e.buffStatus === "removed" &&
      e.timestamp > u.startMs && e.timestamp <= u.startMs + STATUS_LOCK_MAX_MS)?.timestamp;
    if (end !== undefined) { u.castMs = Math.max(u.castMs, end - u.startMs); u.statusLock = true; }
  }
}

/**
 * A channel logs its cast at the start and nothing at the end (WoW), so its
 * lock runs to the last tick of the same ability (damage or heal) before the
 * next GCD starts. Ticks are matched by ability name: they often log under
 * another id (Arcane Missiles 5143 → 7268, Eye Beam 198013 → 198030, Fists
 * of Fury 113656 → 117418 on kGVX7tafBT2pM1N3 pull 19). A channel with no
 * ticks keeps the plain GCD lock.
 *
 * A channel with a known full tick count (DamageGame.channelTicks) whose
 * next GCD starts before its last tick was clipped: its lock runs to that
 * next GCD, not to the last tick seen. Devastation's Disintegrate ticks at
 * its start and every T after, 5 ticks over 4T; the k-th tick lands only
 * when the next GCD starts past (k − 1)T (19 player-pulls, 2026-10-17:
 * next start at 3.5T → 4 ticks 36 of 38; at 4.25T → 5 ticks 155 of 168).
 * Read to the last tick, a press at 3.75–4T left T (~0.4–0.5s) of idle
 * that was channel time: 5–9s a pull on the top players. Chaining it onto
 * itself before the end carries one tick into the new channel (after a
 * chain that dropped one, 10 of 22 ran to six ticks), so that one runs a
 * tick longer.
 */
function channelLocks(player: PlayerInfo, game: DamageGame, uses: GcdUse[]): void {
  const ticks = new Map<string, number[]>();
  const onTarget = new Map<string, number[]>();
  for (const e of [...player.damageDone, ...player.healing]) {
    if (e.pet) continue;
    const list = ticks.get(e.abilityName) ?? [];
    list.push(e.timestamp);
    ticks.set(e.abilityName, list);
    const key = `${e.abilityName}|${e.target ?? ""}`;
    const tl = onTarget.get(key) ?? [];
    tl.push(e.timestamp);
    onTarget.set(key, tl);
  }
  for (const list of ticks.values()) list.sort((a, b) => a - b);
  for (const list of onTarget.values()) list.sort((a, b) => a - b);
  let carryFrom: GcdUse | undefined;
  for (let i = 0; i < uses.length; i++) {
    const u = uses[i];
    if (!game.isChannel!(u.action.id)) continue;
    const until = uses[i + 1]?.startMs ?? Infinity;
    let last: number | undefined;
    for (const t of ticks.get(u.abilityName) ?? []) {
      if (t <= u.startMs) continue;
      if (t > until) break;
      last = t;
    }
    if (last !== undefined) u.castMs = Math.max(u.castMs, last - u.startMs);
    const full = game.channelTicks?.(u.action.id);
    if (full === undefined) continue;
    // This use's ticks on its own target (distinct instants), up to the next GCD.
    const own: number[] = [];
    for (const t of onTarget.get(`${u.abilityName}|${u.target ?? ""}`) ?? []) {
      if (t < u.startMs - CHANNEL_TICK_SLACK_MS) continue;
      if (t >= until - CHANNEL_TICK_SLACK_MS) break;
      if (own.length === 0 || t - own[own.length - 1] > CHANNEL_TICK_SLACK_MS) own.push(t);
    }
    const carry = carryFrom !== undefined && carryFrom === uses[i - 1] ? 1 : 0;
    carryFrom = undefined;
    if (own.length < 2) continue;
    const T = (own[own.length - 1] - own[0]) / (own.length - 1);
    const end = own[0] + (full - 1 + carry) * T;
    // A next GCD past the end with ticks missing: cancelled (movement, the
    // target gone), so the time after the last tick stays idle.
    if (until < end) {
      u.castMs = Math.max(u.castMs, until - u.startMs);
      if (uses[i + 1]?.action.id === u.action.id) carryFrom = u;
    }
  }
}

// Ticks of one channel on one target within this of each other are one.
const CHANNEL_TICK_SLACK_MS = 25;

// A limit break locks the player out for roughly this long after it goes
// off (tank and melee LB3 animations run ~3.5–4s; xivanalysis treats LBs
// as downtime too).
export const LIMIT_BREAK_LOCK_MS = 4_000;

export function limitBreakWindows(uses: GcdUse[]): ForcedWindow[] {
  return uses
    .filter((u) => u.action.limitBreak)
    .map((u) => ({ startMs: u.startMs, endMs: u.startMs + u.castMs + LIMIT_BREAK_LOCK_MS, cause: `limit break (${u.abilityName})` }));
}

/** Observed GCD ÷ 2.5s, from the most common interval between plain GCDs. */
export function speedFactor(uses: GcdUse[], game?: DamageGame): number {
  return speedProfile(uses, game, []).factor;
}

export type SpeedProfile = {
  baseRecastMs: number;           // the plain GCD the factor scales (FFXIV 2.5s)
  factor:       number;           // outside haste windows
  at(t: number): number;          // the factor for a GCD starting at t
  hasteFactor?: number;           // inside haste windows, when there are any
};

// A haste window with too few GCDs to measure falls back to this (Bloodlust's
// +30%).
const FALLBACK_HASTE = 1.3;

/**
 * The player's GCD speed: the most common interval between two plain GCDs
 * (speed-scaled, recast = the base, not a hard cast longer than it), ÷ the
 * base. FFXIV's base is 2.5s; a game with `speed` set (WoW) uses the
 * player's most common speed-scaled recast instead. GCDs starting inside
 * `hasteWindows` (Bloodlust, Power Infusion) are measured apart, so a
 * pull's lust doesn't drag the normal factor down or the reverse.
 */
export function speedProfile(uses: GcdUse[], game: DamageGame | undefined, hasteWindows: Window[]): SpeedProfile {
  const minShare = game?.speed?.minIntervalShare ?? 0.6;
  const minFactor = game?.speed?.minFactor ?? 0.7;
  let base = 2500, baseScaled = true;
  if (game?.speed) {
    // The player's most common GCD recast. When it isn't speed-scaled
    // (WoW's fixed 1.0s specs), the factor stays 1: a Windwalker's
    // occasional hasted Vivify mustn't set their GCD.
    const recasts = new Map<string, { r: number; scaled: boolean; n: number }>();
    for (const u of uses) {
      const key = `${u.action.recastMs}|${u.action.speedScaled}`;
      const x = recasts.get(key) ?? { r: u.action.recastMs, scaled: u.action.speedScaled, n: 0 };
      x.n++;
      recasts.set(key, x);
    }
    let n = 0;
    for (const x of recasts.values()) if (x.n > n) { base = x.r; baseScaled = x.scaled; n = x.n; }
  }
  if (!baseScaled) return { baseRecastMs: base, factor: 1, at: () => 1 };
  const counts = [new Map<number, number>(), new Map<number, number>()]; // outside, inside haste
  for (let i = 1; i < uses.length; i++) {
    const prev = uses[i - 1];
    if (prev.action.recastMs !== base || !prev.action.speedScaled || prev.castMs > base) continue;
    const iv = uses[i].startMs - prev.startMs;
    if (iv < base * minShare || iv > base * 1.04) continue;
    const bucket = Math.round(iv / 10) * 10;
    const m = counts[inWindows(prev.startMs, hasteWindows) ? 1 : 0];
    m.set(bucket, (m.get(bucket) ?? 0) + 1);
  }
  const mode = (m: Map<number, number>, min: number) => {
    let best: number | undefined, bestN = 0;
    for (const [b, n] of m) if (n > bestN) { best = b; bestN = n; }
    return bestN >= min ? best : undefined;
  };
  const clamp = (f: number) => Math.min(1, Math.max(minFactor, f));
  const tier = game?.speed ? undefined : gcdTierMs(uses, base, minShare, hasteWindows);
  const factor = clamp((tier ?? mode(counts[0], 1) ?? base) / base);
  if (hasteWindows.length === 0) return { baseRecastMs: base, factor, at: () => factor };
  const inside = mode(counts[1], 5);
  const hasteFactor = inside !== undefined ? clamp(inside / base) : clamp(factor / (game?.hasteFallback ?? FALLBACK_HASTE));
  return { baseRecastMs: base, factor, hasteFactor, at: (t) => (inWindows(t, hasteWindows) ? hasteFactor : factor) };
}

// FFXIV GCD tier from logged intervals (gcdTierMs). Calibrated 2026-10-13 on
// recorders whose gear stats are in the log (combatantinfo skillSpeed 420,
// so exactly 2.50s): RmCphLTDaMXyAf2r's Gunbreaker and qjCMx4bRfgNKwX9T
// fight 1's Dark Knight.
// - Logged intervals fall in clusters ~44ms apart: the GCD itself (±8ms,
//   centred on it or up to 6ms under it), +44 and +88 (a GCD logged late),
//   and −44 (the next one, paying a late stamp back). Boss auto-attacks
//   show the same ±44ms steps, so it's the log, not the player.
// - So the densest cluster isn't always the GCD: a 2.45s player delayed on
//   most GCDs logs more at 2.49 than at 2.45 (RmCphLTDaMXyAf2r's
//   Warrior, jN3XDrf2z8PmLgRJ's Reaper and Dancer). The cluster 44ms lower
//   is the real GCD when it isn't only paybacks: two in a row (2.50
//   recorders: 0 and 0.5% of pairs; those players 7-15%), or runs of 8
//   that average under the upper cluster (2.50 recorders: 10th
//   percentile 2-8ms over it; 2.45 players 7-11ms under).
// - The 10ms-bucket mode split one cluster: the 2.50 Gunbreaker logged
//   71 at 2.49 and 65 at 2.50, so the mode read 2.49.
const TIER_STEP_MS = 44;
const TIER_HALF_WIDTH_MS = 15;

/**
 * The player's GCD tier in ms (10ms steps), or undefined with under 20
 * plain intervals. See the calibration note above.
 */
function gcdTierMs(uses: GcdUse[], base: number, minShare: number, hasteWindows: Window[]): number | undefined {
  // Plain intervals; prev[i] is the interval before ivs[i] when consecutive.
  const ivs: number[] = [], prev: (number | undefined)[] = [], instant: boolean[] = [];
  let last: number | undefined;
  for (let i = 1; i < uses.length; i++) {
    const p = uses[i - 1];
    const iv = uses[i].startMs - p.startMs;
    if (p.action.recastMs !== base || !p.action.speedScaled || p.castMs > base ||
        iv < base * minShare || iv > base * 1.04 || inWindows(p.startMs, hasteWindows)) { last = undefined; continue; }
    ivs.push(iv); prev.push(last); instant.push(p.castMs === 0); last = iv;
  }
  if (ivs.length < 20) return undefined;
  const near = (x: number, c: number) => Math.abs(x - c) <= TIER_HALF_WIDTH_MS;
  let top = 0, bestN = 0;
  const lo = Math.min(...ivs), hi = Math.max(...ivs);
  for (let c = lo; c <= hi; c++) {
    let n = 0;
    for (const x of ivs) if (near(x, c)) n++;
    if (n > bestN) { bestN = n; top = c; }
  }
  const lower = top - TIER_STEP_MS;
  let pairs = 0, lowPairs = 0;
  ivs.forEach((x, i) => {
    const p = prev[i];
    if (p === undefined || !instant[i] || !instant[i - 1]) return;
    pairs++;
    if (near(x, lower) && near(p, lower)) lowPairs++;
  });
  // Pairs and runs use instant GCDs only. Runs of 8 must also sit in the
  // cluster family:
  // a hard cast's begin-cast and a haste the game doesn't model here
  // (Army's Paeon, Ley Lines, Presence of Mind) both read as a fast run.
  const inFamily = (x: number) => x >= lower - TIER_HALF_WIDTH_MS && x <= top + TIER_STEP_MS + TIER_HALF_WIDTH_MS;
  const runMeans: number[] = [];
  for (let i = 0; i + 8 <= ivs.length; i++) {
    let ok = true;
    for (let j = i; j < i + 8; j++) {
      if ((j > i && prev[j] === undefined) || !instant[j] || !inFamily(ivs[j])) { ok = false; break; }
    }
    if (ok) runMeans.push(ivs.slice(i, i + 8).reduce((a, b) => a + b, 0) / 8);
  }
  runMeans.sort((a, b) => a - b);
  const runP10 = runMeans.length >= 10 ? runMeans[Math.floor(runMeans.length * 0.1)] : Infinity;
  const centre = (pairs >= 30 && lowPairs >= pairs * 0.06) || runP10 <= top - 8 ? lower : top;  const cluster = ivs.filter((x) => near(x, centre)).sort((a, b) => a - b);
  if (cluster.length < 10) return undefined;
  const median = cluster[cluster.length >> 1];
  return Math.ceil((median - 2) / 10) * 10;
}

/** Windows where any of `statusIds` is on the player (player-buff stream). */
export function statusWindows(player: PlayerInfo, statusIds: Set<number> | undefined, endMs: number): Window[] {
  if (!statusIds || statusIds.size === 0) return [];
  const out: Window[] = [];
  const open = new Map<number, number>();
  for (const e of player.buffs ?? []) {
    if (!statusIds.has(e.abilityId)) continue;
    if (e.buffStatus === "removed") {
      const s = open.get(e.abilityId);
      if (s !== undefined) { out.push({ startMs: s, endMs: e.timestamp }); open.delete(e.abilityId); }
    } else if (!open.has(e.abilityId)) open.set(e.abilityId, e.timestamp);
  }
  for (const s of open.values()) out.push({ startMs: s, endMs });
  return mergeWindows(out);
}

/** How long a GCD use blocks the next one. */
export function gcdLockMs(use: GcdUse, factor: number): number {
  const recast = use.action.speedScaled ? use.action.recastMs * factor : use.action.recastMs;
  return Math.max(recast, use.castMs);
}

/**
 * Windows where any raid buff is on this player: from the player-buff
 * stream, plus the party's boss debuffs (Chain Stratagem, Dokumori, Mug)
 * on any target.
 */
export function raidBuffWindows(player: PlayerInfo, pull: Pull, game: DamageGame, endMs: number): Window[] {
  return mergeWindows(raidBuffSpans(player, pull, game, endMs));
}

export type RaidBuffSpan = Window & { name: string; source?: string; icon?: string };

/**
 * Each raid buff on this player (or party debuff on a boss) as its own
 * named window, unmerged: the dialog's timeline hover lists them.
 * `source` is the debuff's caster; player-buff events don't carry one.
 */
export function raidBuffSpans(player: PlayerInfo, pull: Pull, game: DamageGame, endMs: number): RaidBuffSpan[] {
  const out: RaidBuffSpan[] = [];
  const open = new Map<string, number>();
  const events: { t: number; key: string; on: boolean; name: string; source?: string; icon?: string }[] = [];
  for (const e of player.buffs ?? []) {
    if (!game.raidBuffStatusIds.has(e.abilityId)) continue;
    events.push({ t: e.timestamp, key: `p${e.abilityId}`, on: e.buffStatus !== "removed",
      name: game.partyBuff(e.abilityId)?.name ?? e.abilityName, icon: e.abilityIcon });
  }
  for (const e of pull.bossDebuffs ?? []) {
    if (!game.raidBuffStatusIds.has(e.statusId)) continue;
    events.push({ t: e.timestamp, key: `b${e.statusId}:${e.targetActorId}`, on: e.status !== "removed",
      name: game.partyBuff(e.statusId)?.name ?? e.statusName, source: e.sourceName });
  }
  events.sort((a, b) => a.t - b.t);
  const first = new Map<string, (typeof events)[number]>();
  for (const ev of events) {
    if (ev.on) { if (!open.has(ev.key)) { open.set(ev.key, ev.t); first.set(ev.key, ev); } }
    else if (open.has(ev.key)) {
      const f = first.get(ev.key)!;
      out.push({ startMs: open.get(ev.key)!, endMs: ev.t, name: f.name, source: f.source, icon: f.icon });
      open.delete(ev.key);
    }
  }
  for (const [key, start] of open) {
    const f = first.get(key)!;
    out.push({ startMs: start, endMs, name: f.name, source: f.source, icon: f.icon });
  }
  return out.filter((w) => w.startMs < endMs).sort((a, b) => a.startMs - b.startMs);
}

// ── What each GCD did ──────────────────────────────────────────────────

export type GcdKind = "heal" | "damage" | "other";

/**
 * Per GCD ability: "damage" if it (or a DoT it applies) shows in the
 * player's damage done; else "heal" if it (or a HoT / shield it applies)
 * shows in their landed heals or anyone's shield absorbs; else "other"
 * (raises, Esuna). A GCD that does both counts as damage.
 */
export function gcdKinds(player: PlayerInfo, pull: Pull, uses: GcdUse[]): Map<number, GcdKind> {
  const damageIds = new Set(player.damageDone.map((e) => e.abilityId));
  const healIds = new Set(player.healing
    .filter((e) => (e.healType === undefined || e.healType === "heal") && ((e.amount ?? 0) > 0 || (e.overheal ?? 0) > 0))
    .map((e) => e.abilityId));
  const shieldIds = new Set(pull.players.flatMap((p) => p.shieldAbsorbs ?? [])
    .filter((a) => a.caster === player.name).map((a) => a.statusId));
  const out = new Map<number, GcdKind>();
  for (const u of uses) {
    const a = u.action;
    if (out.has(a.id)) continue;
    const ids = [a.id, ...a.appliesStatusIds];
    out.set(a.id,
      ids.some((id) => damageIds.has(id)) ? "damage"
        : ids.some((id) => healIds.has(id) || shieldIds.has(id)) ? "heal"
          : "other");
  }
  return out;
}

// ── Observed damage values ─────────────────────────────────────────────

export type PlayerValues = {
  // Average damage of this player's GCDs (direct GCD hits plus DoT ticks,
  // ÷ GCDs used; WoW: without DoT upkeep, persistentTicks) in a phase,
  // inside or outside raid buffs.
  gcdValue(phaseId: number | undefined, buffed: boolean): number;
  // Average direct damage per cast of an ability over the pull.
  perUse(abilityId: number): number;
  // Damage per ms alive, in a phase.
  ratePerMs(phaseId: number | undefined): number;
  damageIn(startMs: number, endMs: number): number;
  total: number;
};

export function playerValues(
  player: PlayerInfo,
  game: DamageGame,
  uses: GcdUse[],
  buffWindows: Window[],
  dead: Window[],
  phaseOf: (t: number) => number | undefined,
  phaseBounds: Map<number, Window>,
  endMs: number,
): PlayerValues {
  const hits = player.damageDone.filter((e) => e.timestamp < endMs);
  const key = (phase: number | undefined, buffed: boolean) => `${phase ?? "-"}:${buffed}`;
  const gcdDmg = new Map<string, number>(), gcdN = new Map<string, number>();
  const phaseDmg = new Map<number | undefined, number>();
  const perAbility = new Map<number, number>();
  let total = 0;
  const gcdNames = new Set(player.casts.filter((c) => game.action(c.abilityId)?.onGcd).map((c) => c.abilityName));
  const isGcdHit = (e: PlayerEvent) => game.isGcdDamage
    ? game.isGcdDamage(e, gcdNames)
    : !e.pet && (game.isTickAbility(e.abilityId) || e.isDoT || game.action(e.abilityId)?.onGcd);
  const offGcd = game.persistentTicksOffGcd ? persistentTicks(hits.filter(isGcdHit), uses) : undefined;
  for (const e of hits) {
    const amt = e.amount ?? 0;
    total += amt;
    const ph = phaseOf(e.timestamp);
    phaseDmg.set(ph, (phaseDmg.get(ph) ?? 0) + amt);
    perAbility.set(e.abilityId, (perAbility.get(e.abilityId) ?? 0) + amt);
    const gcdDamage = isGcdHit(e) && !offGcd?.ticks.has(e) && !offGcd?.upkeep.has(e.abilityName);
    if (gcdDamage) {
      for (const k of [key(ph, inWindows(e.timestamp, buffWindows)), key(ph, false) + "all", "all"]) {
        gcdDmg.set(k, (gcdDmg.get(k) ?? 0) + amt);
      }
    }
  }
  for (const u of uses) {
    if (u.startMs >= endMs || offGcd?.upkeep.has(u.abilityName)) continue;
    const ph = phaseOf(u.startMs);
    for (const k of [key(ph, inWindows(u.startMs, buffWindows)), key(ph, false) + "all", "all"]) {
      gcdN.set(k, (gcdN.get(k) ?? 0) + 1);
    }
  }
  const casts = new Map<number, number>();
  for (const c of player.casts) if (c.timestamp < endMs) casts.set(c.abilityId, (casts.get(c.abilityId) ?? 0) + 1);
  const avg = (k: string) => ((gcdN.get(k) ?? 0) >= 5 ? (gcdDmg.get(k) ?? 0) / gcdN.get(k)! : undefined);

  return {
    gcdValue: (phase, buffed) =>
      avg(key(phase, buffed)) ?? avg(key(phase, false) + "all") ?? avg("all") ?? 0,
    perUse: (abilityId) => {
      const n = casts.get(abilityId) ?? 0;
      return n > 0 ? (perAbility.get(abilityId) ?? 0) / n : 0;
    },
    ratePerMs: (phase) => {
      const b = phase !== undefined ? phaseBounds.get(phase) : { startMs: 0, endMs };
      if (!b) return total / Math.max(1, endMs);
      const end = Math.min(b.endMs, endMs);
      const alive = end - b.startMs - overlapMs(b.startMs, end, dead);
      return alive > 0 ? (phaseDmg.get(phase) ?? 0) / alive : 0;
    },
    damageIn: (s, e) => hits.filter((h) => h.timestamp >= s && h.timestamp < e).reduce((a, h) => a + (h.amount ?? 0), 0),
    total,
  };
}

/**
 * DamageGame.persistentTicksOffGcd: the GCD hits that a gap doesn't stop.
 * A tick is the press's own when it lands inside a use of the same name's
 * lock (a channel: Malefic Grasp, Mind Flay); any other tick is a DoT
 * already up, still ticking through the gap. An ability whose later ticks
 * outweigh its own damage is upkeep (Agony, Unstable Affliction, Rupture):
 * its presses leave the average too, since the GCD a gap loses is the one
 * pressed in their place. Counting them priced Warlock#9's gaps
 * (Affliction, 1bM6VzcZpkqxYtAK Sszorak Pull 38, a 3:04 wipe) at 137-244k
 * per GCD, 75% of it Unstable Affliction, Agony and Wither ticks, against
 * ~100k for the rest of their presses: 12.4M, 39% of their damage, for
 * 56s of idle.
 */
function persistentTicks(hits: PlayerEvent[], uses: GcdUse[]): { ticks: Set<PlayerEvent>; upkeep: Set<string> } {
  const SLACK = CHANNEL_TICK_SLACK_MS;
  const usesOf = new Map<string, GcdUse[]>();
  for (const u of uses) usesOf.set(u.abilityName, [...(usesOf.get(u.abilityName) ?? []), u]);
  const ticks = new Set<PlayerEvent>();
  const own = new Map<string, number>(), later = new Map<string, number>();
  for (const e of hits) {
    const amt = e.amount ?? 0;
    const inLock = !e.isDoT || (usesOf.get(e.abilityName) ?? []).some((u) =>
      e.timestamp >= u.startMs - SLACK && e.timestamp <= u.startMs + u.castMs + SLACK);
    if (!inLock) ticks.add(e);
    const m = inLock ? own : later;
    m.set(e.abilityName, (m.get(e.abilityName) ?? 0) + amt);
  }
  const upkeep = new Set([...later].filter(([name, v]) => usesOf.has(name) && v > (own.get(name) ?? 0)).map(([name]) => name));
  return { ticks, upkeep };
}
