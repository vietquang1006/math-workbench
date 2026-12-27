import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EditorView } from "@codemirror/view";
import {
  createProject,
  upsertFile,
  type CompileOptions,
  type CompileRequest,
  type CompileResult,
  type Compiler,
} from "@lw/core";
import { InMemoryProjectRepository } from "@lw/core/testing";
import { App } from "../App";
import { useWorkspace } from "../state/workspace-store";

// PDF.js needs a real browser: e2e/compile.spec.ts tests the viewer.
vi.mock("../features/pdf/PdfViewer", () => ({
  PdfViewer: ({ data, isOld }: { data: Uint8Array; isOld: boolean }) => (
    <p data-testid="pdf">
      PDF {data[0]} {isOld ? "old" : "new"}
    </p>
  ),
}));

/** A compiler that waits until the test gives the result. */
class ManualCompiler implements Compiler {
  readonly calls: { request: CompileRequest; options: CompileOptions }[] = [];
  private settle: ((result: CompileResult) => void) | null = null;

  compile(request: CompileRequest, options: CompileOptions = {}): Promise<CompileResult> {
    this.calls.push({ request, options });
    return new Promise((resolve, reject) => {
      this.settle = resolve;
      options.signal?.addEventListener("abort", () => reject(new DOMException("", "AbortError")));
    });
  }
  dispose() {}

  async finish(result: Partial<CompileResult>) {
    await act(async () => {
      this.settle?.({
        ok: true,
        pdf: new Uint8Array([1]),
        log: "",
        diagnostics: [],
        ms: 1500,
        ...result,
      } as CompileResult);
      await vi.advanceTimersByTimeAsync(0);
    });
  }
  text(call: number) {
    const file = this.calls[call]?.request.files.find((f) => f.path === "main.tex");
    return file?.kind === "text" ? file.content : undefined;
  }
}

const initialState = useWorkspace.getState();
let compiler: ManualCompiler;
let projects: InMemoryProjectRepository;

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const status = () => screen.getByRole("status", { name: "Compile status" }).textContent;
const pressCompile = () => fireEvent.click(screen.getByRole("button", { name: "Compile" }));
const error = (more = {}) => ({
  ok: false as const,
  log: "raw log text",
  diagnostics: [{ level: "error" as const, message: "Undefined command \\foo", ...more }],
});

function type(text: string, path = "main.tex") {
  const view = EditorView.findFromDOM(screen.getByRole("textbox", { name: `Source of ${path}` }));
  act(() => view?.dispatch({ changes: { from: view.state.doc.length, insert: text } }));
}

async function openApp() {
  render(<App services={{ projects, compiler }} />);
  await wait(0);
}

beforeEach(async () => {
  vi.useFakeTimers();
  compiler = new ManualCompiler();
  projects = new InMemoryProjectRepository();
  const project = createProject("Test");
  const one = { kind: "text" as const, path: "one.tex", content: "first\n  second\nthird" };
  await projects.save(upsertFile(project, one));
});
afterEach(async () => {
  act(() => useWorkspace.getState().cancelCompile());
  await wait(0);
  cleanup();
  useWorkspace.setState(initialState, true);
  localStorage.clear();
  vi.useRealTimers();
});

describe("Compile on pause", () => {
  it("does nothing before the first compile that the user asks for", async () => {
    await openApp();
    type("a");
    await wait(5000);
    expect(compiler.calls).toHaveLength(0);
  });

  it("compiles once, 1 s after the last change", async () => {
    await openApp();
    pressCompile();
    await compiler.finish({});
    type("a");
    await wait(900);
    type("b");
    await wait(900);
    expect(compiler.calls).toHaveLength(1);
    await wait(100);
    expect(compiler.calls).toHaveLength(2);
    expect(compiler.text(1)).toMatch(/ab$/);
  });

  it("compiles the newest text after the running compile", async () => {
    await openApp();
    pressCompile();
    type("a");
    await wait(1000);
    type("b");
    await wait(1000);
    expect(compiler.calls).toHaveLength(1);
    await compiler.finish({});
    expect(compiler.calls).toHaveLength(2);
    expect(compiler.text(1)).toMatch(/ab$/);
    await compiler.finish({});
    expect(compiler.calls).toHaveLength(2);
  });

  it("compiles by itself on the next visit", async () => {
    await openApp();
    pressCompile();
    await compiler.finish({});
    cleanup();
    useWorkspace.setState(initialState, true);
    await openApp();
    expect(compiler.calls).toHaveLength(2);
  });

  it("stops a compile that gives no sign for 20 s, but only when a new text waits", async () => {
    await openApp();
    pressCompile();
    await wait(60_000);
    expect(compiler.calls[0]?.options.signal?.aborted).toBe(false);
    type("a");
    await wait(1000);
    expect(compiler.calls[0]?.options.signal?.aborted).toBe(true);
    expect(compiler.calls).toHaveLength(2);
  });

  it("does not stop a compile that still downloads", async () => {
    await openApp();
    pressCompile();
    type("a");
    for (let i = 0; i < 10; i++) {
      await wait(10_000);
      act(() => compiler.calls[0]?.options.onProgress?.(`file ${i}`));
    }
    expect(compiler.calls[0]?.options.signal?.aborted).toBe(false);
  });

  it("compiles at once with Ctrl+S, and not with the browser's save window", async () => {
    await openApp();
    const isAllowed = fireEvent.keyDown(window, { key: "s", ctrlKey: true });
    expect(isAllowed).toBe(false);
    expect(compiler.calls).toHaveLength(1);
  });
});

describe("Compile result", () => {
  it("shows progress, then the time and the number of warnings", async () => {
    await openApp();
    expect(status()).toBe("Not compiled");
    pressCompile();
    act(() => compiler.calls[0]?.options.onProgress?.("Loading TeX… 40%"));
    expect(status()).toBe("Loading TeX… 40%");
    await compiler.finish({ diagnostics: [{ level: "warning", message: "w" }] });
    expect(status()).toBe("OK (1.5 s), 1 warning");
    expect(screen.getByTestId("pdf").textContent).toBe("PDF 1 new");
  });

  it("keeps the old PDF when a compile fails", async () => {
    await openApp();
    pressCompile();
    await compiler.finish({});
    pressCompile();
    await compiler.finish(error());
    expect(status()).toBe("Failed: 1 error");
    expect(screen.getByTestId("pdf").textContent).toBe("PDF 1 old");
    expect(screen.getByText("raw log text")).toBeTruthy();
  });

  it("opens the file and the line of an error", async () => {
    await openApp();
    pressCompile();
    await compiler.finish(error({ file: "one.tex", line: 2 }));
    fireEvent.click(screen.getByRole("button", { name: /Undefined command .* one\.tex:2/ }));
    const editor = screen.getByRole("textbox", { name: "Source of one.tex" });
    const { state } = EditorView.findFromDOM(editor)!;
    expect(state.doc.lineAt(state.selection.main.head).number).toBe(2);
    expect(state.selection.main.head).toBe("first\n  ".length);
    expect(document.activeElement).toBe(editor);
  });

  it("lets the user cancel", async () => {
    await openApp();
    pressCompile();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await wait(0);
    expect(status()).toBe("Not compiled");
    expect(screen.getByRole("button", { name: "Compile" })).toBeTruthy();
  });

  it("explains why the engine did not run", async () => {
    await openApp();
    compiler.compile = () => Promise.reject(new Error('Run "pnpm assets"'));
    pressCompile();
    await wait(0);
    expect(screen.getByRole("alert").textContent).toContain("pnpm assets");
  });
});

describe("TeX engine setting", () => {
  it("is saved, and used for the next compile", async () => {
    await openApp();
    pressCompile();
    await compiler.finish({});
    fireEvent.change(screen.getByRole("combobox", { name: "TeX engine" }), {
      target: { value: "xelatex" },
    });
    await wait(1000);
    expect(compiler.calls[1]?.request.engine).toBe("xelatex");
    expect((await projects.list())[0]?.engine).toBe("xelatex");
  });
});
