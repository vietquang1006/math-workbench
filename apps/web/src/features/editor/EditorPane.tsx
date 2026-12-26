import { useCallback, useEffect, useRef } from "react";
import { useServices } from "../../app/services";
import { selectActiveText, selectMainText, useWorkspace } from "../../state/workspace-store";
import { CodeEditor } from "./CodeEditor";
import { PREVIEW_MODES, usePreviewMode, type PreviewMode } from "./preview-mode";

const SAVE_DELAY_MS = 500;

export function EditorPane() {
  const projectId = useWorkspace((s) => s.project?.meta.id);
  const activePath = useWorkspace((s) => s.activePath);
  const isText = useWorkspace((s) => selectActiveText(s) !== null);

  if (!isText || activePath === null) {
    return <section className="pane editor">{activePath ? "Binary file" : "No file open"}</section>;
  }
  return (
    <section className="pane editor" aria-label="Editor">
      <PreviewModeSelect />
      <FileEditor key={`${projectId}/${activePath}`} path={activePath} />
    </section>
  );
}

function PreviewModeSelect() {
  const mode = usePreviewMode((s) => s.mode);
  const setMode = usePreviewMode((s) => s.setMode);
  return (
    <label className="editor-toolbar">
      Formula preview
      <select value={mode} onChange={(e) => setMode(e.target.value as PreviewMode)}>
        {PREVIEW_MODES.map((m) => (
          <option key={m.mode} value={m.mode}>
            {m.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The editor of one file. The parent gives it a new `key` when another file opens. */
function FileEditor({ path }: { path: string }) {
  const text = useWorkspace(selectActiveText);
  const mainText = useWorkspace((s) =>
    s.project?.meta.mainFile === path ? null : selectMainText(s),
  );
  const editActive = useWorkspace((s) => s.editActive);
  const previewMode = usePreviewMode((s) => s.mode);
  const scheduleSave = useDelayedSave(path);

  return (
    <CodeEditor
      label={`Source of ${path}`}
      value={text ?? ""}
      mainText={mainText}
      previewMode={previewMode}
      onChange={(value) => {
        editActive(value);
        scheduleSave();
      }}
    />
  );
}

/**
 * Save the file 500 ms after the last change. A save that still waits runs at once when the file
 * closes, the page is hidden, or the page starts to unload. IndexedDB is asynchronous, so the
 * browser can still stop a save that starts when the tab closes: "beforeunload" gives it the most
 * time, because "pagehide" comes too late for the write to finish.
 */
function useDelayedSave(path: string): () => void {
  const services = useServices();
  const saveActive = useWorkspace((s) => s.saveActive);
  const timer = useRef<number | undefined>(undefined);

  const saveNow = useCallback(() => {
    if (timer.current === undefined) return;
    window.clearTimeout(timer.current);
    timer.current = undefined;
    void saveActive(services, path);
  }, [services, saveActive, path]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") saveNow();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("beforeunload", saveNow);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("beforeunload", saveNow);
      saveNow();
    };
  }, [saveNow]);

  return useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(saveNow, SAVE_DELAY_MS);
  }, [saveNow]);
}
