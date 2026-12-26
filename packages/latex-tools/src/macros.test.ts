import { describe, expect, it } from "vitest";
import { extractMacros, extractPreamble } from "./macros";

describe("extractMacros", () => {
  it.each([
    ["\\newcommand", String.raw`\newcommand{\R}{\mathbb{R}}`],
    ["\\newcommand*", String.raw`\newcommand*{\R}{\mathbb{R}}`],
    ["\\newcommand with no braces", String.raw`\newcommand\R{\mathbb{R}}`],
    ["\\renewcommand", String.raw`\renewcommand{\R}{\mathbb{R}}`],
    ["\\providecommand", String.raw`\providecommand{\R}{\mathbb{R}}`],
    ["\\def", String.raw`\def\R{\mathbb{R}}`],
    ["spaces and line breaks", "\\newcommand {\\R}\n  {\\mathbb{R}}"],
  ])("reads %s", (_name, tex) => {
    expect(extractMacros(tex)).toEqual({ "\\R": "\\mathbb{R}" });
  });

  it("reads \\DeclareMathOperator and its starred form", () => {
    expect(
      extractMacros(
        String.raw`\DeclareMathOperator{\rank}{rank}\DeclareMathOperator*{\argmax}{arg\,max}`,
      ),
    ).toEqual({
      "\\rank": String.raw`\operatorname{rank}`,
      "\\argmax": String.raw`\operatorname*{arg\,max}`,
    });
  });

  it("reads arguments and nested braces", () => {
    expect(
      extractMacros(String.raw`\newcommand{\half}[1]{\frac{#1}{2}} \def\pair#1#2{(#1,#2)}`),
    ).toEqual({ "\\half": String.raw`\frac{#1}{2}`, "\\pair": "(#1,#2)" });
  });

  it("still reads an argument that the body does not use", () => {
    expect(extractMacros(String.raw`\newcommand{\first}[2]{#1}`)).toEqual({
      "\\first": String.raw`#1\@secondoftwo{#2}{}`,
    });
  });

  it("uses the last definition", () => {
    expect(extractMacros(String.raw`\def\x{a}\renewcommand{\x}{b}`)).toEqual({ "\\x": "b" });
  });

  it.each([
    ["comments", String.raw`% \newcommand{\R}{x}`],
    ["an optional default argument", String.raw`\newcommand{\R}[1][n]{x^#1}`],
    ["delimited \\def arguments", String.raw`\def\R#1,#2;{x}`],
    ["a body that is not closed", String.raw`\newcommand{\R}{\mathbb{R}`],
    ["a name that is not a command", String.raw`\newcommand{R}{x}`],
    ["other commands", String.raw`\usepackage{amsmath}\definecolor{a}{b}{c}`],
  ])("skips %s", (_name, tex) => {
    expect(extractMacros(tex)).toEqual({});
  });

  it("goes on after a definition that it cannot read", () => {
    expect(extractMacros("\\newcommand{\\a}[1][n]{x}\n\\newcommand{\\b}{y}")).toEqual({
      "\\b": "y",
    });
  });
});

describe("extractPreamble", () => {
  it("stops at \\begin{document}", () => {
    expect(extractPreamble("a\n\\begin{document}\nb")).toBe("a\n");
  });
  it("ignores \\begin{document} in a comment", () => {
    expect(extractPreamble("% \\begin{document}\na\\begin{document}")).toBe(
      "% \\begin{document}\na",
    );
  });
  it("returns the whole text of a file with no document environment", () => {
    expect(extractPreamble("\\section{A}")).toBe("\\section{A}");
  });
});
