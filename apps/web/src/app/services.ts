/**
 * Composition root: the ONE place that chooses the adapters.
 * To move to cloud storage or a compile server later, change only this file.
 */
import { createContext, useContext } from "react";
import type { Compiler, ProjectRepository } from "@lw/core";
import { IndexedDbProjectRepository } from "@lw/storage-local";
import { BusyTexCompiler } from "@lw/tex-engine";

/**
 * TeX Live files that are not in the base set come from here (decision 0009). The server sees the
 * names of the files, never the document. packages/tex-engine keeps them in the browser.
 */
const PACKAGE_SERVER = "https://texlive2026.texlyre.org";

export interface Services {
  projects: ProjectRepository;
  compiler: Compiler;
}

export function createBrowserServices(): Services {
  return {
    projects: new IndexedDbProjectRepository(),
    compiler: new BusyTexCompiler({
      assetsBase: `${import.meta.env.BASE_URL}core/busytex`,
      packageServer: PACKAGE_SERVER,
    }),
  };
}

export const ServicesContext = createContext<Services | null>(null);

export function useServices(): Services {
  const s = useContext(ServicesContext);
  if (!s) throw new Error("ServicesContext is missing");
  return s;
}
