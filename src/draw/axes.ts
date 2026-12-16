import { Canvas, COLORS, type Point } from "./canvas.ts";

export interface Range { min: number; max: number; step: number }
/** Data-to-pixel mapping with a framed plot area, ticks and axis titles. */
export class Axes {
  readonly box = { left: 84, top: 48, right: 24, bottom: 70 };
  constructor(private readonly c: Canvas, readonly x: Range, readonly y: Range) {}
  at(x: number, y: number): Point {
    const w = this.c.width - this.box.left - this.box.right, h = this.c.height - this.box.top - this.box.bottom;
    return [this.box.left + (x - this.x.min) / (this.x.max - this.x.min) * w, this.c.height - this.box.bottom - (y - this.y.min) / (this.y.max - this.y.min) * h];
  }
  frame(xTitle: string, yTitle: string, title?: string) {
    const ticks = ({ min, max, step }: Range) => Array.from({ length: Math.floor((max - min) / step + 1e-9) + 1 }, (_, i) => Number((min + i * step).toPrecision(10)));
    for (const x of ticks(this.x)) { this.c.line(this.at(x, this.y.min), this.at(x, this.y.max), { color: COLORS.grid, width: 1 }); const p = this.at(x, this.y.min); this.c.label(String(x), [p[0], p[1] + 18], { size: 17 }); }
    for (const y of ticks(this.y)) { this.c.line(this.at(this.x.min, y), this.at(this.x.max, y), { color: COLORS.grid, width: 1 }); const p = this.at(this.x.min, y); this.c.label(String(y), [p[0] - 10, p[1]], { size: 17, anchor: "end" }); }
    this.c.polyline([this.at(this.x.min, this.y.max), this.at(this.x.min, this.y.min), this.at(this.x.max, this.y.min), this.at(this.x.max, this.y.max), this.at(this.x.min, this.y.max)], { width: 1.5, color: COLORS.muted });
    this.c.label(xTitle, [(this.box.left + this.c.width - this.box.right) / 2, this.c.height - 20], { size: 19 });
    this.c.label(yTitle, [24, (this.box.top + this.c.height - this.box.bottom) / 2], { size: 19, rotate: -90 });
    if (title) this.c.label(title, [(this.box.left + this.c.width - this.box.right) / 2, 24], { size: 21 });
  }
}
