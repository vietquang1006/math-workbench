# 0008: codemirror-lang-latex for the LaTeX grammar

**Decision:** use the grammar (`latexLanguage`) of `codemirror-lang-latex` 0.6 for syntax highlighting. Do not load its linter, hover help, completion or auto-close extensions.
**Why:** it is based on Overleaf's Lezer grammar, so it knows math environments and gives a real syntax tree (useful for the outline in step 4). Its license is AGPL-3.0-or-later, the same as this repository. Last release when chosen: November 2026.
**Rejected:** the `stex` mode of `@codemirror/legacy-modes` (MIT, small, but it does not know that `align` or `equation` is math). It stays the fallback: only `features/editor/extensions.ts` imports the grammar.
**Risk:** version 0.x, one maintainer group. `findMathRegion` in `latex-tools` does not use the grammar, so the formula preview does not depend on this package.
