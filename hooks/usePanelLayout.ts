"use client";

// hooks/usePanelLayout.ts
//
// The review screen's resizable layout (components/ui/ResizeHandle.tsx):
// the three columns' shares of the width and the roster panel's height.
// Kept per browser in localStorage, a convenience only: it falls back to
// the defaults when storage is empty, blocked or holds something odd.

import { useCallback, useEffect, useState } from "react";

const KEY = "ck-panel-layout-v1";
export const DEFAULT_COLS: [number, number, number] = [25, 50, 25];  // % of the columns' width
// Just enough for the overview: five rows for WoW, four taller ones for
// FFXIV. Anything spare goes to Pull Review below.
const DEFAULT_ROSTER_H = { wow: 300, ffxiv: 272 };
// The old default for both games. Every visit saved it, so a stored 300
// means "never resized", not a choice.
const LEGACY_ROSTER_H = 300;
const MIN_COL = 14;
const MIN_ROSTER_H = 120;

/** rosterH is null until the user drags the handle. */
type Layout = { cols: [number, number, number]; rosterH: number | null };

function load(): Layout | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const cols = raw?.cols;
    if (!Array.isArray(cols) || cols.length !== 3 || !cols.every((c) => typeof c === "number" && c >= MIN_COL)) return null;
    const rosterH = typeof raw.rosterH === "number" && raw.rosterH >= MIN_ROSTER_H && raw.rosterH !== LEGACY_ROSTER_H ? raw.rosterH : null;
    return { cols: cols as [number, number, number], rosterH };
  } catch {
    return null;
  }
}

export function usePanelLayout(game: "wow" | "ffxiv") {
  const defaultRosterH = DEFAULT_ROSTER_H[game];
  const [layout, setLayout] = useState<Layout>({ cols: DEFAULT_COLS, rosterH: null });

  // Read on the client only, after mount, so the server render matches.
  useEffect(() => {
    const saved = load();
    if (saved) setLayout(saved);
  }, []);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(layout)); } catch { /* storage blocked: keep it for this visit */ }
  }, [layout]);

  /** Moves the border after column `i` (0 or 1) by `deltaPct` of the columns' width. */
  const moveColumnBorder = useCallback((i: 0 | 1, deltaPct: number) => {
    setLayout((l) => {
      const cols = [...l.cols] as [number, number, number];
      const d = Math.max(MIN_COL - cols[i], Math.min(cols[i + 1] - MIN_COL, deltaPct));
      cols[i] += d;
      cols[i + 1] -= d;
      return { ...l, cols };
    });
  }, []);

  /** Grows the roster panel by `deltaPx`, up to `maxPx`. */
  const moveRosterBorder = useCallback((deltaPx: number, maxPx: number) => {
    setLayout((l) => ({ ...l, rosterH: Math.max(MIN_ROSTER_H, Math.min(maxPx, (l.rosterH ?? defaultRosterH) + deltaPx)) }));
  }, [defaultRosterH]);

  const resetColumns = useCallback(() => setLayout((l) => ({ ...l, cols: DEFAULT_COLS })), []);
  const resetRoster = useCallback(() => setLayout((l) => ({ ...l, rosterH: null })), []);

  return { cols: layout.cols, rosterH: layout.rosterH ?? defaultRosterH,moveColumnBorder, moveRosterBorder, resetColumns, resetRoster };
}
