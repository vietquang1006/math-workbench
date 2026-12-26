import { StateField, type EditorState, type Extension, type Text } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { repositionTooltips, showPanel, showTooltip, type Tooltip } from "@codemirror/view";
import {
  extractMacros,
  extractPreamble,
  findMathRegion,
  toKatexSource,
  type KatexMacros,
} from "@lw/latex-tools";
import { FormulaPreview, type Formula } from "./formula-renderer";
import type { PreviewMode } from "./preview-mode";

/** The text of a document. The string is kept, because several parts need it for each change. */
const strings = new WeakMap<Text, string>();
export function textOf(doc: Text): string {
  let text = strings.get(doc);
  if (text === undefined) {
    text = doc.toString();
    strings.set(doc, text);
  }
  return text;
}

/** Reads the macros again only when a preamble changed, so the result keeps its identity. */
function macroReader(getMainText: () => string | null) {
  let lastPreamble: string | null = null;
  let macros: KatexMacros = {};
  return (text: string): KatexMacros => {
    const mainText = getMainText();
    const preamble =
      (mainText === null ? "" : `${extractPreamble(mainText)}\n`) + extractPreamble(text);
    if (preamble !== lastPreamble) {
      lastPreamble = preamble;
      macros = extractMacros(preamble);
    }
    return macros;
  };
}

interface FormulaAtCursor {
  formula: Formula;
  from: number;
}

let nextId = 1;

/**
 * The preview of the formula at the main cursor.
 * `getMainText` gives the main file when another file is open: its preamble has the macros.
 */
export function mathPreview(mode: PreviewMode, getMainText: () => string | null): Extension {
  if (mode === "off") return [];
  const readMacros = macroReader(getMainText);

  const find = (state: EditorState, previous: FormulaAtCursor | null): FormulaAtCursor | null => {
    const text = textOf(state.doc);
    const region = findMathRegion(text, state.selection.main.head);
    const source = region ? toKatexSource(region) : "";
    if (!region || !source) return null;
    const id = previous?.from === region.from ? previous.formula.id : nextId++;
    return {
      from: region.from,
      formula: { id, source, display: region.display, macros: readMacros(text) },
    };
  };

  const field = StateField.define<FormulaAtCursor | null>({
    create: (state) => find(state, null),
    update(value, tr) {
      if (!tr.docChanged && !tr.selection) return value;
      return find(tr.state, value && { ...value, from: tr.changes.mapPos(value.from, 1) });
    },
  });

  const popup = (state: EditorState): Tooltip | null =>
    state.field(field) && { pos: state.selection.main.head, above: false, create: createPopup };

  // CodeMirror keeps the popup element as long as `create` is the same function.
  const createPopup = (view: EditorView) => {
    const preview = new FormulaPreview(view.state.field(field)?.formula ?? null, {
      onRender: () => repositionTooltips(view),
    });
    return {
      dom: preview.dom,
      // The text box is lower than the line: keep the popup clear of the cursor line.
      offset: { x: 0, y: 6 },
      update: () => preview.show(view.state.field(field)?.formula ?? null),
      destroy: () => preview.destroy(),
      // Under the line of the cursor, but at the start of the formula: the popup does not move
      // to the right with each typed character.
      getCoords(pos: number) {
        const cursor = view.coordsAtPos(pos) ?? view.contentDOM.getBoundingClientRect();
        const from = view.state.field(field)?.from ?? pos;
        const start = view.coordsAtPos(from);
        const left = start && start.top === cursor.top ? start.left : cursor.left;
        return { left, right: left, top: cursor.top, bottom: cursor.bottom };
      },
    };
  };

  if (mode === "popup") return [field, showTooltip.compute([field], popup)];
  return [
    field,
    showPanel.of((view) => {
      const preview = new FormulaPreview(view.state.field(field)?.formula ?? null, {
        emptyText: "Put the cursor in a formula to see it here.",
      });
      preview.dom.classList.add("formula-bar");
      return {
        dom: preview.dom,
        update: (u) => preview.show(u.state.field(field)?.formula ?? null),
        destroy: () => preview.destroy(),
      };
    }),
  ];
}
