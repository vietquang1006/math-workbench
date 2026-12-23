/**
 * Messages between the main thread and the compile worker (step 2).
 * The TeX engine runs in a Web Worker so that a compile never blocks typing.
 * Every request has an id; the worker answers with the same id.
 */
import type { CompileRequest, CompileResult } from "@lw/core";

export type ToWorker =
  | { type: "init"; id: number; assetsBase: string }
  | { type: "compile"; id: number; request: CompileRequest }
  | { type: "cancel"; id: number };

export type FromWorker =
  | { type: "progress"; id: number; message: string }
  | { type: "ready"; id: number }
  | { type: "result"; id: number; result: CompileResult }
  | { type: "failed"; id: number; error: string };
