/** Pure helpers for projects. Easy to unit-test because they have no side effects. */
import type { FilePath, Project, ProjectFile, ProjectId, TextFile } from "./model";

export const STARTER_TEX = String.raw`\documentclass{article}
\usepackage{amsmath,amssymb}
\usepackage{tikz}

\title{Untitled}
\begin{document}
\maketitle

The area of a triangle is $S = \frac{1}{2}ab\sin C$.

\begin{equation}
  a^2 = b^2 + c^2 - 2bc\cos A
\end{equation}

\end{document}
`;

export function newProjectId(): ProjectId {
  return crypto.randomUUID() as ProjectId;
}

export function createProject(name: string, now: number = Date.now()): Project {
  return {
    meta: {
      id: newProjectId(),
      name: name.trim() || "Untitled",
      mainFile: "main.tex",
      engine: "pdflatex",
      createdAt: now,
      updatedAt: now,
    },
    files: [{ kind: "text", path: "main.tex", content: STARTER_TEX }],
  };
}

/** Normalise a user-typed path: "/a//b/./c.tex" -> "a/b/c.tex". Throws on ".." and empty names. */
export function normalizePath(input: string): FilePath {
  const parts = input
    .replace(/\\/g, "/")
    .split("/")
    .filter((p) => p !== "" && p !== ".");
  if (parts.length === 0) throw new Error("Empty file path");
  if (parts.includes("..")) throw new Error(`".." is not allowed in a file path: ${input}`);
  return parts.join("/");
}

export function findFile(project: Project, path: FilePath): ProjectFile | undefined {
  return project.files.find((f) => f.path === path);
}

/** Return a new project with the file added or replaced (the input is not changed). */
export function upsertFile(project: Project, file: ProjectFile, now: number = Date.now()): Project {
  const files = project.files.filter((f) => f.path !== file.path);
  files.push(file);
  files.sort((a, b) => a.path.localeCompare(b.path));
  return { meta: { ...project.meta, updatedAt: now }, files };
}

export function isTextFile(file: ProjectFile | undefined): file is TextFile {
  return file?.kind === "text";
}
