import { Canvas, COLORS, type Point, type Stroke } from "./canvas.ts";
export interface Range { min: number; max: number; step: number }
export interface Box { left: number; top: number; right: number; bottom: number }
export const FULL: Box = { left: 84, top: 48, right: 736, bottom: 450 };
export const ticks = ({ min, max, step }: Range) => { const first = Math.ceil(min / step - 1e-9), last = Math.floor(max / step + 1e-9); return Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => Number(((first + i) * step).toPrecision(10)) + 0); };
/** A tick step of 1, 2 or 5 times a power of ten that gives about `count` intervals. */
export function nice(min: number, max: number, count = 6): Range {
  if (!(max > min)) { min -= 1; max += 1; }
  const raw = (max - min) / count, power = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(k => k * power).find(s => s >= raw - 1e-12)!;
  return { min: Math.floor(min / step + 1e-9) * step, max: Math.ceil(max / step - 1e-9) * step, step };
}
/** Data-to-pixel mapping for a plot area. */
export class Axes {
  /** The axes drawn most recently, so a template's axes can be reused by drawing code. */
  static readonly made: Axes[] = [];
  constructor(private readonly c: Canvas, readonly x: Range, readonly y: Range, readonly box: Box = FULL) { if (Axes.made.length < 8) Axes.made.push(this); }
  at(x: number, y: number): Point { return [this.box.left + (x - this.x.min) / (this.x.max - this.x.min) * (this.box.right - this.box.left), this.box.bottom - (y - this.y.min) / (this.y.max - this.y.min) * (this.box.bottom - this.box.top)]; }
  grid() {
    for (const x of ticks(this.x)) this.c.line(this.at(x, this.y.min), this.at(x, this.y.max), { color: COLORS.grid, width: 1 });
    for (const y of ticks(this.y)) this.c.line(this.at(this.x.min, y), this.at(this.x.max, y), { color: COLORS.grid, width: 1 });
  }
  frame(xTitle: string, yTitle: string, title?: string) {
    this.grid();
    for (const x of ticks(this.x)) { const p = this.at(x, this.y.min); this.c.label(String(x), [p[0], p[1] + 18], { size: 16 }); }
    for (const y of ticks(this.y)) { const p = this.at(this.x.min, y); this.c.label(String(y), [p[0] - 10, p[1]], { size: 16, anchor: "end" }); }
    this.c.rect(this.box.left, this.box.top, this.box.right - this.box.left, this.box.bottom - this.box.top, { stroke: { width: 1.5, color: COLORS.muted } });
    const mid = (this.box.left + this.box.right) / 2;
    if (xTitle) this.c.label(xTitle, [mid, this.box.bottom + 46], { size: 19 });
    if (yTitle) this.c.label(yTitle, [this.box.left - 60, (this.box.top + this.box.bottom) / 2], { size: 19, rotate: -90 });
    if (title) this.c.label(title, [mid, this.box.top - 24], { size: 21 });
  }
  /** Axes through the origin, for geometry rather than data. */
  cross({ numbers = true, names = ["x", "y"] as readonly [string, string], grid = true } = {}) {
    if (grid) this.grid();
    const x0 = Math.min(Math.max(0, this.x.min), this.x.max), y0 = Math.min(Math.max(0, this.y.min), this.y.max);
    this.c.arrow(this.at(this.x.min, y0), this.at(this.x.max, y0), { color: COLORS.muted, width: 1.8 });
    this.c.arrow(this.at(x0, this.y.min), this.at(x0, this.y.max), { color: COLORS.muted, width: 1.8 });
    if (numbers) {
      for (const x of ticks(this.x)) if (x !== x0 && x < this.x.max) { const p = this.at(x, y0); this.c.label(String(x), [p[0], p[1] + 15], { size: 14, color: COLORS.muted }); }
      for (const y of ticks(this.y)) if (y !== y0 && y < this.y.max) { const p = this.at(x0, y); this.c.label(String(y), [p[0] - 8, p[1]], { size: 14, color: COLORS.muted, anchor: "end" }); }
    }
    const px = this.at(this.x.max, y0), py = this.at(x0, this.y.max);
    this.c.label(names[0], [px[0] - 4, px[1] - 16], { size: 19 }); this.c.label(names[1], [py[0] + 16, py[1] + 8], { size: 19 });
  }
  /** Plot y = f(x), split where it leaves the plot area. */
  plot(f: (x: number) => number, stroke: Stroke = {}, from = this.x.min, to = this.x.max, samples = 240) {
    let run: Point[] = [];
    const flush = () => { if (run.length > 1) this.c.polyline(run, stroke); run = []; };
    for (let i = 0; i <= samples; i++) { const x = from + (to - from) * i / samples, y = f(x); if (Number.isFinite(y) && y >= this.y.min - 1e-9 && y <= this.y.max + 1e-9) run.push(this.at(x, y)); else flush(); }
    flush();
  }
}
/** Square-unit axes centred in a box, so circles stay round. */
export function plane(c: Canvas, reach: number, box: Box = { left: 130, top: 20, right: 630, bottom: 520 - 0 }): Axes {
  const r: Range = { min: -reach, max: reach, step: reach > 8 ? 5 : reach > 4 ? 2 : 1 };
  return new Axes(c, r, r, box);
}
