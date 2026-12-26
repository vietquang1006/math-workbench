import { closeOpenGroups } from "./close-groups";
import type { MathRegion } from "./math-region";
import { commandAt, readGroup, skipSpaces, stripComments } from "./scan";

/** Document environments that KaTeX does not know in `renderToString` -> the inner form. */
const INNER_ENVIRONMENT: Record<string, string> = {
  align: "aligned",
  gather: "gathered",
  multline: "gathered",
};

/** Remove `\label{…}`, `\nonumber` and `\notag`: they print nothing in a preview. */
function stripNumbering(tex: string): string {
  let out = "";
  let pos = 0;
  while (pos < tex.length) {
    if (tex[pos] !== "\\") {
      out += tex.charAt(pos++);
      continue;
    }
    const command = commandAt(tex, pos);
    pos += command.length;
    if (command === "\\label") {
      const group = readGroup(tex, skipSpaces(tex, pos));
      // A label that is not closed yet: drop the rest of its line.
      pos = group?.end ?? pos + (/^\s*\{[^\n]*/.exec(tex.slice(pos))?.[0].length ?? 0);
    } else if (command !== "\\nonumber" && command !== "\\notag") {
      out += command;
    }
  }
  return out;
}

/** The formula in a form that KaTeX renders, also when it is only half typed. */
export function toKatexSource(region: MathRegion): string {
  const body = closeOpenGroups(stripNumbering(stripComments(region.body)).trim());
  const inner = INNER_ENVIRONMENT[region.environment?.replace(/\*$/, "") ?? ""];
  return inner && body ? `\\begin{${inner}}${body}\\end{${inner}}` : body;
}
