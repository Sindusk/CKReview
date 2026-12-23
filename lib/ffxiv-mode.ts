// lib/ffxiv-mode.ts
//
// Reborn or Evolved, from what a player pressed. Evercold gives each of the
// 21 jobs from before it two kits with different actions, and how FFLogs
// marks the kit isn't known. The casts tell them apart:
//   - a classic GCD of the job (lib/damage/ffxiv/xiva-data.ts) → Reborn
//   - an action of the job's Evolved kit (EVOLVED_IDS) → Evolved
//   - neither, or both → "unknown". Both can't happen in one pull (the mode
//     is only changed out of combat), so it would mean an id below is wrong.
//
// Over the 1,173 pulls on disk (2026-12-23, all from before Evercold) 9,262
// players read as Reborn, none as Evolved, and 26 as unknown, each with at
// most 4 casts and no GCD of their job among them.
//
// UNPROVEN until an 8.0 log: that logs carry the ids the benchmark has, and
// that no Evolved kit keeps a classic GCD. If one does, its players read as
// "unknown", never as Reborn, as long as they also press a listed action.
// Reborn's own new 8.0 skills may get ids in the same range as the Evolved
// ones, so there is no numeric cutoff, only listed ids.
//
// EVOLVED_IDS comes from the five benchmark reports in sampledata/datamining/
// (2026-12-23). Of the ids each lists for a job, dropped:
//   - ids today's game already names (checked against XIVAPI, 7.58) or that
//     lib/damage/ffxiv/xiva-data.ts has (Red Mage's 45960-45962);
//   - ids listed for more than one job (role and shared skills: which mode
//     has them isn't known);
//   - 52883-52930, the benchmark scene's own actions.
// Only White Mage, Warrior, Paladin, Scholar, Dragoon, Ninja, Bard and Black
// Mage have full skill lists there; the other jobs' come from the rules that
// swap one button for another, so they are incomplete. Replace the table
// with the official action lists when they are out.
//
// Not a source of raises: a classic raise doesn't count as Reborn, because
// no report found an Evolved one.
//
// Who uses it: kitModeOf in lib/ffxiv-kit.ts.
// Self-check: node scripts/check-ffxiv-kit.js

import { XIVA_ACTIONS } from "./damage/ffxiv/xiva-data";
import { FF_JOB_ABBR } from "./ffl-job-data";

const EVOLVED_IDS: Record<string, string> = {
  "Paladin":      "43481-43509 46450-46455 47589-47591 49509 50764-50766",
  "Warrior":      "45309-45331 49493 50671 52206 52317",
  "Dark Knight":  "47964 47969 47971-47972 47975-47979 47981 47984",
  "Gunbreaker":   "48006-48007 48010 48013-48018 48027 51237",
  "White Mage":   "45131-45164 50437-50440 50456 50735-50736 52205",
  "Scholar":      "47259-47295 50457",
  "Astrologian":  "48049 48054 48059-48063 48065 48070-48071 48073-48076 48083-48084",
  "Sage":         "48521 48528-48529 48538 48541 48543 48548 48550 49103",
  "Monk":         "48972-48974 48985-48987 48989-49001 49005 49014",
  "Dragoon":      "43510 45218-45227 45229-45250 50564 51238-51239",
  "Ninja":        "47330-47358 47360-47365 49896-49899 50640-50643 50733-50734",
  "Samurai":      "50861-50863 50865-50869 50875-50876 50878-50880 50883-50889 50891",
  "Reaper":       "50896 50898-50905 50911 50913-50916 50918-50919 50921 52201-52204 53813 53815",
  "Viper":        "52993-53000 53003-53005 53007-53014 53018-53027",
  "Bard":         "45251-45259 45261-45285 50646 50663",
  "Machinist":    "49015-49017 49020-49025 49031 49034 49039-49041 49045-49046 49049",
  "Dancer":       "54149-54156 54158 54160 54162-54167 54174 54176 54179 54182-54189 54399",
  "Black Mage":   "47399-47400 47403-47405 47407 47409-47432 50495-50500 50669 52207",
  "Summoner":     "52637-52638 52641 52645-52650 52658-52662 52664-52665 52667-52668 52672-52674 52676-52679",
  "Red Mage":     "53845 53850-53854 53856-53857 53860-53861 53865-53866 53871-53872 53874-53875",
  "Pictomancer":  "54090-54092 54108-54110 54114 54117-54119 54135-54137",
};

const RAISE_IDS = new Set([125, 173, 3603, 24287, 7523]);

function expand(ranges: string): number[] {
  return ranges.split(" ").flatMap((r) => {
    const [from, to = from] = r.split("-").map(Number);
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
  });
}

type ModeIds = { reborn: ReadonlySet<number>; evolved: ReadonlySet<number> };

/** The ids that decide each two-mode job, by display name. */
export const MODE_IDS: ReadonlyMap<string, ModeIds> = new Map(Object.entries(EVOLVED_IDS).map(([job, ranges]) => [job, {
  reborn: new Set(Object.values(XIVA_ACTIONS)
    .filter((a) => a.onGcd && a.job === FF_JOB_ABBR[job] && !RAISE_IDS.has(a.id)).map((a) => a.id)),
  evolved: new Set(expand(ranges)),
}]));

/** Which mode a job's casts in one pull are from. */
export function modeFromCasts(job: string, casts: readonly { abilityId: number }[]): "reborn" | "evolved" | "unknown" {
  const ids = MODE_IDS.get(job);
  if (!ids) return "unknown";
  const reborn = casts.some((c) => ids.reborn.has(c.abilityId));
  const evolved = casts.some((c) => ids.evolved.has(c.abilityId));
  return reborn === evolved ? "unknown" : reborn ? "reborn" : "evolved";
}
