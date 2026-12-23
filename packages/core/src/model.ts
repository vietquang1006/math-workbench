/**
 * Domain model: the data that the app works with.
 * Plain types only. No storage, no UI, no TeX engine here.
 */

export type ProjectId = string & { readonly __brand: "ProjectId" };

/** A path inside a project, with "/" separators and no leading "/": "main.tex", "figures/tri.tex". */
export type FilePath = string;

export type TextFile = { kind: "text"; path: FilePath; content: string };
/** Images, fonts and other binary files (for \includegraphics). */
export type BinaryFile = { kind: "binary"; path: FilePath; data: Uint8Array; mime: string };
export type ProjectFile = TextFile | BinaryFile;

export type Engine = "pdflatex" | "xelatex" | "lualatex";

export interface ProjectMeta {
  id: ProjectId;
  name: string;
  /** The file that the TeX engine compiles. */
  mainFile: FilePath;
  engine: Engine;
  createdAt: number;
  updatedAt: number;
  /** Empty for local projects. Set when accounts and cloud storage are added. */
  ownerId?: string;
}

export interface Project {
  meta: ProjectMeta;
  files: ProjectFile[];
}
