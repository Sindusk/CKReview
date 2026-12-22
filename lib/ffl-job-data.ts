// lib/ffl-job-data.ts
//
// Maps every FFXIV job ID (as used by FFLogs) to its display name, role,
// and whether it is melee or ranged. Used by the RosterPanel to sort players
// into the correct column (Tank → Healer → Melee DPS → Ranged DPS), and
// (via the icon helper at the bottom, formerly ffl-job-icons.ts) to resolve
// the local icon path for a job.
//
// HOW TO EDIT:
//   - Each entry is a plain object — just change the values inline.
//   - `role` is one of: "Tank" | "Healer" | "DPS"
//   - `rangeType` is one of: "Melee" | "Ranged" | "Caster" ("Caster" is the
//     magical-ranged DPS category; healers stay plain "Ranged")
//   - FFLogs uses numeric job IDs that correspond to FFXIV's internal ClassJob IDs.
//   - Source: https://xivapi.com/ClassJob (for ID reference)
//
// New jobs added in future patches: add an entry with the new ID below, and
// a kit in lib/ffxiv-kit.ts once its rules exist (without one the job gets
// mechanic detection but no damage or mitigation advice).
//
// Bastion (tank) and Zephyr (physical ranged) arrive with Evercold,
// 2027-02-23. UNKNOWN until an Evercold log: FFLogs' subType spelling (the
// keys below assume the job's name, as for every one-word job) and the
// numeric ids (not in FF_JOB_BY_ID, never guess them). No abbreviation or
// icon either: getFFJobAbbr prints the full name and the icon is missing
// until scripts/download-class-spec-icons.mjs has one.
//
// NOTE: FFLogs reports the job on actor objects as a `subType` string (e.g. "WhiteMage")
// and as a numeric `gameID` in some contexts. The string-keyed lookup (FF_JOB_BY_NAME)
// is the primary path since FFLogs GraphQL returns subType as a PascalCase job name —
// this is the primary lookup used in lib/log-transforms.ts.

export type FFJobInfo = {
  name:      string;   // Display name, e.g. "White Mage"
  role:      "Tank" | "Healer" | "DPS";
  rangeType: "Melee" | "Ranged" | "Caster";
};

// ─── Lookup by FFLogs subType string (PascalCase) ────────────────────────────
//
// FFLogs actor.subType is a PascalCase job name string, e.g. "WhiteMage", "DarkKnight".
// This is the primary lookup used in log-transforms.ts.

export const FF_JOB_BY_NAME: Record<string, FFJobInfo> = {

  // ── Tanks ─────────────────────────────────────────────────────────────────
  Paladin:      { name: "Paladin",      role: "Tank",   rangeType: "Melee"  },
  Warrior:      { name: "Warrior",      role: "Tank",   rangeType: "Melee"  },
  DarkKnight:   { name: "Dark Knight",  role: "Tank",   rangeType: "Melee"  },
  Gunbreaker:   { name: "Gunbreaker",   role: "Tank",   rangeType: "Melee"  },
  Bastion:      { name: "Bastion",      role: "Tank",   rangeType: "Melee"  }, // Evercold; subType spelling assumed

  // ── Healers ───────────────────────────────────────────────────────────────
  WhiteMage:    { name: "White Mage",   role: "Healer", rangeType: "Ranged" },
  Scholar:      { name: "Scholar",      role: "Healer", rangeType: "Ranged" },
  Astrologian:  { name: "Astrologian",  role: "Healer", rangeType: "Ranged" },
  Sage:         { name: "Sage",         role: "Healer", rangeType: "Ranged" },

  // ── Melee DPS ─────────────────────────────────────────────────────────────
  Monk:         { name: "Monk",         role: "DPS",    rangeType: "Melee"  },
  Dragoon:      { name: "Dragoon",      role: "DPS",    rangeType: "Melee"  },
  Ninja:        { name: "Ninja",        role: "DPS",    rangeType: "Melee"  },
  Samurai:      { name: "Samurai",      role: "DPS",    rangeType: "Melee"  },
  Reaper:       { name: "Reaper",       role: "DPS",    rangeType: "Melee"  },
  Viper:        { name: "Viper",        role: "DPS",    rangeType: "Melee"  },

  // ── Physical Ranged DPS ───────────────────────────────────────────────────
  Bard:         { name: "Bard",         role: "DPS",    rangeType: "Ranged" },
  Machinist:    { name: "Machinist",    role: "DPS",    rangeType: "Ranged" },
  Dancer:       { name: "Dancer",       role: "DPS",    rangeType: "Ranged" },
  Zephyr:       { name: "Zephyr",       role: "DPS",    rangeType: "Ranged" }, // Evercold; subType spelling assumed

  // ── Magical Ranged DPS ────────────────────────────────────────────────────
  BlackMage:    { name: "Black Mage",   role: "DPS",    rangeType: "Caster" },
  Summoner:     { name: "Summoner",     role: "DPS",    rangeType: "Caster" },
  RedMage:      { name: "Red Mage",     role: "DPS",    rangeType: "Caster" },
  Pictomancer:  { name: "Pictomancer",  role: "DPS",    rangeType: "Caster" },
  BlueMage:     { name: "Blue Mage",    role: "DPS",    rangeType: "Caster" },

  // ── Legacy / base classes (FFLogs may report these for old content) ────────
  Gladiator:    { name: "Gladiator",    role: "Tank",   rangeType: "Melee"  },
  Marauder:     { name: "Marauder",     role: "Tank",   rangeType: "Melee"  },
  Conjurer:     { name: "Conjurer",     role: "Healer", rangeType: "Ranged" },
  Pugilist:     { name: "Pugilist",     role: "DPS",    rangeType: "Melee"  },
  Lancer:       { name: "Lancer",       role: "DPS",    rangeType: "Melee"  },
  Rogue:        { name: "Rogue",        role: "DPS",    rangeType: "Melee"  },
  Arcanist:     { name: "Arcanist",     role: "DPS",    rangeType: "Caster" },
  Thaumaturge:  { name: "Thaumaturge",  role: "DPS",    rangeType: "Caster" },
  Archer:       { name: "Archer",       role: "DPS",    rangeType: "Ranged" },
};

// ─── Three-letter abbreviations, keyed by display name ───────────────────────
//
// For compact text output (the refine-module tools' --jobs mode).

export const FF_JOB_ABBR: Record<string, string> = {
  "Paladin": "PLD", "Warrior": "WAR", "Dark Knight": "DRK", "Gunbreaker": "GNB",
  "White Mage": "WHM", "Scholar": "SCH", "Astrologian": "AST", "Sage": "SGE",
  "Monk": "MNK", "Dragoon": "DRG", "Ninja": "NIN", "Samurai": "SAM", "Reaper": "RPR", "Viper": "VPR",
  "Bard": "BRD", "Machinist": "MCH", "Dancer": "DNC",
  "Black Mage": "BLM", "Summoner": "SMN", "Red Mage": "RDM", "Pictomancer": "PCT", "Blue Mage": "BLU",
  "Gladiator": "GLA", "Marauder": "MRD", "Conjurer": "CNJ", "Pugilist": "PGL", "Lancer": "LNC",
  "Rogue": "ROG", "Arcanist": "ACN", "Thaumaturge": "THM", "Archer": "ARC",
};

/** "Dark Knight" -> "DRK"; unknown names come back with spaces removed. */
export function getFFJobAbbr(displayName: string): string {
  return FF_JOB_ABBR[displayName] ?? displayName.replace(/\s+/g, "");
}

// ─── Lookup by FFLogs numeric gameID ─────────────────────────────────────────
//
// FFLogs may also expose a numeric job/class ID on some event or actor fields.
// These correspond to FFXIV's internal ClassJob sheet IDs.
// Add additional IDs here as they are discovered from API responses.

export const FF_JOB_BY_ID: Record<number, FFJobInfo> = {
  // Tanks
  19: { name: "Paladin",      role: "Tank",   rangeType: "Melee"  },
  21: { name: "Warrior",      role: "Tank",   rangeType: "Melee"  },
  32: { name: "Dark Knight",  role: "Tank",   rangeType: "Melee"  },
  37: { name: "Gunbreaker",   role: "Tank",   rangeType: "Melee"  },

  // Healers
  24: { name: "White Mage",   role: "Healer", rangeType: "Ranged" },
  28: { name: "Scholar",      role: "Healer", rangeType: "Ranged" },
  33: { name: "Astrologian",  role: "Healer", rangeType: "Ranged" },
  40: { name: "Sage",         role: "Healer", rangeType: "Ranged" },

  // Melee DPS
  20: { name: "Monk",         role: "DPS",    rangeType: "Melee"  },
  22: { name: "Dragoon",      role: "DPS",    rangeType: "Melee"  },
  30: { name: "Ninja",        role: "DPS",    rangeType: "Melee"  },
  34: { name: "Samurai",      role: "DPS",    rangeType: "Melee"  },
  39: { name: "Reaper",       role: "DPS",    rangeType: "Melee"  },
  41: { name: "Viper",        role: "DPS",    rangeType: "Melee"  },

  // Physical Ranged DPS
  23: { name: "Bard",         role: "DPS",    rangeType: "Ranged" },
  31: { name: "Machinist",    role: "DPS",    rangeType: "Ranged" },
  38: { name: "Dancer",       role: "DPS",    rangeType: "Ranged" },

  // Magical Ranged DPS
  25: { name: "Black Mage",   role: "DPS",    rangeType: "Caster" },
  27: { name: "Summoner",     role: "DPS",    rangeType: "Caster" },
  35: { name: "Red Mage",     role: "DPS",    rangeType: "Caster" },
  42: { name: "Pictomancer",  role: "DPS",    rangeType: "Caster" },
  36: { name: "Blue Mage",    role: "DPS",    rangeType: "Caster" },

  // Base classes
  1:  { name: "Gladiator",    role: "Tank",   rangeType: "Melee"  },
  3:  { name: "Marauder",     role: "Tank",   rangeType: "Melee"  },
  6:  { name: "Conjurer",     role: "Healer", rangeType: "Ranged" },
  2:  { name: "Pugilist",     role: "DPS",    rangeType: "Melee"  },
  4:  { name: "Lancer",       role: "DPS",    rangeType: "Melee"  },
  29: { name: "Rogue",        role: "DPS",    rangeType: "Melee"  },
  26: { name: "Arcanist",     role: "DPS",    rangeType: "Caster" },
  7:  { name: "Thaumaturge",  role: "DPS",    rangeType: "Caster" },
  5:  { name: "Archer",       role: "DPS",    rangeType: "Ranged" },
};

// ─── Public helpers ───────────────────────────────────────────────────────────

/**
 * Returns job info for a given FFLogs subType string (PascalCase).
 * Falls back gracefully if the job is unrecognised.
 */
export function getFFJobByName(subType: string): FFJobInfo {
  return FF_JOB_BY_NAME[subType] ?? {
    name:      subType || "Unknown",
    role:      "DPS",
    rangeType: "Melee",
  };
}

/** Is this a tank? Takes a display name ("Dark Knight") or a subType. */
export function isFFTankJob(job: string): boolean {
  return getFFJobByName(job.replace(/\s+/g, "")).role === "Tank";
}

/**
 * Returns job info for a given numeric FFXIV ClassJob ID.
 * Falls back gracefully if the ID is unrecognised.
 */
export function getFFJobById(gameId: number): FFJobInfo {
  return FF_JOB_BY_ID[gameId] ?? {
    name:      `Unknown Job (${gameId})`,
    role:      "DPS",
    rangeType: "Melee",
  };
}

// ── Roster sort priorities ──────────────────────────────────────────────────
//
// Within each role group, players are further ordered by this priority.
// Tanks/healers use an explicit per-job order; DPS uses a 3-way category
// (Melee → Physical Ranged → Caster) rather than per-job ordering, since no
// specific job order was requested within a DPS category — jobs within the
// same category simply keep their relative (stable-sort) order.
//
// Jobs not listed in a role's priority array (legacy/base classes like
// Gladiator/Conjurer, and Bastion until the user places it) fall back to the
// end of that array.
const FF_TANK_PRIORITY = ["Paladin", "Warrior", "Gunbreaker", "DarkKnight"];
const FF_HEALER_PRIORITY = ["WhiteMage", "Astrologian", "Sage", "Scholar"];

const FF_DPS_CATEGORY: Record<string, number> = {
  // Melee (0)
  Monk: 0, Dragoon: 0, Ninja: 0, Samurai: 0, Reaper: 0, Viper: 0,
  Pugilist: 0, Lancer: 0, Rogue: 0,
  // Physical Ranged (1)
  Bard: 1, Machinist: 1, Dancer: 1, Zephyr: 1, Archer: 1,
  // Caster / Magical Ranged (2)
  BlackMage: 2, Summoner: 2, RedMage: 2, Pictomancer: 2, BlueMage: 2,
  Arcanist: 2, Thaumaturge: 2,
};

function priorityIndex(list: string[], subType: string): number {
  const idx = list.indexOf(subType);
  return idx === -1 ? list.length : idx;
}

/**
 * Returns the roster sort priority for a given FFLogs subType string:
 *   Tank (0) → Healer (1) → DPS (2) as the primary grouping, then
 *   FF_TANK_PRIORITY / FF_HEALER_PRIORITY / FF_DPS_CATEGORY as a secondary
 *   tiebreaker within each group. Encoded as roleOrder * 100 + priority so
 *   existing `.sort((a, b) => getFFRosterSortOrder(a) - getFFRosterSortOrder(b))`
 *   call sites need no changes.
 */
export function getFFRosterSortOrder(subType: string): number {
  const info = getFFJobByName(subType);

  if (info.role === "Tank")   return 0 * 100 + priorityIndex(FF_TANK_PRIORITY, subType);
  if (info.role === "Healer") return 1 * 100 + priorityIndex(FF_HEALER_PRIORITY, subType);
  return 2 * 100 + (FF_DPS_CATEGORY[subType] ?? 3);
}

// ─── Icons (formerly lib/ffl-job-icons.ts) ──────────────────────────────────
//
// Local path lookups for FFXIV job icons downloaded by
// scripts/download-class-spec-icons.mjs into public/icons/ffxiv/jobs/.
//
// Run the downloader first:
//   node scripts/download-class-spec-icons.mjs
//
// FFXIV has no separate "class" icon from "job" the way WoW does — see the
// comment in lib/player-display.ts — so this is the only icon lookup needed
// on the FFXIV side.

/**
 * Returns the local icon path for an FFXIV job. Downloaded filenames are
 * keyed by the raw PascalCase job name from FF_JOB_BY_NAME ("DarkKnight",
 * "WhiteMage" — see above), but PlayerInfo.className stores the spaced
 * display name instead ("Dark Knight", "White Mage" — see this file's
 * `name` field). Stripping whitespace reconstructs the exact PascalCase key
 * since removing the single space in a two-word job name is the only
 * difference between the two forms.
 */
export function getFFJobIcon(jobName: string): string {
  const key = jobName.replace(/\s+/g, "");
  return `/icons/ffxiv/jobs/${key}.png`;
}
