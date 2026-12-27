import { useWorkspace, type CompileState } from "../../state/workspace-store";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function statusText(compile: CompileState): string {
  switch (compile.status) {
    case "idle":
      return "Not compiled";
    case "running":
      return compile.message;
    case "crashed":
      return "Compile did not run";
    case "done": {
      const count = (level: string) => compile.diagnostics.filter((d) => d.level === level).length;
      if (!compile.ok) return `Failed: ${plural(count("error"), "error")}`;
      const warnings = count("warning");
      const time = `${(compile.ms / 1000).toFixed(1)} s`;
      return warnings > 0 ? `OK (${time}), ${plural(warnings, "warning")}` : `OK (${time})`;
    }
  }
}

export function CompileStatus() {
  const compile = useWorkspace((s) => s.compile);
  const isBad = compile.status === "crashed" || (compile.status === "done" && !compile.ok);
  return (
    <span role="status" aria-label="Compile status" className={isBad ? "status bad" : "status"}>
      {statusText(compile)}
    </span>
  );
}
