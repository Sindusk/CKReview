// lib/damage/ffxiv/buff-stream.ts
//
// Which player statuses the friendly Buffs stream fetches
// (FIGHT_EVENTS_QUERY's playerBuffs alias in lib/ffl-client.ts). The
// damage-done `buffs` snapshot lists damage modifiers only, never procs,
// so proc, job-buff and buff-window checks need apply/remove events
// (docs/archive/damage-analysis-plan.md, "Data check findings").
//
// The list is every xivanalysis player status (lib/damage/ffxiv/xiva-data.ts)
// except mitigation and shields (the damage-taken snapshot already answers
// those, and shields are the bulk of the unfiltered stream), Well Fed
// (fight-long) and enemy statuses. Filtering on the server keeps the
// per-fight cost down: unfiltered, the stream is ~11 events/s.
//
// From Evercold on, that list would silently leave out every new status, and
// a log imported before someone adds them would have to be fetched again. So
// those logs fetch everything except the statuses known to be mitigation,
// shields or Well Fed.

import { XIVA_STATUSES } from "./xiva-data";
import { FFXIV_STATUS_INDEX } from "../../mitigation/ffxiv-catalog";
import { isEvercold } from "./patches";

const WELL_FED = 1000048;

const PLAYER_BUFF_STATUS_IDS: number[] = [...new Set(
  Object.values(XIVA_STATUSES)
    .filter((s) => s.job !== "ENEMY")
    .map((s) => s.id)
    .filter((id) => id !== WELL_FED && !FFXIV_STATUS_INDEX.has(id)),
)].sort((a, b) => a - b);

const LISTED = new Set(PLAYER_BUFF_STATUS_IDS);
const EXCLUDED = new Set([WELL_FED, ...FFXIV_STATUS_INDEX.keys()]);

/** The stream's filterExpression for a report that started at `reportStartedAt` (epoch ms). */
export const playerBuffFilter = (reportStartedAt: number | undefined): string =>
  isEvercold({ reportStartedAt })
    ? `ability.id not in (${[...EXCLUDED].sort((a, b) => a - b).join(",")})`
    : `ability.id in (${PLAYER_BUFF_STATUS_IDS.join(",")})`;

/** The same rule for one status id (local ACT logs). */
export const isStreamedPlayerBuff = (statusId: number, reportStartedAt: number | undefined): boolean =>
  isEvercold({ reportStartedAt }) ? !EXCLUDED.has(statusId) : LISTED.has(statusId);
