# LaTeX Workbench

A local-first browser workbench for mathematics: a live LaTeX editor (KaTeX preview at the cursor + full PDF compilation in the browser), geometry problem → diagram → TikZ (GeoDSL), and math image → LaTeX (OCR). Portfolio project of one developer (Quang).

Read before work on a step: `docs/roadmap.md` (the step's scope and acceptance criteria). Background and decisions: `docs/context.md`, `docs/architecture.md`, `docs/decisions/`.

# Commands

- Install: `pnpm install` (Node >= 22.12, pnpm 10 via `corepack enable`)
- TeX engine files (once; needed to compile): `pnpm assets`
- Dev server: `pnpm dev` → http://localhost:5173
- All checks (same as CI): `pnpm check` = format:check, lint, typecheck, test, build
- Browser tests (Playwright, installed Chrome; a separate CI job): `pnpm e2e`; without the timing tests: `pnpm e2e --project features`; `@tex` tests need `pnpm assets` and the network, and do not run in CI
- One package's tests: `pnpm --filter @lw/core test`; one file: `pnpm --filter @lw/web exec vitest run src/test/App.test.tsx`
- Format: `pnpm format`
- GeoDSL engine (Python 3.10+, numpy, scipy): `python research/geodsl/tools/dslcheck.py research/geodsl/labels/G05.geo`

# Architecture rules

- Ports and adapters. `packages/core` = model + ports (`ProjectRepository`, `Compiler`, …) with NO dependencies. Adapters live in their own packages. The app chooses adapters ONLY in `apps/web/src/app/services.ts`.
- Dependency direction: `apps/web` → adapter packages → `core`. ESLint blocks imports into `core`; do not weaken that rule.
- New capability = new port in `core` (interface + types) + adapter package + wiring in `services.ts`. Components never import an adapter.
- Pure text logic (LaTeX parsing, macro extraction, GeoDSL text) goes in packages with no UI code, with unit tests.
- Heavy work (TeX engine, GeoDSL solver, OCR model) runs in a Web Worker or a service, never on the main thread.
- Storage schema changes: add a new `if (oldVersion < N)` block in the IndexedDB `upgrade`; never edit an old block.

# Conventions

- TypeScript strict (see `tsconfig.base.json`); `import type` for types; no `any` without a comment.
- Internal packages export `src/index.ts` directly (no build step). Package names `@lw/<name>`.
- Zustand selectors must return stable values: never `?? []` or a new object inline (caused an infinite render loop once). Use module constants.
- UI tests find elements by role and label (Testing Library). Every control gets an accessible name.
- The repository is AGPL-3.0-or-later (decision 0007). New dependency: check its license first; it must be AGPL-compatible (MIT, BSD, Apache-2.0, ISC, MPL-2.0, LGPL, GPL-3.0, AGPL-3.0). Ask before anything else.
- Each design choice that is hard to undo gets a short record in `docs/decisions/NNNN-title.md`.
- Commit messages: imperative, one topic per commit (`Add KaTeX math popup`). Work on a branch per step (`step-1-editor`), merge when `pnpm check` passes.

# Definition of done (every step)

1. The step's acceptance criteria in `docs/roadmap.md` are met.
2. `pnpm check` passes.
3. The feature was run in a real browser (Playwright test or manual run), not only unit tests.
4. `docs/roadmap.md` status and `README.md` roadmap table are updated; new decisions recorded.

# Gotchas

- TypeScript is pinned to 6.0.x: typescript-eslint supports `<6.1`. Do not upgrade to 7.x until it does.
- Vite sends COOP/COEP headers (needed for SharedArrayBuffer in the TeX worker). Any cross-origin asset (CDN fonts, images) must send CORP/CORS headers or it will be blocked.
- BusyTeX WASM assets are large and downloaded, not committed (`apps/web/public/core/` is git-ignored). Version and checksum: `scripts/download-tex-assets.mjs`.
- The compile worker is an ES module that runs the classic BusyTeX scripts with an indirect `eval` (a module has no `importScripts`). A Content-Security-Policy must allow that.
- Do not select `project.files` in a component high in the tree: it changes with each typed character. Subscribe to the store instead (`state/auto-compile.ts`).
- `research/geodsl/` is the Python prototype + reference data. It is not part of the pnpm workspace; ESLint and Prettier ignore it. Its 83 `.geo` labels are test fixtures for step 5.

# Working style

- Start each roadmap step in a fresh session. Plan first (plan mode), list the files to touch, then build.
- Ask the owner before: changing a decision record, adding a paid service, publishing anything, or deleting data.
- Replies to the owner: write in ASD-STE100 Simplified Technical English (short sentences, simple words, active voice).
