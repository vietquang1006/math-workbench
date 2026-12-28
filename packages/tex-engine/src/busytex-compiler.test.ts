import { describe, expect, it, vi } from "vitest";
import type { CompileRequest } from "@lw/core";
import { BusyTexCompiler, type EngineWorker } from "./busytex-compiler";
import type { EngineResult, FromWorker, ToWorker } from "./protocol";

const request: CompileRequest = {
  files: [{ kind: "text", path: "main.tex", content: "\\documentclass{article}\n\\input{nope}" }],
  mainFile: "main.tex",
  engine: "pdflatex",
};
const good: EngineResult = { pdf: new Uint8Array([1]), log: "", ms: 5 };

class FakeWorker implements EngineWorker {
  onmessage: EngineWorker["onmessage"] = null;
  onerror: EngineWorker["onerror"] = null;
  terminate = vi.fn();
  received: ToWorker[] = [];
  constructor(private readonly answer: (message: ToWorker, worker: FakeWorker) => void) {}
  postMessage(message: ToWorker) {
    this.received.push(message);
    queueMicrotask(() => this.answer(message, this));
  }
  send(data: FromWorker) {
    this.onmessage?.({ data } as MessageEvent<FromWorker>);
  }
}

function setup(onCompile: (id: number, worker: FakeWorker, n: number) => void) {
  const workers: FakeWorker[] = [];
  let compiles = 0;
  const compiler = new BusyTexCompiler({
    assetsBase: "/core",
    packageServer: "https://server",
    checkAssets: async () => {},
    createWorker: () => {
      const worker = new FakeWorker((message, w) => {
        if (message.type === "init") w.send({ type: "ready" });
        else onCompile(message.id, w, ++compiles);
      });
      workers.push(worker);
      return worker;
    },
  });
  return { compiler, workers };
}
const answer = (result: EngineResult) => (id: number, w: FakeWorker) =>
  w.send({ type: "result", id, result });

describe("BusyTexCompiler", () => {
  it("starts the engine once for many compiles", async () => {
    const { compiler, workers } = setup(answer(good));
    expect(await compiler.compile(request)).toEqual({
      ok: true,
      pdf: good.pdf,
      log: "",
      diagnostics: [],
      ms: 5,
    });
    await compiler.compile(request);
    expect(workers).toHaveLength(1);
    expect(workers[0]?.received.map((m) => m.type)).toEqual(["init", "compile", "compile"]);
  });

  it("gives the errors of the log, and finds the line of a missing file", async () => {
    const log = "(./main.tex\n! LaTeX Error: File `nope.tex' not found.\n";
    const { compiler } = setup(answer({ pdf: null, log, ms: 1 }));
    expect(await compiler.compile(request)).toMatchObject({
      ok: false,
      diagnostics: [{ level: "error", file: "main.tex", line: 2 }],
    });
  });

  it("always gives an error when there is no PDF", async () => {
    const { compiler } = setup(answer({ pdf: null, log: "", ms: 1 }));
    expect((await compiler.compile(request)).diagnostics).toMatchObject([{ level: "error" }]);
  });

  it("reports progress", async () => {
    const { compiler } = setup((id, w) => {
      w.send({ type: "progress", message: "Looking for tikz.sty…" });
      w.send({ type: "result", id, result: good });
    });
    const onProgress = vi.fn();
    await compiler.compile(request, { onProgress });
    expect(onProgress.mock.calls.flat()).toEqual(["Compiling…", "Looking for tikz.sty…"]);
  });

  it("ends the worker on abort, and the next compile starts a new one", async () => {
    const abort = new AbortController();
    const { compiler, workers } = setup((id, w, n) => {
      if (n === 1) abort.abort();
      else w.send({ type: "result", id, result: good });
    });
    await expect(compiler.compile(request, { signal: abort.signal })).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(workers[0]?.terminate).toHaveBeenCalled();
    expect((await compiler.compile(request)).ok).toBe(true);
    expect(workers).toHaveLength(2);
  });

  it("starts again after a crash", async () => {
    const { compiler, workers } = setup((id, w, n) =>
      w.send(
        n === 1 ? { type: "failed", error: "out of memory" } : { type: "result", id, result: good },
      ),
    );
    await expect(compiler.compile(request)).rejects.toThrow("out of memory");
    expect((await compiler.compile(request)).ok).toBe(true);
    expect(workers).toHaveLength(2);
  });

  it("explains missing engine files, and works when they are there later", async () => {
    let isInstalled = false;
    const compiler = new BusyTexCompiler({
      assetsBase: "/core",
      packageServer: "https://server",
      checkAssets: async () => {
        if (!isInstalled) throw new Error('Run "pnpm assets"');
      },
      createWorker: () =>
        new FakeWorker((m, w) =>
          m.type === "init" ? w.send({ type: "ready" }) : answer(good)(m.id, w),
        ),
    });
    await expect(compiler.compile(request)).rejects.toThrow("pnpm assets");
    isInstalled = true;
    expect((await compiler.compile(request)).ok).toBe(true);
  });

  it("refuses a second compile while one runs", async () => {
    const { compiler } = setup(() => {});
    const first = compiler.compile(request);
    await expect(compiler.compile(request)).rejects.toThrow("already running");
    compiler.dispose();
    await expect(first).rejects.toMatchObject({ name: "AbortError" });
  });
});
