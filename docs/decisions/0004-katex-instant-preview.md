# 0004: KaTeX for the instant formula preview

**Decision:** render the formula at the cursor with KaTeX in a popup; everything else comes from the full PDF.
**Why:** a few milliseconds per formula, small bundle. Preamble macros are passed in through KaTeX's `macros` option.
**Rejected:** MathJax 4 (more complete but slower; the full compile already covers what KaTeX cannot do).
