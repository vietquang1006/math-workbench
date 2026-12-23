import { useServices } from "../../app/services";
import { useWorkspace } from "../../state/workspace-store";
import { EditorPane } from "../editor/EditorPane";
import { FileTree } from "../files/FileTree";
import { PdfPane } from "../pdf/PdfPane";

export function AppShell() {
  const services = useServices();
  const project = useWorkspace((s) => s.project);
  const loadError = useWorkspace((s) => s.loadError);
  const compiling = useWorkspace((s) => s.compile.status === "running");
  const runCompile = useWorkspace((s) => s.runCompile);

  return (
    <div className="shell">
      <header className="topbar">
        <span className="brand">LaTeX Workbench</span>
        <span className="project-name">{project?.meta.name ?? "Loading…"}</span>
        <button
          type="button"
          disabled={!project || compiling}
          onClick={() => void runCompile(services)}
        >
          {compiling ? "Compiling…" : "Compile"}
        </button>
      </header>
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
