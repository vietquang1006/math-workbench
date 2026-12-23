# 0007: License: AGPL-3.0-or-later

**Decision (23 Dec 2026):** the repository is public and licensed under the GNU Affero General Public License v3.0 or later.
**Why:** the in-browser TeX engine `texlyre-busytex` 1.x is AGPL-3.0-or-later. A public website that includes it must give its users the source of the whole app; a public AGPL repository does that. The code is public anyway as a portfolio project.
**Effect:** every dependency must be AGPL-compatible (MIT, BSD, Apache-2.0, ISC, MPL-2.0, LGPL, GPL-3.0, AGPL-3.0). The deployed site links to this repository ("Source code" in the footer, step 7).
**Rejected:** the MIT upstream `busytex` (TeX Live 2023 binaries, more work); a private repository (cannot be shown on the CV).
