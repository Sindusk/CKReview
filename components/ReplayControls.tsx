"use client";

// components/ReplayControls.tsx
//
// The replay's control bar (user, 2026-12-27): a full-width timeline with
// the pull's phases, deaths and errors on it, and a row of transport
// buttons under it. ReplayPanel owns the clock and passes its View menu as
// `children`.
//
// Keys, while no field or dialog has focus: Space plays and pauses,
// Left/Right move 5s (1s with Shift), "," and "." step through events.
// "[" and "]" stay the page's previous/next pull.

import "./replay.css";
import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Pull } from "@/types/Pull";
import { buildTimelineEvents, EVENT_LEAD_MS, groupEvents, leadEvent, type TimelineEvent } from "@/lib/pull-timeline";
import { REPLAY_SPEEDS } from "@/hooks/useReplayPrefs";
import { SEVERITY_COLOR, SeverityIcon } from "./SeverityIcon";

const STEP_MS = 5000;
const FINE_STEP_MS = 1000;
const MARKER_PX = 20;     // markers closer than this merge into one with a count
const TIP_LINES = 8;

function formatMs(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

type Phase = { key: number; name: string; startMs: number; endMs: number };

type Props = {
  pull:          Pull;
  timeMs:        number;
  durationMs:    number;
  playing:       boolean;
  onTogglePlay:  () => void;
  onSeek:        (ms: number) => void;
  speed:         number;
  onSpeed:       (speed: number) => void;
  children?:     ReactNode;   // the View menu
};

export default function ReplayControls({ pull, timeMs, durationMs, playing, onTogglePlay, onSeek, speed, onSpeed, children }: Props) {
  const events = useMemo(() => buildTimelineEvents(pull), [pull]);
  // Previous/next skip minors, as Pull Review's Review tab does (a WoW kill
  // can have dozens), unless the pull has nothing else.
  const stops = useMemo(() => {
    const main = events.filter((e) => e.kind !== "Minor");
    return groupEvents(main.length ? main : events);
  }, [events]);
  const phases = useMemo((): Phase[] => (pull.phaseSegments ?? []).map((s, i) => ({
    key: i, startMs: s.startMs, endMs: s.endMs,
    name: pull.encounterPhases?.find((p) => p.id === s.phase)?.name ?? `Phase ${s.phase}`,
  })), [pull]);

  // The events last jumped to, named beside the clock while the time is near
  // them (Pull Review can seek too, without going through here).
  const [jumped, setTarget] = useState<TimelineEvent[] | null>(null);
  const target = jumped && Math.abs(timeMs - jumped[0].ms) <= EVENT_LEAD_MS + 50 ? jumped : null;
  const jumpTo = (group: TimelineEvent[]) => {
    setTarget(group);
    onSeek(group[0].ms - EVENT_LEAD_MS);
  };
  const seek = (ms: number) => { setTarget(null); onSeek(ms); };

  const stepEvent = (dir: -1 | 1) => {
    // During a jump's lead-in the event it went to is the current one, so
    // pressing again moves on instead of finding the same event. A time at
    // an event's lead-in start counts too: a Pull Review card went there.
    const current = target && timeMs <= target[0].ms
      ? stops.findIndex((g) => g.includes(target[0]))
      : stops.findIndex((g) => Math.abs(g[0].ms - EVENT_LEAD_MS - timeMs) <= 1000);
    let next: number;
    if (current >= 0) next = current + dir;
    else if (dir > 0) next = stops.findIndex((g) => g[0].ms > timeMs);
    else next = stops.filter((g) => g[0].ms <= timeMs).length - 1;
    if (stops[next]) jumpTo(stops[next]);
  };

  const keysRef = useRef<(e: KeyboardEvent) => boolean>(() => false);
  keysRef.current = (e) => {
    const step = e.shiftKey ? FINE_STEP_MS : STEP_MS;
    switch (e.key) {
      case " ":          if (!e.repeat) onTogglePlay(); return true;
      case "ArrowLeft":  seek(timeMs - step); return true;
      case "ArrowRight": seek(timeMs + step); return true;
      case ",":          stepEvent(-1); return true;
      case ".":          stepEvent(1); return true;
      default:           return false;
    }
  };
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [contenteditable='true'], [role='menu'], [role='separator']")) return;
      // Space on a focused button or link is that control's own.
      if (e.key === " " && el?.closest("button, a, [role='button']")) return;
      if (document.querySelector("[role='dialog']")) return;
      if (keysRef.current(e)) e.preventDefault();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // A mouse click leaves focus on the control, where Space would press it
  // again instead of playing. Keyboard users keep their focus.
  const byPointer = useRef(false);
  const dropFocus = () => {
    if (byPointer.current && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };

  const noEvents = stops.length === 0;
  return (
    <div className="ck-replay-bar"
      onPointerDown={() => { byPointer.current = true; }}
      onKeyDown={() => { byPointer.current = false; }}
      onClick={(e) => { if ((e.target as HTMLElement).closest("button, input[type='checkbox']")) dropFocus(); }}>
      <Timeline events={events} phases={phases} timeMs={timeMs} durationMs={durationMs} onSeek={seek} onJump={jumpTo} />
      <div className="ck-replay-transport">
        <div className="ck-replay-buttons">
          <IconButton label="Previous event" hint="," onClick={() => stepEvent(-1)} disabled={noEvents}><path d="M6 5v14M19 5.5v13L9.5 12z" /></IconButton>
          <IconButton label="Back 5 seconds" hint="Left arrow; Shift for 1s" onClick={() => seek(timeMs - STEP_MS)}><path d="M11 6l-6 6 6 6M19 6l-6 6 6 6" /></IconButton>
          <IconButton label={playing ? "Pause" : "Play"} hint="Space" onClick={onTogglePlay} wide>
            {playing ? <path d="M8.5 5.5v13M15.5 5.5v13" strokeWidth={3} /> : <path d="M7.5 5l11 7-11 7z" fill="currentColor" />}
          </IconButton>
          <IconButton label="Forward 5 seconds" hint="Right arrow; Shift for 1s" onClick={() => seek(timeMs + STEP_MS)}><path d="M13 6l6 6-6 6M5 6l6 6-6 6" /></IconButton>
          <IconButton label="Next event" hint="." onClick={() => stepEvent(1)} disabled={noEvents}><path d="M18 5v14M5 5.5v13l9.5-6.5z" /></IconButton>
        </div>
        <span className="ck-num ck-replay-time">{formatMs(timeMs)} <span>/ {formatMs(durationMs)}</span></span>
        <span className="ck-replay-target" aria-live="polite" title={target?.map((e) => e.text).join("\n")}>
          {target && <>
            <span className="ck-num" style={{ color: SEVERITY_COLOR[leadEvent(target).kind] }}>{formatMs(target[0].ms)}</span>
            {" "}{leadEvent(target).text}{target.length > 1 ? ` +${target.length - 1}` : ""}
          </>}
        </span>
        <select className="ck-field" aria-label="Playback speed" title="Playback speed" value={speed}
          onChange={(e) => { onSpeed(Number(e.target.value)); dropFocus(); }}>
          {REPLAY_SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
        </select>
        {children}
      </div>
    </div>
  );
}

function IconButton({ label, hint, onClick, disabled, wide, children }: { label: string; hint: string; onClick: () => void; disabled?: boolean; wide?: boolean; children: ReactNode }) {
  return (
    <button className={`ck-btn ck-replay-icon${wide ? " ck-replay-icon--wide" : ""}`} aria-label={label} title={`${label}  (${hint})`} onClick={onClick} disabled={disabled}>
      <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

function Timeline({ events, phases, timeMs, durationMs, onSeek, onJump }: {
  events: TimelineEvent[]; phases: Phase[]; timeMs: number; durationMs: number;
  onSeek: (ms: number) => void; onJump: (group: TimelineEvent[]) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Stable, so the markers don't re-render on every frame of playback.
  const jumpRef = useRef(onJump);
  jumpRef.current = onJump;
  const jump = useRef((g: TimelineEvent[]) => jumpRef.current(g)).current;

  const seekAt = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    onSeek(((clientX - r.left) / r.width) * durationMs);
  };
  const pct = durationMs > 0 ? Math.min(100, (timeMs / durationMs) * 100) : 0;

  return (
    <div className="ck-replay-timeline" ref={ref}>
      <Markers events={events} durationMs={durationMs} width={width} onJump={jump} />
      <div className="ck-replay-track" role="slider" tabIndex={0} aria-label="Replay position"
        aria-valuemin={0} aria-valuemax={Math.round(durationMs / 1000)} aria-valuenow={Math.round(timeMs / 1000)} aria-valuetext={formatMs(timeMs)}
        onPointerDown={(e) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); seekAt(e.clientX); }}
        onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) seekAt(e.clientX); }}
        onKeyDown={(e) => {
          if (e.key !== "Home" && e.key !== "End") return;
          e.preventDefault();
          onSeek(e.key === "Home" ? 0 : durationMs);
        }}>
        <Phases phases={phases} durationMs={durationMs} />
        <div className="ck-replay-played" style={{ width: `${pct}%` }} />
        <div className="ck-replay-head" style={{ left: `${pct}%` }} />
      </div>
    </div>
  );
}

const Phases = memo(function Phases({ phases, durationMs }: { phases: Phase[]; durationMs: number }) {
  return phases.map((p, i) => (
    <div key={p.key} className={`ck-replay-phase${i % 2 ? " ck-replay-phase--alt" : ""}`} title={`${p.name}  ${formatMs(p.startMs)}`}
      style={{ left: `${(p.startMs / durationMs) * 100}%`, width: `${((p.endMs - p.startMs) / durationMs) * 100}%` }}>
      <span>{p.name}</span>
    </div>
  ));
});

const Markers = memo(function Markers({ events, durationMs, width, onJump }: { events: TimelineEvent[]; durationMs: number; width: number; onJump: (group: TimelineEvent[]) => void }) {
  const groups = useMemo(() => (width > 0 && durationMs > 0 ? groupEvents(events, (MARKER_PX / width) * durationMs) : []), [events, durationMs, width]);
  const [open, setOpen] = useState<number | null>(null);
  const tip = open !== null ? groups[open] : undefined;
  const at = (g: TimelineEvent[]) => Math.min(100, (g[0].ms / durationMs) * 100);

  return (
    <div className="ck-replay-markers">
      {groups.map((g, i) => {
        const lead = leadEvent(g);
        return (
          <button key={i} className={`ck-replay-marker${lead.dimmed ? " ck-replay-marker--dimmed" : ""}`}
            style={{ left: `clamp(${MARKER_PX / 2}px, ${at(g)}%, calc(100% - ${MARKER_PX / 2}px))`, color: SEVERITY_COLOR[lead.kind] }}
            aria-label={`Jump to ${formatMs(g[0].ms)}: ${g.map((e) => e.text).join("; ")}`}
            onClick={() => onJump(g)}
            onMouseEnter={() => setOpen(i)} onMouseLeave={() => setOpen(null)}
            onFocus={() => setOpen(i)} onBlur={() => setOpen(null)}>
            <SeverityIcon kind={lead.kind} size={15} color={SEVERITY_COLOR[lead.kind]} />
            {g.length > 1 && <span className="ck-num">{g.length}</span>}
          </button>
        );
      })}
      {tip && (
        // Shifted left by its own share of the width, so it never leaves the bar.
        <div className="ck-menu ck-replay-tip" style={{ left: `${at(tip)}%`, transform: `translateX(-${at(tip)}%)` }}>
          {tip.slice(0, TIP_LINES).map((e, i) => (
            <div key={i}>
              <span className="ck-num">{formatMs(e.ms)}</span>
              <SeverityIcon kind={e.kind} size={13} color={SEVERITY_COLOR[e.kind]} style={{ flexShrink: 0 }} />
              <span>{e.text}{e.dimmed ? " (after the wipe cutoff)" : ""}</span>
            </div>
          ))}
          {tip.length > TIP_LINES && <div>{tip.length - TIP_LINES} more</div>}
        </div>
      )}
    </div>
  );
});
