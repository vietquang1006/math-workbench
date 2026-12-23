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
