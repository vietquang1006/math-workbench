import { describe, expect, it } from "vitest";
import { findMathRegion } from "./math-region";

/** Put the cursor at "|" in the text. */
function at(marked: string) {
  const offset = marked.indexOf("|");
  return findMathRegion(marked.replace("|", ""), offset);
}

describe("findMathRegion: delimiters", () => {
  it.each([
    ["$a|b$", "$", "ab", false],
    ["$$a|b$$", "$$", "ab", true],
    [String.raw`\(a|b\)`, "\\(", "ab", false],
    [String.raw`\[a|b\]`, "\\[", "ab", true],
  ])("finds %s", (text, delimiter, body, display) => {
    expect(at(text)).toMatchObject({ delimiter, body, display, closed: true });
  });

  it.each([
    "equation",
    "equation*",
    "align",
    "align*",
    "gather",
    "gather*",
    "multline",
    "multline*",
  ])("finds the environment %s", (name) => {
    expect(at(`text\n\\begin{${name}}\n  x| = 1\n\\end{${name}}\ntext`)).toMatchObject({
      delimiter: "environment",
      environment: name,
      body: "\n  x = 1\n",
      display: true,
      closed: true,
    });
  });

  it("gives offsets that include the delimiters", () => {
    const text = "Let $x+1$ be";
    const region = findMathRegion(text, 6);
    expect(region && text.slice(region.from, region.to)).toBe("$x+1$");
  });
});

describe("findMathRegion: cursor position", () => {
  it.each([
    ["before the opening $", "a |$x$ b"],
    ["after the closing $", "a $x$| b"],
    ["inside the opening $$", "a $|$x$$ b"],
    ["inside the closing $$", "a $$x$|$ b"],
    ["inside the opening \\(", "a \\|(x\\) b"],
    ["inside \\begin{align}", "\\beg|in{align}x\\end{align}"],
    ["inside \\end{align}", "\\begin{align}x\\end{ali|gn}"],
  ])("accepts the cursor %s", (_name, text) => {
    expect(at(text)?.body).toBe("x");
  });

  it.each([
    ["in the text before", "a| $x$ b"],
    ["in the text after", "a $x$ |b"],
    ["between two formulas", "$x$ a|nd $y$"],
    ["in an empty document", "|"],
  ])("returns null %s", (_name, text) => {
    expect(at(text)).toBeNull();
  });

  it("chooses the right one of two formulas on a line", () => {
    expect(at("$x|$ and $y$")?.body).toBe("x");
    expect(at("$x$ and $y|$")?.body).toBe("y");
  });

  it("works at the start and at the end of the document", () => {
    expect(at("|$x$")?.body).toBe("x");
    expect(at("$x$|")?.body).toBe("x");
  });
});

describe("findMathRegion: escapes, comments, verbatim", () => {
  it("ignores an escaped dollar outside math", () => {
    expect(at(String.raw`costs \$5 a|nd \$6`)).toBeNull();
  });
  it("does not end at an escaped dollar inside math", () => {
    expect(at(String.raw`$a| + \$5$`)?.body).toBe(String.raw`a + \$5`);
  });
  it("reads \\\\$ as a line break and a delimiter", () => {
    expect(at(String.raw`text \\$x|$`)?.body).toBe("x");
  });
  it("does not read \\\\[2pt] as \\[", () => {
    expect(at(String.raw`line \\[2pt] te|xt`)).toBeNull();
    expect(at(String.raw`\[a \\[2pt] b|\]`)?.body).toBe(String.raw`a \\[2pt] b`);
  });
  it("ignores a formula in a comment", () => {
    expect(at("% a $x|$ b\ntext")).toBeNull();
  });
  it("ignores a single dollar in a comment", () => {
    expect(at("% costs 5$\nte|xt $x$")).toBeNull();
  });
  it("does not read an escaped percent as a comment", () => {
    expect(at(String.raw`5\% of $x|$`)?.body).toBe("x");
  });
  it("skips a closing delimiter in a comment inside math", () => {
    expect(at("$$a| % b $$\n+ c$$")?.body).toBe("a % b $$\n+ c");
  });
  it("returns null in a comment inside math, but not on the next line", () => {
    expect(at("\\[\na % no|te\nb\\]")).toBeNull();
    expect(at("\\[\na % note\nb|\\]")).not.toBeNull();
  });
  it("ignores \\verb", () => {
    expect(at(String.raw`\verb|$x$| then`.replace(/\|/g, "+").replace("x", "x|"))).toBeNull();
  });
  it("ignores verbatim environments, also with blank lines", () => {
    expect(at("\\begin{verbatim}\n$a\n\n$b|\n\\end{verbatim}")).toBeNull();
    expect(at("\\begin{verbatim}\n$a\n\\end{verbatim}\n$x|$")?.body).toBe("x");
  });
});

describe("findMathRegion: nesting", () => {
  it("returns the whole formula around cases", () => {
    const body = String.raw`f = \begin{cases} 1 & x \\ 0 & y \end{cases}`;
    expect(at(`\\[${body.replace("1", "1|")}\\]`)?.body).toBe(body);
  });
  it("does not make a region of cases alone", () => {
    expect(at(String.raw`\begin{cases} 1| \end{cases}`)).toBeNull();
  });
  it("keeps an inner formula in \\text as part of the outer one", () => {
    expect(at(String.raw`$a \text{ if $b$ } c|$`)?.body).toBe(String.raw`a \text{ if $b$ } c`);
  });
  it("finds math inside a text environment", () => {
    expect(at(String.raw`\begin{center}$x|$\end{center}`)?.body).toBe("x");
  });
});

describe("findMathRegion: open formulas", () => {
  it.each([
    [String.raw`$\frac{1}{|`, "$", String.raw`\frac{1}{`],
    ["$$x|", "$$", "x"],
    [String.raw`\(x|`, "\\(", "x"],
    [String.raw`\[x|`, "\\[", "x"],
    [String.raw`\begin{align}x|`, "environment", "x"],
  ])("finds %s", (text, delimiter, body) => {
    expect(at(text)).toMatchObject({ delimiter, body, closed: false });
  });
  it("stops at the end of the paragraph", () => {
    expect(at("$x| + 1\n\nNext $y$")).toMatchObject({ body: "x + 1", closed: false });
    expect(at("$x + 1\n\nNext| $y$")).toBeNull();
    expect(at("$x + 1\n  \nNext $y|$")).toMatchObject({ body: "y", closed: true });
  });
  it("stops at the end of the paragraph with Windows line breaks", () => {
    expect(at("$x|\r\n\r\nNext $y$")).toMatchObject({ body: "x", closed: false });
  });
  it("stops at an \\end that does not belong to the formula", () => {
    expect(at("$x|\n\\end{document}")).toMatchObject({ body: "x\n", closed: false });
  });
  it("closes at $ also when a brace is still open", () => {
    expect(at(String.raw`$\frac{1}{|$ and more`)).toMatchObject({
      body: String.raw`\frac{1}{`,
      closed: true,
    });
  });
  it("reads $$ as an empty open display formula", () => {
    expect(at("$$|")).toMatchObject({ delimiter: "$$", body: "", closed: false });
  });
});
