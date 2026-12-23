# 0006: Local-first storage behind a repository port

**Decision:** keep projects in IndexedDB through `ProjectRepository`. Cloud storage is a later adapter.
**Why:** no backend is needed for steps 0–5. The port keeps the UI independent of where data lives.
**Rejected:** a backend from the start (more work before the first result).
