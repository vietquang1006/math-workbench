/** The compile worker: loads BusyTeX and answers the messages of BusyTexCompiler. */
import type { BusyTexPipeline } from "./busytex";
import { CompileSession } from "./compile-session";
import { PackageFileStore } from "./package-file-store";
import { filesToPrefetch, prefetch } from "./prefetch";
import type { EngineConfig, FromWorker, ToWorker } from "./protocol";

declare const self: DedicatedWorkerGlobalScope & {
  BusytexPipeline: new (...args: unknown[]) => BusyTexPipeline;
};

const post = (message: FromWorker, transfer: Transferable[] = []) =>
  self.postMessage(message, transfer);
const fail = (e: unknown) =>
  post({ type: "failed", error: e instanceof Error ? e.message : String(e) });

// The engine prints much debug text, with whole documents in it.
console.log = () => {};
self.addEventListener("unhandledrejection", (e) => fail(e.reason));

/**
 * BusyTeX consists of classic scripts that share global variables. This worker is a module, and a
 * module has no importScripts(): run them in the global scope with an indirect eval.
 */
async function loadScript(url: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url} (HTTP ${response.status})`);
  const code = await response.text();
  (0, eval)(`${code}\n//# sourceURL=${url}`);
}

function onPrint(message: string): void {
  const progress = /^Downloading data\.\.\. \((\d+)\/(\d+)\)/.exec(message);
  if (!progress) return;
  const percent = Math.round((100 * Number(progress[1])) / Number(progress[2]));
  post({ type: "progress", message: `Loading TeX… ${percent}%` });
}

/** The engine downloads missing package files with XMLHttpRequest: tell the user which one. */
function reportDownloads(packageServer: string): void {
  const open = XMLHttpRequest.prototype.open as (...args: unknown[]) => void;
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...args: unknown[]) {
    const url = String(args[1]);
    if (url.startsWith(packageServer)) {
      const name = decodeURIComponent(url.slice(url.lastIndexOf("/") + 1));
      post({ type: "progress", message: `Looking for ${name}…` });
    }
    open.apply(this, args);
  };
}

async function start({ assetsBase, packageServer }: EngineConfig): Promise<CompileSession> {
  reportDownloads(packageServer);
  post({ type: "progress", message: "Loading TeX…" });
  await loadScript(`${assetsBase}/busytex_biber.js`);
  await loadScript(`${assetsBase}/busytex_pipeline.js`);
  const pipeline = new self.BusytexPipeline(
    `${assetsBase}/busytex.js`,
    `${assetsBase}/busytex.wasm`,
    [],
    [`${assetsBase}/texlive-basic.js`],
    [],
    onPrint,
    () => {},
    true,
    loadScript,
    `${assetsBase}/biber.js`,
    `${assetsBase}/biber.wasm`,
    `${assetsBase}/biber.data`,
  );
  const session = new CompileSession(
    pipeline,
    await PackageFileStore.open(packageServer),
    packageServer,
  );
  await session.restorePackageFiles();
  return session;
}

let packageServer = "";

async function download(engine: CompileSession, keys: string[]): Promise<void> {
  const files = await prefetch(packageServer, keys, (done) =>
    post({ type: "progress", message: `Downloading packages… ${done}/${keys.length}` }),
  );
  await engine.addPackageFiles(files);
  await engine.storePackageFiles(files);
  post({ type: "progress", message: "Compiling…" });
}

let session: Promise<CompileSession> | null = null;

self.onmessage = async ({ data }: MessageEvent<ToWorker>) => {
  try {
    if (data.type === "init") {
      packageServer = data.config.packageServer;
      session = start(data.config);
      await session;
      post({ type: "ready" });
      return;
    }
    if (!session) throw new Error("The engine is not started");
    const engine = await session;
    const missing = filesToPrefetch(data.request).filter((key) => !engine.hasPackageFile(key));
    if (missing.length > 0) await download(engine, missing);
    const result = await engine.compile(data.request);
    post({ type: "result", id: data.id, result }, result.pdf ? [result.pdf.buffer] : []);
    await engine.savePackageFiles(data.request).catch(console.warn);
  } catch (e) {
    fail(e);
  }
};
