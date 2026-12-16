// The figure a question comes from: a page of a problem sheet, slides, a book or a photo of them. It is read and redrawn.
import fs from "node:fs"; import path from "node:path";
import type { Pdf } from "./pdf.ts"; import type { Original } from "./pipeline.ts"; import { rank, tokens } from "./search.ts";
export interface Named { file: string; page?: number; figure?: string }
const PICTURE = /\.(png|jpe?g|gif|bmp|tiff?)$/i, plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9.]+/g, " ").trim();
/** The page that has this problem or figure. Throws when the text does not settle it. */
export function choosePage(texts: string[], figure: string, query: string): number {
  if (texts.length === 1) return 1; const name = plain(figure), hits = name ? texts.flatMap((t, i) => ` ${plain(t)} `.includes(` ${name} `) || ` ${plain(t)} `.includes(` ${name}.`) ? [i] : []) : [];
  if (hits.length === 1) return hits[0]! + 1; const from = hits.length ? hits : texts.map((_, i) => i), best = rank(`${figure} ${query}`, from.map(i => tokens(texts[i]!)));
  if (!best.length || best[1] && best[1].score > best[0]!.score * 0.9 && !hits.length) throw new Error("Say which page of the file the figure is on."); return from[best[0]!.index]! + 1;
}
/** A full path, or the name of a file in the learner's course folders. The tutor often knows only the name. */
async function locate(wanted: string, files: () => Promise<string[]>): Promise<string> {
  if (path.isAbsolute(wanted) && fs.statSync(wanted, { throwIfNoEntry: false })?.isFile()) return path.resolve(wanted);
  const all = await files(), bare = (f: string) => plain(path.basename(f)), stem = (f: string) => plain(path.basename(f, path.extname(f))), name = path.basename(wanted), same = all.filter(f => bare(f) === plain(name)), hits = same.length ? same : all.filter(f => stem(f) === plain(name));
  if (hits.length > 1) { const ends = hits.filter(f => f.endsWith(path.sep + path.normalize(wanted).replace(/^(\.?\/)+/, ""))); if (ends.length === 1) return ends[0]!; throw new Error(`Several files have this name. Give the full path of one: ${hits.slice(0, 8).join(", ")}`); } if (hits[0]) return hits[0];
  const near = rank(stem(name), all.map(f => tokens(stem(f)))).slice(0, 6).map(r => path.basename(all[r.index]!)); throw new Error(`The source file was not found: ${wanted}.${all.length ? near.length ? ` The learner's course folders have: ${near.join(", ")}.` : " It is not in the learner's course folders either." : " Give its full path."}`);
}
export async function findOriginal(named: Named, query: string, pdf: Pick<Pdf, "pages" | "crop">, files: () => Promise<string[]> = async () => []): Promise<Original> {
  const file = await locate(named.file, files), stat = fs.statSync(file);
  const picture = PICTURE.test(file); if (!picture && !/\.pdf$/i.test(file)) throw new Error("A source must be a PDF or a picture (PNG, JPEG, GIF, BMP or TIFF). For another file, describe its figure in the brief and leave source out."); if (stat.size > 200 << 20) throw new Error("The source file is larger than 200 MB.");
  let page = picture ? 1 : named.page, text = ""; if (!picture) { const all = await pdf.pages(file); page ??= choosePage(all, named.figure ?? "", query); text = all[page - 1] ?? ""; } const name = path.basename(file), at = page!;
  return { ref: { file: name, path: file, page: at, caption: named.figure ?? "", kind: "diagram" }, where: `${picture ? "a picture" : `page ${at}`} from the learner's file ${name}.${named.figure ? ` The figure is the one for: ${named.figure}.` : ""}`, text, photo: false, png: () => pdf.crop(file, at, null, 1600), crop: box => { const m = 0.02; return pdf.crop(file, at, null, 1100, [Math.max(0, box[0] - m), Math.max(0, box[1] - m), Math.min(1, box[2] + m), Math.min(1, box[3] + m)]); } };
}
