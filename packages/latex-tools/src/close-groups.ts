import { commandAt, environmentTagAt, lineEnd } from "./scan";

type OpenGroup = { kind: "brace" } | { kind: "left" } | { kind: "environment"; name: string };

function closerOf(group: OpenGroup): string {
  if (group.kind === "brace") return "}";
  if (group.kind === "left") return "\\right.";
  return `\\end{${group.name}}`;
}

/**
 * Complete a half-typed formula so that KaTeX can render it: add the missing "}", "\right." and
 * "\end{…}". A group that is open when an outer group closes is closed first, so the cursor can be
 * in the middle of a formula: "\begin{cases} \sqrt{x \end{cases}" gets its "}" before "\end".
 */
export function closeOpenGroups(tex: string): string {
  // A command that is not complete at the very end: "\", "\begin", "\end{cas".
  const input = tex
    .replace(/\\(?:begin|end)(?:\{[^{}\n]*)?$/, "")
    .replace(/(^|[^\\])((?:\\\\)*)\\$/, "$1$2");

  const open: OpenGroup[] = [];
  let out = "";
  /** Close everything above the innermost group that `matches`, and that group itself. */
  const closeTo = (matches: (g: OpenGroup) => boolean): void => {
    const target = open.findLastIndex(matches);
    if (target === -1) return; // an extra closer: KaTeX reports it
    while (open.length > target + 1) out += closerOf(open.pop()!);
    open.pop();
  };

  let pos = 0;
  while (pos < input.length) {
    let token = input.charAt(pos);
    if (token === "%") {
      token = input.slice(pos, lineEnd(input, pos));
    } else if (token === "{") {
      open.push({ kind: "brace" });
    } else if (token === "}") {
      closeTo((g) => g.kind === "brace");
    } else if (token === "\\") {
      const tag = environmentTagAt(input, pos);
      token = tag ? input.slice(pos, tag.end) : commandAt(input, pos);
      if (tag?.kind === "begin") open.push({ kind: "environment", name: tag.name });
      else if (tag) closeTo((g) => g.kind === "environment" && g.name === tag.name);
      else if (token === "\\left") open.push({ kind: "left" });
      else if (token === "\\right") closeTo((g) => g.kind === "left");
    }
    out += token;
    pos += token.length;
  }

  if (/\\(?:left|right)\s*$/.test(out)) out += ".";
  // A comment on the last line would hide the closers.
  if (open.length > 0 && /%[^\n]*$/.test(out)) out += "\n";
  while (open.length > 0) out += closerOf(open.pop()!);
  return out;
}
