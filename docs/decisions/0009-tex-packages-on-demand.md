# 0009: TeX Live packages on demand from a package server

**Decision:** the browser downloads the engine and the `texlive-basic` set (about 80 MB compressed) once. All other TeX Live files come one by one from the public package server of the TeXlyre project, `https://texlive2026.texlyre.org`, when a document needs them. `packages/tex-engine` keeps them in Cache Storage.
**Why:** each document needs only a few files (TikZ: 63 files, 1.3 MB). Every TeX Live package works, and the first visit stays as small as possible.
**Rejected:** the `recommended` set (175 MB on the first visit, and still no `tkz-euclide` or `cleveref`); our own server now (cost, and work that belongs to step 7).
**Privacy:** the server sees the names of files that TeX cannot find, never the document. The worker answers for the project's own auxiliary files (`main.aux`) itself, so their names stay private. A project file that is missing (`\input{chapter}` with no such file) is asked for by name.
**Risks:** the server is a free service of another project, with no promise. When it is down, documents that use only known files still compile. The address is one constant in `apps/web/src/app/services.ts`, and the server is open source, so we can run our own.

**The worker is our own** (`packages/tex-engine/src/worker.ts`). It uses the BusyTeX scripts, but not the `texlyre-busytex` npm wrapper: the wrapper always runs TeX three times, does not keep files from the package server, and does not report which file it downloads.
