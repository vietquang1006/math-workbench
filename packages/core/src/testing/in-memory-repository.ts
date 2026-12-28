import type { FilePath, Project, ProjectFile, ProjectId, ProjectMeta } from "../model";
import type { ProjectRepository } from "../ports";
import { upsertFile } from "../project";

/** A ProjectRepository kept in memory. For unit tests and UI tests only. */
export class InMemoryProjectRepository implements ProjectRepository {
  private readonly projects = new Map<ProjectId, Project>();

  async list(): Promise<ProjectMeta[]> {
    return [...this.projects.values()].map((p) => p.meta).sort((a, b) => b.updatedAt - a.updatedAt);
  }
  async get(id: ProjectId): Promise<Project | undefined> {
    return structuredClone(this.projects.get(id));
  }
  async save(project: Project): Promise<void> {
    this.projects.set(project.meta.id, structuredClone(project));
  }
  async saveMeta(meta: ProjectMeta): Promise<void> {
    const p = this.projects.get(meta.id);
    if (!p) throw new Error(`No project ${meta.id}`);
    this.projects.set(meta.id, { ...p, meta: { ...meta } });
  }
  async saveFile(id: ProjectId, file: ProjectFile): Promise<void> {
    const p = this.projects.get(id);
    if (!p) throw new Error(`No project ${id}`);
    this.projects.set(id, upsertFile(p, structuredClone(file)));
  }
  async deleteFile(id: ProjectId, path: FilePath): Promise<void> {
    const p = this.projects.get(id);
    if (p) this.projects.set(id, { ...p, files: p.files.filter((f) => f.path !== path) });
  }
  async delete(id: ProjectId): Promise<void> {
    this.projects.delete(id);
  }
}
