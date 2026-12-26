import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { bracketMatching } from "@codemirror/language";
import { highlightSelectionMatches, search, searchKeymap } from "@codemirror/search";
import type { Extension } from "@codemirror/state";
import {
  drawSelection,
  dropCursor,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import { latexLanguage } from "codemirror-lang-latex";
import { osTheme } from "./theme";

/**
 * The parts of the editor that do not depend on the app.
 * Only the grammar of codemirror-lang-latex is used (decision 0008): its linter, hover help and
 * completion are not loaded.
 */
export function editorBasics(): Extension {
  return [
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightActiveLine(),
    drawSelection(),
    dropCursor(),
    history(),
    latexLanguage,
    bracketMatching(),
    search({ top: true }),
    highlightSelectionMatches(),
    EditorView.lineWrapping,
    // Tab indents. Ctrl-M (Shift-Alt-M on macOS) lets Tab move the focus again.
    keymap.of([...searchKeymap, ...historyKeymap, ...defaultKeymap, indentWithTab]),
    osTheme(),
  ];
}
