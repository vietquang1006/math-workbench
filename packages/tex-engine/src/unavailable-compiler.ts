import type { CompileRequest, CompileResult, Compiler } from "@lw/core";

/**
 * A Compiler that never compiles. For tests of the parts of the app that do not need TeX.
 */
export class UnavailableCompiler implements Compiler {
  async compile(_request: CompileRequest): Promise<CompileResult> {
    return {
      ok: false,
      log: "",
      diagnostics: [{ level: "error", message: "No TeX engine is available." }],
      ms: 0,
    };
  }

  dispose(): void {}
}
