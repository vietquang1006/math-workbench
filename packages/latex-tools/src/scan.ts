/** Small shared helpers to walk through LaTeX text. Offsets are string indexes. */

const COMMAND = /\\(?:[a-zA-Z@]+\*?|[\s\S]|$)/y;
const ENVIRONMENT = /\\(begin|end)\{([^{}\n]*)\}/y;
const BLANK_LINE = /\r?\n[ \t]*\r?\n/y;

function matchAt(re: RegExp, text: string, pos: number): RegExpExecArray | null {
  re.lastIndex = pos;
  return re.exec(text);
}

/** The command that starts at the backslash at `pos`: "\frac", "\\", "\{", "\left". */
export function commandAt(text: string, pos: number): string {
  return matchAt(COMMAND, text, pos)?.[0] ?? "\\";
}

export interface EnvironmentTag {
  kind: "begin" | "end";
  name: string;
  /** Offset after the closing brace. */
  end: number;
}

/** A complete "\begin{name}" or "\end{name}" at `pos`. */
export function environmentTagAt(text: string, pos: number): EnvironmentTag | null {
  const m = matchAt(ENVIRONMENT, text, pos);
  if (!m) return null;
  return { kind: m[1] as "begin" | "end", name: m[2] ?? "", end: pos + m[0].length };
}

/** True when a blank line starts at the line break at `pos`: the end of a paragraph. */
export function isParagraphEnd(text: string, pos: number): boolean {
  return matchAt(BLANK_LINE, text, pos) !== null;
}

/** Offset of the line break that ends the line of `pos` (or the end of the text). */
export function lineEnd(text: string, pos: number): number {
  const i = text.indexOf("\n", pos);
  return i === -1 ? text.length : i;
}

export function skipSpaces(text: string, pos: number): number {
  while (pos < text.length && /\s/.test(text.charAt(pos))) pos++;
  return pos;
}

/**
 * Read the group `{…}` that starts at `pos`. Escaped braces and comments do not count.
 * Returns null when there is no group at `pos` or the group is not closed.
 */
export function readGroup(text: string, pos: number): { body: string; end: number } | null {
  if (text[pos] !== "{") return null;
  let depth = 0;
  for (let i = pos; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\\") i++;
    else if (ch === "%") i = lineEnd(text, i);
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return { body: text.slice(pos + 1, i), end: i + 1 };
  }
  return null;
}

/** Remove `% …` comments, with the line break and the indent after it, as TeX does. */
export function stripComments(text: string): string {
  return text.replace(
    /(\\[\s\S])|%[^\n]*(?:\n[ \t]*)?/g,
    (_all, escaped?: string) => escaped ?? "",
  );
}

const VERBATIM = new Set(["verbatim", "verbatim*", "lstlisting", "minted", "comment"]);

/** If verbatim text (`\verb|…|` or a verbatim environment) starts at `pos`, the offset after it. */
export function verbatimEnd(text: string, pos: number): number | null {
  const tag = environmentTagAt(text, pos);
  if (tag?.kind === "begin" && VERBATIM.has(tag.name)) {
    const close = `\\end{${tag.name}}`;
    const i = text.indexOf(close, tag.end);
    return i === -1 ? text.length : i + close.length;
  }
  const command = commandAt(text, pos);
  if (command === "\\verb" || command === "\\verb*") {
    const open = pos + command.length;
    const stop = lineEnd(text, open);
    const close = text.indexOf(text.charAt(open), open + 1);
    return close === -1 || close > stop ? stop : close + 1;
  }
  return null;
}
