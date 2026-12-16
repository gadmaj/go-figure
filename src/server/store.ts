import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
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
    const { brief: _, ...rest } = record, svg = path.join(this.folder(id), "figure.svg");
    return { ...rest, animations: this.settings().animations, picture: fs.existsSync(svg) ? { svg: fs.readFileSync(svg, "utf8") } : { png: `data:image/png;base64,${fs.readFileSync(path.join(this.folder(id), "figure.png")).toString("base64")}` } };
  }
  list(): FigureRecord[] {
    let names: string[]; try { names = fs.readdirSync(path.join(this.root, "figures")); } catch { return []; }
    return names.filter(n => ID.test(n)).map(n => this.get(n)).filter(r => r !== undefined).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  remove(id: string) { fs.rmSync(this.folder(id), { recursive: true, force: true }); }
}
