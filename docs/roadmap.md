# Roadmap

One step per branch and per Claude Code session. Each step lists its scope, the acceptance criteria (the definition of done), and the points to decide or research first. Steps 1–4 are the editor; 5 is geometry; 6 is OCR; 7 is accounts and deployment.

| Step | Content                                                                   | Status |
| ---- | ------------------------------------------------------------------------- | ------ |
| 0    | Monorepo, ports, IndexedDB storage, app shell, lint, tests, CI            | done   |
| 1    | CodeMirror 6 editor + KaTeX math popup                                    | next   |
| 2    | BusyTeX compile worker + PDF.js viewer + error log                        |        |
| 3    | Files and folders, images, zip import/export, project list                |        |
| 4    | SyncTeX (PDF ↔ source), editor polish                                     |        |
| 5    | Geometry problem → GeoDSL → figure → TikZ                                 |        |
| 6    | Math image → LaTeX (OCR)                                                  |        |
| 7    | Accounts, cloud storage, deployment, server compile fallback, desktop app |        |

---

## Step 1: CodeMirror 6 editor and KaTeX math popup

**Scope**

- Replace the textarea in `features/editor/EditorPane.tsx` with CodeMirror 6 (React wrapper written by hand: create the `EditorView` in an effect, destroy it on unmount; do not let React own the editor DOM).
- LaTeX syntax highlighting. Research first: a maintained CodeMirror 6 LaTeX language package (check license and last release); if none is good, write a small `StreamLanguage` mode.
- Editor basics: line numbers, undo/redo, search, bracket matching, soft wrap, light/dark theme from the OS.
- The editor writes changes to the store (`editActive`) and the store saves after 500 ms (keep the existing debounce).
- In `packages/latex-tools` (pure functions, unit-tested):
  - `findMathRegion(text, offset): MathRegion | null` for `$…$`, `$$…$$`, `\(…\)`, `\[…\]`, and environments `equation`, `equation*`, `align`, `align*`, `gather`, `gather*`, `multline`, `cases` inside math. Ignore escaped `\$` and `%` comments. Handle the cursor on a delimiter. Handle unclosed regions while typing (`closed: false`), limited to the current paragraph.
  - `closeOpenGroups(tex)`: add missing `}`, `\right.` for open `\left`, and `\end{…}` for open environments.
  - `extractMacros(preamble)`: `\newcommand`, `\renewcommand`, `\def`, `\DeclareMathOperator` → KaTeX `macros` object (`\DeclareMathOperator{\rank}{rank}` → `\operatorname{rank}`).
  - `toKatexSource(region)`: `align`/`align*` → `aligned`, `gather` → `gathered`, `equation` → plain display; strip `\label{…}`, `\nonumber`, `\notag`.
- Math popup (CodeMirror tooltip): when the cursor is inside a math region, render it with KaTeX (`throwOnError: false`) under the cursor line. On a KaTeX error keep the last good render and show a small error mark. Update at most once per animation frame, and only when the formula text changes.
- Setting with 3 modes: popup (default) / fixed preview bar under the editor / off. Keep the setting in localStorage.
- Add Playwright with one smoke test (open app, type a formula, the popup shows rendered math). Add it to `pnpm check` only if it runs in CI in under 1 minute; else a separate CI job.

**Acceptance criteria**

- Typing `$\frac{1}{` shows a rendered fraction within one frame, with no error popup.
- A macro defined in the preamble (`\newcommand{\R}{\mathbb{R}}`) renders in the popup.
- An `align*` block renders as aligned rows.
- No popup when the cursor is outside math or inside a `%` comment.
- `latex-tools` has unit tests for every function, including at least 25 cases for `findMathRegion`.
- Typing in a 2,000-line document stays smooth (no visible lag).

## Step 2: BusyTeX compile worker and PDF viewer

**Scope**

- `packages/tex-engine`: a `Compiler` adapter that runs `texlyre-busytex` in a Web Worker. Use the typed protocol in `protocol.ts` (`init`, `compile`, `cancel` → `progress`, `ready`, `result`, `failed`).
- Assets: a script to download the BusyTeX assets into `apps/web/public/core/` (git-ignored), and a check that tells the developer when they are missing. Prefer on-demand package loading (TeX Live package server) over the full ~175 MB bundle; cache downloaded files (Cache Storage or OPFS) so each package is fetched once.
- Engines: pdflatex, xelatex, lualatex (project setting). Pass all project files (text and binary) to the engine.
- Log parser in `latex-tools`: TeX log → `Diagnostic[]` (file, line, message, level) for errors, undefined references, overfull boxes (warning), missing packages.
- Compile on pause: 1 s after the last change; a new change cancels a running compile (terminate and restart the worker if the engine cannot cancel). Manual Compile button and Ctrl/Cmd+S also compile.
- `features/pdf`: PDF.js (`pdfjs-dist`) viewer with its worker; text layer; zoom (fit width, fit page, %); keep the scroll position when the PDF is replaced; keep the old PDF when a compile fails.
- Error panel: list of diagnostics; a click moves the editor to the file and line. Raw log view.
- Compile status in the top bar: idle / compiling (with engine progress) / ok (time) / failed (count).

**Acceptance criteria**

- The starter project compiles to a PDF in the browser with no server.
- A document with `tikz` and `amsmath` compiles.
- An error (`\frac{1}`) shows in the error panel with the right line; a click jumps there.
- Typing never blocks while a compile runs.
- After the first load, a second visit compiles without downloading the packages again.
- Measured and recorded in `docs/perf.md`: first-load size and time, warm compile time of the starter project.

## Step 3: Files, folders and projects

**Scope**

- File tree with folders: new file, new folder, rename, move (drag and drop), delete (with confirm), set main file.
- Upload images and other binary files (drag and drop into the tree); `\includegraphics` works in the compile.
- Project list page: create, open, rename, duplicate, delete projects.
- Zip import and export of a whole project (use a small zip library; check license).
- Tabs for open files in the editor.
- Storage: add what the UI needs to the `ProjectRepository` port first (for example `renameFile`), then to both adapters (IndexedDB and in-memory). Schema version 2 if the stores change.

**Acceptance criteria**

- An exported zip compiles with a desktop TeX Live (`latexmk`) with no change.
- A zip of a typical Overleaf project imports and compiles.
- All repository methods have adapter tests (IndexedDB via fake-indexeddb).

## Step 4: SyncTeX and editor polish

**Scope**

- Enable SyncTeX output in the engine; parse the `.synctex` data in the worker.
- PDF → source: double-click in the PDF moves the editor to the line. Source → PDF: a command or shortcut scrolls the PDF to the cursor position and highlights it.
- Autocomplete for common commands and environments; snippets (`\begin{…}` auto-close).
- Outline panel from `\section`/`\subsection`.
- Optional: inline math rendering in the editor text (CodeMirror decorations) when the cursor is outside a formula.

**Acceptance criteria**

- Both directions land within one line of the target in a 10-page test document.

## Step 5: Geometry problem → GeoDSL → figure → TikZ

Reference material: `docs/geodsl/spec.md` (language v1.3), `docs/geodsl/labelling-rules.md`, `docs/geodsl/engine-names.md`, and the Python prototype in `research/geodsl/` (parser, solver, 123 operations, triangle-centre library, TikZ renderer, 83 checked labels). `research/geodsl/ts/trigeo.ts` is a TypeScript port of the triangle-centre library (61 functions, checked against Python to 1.6e-12).

**Decide first (write a decision record):** how the engine runs in the browser.

- A. Run the Python engine in Pyodide (WebAssembly Python with numpy and scipy) in a worker: fastest to ship, reuses the tested code; large download.
- B. Port the engine to TypeScript (`packages/geodsl`): parser, model, Levenberg–Marquardt solver, operations, claim checks, TikZ renderer; small and fast, but much more work. Use the Python engine as the test oracle (same `.geo` → same coordinates within 1e-9).
- Recommended path: A first for a working feature, B later if size or speed is a problem.

**Scope**

- GeoDSL editor mode: syntax highlighting, errors from the parser with line numbers.
- Figure panel: SVG drawing of the solved figure; drag free points to see other figures; re-solve on change.
- Claims panel: each `claim` with true/false from the engine; `find` values.
- "Insert TikZ" button: insert the `tikz-euclide` / TikZ code from the renderer into the LaTeX document at the cursor (with the needed `\usepackage` in the preamble).
- Problem → GeoDSL with the trained model: a port `ProblemTranslator` in core. Adapter 1 calls a local Ollama server (`http://localhost:11434`, model `geodsl`, raw prompt template from training; see `docs/context.md`); generate k samples and keep the first that scores 3 in the engine. Show a clear message when no local model is found.

**Acceptance criteria**

- All 83 labels in `research/geodsl/labels/` build and their claims check true in the browser engine.
- The three test figures G46, G58, G59 look the same as the Python renderer's output.
- A TikZ block inserted into the document compiles with the step 2 engine.

## Step 6: Math image → LaTeX (OCR)

**Research first (write a decision record):** current open models for printed and handwritten math OCR (compare accuracy on a small test set of 30 images you make: printed formulas, handwritten formulas, a full page). Check licenses. Options to compare: a browser model (ONNX Runtime Web / WebGPU), a small Python service with an open model, or a hosted vision-model API.

**Scope**

- Port `MathRecognizer` in core; one adapter for the chosen option.
- `services/ocr/` if a server is chosen: FastAPI (or similar) service with a Dockerfile, one endpoint `POST /recognize` (image → LaTeX + confidence), request size limit, no storage of images.
- UI: paste, drop or upload an image, or take a photo on a phone; crop; show the LaTeX and its KaTeX render side by side; edit, then insert at the cursor.

**Acceptance criteria**

- On the 30-image test set: record exact-match and character error rate in `docs/ocr-eval.md`.
- An inserted result compiles.

## Step 7: Accounts, cloud storage, deployment

**Scope (decide the providers first, decision records)**

- Deploy the static web app (any static host that can send COOP/COEP headers).
- `AuthService` port + adapter; `packages/storage-remote` (`ProjectRepository` over an API); `services/api/`.
- Sync: local-first stays the default; signed-in users sync projects to the server. Conflict rule: last write wins per file at first, recorded as a known limit.
- Server compile fallback: `services/compile/` with TeX Live in a container, no shell escape, CPU and time limits, a job queue; a second `Compiler` adapter used when the browser engine fails or the project is large.
- Desktop app with Tauri 2 (wraps `apps/web`), after the web app is stable.

**Acceptance criteria**

- A signed-in user sees the same projects on two browsers.
- The compile service rejects `\write18` and stops a job after the time limit.
