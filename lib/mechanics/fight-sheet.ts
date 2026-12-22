// lib/mechanics/fight-sheet.ts
//
// The per-fight sheet /refine-module works from: who is meant to do what,
// what ends a pull, and signals seen once but not coded. One file per fight,
// `<game>/<area>/sheet.ts`, exporting `SHEET: FightSheet`. The tools read it
// (refine.js prepare); detection may import its priorities. Asked once, before a
// boss's first refine, instead of learned one wrong call at a time
// (docs/refine-process-plan.md, Phase 2).
//
// Players are SLOTS, never jobs or names: a player may change job or mode
// (Evercold), and this repo is public. Map slots to players per pull with
// ffxiv/roles.ts or the module's own learned order.
//
// `status`: "confirmed" only when the user said it (cite the date in
// `source`); anything read from logs or guides is "draft" until they do.

export type Slot = "MT" | "OT" | "H1" | "H2" | "M1" | "M2" | "R1" | "R2";
export type SheetStatus = "confirmed" | "draft";

export type SheetPriority = {
  mechanic: string;
  module: string;              // path under lib/mechanics, no .ts
  /** Reports whose raid plays it this way; omit when every group does. */
  reports?: string[];
  order?: Slot[];
  rule: string;                // the assignment or flex rule, one or two sentences
  source: string;
  status: SheetStatus;
};

export type WipeCondition = {
  mechanic: string;
  module: string;
  phase?: string;
  endsPull: string;            // the death or miss after which no clear is possible
  recoverable?: string;        // when the same failure is survivable
  ruleIds?: string[];          // cutoff rules that encode it today; none = not built
  source: string;
  status: SheetStatus;
};

/** A signal seen in too few pulls to code. Retest it on every new report. */
export type WaitingSignal = {
  mechanic: string;
  module: string;
  signal: string;
  values: string;              // measured clean and failure values
  seen: { report: string; pull: number; at: string }[]; // at: MM:SS
  probe?: string;              // command that measures it, with <code> for the report
};

export type FightSheet = {
  fight: string;               // the log's fight name
  priorities: SheetPriority[];
  wipeConditions: WipeCondition[];
  waitingSignals: WaitingSignal[];
};
