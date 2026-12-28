/**
 * Ports: the interfaces that the app needs from the outside world.
 * Adapters (packages/storage-local, packages/tex-engine, later a cloud API) implement them.
 * The app depends only on these interfaces, so an adapter can change without UI changes.
 */
import type { Engine, FilePath, Project, ProjectFile, ProjectId, ProjectMeta } from "./model";

/** Where projects are kept: the browser now (IndexedDB), a server later. */
export interface ProjectRepository {
  list(): Promise<ProjectMeta[]>;
  get(id: ProjectId): Promise<Project | undefined>;
  /** Create or replace the whole project. */
  save(project: Project): Promise<void>;
  /** Change the name, engine or main file of an existing project; the files stay as they are. */
  saveMeta(meta: ProjectMeta): Promise<void>;
  /** Write one file and update the project's updatedAt. */
  saveFile(id: ProjectId, file: ProjectFile): Promise<void>;
  deleteFile(id: ProjectId, path: FilePath): Promise<void>;
  delete(id: ProjectId): Promise<void>;
}

export type DiagnosticLevel = "error" | "warning" | "info";

export interface Diagnostic {
  level: DiagnosticLevel;
  message: string;
  file?: FilePath;
  line?: number;
}

export interface CompileRequest {
  files: ProjectFile[];
  mainFile: FilePath;
  engine: Engine;
}

export type CompileResult =
  | { ok: true; pdf: Uint8Array; log: string; diagnostics: Diagnostic[]; ms: number }
  | { ok: false; log: string; diagnostics: Diagnostic[]; ms: number };

export interface CompileOptions {
  /** Abort = stop the engine. compile() then rejects with an "AbortError". */
  signal?: AbortSignal;
  /** Short messages for the user: "Loading the TeX engine… 40%". */
  onProgress?: (message: string) => void;
}

/** The TeX engine: BusyTeX in a web worker now, a compile server as a fallback later. */
export interface Compiler {
  /**
   * Compile a project. The first call loads the engine. One compile runs at a time.
   * Errors in the document are a result with ok: false. A rejected promise means that the engine
   * could not run (or was aborted); the next call starts it again.
   */
  compile(request: CompileRequest, options?: CompileOptions): Promise<CompileResult>;
  dispose(): void;
}
