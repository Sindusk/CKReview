// lib/ffxiv-kit.ts
//
// The FFXIV kit registry: what each job has, per mode (Reborn / Evolved,
// Evercold's two versions of every job) and patch, and whether the app may
// give a player job advice. Modules ask it "is this an invuln", never for a
// skill by name, so a new kit is one entry here instead of an edit per module.
//
// ── What a kit holds ───────────────────────────────────────────────────
// Role and range type (from the job table, lib/ffl-job-data.ts), tank
// invulnerabilities, tank stance, raises, knockback immunity. Party and
// personal mitigation stays in lib/mitigation/ffxiv-catalog.ts, which is
// also where the invulnerabilities' ids and durations come from: the kit
// reads its "invuln" entries, it doesn't copy them.
//
// Something absent is UNKNOWN, not "the job has none". Never fill an id in
// from a guess: only from a log, the xivanalysis tables or an official
// action list.
//   - Summoner's raise is left out: no Summoner raise in the ten sample
//     reports searched, and xivanalysis lists Resurrection under Scholar.
//   - Blue Mage and the base classes have role and range only.
//
// Reborn ids: stance statuses and actions, raises, Arm's Length and Surecast
// from lib/damage/ffxiv/xiva-data.ts; the stance ids match the ones
// lib/mitigation/enmity.ts was measured with. Royal Guard's status isn't in
// those tables: it was read from a log. Who presses which was seen in logs
// (2026-12-22): Arm's Length only by tanks, melee and physical ranged,
// Surecast only by healers and casters.
//
// ── Mode and support ───────────────────────────────────────────────────
// kitModeOf(pull, player) says which mode a player's kit is. Before Evercold
// (lib/damage/ffxiv/patches.ts isEvercold) every kit is Reborn. From its
// start, a job that only exists in Evolved is Evolved; every other player's
// mode is read from their casts (lib/ffxiv-mode.ts), "unknown" when those
// don't decide it. How FFLogs marks the mode isn't known yet.
//
// unsupportedKit(pull, player, area) returns a "not supported yet" note when
// the app has no rules for the kit, and undefined when it has. The damage
// analysis (lib/damage/analyze.ts) and the mitigation analysis (lib/mitigation/)
// then leave that player's job advice out; damage dealt, deaths, casts and
// every mechanic still show. A Reborn kit's rules end at Evercold too: Reborn
// is "close to today", not the same, so 8.0 needs its own checked entry.
//
// ── To fill in for Evercold ────────────────────────────────────────────
//   1. Check the modes read from casts against the first 8.0 log, and if
//      FFLogs marks the mode itself, read that first (kitModeOf). Every
//      two-mode player "unknown" means the benchmark ids weren't kept.
//   2. JOB_KITS: an entry per job, mode and patch from the official action
//      lists. Its `rules` name the areas whose rule tables cover it; an entry
//      without them gives detection its ids and still withholds advice.
//      scripts/diff-ff-patch.js lists what 8.0 changed in today's skills.
//   3. The rule tables themselves are keyed by job name only (JOB_CHECKS,
//      TRACKED_COOLDOWNS, the mitigation catalog): give them the mode BEFORE
//      adding an area to an Evolved kit's `rules`, or Reborn advice comes back.
//   4. lib/ffl-job-data.ts: the new jobs' FFLogs subType and numeric ids.
//   5. The skill data: an 8.x xivanalysis checkout syncs into xiva-data-8.ts
//      (and its levels into action-levels-8.ts), so the 7.x tables keep
//      judging older logs. The rules read the 7.x tables only: have them
//      pick by patch when the 8.0 rules are written.
//
// Self-check: node scripts/check-ffxiv-kit.js

import type { Pull } from "@/types/Pull";
import type { PlayerInfo } from "@/types/PlayerInfo";
import { FF_JOB_BY_NAME, type FFJobInfo } from "./ffl-job-data";
import { modeFromCasts } from "./ffxiv-mode";
import { FFXIV_MITIGATION_CATALOG } from "./mitigation/ffxiv-catalog";
import { EVERCOLD_PATCH, isEvercold, patchOf } from "./damage/ffxiv/patches";

export type KitMode = "reborn" | "evolved";

/** Job rules the app may or may not have for a kit. */
export type KitArea = "damage" | "mitigation";

export type KitAction = {
  name:        string;
  actionId:    number;   // the cast's abilityGameID
  statusId?:   number;   // FFLogs status id (game id + 1,000,000)
  durationMs?: number;
};

export type KitInvuln = {
  key:        string;    // lib/mitigation/ffxiv-catalog.ts entry key
  name:       string;    // the action's name
  actionIds:  number[];
  // The statuses under which hits do nothing (Living Dead, then Walking
  // Dead). Undead Rebirth isn't one: it only marks that Walking Dead was healed.
  statuses:   { id: number; name: string }[];
  durationMs: number;
};

export type KitStance = { name: string; statusId: number; onActionId: number; offActionId: number };

export type JobKit = {
  job:          string;   // display name, as PlayerInfo.className
  mode:         KitMode;
  fromPatch?:   string;   // first patch it's right for; unset = from the start
  beforePatch?: string;   // first patch it's no longer right for; unset = still right
  role:         FFJobInfo["role"];
  rangeType:    FFJobInfo["rangeType"];
  invulns:      KitInvuln[];
  stance?:      KitStance;
  raises:       KitAction[];
  knockbackImmunity: KitAction[];
  rules:        KitArea[];
};

// ── Reborn (today's kits) ──────────────────────────────────────────────

const STANCES: Record<string, KitStance> = {
  "Paladin":     { name: "Iron Will",   statusId: 1000079, onActionId: 28,    offActionId: 32065 },
  "Warrior":     { name: "Defiance",    statusId: 1000091, onActionId: 48,    offActionId: 32066 },
  "Dark Knight": { name: "Grit",        statusId: 1000743, onActionId: 3629,  offActionId: 32067 },
  "Gunbreaker":  { name: "Royal Guard", statusId: 1001833, onActionId: 16142, offActionId: 32068 },
};

const RAISES: Record<string, KitAction[]> = {
  "White Mage":  [{ name: "Raise",        actionId: 125 }],
  "Scholar":     [{ name: "Resurrection", actionId: 173 }],
  "Astrologian": [{ name: "Ascend",       actionId: 3603 }],
  "Sage":        [{ name: "Egeiro",       actionId: 24287 }],
  "Red Mage":    [{ name: "Verraise",     actionId: 7523 }],
};

const ARMS_LENGTH: KitAction = { name: "Arm's Length", actionId: 7548, statusId: 1001209, durationMs: 6_000 };
const SURECAST: KitAction    = { name: "Surecast",     actionId: 7559, statusId: 1000160, durationMs: 6_000 };

// Role and range only: nothing else about them has been checked.
const BARE_KITS = new Set(["Blue Mage", "Gladiator", "Marauder", "Conjurer", "Pugilist", "Lancer", "Rogue", "Arcanist", "Thaumaturge", "Archer"]);

// Jobs with no Reborn version (official job page).
const EVOLVED_ONLY = new Set(["Bastion", "Zephyr"]);

function invulnsOf(job: string): KitInvuln[] {
  return FFXIV_MITIGATION_CATALOG
    .filter((e) => e.kind === "invuln" && e.jobs.includes(job))
    .map((e) => ({
      key: e.key, name: e.name, actionIds: e.actionIds, durationMs: e.durationMs,
      statuses: e.statuses.filter((s) => s.physical === 1 && s.magical === 1).map((s) => ({ id: s.id, name: s.name })),
    }));
}

const REBORN_KITS: JobKit[] = Object.values(FF_JOB_BY_NAME)
  .filter((j) => !EVOLVED_ONLY.has(j.name))
  .map((j) => ({
    job: j.name, mode: "reborn", beforePatch: EVERCOLD_PATCH, role: j.role, rangeType: j.rangeType,
    invulns: invulnsOf(j.name),
    stance:  STANCES[j.name],
    raises:  RAISES[j.name] ?? [],
    knockbackImmunity: BARE_KITS.has(j.name) ? [] : [j.role === "Healer" || j.rangeType === "Caster" ? SURECAST : ARMS_LENGTH],
    rules:   ["damage", "mitigation"],
  }));

// ── Evercold ───────────────────────────────────────────────────────────
// Empty until the official action lists: every Evolved kit and every
// Evercold Reborn kit (fromPatch: EVERCOLD_PATCH) goes here.
const EVERCOLD_KITS: JobKit[] = [];

export const JOB_KITS: JobKit[] = [...REBORN_KITS, ...EVERCOLD_KITS];

// ── Lookups across every kit, for detection modules ────────────────────

/** Invulnerability by the cast that starts it. */
export const INVULN_BY_ACTION: ReadonlyMap<number, KitInvuln> =
  new Map(JOB_KITS.flatMap((k) => k.invulns.flatMap((i) => i.actionIds.map((id) => [id, i] as const))));

const INVULN_STATUS_NAMES = new Set(JOB_KITS.flatMap((k) => k.invulns.flatMap((i) => i.statuses.map((s) => s.name.toLowerCase()))));

/** A buff name (PlayerEvent.activeBuffNames) that makes its holder invulnerable. */
export const isInvulnBuffName = (name: string): boolean => INVULN_STATUS_NAMES.has(name.toLowerCase());

const STANCE_KITS = JOB_KITS.flatMap((k) => (k.stance ? [k.stance] : []));
export const STANCE_STATUS_IDS: ReadonlySet<number> = new Set(STANCE_KITS.map((s) => s.statusId));
export const STANCE_ON_ACTION_IDS: ReadonlySet<number> = new Set(STANCE_KITS.map((s) => s.onActionId));
export const STANCE_OFF_ACTION_IDS: ReadonlySet<number> = new Set(STANCE_KITS.map((s) => s.offActionId));

// ── Mode and support ───────────────────────────────────────────────────

type KitPull = Pick<Pull, "reportStartedAt">;
type KitPlayer = Pick<PlayerInfo, "className" | "casts">;

/** Which mode a player's kit is in this pull; "unknown" when their casts don't show it. */
export function kitModeOf(pull: KitPull, player: KitPlayer): KitMode | "unknown" {
  if (!isEvercold(pull)) return "reborn";
  if (EVOLVED_ONLY.has(player.className)) return "evolved";
  return modeFromCasts(player.className, player.casts);
}

/** "Warrior (Evolved)"; the bare job before Evercold and when the mode isn't known. */
function kitLabel(pull: KitPull, player: KitPlayer): string {
  const mode = isEvercold(pull) ? kitModeOf(pull, player) : "unknown";
  return mode === "unknown" ? player.className : `${player.className} (${mode === "evolved" ? "Evolved" : "Reborn"})`;
}

// "7.05" < "7.1" < "8.0": FFXIV patch numbers order as decimals.
function covers(kit: JobKit, patch: string | undefined): boolean {
  if (patch === undefined) return kit.fromPatch === undefined;  // undated or before 7.0
  return (kit.fromPatch === undefined || Number(patch) >= Number(kit.fromPatch))
    && (kit.beforePatch === undefined || Number(patch) < Number(kit.beforePatch));
}

/** The player's kit, or undefined when the job, its mode or its data isn't known. */
export function kitOf(pull: Pull, player: KitPlayer): JobKit | undefined {
  const mode = kitModeOf(pull, player);
  if (mode === "unknown") return undefined;
  const patch = patchOf(pull);
  return JOB_KITS.find((k) => k.job === player.className && k.mode === mode && covers(k, patch));
}

/**
 * Why job advice in `area` is withheld from this player, or undefined when
 * the app has rules for their kit. FFXIV only: undefined for a WoW pull.
 */
export function unsupportedKit(pull: Pull, player: KitPlayer, area: KitArea): string | undefined {
  if (pull.game === "wow") return undefined;
  if (kitOf(pull, player)?.rules.includes(area)) return undefined;
  if (kitModeOf(pull, player) === "unknown") return `${player.className} is not supported here: their casts don't show whether they played Reborn or Evolved.`;
  return `${kitLabel(pull, player)} is not supported yet: there are no rules for it.`;
}

/** Names of players in any of `pulls` whose advice in `area` is withheld. */
export function unsupportedPlayers(pulls: Pull[], area: KitArea): Set<string> {
  return new Set(pulls.flatMap((pull) => pull.players.filter((p) => unsupportedKit(pull, p, area)).map((p) => p.name)));
}

/** One line for a dialog: which jobs in `pulls` get no advice, or undefined when all do. */
export function unsupportedNote(pulls: Pull[], area: KitArea): string | undefined {
  const jobs = [...new Set(pulls.flatMap((pull) => pull.players.filter((p) => unsupportedKit(pull, p, area)).map((p) => kitLabel(pull, p))))];
  return jobs.length ? `Not supported yet: ${jobs.join(", ")}. No job advice is given for them.` : undefined;
}
