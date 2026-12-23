import { useEffect, useRef } from "react";
import { useServices } from "../../app/services";
import { selectActiveText, useWorkspace } from "../../state/workspace-store";

const SAVE_DELAY_MS = 500;

/**
 * Placeholder editor: a plain textarea.
 * Step 1 replaces it with CodeMirror 6 and the KaTeX popup; the store API stays the same.
 */
export function EditorPane() {
  const services = useServices();
  const text = useWorkspace(selectActiveText);
  const activePath = useWorkspace((s) => s.activePath);
  const editActive = useWorkspace((s) => s.editActive);
  const saveActive = useWorkspace((s) => s.saveActive);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (text === null) {
    return <section className="pane editor">{activePath ? "Binary file" : "No file open"}</section>;
  }

  return (
    <section className="pane editor" aria-label="Editor">
      <textarea
        aria-label={`Source of ${activePath}`}
        spellCheck={false}
        value={text}
        onChange={(e) => {
          editActive(e.target.value);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => void saveActive(services), SAVE_DELAY_MS);
        }}
      />
    </section>
  );
}
