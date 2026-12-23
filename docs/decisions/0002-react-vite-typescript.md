# 0002: React 19 + Vite + TypeScript

**Decision:** React for the UI, Vite as the dev server and bundler, strict TypeScript.
**Why:** React is the most common UI library in job listings and the author already used it. Vite gives fast reloads and supports Web Workers and WASM assets.
**Rejected:** SvelteKit (good, but less common); Next.js (server features are not needed for a local-first app).
