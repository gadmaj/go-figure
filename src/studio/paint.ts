// Turns a manim-web scene into flat vector items, then into SVG paths. The still, the checker's picture and the frames of an
// animation all use this, so they look the same and stay sharp.
import { VMobject, type Mobject } from "manim-web";
import { FRAME, PAPER, SIZE } from "./size.ts";
export { FRAME, PAPER, SIZE };
const PX = SIZE.width / FRAME.width;
/** What go figure! adds to a manim-web object. */
export interface Extra { dash?: readonly [number, number]; z?: number; label?: { tex: string; width: number; height: number; rotate: number; fixed: boolean; halo: boolean; at: [number, number] }; /** 0 to 1: how much is drawn so far. */ reveal?: number; hidden?: boolean }
const extras = new WeakMap<object, Extra>();
export const extra = (o: object): Extra => { let e = extras.get(o); if (!e) extras.set(o, e = {}); return e; };
export interface Item { paths: number[][][]; fill?: string; fillOpacity: number; stroke?: string; strokeOpacity: number; width: number; dash?: readonly [number, number]; z: number; source: VMobject; /** Offset of a label that was moved to a free place. */ move?: readonly [number, number] }
export interface View { scale: number; x: number; y: number }
export const HOME: View = { scale: 1, x: 0, y: 0 };
export const lengthOf = (p: number[][]) => { let s = 0; for (let i = 3; i < p.length; i += 3) s += Math.hypot(p[i]![0]! - p[i - 3]![0]!, p[i]![1]! - p[i - 3]![1]!); return s; };
const mid = (a: number[], b: number[], t: number) => [a[0]! + (b[0]! - a[0]!) * t, a[1]! + (b[1]! - a[1]!) * t];
/** The first part of a path, `keep` long. */
export function cut(p: number[][], keep: number): number[][] {
  const out = [p[0]!]; for (let i = 3; i < p.length; i += 3) {
    const [a, b, c, d] = [p[i - 3]!, p[i - 2]!, p[i - 1]!, p[i]!], l = Math.hypot(d[0]! - a[0]!, d[1]! - a[1]!); if (l <= keep) { out.push(b, c, d); keep -= l; continue; }
    if (keep > 0) { const t = keep / l, q = mid(a, b, t), r = mid(b, c, t), s = mid(c, d, t), u = mid(q, r, t), v = mid(r, s, t); out.push(q, u, mid(u, v, t)); } break;
  } return out;
}
/** Every drawable shape in world units, back to front. */
export function items(mobjects: Iterable<Mobject>): Item[] {
  const out: Item[] = [];
  const visit = (o: Mobject, shade: number, z: number) => {
    const e = extra(o); if (e.hidden) return; const depth = e.z ?? z;
    if (o instanceof VMobject) {
      const all = o.getPoints(), w = all.length >= 4 ? o : undefined;
      if (w) {
        const lengths = w.getEffectiveSubpathLengths() ?? [all.length], reveal = e.reveal ?? 1; let paths: number[][][] = [], at = 0;
        for (const n of lengths) { const p = all.slice(at, at + n); at += n; if (p.length >= 4) { for (const q of p) if (!Number.isFinite(q[0]) || !Number.isFinite(q[1])) throw new Error("A coordinate is not a finite number. Check for division by zero or a value outside the function's domain."); paths.push(p); } }
        if (reveal < 1) { if (e.label) paths = paths.slice(0, Math.ceil(paths.length * reveal)); else { let left = paths.reduce((s, p) => s + lengthOf(p), 0) * reveal; paths = paths.flatMap(p => { const l = lengthOf(p); if (left <= 0) return []; const r = l <= left ? p : cut(p, left); left -= l; return r.length >= 4 ? [r] : []; }); } }
        const grown = e.label ? 1 : reveal < 1 ? Math.max(0, 2 * reveal - 1) : 1, opacity = w.opacity * shade;
        if (paths.length) out.push({ paths, fill: w.fillOpacity > 0 ? w.style.fillColor ?? w.color : undefined, fillOpacity: w.fillOpacity * grown * shade * (e.label ? w.opacity : 1), stroke: w.strokeWidth > 0 && w.opacity > 0 ? w.color : undefined, strokeOpacity: opacity, width: w.strokeWidth * 0.01, dash: e.dash, z: depth, source: w });
      }
    }
    for (const c of o.submobjects) visit(c, shade, depth);
  };
  for (const o of mobjects) visit(o, 1, 0);
  return out.map((i, n) => [i, n] as const).sort((a, b) => a[0].z - b[0].z || a[1] - b[1]).map(x => x[0]);
}
const num = (v: number, per = 100) => String(Math.round(v * per) / per);
const place = ({ scale, x, y }: View) => (p: readonly number[]): [number, number] => [SIZE.width / 2 + (p[0]! - x) * scale * PX, SIZE.height / 2 - (p[1]! - y) * scale * PX];
const closed = (p: number[][]) => Math.hypot(p[0]![0]! - p.at(-1)![0]!, p[0]![1]! - p.at(-1)![1]!) < 1e-6;
/** Backing that keeps a label readable on top of lines. */
export function halo(i: Item): number[][] | undefined { const l = extra(i.source).label; if (!l?.halo) return; const a = l.rotate * Math.PI / 180, w = l.width / 2 + 0.06, h = l.height / 2 + 0.05, c = i.source.getCenter(); return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [c[0] + x! * Math.cos(a) - y! * Math.sin(a), c[1] + x! * Math.sin(a) + y! * Math.cos(a)]); }
/** One shape as SVG path markup. The host checks it and adds the frame around it. */
export function toPath(i: Item, view: View, per = 100): string {
  const at = place(view), [mx, my] = i.move ?? [0, 0], xy = (p: readonly number[]) => at([p[0]! + mx, p[1]! + my]).map(v => num(v, per)).join(" ");
  const back = halo(i), d = i.paths.map(p => { let s = `M${xy(p[0]!)}`; for (let k = 1; k + 2 < p.length; k += 3) s += straight(p, k) ? `L${xy(p[k + 2]!)}` : `C${xy(p[k]!)} ${xy(p[k + 1]!)} ${xy(p[k + 2]!)}`; return s + (closed(p) ? "Z" : ""); }).join(""), dash = i.dash?.map(v => num(v * PX * view.scale)).join(" ");
  return `${back ? `<path d="M${back.map(xy).join("L")}Z" fill="${PAPER}"/>` : ""}<path d="${d}" ${i.fill ? `fill="${i.fill}" fill-opacity="${num(i.fillOpacity)}"` : `fill="none"`}${i.stroke ? ` stroke="${i.stroke}" stroke-width="${num(i.width * PX * view.scale)}" stroke-linecap="round" stroke-linejoin="round"${i.strokeOpacity < 1 ? ` stroke-opacity="${num(i.strokeOpacity)}"` : ""}${dash ? ` stroke-dasharray="${dash}"` : ""}` : ""}/>`;
}
export const toPaths = (list: readonly Item[], view: View): string => list.map(i => toPath(i, view)).join("");
/** Both handles on the line between the ends, so a plain line will do. */
const straight = (p: number[][], k: number) => { const a = p[k - 1]!, b = p[k + 2]!, dx = b[0]! - a[0]!, dy = b[1]! - a[1]!, off = (q: number[]) => Math.abs((q[0]! - a[0]!) * dy - (q[1]! - a[1]!) * dx); const l = Math.hypot(dx, dy) * 1e-3 + 1e-9; return off(p[k]!) < l && off(p[k + 1]!) < l; };
