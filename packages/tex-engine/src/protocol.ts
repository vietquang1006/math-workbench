/**
 * Messages between the main thread and the compile worker.
 * The TeX engine runs in a Web Worker so that a compile never blocks typing.
 * There is no "cancel" message: TeX does not stop in the middle of a run, so the main thread
 * terminates the worker.
 */
import type { CompileRequest } from "@lw/core";

export interface EngineConfig {
  /** Folder of the BusyTeX files (see scripts/download-tex-assets.mjs), with no "/" at the end. */
  assetsBase: string;
  /** Server for the TeX Live files that are not in the base set, with no "/" at the end. */
  packageServer: string;
}

export type ToWorker =
  { type: "init"; config: EngineConfig } | { type: "compile"; id: number; request: CompileRequest };

/** What the engine gives back: the log is not parsed yet. `pdf` is null when TeX failed. */
export interface EngineResult {
  pdf: Uint8Array | null;
  log: string;
  ms: number;
}

export type FromWorker =
  | { type: "ready" }
  | { type: "progress"; message: string }
  | { type: "result"; id: number; result: EngineResult }
  | { type: "failed"; error: string };
