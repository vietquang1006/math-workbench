import { describe, expect, it, vi } from "vitest";
import type { CompileRequest } from "@lw/core";
import { PackageFileStore } from "./package-file-store";
import { filesToPrefetch, prefetch } from "./prefetch";

const SERVER = "https://server";
const DAY = 24 * 60 * 60 * 1000;

function fakeCache(): Cache {
  const items = new Map<string, Response>();
  return {
    keys: async () => [...items.keys()].map((url) => ({ url })),
    match: async (url: string) => items.get(url)?.clone(),
    put: async (url: string, response: Response) => void items.set(url, response),
  } as unknown as Cache;
}

describe("PackageFileStore", () => {
  it("keeps files, also with special characters in the name", async () => {
    const cache = fakeCache();
    const files = [
      { key: "26/tikz.sty", contents: new Uint8Array([1, 2]) },
      { key: "3/a+b c.tfm", contents: new Uint8Array([3]) },
    ];
    await new PackageFileStore(SERVER, cache).saveFiles(files);
    expect((await new PackageFileStore(SERVER, cache).load()).files).toEqual(files);
  });

  it("forgets a missing name after 7 days", async () => {
    const cache = fakeCache();
    let now = 0;
    const open = () => new PackageFileStore(SERVER, cache, () => now);
    const store = open();
    await store.saveMisses(["33/old.vf"]);
    now = 3 * DAY;
    await store.saveMisses(["33/old.vf", "33/new.vf"]);
    now = 6 * DAY;
    expect((await open().load()).misses).toEqual(["33/old.vf", "33/new.vf"]);
    now = 8 * DAY;
    expect((await open().load()).misses).toEqual(["33/new.vf"]);
  });

  it("works with no storage", async () => {
    const store = new PackageFileStore(SERVER, null);
    await store.saveFiles([{ key: "26/a.sty", contents: new Uint8Array() }]);
    await store.saveMisses(["26/b.sty"]);
    expect(await store.load()).toEqual({ files: [], misses: [] });
  });
});

describe("prefetch", () => {
  const request = (content: string): CompileRequest => ({
    files: [{ kind: "text", path: "main.tex", content }],
    mainFile: "main.tex",
    engine: "pdflatex",
  });

  it.each([
    ["\\usepackage{tikz}", true],
    ["\\usepackage[a]{amsmath, tikz}", true],
    ["\\usepackage{tkz-euclide}", true],
    ["% \\usepackage{tikz}", false],
    ["\\usepackage{amsmath} tikz", false],
  ])("%s -> %s", (content, expected) => {
    expect(filesToPrefetch(request(content)).length > 0).toBe(expected);
  });

  it("leaves out files that fail", async () => {
    const load = vi.fn(async (url: string) => {
      if (url.endsWith("broken")) throw new TypeError("offline");
      return new Response("x", { status: url.endsWith("missing") ? 404 : 200 });
    });
    const onProgress = vi.fn();
    const keys = ["26/ok", "26/missing", "26/broken"];
    const files = await prefetch(SERVER, keys, onProgress, load as unknown as typeof fetch);
    expect(files.map((f) => f.key)).toEqual(["26/ok"]);
    expect(onProgress).toHaveBeenLastCalledWith(3);
  });
});
