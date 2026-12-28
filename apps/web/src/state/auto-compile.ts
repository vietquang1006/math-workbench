import { useEffect, useEffectEvent, useRef } from "react";
import type { Services } from "../app/services";
import { useWorkspace, type WorkspaceState } from "./workspace-store";

const COMPILE_DELAY_MS = 1000;
const STORAGE_KEY = "lw.auto-compile";

/**
 * Compiling by itself starts only after the first compile that the user asks for: the first one
 * downloads about 80 MB.
 */
function isOn(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

function turnOn(): void {
  try {
    localStorage.setItem(STORAGE_KEY, "on");
  } catch {
    // Storage is blocked: the user presses Compile again on the next visit.
  }
}

/** Compiles when a project opens, 1 s after the last change, and at once with Ctrl/Cmd+S. */
export function useCompileTriggers(services: Services): { compileNow: () => void } {
  const runCompile = useWorkspace((s) => s.runCompile);
  const timer = useRef<number | undefined>(undefined);
  const isActive = useRef(false);

  const compile = () => {
    window.clearTimeout(timer.current);
    void runCompile(services);
  };
  const compileNow = () => {
    isActive.current = true;
    turnOn();
    compile();
  };

  const compileSoon = useEffectEvent((delay: number) => {
    window.clearTimeout(timer.current);
    if (!isActive.current && !isOn()) return;
    timer.current = window.setTimeout(compile, delay);
  });
  useEffect(() => {
    // Not with useWorkspace(selector): that would render the whole page for each typed character.
    const onChange = ({ project }: WorkspaceState, old: Pick<WorkspaceState, "project">) => {
      if (!project) return;
      if (project.meta.id !== old.project?.meta.id) compileSoon(0);
      else if (
        project.files !== old.project.files ||
        project.meta.engine !== old.project.meta.engine
      )
        compileSoon(COMPILE_DELAY_MS);
    };
    onChange(useWorkspace.getState(), { project: null });
    const unsubscribe = useWorkspace.subscribe(onChange);
    return () => {
      unsubscribe();
      window.clearTimeout(timer.current);
    };
  }, []);

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.key.toLowerCase() !== "s" || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
    e.preventDefault(); // not the "Save page" window of the browser
    compileNow();
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKeyDown(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  return { compileNow };
}
