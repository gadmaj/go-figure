// A small local store of drawings that were already used, kept by part of the course. A later figure in the same part can
// start from one of them instead of from nothing.
import { EXAMPLES } from "../studio/examples/index.ts";
import type { Example } from "../studio/examples/types.ts";
import { readJson, writeFile } from "./files.ts";
import { rank, tokens } from "./search.ts";
export interface Kept { title: string; code: string; words: string; at: string }
interface Saved { version: 1; regions: Record<string, Kept[]> }
const PER_REGION = 12, REGIONS = 60, LONGEST = 6000;
const key = (section: string) => section.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 160);
const bag = (title: string, words: string) => [...tokens(title), ...tokens(title), ...tokens(words)];
/** The example library also shows how common each word is, so that a shelf with one drawing can be searched as well as a full one. */
let usual: string[][] | undefined;
/** Examples whose words fit the request, best first. */
export function closest(examples: readonly Example[], query: string, count: number): Example[] { const r = rank(query, examples.map(e => bag(`${e.id.replace(/-/g, " ")} ${e.title}`, e.topics))); return r.filter(x => x.score > (r[0]?.score ?? 0) * 0.35).slice(0, count).map(x => examples[x.index]!); }
export class Shelf {
  private data: Saved;
  constructor(private readonly file: string) { const s = readJson<Saved>(file); this.data = s?.version === 1 && s.regions ? s : { version: 1, regions: {} }; }
  add(section: string, title: string, words: string, code: string) {
    if (code.length > LONGEST) return; const k = key(section), old = (this.data.regions[k] ?? []).filter(x => x.code !== code && x.title !== title), all = { ...this.data.regions }; delete all[k];
    // The newest region goes last, so the ones that have not been used for longest are dropped first.
    all[k] = [...old, { title: title.slice(0, 200), words: words.slice(0, 600), code, at: new Date().toISOString() }].slice(-PER_REGION); this.data = { version: 1, regions: Object.fromEntries(Object.entries(all).slice(-REGIONS)) }; writeFile(this.file, JSON.stringify(this.data));
  }
  /** Up to `count` related drawings: from this part first, then clear matches from other parts. */
  find(section: string, query: string, count = 2): Kept[] {
    const own = this.data.regions[key(section)] ?? [], other = Object.entries(this.data.regions).filter(([k]) => k !== key(section)).flatMap(([, v]) => v), all = [...own, ...other]; usual ??= EXAMPLES.map(e => bag(e.title, e.topics));
    const found = rank(query, [...all.map(x => bag(x.title, x.words)), ...usual]).filter(r => r.index < all.length), pick = (mine: boolean, least: number) => found.filter(r => r.index < own.length === mine && r.score > least).map(r => all[r.index]!);
    return [...pick(true, 4), ...pick(false, 9)].slice(0, count);
  }
  count() { return Object.values(this.data.regions).reduce((n, v) => n + v.length, 0); }
  clear() { this.data = { version: 1, regions: {} }; writeFile(this.file, JSON.stringify(this.data)); }
}
