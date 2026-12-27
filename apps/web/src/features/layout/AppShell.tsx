import type { Engine } from "@lw/core";
import { useServices } from "../../app/services";
import { useCompileTriggers } from "../../state/auto-compile";
import { useWorkspace } from "../../state/workspace-store";
import { EditorPane } from "../editor/EditorPane";
import { FileTree } from "../files/FileTree";
import { CompileStatus } from "../pdf/CompileStatus";
import { PdfPane } from "../pdf/PdfPane";

const ENGINES: readonly { engine: Engine; label: string }[] = [
  { engine: "pdflatex", label: "pdfLaTeX" },
  { engine: "xelatex", label: "XeLaTeX" },
  { engine: "lualatex", label: "LuaLaTeX" },
];

export function AppShell() {
  const services = useServices();
  const project = useWorkspace((s) => s.project);
  const loadError = useWorkspace((s) => s.loadError);
  const saveErrors = useWorkspace((s) => s.saveErrors);
  const isCompiling = useWorkspace((s) => s.compile.status === "running");
  const setEngine = useWorkspace((s) => s.setEngine);
  const cancelCompile = useWorkspace((s) => s.cancelCompile);
  const { compileNow } = useCompileTriggers(services);

  return (
    <div className="shell">
      <header className="topbar">
        <span className="brand">LaTeX Workbench</span>
        <span className="project-name">{project?.meta.name ?? "Loading…"}</span>
        <CompileStatus />
        <select
          aria-label="TeX engine"
          disabled={!project}
          value={project?.meta.engine ?? "pdflatex"}
          onChange={(e) => void setEngine(services, e.target.value as Engine)}
        >
          {ENGINES.map((e) => (
            <option key={e.engine} value={e.engine}>
              {e.label}
            </option>
          ))}
        </select>
        {isCompiling ? (
          <button type="button" onClick={cancelCompile}>
            Cancel
          </button>
        ) : (
          <button type="button" disabled={!project} title="Ctrl+S" onClick={compileNow}>
            Compile
          </button>
        )}
      </header>
      <div className="save-errors">
        {Object.entries(saveErrors).map(([what, why]) => (
          <p key={what} role="alert" className="error">
            Could not save {what} ({why}). Keep this page open. The app tries again when you change
            it.
          </p>
        ))}
      </div>
      {loadError ? (
        <p role="alert" className="error">
          Could not open the project storage: {loadError}
        </p>
      ) : (
        <main className="panes">
          <FileTree />
          <EditorPane />
          <PdfPane />
        </main>
      )}
    </div>
  );
}
