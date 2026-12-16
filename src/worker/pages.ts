// Finds figures and photos in PDFs. Runs in its own thread so the app stays responsive.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import * as mupdf from "mupdf";
export type Box = [number, number, number, number];
export interface Found { page: number; box: Box; caption: string; text: string; kind: "diagram" | "photo" }
const area = (b: Box) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const join = (a: Box, b: Box): Box => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
const near = (a: Box, b: Box, gap: number) => a[0] - gap < b[2] && b[0] - gap < a[2] && a[1] - gap < b[3] && b[1] - gap < a[3];
/** Merge boxes that touch or nearly touch until nothing changes. */
export function cluster(boxes: Box[], gap: number): Box[] {
  let out = boxes.slice(0, 1500);
  for (let changed = true; changed;) {
    changed = false; const next: Box[] = [];
    for (const b of out) { const i = next.findIndex(n => near(n, b, gap)); if (i < 0) next.push(b); else { next[i] = join(next[i]!, b); changed = true; } }
    out = next;
  }
  return out;
}
interface Line { box: Box; text: string; size: number }
const CAPTION = /^\s*(fig(?:ure|\.)?|scheme|plate|chart)\s*\.?\s*[\dA-Z]/i;

function lines(page: mupdf.Page): Line[] {
  const out: Line[] = []; let line: Line | undefined;
  const s = page.toStructuredText("preserve-whitespace");
  try {
    s.walk({
      beginLine(box: mupdf.Rect) { line = { box: box as Box, text: "", size: 0 }; },
      onChar(c: string, _o: mupdf.Point, _f: mupdf.Font, size: number) { if (line) { line.text += c; line.size = Math.max(line.size, size); } },
      endLine() { if (line?.text.trim()) out.push({ ...line, text: line.text.replace(/\s+/g, " ").trim() }); line = undefined; },
    });
  } finally { s.destroy(); }
  return out;
}
/** Photographs have many different colours; drawings and screenshots have few. */
function isPhoto(image: mupdf.Image): boolean {
  if (image.getWidth() < 160 || image.getHeight() < 120 || image.getWidth() * image.getHeight() > 25e6) return false;
  let raw: mupdf.Pixmap | undefined, map: mupdf.Pixmap | undefined;
  try {
    raw = map = image.toPixmap();
    if (raw.getNumberOfComponents() - raw.getAlpha() !== 3) map = raw.convertToColorSpace(mupdf.ColorSpace.DeviceRGB, false);
    const p = map.getPixels(), n = map.getNumberOfComponents(), stride = map.getStride(), w = map.getWidth(), h = map.getHeight(), seen = new Map<number, number>(); let total = 0;
    for (let y = 0; y < h; y += Math.ceil(h / 90)) for (let x = 0; x < w; x += Math.ceil(w / 90)) { const i = y * stride + x * n, key = (p[i]! >> 4) << 8 | (p[i + 1]! >> 4) << 4 | p[i + 2]! >> 4; seen.set(key, (seen.get(key) ?? 0) + 1); total++; }
    return seen.size > 140 && Math.max(...seen.values()) / total < 0.45;
  } catch { return false; } finally { if (map !== raw) map?.destroy(); raw?.destroy(); }
}
export function scanPage(page: mupdf.Page, number: number, repeated?: ReadonlySet<string>): { found: Found[]; keys: string[] } {
  const bounds = page.getBounds() as Box, whole = area(bounds), text = lines(page), shapes: Box[] = [], pictures: { box: Box; image: mupdf.Image }[] = [], keys: string[] = [];
  const inside = (b: Box): Box => [Math.max(b[0], bounds[0]), Math.max(b[1], bounds[1]), Math.min(b[2], bounds[2]), Math.min(b[3], bounds[3])];
  const stroke = new mupdf.StrokeState({ lineCap: "Butt", lineJoin: "Miter", lineWidth: 1, miterLimit: 10 });
  const add = (b: mupdf.Rect) => {
    const c = inside(b as Box), w = c[2] - c[0], h = c[3] - c[1]; if (w < 0 || h < 0 || (w < 3 && h < 3) || w * h > whole * 0.85) return;
    const key = c.map(Math.round).join(); keys.push(key); if (!repeated?.has(key)) shapes.push(c);
  };
  const device = new mupdf.Device({
    fillPath: (p, _e, m) => add(p.getBounds(null as unknown as mupdf.StrokeState, m)),
    strokePath: (p, _s, m) => add(p.getBounds(stroke, m)),
    fillImage: (image, m) => { const c = inside(mupdf.Rect.transform([0, 0, 1, 1], m) as Box), key = `i${c.map(Math.round).join()}`; keys.push(key); if (!repeated?.has(key) && area(c) >= whole * 0.012) pictures.push({ box: c, image }); },
  });
  try { page.runPageContents(device, mupdf.Matrix.identity); device.close(); } finally { device.destroy(); }
  const slide = bounds[2] - bounds[0] > bounds[3] - bounds[1];
  const title = (slide ? text.filter(l => l.box[1] < bounds[1] + (bounds[3] - bounds[1]) * 0.35) : []).sort((a, b) => b.size - a.size)[0]?.text ?? "";
  const all = text.map(l => l.text).join(" "), captions = text.filter(l => CAPTION.test(l.text)), found: Found[] = [];
  for (const g of cluster([...shapes, ...pictures.map(p => p.box)], slide ? 22 : 12)) {
    if (area(g) < whole * 0.035 || g[2] - g[0] < 70 || g[3] - g[1] < 55) continue;
    const caption = captions.map(l => ({ l, d: l.box[1] >= g[3] - 8 ? l.box[1] - g[3] : l.box[3] <= g[1] + 8 ? (g[1] - l.box[3]) * 1.5 : 0 })).filter(x => x.d < 70 && x.l.box[0] < g[2] && x.l.box[2] > g[0]).sort((a, b) => a.d - b.d)[0]?.l;
    const own = pictures.filter(p => near(p.box, g, 0)).sort((a, b) => area(b.box) - area(a.box));
    if (!slide && !caption && !own.length) continue; // ruled lines and tables in a document
    // A long caption continues on the next lines of the same column.
    const full = caption ? [caption, ...text.filter(l => { const down = l.box[1] - caption.box[1]; return l !== caption && (Math.abs(down) < 3 ? l.box[0] > caption.box[0] && l.box[0] < caption.box[2] + 40 : down > 0 && down < caption.size * 5 && Math.abs(l.box[0] - caption.box[0]) < 40); }).sort((a, b) => a.box[1] - b.box[1] || a.box[0] - b.box[0]).slice(0, 4)].map(l => l.text).join(" ") : "";
    // Underlines and links in the body text can join the figure's box. The figure ends where its caption starts.
    if (caption && caption.box[1] > g[1] + 40 && caption.box[1] < g[3] - 8) g[3] = caption.box[1] - 2;
    let box = g; for (const l of text) if (l !== caption && near(l.box, g, 10) && l.text.length < 60 && area(join(box, l.box)) < area(box) * 1.35) box = join(box, l.box);
    found.push({ page: number, box: inside([box[0] - 6, box[1] - 6, box[2] + 6, box[3] + 6]), caption: (full || title).slice(0, 400), text: all.slice(0, 900), kind: own[0] && area(own[0].box) > area(g) * 0.5 && isPhoto(own[0].image) ? "photo" : "diagram" });
  }
  return { found, keys };
}
const IMAGE = /\.(png|jpe?g|gif|bmp|tiff?)$/i;
export interface ScanResult { hash: string; found: Found[]; pages: number }
export function scan(file: string): ScanResult {
  const bytes = fs.readFileSync(file), hash = createHash("sha256").update(bytes).digest("hex");
  if (IMAGE.test(file)) { const image = new mupdf.Image(bytes), w = image.getWidth(), h = image.getHeight(); try { return { hash, pages: 1, found: w < 200 || h < 150 ? [] : [{ page: 1, box: [0, 0, w, h], caption: "", text: "", kind: isPhoto(image) ? "photo" : "diagram" }] }; } finally { image.destroy(); } }
  const doc = mupdf.Document.openDocument(bytes, "application/pdf");
  try {
    if (doc.needsPassword()) throw new Error("This PDF has a password.");
    const pages = Math.min(doc.countPages(), 1500), count = new Map<string, number>(), found: Found[] = [];
    const each = (i: number, use: (page: mupdf.Page) => void) => { const page = doc.loadPage(i); try { use(page); } catch { /* one broken page does not hide the rest */ } finally { page.destroy(); } };
    // Logos, rules and backgrounds repeat on many pages at the same place. Sample pages to find them.
    const step = Math.max(1, Math.floor(pages / 12)); let sampled = 0;
    if (pages >= 4) for (let i = 0; i < pages; i += step) each(i, page => { for (const k of new Set(scanPage(page, i + 1).keys)) count.set(k, (count.get(k) ?? 0) + 1); sampled++; });
    const repeated = new Set([...count].filter(([, n]) => n >= 3 && n > sampled * 0.4).map(([k]) => k));
    for (let i = 0; i < pages; i++) each(i, page => found.push(...scanPage(page, i + 1, repeated).found));
    return { hash, pages, found };
  } finally { doc.destroy(); }
}
/** The picture at `box`, `width` pixels wide. `part` takes a piece of it, as fractions from 0 to 1. */
export function crop(file: string, number: number, box: Box | null, width: number, part?: Box): Uint8Array {
  const bytes = fs.readFileSync(file), picture = IMAGE.exec(file)?.[1]?.toLowerCase().replace(/^jpg$/, "jpeg");
  const doc = mupdf.Document.openDocument(bytes, picture ? `image/${picture}` : "application/pdf");
  try {
    const count = doc.countPages(); if (number < 1 || number > count) throw new Error(`${path.basename(file)} has ${count} page${count === 1 ? "" : "s"}, so there is no page ${number}.`);
    const page = doc.loadPage(number - 1);
    try {
      const a = picture || !box ? page.getBounds() as Box : box, w = a[2] - a[0], h = a[3] - a[1], b: Box = part ? [a[0] + part[0] * w, a[1] + part[1] * h, a[0] + part[2] * w, a[1] + part[3] * h] : a, scale = Math.min(6, width / (b[2] - b[0]), 2400 / (b[3] - b[1]));
      const map = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, Math.round((b[2] - b[0]) * scale), Math.round((b[3] - b[1]) * scale)], false);
      try { map.clear(255); const device = new mupdf.DrawDevice([scale, 0, 0, scale, -b[0] * scale, -b[1] * scale], map); page.run(device, mupdf.Matrix.identity); device.close(); device.destroy(); return map.asPNG().slice(); } finally { map.destroy(); }
    } finally { page.destroy(); }
  } finally { doc.destroy(); }
}
/** Page count and the plain text of a PDF, up to a limit. */
export function text(file: string, limit = 40000): { pages: number; text: string } {
  const doc = mupdf.Document.openDocument(fs.readFileSync(file), "application/pdf");
  try {
    const pages = doc.countPages(); let out = "";
    for (let i = 0; i < pages && out.length < limit; i++) { const page = doc.loadPage(i); try { out += lines(page).map(l => l.text).join("\n") + "\n\n"; } finally { page.destroy(); } }
    return { pages, text: out.slice(0, limit) };
  } finally { doc.destroy(); }
}
/** The text of each page, to find the one with a given problem. */
export function pages(file: string): string[] {
  const doc = mupdf.Document.openDocument(fs.readFileSync(file), "application/pdf");
  try { if (doc.needsPassword()) throw new Error("This PDF has a password."); return Array.from({ length: Math.min(doc.countPages(), 1500) }, (_, i) => { try { const page = doc.loadPage(i); try { return lines(page).map(l => l.text).join("\n").slice(0, 6000); } finally { page.destroy(); } } catch { return ""; } }); } finally { doc.destroy(); }
}
