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
  type Diagnostic,
  type Engine,
  type FilePath,
  type Project,
} from "@lw/core";
import type { Services } from "../app/services";

export type CompileState =
  | { status: "idle" }
  | { status: "running"; message: string }
  | { status: "done"; ok: boolean; ms: number; diagnostics: Diagnostic[]; log: string }
  /** The engine itself did not run: files are missing, or it stopped. */
  | { status: "crashed"; error: string };

/** A place in a file that the editor must show. */
export interface EditorTarget {
  path: FilePath;
  line: number;
}

/** A compile that gives no sign for so long is stuck, for example in an endless macro loop. */
const STUCK_AFTER_MS = 20_000;

/** The project that opens now. React StrictMode asks twice: without this, it creates two projects. */
let opening: Promise<void> | null = null;

/** The running compile. Not in the store, because the screen does not show it. */
let running: { abort: AbortController; lastSign: number; next: boolean } | null = null;

export interface WorkspaceState {
  project: Project | null;
  activePath: FilePath | null;
  compile: CompileState;
  /** The last good PDF. It stays when a later compile fails. */
  pdf: Uint8Array | null;
  target: EditorTarget | null;
  loadError: string | null;
  /** What could not be saved ("main.tex") -> why. A later good save of the same thing removes it. */
  saveErrors: Readonly<Record<string, string>>;

  /** Open the newest project, or create a starter project on first use. */
  openLastOrCreate(services: Services): Promise<void>;
  setActivePath(path: FilePath): void;
  /** Change the active text file. Saving is debounced by the caller. */
  editActive(content: string): void;
  /** Save the active file, or the file at `path` (a file that was active before). */
  saveActive(services: Services, path?: FilePath): Promise<void>;
  setEngine(services: Services, engine: Engine): Promise<void>;
  /** Compile the newest text. While a compile runs, the newest text waits for its end. */
  runCompile(services: Services): Promise<void>;
  cancelCompile(): void;
  /** Open a file at a line. Does nothing for a file that is not in the project. */
  goTo(path: FilePath, line: number): void;
  targetReached(): void;
}

/** A new text waits: stop the running compile, but only when it gives no sign any more. */
function stopWhenStuck(run: NonNullable<typeof running>): void {
  const silence = Date.now() - run.lastSign;
  if (silence >= STUCK_AFTER_MS) run.abort.abort();
  else window.setTimeout(() => running === run && stopWhenStuck(run), STUCK_AFTER_MS - silence);
}

const messageOf = (e: unknown): string => (e instanceof Error ? e.message : String(e));

export const useWorkspace = create<WorkspaceState>((set, get) => ({
  project: null,
  activePath: null,
  compile: { status: "idle" },
  pdf: null,
  target: null,
  loadError: null,
  saveErrors: {},

  openLastOrCreate(services) {
    opening ??= open(services).finally(() => (opening = null));
    return opening;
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
    if (file) await trySave(target, () => projects.saveFile(project.meta.id, file));
  },

  async setEngine({ projects }, engine) {
    const { project } = get();
    if (!project) return;
    const meta = { ...project.meta, engine, updatedAt: Date.now() };
    set({ project: { ...project, meta } });
    await trySave("the TeX engine setting", () => projects.saveMeta(meta));
  },

  async runCompile(services) {
    if (running) {
      running.next = true;
      stopWhenStuck(running);
      return;
    }
    const { project } = get();
    if (!project) return;

    const run = { abort: new AbortController(), lastSign: Date.now(), next: false };
    running = run;
    set({ compile: { status: "running", message: "Starting…" } });
    let outcome: Partial<WorkspaceState>;
    try {
      const result = await services.compiler.compile(
        { files: project.files, mainFile: project.meta.mainFile, engine: project.meta.engine },
        {
          signal: run.abort.signal,
          onProgress(message) {
            run.lastSign = Date.now();
            set({ compile: { status: "running", message } });
          },
        },
      );
      const { ok, ms, diagnostics, log } = result;
      const compile = { status: "done", ok, ms, diagnostics, log } as const;
      outcome = result.ok ? { compile, pdf: result.pdf } : { compile };
    } catch (e) {
      outcome = run.abort.signal.aborted
        ? { compile: { status: "idle" } }
        : { compile: { status: "crashed", error: messageOf(e) } };
    }
    running = null;
    // Another project can be open now.
    if (get().project?.meta.id !== project.meta.id) outcome = { compile: { status: "idle" } };
    // The errors of an old text would only flash before the next result.
    if (run.next && outcome.compile?.status === "done" && !outcome.compile.ok) outcome = {};
    set(outcome);
    if (run.next) await get().runCompile(services);
  },

  cancelCompile() {
    if (!running) return;
    running.next = false;
    running.abort.abort();
  },

  goTo(path, line) {
    if (isTextFile(get().project?.files.find((f) => f.path === path))) {
      set({ activePath: path, target: { path, line } });
    }
  },

  targetReached() {
    set({ target: null });
  },
}));

async function open({ projects }: Services): Promise<void> {
  try {
    const [latest] = await projects.list();
    let project = latest ? await projects.get(latest.id) : undefined;
    if (!project) {
      project = createProject("My first project");
      await projects.save(project);
    }
    useWorkspace.setState({ project, activePath: project.meta.mainFile, loadError: null });
  } catch (e) {
    useWorkspace.setState({ loadError: messageOf(e) });
  }
}

/** Run a save. A failure goes to `saveErrors`, so the user sees it. */
async function trySave(what: string, save: () => Promise<void>): Promise<void> {
  let error: string | null = null;
  try {
    await save();
  } catch (e) {
    error = messageOf(e);
  }
  const { [what]: old, ...others } = useWorkspace.getState().saveErrors;
  if (error !== null) useWorkspace.setState({ saveErrors: { ...others, [what]: error } });
  else if (old !== undefined) useWorkspace.setState({ saveErrors: others });
}

function textAt(project: Project | null, path: FilePath | null | undefined): string | null {
  if (!project || !path) return null;
  const f = findFile(project, path);
  return isTextFile(f) ? f.content : null;
}

export const selectActiveText = (s: WorkspaceState): string | null =>
  textAt(s.project, s.activePath);

export const selectMainText = (s: WorkspaceState): string | null =>
  textAt(s.project, s.project?.meta.mainFile);
