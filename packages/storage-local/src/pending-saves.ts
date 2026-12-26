import type { FilePath, ProjectId, TextFile } from "@lw/core";

export interface PendingSave {
  projectId: ProjectId;
  file: TextFile;
}

/**
 * Copies of the text files whose save has not finished yet.
 *
 * IndexedDB is asynchronous: when a page closes or reloads, the browser stops a write that is still
 * running. localStorage is synchronous, so a copy written there first always survives. The copy is
 * removed when IndexedDB has the data; the next start restores the copies that are left.
 */
export class PendingSaves {
  constructor(
    private readonly prefix: string,
    /** Null when the browser blocks storage: saving then works without this protection. */
    private readonly storage: Storage | null,
  ) {}

  private key(projectId: ProjectId, path: FilePath): string {
    return this.prefix + JSON.stringify([projectId, path]);
  }

  /** Keep a copy. Returns the function that removes it, unless a newer copy has replaced it. */
  add(save: PendingSave): () => void {
    const key = this.key(save.projectId, save.file.path);
    const value = JSON.stringify(save);
    try {
      this.storage?.setItem(key, value);
    } catch {
      // Storage is full. An older copy must not stay: it would replace newer text at the next start.
      this.storage?.removeItem(key);
    }
    return () => {
      if (this.storage?.getItem(key) === value) this.storage.removeItem(key);
    };
  }

  remove(projectId: ProjectId, path: FilePath): void {
    this.storage?.removeItem(this.key(projectId, path));
  }

  removeProject(projectId: ProjectId): void {
    for (const { save, remove } of this.all()) if (save.projectId === projectId) remove();
  }

  all(): { save: PendingSave; remove: () => void }[] {
    const { storage } = this;
    if (!storage) return [];
    const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i));
    return keys.flatMap((key) => {
      const value = key?.startsWith(this.prefix) ? storage.getItem(key) : null;
      if (key === null || value === null) return [];
      const remove = () => {
        if (storage.getItem(key) === value) storage.removeItem(key);
      };
      try {
        return [{ save: JSON.parse(value) as PendingSave, remove }];
      } catch {
        remove();
        return [];
      }
    });
  }
}

/** The browser's localStorage, or null when it is blocked or does not exist (Node). */
export function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
