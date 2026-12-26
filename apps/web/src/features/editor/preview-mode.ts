import { create } from "zustand";

/** Where the formula at the cursor is shown. */
export type PreviewMode = "popup" | "bar" | "off";

export const PREVIEW_MODES: readonly { mode: PreviewMode; label: string }[] = [
  { mode: "popup", label: "At the cursor" },
  { mode: "bar", label: "Bar under the editor" },
  { mode: "off", label: "Off" },
];

const STORAGE_KEY = "lw.preview-mode";
const DEFAULT_MODE: PreviewMode = "popup";

/** Storage can be blocked by the browser: then the setting lives until the page is closed. */
export function readPreviewMode(): PreviewMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return PREVIEW_MODES.find((m) => m.mode === saved)?.mode ?? DEFAULT_MODE;
  } catch {
    return DEFAULT_MODE;
  }
}

function savePreviewMode(mode: PreviewMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // See readPreviewMode.
  }
}

interface PreviewModeState {
  mode: PreviewMode;
  setMode(mode: PreviewMode): void;
}

export const usePreviewMode = create<PreviewModeState>((set) => ({
  mode: readPreviewMode(),
  setMode(mode) {
    savePreviewMode(mode);
    set({ mode });
  },
}));
