import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CompileRequest } from "@lw/core";
import type { BusyTexFile, BusyTexPipeline } from "./busytex";
import { CompileSession } from "./compile-session";

const text = (s: string) => new TextEncoder().encode(s);
const PDF = text("%PDF");

/** A pretend engine: `tex` gets the input files and returns the files that a TeX run writes. */
function fakeEngine(tex: (input: Map<string, string>) => Record<string, string> | null) {
  const disk = new Map<string, Uint8Array>();
  const misses = new Set<string>();
  const runs: Map<string, string>[] = [];
  const module = {
    FS: {
      analyzePath: (path: string) => ({
        exists: disk.has(path) || [...disk.keys()].some((p) => p.startsWith(`${path}/`)),
      }),
      readFile: (path: string, o?: { encoding: "utf8" }) =>
        o ? new TextDecoder().decode(disk.get(path)) : disk.get(path),
      readdir: (dir: string) =>
        [...disk.keys()].filter((p) => p.startsWith(`${dir}/`)).map((p) => p.slice(dir.length + 1)),
    },
    kpse_remote_register: (name: string, format: number, contents: Uint8Array) =>
      void disk.set(`/tmp/texlive_remote/${format}_${name}`, contents),
    kpse_remote_register_misses: (keys: string[]) => {
      keys.forEach((k) => misses.add(k));
      disk.set("/tmp/texlive_remote/.misses.json", text(JSON.stringify([...misses])));
    },
  };
  const pipeline = {
    Module: Promise.resolve(module),
    project_dir: "/project",
    compile: vi.fn(async (files: BusyTexFile[]) => {
      for (const path of disk.keys()) if (path.startsWith("/project/")) disk.delete(path);
      const input = new Map(
        files.map((f) => [
          f.path,
          typeof f.contents === "string" ? f.contents : new TextDecoder().decode(f.contents),
        ]),
      );
      runs.push(input);
      const output = tex(input);
      for (const [path, s] of [...input, ...Object.entries(output ?? {})])
        disk.set(`/project/${path}`, text(s));
      return {
        pdf: output ? PDF : new Uint8Array(),
        logs: [
          { cmd: "pdflatex main.tex", log: "the log" },
          { cmd: "bibtex8 main.aux", log: "" },
        ],
      };
    }),
  };
  return {
    pipeline: pipeline as unknown as BusyTexPipeline,
    spy: pipeline.compile,
    runs,
    disk,
    misses,
  };
}

const request = (content: string, more: Partial<CompileRequest> = {}): CompileRequest => ({
  files: [{ kind: "text", path: "main.tex", content }],
  mainFile: "main.tex",
  engine: "pdflatex",
  ...more,
});

const store = {
  load: vi.fn(async () => ({
    files: [{ key: "26/tikz.sty", contents: text("tikz") }],
    misses: ["33/cmr10.vf"],
  })),
  saveFiles: vi.fn(async () => {}),
  saveMisses: vi.fn(async () => {}),
};
beforeEach(() => vi.clearAllMocks());
const sessionOf = (engine: ReturnType<typeof fakeEngine>) =>
  new CompileSession(engine.pipeline, store, "https://server");

/** LaTeX writes the labels to main.aux and reads them in the next run. */
const labels = (input: Map<string, string>) => ({
  "main.aux": [...(input.get("main.tex") ?? "").matchAll(/label\{(\w+)\}/g)]
    .map((m) => m[1])
    .join(),
});

describe("CompileSession", () => {
  it("runs TeX again only while the auxiliary files change", async () => {
    const engine = fakeEngine(labels);
    const session = sessionOf(engine);
    const first = await session.compile(request("\\label{a}"));
    expect(first).toMatchObject({ pdf: PDF, log: "the log" });
    expect(engine.runs).toHaveLength(2);

    await session.compile(request("\\label{a} edited"));
    expect(engine.runs).toHaveLength(3); // a small edit: one run
    expect(engine.runs[2]?.get("main.aux")).toBe("a");

    await session.compile(request("\\label{b}"));
    expect(engine.runs).toHaveLength(5);
  });

  it("stops after 4 runs when the auxiliary files never settle", async () => {
    let n = 0;
    const engine = fakeEngine(() => ({ "main.aux": String(n++) }));
    await sessionOf(engine).compile(request("x"));
    expect(engine.runs).toHaveLength(4);
  });

  it("tries again without the old auxiliary files when a compile fails", async () => {
    const engine = fakeEngine((input) =>
      input.get("main.aux") === "a" && !input.get("main.tex")?.includes("a") ? null : labels(input),
    );
    const session = sessionOf(engine);
    await session.compile(request("\\label{a}"));
    expect((await session.compile(request("\\lbel{b}"))).pdf).not.toBeNull();
  });

  it("gives pdf: null for a document with an error", async () => {
    const result = await sessionOf(fakeEngine(() => null)).compile(request("x"));
    expect(result).toMatchObject({ pdf: null, log: "the log" });
  });

  it("does not use the auxiliary files of another engine", async () => {
    const engine = fakeEngine(labels);
    const session = sessionOf(engine);
    await session.compile(request("\\label{a}"));
    await session.compile(request("\\label{a}", { engine: "xelatex" }));
    expect(engine.runs[2]?.has("main.aux")).toBe(false);
    expect(engine.spy.mock.lastCall?.[7 as 0]).toBe("xetex_bibtex8_dvipdfmx");
  });

  it("keeps shell escape off", async () => {
    const engine = fakeEngine(labels);
    await sessionOf(engine).compile(request("x"));
    expect((engine.spy.mock.lastCall as unknown[]).at(-1)).toBe(false);
  });

  it("gives saved package files back to the engine, and saves only new ones", async () => {
    const engine = fakeEngine(labels);
    const session = sessionOf(engine);
    await session.restorePackageFiles();
    expect(session.hasPackageFile("26/tikz.sty")).toBe(true);
    expect(engine.misses).toContain("33/cmr10.vf");

    engine.disk.set("/tmp/texlive_remote/26_my_file.sty", text("new"));
    await session.savePackageFiles(request("x"));
    expect(store.saveFiles).toHaveBeenLastCalledWith([
      { key: "26/my_file.sty", contents: text("new") },
    ]);
    await session.savePackageFiles(request("x"));
    expect(store.saveFiles).toHaveBeenLastCalledWith([]);
  });

  it("never asks the server for the project's own auxiliary files, and does not save their names", async () => {
    const engine = fakeEngine(labels);
    const session = sessionOf(engine);
    engine.disk.set("/tmp/texlive_remote/26_a.sty", text("a"));
    await session.compile(request("x"));
    expect(engine.misses).toContain("26/main.aux");
    engine.misses.add("33/cmr7.vf");
    await session.savePackageFiles(request("x"));
    expect(store.saveMisses).toHaveBeenLastCalledWith(["33/cmr7.vf"]);
  });
});
