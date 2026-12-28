import type { CompileOptions, CompileRequest, CompileResult, Compiler } from "@lw/core";
import { findMissingFileLine, parseTexLog } from "@lw/latex-tools";
import type { EngineConfig, EngineResult, FromWorker, ToWorker } from "./protocol";

/** The parts of Worker that the compiler uses, so tests can pass a fake. */
export type EngineWorker = Pick<Worker, "postMessage" | "terminate"> & {
  onmessage: ((event: MessageEvent<FromWorker>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
};

export interface BusyTexOptions extends EngineConfig {
  createWorker?: () => EngineWorker;
  /** Throws an error with a message for the user when the engine files are not there. */
  checkAssets?: (assetsBase: string) => Promise<void>;
}

const createDefaultWorker = (): EngineWorker =>
  new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });

async function checkEngineFiles(assetsBase: string): Promise<void> {
  const response = await fetch(`${assetsBase}/busytex.js`, { method: "HEAD" });
  // Vite answers with index.html (status 200) for a file that does not exist.
  if (!response.ok || !response.headers.get("content-type")?.includes("javascript")) {
    throw new Error('The TeX engine files are missing. Run "pnpm assets" and try again.');
  }
}

const aborted = () => new DOMException("The compile was cancelled", "AbortError");

interface Engine {
  worker: EngineWorker;
  ready: Promise<void>;
}

/** Compiler adapter: BusyTeX (TeX Live 2026 in WebAssembly) in a Web Worker. */
export class BusyTexCompiler implements Compiler {
  private engine: Engine | null = null;
  private running: {
    id: number;
    resolve: (result: EngineResult) => void;
    reject: (reason: unknown) => void;
  } | null = null;
  private onProgress: (message: string) => void = () => {};
  private nextId = 1;

  constructor(private readonly options: BusyTexOptions) {}

  async compile(request: CompileRequest, options: CompileOptions = {}): Promise<CompileResult> {
    const { signal, onProgress = () => {} } = options;
    if (signal?.aborted) throw aborted();
    if (this.running) throw new Error("A compile is already running");
    this.onProgress = onProgress;

    const id = this.nextId++;
    const result = await new Promise<EngineResult>((resolve, reject) => {
      this.running = { id, resolve, reject };
      const onAbort = () => this.stop(aborted());
      signal?.addEventListener("abort", onAbort, { once: true });
      this.start()
        .then((worker) => {
          if (this.running?.id !== id) return; // aborted while the engine was loading
          onProgress("Compiling…");
          worker.postMessage({ type: "compile", id, request } satisfies ToWorker);
        })
        .catch((e: unknown) => {
          if (this.running?.id === id) this.stop(e);
        });
    }).finally(() => {
      if (this.running?.id === id) this.running = null;
    });

    const diagnostics = parseTexLog(result.log, {
      files: request.files.map((f) => f.path),
      mainFile: request.mainFile,
    });
    for (const d of diagnostics) {
      // TeX gives no line for a missing file: find the command that asks for it.
      const source = request.files.find((f) => f.path === d.file);
      if (d.line !== undefined || source?.kind !== "text") continue;
      const line = findMissingFileLine(d.message, source.content);
      if (line !== null) d.line = line;
    }
    const { pdf, log, ms } = result;
    if (pdf) return { ok: true, pdf, log, diagnostics, ms };
    if (!diagnostics.some((d) => d.level === "error")) {
      diagnostics.push({ level: "error", message: "TeX made no PDF. The log shows the details." });
    }
    return { ok: false, log, diagnostics, ms };
  }

  dispose(): void {
    this.stop(aborted());
  }

  private async start(): Promise<EngineWorker> {
    this.engine ??= this.createEngine();
    const { worker, ready } = this.engine;
    await ready;
    return worker;
  }

  private createEngine(): Engine {
    const { assetsBase, packageServer, createWorker, checkAssets } = this.options;
    const worker = (createWorker ?? createDefaultWorker)();
    const ready = new Promise<void>((resolve, reject) => {
      worker.onmessage = ({ data }) => {
        if (data.type === "ready") resolve();
        else if (data.type === "progress") this.onProgress(data.message);
        else if (data.type === "failed") this.stop(new Error(data.error));
        else if (data.id === this.running?.id) this.running.resolve(data.result);
      };
      worker.onerror = (e) => this.stop(new Error(e.message || "The TeX engine stopped"));
      (checkAssets ?? checkEngineFiles)(assetsBase).then(
        () =>
          worker.postMessage({
            type: "init",
            config: { assetsBase, packageServer },
          } satisfies ToWorker),
        reject,
      );
    });
    return { worker, ready };
  }

  /** End the worker: after an abort, and after a crash, because its memory can be damaged. */
  private stop(reason: unknown): void {
    this.engine?.worker.terminate();
    this.engine = null;
    const { running } = this;
    this.running = null;
    running?.reject(reason);
  }
}
