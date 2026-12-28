import type { CompileRequest, Engine } from "@lw/core";
import type { BusyTexFile, BusyTexModule, BusyTexPipeline } from "./busytex";
import type { PackageFile, PackageFileStore } from "./package-file-store";
import { splitKey } from "./package-file-store";
import type { EngineResult } from "./protocol";

const DRIVER: Record<Engine, string> = {
  pdflatex: "pdftex_bibtex8",
  xelatex: "xetex_bibtex8_dvipdfmx",
  lualatex: "luahbtex_bibtex8",
};

const REMOTE_DIR = "/tmp/texlive_remote";
const REMOTE_MISSES = ".misses.json";
/** File type number of kpathsea for TeX sources. */
const TEX_FORMAT = 26;

/** Files that LaTeX writes in one run and reads in the next: references, contents, index, … */
const AUX_EXTENSIONS = [
  ...["aux", "toc", "lof", "lot", "out", "bbl", "bcf", "idx", "ind"],
  ...["nav", "snm", "vrb", "run.xml"],
];
const MAX_PASSES = 4;

type AuxFiles = Map<string, Uint8Array>;

function sameBytes(a: Uint8Array | undefined, b: Uint8Array): boolean {
  return a !== undefined && a.length === b.length && a.every((byte, i) => byte === b[i]);
}

function auxNames(request: CompileRequest): string[] {
  const own = new Set(request.files.map((f) => f.path));
  return request.files
    .filter((f) => f.path.endsWith(".tex"))
    .flatMap((f) => AUX_EXTENSIONS.map((ext) => f.path.replace(/tex$/, ext)))
    .filter((path) => !own.has(path));
}

/**
 * Runs compiles on one started engine.
 *
 * It decides itself how many TeX runs a compile needs: the auxiliary files of the last compile go
 * into the next one, and TeX runs again only when they changed. So a small edit needs one run.
 */
export class CompileSession {
  private aux: AuxFiles = new Map();
  private auxOwner = "";
  /** Package files that are in the store and in the engine. */
  private readonly known = new Set<string>();

  constructor(
    private readonly pipeline: BusyTexPipeline,
    private readonly store: Pick<PackageFileStore, "load" | "saveFiles" | "saveMisses">,
    private readonly packageServer: string,
  ) {}

  /** Give the engine the package files of earlier visits. */
  async restorePackageFiles(): Promise<void> {
    const { files, misses } = await this.store.load();
    await this.addPackageFiles(files);
    (await this.pipeline.Module).kpse_remote_register_misses(misses);
  }

  hasPackageFile(key: string): boolean {
    return this.known.has(key);
  }

  async addPackageFiles(files: PackageFile[]): Promise<void> {
    const module = await this.pipeline.Module;
    for (const { key, contents } of files) {
      const [format, name] = splitKey(key);
      module.kpse_remote_register(name, format, contents);
      this.known.add(key);
    }
  }

  async storePackageFiles(files: PackageFile[]): Promise<void> {
    await this.store.saveFiles(files);
  }

  async compile(request: CompileRequest): Promise<EngineResult> {
    const start = performance.now();
    const names = auxNames(request);
    // Without this, TeX asks the package server for "main.aux": slow, and it tells the server the
    // file names of the project.
    const ownMisses = names.map((path) => `${TEX_FORMAT}/${path}`);
    (await this.pipeline.Module).kpse_remote_register_misses(ownMisses);

    const owner = `${request.engine}:${request.mainFile}`;
    if (owner !== this.auxOwner) this.aux = new Map();
    this.auxOwner = owner;

    let result = await this.runUntilStable(request, names);
    if (!result.pdf && this.aux.size > 0) {
      // An old auxiliary file can be the cause, for example after a package was removed.
      this.aux = new Map();
      result = await this.runUntilStable(request, names);
    }
    if (!result.pdf) this.aux = new Map();
    return { ...result, ms: Math.round(performance.now() - start) };
  }

  private async runUntilStable(request: CompileRequest, names: string[]) {
    for (let pass = 1; ; pass++) {
      const result = await this.runOnce(request);
      const module = await this.pipeline.Module;
      const aux = this.readAux(module, names);
      const isStable =
        aux.size === this.aux.size &&
        [...aux].every(([path, contents]) => sameBytes(this.aux.get(path), contents));
      if (!result.pdf) return result;
      this.aux = aux;
      if (isStable || pass === MAX_PASSES) return result;
    }
  }

  private async runOnce(request: CompileRequest) {
    const files: BusyTexFile[] = request.files.map((f) => ({
      path: f.path,
      contents: f.kind === "text" ? f.content : f.data,
    }));
    for (const [path, contents] of this.aux) files.push({ path, contents });
    const { pdf, logs } = await this.pipeline.compile(
      files,
      request.mainFile,
      null, // BibTeX, Biber and MakeIndex: the engine finds out if the document needs them
      null,
      null,
      false, // no more runs inside the engine: runUntilStable() decides
      "silent",
      DRIVER[request.engine],
      [],
      this.packageServer,
      false, // shell escape is off: a document is untrusted input
    );
    const log = logs.findLast((entry) => /^\w*latex /.test(entry.cmd) && entry.log)?.log ?? "";
    return { pdf: pdf && pdf.length > 0 ? pdf : null, log };
  }

  private readAux({ FS }: BusyTexModule, names: string[]): AuxFiles {
    const aux: AuxFiles = new Map();
    for (const path of names) {
      const full = `${this.pipeline.project_dir}/${path}`;
      if (FS.analyzePath(full).exists) aux.set(path, FS.readFile(full));
    }
    return aux;
  }

  /** Keep the package files that the last compiles downloaded. */
  async savePackageFiles(request: CompileRequest): Promise<void> {
    const module = await this.pipeline.Module;
    const { FS } = module;
    if (!FS.analyzePath(REMOTE_DIR).exists) return;
    const added = FS.readdir(REMOTE_DIR)
      .filter((name) => !name.startsWith("."))
      .map((name) => ({ name, key: name.replace("_", "/") }))
      .filter(({ key }) => !this.known.has(key))
      .map(({ name, key }) => ({ key, contents: FS.readFile(`${REMOTE_DIR}/${name}`) }));
    for (const { key } of added) this.known.add(key);
    await this.store.saveFiles(added);

    module.kpse_remote_register_misses([]); // writes the list of all misses to a file
    const all = FS.readFile(`${REMOTE_DIR}/${REMOTE_MISSES}`, { encoding: "utf8" });
    const own = new Set(auxNames(request).map((path) => `${TEX_FORMAT}/${path}`));
    await this.store.saveMisses((JSON.parse(all) as string[]).filter((key) => !own.has(key)));
  }
}
