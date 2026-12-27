"use client";

import type { ReactNode } from "react";
import "./onboarding.css";
import { Panel } from "@/components/ui/Panel";
import { LineGlyph, type LineGlyphName } from "@/components/ui/LineGlyph";
import type { LogProvider } from "@/components/LogApiSetupDialog";

/*
  The opening screen (docs/app-architecture.md, "Opening screen"): shown in place of
  the panel grid while no report is loaded and no VOD has been added. One
  import entry point (the toolbar import is hidden while this shows), and a
  three-step strip — Connect to Logs, Import Report, Review — whose first
  token carries a check once either log provider is connected.

  The import progress bar is page.tsx's WCLImportBar, passed in as
  `progress`, so the importing state has one implementation.
*/

function Step({ glyph, state, title, children }: {
  glyph: LineGlyphName;
  state: "done" | "current" | "todo";
  title: string;
  children: ReactNode;
}) {
  return (
    <li className={`ck-step ck-step--${state}`} aria-current={state === "current" ? "step" : undefined}>
      <div className="ck-step__token">
        <LineGlyph name={state === "done" ? "check" : glyph} size={24} />
      </div>
      <h2>{title}</h2>
      <div>{children}</div>
    </li>
  );
}

export default function OnboardingView({
  value,
  onChange,
  onImport,
  importing,
  progress,
  error,
  liveLogEnabled,
  onLiveLogEnabledChange,
  connected,
  onConnect,
  onLocalLog,
}: {
  value:                  string;
  onChange:               (v: string) => void;
  onImport:               (url: string) => void;
  importing:              boolean;
  /** The import progress bar, shown in place of the URL field while importing. */
  progress:               ReactNode;
  error:                  string | null;
  liveLogEnabled:         boolean;
  onLiveLogEnabledChange: (v: boolean) => void;
  connected:              { wcl: boolean; ffl: boolean };
  onConnect:              (provider: LogProvider) => void;
  /** Opens the local ACT / IINACT log import (components/LocalLogImportDialog.tsx). */
  onLocalLog:             () => void;
}) {
  const anyConnected = connected.wcl || connected.ffl;

  function submit() {
    const trimmed = value.trim();
    if (trimmed) onImport(trimmed);
  }

  // Same rule as WCLImportBar: an error asking to connect a provider gets a
  // button that opens that provider's setup dialog.
  const connectMatch = error?.match(/"Connect (FFLogs|WarcraftLogs)"/);
  const connectProvider: LogProvider | null = connectMatch ? (connectMatch[1] === "FFLogs" ? "ffl" : "wcl") : null;

  const connectedNames = [connected.ffl && "FF Logs", connected.wcl && "Warcraft Logs"].filter(Boolean).join(" and ");

  return (
    <main className="ck-start">
      <Panel diamondBottom>
        <div className="ck-start__intro">
          <div className="ck-start__crest" aria-hidden="true">
            <LineGlyph name="swords" size={34} strokeWidth={1.35} />
          </div>
          <h1>Start a Raid Review</h1>
          <p>Import a Warcraft Logs or FF Logs report to review pulls, spot mistakes and watch the VOD in sync.</p>
        </div>

        <div className="ck-import">
          {importing ? (
            <div role="status" style={{ display: "flex", minHeight: 48 }}>{progress}</div>
          ) : (
            <>
              <div className="ck-import__row">
                <label className="ck-import__url">
                  <LineGlyph name="connect" size={20} />
                  <input
                    aria-label="Report URL"
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && submit()}
                    placeholder="Paste a report URL…"
                    className="ck-field"
                    autoFocus
                  />
                </label>
                <button className="ck-btn ck-btn--lg" onClick={submit} disabled={!value.trim()}>
                  <LineGlyph name="import" size={19} />
                  Import
                </button>
              </div>
              <div className="ck-import__options">
                <label title="Check this report for new pulls every 30 seconds">
                  <input type="checkbox" role="switch" checked={liveLogEnabled} onChange={e => onLiveLogEnabledChange(e.target.checked)} />
                  Live log <span>Import new pulls automatically</span>
                </label>
                <button className="ck-text-link" onClick={onLocalLog}
                  title="Import an ACT or IINACT Network_*.log from this computer. The file stays in your browser.">
                  <LineGlyph name="upload" size={16} />
                  Import an ACT / IINACT log
                </button>
              </div>
              {error && (
                <div className="ck-import__error" role="alert">
                  <span>{error}</span>
                  {connectProvider && (
                    <button className="ck-btn ck-btn--primary" onClick={() => onConnect(connectProvider)}>
                      Connect {connectProvider === "ffl" ? "FFLogs" : "WarcraftLogs"}
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <ol className="ck-steps">
          <Step glyph="connect" state={anyConnected ? "done" : "current"} title="Connect to Logs">
            {anyConnected ? (
              <>{connectedNames} connected.</>
            ) : (
              <>
                Link your API client for<br />
                <button onClick={() => onConnect("ffl")} className="ck-text-link">FF Logs</button>
                {" or "}
                <button onClick={() => onConnect("wcl")} className="ck-text-link">Warcraft Logs</button>
              </>
            )}
          </Step>
          <Step glyph="import" state={anyConnected ? "current" : "todo"} title="Import Report">
            Paste the report URL above and select Import.
          </Step>
          <Step glyph="review" state="todo" title="Review">
            Choose a pull to see errors and add a VOD for playback.
          </Step>
        </ol>
      </Panel>
    </main>
  );
}
