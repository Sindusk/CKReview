// lib/pull-timeline.ts
//
// A pull's deaths and errors as points on a timeline, for the replay's
// scrubber (components/ReplayControls.tsx): what each one says, how close
// ones merge, and how far before one a jump lands.

import type { Pull } from "@/types/Pull";
import type { SeverityKind } from "@/components/SeverityIcon";
import { getPullRaidCutoff } from "@/lib/report-data";

/** Jumping to a death or finding lands this long before it, so the mistake
 *  itself plays (user, 2026-12-27). Pull Review's cards use it too. */
export const EVENT_LEAD_MS = 5000;

/** Events this close together are one stop for the previous/next buttons. */
const SAME_MOMENT_MS = 1000;

export type TimelineEvent = {
  ms:      number;
  kind:    SeverityKind;
  text:    string;
  /** A Major/Minor after the wipe cutoff, which the pull list doesn't count. */
  dimmed?: boolean;
};

export function buildTimelineEvents(pull: Pull): TimelineEvent[] {
  const cutoff = getPullRaidCutoff(pull);
  return [
    ...pull.deathEvents.map((d): TimelineEvent => ({ ms: d.timestamp, kind: "Death", text: `${d.player} died: ${d.cause}` })),
    ...pull.errors.map((e): TimelineEvent => ({
      ms:     e.timestamp,
      kind:   e.severity,
      text:   `${e.player ?? "Raid"}: ${e.name}`,
      dimmed: cutoff !== null && e.severity !== "Raid" && e.timestamp > cutoff,
    })),
  ].sort((a, b) => a.ms - b.ms);
}

/** Merges events less than `gapMs` after their group's first one. */
export function groupEvents(events: TimelineEvent[], gapMs: number = SAME_MOMENT_MS): TimelineEvent[][] {
  const groups: TimelineEvent[][] = [];
  for (const e of events) {
    const last = groups[groups.length - 1];
    if (last && e.ms - last[0].ms < gapMs) last.push(e); else groups.push([e]);
  }
  return groups;
}

const RANK: SeverityKind[] = ["Raid", "Death", "Major", "Minor"];

/** The event that stands for its group: a counted one first, then the most severe. */
export function leadEvent(group: TimelineEvent[]): TimelineEvent {
  return [...group].sort((a, b) => Number(!!a.dimmed) - Number(!!b.dimmed) || RANK.indexOf(a.kind) - RANK.indexOf(b.kind))[0];
}
