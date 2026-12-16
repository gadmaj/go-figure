import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import type { Film } from "../studio/run.ts";
import { DEFAULTS, type FigureRecord, type FigureView, type Settings } from "../contract.ts";
import { readJson, writeFile } from "./files.ts";
const ID = /^fig-[a-z0-9]{8,20}$/;
export class Store {
  constructor(readonly root: string) {}
  settings(): Settings { const saved = readJson<Partial<Settings>>(path.join(this.root, "settings.json")); return { ...DEFAULTS, ...saved }; }
  saveSettings(next: Settings): Settings { writeFile(path.join(this.root, "settings.json"), JSON.stringify(next, null, 2)); return next; }
  static newId() { return `fig-${randomBytes(6).toString("hex")}`; }
  private folder(id: string) { if (!ID.test(id)) throw new Error("Unknown figure."); return path.join(this.root, "figures", id); }
  save(record: FigureRecord, picture?: { svg?: string; png: Uint8Array }) {
    const folder = this.folder(record.id);
    if (picture) { if (picture.svg) writeFile(path.join(folder, "figure.svg"), picture.svg); writeFile(path.join(folder, "figure.png"), picture.png); }
    writeFile(path.join(folder, "figure.json"), JSON.stringify(record, null, 2));
  }
  get(id: string): FigureRecord | undefined { return ID.test(id) ? readJson<FigureRecord>(path.join(this.folder(id), "figure.json")) : undefined; }
  mark(id: string, change: Partial<Pick<FigureRecord, "answered">>) { const record = this.get(id); if (record) this.save({ ...record, ...change }); }
  view(id: string): FigureView {
    const record = this.get(id); if (!record) throw new Error("This figure was deleted.");
    // The code stays here: it runs only in the sealed engine, and reading it could give the answer away.
    const { brief: _, code: _code, params, ...rest } = record, svg = path.join(this.folder(id), "figure.svg");
    return { ...rest, ...(record.answered && params ? { params } : {}), animations: this.settings().animations, picture: fs.existsSync(svg) ? { svg: fs.readFileSync(svg, "utf8") } : { png: `data:image/png;base64,${fs.readFileSync(path.join(this.folder(id), "figure.png")).toString("base64")}` } };
  }
  /** The frames of a figure's animation with its first values. */
  film(id: string): Film | undefined { try { return JSON.parse(gunzipSync(fs.readFileSync(path.join(this.folder(id), "film.json.gz"))).toString("utf8")) as Film; } catch { return undefined; } }
  saveFilm(id: string, film: Film) { if (this.get(id)) writeFile(path.join(this.folder(id), "film.json.gz"), gzipSync(JSON.stringify(film))); }
  list(): FigureRecord[] {
    let names: string[]; try { names = fs.readdirSync(path.join(this.root, "figures")); } catch { return []; }
    return names.filter(n => ID.test(n)).map(n => this.get(n)).filter(r => r !== undefined).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  remove(id: string) { fs.rmSync(this.folder(id), { recursive: true, force: true }); }
}
