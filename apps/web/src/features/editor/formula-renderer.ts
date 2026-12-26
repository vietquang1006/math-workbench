import katex from "katex";
import "katex/dist/katex.min.css";
import type { KatexMacros } from "@lw/latex-tools";

export interface Formula {
  /** Stays the same while the user edits one formula; changes when the cursor enters another. */
  id: number;
  source: string;
  display: boolean;
  /** The same object as long as the preamble does not change. */
  macros: KatexMacros;
}

function isSameFormula(a: Formula | null, b: Formula | null): boolean {
  return (
    a === b ||
    (a !== null &&
      b !== null &&
      a.id === b.id &&
      a.source === b.source &&
      a.display === b.display &&
      a.macros === b.macros)
  );
}

type RenderResult = { ok: true; node: HTMLElement } | { ok: false; message: string };

export function renderFormula({ source, display, macros }: Formula): RenderResult {
  const node = document.createElement("div");
  try {
    katex.render(source, node, {
      displayMode: display,
      // An unknown command is shown in red in its place; the rest of the formula still renders.
      throwOnError: false,
      strict: "ignore",
      // KaTeX writes \gdef definitions into this object: give it a copy.
      macros: { ...macros },
      // No formula can cover the screen with a huge \rule.
      maxSize: 50,
    });
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
  // With throwOnError: false, KaTeX reports a syntax error as an element of this class.
  const error = node.querySelector(".katex-error");
  if (error) return { ok: false, message: error.getAttribute("title") ?? "Syntax error" };
  return { ok: true, node };
}

/**
 * The element that shows one formula. After a syntax error it keeps the last good render and shows
 * a small mark. It renders at most once per animation frame, and only when something changed.
 */
export class FormulaPreview {
  readonly dom = document.createElement("div");
  private readonly body = document.createElement("div");
  private readonly mark = document.createElement("span");
  private shown: Formula | null = null;
  private next: Formula | null = null;
  private frame = 0;

  constructor(
    formula: Formula | null,
    private readonly options: { emptyText?: string; onRender?: () => void } = {},
  ) {
    this.dom.className = "formula-preview";
    this.dom.setAttribute("role", "region");
    this.dom.setAttribute("aria-label", "Formula preview");
    this.body.className = "formula-body";
    this.mark.className = "formula-error-mark";
    this.mark.textContent = "!";
    this.mark.setAttribute("role", "img");
    this.mark.hidden = true;
    this.dom.append(this.body, this.mark);
    this.next = formula;
    this.render();
  }

  /** Show this formula in the next frame. */
  show(formula: Formula | null): void {
    this.next = formula;
    if (this.frame !== 0 || isSameFormula(formula, this.shown)) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      if (isSameFormula(this.next, this.shown)) return;
      this.render();
      this.options.onRender?.();
    });
  }

  destroy(): void {
    cancelAnimationFrame(this.frame);
  }

  private render(): void {
    const formula = this.next;
    const isOther = formula?.id !== this.shown?.id;
    this.shown = formula;
    if (!formula) {
      this.body.textContent = this.options.emptyText ?? "";
      this.setError(null);
      return;
    }
    const result = renderFormula(formula);
    if (result.ok) this.body.replaceChildren(result.node);
    else if (isOther) this.body.replaceChildren(); // never the last good render of another formula
    this.setError(result.ok ? null : result.message);
  }

  private setError(message: string | null): void {
    this.mark.hidden = message === null;
    this.mark.title = message ?? "";
    this.mark.setAttribute("aria-label", message === null ? "" : `Formula error: ${message}`);
  }
}
