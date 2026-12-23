import type { ProjectFile } from "@lw/core";
import { useWorkspace } from "../../state/workspace-store";

// A selector must return the same object when nothing changed; a new [] each time loops forever.
const NO_FILES: ProjectFile[] = [];

/** Step 3 adds folders, new/rename/delete and uploads. */
export function FileTree() {
  const files = useWorkspace((s) => s.project?.files ?? NO_FILES);
  const activePath = useWorkspace((s) => s.activePath);
  const setActivePath = useWorkspace((s) => s.setActivePath);

  return (
    <nav className="pane files" aria-label="Files">
      <h2>Files</h2>
      <ul>
        {files.map((f) => (
          <li key={f.path}>
            <button
              type="button"
              aria-current={f.path === activePath ? "true" : undefined}
              onClick={() => setActivePath(f.path)}
            >
              {f.path}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
