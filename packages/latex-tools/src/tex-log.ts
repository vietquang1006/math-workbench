/** A message for the user from a TeX log. The same shape as `Diagnostic` in @lw/core. */
export interface LogMessage {
  level: "error" | "warning" | "info";
  message: string;
  file?: string;
  line?: number;
}

export interface TexLogOptions {
  /** Paths of the project files, as TeX sees them ("main.tex", "chapters/one.tex"). */
  files: readonly string[];
  mainFile: string;
}

const MAX_PRINT_LINE = 79;
const NEW_MESSAGE = /^(?:! |l\.\d+ |(?:LaTeX|Package|Class|Overfull|Underfull)\b)/;

/** TeX breaks each line of the log after 79 bytes. Join the parts again. */
export function joinBrokenLines(log: string): string[] {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let open = false;
  for (const line of log.split(/\r?\n/)) {
    if (open && !NEW_MESSAGE.test(line)) lines[lines.length - 1] += line;
    else lines.push(line);
    // XeTeX and LuaTeX count characters, pdfTeX counts bytes.
    open = line.length === MAX_PRINT_LINE || encoder.encode(line).length === MAX_PRINT_LINE;
  }
  return lines;
}

/** The files that TeX has open. The log shows "(name" when a file opens and ")" when it closes. */
class FileStack {
  /** null = a bracket that is not a file; undefined file = a file outside the project. */
  private readonly stack: ({ file: string | undefined } | null)[] = [];
  private readonly files: string[];

  constructor(private readonly options: TexLogOptions) {
    // Longest first: "a.tex.tex" before "a.tex".
    this.files = [...options.files].sort((a, b) => b.length - a.length);
  }

  read(line: string): void {
    for (let i = 0; i < line.length; i++) {
      if (line[i] === ")") {
        this.stack.pop();
      } else if (line[i] === "(") {
        const name = this.nameAt(line, i + 1);
        this.stack.push(name && { file: name.file });
        i += name?.length ?? 0;
      }
    }
  }

  private nameAt(line: string, at: number): { file: string | undefined; length: number } | null {
    // Project files first: their names can contain spaces and brackets.
    const start = line.startsWith("./", at) ? at + 2 : at;
    const file = this.files.find((f) => line.startsWith(f, start));
    if (file !== undefined) return { file, length: start - at + file.length };
    const other = /^(?:\.{0,2}\/)[^\s(){}[\]]+/.exec(line.slice(at));
    return other && { file: undefined, length: other[0].length };
  }

  /** The project file that TeX reads now; `isExact` is false inside a package that it loads. */
  current(): { file: string; isExact: boolean } {
    const open = this.stack.filter((entry) => entry !== null);
    const file = open.findLast((entry) => entry.file !== undefined)?.file;
    return {
      file: file ?? this.options.mainFile,
      isExact: open.length === 0 || open.at(-1)?.file !== undefined,
    };
  }
}

/** Lines that only repeat or announce what another message says. */
const NOISE =
  /There were undefined (?:references|citations)|There were multiply-defined labels|Label\(s\) may have changed|Rerun to get|rerunfilecheck/;

function errorMessage(first: string, context: string[]): string {
  const text = first.replace(/^! */, "").replace(/^LaTeX Error: /, "");
  const source = context.find((l) => /^l\.\d+ /.test(l))?.replace(/^l\.\d+ /, "");
  if (text.startsWith("Undefined control sequence")) {
    const command = source && /\\(?:[a-zA-Z@]+|.)\s*$/.exec(source)?.[0].trim();
    return command ? `Undefined command ${command}` : "Undefined command";
  }
  if (text.startsWith("Emergency stop")) {
    return context.some((l) => l.includes("no legal \\end found"))
      ? "The document ends before \\end{document}"
      : "TeX stopped";
  }
  return text.replace(/\.$/, "");
}

/** Errors, warnings and notes from the log of one TeX run, in the order of the log. */
export function parseTexLog(log: string, options: TexLogOptions): LogMessage[] {
  const lines = joinBrokenLines(log);
  const files = new FileStack(options);
  const messages: LogMessage[] = [];
  const add = (level: LogMessage["level"], message: string, line?: number) => {
    const { file, isExact } = files.current();
    // A line number inside a package says nothing about the project file that loads it.
    const known = line !== undefined && isExact ? { line } : {};
    const next = { level, message: message.replace(/\s+/g, " ").trim(), file, ...known };
    const isRepeated = messages.some(
      (m) => m.message === next.message && m.file === next.file && m.line === next.line,
    );
    if (!isRepeated) messages.push(next);
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";

    if (line.startsWith("! ")) {
      if (/==> Fatal error occurred/.test(line)) continue;
      // The context goes on to the "l.12 …" line, which shows where TeX stopped.
      const context: string[] = [];
      while (i + 1 < lines.length && !lines[i + 1]!.startsWith("! ") && context.length < 40) {
        context.push(lines[++i]!);
        if (/^l\.\d+ |^\*\*\* /.test(lines[i]!)) break;
      }
      const at = context.map((l) => /^l\.(\d+) /.exec(l)?.[1]).find((n) => n !== undefined);
      const isFollowUp =
        /^! *Emergency stop/.test(line) && messages.some((m) => m.level === "error");
      if (!isFollowUp) add("error", errorMessage(line, context), at ? Number(at) : undefined);
      continue;
    }

    const warning = /^(?:LaTeX|Package|Class|pdfTeX)(?: [\w-]+)? [Ww]arning(?: \([^)]*\))?: /.exec(
      line,
    );
    if (warning) {
      const source = /^(?:Package|Class) ([\w-]+)/.exec(line)?.[1];
      let text = line.slice(warning[0].length);
      // "(hyperref)      the next line of the same message"
      const more = /^\([\w-]+\) {2,}/;
      while (more.test(lines[i + 1] ?? "")) text += ` ${lines[++i]!.replace(more, "")}`;
      if (NOISE.test(text)) continue;
      const at = /\bon input line (\d+)/.exec(text)?.[1];
      text = text.replace(/ on input line \d+/, "").replace(/\.\s*$/, "");
      const level = line.startsWith("LaTeX Font") ? "info" : "warning";
      add(level, source ? `${source}: ${text}` : text, at ? Number(at) : undefined);
      continue;
    }

    const box = /^(Overfull|Underfull) (\\[hv]box) \(([^)]*)\)(.*)$/.exec(line);
    if (box) {
      const at = /at lines? (\d+)/.exec(box[4] ?? "")?.[1];
      const level = box[1] === "Overfull" ? "warning" : "info";
      add(level, `${box[1]} ${box[2]} (${box[3]})`, at ? Number(at) : undefined);
      // The text of the box follows, up to an empty line. Its brackets are not files.
      if (box[2] === "\\hbox") while (i + 1 < lines.length && lines[i + 1]!.trim() !== "") i++;
      continue;
    }

    const character = /^Missing character: (.*)$/.exec(line);
    if (character) {
      add("warning", `Missing character: ${character[1]!.replace(/!$/, "")}`);
      continue;
    }

    files.read(line);
  }
  return messages;
}

/** The line of the command that asks for a file which TeX could not find, for such a message. */
export function findMissingFileLine(message: string, source: string): number | null {
  const name = /^File [`']([^`']+)' not found/.exec(message)?.[1];
  if (!name) return null;
  const base = name.replace(/\.[^./]+$/, "");
  const lines = source.split("\n").map((line) => line.replace(/(^|[^\\])%.*$/, "$1"));
  // "{name}", "{name.sty}", and "{one,name}" for packages
  const i = lines.findIndex((line) =>
    [...line.matchAll(/\{([^{}]*)\}/g)].some((group) =>
      group[1]!.split(",").some((part) => [name, base].includes(part.trim())),
    ),
  );
  return i === -1 ? null : i + 1;
}
