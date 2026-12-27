import type { CompileRequest } from "@lw/core";
import type { PackageFile } from "./package-file-store";
import { TIKZ_FILES } from "./tikz-files";

/** tikz, and packages that load it. */
const USES_TIKZ =
  /^[^%\n]*\\usepackage\s*(?:\[[^\]]*\])?\s*\{[^}]*\b(?:tikz|tikz-cd|pgfplots|tkz-[a-z]+)\b/m;

/** Package files that the document needs for sure, so they can be downloaded at the same time. */
export function filesToPrefetch(request: CompileRequest): readonly string[] {
  const usesTikz = request.files.some((f) => f.kind === "text" && USES_TIKZ.test(f.content));
  return usesTikz ? TIKZ_FILES : [];
}

/** Download the files. One that fails is left out: TeX then asks for it again itself. */
export async function prefetch(
  server: string,
  keys: readonly string[],
  onProgress: (done: number) => void,
  load: typeof fetch = fetch,
): Promise<PackageFile[]> {
  let done = 0;
  const files = await Promise.all(
    keys.map(async (key) => {
      try {
        const response = await load(`${server}/${key}`);
        if (!response.ok) return [];
        return [{ key, contents: new Uint8Array(await response.arrayBuffer()) }];
      } catch {
        return [];
      } finally {
        onProgress(++done);
      }
    }),
  );
  return files.flat();
}
