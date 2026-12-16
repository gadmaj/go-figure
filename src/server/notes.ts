// Notes behind a question's "Open provided notes" arrow: built-in ones and the learner's own sheets.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { NoteInfo, NoteView } from "../contract.ts";
import { NOTES, findNote } from "../notes/notes.ts";
import { ELEMENTS } from "../notes/elements.ts";
import { findTemplate } from "../templates/index.ts";
import { renderSvg } from "../templates/types.ts";
import type { Pdf } from "./pdf.ts";
const KINDS: Record<string, NoteView["kind"]> = { ".html": "html", ".htm": "html", ".md": "text", ".markdown": "text", ".txt": "text", ".pdf": "pdf", ".png": "image", ".jpg": "image", ".jpeg": "image", ".webp": "image", ".gif": "image" };
const MIME: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml" };
const MAX = 25 * 1048576;
export const sheetKind = (file: string) => KINDS[path.extname(file).toLowerCase()];
export const sheetId = (file: string) => `sheet-${createHash("sha256").update(file).digest("hex").slice(0, 10)}`;
export function checkSheet(file: string): void {
  if (!sheetKind(file)) throw new Error(`Use an HTML, PDF, Markdown, text or image file: ${file}`);
  if (fs.statSync(file).size > MAX) throw new Error(`This file is larger than 25 MB: ${file}`);
}
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", middot: "·", times: "×", deg: "°", minus: "−" };
const decode = (s: string) => s.replace(/&(#x?[\da-f]+|\w+);/gi, (all, e: string) => e[0] === "#" ? String.fromCodePoint(Number(e[1]!.toLowerCase() === "x" ? `0${e.slice(1)}` : e.slice(1)) || 32) : ENTITIES[e] ?? all);
/** Readable text of a page. KaTeX and MathML formulas come out as their TeX source. */
export function htmlText(html: string): string {
  const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/; let out = "", tex = false; const skip: string[] = [];
  for (const m of html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, "").matchAll(/<(\/?)([a-z][\w:-]*)([^>]*)>|([^<]+)|</gi)) {
    const [, close, name, attributes, text] = m, tag = name?.toLowerCase();
    if (text !== undefined) { if (!skip.length || tex) out += decode(text).replace(/\s+/g, " "); continue; } if (!tag) continue;
    if (tag === "annotation" && skip[0] === "math") { tex = !close && /x-tex/.test(attributes!); out += "$"; if (close) tex = false; continue; }
    if (skip.length) { if (close && skip.at(-1) === tag) skip.pop(); else if (!close && !VOID.test(tag) && !attributes!.endsWith("/")) skip.push(tag); continue; }
    if (!close && !VOID.test(tag) && !attributes!.endsWith("/") && (tag === "math" || tag === "svg" || tag === "head" || /aria-hidden="true"/.test(attributes!))) { skip.push(tag); continue; }
    if (tag === "td" || tag === "th") out += close ? " | " : ""; else if (tag === "br" || /^(p|div|li|tr|h[1-6]|section|article|table|ul|ol|header|pre)$/.test(tag)) { if (tag === "li" && !close) out += "\n- "; else if (/^h[1-6]$/.test(tag) && !close) out += "\n\n## "; else out += "\n"; }
  }
  return out.replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
/** One self-contained page. It may run its own scripts, but cannot load anything or reach the app. */
export function sealed(html: string, folder: string): string {
  const near = (ref: string) => { if (/^([a-z][\w+.-]*:|\/|#)/i.test(ref)) return; const full = path.resolve(folder, decodeURIComponent(ref.split(/[?#]/)[0]!)); return full.startsWith(folder + path.sep) && fs.existsSync(full) && fs.statSync(full).size < 5 * 1048576 ? full : undefined; };
  const page = html
    .replace(/<link\b[^>]*rel=["']?stylesheet[^>]*>/gi, tag => { const ref = /href=["']?([^"'\s>]+)/i.exec(tag)?.[1], file = ref && near(ref); return file ? `<style>${fs.readFileSync(file, "utf8").replace(/<\/style/gi, "<\\/style")}</style>` : tag; })
    .replace(/(<img\b[^>]*?\bsrc=)(["'])([^"']+)\2/gi, (all, start: string, q: string, ref: string) => { const file = near(ref), type = file && MIME[path.extname(file).toLowerCase()]; return file && type ? `${start}${q}data:${type};base64,${fs.readFileSync(file).toString("base64")}${q}` : all; });
  const rule = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:">`, head = /<head\b[^>]*>/i.exec(page);
  return head ? page.slice(0, head.index + head[0].length) + rule + page.slice(head.index + head[0].length) : rule + page;
}
export class Notes {
  constructor(private readonly sheets: () => string[], private readonly pdf: Pdf) {}
  private file(id: string) { const file = this.sheets().find(f => sheetId(f) === id); if (!file) throw new Error("This note is no longer in go figure! settings."); if (!fs.existsSync(file)) throw new Error(`This file was moved or deleted: ${path.basename(file)}`); checkSheet(file); return file; }
  private own(file: string): NoteInfo {
    let title = ""; if (sheetKind(file) === "html") try { title = decode(/<title[^>]*>([^<]*)/i.exec(fs.readFileSync(file, "utf8").slice(0, 20000))?.[1] ?? "").trim(); } catch { /* the file is checked when it is opened */ }
    return { id: sheetId(file), title: (title || path.basename(file, path.extname(file)).replace(/[-_]+/g, " ")).slice(0, 120), subject: "Your provided notes", own: true };
  }
  all(): NoteInfo[] { return [...this.sheets().map(f => this.own(f)), ...NOTES.map(({ id, title, subject }) => ({ id, title, subject, own: false }))]; }
  /** What a question offers. Without a list, the learner's own sheets. */
  offered(ids?: string[]): NoteInfo[] { const all = this.all(); return ids ? ids.flatMap(id => all.find(n => n.id === id) ?? []) : all.filter(n => n.own); }
  problems(ids?: string[]): string[] { const known = new Set(this.all().map(n => n.id)), bad = (ids ?? []).filter(id => !known.has(id)); return bad.length ? [`Unknown notes: ${bad.join(", ")}. Call go_figure_notes for the list.`] : []; }
  async view(id: string): Promise<NoteView> {
    const note = findNote(id);
    if (note) return { id, title: note.title, subject: note.subject, own: false, kind: "text", text: note.text.trim(), widget: note.widget, pictures: note.figures?.map(f => { const t = findTemplate(f.templateId)!; return { svg: renderSvg(t, f.values as never), title: t.describe(f.values as never) }; }) };
    const file = this.file(id), info = this.own(file), kind = sheetKind(file)!;
    if (kind === "html") return { ...info, kind, html: sealed(fs.readFileSync(file, "utf8"), path.dirname(file)) };
    if (kind === "pdf") return { ...info, kind, pages: (await this.pdf.text(file)).pages };
    if (kind === "image") return { ...info, kind, png: `data:${MIME[path.extname(file).toLowerCase()]};base64,${fs.readFileSync(file).toString("base64")}` };
    return { ...info, kind, text: fs.readFileSync(file, "utf8") };
  }
  async page(id: string, page: number): Promise<string> { return `data:image/png;base64,${Buffer.from(await this.pdf.crop(this.file(id), page, null, 1400)).toString("base64")}`; }
  /** What the tutor reads. */
  async text(id: string): Promise<string> {
    const note = findNote(id); if (note) return note.widget ? `${note.text}\n${ELEMENTS.map(e => `${e.number} ${e.symbol} ${e.mass}`).join(", ")}` : note.text.trim();
    const file = this.file(id), kind = sheetKind(file); if (kind === "image") return "This note is a picture."; return (kind === "pdf" ? (await this.pdf.text(file)).text : kind === "html" ? htmlText(fs.readFileSync(file, "utf8")) : fs.readFileSync(file, "utf8")).slice(0, 40000);
  }
}
