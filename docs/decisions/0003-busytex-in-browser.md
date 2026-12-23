# 0003: Compile in the browser with BusyTeX

**Decision:** compile with `texlyre-busytex` (TeX Live 2026, pdfTeX/XeTeX/LuaTeX in WebAssembly) in a Web Worker, behind the `Compiler` port. A server compiler can be added later as a second adapter.
**Why:** no server cost, works offline, current TeX Live packages.
**Risks:** large assets (load packages on demand and cache them); the package's license is AGPL-3.0-or-later since version 1.x (see 0007).
**Rejected:** SwiftLaTeX (frozen at TeX Live 2020); server-only compilation (cost and security work from day one).
