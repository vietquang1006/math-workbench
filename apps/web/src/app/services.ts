/**
 * Composition root: the ONE place that chooses the adapters.
 * To move to cloud storage or a compile server later, change only this file.
 */
import { createContext, useContext } from "react";
import type { Compiler, ProjectRepository } from "@lw/core";
import { IndexedDbProjectRepository } from "@lw/storage-local";
import { UnavailableCompiler } from "@lw/tex-engine";

export interface Services {
  projects: ProjectRepository;
  compiler: Compiler;
}

export function createBrowserServices(): Services {
  return {
    projects: new IndexedDbProjectRepository(),
    compiler: new UnavailableCompiler(),
  };
}

export const ServicesContext = createContext<Services | null>(null);

export function useServices(): Services {
  const s = useContext(ServicesContext);
  if (!s) throw new Error("ServicesContext is missing");
  return s;
}
