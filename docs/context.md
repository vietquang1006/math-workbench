# Context from the planning sessions (claude.ai, Dec 2026)

## Owner and goal

Quang: CS student (NUS), front-end internship background (React), Vietnamese National Math Olympiad prizes (2022, 2023). This is portfolio project 1 for software-engineering job applications, so code quality, tests, decision records and a clear README matter as much as features. Problems in the geometry part are in Vietnamese and English.

## Product

1. **Live LaTeX editor** (steps 1–4). Two render paths:
   - instant preview: KaTeX renders the formula at the cursor in a popup on every change (< 10 ms);
   - full compile: BusyTeX (TeX Live 2026 in WebAssembly) in a worker, ~1 s after typing stops; the PDF pane shows the result, the old PDF stays on failure.
2. **Geometry problem → diagram → TikZ** (step 5). Main priority of the whole project. Correct drawing matters more than proving. Export `tikz-euclide` first, plain TikZ too.
3. **Math image → LaTeX** (step 6), printed and handwritten.

## Decisions (21 Dec 2026)

| Area            | Decision                                                                |
| --------------- | ----------------------------------------------------------------------- |
| Compile         | BusyTeX in the browser first; server compile later as a fallback        |
| Instant preview | KaTeX                                                                   |
| Editor          | CodeMirror 6                                                            |
| Framework       | React + Vite + TypeScript                                               |
| Storage         | local-first (IndexedDB), structure ready for accounts and cloud storage |
| Desktop         | web app first; Tauri 2 later (Electron excluded)                        |
| License         | AGPL-3.0-or-later, public repository (decision 0007, 23 Dec 2026)       |

## GeoDSL work so far (paused 21 Dec 2026)

- Language spec v1.3 and the Python engine: see `research/geodsl/README.md`.
- A fine-tuned translator model (problem text → GeoDSL) is being trained outside this repo: Qwen3.5-4B, LoRA with Unsloth on Kaggle T4 GPUs, exported as GGUF q4_k_m for Ollama. The model is used in raw mode with a saved prompt template (system prompt in `research/geodsl/model/system_prompt.txt`, stop token `<|im_end|>`); `translate.py` takes k samples (first at temperature 0, others 0.7) and keeps the first that scores 3 in the engine. A 2B comparison run is planned.
- Training data: 83 checked labels (59 training problems, 19 test problems) + synthetic data; more labels come from Claude Duet batches (olympiad batch pending). A ~500-problem set is planned.
- These are not coding tasks for this repo, except the integration in step 5.

## Owner preferences

- Replies in ASD-STE100 Simplified Technical English.
- Build step by step, structure first; explain each technology and how it is used.
