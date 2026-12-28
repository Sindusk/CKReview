"use client";

import { useCallback, useEffect, useState } from "react";

/** The replay's View menu and speed, kept in the browser across pulls and
 *  reloads. The waymark choice has its own key (ReplayPanel.tsx). */
export type ReplayPrefs = {
  aoes:      boolean;
  map:       boolean;
  statuses:  boolean;
  rings:     boolean;
  grid:      boolean;
  helpers:   boolean;
  iconScale: number;
  speed:     number;
};

export const REPLAY_SPEEDS = [0.5, 1, 2, 4];

const KEY = "ckreview.replay.view";
const DEFAULTS: ReplayPrefs = {
  aoes: true, map: true, statuses: true, rings: false, grid: false, helpers: false, iconScale: 1, speed: 1,
};

/** Saved values that still make sense; anything else keeps its default. */
function parse(raw: string | null): ReplayPrefs {
  const prefs = { ...DEFAULTS };
  const saved = JSON.parse(raw ?? "null") as Partial<ReplayPrefs> | null;
  if (!saved || typeof saved !== "object") return prefs;
  for (const k of ["aoes", "map", "statuses", "rings", "grid", "helpers"] as const) {
    if (typeof saved[k] === "boolean") prefs[k] = saved[k];
  }
  if (typeof saved.iconScale === "number" && saved.iconScale >= 0.5 && saved.iconScale <= 2) prefs.iconScale = saved.iconScale;
  if (REPLAY_SPEEDS.includes(saved.speed as number)) prefs.speed = saved.speed as number;
  return prefs;
}

export function useReplayPrefs(): [ReplayPrefs, (change: Partial<ReplayPrefs>) => void] {
  const [prefs, setPrefs] = useState(DEFAULTS);
  // Read after mount: the server render has no localStorage.
  useEffect(() => {
    try { setPrefs(parse(localStorage.getItem(KEY))); } catch { /* blocked or broken storage */ }
  }, []);
  const change = useCallback((c: Partial<ReplayPrefs>) => {
    setPrefs((p) => {
      const next = { ...p, ...c };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* blocked storage */ }
      return next;
    });
  }, []);
  return [prefs, change];
}
