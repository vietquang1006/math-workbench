import "fake-indexeddb/auto"; // an in-memory IndexedDB for Node tests
import { describe, expect, it } from "vitest";
import { createProject, upsertFile } from "@lw/core";
import { IndexedDbProjectRepository } from "./indexeddb-repository";

const freshRepo = () => new IndexedDbProjectRepository(`test-${crypto.randomUUID()}`);

describe("IndexedDbProjectRepository", () => {
  it("saves and loads a project with its files", async () => {
    const repo = freshRepo();
    const p = upsertFile(createProject("A"), {
      kind: "binary",
      path: "img/a.png",
      data: new Uint8Array([1, 2, 3]),
      mime: "image/png",
    });
    await repo.save(p);
    const back = await repo.get(p.meta.id);
    expect(back?.meta.name).toBe("A");
    expect(back?.files.map((f) => f.path)).toEqual(["img/a.png", "main.tex"]);
    expect(back?.files[0]).toMatchObject({ kind: "binary", data: new Uint8Array([1, 2, 3]) });
  });

  it("save() replaces the old file list", async () => {
    const repo = freshRepo();
    const p = upsertFile(createProject("A"), { kind: "text", path: "old.tex", content: "" });
    await repo.save(p);
    await repo.save({ ...p, files: p.files.filter((f) => f.path !== "old.tex") });
    expect((await repo.get(p.meta.id))?.files.map((f) => f.path)).toEqual(["main.tex"]);
  });

  it("saveFile() writes one file and updates updatedAt", async () => {
    const repo = freshRepo();
    const p = createProject("A", 1);
    await repo.save(p);
    await repo.saveFile(p.meta.id, { kind: "text", path: "main.tex", content: "changed" });
    const back = await repo.get(p.meta.id);
    expect(back?.files[0]).toMatchObject({ content: "changed" });
    expect(back?.meta.updatedAt).toBeGreaterThan(1);
  });

  it("saveMeta() changes the settings and keeps the files", async () => {
    const repo = freshRepo();
    const p = createProject("A");
    await repo.save(p);
    await repo.saveMeta({ ...p.meta, engine: "xelatex" });
    const back = await repo.get(p.meta.id);
    expect(back?.meta.engine).toBe("xelatex");
    expect(back?.files).toEqual(p.files);
    await expect(repo.saveMeta(createProject("B").meta)).rejects.toThrow("No project");
  });

  it("lists newest first, and deletes projects with their files", async () => {
    const repo = freshRepo();
    const a = createProject("A", 1);
    const b = createProject("B", 2);
    await repo.save(a);
    await repo.save(b);
    expect((await repo.list()).map((m) => m.name)).toEqual(["B", "A"]);
    await repo.delete(b.meta.id);
    expect(await repo.get(b.meta.id)).toBeUndefined();
    expect((await repo.list()).map((m) => m.name)).toEqual(["A"]);
  });
});

/** The parts of localStorage that the adapter uses. `limit` = most characters in one value. */
function fakeStorage(limit = Infinity): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    key: (i) => [...items.keys()][i] ?? null,
    getItem: (k) => items.get(k) ?? null,
    setItem(k, v) {
      if (v.length > limit) throw new DOMException("full", "QuotaExceededError");
      items.set(k, v);
    },
    removeItem: (k) => void items.delete(k),
    clear: () => items.clear(),
  };
}

describe("saves that the page did not finish", () => {
  const main = (content: string) => ({ kind: "text", path: "main.tex", content }) as const;

  /** A saved project, and a copy of localStorage as it was in the middle of a save. */
  async function closedDuringSave() {
    const name = `test-${crypto.randomUUID()}`;
    const project = createProject("A", 1);
    await new IndexedDbProjectRepository(name, null).save(project);

    const storage = fakeStorage();
    const neverOpens = new IndexedDbProjectRepository(name, storage);
    Object.assign(neverOpens, { db: new Promise(() => {}) }); // the page closes: no write happens
    void neverOpens.saveFile(project.meta.id, main("last words"));
    return { name, project, id: project.meta.id, storage };
  }

  const contentOf = async (repo: IndexedDbProjectRepository, id: Parameters<typeof repo.get>[0]) =>
    (await repo.get(id))?.files[0];

  it("restores them at the next start", async () => {
    const { name, id, storage } = await closedDuringSave();
    expect(storage).toHaveLength(1);
    const next = new IndexedDbProjectRepository(name, storage);
    expect(await contentOf(next, id)).toMatchObject({ content: "last words" });
    expect(storage).toHaveLength(0);
  });

  it("keeps no copy after a complete save", async () => {
    const { name, id, storage } = await closedDuringSave();
    const next = new IndexedDbProjectRepository(name, storage);
    await Promise.all([next.saveFile(id, main("one")), next.saveFile(id, main("two"))]);
    expect(storage).toHaveLength(0);
    expect(await contentOf(next, id)).toMatchObject({ content: "two" });
  });

  it("drops the copy of a deleted project", async () => {
    const { name, id, storage } = await closedDuringSave();
    await new IndexedDbProjectRepository(name, null).delete(id);
    const next = new IndexedDbProjectRepository(name, storage);
    expect(await next.list()).toEqual([]);
    expect(storage).toHaveLength(0);
  });

  it("still saves, and leaves no old copy, when localStorage is full", async () => {
    const { name, id } = await closedDuringSave();
    const storage = fakeStorage(200);
    const repo = new IndexedDbProjectRepository(name, storage);
    const long = "x".repeat(500);
    void repo.saveFile(id, main("short"));
    const saved = repo.saveFile(id, main(long));
    expect(storage).toHaveLength(0);
    await saved;
    expect(await contentOf(repo, id)).toMatchObject({ content: long });
  });

  it("does not keep a copy for a project that does not exist", async () => {
    const storage = fakeStorage();
    const repo = new IndexedDbProjectRepository(`test-${crypto.randomUUID()}`, storage);
    await expect(repo.saveFile(createProject("B").meta.id, main("x"))).rejects.toThrow(
      "No project",
    );
    expect(storage).toHaveLength(0);
  });
});
