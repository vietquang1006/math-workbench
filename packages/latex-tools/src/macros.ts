import { commandAt, environmentTagAt, lineEnd, readGroup, skipSpaces, verbatimEnd } from "./scan";

/** The shape of KaTeX's `macros` option: "\R" -> "\mathbb{R}". */
export type KatexMacros = Record<string, string>;

/** The text before `\begin{document}`; the whole text when there is none (an \input file). */
export function extractPreamble(text: string): string {
  let pos = 0;
  while (pos < text.length) {
    const ch = text[pos];
    if (ch === "%") {
      pos = lineEnd(text, pos);
    } else if (ch === "\\") {
      const tag = environmentTagAt(text, pos);
      if (tag?.kind === "begin" && tag.name === "document") return text.slice(0, pos);
      pos = verbatimEnd(text, pos) ?? pos + commandAt(text, pos).length;
    } else {
      pos++;
    }
  }
  return text;
}

interface Definition {
  name: string;
  body: string;
  end: number;
}

/**
 * KaTeX counts the arguments of a macro from the "#1", "#2", … in its body. An argument that the
 * body does not use must still be read, so add it in a form that prints nothing.
 */
function withAllArguments(body: string, count: number): string {
  let result = body;
  for (let n = 1; n <= count; n++) {
    if (!body.includes(`#${n}`)) result += `\\@secondoftwo{#${n}}{}`;
  }
  return result;
}

/** `{\name}` or `\name`. */
function readName(text: string, pos: number): { name: string; end: number } | null {
  pos = skipSpaces(text, pos);
  const group = readGroup(text, pos);
  const name = group ? group.body.trim() : text[pos] === "\\" ? commandAt(text, pos) : "";
  if (!/^\\(?:[a-zA-Z@]+|[^a-zA-Z@\s])$/.test(name)) return null;
  return { name, end: group ? group.end : pos + name.length };
}

/** After `\newcommand`: `{\name}[count]{body}`. */
function readNewCommand(text: string, pos: number): Definition | null {
  const name = readName(text, pos);
  if (!name) return null;
  let at = skipSpaces(text, name.end);
  let count = 0;
  const countMatch = /^\[\s*(\d)\s*\]/.exec(text.slice(at, at + 16));
  if (countMatch) {
    count = Number(countMatch[1]);
    at = skipSpaces(text, at + countMatch[0].length);
  }
  // `[default]` for an optional argument: KaTeX's `macros` option cannot express it.
  const body = readGroup(text, at);
  return body && { name: name.name, body: withAllArguments(body.body, count), end: body.end };
}

/** After `\def`: `\name#1#2{body}`. Delimited arguments (`#1,#2;`) are not supported. */
function readDef(text: string, pos: number): Definition | null {
  const name = readName(text, pos);
  if (!name) return null;
  const params = /^(?:#\d)*/.exec(text.slice(name.end, name.end + 18))?.[0] ?? "";
  const body = readGroup(text, skipSpaces(text, name.end + params.length));
  return (
    body && {
      name: name.name,
      body: withAllArguments(body.body, params.length / 2),
      end: body.end,
    }
  );
}

/** After `\DeclareMathOperator`: `{\name}{text}`. */
function readOperator(text: string, pos: number, starred: boolean): Definition | null {
  const name = readName(text, pos);
  const body = name && readGroup(text, skipSpaces(text, name.end));
  if (!name || !body) return null;
  return {
    name: name.name,
    body: `\\operatorname${starred ? "*" : ""}{${body.body}}`,
    end: body.end,
  };
}

function readDefinition(text: string, pos: number, command: string): Definition | null {
  const end = pos + command.length;
  switch (command) {
    case "\\newcommand":
    case "\\newcommand*":
    case "\\renewcommand":
    case "\\renewcommand*":
    case "\\providecommand":
    case "\\providecommand*":
      return readNewCommand(text, end);
    case "\\def":
      return readDef(text, end);
    case "\\DeclareMathOperator":
    case "\\DeclareMathOperator*":
      return readOperator(text, end, command.endsWith("*"));
    default:
      return null;
  }
}

/**
 * Read the macro definitions of a preamble into KaTeX's `macros` option. The last definition of a
 * name wins. Definitions that are not complete, or that KaTeX cannot express, are skipped.
 */
export function extractMacros(preamble: string): KatexMacros {
  const macros: KatexMacros = {};
  let pos = 0;
  while (pos < preamble.length) {
    const ch = preamble[pos];
    if (ch === "%") {
      pos = lineEnd(preamble, pos);
    } else if (ch === "\\") {
      const command = commandAt(preamble, pos);
      const definition = readDefinition(preamble, pos, command);
      if (definition) macros[definition.name] = definition.body;
      pos = definition?.end ?? verbatimEnd(preamble, pos) ?? pos + command.length;
    } else {
      pos++;
    }
  }
  return macros;
}
