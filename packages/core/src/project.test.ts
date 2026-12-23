import { describe, expect, it } from "vitest";
import { createProject, findFile, normalizePath, upsertFile } from "./project";

describe("normalizePath", () => {
  it("removes extra slashes and dots", () => {
    expect(normalizePath("/figures//./tri.tex")).toBe("figures/tri.tex");
    expect(normalizePath("a\\b.tex")).toBe("a/b.tex");
  });
  it("rejects '..' and empty paths", () => {
    expect(() => normalizePath("../secret")).toThrow();
    expect(() => normalizePath("//")).toThrow();
  });
});

describe("createProject", () => {
  it("makes a project with a main.tex", () => {
    const p = createProject("  Notes ", 1000);
    expect(p.meta.name).toBe("Notes");
    expect(p.meta.mainFile).toBe("main.tex");
    expect(p.meta.createdAt).toBe(1000);
    expect(findFile(p, "main.tex")?.kind).toBe("text");
  });
  it("uses 'Untitled' for an empty name", () => {
    expect(createProject("   ").meta.name).toBe("Untitled");
  });
});

describe("upsertFile", () => {
  it("adds and replaces files without changing the input", () => {
    const p = createProject("x", 1);
    const p2 = upsertFile(p, { kind: "text", path: "a.tex", content: "A" }, 2);
    const p3 = upsertFile(p2, { kind: "text", path: "a.tex", content: "B" }, 3);
    expect(p.files).toHaveLength(1);
    expect(p3.files.map((f) => f.path)).toEqual(["a.tex", "main.tex"]);
    expect(findFile(p3, "a.tex")).toMatchObject({ content: "B" });
    expect(p3.meta.updatedAt).toBe(3);
  });
});
