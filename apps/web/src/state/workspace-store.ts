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
  saveActive(services: Services): Promise<void>;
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

  async saveActive({ projects }) {
    const { project, activePath } = get();
    if (!project || !activePath) return;
    const file = findFile(project, activePath);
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

export const selectActiveText = (s: WorkspaceState): string | null => {
  if (!s.project || !s.activePath) return null;
  const f = findFile(s.project, s.activePath);
  return isTextFile(f) ? f.content : null;
};
