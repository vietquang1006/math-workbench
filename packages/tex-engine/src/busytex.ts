/** Types for the parts of the BusyTeX scripts (plain JavaScript) that the worker uses. */

export interface BusyTexFile {
  path: string;
  contents: string | Uint8Array;
}

export interface BusyTexModule {
  FS: {
    analyzePath(path: string): { exists: boolean };
    readFile(path: string): Uint8Array;
    readFile(path: string, options: { encoding: "utf8" }): string;
    readdir(path: string): string[];
  };
  /** Give the engine a package file. `format` is the file type number of kpathsea (26 = TeX). */
  kpse_remote_register(name: string, format: number, contents: Uint8Array): void;
  /** Names ("26/main.aux") that the engine must not ask the package server for. */
  kpse_remote_register_misses(keys: string[]): void;
}

export interface BusyTexLog {
  cmd: string;
  log: string;
}

export interface BusyTexPipeline {
  Module: Promise<BusyTexModule>;
  project_dir: string;
  compile(
    files: BusyTexFile[],
    mainFile: string,
    bibtex: boolean | null,
    biber: boolean | null,
    makeindex: boolean | null,
    rerun: boolean | null,
    verbose: "silent",
    driver: string,
    dataPackages: string[],
    packageServer: string,
    shellEscape: boolean,
  ): Promise<{ pdf: Uint8Array | null; logs: BusyTexLog[] }>;
}
