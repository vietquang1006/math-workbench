import {
  commandAt,
  environmentTagAt,
  isParagraphEnd,
  lineEnd,
  verbatimEnd,
  type EnvironmentTag,
} from "./scan";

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

/** `cases`, `matrix`, … are not here: they only live inside one of these regions. */
const MATH_ENVIRONMENTS = new Set([
  "equation",
  "equation*",
  "align",
  "align*",
  "gather",
  "gather*",
  "multline",
  "multline*",
]);

/** Commands whose argument is text again, so a `$` in it opens an inner formula. */
const TEXT_COMMAND = /\\(?:text[a-z]*|mbox|hbox|intertext|shortintertext)\s*$/;

/** Text with no meaning for the scan. Skipping it in one step keeps large documents fast. */
const PLAIN_TEXT = /[^\\$%]+/y;
const PLAIN_MATH = /[^\\$%{}\r\n]+/y;

function skip(plain: RegExp, text: string, pos: number): number {
  plain.lastIndex = pos;
  return plain.test(text) ? plain.lastIndex : pos + 1;
}

interface Opening {
  delimiter: MathDelimiter;
  environment?: string;
  bodyFrom: number;
}

function openingAt(text: string, pos: number): Opening | null {
  if (text[pos] === "$") {
    const delimiter = text[pos + 1] === "$" ? "$$" : "$";
    return { delimiter, bodyFrom: pos + delimiter.length };
  }
  const next = text[pos + 1];
  if (next === "(" || next === "[") return { delimiter: `\\${next}`, bodyFrom: pos + 2 };
  const tag = environmentTagAt(text, pos);
  if (tag?.kind === "begin" && MATH_ENVIRONMENTS.has(tag.name)) {
    return { delimiter: "environment", environment: tag.name, bodyFrom: tag.end };
  }
  return null;
}

/** Follows the inner environments. Returns false for an `\end` that does not belong to the body. */
function trackEnvironment(open: string[], tag: EnvironmentTag): boolean {
  if (tag.kind === "begin") {
    open.push(tag.name);
    return true;
  }
  const i = open.lastIndexOf(tag.name);
  if (i === -1) return false;
  open.length = i;
  return true;
}

/** Read from an opening delimiter to its end, or to the end of the paragraph when it is missing. */
function readRegion(text: string, from: number, opening: Opening): MathRegion {
  const { delimiter, environment, bodyFrom } = opening;
  const finish = (bodyTo: number, to: number, closed: boolean): MathRegion => ({
    from,
    to,
    body: text.slice(bodyFrom, bodyTo),
    delimiter,
    ...(environment === undefined ? {} : { environment }),
    display: delimiter !== "$" && delimiter !== "\\(",
    closed,
  });

  const environments: string[] = [];
  const groupIsText: boolean[] = [];
  let pos = bodyFrom;
  while (pos < text.length) {
    const ch = text[pos];
    if (ch === "%") {
      pos = lineEnd(text, pos);
    } else if (ch === "\n" || ch === "\r") {
      if (isParagraphEnd(text, pos)) return finish(pos, pos, false);
      pos++;
    } else if (ch === "{") {
      groupIsText.push(TEXT_COMMAND.test(text.slice(Math.max(bodyFrom, pos - 24), pos)));
      pos++;
    } else if (ch === "}") {
      groupIsText.pop();
      pos++;
    } else if (ch === "$") {
      if (text.startsWith(delimiter, pos) && !groupIsText.includes(true)) {
        return finish(pos, pos + delimiter.length, true);
      }
      pos++;
    } else if (ch === "\\") {
      const command = commandAt(text, pos);
      if (
        (delimiter === "\\(" && command === "\\)") ||
        (delimiter === "\\[" && command === "\\]")
      ) {
        return finish(pos, pos + 2, true);
      }
      const tag = environmentTagAt(text, pos);
      if (tag && !trackEnvironment(environments, tag)) {
        return tag.name === environment ? finish(pos, tag.end, true) : finish(pos, pos, false);
      }
      // "\" before a line break: let the next turn check for the end of the paragraph.
      pos = tag ? tag.end : pos + (/\\\s/.test(command) ? 1 : command.length);
    } else {
      pos = skip(PLAIN_MATH, text, pos);
    }
  }
  return finish(text.length, text.length, false);
}

function isInComment(text: string, from: number, offset: number): boolean {
  const lineStart = Math.max(from, text.lastIndexOf("\n", offset - 1) + 1);
  for (let i = lineStart; i < offset; i++) {
    if (text[i] === "\\") i++;
    else if (text[i] === "%") return true;
  }
  return false;
}

/**
 * The formula at a cursor position, or null.
 *
 * The cursor belongs to a formula from just before its first delimiter to just after its last one.
 * A blank line ends an open formula, because TeX allows no blank line in math. So one missing "$"
 * never turns the rest of the document into math.
 */
export function findMathRegion(text: string, offset: number): MathRegion | null {
  let pos = 0;
  while (pos < text.length && pos <= offset) {
    const ch = text[pos];
    if (ch === "%") {
      pos = lineEnd(text, pos);
    } else if (ch === "$" || ch === "\\") {
      const skipTo = ch === "\\" ? verbatimEnd(text, pos) : null;
      if (skipTo !== null) {
        pos = skipTo;
        continue;
      }
      const opening = openingAt(text, pos);
      if (!opening) {
        pos += commandAt(text, pos).length;
        continue;
      }
      const region = readRegion(text, pos, opening);
      if (offset <= region.to) return isInComment(text, region.from, offset) ? null : region;
      pos = region.to;
    } else {
      pos = skip(PLAIN_TEXT, text, pos);
    }
  }
  return null;
}
