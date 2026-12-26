import { describe, expect, it } from "vitest";
import { toKatexSource } from "./katex-source";
import { findMathRegion } from "./math-region";

function source(tex: string): string {
  const region = findMathRegion(tex, 0);
  if (!region) throw new Error("no formula");
  return toKatexSource(region);
}

describe("toKatexSource", () => {
  it.each([
    ["align", "aligned"],
    ["align*", "aligned"],
    ["gather", "gathered"],
    ["gather*", "gathered"],
    ["multline", "gathered"],
  ])("maps %s to %s", (name, inner) => {
    expect(source(String.raw`\begin{${name}} a \\ b \end{${name}}`)).toBe(
      String.raw`\begin{${inner}}a \\ b\end{${inner}}`,
    );
  });

  it.each(["$ x $", "$$ x $$", "\\[ x \\]", "\\begin{equation}\nx\n\\end{equation}"])(
    "gives the plain body for %s",
    (tex) => {
      expect(source(tex)).toBe("x");
    },
  );

  it("removes labels and numbering commands", () => {
    expect(source(String.raw`\begin{align}\label{eq:{a}}a\nonumber\\b\notag\end{align}`)).toBe(
      String.raw`\begin{aligned}a\\b\end{aligned}`,
    );
  });
  it("does not remove longer command names", () => {
    expect(source(String.raw`$\labelsep \notagx$`)).toBe(String.raw`\labelsep \notagx`);
  });
  it("drops a label that is only half typed", () => {
    expect(source("\\begin{equation}\\label{eq:a\nx")).toBe("x");
  });
  it("removes comments, but not \\%", () => {
    expect(source("\\[a % note }\n  + 5\\%\\]")).toBe("a + 5\\%");
  });
  it("closes open groups inside the environment", () => {
    expect(source(String.raw`\begin{align*} a &= \frac{1}{`)).toBe(
      String.raw`\begin{aligned}a &= \frac{1}{}\end{aligned}`,
    );
  });
  it("gives an empty string for an empty formula", () => {
    expect(source("\\begin{align}\n\\end{align}")).toBe("");
  });
});
