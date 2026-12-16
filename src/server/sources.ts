import fs from "node:fs";
import path from "node:path";
import type { IndexStatus } from "../contract.ts";
import type { Found } from "../worker/pages.ts";
import { readJson, writeFile } from "./files.ts";
import type { Pdf } from "./pdf.ts";
import type { Candidate } from "./pipeline.ts";
import { rank, tokens } from "./search.ts";
interface FileEntry { size: number; modified: number; hash: string; pages: number; found: Found[] }
interface Saved { version: 1; updatedAt: string | null; files: Record<string, FileEntry> }
const WANTED = /\.(pdf|png|jpe?g|gif|bmp|tiff?)$/i, MAX_FILES = 5000, MAX_BYTES = 200e6;
/** Index of every diagram and photo in the folders the learner chose. Only text is stored; pictures are read from the files when used. */
export class Sources {
  private data: Saved; private status: Omit<IndexStatus, "figures" | "photos" | "updatedAt"> = { running: false, files: 0, done: 0, errors: [] }; private run?: AbortController;
  private documents?: { items: { path: string; found: Found }[]; words: string[][] };
  constructor(private readonly file: string, private readonly pdf: Pdf, private readonly changed: (status: IndexStatus) => void) { const saved = readJson<Saved>(file); this.data = saved?.version === 1 ? saved : { version: 1, updatedAt: null, files: {} }; }
  read(): IndexStatus { const items = this.search().items; return { ...this.status, figures: items.filter(i => i.found.kind === "diagram").length, photos: items.filter(i => i.found.kind === "photo").length, updatedAt: this.data.updatedAt }; }
  private search() {
    if (this.documents) return this.documents;
    const seen = new Set<string>(), items: { path: string; found: Found }[] = [];
    for (const [file, e] of Object.entries(this.data.files)) { if (seen.has(e.hash)) continue; seen.add(e.hash); for (const found of e.found) items.push({ path: file, found }); }
    return this.documents = { items, words: items.map(({ path: p, found: f }) => [...tokens(f.caption), ...tokens(f.caption), ...tokens(f.caption), ...tokens(f.text), ...tokens(path.basename(p))]) };
  }
  static async files(folders: string[], signal: AbortSignal): Promise<string[]> {
    const out: string[] = [], visit = async (folder: string, depth: number): Promise<void> => {
      if (depth > 8 || out.length >= MAX_FILES || signal.aborted) return;
      const entries = await fs.promises.readdir(folder, { withFileTypes: true });
      for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) { if (e.name.startsWith(".") || e.name === "node_modules") continue; const full = path.join(folder, e.name); if (e.isDirectory()) await visit(full, depth + 1).catch(() => {}); else if (e.isFile() && WANTED.test(e.name) && out.length < MAX_FILES) out.push(full); }
    };
    for (const f of folders) await visit(f, 0); return [...new Set(out)];
  }
  stop() { this.run?.abort(); }
  async update(folders: string[]): Promise<void> {
    this.stop(); const run = this.run = new AbortController(), errors: string[] = []; this.status = { running: true, files: 0, done: 0, errors };
    const report = () => { if (this.run === run) this.changed(this.read()); }; report();
    try {
      let files: string[] = []; for (const f of folders) try { files.push(...await Sources.files([f], run.signal)); } catch (error) { errors.push(`${f}: ${(error as NodeJS.ErrnoException).code === "ENOENT" ? "folder not found" : (error as Error).message}`); }
      files = [...new Set(files)]; this.status.files = files.length; const next: Saved["files"] = {}; let saved = Date.now();
      const store = () => { this.data = { version: 1, updatedAt: new Date().toISOString(), files: next }; this.documents = undefined; writeFile(this.file, JSON.stringify(this.data)); };
      for (const file of files) {
        if (run.signal.aborted) return;
        try { const s = await fs.promises.stat(file), old = this.data.files[file]; if (old && old.size === s.size && old.modified === s.mtimeMs) next[file] = old; else if (s.size > MAX_BYTES) errors.push(`${path.basename(file)}: larger than 200 MB`); else { const r = await this.pdf.scan(file); next[file] = { size: s.size, modified: s.mtimeMs, ...r }; } } catch (error) { if (run.signal.aborted) return; errors.push(`${path.basename(file)}: ${(error as Error).message}`); }
        this.status.done++; if (Date.now() - saved > 5000) { saved = Date.now(); const keep = { ...this.data.files, ...next }; this.data = { ...this.data, files: keep }; this.documents = undefined; writeFile(this.file, JSON.stringify(this.data)); report(); }
      }
      if (!run.signal.aborted) store();
    } finally { if (this.run === run) { this.status.running = false; this.run = undefined; this.changed(this.read()); } }
  }
  /** Best matches for a brief. `photos` false leaves photographs out. */
  async find(query: string, photos: boolean, count = 8): Promise<Candidate[]> {
    const { items, words } = this.search(), ranked = rank(query, words).filter(r => photos || items[r.index]!.found.kind === "diagram"), out: Candidate[] = [];
    for (const r of ranked) { if (out.length >= count || r.score < ranked[0]!.score * 0.4) break; const { path: p, found: f } = items[r.index]!; if (!fs.existsSync(p)) continue; out.push({ caption: f.caption, text: f.text, file: path.basename(p), path: p, page: f.page, kind: f.kind, png: () => this.pdf.crop(p, f.page, f.box) }); }
    return out;
  }
}
