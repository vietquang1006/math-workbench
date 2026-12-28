import { useEffect, useEffectEvent, useRef } from "react";
import { Compartment, EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { editorBasics } from "./extensions";
import { mathPreview, textOf } from "./math-preview";
import type { PreviewMode } from "./preview-mode";

interface CodeEditorProps {
  /** Accessible name of the text area. */
  label: string;
  value: string;
  onChange(value: string): void;
  previewMode: PreviewMode;
  /** The text of the main file when it is not the file in this editor, for its macros. */
  mainText: string | null;
  /** A line to show, or null. The editor moves the cursor there and calls onTargetReached. */
  targetLine: number | null;
  onTargetReached(): void;
}

interface Editor {
  view: EditorView;
  preview: Compartment;
}

/**
 * React wrapper of CodeMirror. React owns only the outer <div>; the EditorView owns all inside it.
 * Use a `key` per file: each file then has its own undo history.
 */
export function CodeEditor(props: CodeEditorProps) {
  const { label, value, onChange, previewMode, mainText, targetLine, onTargetReached } = props;
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<Editor | null>(null);
  /** The last text that the editor sent or received: tells our own changes from outside ones. */
  const syncedText = useRef(value);

  const handleChange = useEffectEvent((text: string) => {
    syncedText.current = text;
    onChange(text);
  });
  const getMainText = useEffectEvent(() => mainText);
  const initialState = useEffectEvent((preview: Compartment) => {
    syncedText.current = value;
    return EditorState.create({
      doc: value,
      extensions: [
        editorBasics(),
        EditorView.contentAttributes.of({ "aria-label": label }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) handleChange(textOf(u.state.doc));
        }),
        preview.of(mathPreview(previewMode, () => getMainText())),
      ],
    });
  });

  useEffect(() => {
    if (!host.current) return;
    const preview = new Compartment();
    const view = new EditorView({ parent: host.current, state: initialState(preview) });
    editor.current = { view, preview };
    return () => {
      editor.current = null;
      view.destroy();
    };
  }, []);

  useEffect(() => {
    const current = editor.current;
    current?.view.dispatch({
      effects: current.preview.reconfigure(mathPreview(previewMode, () => getMainText())),
    });
  }, [previewMode]);

  useEffect(() => {
    const view = editor.current?.view;
    if (!view || value === syncedText.current) return;
    // The text changed outside the editor.
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } });
  }, [value]);

  const reached = useEffectEvent(() => onTargetReached());
  useEffect(() => {
    const view = editor.current?.view;
    if (!view || targetLine === null) return;
    // The text can have fewer lines than at the time of the compile.
    const line = view.state.doc.line(Math.min(Math.max(targetLine, 1), view.state.doc.lines));
    view.dispatch({
      selection: { anchor: line.from + line.text.search(/\S|$/) },
      effects: EditorView.scrollIntoView(line.from, { y: "center" }),
    });
    view.focus();
    reached();
  }, [targetLine]);

  return <div ref={host} className="code-editor" />;
}
