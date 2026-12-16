import type { PluginFrontendContext } from "learnharness-plugin-api";
import type { NoteInfo, NoteView } from "../contract.ts";
import { ELEMENTS, type Element as Atom, type Family } from "../notes/elements.ts";
import { el, message } from "./dom.ts";
type Ctx = Pick<PluginFrontendContext, "ui" | "call">;
const FAMILIES: [Family, string][] = [["alkali", "Alkali metal"], ["alkaline", "Alkaline earth"], ["transition", "Transition metal"], ["metal", "Other metal"], ["metalloid", "Metalloid"], ["nonmetal", "Nonmetal"], ["halogen", "Halogen"], ["noble", "Noble gas"], ["lanthanide", "Lanthanide"], ["actinide", "Actinide"]];
/** The table, with the pointed-at element shown large in the gap at the top. */
export function periodicTable(doc: Document): HTMLElement {
  const scroll = el(doc, "div", "gf-pt-scroll"), table = el(doc, "div", "gf-pt"), big = el(doc, "div", "gf-pt-big"), cells = new Map<HTMLElement, Atom>(); scroll.tabIndex = 0; scroll.setAttribute("role", "group"); scroll.setAttribute("aria-label", "Periodic table"); big.setAttribute("aria-live", "polite");
  const show = (a: Atom) => { const name = el(doc, "div"); name.append(el(doc, "strong", "", a.name), el(doc, "span", "", `Number ${a.number} · ${a.mass}${a.mass[0] === "[" ? "" : " g/mol"}`), el(doc, "span", "", FAMILIES.find(f => f[0] === a.family)?.[1] ?? "Properties not well known")); big.replaceChildren(el(doc, "span", "gf-pt-symbol", a.symbol), name); };
  for (const a of ELEMENTS) { const cell = el(doc, "div", `gf-el gf-${a.family}`); cell.style.gridArea = `${a.row} / ${a.column}`; cell.title = a.name; cell.append(el(doc, "span", "", String(a.number)), el(doc, "b", "", a.symbol), el(doc, "span", "", a.mass)); cells.set(cell, a); table.append(cell); }
  for (const [row, text] of [[6, "57–71"], [7, "89–103"]] as const) { const gap = el(doc, "div", "gf-el gf-gap", text); gap.style.gridArea = `${row} / 3`; table.append(gap); }
  const point = (e: Event) => { const a = cells.get((e.target as HTMLElement).closest<HTMLElement>(".gf-el")!); if (a) show(a); }; table.addEventListener("pointerover", point); table.addEventListener("click", point);
  show(ELEMENTS[25]!); table.append(big); scroll.append(table); return scroll;
}
const figure = (doc: Document, svg: string, title: string) => { const box = el(doc, "div", "gf-note-figure"); box.innerHTML = svg; box.title = title; return box; };
async function open(box: HTMLElement, ctx: Ctx, id: string, signal: AbortSignal, full = false): Promise<void> {
  const doc = box.ownerDocument, status = el(doc, "p", "gf-status", "Opening…"); status.setAttribute("role", "status"); box.append(status);
  let note: NoteView; try { note = await ctx.call<NoteView>("note", { id }); } catch (error) { if (!signal.aborted) status.textContent = message(error); return; } if (signal.aborted) return; status.remove();
  if (!full) ctx.ui.mountButton(box, { label: "Open full size", variant: "ghost", size: "sm", onClick() { ctx.ui.openSurface({ title: note.title, background: "opaque", content(body, inner) { const wide = el(doc, "div", "gf-note-full"); body.append(wide); void open(wide, ctx, id, inner, true); } }, { signal }); } }, { signal });
  const view = el(doc, "div", `gf-note-view gf-note-${note.kind}`); box.append(view);
  if (note.kind === "html") { const frame = el(doc, "iframe"); frame.title = note.title; /* no same-origin: the page cannot reach the app */ frame.setAttribute("sandbox", "allow-scripts"); frame.srcdoc = note.html!; view.append(frame); return; }
  if (note.kind === "image") { const img = el(doc, "img"); img.src = note.png!; img.alt = note.title; view.append(img); return; }
  if (note.kind === "pdf") {
    const load = new IntersectionObserver(seen => { for (const s of seen) if (s.isIntersecting) { const img = s.target as HTMLImageElement, page = Number(img.dataset.page); load.unobserve(img); ctx.call<string>("note.page", { id, page }).then(src => { img.src = src; }, error => { img.alt = message(error); }); } }, { rootMargin: "600px" });
    for (let page = 1; page <= note.pages!; page++) { const img = el(doc, "img"); img.dataset.page = String(page); img.alt = `Page ${page}`; view.append(img); load.observe(img); } signal.addEventListener("abort", () => load.disconnect(), { once: true }); return;
  }
  if (note.pictures) { const row = el(doc, "div", "gf-note-figures"); row.append(...note.pictures.map(p => figure(doc, p.svg, p.title))); view.append(row); }
  const text = el(doc, "div"); if (note.widget === "periodic-table") view.append(periodicTable(doc)); view.append(text); ctx.ui.mountMarkdown(text, { text: note.text! }, { signal });
}
/** One arrow per note, so several can stay open. */
export function noteList(box: HTMLElement, ctx: Ctx, notes: NoteInfo[], signal: AbortSignal) {
  for (const n of notes) { const own = el(box.ownerDocument, "div"); box.append(own); const d = ctx.ui.mountDisclosure(own, { label: n.title, expanded: false, onChange: expanded => d.update({ expanded }), content: (inner, s) => { const view = el(inner.ownerDocument, "div", "gf-note"); inner.append(view); void open(view, ctx, n.id, s); } }, { signal }); }
}
/** The "Open provided notes" arrow in a question. Shows nothing when the question offers no notes. */
export async function mountNotes(box: HTMLElement, ctx: Ctx, ids: string[] | undefined, signal: AbortSignal) {
  let notes: NoteInfo[]; try { notes = await ctx.call<NoteInfo[]>("notes", { ids: ids ?? null }); } catch { return; } if (signal.aborted || !notes.length) return;
  const d = ctx.ui.mountDisclosure(box, { label: "Open provided notes", expanded: false, onChange: expanded => d.update({ expanded, label: expanded ? "Close provided notes" : "Open provided notes" }), content(inner, s) { const view = el(inner.ownerDocument, "div", "gf-notes"); inner.append(view); if (notes.length === 1) { view.append(el(view.ownerDocument, "strong", "", notes[0]!.title)); void open(view, ctx, notes[0]!.id, s); } else noteList(view, ctx, notes, s); } }, { signal });
}
