// lib/damage/ffxiv/patches.ts
//
// Which FFXIV patch a log was played on, from the report's start time
// (Pull.reportStartedAt). Job rules change between patches, and a check
// that encodes one (what a burst window should hold) has to follow the
// log's patch, not today's. Checks valued from the log's own damage (GCD
// gaps, tincture placement, AoE against the single-target average) carry
// across patches without this (docs/dps-analysis.md).
//
// Global release dates, from xivanalysis src/data/PATCHES/patches.ts
// (GameEdition.GLOBAL). Korean and Chinese servers ran some patches later;
// logs from them would read as a later patch than they were played on.
// Evercold's date is the announced one, not xivanalysis's. No job rules exist
// for it yet: lib/ffxiv-kit.ts withholds job advice from that date on.
//
//   Copyright (c) 2018 Saxon Landers & contributors
//   MIT License; full text in THIRD_PARTY_NOTICES.md.

import type { Pull } from "@/types/Pull";
import { ACTION_LEVELS } from "./action-levels";

const PATCHES: [patch: string, startsSec: number][] = [
  ["7.0", 1719565200],  // 28/06/24
  ["7.01", 1721113200], // 16/07/24
  ["7.05", 1722333600], // 30/07/24
  ["7.1", 1731398400],  // 12/11/24
  ["7.2", 1742889600],  // 25/03/25
  ["7.3", 1754380800],  // 05/08/25
  ["7.4", 1765872000],  // 16/12/25
  ["7.5", 1777363200],  // 28/04/26
  // Evercold's early access, 19/02/27 (launch is 23/02/27;
  // na.finalfantasyxiv.com/evercold). The patch is live from early access,
  // which is what 7.0's row holds too. The hour isn't published: 00:00 UTC.
  ["8.0", 1802995200],
];

/** The first Evercold patch: jobs have a Reborn and an Evolved mode from here (lib/ffxiv-kit.ts). */
export const EVERCOLD_PATCH = "8.0";
const EVERCOLD_START_MS = PATCHES.find(([patch]) => patch === EVERCOLD_PATCH)![1] * 1000;

/** The log started on or after Evercold's early access. A pull with no date counts as before it. */
export function isEvercold(pull: Pick<Pull, "reportStartedAt">): boolean {
  return (pull.reportStartedAt ?? 0) >= EVERCOLD_START_MS;
}

// Older ultimates sync players below the cap: skills learned above it
// can't be pressed there (Black Mage's Amplifier, level 86, in TEA).
const SYNC_LEVELS: Record<string, number> = {
  "The Unending Coil of Bahamut": 70,
  "The Weapon's Refrain": 70,
  "The Epic of Alexander": 80,
  "Dragonsong's Reprise": 90,
  "The Omega Protocol": 90,
  // Endwalker savage and extreme fights (FFLogs fight names), played synced
  // (pQN92wtfWMqCR3zj: a solo Hephaistos kill, base substats 400, the
  // level-90 value). Only Hephaistos is checked against a log so far.
  ...Object.fromEntries([
    "Erichthonios", "Hippokampos", "Phoinix", "Hesperos", "Hesperos II",
    "Proto-Carbuncle", "Hegemone", "Agdistis", "Hephaistos", "Hephaistos II",
    "Kokytos", "Pandæmonium", "Themis", "Athena", "Pallas Athena",
    "Zodiark", "Hydaelyn", "Endsinger", "Barbariccia", "Rubicante", "Golbez", "Zeromus",
  ].map((n) => [n, 90])),
};

/** The level the rule tables, the skill data and the stat formulas are for. */
export const RULES_LEVEL = 100;
const EVERCOLD_CAP = 110;

// Dawntrail's 8-player fights (FFLogs fight names): at the cap until
// Evercold raises it, synced to 100 in logs from then on.
const LEVEL_100_FIGHTS = new Set([
  "Futures Rewritten", "Dancing Mad",
  "Black Cat", "Honey B. Lovely", "Brute Bomber", "Wicked Thunder",
  "Dancing Green", "Sugar Riot", "Brute Abombinator", "Brute Bombinator", "Howling Blade",
  "Vamp Fatale", "Red Hot and Deep Blue", "Red Hot / Deep Blue", "The Tyrant", "Lindwurm", "Lindwurm II",
  "Valigarmanda", "Zoraal Ja", "Queen Eternal", "Zelenia", "Necron", "Doomtrain", "Enuo",
]);

/**
 * The level the encounter syncs to, or undefined at the cap of the log's
 * day. A pull where anyone pressed an action learned above that level was
 * played unsynced (old content can be): judged at the cap. ACTION_LEVELS
 * has nothing above 100 yet, so an unsynced level-100 fight isn't noticed.
 */
export function levelOf(pull: Pull): number | undefined {
  const level = SYNC_LEVELS[pull.name] ?? (isEvercold(pull) && LEVEL_100_FIGHTS.has(pull.name) ? 100 : undefined);
  if (level === undefined) return undefined;
  const above = pull.players.some((p) => p.casts.some((c) => (ACTION_LEVELS[c.abilityId] ?? 0) > level));
  return above ? undefined : level;
}

/** The pull was played at RULES_LEVEL, where the level-100 stat formulas hold. */
export function atRulesLevel(pull: Pull): boolean {
  return (levelOf(pull) ?? (isEvercold(pull) ? EVERCOLD_CAP : RULES_LEVEL)) === RULES_LEVEL;
}

/** The patch live when the log started, or undefined when the date isn't known. */
export function patchOf(pull: Pull): string | undefined {
  const t = pull.reportStartedAt;
  if (!t) return undefined;
  let out: string | undefined;
  for (const [patch, starts] of PATCHES) if (t >= starts * 1000) out = patch;
  return out;
}
