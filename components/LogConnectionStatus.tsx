import { LineGlyph } from "./ui/LineGlyph";
import { Panel } from "./ui/Panel";

export type ConnectionStatus = "exchanging" | "success" | "error";

export default function LogConnectionStatus({ provider, status, message, onBack }: {
  provider: "Warcraft Logs" | "FF Logs";
  status: ConnectionStatus;
  message: string;
  onBack: () => void;
}) {
  const pending = status === "exchanging";
  const failed = status === "error";
  const title = pending ? `Connecting to ${provider}…`
    : failed ? `Couldn’t connect to ${provider}` : `Connected to ${provider}`;

  return (
    <main className="ck-app ck-connection">
      <Panel diamondBottom>
        <div role="status" className="ck-connection__body">
          <span className={`ck-connection__icon ck-connection__icon--${status}`}>
            <LineGlyph name={pending ? "connect" : failed ? "close" : "check"} size={30} />
          </span>
          <h1>{title}</h1>
          {failed && <p className="ck-dialog-text">{message}</p>}
          {status === "success" && <p className="ck-dialog-text">Returning to Raid Review…</p>}
        </div>
        {failed && <button className="ck-btn ck-btn--md" onClick={onBack}>Back to Raid Review</button>}
      </Panel>
    </main>
  );
}
