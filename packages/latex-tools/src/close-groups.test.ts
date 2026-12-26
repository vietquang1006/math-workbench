import { describe, expect, it } from "vitest";
import { closeOpenGroups } from "./close-groups";

describe("closeOpenGroups", () => {
  it.each([
    ["", ""],
    [String.raw`\frac{1}{2}`, String.raw`\frac{1}{2}`],
    [String.raw`\left( x \right)`, String.raw`\left( x \right)`],
    [String.raw`\begin{cases} a \end{cases}`, String.raw`\begin{cases} a \end{cases}`],
  ])("keeps a complete formula: %s", (tex, expected) => {
    expect(closeOpenGroups(tex)).toBe(expected);
  });

  it.each([
    ["a brace", String.raw`\frac{1}{`, String.raw`\frac{1}{}`],
    ["two braces", String.raw`\sqrt{\frac{1`, String.raw`\sqrt{\frac{1}}`],
    ["\\left", String.raw`\left( x`, String.raw`\left( x\right.`],
    ["\\left with no delimiter", String.raw`\left`, String.raw`\left.\right.`],
    ["an environment", String.raw`\begin{cases} a`, String.raw`\begin{cases} a\end{cases}`],
    [
      "nested groups in the correct order",
      String.raw`\begin{cases} \left( \sqrt{x`,
      String.raw`\begin{cases} \left( \sqrt{x}\right.\end{cases}`,
    ],
  ])("closes %s", (_name, tex, expected) => {
    expect(closeOpenGroups(tex)).toBe(expected);
  });

  it.each([
    [
      "\\end",
      String.raw`\begin{cases} \sqrt{x \end{cases}`,
      String.raw`\begin{cases} \sqrt{x }\end{cases}`,
    ],
    ["\\right", String.raw`\left( \sqrt{x \right)`, String.raw`\left( \sqrt{x }\right)`],
    ["}", String.raw`\sqrt{\left( x}`, String.raw`\sqrt{\left( x\right.}`],
  ])("closes an inner group before the outer %s", (_name, tex, expected) => {
    expect(closeOpenGroups(tex)).toBe(expected);
  });

  it("does not count escaped braces", () => {
    expect(closeOpenGroups(String.raw`\{ a`)).toBe(String.raw`\{ a`);
    expect(closeOpenGroups(String.raw`{ a \}`)).toBe(String.raw`{ a \}}`);
  });
  it("does not read \\leftarrow as \\left", () => {
    expect(closeOpenGroups(String.raw`a \leftarrow b`)).toBe(String.raw`a \leftarrow b`);
  });
  it("completes \\right with no delimiter", () => {
    expect(closeOpenGroups(String.raw`\left( x \right`)).toBe(String.raw`\left( x \right.`);
  });
  it("drops a half-typed command at the end", () => {
    expect(closeOpenGroups("x \\")).toBe("x ");
    expect(closeOpenGroups("x \\\\")).toBe("x \\\\");
    expect(closeOpenGroups(String.raw`x \begin{cas`)).toBe("x ");
    expect(closeOpenGroups(String.raw`\begin{cases} a \end{cas`)).toBe(
      String.raw`\begin{cases} a \end{cases}`,
    );
  });
  it("keeps the closers out of a comment", () => {
    expect(closeOpenGroups("{a % }")).toBe("{a % }\n}");
  });
  it("leaves an extra closer for KaTeX to report", () => {
    expect(closeOpenGroups("a}")).toBe("a}");
  });
});
