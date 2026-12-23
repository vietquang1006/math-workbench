# research/geodsl: GeoDSL prototype and reference data

GeoDSL is a small language that describes a plane geometry figure and the questions about it. An engine parses a program, solves for the coordinates, checks the claims and draws TikZ. This folder is the Python prototype (v1.3) and its test data. Step 5 of `docs/roadmap.md` brings it into the web app.

Not part of the pnpm workspace. Requirements: Python 3.10+, `pip install numpy scipy`.

| Path | Content |
|---|---|
| `engine/geo.py` | parser, model with parameter slots, solver (least squares with restarts), claim and invariant checks, `find` / `optimize` |
| `engine/ext.py` | 123 extra operations, 18 predicates, 11 base shapes |
| `engine/trigeo.py` | closed-form triangle centres (orthocentre, Nagel, Feuerbach, isogonal conjugate, Humpty/Dumpty, Apollonius, …) |
| `engine/render.py` | TikZ output (lines cut at the farthest named points) |
| `engine/run.py` | `.geo` → figure files |
| `engine/test_ops.py`, `engine/test_trigeo.py` | tests (18 programs / 105 claims; 21 properties on 300 triangles) |
| `ts/trigeo.ts`, `ts/check.ts` | TypeScript port of the triangle-centre library, checked against Python (max error 1.6e-12) |
| `tools/dslcheck.py` | score a program: 0 parse error, 1 build/solve error, 2 a claim is false, 3 all true |
| `tools/figmatch.py` | do two programs describe the same figure family? |
| `tools/show_answers.py` | print `find` / `optimize` values |
| `labels/*.geo` | 83 checked labels (grade 9 `G*`, olympiad `V*`); `labels/en/` English statements |
| `model/` | system prompt and `translate.py` (Ollama → samples → engine check) of the fine-tuned translator model |

Language docs: `docs/geodsl/spec.md`, `docs/geodsl/labelling-rules.md`, `docs/geodsl/engine-names.md`.

```sh
python research/geodsl/tools/dslcheck.py research/geodsl/labels/*.geo --jobs 2
python research/geodsl/engine/test_ops.py
```

Known limits: `parabola`, `region`, `sector` are not implemented (E_NOT_IMPLEMENTED); `optimize` over several points uses Nelder–Mead in (0,1)^k and ignores `require` conditions.
