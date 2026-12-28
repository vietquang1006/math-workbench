import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EditorView } from "@codemirror/view";
import { createProject, findFile, upsertFile, type Project } from "@lw/core";
import { InMemoryProjectRepository } from "@lw/core/testing";
import { UnavailableCompiler } from "@lw/tex-engine";
import { App } from "../App";
import { readPreviewMode, usePreviewMode } from "../features/editor/preview-mode";
import { useWorkspace } from "../state/workspace-store";

const initialState = useWorkspace.getState();
beforeEach(() => usePreviewMode.getState().setMode("popup"));
afterEach(() => {
  cleanup();
  useWorkspace.setState(initialState, true);
  localStorage.clear();
});

async function openApp(project?: Project) {
  const projects = new InMemoryProjectRepository();
  if (project) await projects.save(project);
  render(<App services={{ projects, compiler: new UnavailableCompiler() }} />);
  await screen.findByRole("textbox", { name: "Source of main.tex" });
  return projects;
}

function editorOf(path: string): EditorView {
  const view = EditorView.findFromDOM(screen.getByRole("textbox", { name: `Source of ${path}` }));
  if (!view) throw new Error("no editor");
  return view;
}

/** Type at the end of the text, as a user does: the cursor moves too. */
function type(view: EditorView, text: string) {
  const end = view.state.doc.length;
  act(() =>
    view.dispatch({
      changes: { from: end, insert: text },
      selection: { anchor: end + text.length },
      userEvent: "input.type",
    }),
  );
}

async function savedText(projects: InMemoryProjectRepository, path: string) {
  const [meta] = await projects.list();
  const project = meta && (await projects.get(meta.id));
  const file = project && findFile(project, path);
  return file?.kind === "text" ? file.content : undefined;
}

function twoFiles(): Project {
  const project = createProject("Two files");
  const main = "\\newcommand{\\R}{\\mathbb{R}}\n\\begin{document}\n\\input{b}\n\\end{document}";
  return [
    { path: "main.tex", content: main },
    { path: "b.tex", content: "Chapter " },
  ].reduce((p, f) => upsertFile(p, { kind: "text", ...f }), project);
}

describe("App shell", () => {
  it("creates a starter project and shows its main.tex", async () => {
    const projects = await openApp();
    expect(screen.getByText("My first project")).toBeTruthy();
    expect(screen.getByRole("button", { name: "main.tex" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Source of main.tex" }).textContent).toContain(
      "\\documentclass{article}",
    );
    expect(await projects.list()).toHaveLength(1);
  });

  it("creates only one starter project when React runs the effect twice", async () => {
    const projects = new InMemoryProjectRepository();
    render(
      <StrictMode>
        <App services={{ projects, compiler: new UnavailableCompiler() }} />
      </StrictMode>,
    );
    await screen.findByRole("textbox", { name: "Source of main.tex" });
    expect(await projects.list()).toHaveLength(1);
  });

  it("runs the compiler from the Compile button", async () => {
    await openApp();
    fireEvent.click(screen.getByRole("button", { name: "Compile" }));
    expect(await screen.findByText("No TeX engine is available.")).toBeTruthy();
  });
});

describe("Editor", () => {
  it("sends a change to the store and saves it after the delay", async () => {
    const projects = await openApp();
    type(editorOf("main.tex"), "% new");
    expect(useWorkspace.getState().project?.files[0]).toMatchObject({
      content: expect.stringMatching(/% new$/) as string,
    });
    expect(await savedText(projects, "main.tex")).not.toContain("% new");
    await waitFor(async () => expect(await savedText(projects, "main.tex")).toContain("% new"), {
      timeout: 2000,
    });
  });

  it("saves the last change when another file opens before the delay ends", async () => {
    const projects = await openApp(twoFiles());
    type(editorOf("main.tex"), "% quick");
    fireEvent.click(screen.getByRole("button", { name: "b.tex" }));
    expect(editorOf("b.tex").state.doc.toString()).toBe("Chapter ");
    await waitFor(async () => expect(await savedText(projects, "main.tex")).toContain("% quick"), {
      timeout: 200,
    });
  });

  it("shows a failed save until the same file is saved", async () => {
    const projects = await openApp(twoFiles());
    const saveFile = vi.spyOn(projects, "saveFile");
    saveFile.mockRejectedValueOnce(new Error("disk is full"));
    type(editorOf("main.tex"), "% one");
    const alert = await screen.findByRole("alert", {}, { timeout: 2000 });
    expect(alert.textContent).toContain("Could not save main.tex (disk is full)");

    fireEvent.click(screen.getByRole("button", { name: "b.tex" }));
    type(editorOf("b.tex"), "two");
    await waitFor(async () => expect(await savedText(projects, "b.tex")).toBe("Chapter two"), {
      timeout: 2000,
    });
    expect(screen.queryByRole("alert")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "main.tex" }));
    type(editorOf("main.tex"), "% three");
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull(), { timeout: 2000 });
    expect(await savedText(projects, "main.tex")).toContain("% one% three");
  });

  it("shows a failed save of the engine setting", async () => {
    const projects = await openApp();
    vi.spyOn(projects, "saveMeta").mockRejectedValueOnce(new Error("disk is full"));
    const select = screen.getByRole("combobox", { name: "TeX engine" });
    fireEvent.change(select, { target: { value: "xelatex" } });
    expect((await screen.findByRole("alert")).textContent).toContain("the TeX engine setting");
    fireEvent.change(select, { target: { value: "lualatex" } });
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("shows a text that changed outside the editor", async () => {
    await openApp();
    act(() => useWorkspace.getState().editActive("from outside"));
    expect(editorOf("main.tex").state.doc.toString()).toBe("from outside");
  });
});

describe("Formula preview", () => {
  const preview = () => screen.queryByRole("region", { name: "Formula preview" });

  it("renders the formula at the cursor and disappears outside it", async () => {
    await openApp();
    const view = editorOf("main.tex");
    expect(preview()).toBeNull();
    type(view, "$\\frac{1}{");
    await waitFor(() => expect(preview()?.querySelector(".mfrac")).toBeTruthy());
    expect(screen.queryByRole("img", { name: /Formula error/ })).toBeNull();
    type(view, "2}$ text");
    expect(preview()).toBeNull();
  });

  it("keeps the last good render of a formula with an error, and marks the error", async () => {
    await openApp();
    const view = editorOf("main.tex");
    type(view, "$x^2");
    await waitFor(() => expect(preview()?.querySelector(".msupsub")).toBeTruthy());
    type(view, "^3");
    expect(await screen.findByRole("img", { name: /Formula error/ })).toBeTruthy();
    expect(preview()?.querySelector(".msupsub")).toBeTruthy();
    type(view, "$ and $\\frac");
    await waitFor(() => expect(preview()?.querySelector(".msupsub")).toBeNull());
  });

  it("uses the macros of the main file in another file", async () => {
    await openApp(twoFiles());
    fireEvent.click(screen.getByRole("button", { name: "b.tex" }));
    type(editorOf("b.tex"), "$\\R");
    await waitFor(() => expect(preview()?.querySelector(".mathbb")?.textContent).toBe("R"));
  });

  it("does not print a macro argument that the macro does not use", async () => {
    await openApp();
    act(() =>
      useWorkspace.getState().editActive("\\newcommand{\\first}[2]{#1}\n\\begin{document}\n"),
    );
    type(editorOf("main.tex"), "$\\first{a}{b}$");
    await waitFor(() => expect(preview()?.querySelector(".katex-html")?.textContent).toBe("a"));
  });

  it("has a bar and an off mode, and keeps the choice", async () => {
    await openApp();
    type(editorOf("main.tex"), "$x");
    const select = screen.getByRole("combobox", { name: "Formula preview" });

    fireEvent.change(select, { target: { value: "bar" } });
    expect(preview()?.closest(".cm-panels-bottom")).toBeTruthy();
    expect(preview()?.querySelector(".katex")).toBeTruthy();
    expect(readPreviewMode()).toBe("bar");

    fireEvent.change(select, { target: { value: "off" } });
    expect(preview()).toBeNull();
    expect(readPreviewMode()).toBe("off");
  });
});
