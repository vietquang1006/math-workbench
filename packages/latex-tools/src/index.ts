/**
 * Pure LaTeX text utilities, with no editor or UI code (built in step 1):
 *   - findMathRegion(text, offset): the math formula around the cursor, if any
 *   - closeOpenGroups(tex): add missing "}" and "\right." so a half-typed formula can render
 *   - extractMacros(preamble): \newcommand / \def lines -> KaTeX "macros" option
 *   - toKatexSource(region): map document environments (align, equation*) to KaTeX forms
 * Pure functions are easy to test and can run in a worker.
 */

export type MathDelimiter = "$" | "$$" | "\\(" | "\\[" | "environment";

export interface MathRegion {
  /** Offsets in the document: [from, to) of the whole formula, delimiters included. */
  from: number;
  to: number;
  /** The formula text without delimiters. */
  body: string;
  delimiter: MathDelimiter;
  /** For delimiter "environment": the environment name, e.g. "align*". */
  environment?: string;
  display: boolean;
  /** False while the user is still typing and the closing delimiter is missing. */
  closed: boolean;
}
