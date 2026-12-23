# 0001: Monorepo with pnpm workspaces

**Decision:** one repository with `apps/*` and `packages/*`, managed by pnpm workspaces.
**Why:** the web app, the TeX engine wrapper, the LaTeX tools and (later) GeoDSL share types. One repository keeps one version of each type and one CI run.
**Rejected:** separate repositories (version drift); Turborepo/Nx (not needed at this size; can be added later).
