/** A file of TeX Live that came from the package server. */
export interface PackageFile {
  /** "26/tikz.sty": the file type number of kpathsea and the name, as in the server's address. */
  key: string;
  contents: Uint8Array;
}

const CACHE_NAME = "lw-tex-files-2026";
const MISSES = "misses.json";
const MISS_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Keeps the files from the package server in the browser (Cache Storage), so each one is downloaded
 * once. It also keeps the names that the server does not have: TeX asks for many such names in each
 * run, and each question costs a request. Those expire, because the server can get new packages.
 */
export class PackageFileStore {
  private misses = new Map<string, number>();

  constructor(
    private readonly server: string,
    private readonly cache: Cache | null,
    private readonly now: () => number = Date.now,
  ) {}

  static async open(server: string): Promise<PackageFileStore> {
    // Null when the browser blocks storage: then the files are downloaded again on each visit.
    const cache = await globalThis.caches?.open(CACHE_NAME).catch(() => null);
    return new PackageFileStore(server, cache ?? null);
  }

  private url(key: string): string {
    const [format, name] = splitKey(key);
    return `${this.server}/${format}/${encodeURIComponent(name)}`;
  }

  async load(): Promise<{ files: PackageFile[]; misses: string[] }> {
    if (!this.cache) return { files: [], misses: [] };
    const files: PackageFile[] = [];
    const missesUrl = `${this.server}/${MISSES}`;
    for (const { url } of await this.cache.keys()) {
      if (!url.startsWith(`${this.server}/`)) continue;
      const response = await this.cache.match(url);
      if (!response) continue;
      if (url === missesUrl) {
        const saved = (await response.json()) as [string, number][];
        this.misses = new Map(saved.filter(([, at]) => this.now() - at < MISS_LIFETIME_MS));
      } else {
        const key = decodeURIComponent(url.slice(this.server.length + 1));
        files.push({ key, contents: new Uint8Array(await response.arrayBuffer()) });
      }
    }
    return { files, misses: [...this.misses.keys()] };
  }

  async saveFiles(files: PackageFile[]): Promise<void> {
    await Promise.all(
      files.map((f) => this.cache?.put(this.url(f.key), new Response(f.contents.slice()))),
    );
  }

  async saveMisses(keys: string[]): Promise<void> {
    const added = keys.filter((key) => !this.misses.has(key));
    if (added.length === 0) return;
    for (const key of added) this.misses.set(key, this.now());
    const body = JSON.stringify([...this.misses]);
    await this.cache?.put(`${this.server}/${MISSES}`, new Response(body));
  }
}

export function splitKey(key: string): [format: number, name: string] {
  const slash = key.indexOf("/");
  return [Number(key.slice(0, slash)), key.slice(slash + 1)];
}
