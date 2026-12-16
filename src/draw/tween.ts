// Smooth change between two drawings: matching shapes move and recolour, the rest fade in or out.
import type { Point, Shape } from "./canvas.ts";
import { mix } from "./space.ts";
type Path = Extract<Shape, { kind: "path" }>; type Label = Extract<Shape, { kind: "label" }>;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k, between = (a: Point, b: Point, k: number): Point => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const place = (s: Path) => `${s.closed}${s.points.map(p => `${Math.round(p[0])},${Math.round(p[1])}`).join(" ")}`, sort = (s: Path) => `${s.closed}${s.points.length}${!!s.fill}${!!s.stroke}`, look = (s: Path) => `${s.closed}${s.stroke?.color}${s.fill}`;
/** The same line with `n` evenly spread points. */
function even(points: readonly Point[], n: number): Point[] {
  const at = [0]; for (let i = 1; i < points.length; i++) at.push(at[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1])); const total = at.at(-1)! || 1; let i = 1;
  return Array.from({ length: n }, (_, k) => { const d = total * k / (n - 1); while (i < points.length - 1 && at[i]! < d) i++; return between(points[i - 1]!, points[i]!, Math.min(1, Math.max(0, (d - at[i - 1]!) / (at[i]! - at[i - 1]! || 1)))); });
}
const faded = (s: Shape, k: number): Shape => s.kind === "label" ? { ...s, opacity: s.opacity * k, halo: s.halo && k > 0.6 } : { ...s, fillOpacity: s.fillOpacity * k, stroke: s.stroke && { ...s.stroke, opacity: s.stroke.opacity * k } };
function path(a: Path, b: Path, k: number): Shape {
  const n = a.points.length === b.points.length ? 0 : 160, p = n ? even(a.points, n) : a.points, q = n ? even(b.points, n) : b.points, s = a.stroke, r = b.stroke;
  return { ...b, points: q.map((x, i) => between(p[i]!, x, k)), fill: a.fill && b.fill ? mix(a.fill, b.fill, k) : b.fill ?? a.fill, fillOpacity: a.fill || b.fill ? lerp(a.fill ? a.fillOpacity : 0, b.fill ? b.fillOpacity : 0, k) : b.fillOpacity, stroke: s && r ? { color: mix(s.color, r.color, k), width: lerp(s.width, r.width, k), dash: k < 0.5 ? s.dash : r.dash, opacity: lerp(s.opacity, r.opacity, k) } : r ? { ...r, opacity: r.opacity * k } : s && { ...s, opacity: s.opacity * (1 - k) } };
}
/** Which shape of `a` each shape of `b` continues, by index. */
export function match(a: readonly Shape[], b: readonly Shape[]): Map<number, number> {
  const pairs = new Map<number, number>(), used = new Set<number>(), take = (key: (s: Shape) => string | undefined, all: boolean) => {
    const A = new Map<string, number[]>(), B = new Map<string, number[]>();
    for (const [list, into, skip] of [[a, A, (i: number) => used.has(i)], [b, B, (i: number) => pairs.has(i)]] as const) list.forEach((s, i) => { const k = skip(i) ? undefined : key(s); if (k !== undefined) into.set(k, [...into.get(k) ?? [], i]); });
    for (const [k, to] of B) { const from = A.get(k); if (!from || !all && from.length !== to.length) continue; to.slice(0, from.length).forEach((j, n) => { pairs.set(j, from[n]!); used.add(from[n]!); }); }
  };
  take(s => s.kind === "path" ? place(s) : `${s.tex}@${Math.round(s.at[0])},${Math.round(s.at[1])}`, true); // did not move
  take(s => s.kind === "label" ? s.tex : undefined, true); // the same text somewhere else
  take(s => s.kind === "path" ? sort(s) + look(s) : undefined, false); take(s => s.kind === "path" ? sort(s) : undefined, false); take(s => s.kind === "path" && !s.closed ? look(s) : undefined, false);
  return pairs;
}
export function blend(a: readonly Shape[], b: readonly Shape[], k: number, pairs = match(a, b)): Shape[] {
  if (k <= 0) return [...a]; if (k >= 1) return [...b]; const kept = new Set(pairs.values()), out: Shape[] = []; let next = 0;
  const leave = (to: number) => { for (; next < to; next++) if (!kept.has(next)) out.push(faded(a[next]!, Math.max(0, 1 - 2 * k))); };
  b.forEach((s, i) => { const j = pairs.get(i); if (j === undefined) { out.push(faded(s, s.kind === "label" ? Math.max(0, 2 * k - 1) : k)); return; } if (j >= next) leave(j); const o = a[j]!; out.push(s.kind === "path" ? path(o as Path, s, k) : { ...s, at: between((o as Label).at, s.at, k), size: lerp((o as Label).size, s.size, k), color: mix((o as Label).color, s.color, k), opacity: lerp((o as Label).opacity, s.opacity, k) }); });
  leave(a.length); return out;
}
/** The separate states of a drawing that changes in steps: when each begins, and its shapes. */
export function states(draw: (t: number) => Shape[], samples: number): { from: number; shapes: Shape[] }[] {
  const out: { from: number; shapes: Shape[] }[] = []; let last = "";
  for (let i = 0; i <= samples; i++) { const shapes = draw(i / samples), key = JSON.stringify(shapes); if (key !== last) out.push({ from: i / samples, shapes }); last = key; } return out;
}
/** Shapes at time t, gliding over each change for at most `glide` of the whole time. */
export function smooth(list: ReturnType<typeof states>, t: number, glide: number): Shape[] {
  let i = list.length - 1; while (i > 0 && list[i]!.from > t) i--;
  if (t <= 0 || t >= 1) return list[i]!.shapes;
  for (const j of [i, i + 1]) { const b = list[j], a = list[j - 1]; if (!a || !b || j === 1 && b.from < 0.01) continue; // A change at the very end still has to finish by the end.
    const rest = (list[j + 1]?.from ?? 1) - b.from, w = Math.min(glide, 0.8 * (b.from - a.from), rest > 0.02 ? 0.8 * rest : glide), end = Math.min(1, b.from + w / 2), s = (t - end + w) / w; if (s > 0 && s < 1) return blend(a.shapes, b.shapes, s * s * (3 - 2 * s)); }
  return list[i]!.shapes;
}
