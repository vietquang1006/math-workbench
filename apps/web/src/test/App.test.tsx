import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { InMemoryProjectRepository } from "@lw/core/testing";
import { UnavailableCompiler } from "@lw/tex-engine";
import { App } from "../App";
import { useWorkspace } from "../state/workspace-store";

const initialState = useWorkspace.getState();
afterEach(() => {
  cleanup();
  useWorkspace.setState(initialState, true);
});

describe("App shell", () => {
  it("creates a starter project and shows its main.tex", async () => {
    const projects = new InMemoryProjectRepository();
    render(<App services={{ projects, compiler: new UnavailableCompiler() }} />);

    expect(await screen.findByText("My first project")).toBeTruthy();
    expect(screen.getByRole("button", { name: "main.tex" })).toBeTruthy();
    const editor = screen.getByLabelText<HTMLTextAreaElement>("Source of main.tex");
    expect(editor.value).toContain("\\documentclass{article}");
    expect(await projects.list()).toHaveLength(1);
  });

  it("runs the compiler from the Compile button", async () => {
    render(
      <App
        services={{
          projects: new InMemoryProjectRepository(),
          compiler: new UnavailableCompiler(),
        }}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Compile" }));
    expect(await screen.findByText("The TeX engine is added in step 2.")).toBeTruthy();
  });
});
