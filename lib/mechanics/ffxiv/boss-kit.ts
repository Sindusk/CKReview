// lib/mechanics/ffxiv/boss-kit.ts
//
// Building blocks every FFXIV boss module needs: who was alive when a hit
// landed, the hits and casts of an ability, raise and enmity grace, preview
// amounts, names for descriptions. Moved here from the Arcadion Savage and
// Extreme trial modules, which each carried an identical copy (2026-12-23). A
// new boss module imports these instead of copying another boss's helpers.
//
// Only what is true of FFLogs or the game goes here, never a boss's tuning: a
// boss module must not affect other fights. When one boss needs a different
// number or test, write that version in its own module and leave this one
// alone. Per-boss on purpose: episode gaps, mass-death, collapse and
// called-wipe cutoffs, inAvoidable, and every detector.
//
// Timestamps are whatever the events carry; nothing here assumes a pull start.
//
// Not used by: FRU (fru/common.ts takes an `until` cutoff and reads raises its
// own way), Ultima Kefka (its life windows know Forsaken), TOP, TEA, DSR.

import type { PlayerInfo, PlayerEvent } from "@/types/PlayerInfo";
import type { DeathEvent } from "@/types/DeathEvent";
import type { EnemyEvent } from "@/types/PullError";
import { kFmt, joinNames, rezzedAt, debuffIntervals } from "@/lib/mechanics/wow/common";

// ── log and game facts ──────────────────────────────────────────────────────

/** FFLogs logs the death event ~2.0s after the fatal hit (README). */
export const DEATH_EVENT_LAG_MS = 2000;
/** A death logged this soon after a hit was that hit's. */
export const DIED_FROM_HIT_MS = 3000;
/** Hits this large are FFLogs' unpaired previews of lethal hits (README): counted as hits, never compared as amounts. */
export const PREVIEW_AMOUNT = 1_500_000;
/** A player raised this recently may still be in their raise grace (immune): baits they draw from where they were raised are bad luck, not an overlap (user, 2026-10-09, The Tyrant). */
export const RAISE_GRACE_MS = 10_000;
/** A tank dead at any point in this window has lost enmity. */
export const TANK_ENMITY_LOST_MS = 30_000;
export const DAMAGE_DOWN = 1002911;
/** Dark Knight's Living Dead follow-up: kills them if it runs its full length. */
export const WALKING_DEAD = 1000811;
export const WALKING_DEAD_FULL_MS = 9500;

// ── who was alive ───────────────────────────────────────────────────────────

export type Hit = { p: PlayerInfo; e: PlayerEvent };

export type Life = {
  alive: (p: PlayerInfo, t: number) => boolean;
  /** Alive when this hit landed: the fatal hit itself precedes the death event by ~2s. */
  hitAlive: (p: PlayerInfo, hitT: number) => boolean;
  diedFrom: (p: PlayerInfo, hitT: number) => DeathEvent | undefined;
  /** Dead windows, from the fatal hit until the raise. */
  outIntervals: { p: PlayerInfo; start: number; end: number }[];
};

export function buildLife(players: PlayerInfo[], deaths: DeathEvent[]): Life {
  const outIntervals: Life["outIntervals"] = [];
  for (const p of players) {
    const own = deaths.filter((d) => d.player === p.name).sort((a, b) => a.timestamp - b.timestamp);
    own.forEach((d, i) => {
      const next = own[i + 1]?.timestamp ?? Infinity;
      const end = rezzedAt(p, d.timestamp, next) ?? next - DEATH_EVENT_LAG_MS - 100;
      outIntervals.push({ p, start: d.timestamp - DEATH_EVENT_LAG_MS - 100, end });
    });
  }
  const alive = (p: PlayerInfo, t: number) => !outIntervals.some((w) => w.p === p && t >= w.start && t < w.end);
  return {
    outIntervals,
    alive,
    hitAlive: (p, hitT) => alive(p, hitT - 500),
    diedFrom: (p, hitT) => deaths.find((d) => d.player === p.name && d.timestamp >= hitT && d.timestamp <= hitT + DIED_FROM_HIT_MS),
  };
}

export const deadCount = (players: PlayerInfo[], life: Life, t: number) => players.filter((p) => !life.hitAlive(p, t)).length;

/** Raised within RAISE_GRACE_MS before `t` (or still out at `t`). */
export function inRaiseGrace(life: Life, p: PlayerInfo, t: number): boolean {
  return !life.hitAlive(p, t) || life.outIntervals.some((w) => w.p === p && w.end <= t && t - w.end < RAISE_GRACE_MS);
}

/** A tank whose recent death (or raise) cost them enmity before `t`. */
export function tankOutRecently(life: Life, p: PlayerInfo, t: number): boolean {
  return !life.hitAlive(p, t) || life.outIntervals.some((w) => w.p === p && w.start <= t && w.end >= t - TANK_ENMITY_LOST_MS);
}

/** At least two tanks, all alive and holding enmity at `t` (otherwise tank attacks retarget as fallout). */
export function tanksHealthy(players: PlayerInfo[], life: Life, t: number): boolean {
  const tanks = players.filter(isTank);
  return tanks.length >= 2 && tanks.every((p) => !tankOutRecently(life, p, t));
}

/** This death is Walking Dead running out, not a mechanic. */
export function walkingDeadRanOut(p: PlayerInfo, d: DeathEvent): boolean {
  const hitT = d.timestamp - DEATH_EVENT_LAG_MS;
  return debuffIntervals(p, WALKING_DEAD).some((w) => Math.abs(w.end - hitT) <= 1500 && w.end - w.start >= WALKING_DEAD_FULL_MS);
}

/** The player's last hit of this resolution killed them, and one of `ids` was the killing blow. */
export const killedBy = (life: Life, res: Hit[], p: PlayerInfo, ids: number[]) => {
  const last = res.filter((h) => h.p === p).pop()?.e.timestamp;
  const d = last !== undefined ? life.diedFrom(p, last) : undefined;
  return !!d && ids.includes(d.killingAbilityGameId);
};

// ── hits, casts, auras ──────────────────────────────────────────────────────

/** Hits on living players, in time order (a dead body still logs 0-damage hits). */
export function hitsOf(players: PlayerInfo[], life: Life, ids: number | number[], from = -Infinity, to = Infinity): Hit[] {
  const set = new Set(Array.isArray(ids) ? ids : [ids]);
  const out: Hit[] = [];
  for (const p of players) {
    for (const e of p.damageTaken) {
      if (!set.has(e.abilityId) || e.timestamp < from || e.timestamp > to || e.healthBefore === 0) continue;
      if (life.hitAlive(p, e.timestamp)) out.push({ p, e });
    }
  }
  return out.sort((a, b) => a.e.timestamp - b.e.timestamp);
}

/** Every logged hit, dead bodies included, in time order. The caller checks who was alive. */
export function allHitsOf(players: PlayerInfo[], ids: number | number[], from = -Infinity, to = Infinity): Hit[] {
  const set = new Set(Array.isArray(ids) ? ids : [ids]);
  const out: Hit[] = [];
  for (const p of players) {
    for (const e of p.damageTaken) if (set.has(e.abilityId) && e.timestamp >= from && e.timestamp <= to) out.push({ p, e });
  }
  return out.sort((a, b) => a.e.timestamp - b.e.timestamp);
}

export const castsOf = (casts: EnemyEvent[], ids: number | number[]) => {
  const set = new Set(Array.isArray(ids) ? ids : [ids]);
  return casts.filter((c) => set.has(c.abilityId)).sort((a, b) => a.timestamp - b.timestamp);
};

/** One instance of a hit. The ability is part of the key: two abilities can share a caster and instance numbers. */
export const instanceKey = (e: PlayerEvent) => `${e.abilityId}|${e.source}#${e.sourceInstance}`;
/** The cast behind `instanceKey`'s hit. */
export const castKey = (c: EnemyEvent) => `${c.abilityId}|${c.actorName}#${c.sourceInstance}`;

/** Damage Down landed on the player within 1.5s of `t`. */
export function gotDamageDown(p: PlayerInfo, t: number): boolean {
  return p.debuffs.some((e) => e.abilityId === DAMAGE_DOWN && e.debuffStatus === "applied" && Math.abs(e.timestamp - t) <= 1500);
}

/** The aura was on the player at `t`. */
export function hasAura(p: PlayerInfo, id: number, t: number): boolean {
  return debuffIntervals(p, id).some((w) => w.start <= t && w.end > t);
}

/** One of the auras ended on the player within [t - before, t + after]. */
export function auraEndedNear(p: PlayerInfo, ids: number[], t: number, before = 1500, after = 300): boolean {
  return p.debuffs.some((e) => ids.includes(e.abilityId) && e.debuffStatus === "removed" && e.timestamp >= t - before && e.timestamp <= t + after);
}

// ── amounts and names ───────────────────────────────────────────────────────

/** The hit's amount, or 0 for a lethal preview. */
export const realAmount = (e: PlayerEvent) => ((e.amount ?? 0) >= PREVIEW_AMOUNT ? 0 : e.amount ?? 0);
/** "~120k", or "lethal" when a hit in the set is a lethal preview. */
export const amountText = (es: PlayerEvent[]) => es.some((e) => (e.amount ?? 0) >= PREVIEW_AMOUNT)
  ? "lethal" : kFmt(es.reduce((s, e) => s + (e.amount ?? 0), 0));

export const uniq = <T,>(xs: T[]) => [...new Set(xs)];
export const namesOf = (ps: PlayerInfo[]) => joinNames(uniq(ps).map((p) => p.name));
export const byName = (players: PlayerInfo[], name?: string) => (name ? players.find((p) => p.name === name) : undefined);
export const isTank = (p: PlayerInfo) => p.role === "Tank";
