import type { Diagnostic } from "@lw/core";
import { useWorkspace } from "../../state/workspace-store";

const NO_DIAGNOSTICS: Diagnostic[] = [];
const ORDER = { error: 0, warning: 1, info: 2 };

/** Errors and warnings of the last compile. Notes ("info") are only in the raw log. */
export function ErrorPanel() {
  const diagnostics = useWorkspace((s) =>
    s.compile.status === "done" ? s.compile.diagnostics : NO_DIAGNOSTICS,
  );
  const log = useWorkspace((s) => (s.compile.status === "done" ? s.compile.log : ""));
  const crash = useWorkspace((s) => (s.compile.status === "crashed" ? s.compile.error : null));
  const shown = diagnostics
    .filter((d) => d.level !== "info")
    .sort((a, b) => ORDER[a.level] - ORDER[b.level]);

  if (crash === null && shown.length === 0 && !log) return null;
  return (
    <section className="error-panel" aria-label="Errors and warnings">
      {crash !== null && (
        <p role="alert" className="error">
          {crash}
        </p>
      )}
      {shown.length > 0 && (
        <ul>
          {shown.map((d, i) => (
            <li key={i} className={d.level}>
              <DiagnosticRow diagnostic={d} />
            </li>
          ))}
        </ul>
      )}
      {log && (
        <details>
          <summary>Raw log</summary>
          <pre>{log}</pre>
        </details>
      )}
    </section>
  );
}

function DiagnosticRow({ diagnostic: { level, message, file, line } }: { diagnostic: Diagnostic }) {
  const goTo = useWorkspace((s) => s.goTo);
  const label = level === "error" ? "Error" : "Warning";
  const place = file && (line === undefined ? file : `${file}:${line}`);
  const content = (
    <>
      <b>{label}</b> {message} {place && <span className="place">{place}</span>}
    </>
  );
  if (!file || line === undefined) return <span className="row">{content}</span>;
  return (
    <button type="button" className="row" onClick={() => goTo(file, line)}>
      {content}
    </button>
  );
}
