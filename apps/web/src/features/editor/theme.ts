import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { Compartment, type Extension } from "@codemirror/state";
import { EditorView, ViewPlugin } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";

interface Palette {
  command: string;
  environment: string;
  math: string;
  number: string;
  comment: string;
  label: string;
  bracket: string;
}

function highlight(themeType: "light" | "dark", c: Palette): Extension {
  return syntaxHighlighting(
    HighlightStyle.define(
      [
        { tag: [t.keyword, t.definitionKeyword, t.strong, t.emphasis], color: c.command },
        { tag: t.heading, color: c.command, fontWeight: "600" },
        { tag: t.className, color: c.environment },
        { tag: [t.variableName, t.operator, t.processingInstruction], color: c.math },
        { tag: t.number, color: c.number },
        { tag: t.comment, color: c.comment, fontStyle: "italic" },
        { tag: [t.labelName, t.quote, t.string, t.meta], color: c.label },
        { tag: t.bracket, color: c.bracket },
      ],
      { themeType },
    ),
  );
}

const layout = EditorView.theme({
  "&": { height: "100%", fontSize: "14px" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "ui-monospace, Consolas, monospace", lineHeight: "1.5" },
  ".cm-gutters": { backgroundColor: "transparent", borderRight: "none" },
});

const light: Extension = [
  EditorView.theme({}, { dark: false }),
  highlight("light", {
    command: "#0550ae",
    environment: "#8250df",
    math: "#0a6640",
    number: "#953800",
    comment: "#66707b",
    label: "#a40e26",
    bracket: "#57606a",
  }),
];

const dark: Extension = [
  EditorView.theme({}, { dark: true }),
  highlight("dark", {
    command: "#79c0ff",
    environment: "#d2a8ff",
    math: "#7ee787",
    number: "#ffa657",
    comment: "#8b949e",
    label: "#ff9d96",
    bracket: "#a8b1bb",
  }),
];

/** Light or dark colours from the OS setting; follows a change while the editor is open. */
export function osTheme(): Extension {
  // jsdom (unit tests) has no matchMedia.
  const query =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;
  const colours = new Compartment();
  const current = () => (query?.matches ? dark : light);

  const followOs = ViewPlugin.define((view) => {
    const update = () => view.dispatch({ effects: colours.reconfigure(current()) });
    query?.addEventListener("change", update);
    return { destroy: () => query?.removeEventListener("change", update) };
  });

  return [layout, colours.of(current()), followOs];
}
