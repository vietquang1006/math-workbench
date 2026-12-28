# LaTeX Workbench

A browser workbench for mathematics:

1. **Live LaTeX editor**: instant formula preview (KaTeX) and full PDF compilation in the browser (BusyTeX, TeX Live 2026, WebAssembly).
2. **Geometry problem → diagram → TikZ**: GeoDSL (separate work, joins in step 5).
3. **Math image → LaTeX** (OCR, step 6).

Local-first: projects are kept in the browser (IndexedDB). The code is split so that accounts and cloud storage can be added later without UI changes.

## Run it

Requirements: Node 22.12 or newer, pnpm 10 (`corepack enable` installs pnpm).

```sh
pnpm install
pnpm assets       # once: downloads the TeX engine (522 MB), keeps 160 MB of it
pnpm dev          # http://localhost:5173
pnpm check        # format, lint, typecheck, tests, build (the same as CI)
pnpm e2e          # browser tests (Playwright; uses your installed Chrome)
```

## Privacy

Documents never leave the browser. When TeX needs a package that is not in the base set, the browser downloads it from the public server `texlive2026.texlyre.org`. That server sees the names of the files, not the document (`docs/decisions/0009-tex-packages-on-demand.md`).

## Structure

```
apps/web/                 React + Vite app (UI only)
  src/app/services.ts     composition root: chooses the adapters
  src/state/              Zustand store (UI state)
  src/features/           one folder per screen area: files, editor, pdf, layout
packages/core/            domain model + ports (interfaces); no dependencies
packages/storage-local/   ProjectRepository on IndexedDB
packages/tex-engine/      Compiler: BusyTeX in a Web Worker
packages/latex-tools/     pure LaTeX text functions: math regions, macros
services/                 server parts, later: OCR, compile fallback, accounts API
docs/                     architecture, decision records, roadmap, GeoDSL spec
research/geodsl/          Python GeoDSL prototype + 83 test labels (step 5)
```

Dependency rule: `apps/web → adapters → core`. `core` imports nothing from the other packages (ESLint checks this).

## Working with Claude Code

`CLAUDE.md` holds the commands and rules; `docs/roadmap.md` holds each step's scope and acceptance criteria; `docs/context.md` holds the background. `.claude/settings.json` blocks reads of `.env` files and runs the typecheck before Claude Code ends a turn.

## Roadmap

Details and acceptance criteria: `docs/roadmap.md`.

| Step | Content                                                      | Status |
| ---- | ------------------------------------------------------------ | ------ |
| 0    | Monorepo structure, ports, local storage, app shell, CI      | done   |
| 1    | CodeMirror 6 editor, math region detection, KaTeX popup      | done   |
| 2    | BusyTeX compile worker, PDF.js viewer, error log             | done   |
| 3    | Files and folders, images, zip import/export                 | next   |
| 4    | SyncTeX: PDF ↔ source navigation                             |        |
| 5    | Geometry problem → TikZ in the editor                        |        |
| 6    | Math image → LaTeX (OCR service)                             |        |
| 7    | Accounts, cloud storage, deployment, server compile fallback |        |

## License

GNU Affero General Public License v3.0 or later (see `LICENSE` and `docs/decisions/0007-license.md`).
