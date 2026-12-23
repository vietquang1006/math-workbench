import { useWorkspace } from "../../state/workspace-store";

/** Step 2 shows the PDF here with PDF.js, and the error log under it. */
export function PdfPane() {
  const compile = useWorkspace((s) => s.compile);

  return (
    <section className="pane pdf" aria-label="PDF preview">
      <h2>PDF</h2>
      {compile.status === "idle" && <p>Press Compile to build the PDF.</p>}
      {compile.status === "running" && <p>Compiling…</p>}
      {compile.status === "done" && (
        <ul className="diagnostics">
          {compile.result.diagnostics.map((d, i) => (
            <li key={i} className={d.level}>
              {d.message}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
