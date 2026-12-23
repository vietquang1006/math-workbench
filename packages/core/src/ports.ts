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

/** The TeX engine: BusyTeX in a web worker now, a compile server as a fallback later. */
export interface Compiler {
  /** Load the engine. Safe to call more than once. */
  init(onProgress?: (message: string) => void): Promise<void>;
  compile(request: CompileRequest, signal?: AbortSignal): Promise<CompileResult>;
  dispose(): void;
}
