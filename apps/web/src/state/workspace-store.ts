/**
 * UI state for the open project (Zustand store).
 * The store keeps what the screen shows; the repository keeps what is saved.
 * Actions take the services as an argument, so the store does not know which adapters exist.
 */
import { create } from "zustand";
import {
  createProject,
  findFile,
  isTextFile,
  upsertFile,
  type CompileResult,
  type FilePath,
  type Project,
} from "@lw/core";
import type { Services } from "../app/services";

type CompileState =
  { status: "idle" } | { status: "running" } | { status: "done"; result: CompileResult };

interface WorkspaceState {
  project: Project | null;
  activePath: FilePath | null;
  compile: CompileState;
  loadError: string | null;

  /** Open the newest project, or create a starter project on first use. */
  openLastOrCreate(services: Services): Promise<void>;
  setActivePath(path: FilePath): void;
  /** Change the active text file. Saving is debounced by the caller. */
  editActive(content: string): void;
  /** Save the active file, or the file at `path` (a file that was active before). */
  saveActive(services: Services, path?: FilePath): Promise<void>;
  runCompile(services: Services): Promise<void>;
}

export const useWorkspace = create<WorkspaceState>((set, get) => ({
  project: null,
  activePath: null,
  compile: { status: "idle" },
  loadError: null,

  async openLastOrCreate({ projects }) {
    try {
      const [latest] = await projects.list();
      let project = latest ? await projects.get(latest.id) : undefined;
      if (!project) {
        project = createProject("My first project");
        await projects.save(project);
      }
      set({ project, activePath: project.meta.mainFile, loadError: null });
    } catch (e) {
      set({ loadError: e instanceof Error ? e.message : String(e) });
    }
  },

  setActivePath(path) {
    set({ activePath: path });
  },

  editActive(content) {
    const { project, activePath } = get();
    if (!project || !activePath) return;
    set({ project: upsertFile(project, { kind: "text", path: activePath, content }) });
  },

  async saveActive({ projects }, path) {
    const { project, activePath } = get();
    const target = path ?? activePath;
    if (!project || !target) return;
    const file = findFile(project, target);
    if (file) await projects.saveFile(project.meta.id, file);
  },

  async runCompile({ compiler }) {
    const { project } = get();
    if (!project) return;
    set({ compile: { status: "running" } });
    await compiler.init();
    const result = await compiler.compile({
      files: project.files,
      mainFile: project.meta.mainFile,
      engine: project.meta.engine,
    });
    set({ compile: { status: "done", result } });
  },
}));

function textAt(project: Project | null, path: FilePath | null | undefined): string | null {
  if (!project || !path) return null;
  const f = findFile(project, path);
  return isTextFile(f) ? f.content : null;
}

export const selectActiveText = (s: WorkspaceState): string | null =>
  textAt(s.project, s.activePath);

export const selectMainText = (s: WorkspaceState): string | null =>
  textAt(s.project, s.project?.meta.mainFile);
