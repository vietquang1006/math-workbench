/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findMissingFileLine, joinBrokenLines, parseTexLog } from "./tex-log";

/** Logs of the real engine (pdfLaTeX, TeX Live 2026). */
const LONG_NAME =
  "a-folder-with-a-long-name/another-folder-with-a-long-name/the-chapter-(final)-version.tex";
const options = { mainFile: "main.tex", files: ["main.tex", "chapters/one.tex", LONG_NAME] };
const parseFixture = (name: string) =>
  parseTexLog(readFileSync(new URL(`./fixtures/${name}.txt`, import.meta.url), "utf8"), options);
const parse = (log: string) => parseTexLog(log, options);

describe("parseTexLog: real logs", () => {
  it.each([
    ["frac", { message: "Missing } inserted", file: "main.tex", line: 6 }],
    ["undefcmd", { message: "Undefined command \\foo", file: "main.tex", line: 6 }],
    [
      "input-error",
      { message: "Undefined command \\badcommand", file: "chapters/one.tex", line: 3 },
    ],
    ["longname", { message: "Undefined command \\alsobad", file: LONG_NAME, line: 3 }],
    ["missing-image", { message: "File `nope' not found", file: "main.tex", line: 5 }],
    ["missing-input", { message: "File `nofile.tex' not found", file: "main.tex" }],
    [
      "missing-package",
      { message: "File `thispackagedoesnotexist.sty' not found", file: "main.tex" },
    ],
    ["eof", { message: "File ended while scanning use of \\textbf", file: "main.tex" }],
  ])("gives the one error of %s", (name, error) => {
    expect(parseFixture(name)).toEqual([{ level: "error", ...error }]);
  });

  it("gives the warnings", () => {
    const file = "main.tex";
    expect(parseFixture("warnings")).toEqual([
      { level: "warning", message: "Label `a' multiply defined", file },
      { level: "warning", message: "Reference `nope' on page 1 undefined", file, line: 4 },
      { level: "warning", message: "Citation `none' on page 1 undefined", file, line: 4 },
      { level: "warning", message: "Overfull \\hbox (172.5pt too wide)", file, line: 6 },
      { level: "warning", message: "Overfull \\hbox (303.33618pt too wide)", file, line: 8 },
    ]);
  });

  it("gives nothing for a clean log with many packages", () => {
    expect(parseFixture("clean")).toEqual([]);
  });
});

describe("parseTexLog: special cases", () => {
  it("gives no line for an error inside a package", () => {
    expect(
      parse("(./main.tex (/texlive/x/foo.sty\n! Undefined control sequence.\nl.120 \\bar\n"),
    ).toEqual([{ level: "error", message: "Undefined command \\bar", file: "main.tex" }]);
  });

  it("goes back to the outer file when an inner file closes", () => {
    const log = "(./main.tex (./chapters/one.tex) [1]\n! Undefined control sequence.\nl.9 \\bar\n";
    expect(parse(log)).toMatchObject([{ file: "main.tex", line: 9 }]);
  });

  it("does not read the brackets in a box text as files", () => {
    const log =
      "(./main.tex (./chapters/one.tex\nOverfull \\hbox (9.0pt too wide) in paragraph at lines 2--3\n" +
      "[]\\OT1/cmr/m/n/10 a ) b ) c\n []\n\n! Undefined control sequence.\nl.5 \\bar\n";
    expect(parse(log)).toMatchObject([{ line: 2 }, { file: "chapters/one.tex", line: 5 }]);
  });

  it("joins the lines of a package warning", () => {
    const log =
      "Package hyperref Warning: Token not allowed in a PDF string (Unicode):\n" +
      "(hyperref)                removing `math shift' on input line 12.\n";
    expect(parse(log)).toEqual([
      {
        level: "warning",
        message: "hyperref: Token not allowed in a PDF string (Unicode): removing `math shift'",
        file: "main.tex",
        line: 12,
      },
    ]);
  });

  it("explains a document with no \\end{document}", () => {
    expect(
      parse(
        "(./main.tex)\n! Emergency stop.\n<*> main.tex\n\n*** (job aborted, no legal \\end found)\n",
      ),
    ).toMatchObject([{ message: "The document ends before \\end{document}" }]);
  });

  it("reports the same message once", () => {
    const warning = "LaTeX Warning: Citation `a' on page 1 undefined on input line 4.\n";
    expect(parse(warning + warning)).toHaveLength(1);
  });
});

describe("joinBrokenLines", () => {
  it("joins after 79 bytes, not after 79 characters only", () => {
    const line = "é".repeat(39) + "x"; // 40 characters, 79 bytes
    expect(joinBrokenLines(`${line}\nrest`)).toEqual([`${line}rest`]);
    expect(joinBrokenLines(`${"x".repeat(78)}\nnext`)).toHaveLength(2);
  });
  it("does not join a new message to a line that is 79 characters long", () => {
    expect(joinBrokenLines(`${"x".repeat(79)}\n! Error`)).toHaveLength(2);
  });
});

describe("findMissingFileLine", () => {
  const source =
    "\\documentclass{article}\n% \\input{nope}\n\\usepackage{tikz, foo}\n\\input{nope}";
  it.each([
    ["File `foo.sty' not found", 3],
    ["File `nope.tex' not found", 4],
    ["File `other.tex' not found", null],
    ["Undefined command \\foo", null],
  ])("%s -> %s", (message, line) => {
    expect(findMissingFileLine(message, source)).toBe(line);
  });
});
