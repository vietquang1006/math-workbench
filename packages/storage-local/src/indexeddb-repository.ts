/**
 * ProjectRepository adapter for the browser, on IndexedDB (through the small "idb" wrapper).
 *
 * Two object stores:
 *   projects: key = project id,          value = ProjectMeta
 *   files:    key = [projectId, path],   value = StoredFile (index "byProject" on projectId)
 * One record per file, so saving one file does not rewrite the whole project.
 *
 * saveFile() first keeps a copy in localStorage, so a page that closes loses nothing: see PendingSaves.
 */
import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type {
  FilePath,
  Project,
  ProjectFile,
  ProjectId,
  ProjectMeta,
  ProjectRepository,
} from "@lw/core";
import { browserStorage, PendingSaves } from "./pending-saves";

type StoredFile = ProjectFile & { projectId: ProjectId };

interface WorkbenchDB extends DBSchema {
  projects: { key: string; value: ProjectMeta };
  files: { key: [string, string]; value: StoredFile; indexes: { byProject: string } };
}

const DB_VERSION = 1;

export class IndexedDbProjectRepository implements ProjectRepository {
  private readonly db: Promise<IDBPDatabase<WorkbenchDB>>;

  private readonly pending: PendingSaves;

  constructor(dbName = "latex-workbench", storage: Storage | null = browserStorage()) {
    this.pending = new PendingSaves(`${dbName}.pending-save.`, storage);
    const opened = openDB<WorkbenchDB>(dbName, DB_VERSION, {
      upgrade(db, oldVersion) {
        // Each schema change gets a new "if (oldVersion < N)" block. Never edit an old block.
        if (oldVersion < 1) {
          db.createObjectStore("projects", { keyPath: "id" });
          const files = db.createObjectStore("files", { keyPath: ["projectId", "path"] });
          files.createIndex("byProject", "projectId");
        }
      },
    });
    // Every method waits for this, so nobody reads a file before its last save is restored.
    this.db = opened.then(async (db) => {
      await this.restorePendingSaves(db);
      return db;
    });
  }

  private async restorePendingSaves(db: IDBPDatabase<WorkbenchDB>): Promise<void> {
    for (const { save, remove } of this.pending.all()) {
      try {
        // False when the project was deleted: the copy has no use then.
        await putFile(db, save.projectId, save.file);
        remove();
      } catch (e) {
        // Keep the copy for the next start. The other projects must still open.
        console.error("Could not restore an unfinished save", e);
      }
    }
  }

  async list(): Promise<ProjectMeta[]> {
    const all = await (await this.db).getAll("projects");
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async get(id: ProjectId): Promise<Project | undefined> {
    const db = await this.db;
    const meta = await db.get("projects", id);
    if (!meta) return undefined;
    const stored = await db.getAllFromIndex("files", "byProject", id);
    const files = stored.map(stripProjectId).sort((a, b) => a.path.localeCompare(b.path));
    return { meta, files };
  }

  async save(project: Project): Promise<void> {
    this.pending.removeProject(project.meta.id);
    const db = await this.db;
    const tx = db.transaction(["projects", "files"], "readwrite");
    const filesStore = tx.objectStore("files");
    const oldKeys = await filesStore.index("byProject").getAllKeys(project.meta.id);
    await Promise.all(oldKeys.map((k) => filesStore.delete(k)));
    await Promise.all(
      project.files.map((f) => filesStore.put({ ...f, projectId: project.meta.id })),
    );
    await tx.objectStore("projects").put(project.meta);
    await tx.done;
  }

  async saveMeta(meta: ProjectMeta): Promise<void> {
    const tx = (await this.db).transaction("projects", "readwrite");
    const exists = (await tx.store.getKey(meta.id)) !== undefined;
    if (exists) await tx.store.put(meta);
    await tx.done;
    if (!exists) throw new Error(`No project ${meta.id}`);
  }

  async saveFile(id: ProjectId, file: ProjectFile): Promise<void> {
    // Before the first "await": this line runs even when the page is about to close.
    const removeCopy = file.kind === "text" ? this.pending.add({ projectId: id, file }) : null;
    const saved = await putFile(await this.db, id, file);
    removeCopy?.();
    if (!saved) throw new Error(`No project ${id}`);
  }

  async deleteFile(id: ProjectId, path: FilePath): Promise<void> {
    this.pending.remove(id, path);
    await (await this.db).delete("files", [id, path]);
  }

  async delete(id: ProjectId): Promise<void> {
    this.pending.removeProject(id);
    const db = await this.db;
    const tx = db.transaction(["projects", "files"], "readwrite");
    const keys = await tx.objectStore("files").index("byProject").getAllKeys(id);
    await Promise.all(keys.map((k) => tx.objectStore("files").delete(k)));
    await tx.objectStore("projects").delete(id);
    await tx.done;
  }
}

/** Write one file and the new updatedAt. Returns false when the project does not exist. */
async function putFile(
  db: IDBPDatabase<WorkbenchDB>,
  id: ProjectId,
  file: ProjectFile,
): Promise<boolean> {
  const tx = db.transaction(["projects", "files"], "readwrite");
  const meta = await tx.objectStore("projects").get(id);
  if (meta) {
    await tx.objectStore("files").put({ ...file, projectId: id });
    await tx.objectStore("projects").put({ ...meta, updatedAt: Date.now() });
  }
  await tx.done;
  return meta !== undefined;
}

function stripProjectId(f: StoredFile): ProjectFile {
  const { projectId: _projectId, ...file } = f;
  return file as ProjectFile;
}
