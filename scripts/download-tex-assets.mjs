// Downloads the BusyTeX engine files (TeX Live 2026, WebAssembly) into apps/web/public/core/busytex.
// They are large, so they are not in git. Usage: pnpm assets
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

// The version must be the same as "texlyre-busytex" in packages/tex-engine/package.json.
const VERSION = "1.4.1";
const SHA256 = "4f63731fe4ec9238d877846074ab424350add6f6e956944def389e6752d2c78b";
const ARCHIVE = "busytex-assets.tar.gz";
const URL_ = `https://github.com/TeXlyre/texlyre-busytex/releases/download/assets-v${VERSION}/${ARCHIVE}`;
// The archive also has the "recommended" and "extra" package sets (900 MB). The app does not use
// them: other packages come from the package server (decision 0009).
const FILES = [
  "busytex.js",
  "busytex.wasm",
  "busytex_pipeline.js",
  "busytex_worker.js",
  "busytex_biber.js",
  "biber.js",
  "biber.wasm",
  "biber.data",
  "texlive-basic.js",
  "texlive-basic.data",
];

const core = path.resolve(import.meta.dirname, "../apps/web/public/core");
const target = path.join(core, "busytex");
const work = path.join(core, ".download");
const versionFile = path.join(target, "VERSION");

const installed = await readFile(versionFile, "utf8").catch(() => null);
if (installed === VERSION) {
  console.log(`BusyTeX ${VERSION} is already in ${target}`);
  process.exit(0);
}

await rm(work, { recursive: true, force: true });
await mkdir(work, { recursive: true });
try {
  console.log(`Downloading ${URL_}`);
  const response = await fetch(URL_);
  if (!response.ok || !response.body) throw new Error(`Download failed: HTTP ${response.status}`);
  const total = Number(response.headers.get("content-length"));
  const hash = createHash("sha256");
  let done = 0;
  let shown = 0;
  const meter = new Transform({
    transform(chunk, _encoding, next) {
      hash.update(chunk);
      done += chunk.length;
      const percent = Math.floor((100 * done) / total);
      if (percent >= shown + 10) {
        shown = percent;
        console.log(`  ${percent}% of ${Math.round(total / 1e6)} MB`);
      }
      next(null, chunk);
    },
  });
  await pipeline(
    Readable.fromWeb(response.body),
    meter,
    createWriteStream(path.join(work, ARCHIVE)),
  );

  const digest = hash.digest("hex");
  if (digest !== SHA256) throw new Error(`Wrong checksum: ${digest}\nexpected:       ${SHA256}`);

  console.log("Checksum is correct. Unpacking…");
  // Relative names: GNU tar on Windows reads "D:" as the name of a remote computer.
  const tar = (...args) =>
    execFileSync("tar", args, { cwd: work, encoding: "utf8", maxBuffer: 1e8 });
  const names = tar("-tzf", ARCHIVE).split(/\r?\n/);
  const members = FILES.map((file) => {
    const name = names.find((n) => n === `busytex/${file}` || n === `./busytex/${file}`);
    if (!name) throw new Error(`${file} is not in the archive`);
    return name;
  });
  tar("-xzf", ARCHIVE, ...members);

  await rm(target, { recursive: true, force: true });
  await rename(path.join(work, "busytex"), target);
  await writeFile(versionFile, VERSION);
  for (const file of FILES) {
    const { size } = await stat(path.join(target, file));
    console.log(`  ${file}  ${(size / 1e6).toFixed(1)} MB`);
  }
  console.log(`BusyTeX ${VERSION} is ready.`);
} finally {
  await rm(work, { recursive: true, force: true });
}
