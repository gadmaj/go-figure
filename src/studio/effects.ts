// manim-web draws a few effects straight into WebGL, which nothing here shows. These take the same options and use plain
// shapes instead, which are on the scene only while the effect plays.
import * as M from "manim-web";
import { cut, extra, items, lengthOf } from "./paint.ts";
type Any = any; // manim-web's private members
type Path = number[][];
let stage: M.Scene | undefined;
export const useStage = (s: M.Scene) => { stage = s; };
const onStage = (m: Any): boolean => { for (let o = m; o; o = o.parent) if (stage && [...stage.mobjects].includes(o)) return true; return false; };
/** Smooth path through straight pieces, in the form manim-web stores: handles on the line. */
const straight = (p: Path): Path => p.flatMap((q, i) => { const a = p[i - 1]; return a ? [1 / 3, 2 / 3, 1].map(t => [a[0]! + (q[0]! - a[0]!) * t, a[1]! + (q[1]! - a[1]!) * t, 0]) : [[q[0]!, q[1]!, 0]]; });
const around = (c: readonly number[], r: number): Path => { const k = 4 / 3 * Math.tan(Math.PI / 16), at = (t: number, s = 0) => [c[0]! + r * (Math.cos(t) - s * Math.sin(t)), c[1]! + r * (Math.sin(t) + s * Math.cos(t)), 0], out: Path = [at(0)]; for (let i = 0; i < 8; i++) out.push(at(i * Math.PI / 4, k), at((i + 1) * Math.PI / 4, -k), at((i + 1) * Math.PI / 4)); return out; };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
class Effect extends M.Animation {
  protected made: M.VMobject[] = []; protected paths: Path[] = []; protected box = [0, 0, 0, 0]; protected center = [0, 0]; protected readonly o: Any;
  constructor(m: M.Mobject, o: Any = {}, seconds = 1) { super(m, { duration: seconds, ...o }); this.o = o; }
  /** A shape in the frame, with its colour and line width in hundredths of a unit. */
  protected draw(paths: Path[], color: string, width: number): M.VMobject { const s = new M.VMobject(); s.setColor(color); s.fillOpacity = 0; s.strokeWidth = width; extra(s).z = 9; this.shape(s, paths); this.made.push(s); return s; }
  protected shape(s: M.VMobject, paths: Path[]) { const all = paths.filter(p => p.length >= 4); extra(s).hidden = !all.length; if (all.length) { s.setPoints(all.flat() as never); s.setBaseSubpathLengths(all.map(p => p.length)); } }
  protected start() {}
  override begin() {
    super.begin(); this.made = []; this.paths = items([this.mobject]).flatMap(i => i.paths); const p = this.paths.flat(), c = this.mobject.getCenter(); if (p.length) { const x = p.map(q => q[0]!), y = p.map(q => q[1]!), low = (v: number[]) => v.reduce((a, b) => Math.min(a, b)), high = (v: number[]) => v.reduce((a, b) => Math.max(a, b)); this.box = [low(x), low(y), high(x), high(y)]; } else this.box = [c[0], c[1], c[0], c[1]];
    this.center = [(this.box[0]! + this.box[2]!) / 2, (this.box[1]! + this.box[3]!) / 2]; this.start(); if (this.made.length) stage?.add(...this.made); this.interpolate(0);
  }
  override interpolate(_: number) {}
  override finish() { super.finish(); if (this.made.length) stage?.remove(...this.made); this.made = []; }
}
export class Circumscribe extends Effect {
  protected override start() {
    const b = this.o.buff ?? 0.2, [x0, y0, x1, y1] = [this.box[0]! - b, this.box[1]! - b, this.box[2]! + b, this.box[3]! + b], round = this.o.shape === "circle" || this.o.shape === M.Circle;
    this.draw([round ? around(this.center, Math.hypot(x1 - x0, y1 - y0) / 2) : straight([[x0, y1], [x1, y1], [x1, y0], [x0, y0], [x0, y1]])], this.o.color ?? "#FFFF00", this.o.strokeWidth ?? 4);
  }
  override interpolate(a: number) { const s = this.made[0]; if (!s) return; const rest = this.o.timeWidth ?? 0.3, full = Math.max(0.01, 1 - rest); extra(s).reveal = Math.min(1, a / full); s.opacity = this.o.fadeOut !== false && a > full ? clamp(1 - (a - full) / rest) : 1; }
}
export class Flash extends Effect {
  protected override start() { this.draw([], this.o.color ?? "#FFFF00", this.o.lineWidth ?? 4); }
  override interpolate(a: number) {
    const s = this.made[0]; if (!s) return; const n = this.o.numLines ?? 8, r0 = this.o.innerRadius ?? 0, r1 = r0 + ((this.o.flashRadius ?? 1) - r0) * a, [x, y] = this.center as [number, number];
    this.shape(s, r1 - r0 < 1e-3 ? [] : Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI; return straight([[x + r0 * Math.cos(t), y + r0 * Math.sin(t)], [x + r1 * Math.cos(t), y + r1 * Math.sin(t)]]); })); s.opacity = clamp(1 - a);
  }
}
/** Rings that close in on a point. */
export class FocusOn extends Effect {
  constructor(m: M.Mobject, o: Any = {}) { super(m, o, 2); }
  protected override start() { for (let i = 0; i < (this.o.numRings ?? 5); i++) this.draw([], this.o.color ?? "#888888", this.o.strokeWidth ?? 4); }
  override interpolate(a: number) { const r0 = this.o.startRadius ?? 2, r1 = this.o.endRadius ?? 0, n = this.made.length; this.made.forEach((s, i) => { const late = i / n * 0.5, t = clamp((a - late) / (1 - late)), r = r0 + (r1 - r0) * t; this.shape(s, r > 0.01 ? [around(this.center, r)] : []); s.opacity = (this.o.opacity ?? 0.5) * (1 - t); }); }
}
/** A short piece of light that runs along a shape. The shape itself stays only if it was on the scene before. */
export class ShowPassingFlash extends Effect {
  constructor(m: M.Mobject, o: Any = {}) { super(m, o); this.remover = !onStage(m); }
  protected override start() { const own = items([this.mobject])[0]; this.draw([], this.o.color ?? (this.remover ? own?.stroke ?? own?.fill : undefined) ?? "#FFFF00", this.o.strokeWidth ?? 6); }
  override interpolate(a: number) {
    const s = this.made[0]; if (!s) return; const w = this.o.timeWidth ?? 0.2, to = clamp(a * (1 + w)), from = clamp(a * (1 + w) - w);
    this.shape(s, this.paths.map(p => { const l = lengthOf(p), head = cut(p, l * to); return to - from < 1e-3 ? [] : cut([...head].reverse(), lengthOf(head) - l * from).reverse(); }));
  }
}
/** Copies that grow from a point to the shape and fade. */
export class Broadcast extends Effect {
  constructor(m: M.Mobject, o: Any = {}) { super(m, o, 3); this.remover = !onStage(m); }
  protected override start() { const own = items([this.mobject])[0]; for (let i = 0; i < (this.o.nMobs ?? 5); i++) this.draw([], own?.stroke ?? own?.fill ?? "#FFFFFF", own?.stroke ? own.width * 100 : 4); }
  override interpolate(a: number) {
    const f = this.o.focalPoint ?? [0, 0], lag = this.o.lagRatio ?? 0.2, span = 1 / (1 + (this.made.length - 1) * lag), o0 = this.o.initialOpacity ?? 1, o1 = this.o.finalOpacity ?? 0, [x, y] = this.center as [number, number];
    this.made.forEach((s, i) => { const t = clamp((a - i * lag * span) / span); this.shape(s, t < 0.01 ? [] : this.paths.map(p => p.map(q => [f[0] + (x - f[0]) * t + (q[0]! - x) * t, f[1] + (y - f[1]) * t + (q[1]! - y) * t, 0]))); s.opacity = o0 + (o1 - o0) * t; });
  }
}
/** Parts of a formula that are in both move to their new place. The others fade. */
export class TransformMatchingTex extends M.Animation {
  private moves: [M.VMobject, number[], number[]][] = []; private out: M.VMobject[] = []; private in: M.VMobject[] = [];
  constructor(m: M.Mobject, private readonly target: M.Mobject, o: Any = {}) { super(m, { duration: 1, ...o }); }
  override begin() {
    super.begin(); const parts = (m: M.Mobject) => m.getFamily().filter(p => p instanceof M.VMobject && extra(p).label) as M.VMobject[], to = parts(this.target), free = new Set(to); this.moves = []; this.out = [];
    for (const p of parts(this.mobject)) { const q = [...free].find(q => extra(q).label!.tex === extra(p).label!.tex); if (q) { free.delete(q); this.moves.push([p, [...p.getCenter()], [...q.getCenter()]]); } else this.out.push(p); }
    this.in = [...free]; const rest = to.filter(q => !free.has(q)); for (const q of rest) extra(q).hidden = true; stage?.add(this.target); this.interpolate(0);
  }
  override interpolate(a: number) { for (const [p, c, d] of this.moves) p.moveTo(c.map((v, i) => v + (d[i]! - v) * a) as never); for (const p of this.out) p.opacity = clamp(1 - 2 * a); for (const p of this.in) p.opacity = clamp(2 * a - 1); }
  override finish() { this.interpolate(1); super.finish(); for (const p of this.target.getFamily()) extra(p).hidden = undefined; stage?.remove(this.mobject); }
}
