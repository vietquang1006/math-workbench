/**
 * ProjectRepository adapter for the browser, on IndexedDB (through the small "idb" wrapper).
 *
 * Two object stores:
 *   projects: key = project id,          value = ProjectMeta
 *   files:    key = [projectId, path],   value = StoredFile (index "byProject" on projectId)
 * One record per file, so saving one file does not rewrite the whole project.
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

type StoredFile = ProjectFile & { projectId: ProjectId };

interface WorkbenchDB extends DBSchema {
  projects: { key: string; value: ProjectMeta };
  files: { key: [string, string]; value: StoredFile; indexes: { byProject: string } };
}

const DB_VERSION = 1;

export class IndexedDbProjectRepository implements ProjectRepository {
  private readonly db: Promise<IDBPDatabase<WorkbenchDB>>;

  constructor(dbName = "latex-workbench") {
    this.db = openDB<WorkbenchDB>(dbName, DB_VERSION, {
      upgrade(db, oldVersion) {
        // Each schema change gets a new "if (oldVersion < N)" block. Never edit an old block.
        if (oldVersion < 1) {
          db.createObjectStore("projects", { keyPath: "id" });
          const files = db.createObjectStore("files", { keyPath: ["projectId", "path"] });
          files.createIndex("byProject", "projectId");
        }
      },
    });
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

  async saveFile(id: ProjectId, file: ProjectFile): Promise<void> {
    const db = await this.db;
    const tx = db.transaction(["projects", "files"], "readwrite");
    const meta = await tx.objectStore("projects").get(id);
    if (!meta) throw new Error(`No project ${id}`);
    await tx.objectStore("files").put({ ...file, projectId: id });
    await tx.objectStore("projects").put({ ...meta, updatedAt: Date.now() });
    await tx.done;
  }

  async deleteFile(id: ProjectId, path: FilePath): Promise<void> {
    await (await this.db).delete("files", [id, path]);
  }

  async delete(id: ProjectId): Promise<void> {
    const db = await this.db;
    const tx = db.transaction(["projects", "files"], "readwrite");
    const keys = await tx.objectStore("files").index("byProject").getAllKeys(id);
    await Promise.all(keys.map((k) => tx.objectStore("files").delete(k)));
    await tx.objectStore("projects").delete(id);
    await tx.done;
  }
}

function stripProjectId(f: StoredFile): ProjectFile {
  const { projectId: _projectId, ...file } = f;
  return file as ProjectFile;
}
