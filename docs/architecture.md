# Architecture

## Layers (ports and adapters)

```
            ┌──────────────── apps/web (React) ────────────────┐
            │ features/*  ──uses──▶  state (Zustand)            │
            │                          │ calls ports through     │
            │ app/services.ts ─────────┘ the Services object     │
            └──────────────┬───────────────────────────────────┘
                           │ creates
       ┌───────────────────┼─────────────────────┐
       ▼                   ▼                     ▼
 storage-local        tex-engine           (later) storage-remote,
 (IndexedDB)          (BusyTeX worker)      compile-server client
       │                   │                     │
       └────── implement ports from ─────────────┘
                     packages/core
```

- **core** holds the model (`Project`, `ProjectFile`, `ProjectMeta`) and the ports (`ProjectRepository`, `Compiler`). It has no dependencies.
- **Adapters** implement the ports. The app chooses them in one place: `apps/web/src/app/services.ts`.
- **Tests** use `InMemoryProjectRepository` (from `@lw/core/testing`) in place of IndexedDB.

## Adding accounts and cloud storage later

1. Add `packages/storage-remote` with a `ProjectRepository` that calls the server API.
2. Add an auth port (`AuthService`) in core and its adapter.
3. In `services.ts`, choose the remote repository when the user is signed in.
   `ProjectMeta.ownerId` is already in the model; local projects leave it empty.

## Live rendering: two paths

|        | Instant preview                     | Full compilation                             |
| ------ | ----------------------------------- | -------------------------------------------- |
| What   | the formula at the cursor           | the whole document, TikZ included            |
| Engine | KaTeX (JavaScript)                  | BusyTeX (pdfTeX/XeTeX/LuaTeX in WebAssembly) |
| Where  | main thread, popup under the cursor | Web Worker, PDF pane                         |
| When   | each change (once per frame)        | after ~1 s without typing                    |
| Time   | < 10 ms                             | 0.5 s to a few seconds                       |

## How a compile runs

1. `state/auto-compile.ts` sees a change and waits 1 s. `workspace-store.ts` starts the compile, or remembers that a newer text waits.
2. `BusyTexCompiler` (main thread) sends the files to its worker (`protocol.ts`). Cancel = end the worker.
3. The worker (`worker.ts`, `CompileSession`) gives the engine the project, the package files of earlier compiles, and the auxiliary files of the last compile. It runs TeX again only while the auxiliary files change.
4. The main thread turns the log into errors and warnings (`parseTexLog` in `latex-tools`). `PdfView` draws the new PDF out of sight and then replaces the old one at the same scroll position.
