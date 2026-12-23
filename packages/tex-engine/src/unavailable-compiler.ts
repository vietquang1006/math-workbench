import type { CompileRequest, CompileResult, Compiler } from "@lw/core";

/**
 * Placeholder Compiler until the BusyTeX worker is built (step 2).
 * It keeps the app runnable and shows where the real engine plugs in.
 */
export class UnavailableCompiler implements Compiler {
  async init(): Promise<void> {}

  async compile(_request: CompileRequest): Promise<CompileResult> {
    return {
      ok: false,
      log: "",
      diagnostics: [{ level: "info", message: "The TeX engine is added in step 2." }],
      ms: 0,
    };
  }

  dispose(): void {}
}
