import { Canvas, COLORS, type Point, type Stroke } from "./canvas.ts";
export type Vec = readonly [number, number, number];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: Vec): Vec => { const k = Math.hypot(...a) || 1; return [a[0] / k, a[1] / k, a[2] / k]; };
export function mix(a: string, b: string, k: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16), t = Math.min(1, Math.max(0, k));
  return `#${[0, 1, 2].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, "0")).join("")}`;
}
/** Orthographic 3D view with z up. Drawing is queued and painted back to front. */
export class Space {
  private queue: { depth: number; paint(): void }[] = [];
  private readonly right: Vec; private readonly up: Vec; private readonly eye: Vec;
  constructor(private readonly c: Canvas, readonly scale: number, azimuth = -0.9, elevation = 0.42, private readonly centre: Point = [380, 270]) {
    this.eye = [Math.cos(elevation) * Math.cos(azimuth), Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation)];
    this.right = [-Math.sin(azimuth), Math.cos(azimuth), 0]; this.up = cross(this.eye, this.right);
  }
  at(v: Vec): Point { return [this.centre[0] + this.scale * dot(v, this.right), this.centre[1] - this.scale * dot(v, this.up)]; }
  depth(v: Vec) { return dot(v, this.eye); }
  private push(depth: number, paint: () => void) { this.queue.push({ depth, paint }); }
  /** Split into short pieces so a line can pass behind and in front of a surface. */
  curve(points: readonly Vec[], stroke: Stroke = {}, piece = 6) { for (let i = 0; i < points.length - 1; i += piece) { const part = points.slice(i, i + piece + 1); this.push(Math.max(...part.map(p => this.depth(p))) + 0.08, () => this.c.polyline(part.map(p => this.at(p)), stroke)); } }
  line(a: Vec, b: Vec, stroke: Stroke = {}, pieces = 8) { this.curve(Array.from({ length: pieces + 1 }, (_, i) => add(a, sub(b, a), i / pieces)), stroke, 1); }
  arrow(a: Vec, b: Vec, stroke: Stroke = {}) { this.push(Math.max(this.depth(a), this.depth(b)) + 0.05, () => this.c.arrow(this.at(a), this.at(b), stroke)); }
  dot(v: Vec, r = 6, color: string = COLORS.yellow) { this.push(this.depth(v) + 0.1, () => this.c.dot(this.at(v), r, color)); }
  label(tex: string, v: Vec, offset: Point = [0, 0], options: Parameters<Canvas["label"]>[2] = {}) { this.push(1e6, () => { const p = this.at(v); this.c.label(tex, [p[0] + offset[0], p[1] + offset[1]], options); }); }
  face(points: readonly Vec[], color: string, opacity = 0.85, stroke?: Stroke) {
    const normal = unit(cross(sub(points[1]!, points[0]!), sub(points[2]!, points[0]!))), light = Math.abs(dot(normal, unit([0.5, -0.6, 0.75])));
    this.push(points.reduce((s, p) => s + this.depth(p), 0) / points.length, () => this.c.polygon(points.map(p => this.at(p)), mix("#0b1f26", color, 0.35 + 0.65 * light), opacity, stroke));
  }
  surface(f: (u: number, v: number) => Vec, [u0, u1]: Point, [v0, v1]: Point, nu: number, nv: number, color: string | ((u: number, v: number) => string), opacity = 0.85, lines = true) {
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const u = (k: number) => u0 + (u1 - u0) * k / nu, v = (k: number) => v0 + (v1 - v0) * k / nv, paint = typeof color === "string" ? color : color(u(i + 0.5), v(j + 0.5));
      this.face([f(u(i), v(j)), f(u(i + 1), v(j)), f(u(i + 1), v(j + 1)), f(u(i), v(j + 1))], paint, opacity, lines ? { color: paint, width: 0.6, opacity: 0.55 } : undefined);
    }
  }
  axes(reach: number, names: readonly [string, string, string] = ["x", "y", "z"]) {
    ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec[]).forEach((d, i) => { const end = add([0, 0, 0], d, reach); this.arrow([0, 0, 0], end, { color: COLORS.muted, width: 2 }); this.label(names[i]!, add([0, 0, 0], d, reach * 1.1), [0, 0], { size: 19 }); });
  }
  flush() { this.queue.sort((a, b) => a.depth - b.depth).forEach(q => q.paint()); this.queue = []; }
}
