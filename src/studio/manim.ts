// Makes the whole of manim-web usable without a browser page: its formulas and words become outlines, its broken curved
// and double arrows are corrected, and the animations that only worked through WebGL get a version the painter can show.
import * as M from "manim-web";
import { Box3, Group, Object3D, Vector3 } from "three";
import type { Outline } from "../draw/glyphs.ts";
import { extra } from "./paint.ts";
import * as effects from "./effects.ts";
import { COLORS, escapeWords, hex } from "./kit.ts";
type Any = any; // manim-web's private members
const SIZE = 0.5 / 48; // manim-web font units to frame units
export let outline: (tex: string) => Outline = () => { throw new Error("No formula engine."); };
export const useOutlines = (f: typeof outline) => { outline = f; };
function letters(tex: string, size: number, color: string, opacity = 1, anchor = "center"): M.VMobject {
  const l = outline(tex), o = new M.VMobject(), points: number[][] = [], lengths: number[] = [], dx = anchor === "left" ? l.width * size / 2 : anchor === "right" ? -l.width * size / 2 : 0;
  for (const p of l.paths) { for (let i = 0; i < p.length; i += 2) points.push([p[i]! * size + dx, p[i + 1]! * size, 0]); lengths.push(p.length / 2); }
  if (points.length) { o.setPoints(points); o.setBaseSubpathLengths(lengths); } o.setColor(color); o.fillColor = color; o.fillOpacity = opacity; o.strokeWidth = 0;
  Object.assign(extra(o), { z: 10, label: { tex, width: l.width * size, height: l.height * size, rotate: 0, fixed: true, halo: false } }); return o;
}
/** Stands in for the WebGL shapes that manim-web builds for every object. Nothing here shows them, and cutting each letter into
 * triangles took most of the time. Widths and heights are still measured through this, from the points themselves. */
class Extent extends Object3D {
  readonly geometry: { boundingBox: Box3 | null; computeBoundingBox(): void; getAttribute(): undefined; dispose(): void };
  constructor(of: Any) {
    super(); this.geometry = { boundingBox: null, getAttribute: () => undefined, dispose() {}, computeBoundingBox() {
      const box = new Box3(), v = new Vector3(), p = of.getVisiblePoints3D() as number[][]; if (p[0]) box.expandByPoint(v.set(p[0][0]!, p[0][1]!, p[0][2] ?? 0));
      for (let i = 0; i + 3 < p.length; i += 3) { const [a, b, c, d] = [p[i]!, p[i + 1]!, p[i + 2]!, p[i + 3]!], at = (t: number) => { const s = 1 - t, w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; box.expandByPoint(v.set(...[0, 1, 2].map(k => w[0]! * a[k]! + w[1]! * b[k]! + w[2]! * c[k]! + w[3]! * d[k]!) as [number, number, number])); }; at(1); for (const q of [b, c]) if (!box.containsPoint(v.set(q[0]!, q[1]!, q[2] ?? 0))) { for (let t = 1; t < 16; t++) at(t / 16); break; } }
      this.boundingBox = box;
    } };
  }
}
const safeColor = (c: unknown) => { try { return hex(c); } catch { return COLORS.white!; } };
let patched = false;
function patch() {
  if (patched) return; patched = true; const T = M.MathTex.prototype as Any, W = M.Text.prototype as Any, sizeOf = (o: Any, tex: string) => o._targetHeight ? o._targetHeight / (outline(tex).height || 1) : o._fontSize * SIZE;
  T._render = async function (this: Any) { const size = sizeOf(this, this._latex); this.remove(...this.children); this.add(letters(this._latex, size, safeColor(this._color), this._svgFillOpacity, this._anchor)); this._renderCompleted = true; };
  T._renderMultiPart = async function (this: Any, parts: string[]) { const size = sizeOf(this, parts.join("")), gap = 0.06 * size, w = parts.map(p => (outline(p).width + (/^\s*([=<>+-]|\\(le|leq|ge|geq|ne|neq|approx|equiv|sim|to|cdot|times|pm|Rightarrow|rightarrow|implies|in))\s*$/.test(p) ? 0.4 : 0)) * size), base = outline(parts.join(" ")).base * size, total = w.reduce((a, b) => a + b, 0) + gap * (parts.length - 1); let x = this._anchor === "left" ? 0 : this._anchor === "right" ? -total : -total / 2; this.remove(...this.children); this._parts = parts.map((p, i) => { const g = new (M.MathTex as Any)._PartGroup(this); g._latex = p; g._color = this._color; const l = letters(p, size, safeColor(this._color), this._svgFillOpacity); l.shift([x + w[i]! / 2, base - outline(p).base * size, 0]); x += w[i]! + gap; g.add(l); this.add(g); return g; }); this._renderCompleted = true; };
  T.waitForRender = async function () {}; T.setLatex = function (this: Any, v: string | string[]) { this._isMultiPart = Array.isArray(v); this._latexParts = Array.isArray(v) ? [...v] : null; this._latex = Array.isArray(v) ? v.join("") : v; void (Array.isArray(v) ? this._renderMultiPart(v) : this._render()); return Promise.resolve(); };
  const V = M.VMobject.prototype as Any; V._createThreeObject = function (this: Any) { const g = new Group(); this._updateGeometry(g); this._geometryDirty = false; return g; }; V._syncMaterialToThree = function (this: Any) { if (this._geometryDirty && this._threeObject) { this._updateGeometry(this._threeObject); this._geometryDirty = false; } };
  V._updateGeometry = function (this: Any, g: Group) { const old = g.children.find(c => c instanceof Extent) as Extent | undefined; if (old) old.geometry.boundingBox = null; else g.add(new Extent(this)); };
  // Words: the same letters as the labels, as a child shape that moves with the text.
  W._initCanvas = function () {}; W._renderToCanvas = function (this: Any) { const size = this._fontSize * SIZE * 0.92, lines = String(this._text ?? "").split("\n"), c = safeColor(this.color); this.remove(...this.children); const made = lines.map(l => letters(escapeWords(l), size, c, this.fillOpacity)), w = Math.max(0, ...made.map(o => extra(o).label!.width)); made.forEach((o, i) => { const free = (w - extra(o).label!.width) / 2; o.shift([this._textAlign === "left" ? -free : this._textAlign === "right" ? free : 0, ((lines.length - 1) / 2 - i) * size * 1.25, 0]); this.add(o); }); this._worldWidth = w; this._worldHeight = made.length * size * 1.25; this._canvasDirty = false; };
  W._updateMesh = function () {}; W._carryVisualSizeTo = function () {}; W.getWidth = function (this: Any) { return this._worldWidth * Math.abs(this.scaleVector.x); }; W.getHeight = function (this: Any) { return this._worldHeight * Math.abs(this.scaleVector.y); };
  // Table and matrix entries use a picture of a formula. Give them outlines as well.
  const I = M.MathTexImage.prototype as Any; I._startRender = function (this: Any) { const size = this._fontSize * SIZE, l = letters(this._latex, size, safeColor(this.color)), e = extra(l).label!; this.remove(...this.children); this.add(l); Object.assign(this._renderState, { width: e.width, height: e.height, isRendering: false, renderPromise: Promise.resolve(), renderError: null }); };
  I.waitForRender = async function () {}; I.setColor = function (this: Any, c: string) { this.color = c; for (const o of shapes(this)) { o.setColor(safeColor(c)); o.fillColor = safeColor(c); } return this; };
  for (const p of [T, W, I]) p.setOpacity = function (this: Any, v: number) { for (const c of this.getFamily()) if (c instanceof M.VMobject) { c.fillOpacity = v; c.opacity = v; } return this; };
}
class DoubleArrow extends M.DoubleArrow { override putStartAndEndOn(a: Any, b: Any) { const out = super.putStartAndEndOn(a, b), shaft = this.children[0]; if (shaft) (shaft as Any).moveTo([0, 1, 2].map(i => (a[i] + b[i]) / 2)); return out; } }
/** A curved shaft with a head. manim-web's own version is filled the wrong way. */
class CurvedArrow extends M.VGroup {
  constructor(o: Any = {}) {
    super(); const a = o.startPoint ?? o.start ?? [-1, 0, 0], b = o.endPoint ?? o.end ?? [1, 0, 0], angle = o.angle ?? Math.PI / 4, c = safeColor(o.color), w = o.strokeWidth ?? 4, l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = l / 2 / Math.sin(Math.abs(angle) / 2 || 0.01), s = Math.sign(angle) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], h = r * Math.cos(angle / 2), m = [(a[0] + b[0]) / 2 + n[0]! * h * s, (a[1] + b[1]) / 2 + n[1]! * h * s], t0 = Math.atan2(a[1] - m[1]!, a[0] - m[0]!), tip = Math.min(o.tipLength ?? 0.28, l * 0.4), cut = angle * (1 - tip * 0.8 / (r * Math.abs(angle)));
    const at = (t: number) => [m[0]! + r * Math.cos(t0 + t), m[1]! + r * Math.sin(t0 + t), 0] as [number, number, number], shaft = new M.VMobject(), N = 6, d = cut / N, k = 4 / 3 * Math.tan(d / 4), pts: number[][] = [at(0)]; for (let i = 0; i < N; i++) { const p = at(i * d), q = at((i + 1) * d); pts.push([p[0] - k * (p[1] - m[1]!), p[1] + k * (p[0] - m[0]!), 0], [q[0] + k * (q[1] - m[1]!), q[1] - k * (q[0] - m[0]!), 0], q); }
    shaft.setPoints(pts); shaft.setColor(c); shaft.strokeWidth = w; shaft.fillOpacity = 0; const e = at(cut), u = [(b[0] - e[0]), b[1] - e[1]], k2 = Math.hypot(u[0]!, u[1]!) || 1; const head = new M.Polygon({ vertices: [[b[0], b[1], 0], [b[0] - tip * u[0]! / k2 - u[1]! / k2 * tip * 0.4, b[1] - tip * u[1]! / k2 + u[0]! / k2 * tip * 0.4, 0], [b[0] - tip * u[0]! / k2 + u[1]! / k2 * tip * 0.4, b[1] - tip * u[1]! / k2 - u[0]! / k2 * tip * 0.4, 0]] }); head.setColor(c); head.fillColor = c; head.fillOpacity = 1; head.strokeWidth = 0; this.add(shaft, head);
  }
}
const shapes = (o: M.Mobject) => { const out: M.VMobject[] = []; const visit = (m: M.Mobject) => { if (m instanceof M.VMobject && m.getPoints().length >= 4) out.push(m); for (const c of m.submobjects) visit(c); }; visit(o); return out; };
/** Draws shapes along their length. */
class Reveal extends M.Animation {
  private parts: M.VMobject[] = []; private lag: number;
  constructor(o: M.Mobject, options: Any = {}, private readonly back = false) { super(o, { duration: 1, ...options }); this.lag = options.lagRatio ?? 0.4; if (back) this.remover = true; }
  override begin() { super.begin(); this.parts = shapes(this.mobject); this.interpolate(0); }
  override interpolate(a: number) { const n = this.parts.length; this.parts.forEach((p, i) => { const span = 1 / (1 + (n - 1) * this.lag), from = i * this.lag * span, t = Math.min(1, Math.max(0, (a - from) / span)); extra(p).reveal = this.back ? 1 - t : t; }); }
  override finish() { this.interpolate(1); super.finish(); if (!this.back) for (const p of this.parts) extra(p).reveal = undefined; }
}
const reveal = (back = false) => class extends Reveal { constructor(o: M.Mobject, options: Any = {}) { super(o, options, back); } };
const REPLACED: Record<string, unknown> = { DoubleArrow, CurvedArrow, Create: reveal(), Write: reveal(), DrawBorderThenFill: reveal(), ShowCreation: reveal(), GrowArrow: reveal(), AddTextLetterByLetter: reveal(), Uncreate: reveal(true), Unwrite: reveal(true), Circumscribe: effects.Circumscribe, Flash: effects.Flash, FocusOn: effects.FocusOn, ShowPassingFlash: effects.ShowPassingFlash, ShowPassingFlashWithThinningStrokeWidth: effects.ShowPassingFlash, Broadcast: effects.Broadcast, TransformMatchingTex: effects.TransformMatchingTex };
const SOLID = /^(Surface3D|Sphere|Cube|Cylinder|Cone|Torus|Prism|ThreeDAxes|Arrow3D|Line3D|Dot3D|Box3D|ImplicitSurface|ParametricSurface|Surface|Text3D)$/;
const TEXTY = /^(MathTex|Tex|Text|MarkupText|Title|Paragraph|Code)$/;
const AWAY = /Exporter|Audio|Video|Midi|Gamepad|Lottie|WebXR|Speech|ImageMobject|ImageLayer|^(Player|Scene|.*Scene|Renderer|Voiceover|Typst|MathTypst|SVGMobject|ModelMobject|Controls|Slider|Draggable|Clickable|Hoverable|OrbitControls|MasterTimeline|AriaNarrator|MathTexImage|SingleStringMathTex)$/;
const vec = (p: unknown) => Array.isArray(p) && p.length === 2 && p.every(v => typeof v === "number") ? [...p, 0] : p;
/** Accept what people write from memory: [x, y] points, and text given directly. */
function tidy(name: string, args: Any[]): Any[] {
  if (TEXTY.test(name) && (typeof args[0] === "string" || Array.isArray(args[0]))) return [{ [/Tex$/.test(name) ? "latex" : "text"]: args[0], ...args[1] }];
  if (/^(AnimationGroup|LaggedStart|Succession)$/.test(name) && args[0] instanceof M.Animation) { const list = args.filter(a => a instanceof M.Animation); return [list, args.at(-1) instanceof M.Animation ? {} : args.at(-1)]; }
  if (name === "Table" && Array.isArray(args[0]?.data ?? args[0])) { const { data, ...rest } = Array.isArray(args[0]) ? { data: args[0], ...args[1] } : args[0]; return [{ ...rest, data: data.map((r: Any[]) => r.map(v => v instanceof M.Mobject ? v : new M.Text({ text: String(v), fontSize: 36 }))) }]; }
  if (/Matrix$/.test(name) && args[0] && !Array.isArray(args[0]) && Array.isArray(args[0].data ?? args[0].matrix)) { const { data, matrix, ...rest } = args[0]; return [data ?? matrix, rest]; }
  if (/Table$/.test(name) && Array.isArray(args[0])) return [{ ...args[1], data: args[0] }];
  if (/^(Flash|FocusOn)$/.test(name) && Array.isArray(args[0])) { const d = new M.Dot({ point: vec(args[0]) as never, radius: 0.01 }); return [d, args[1]]; }
  if (name === "ScaleInPlace" && typeof args[1] === "number") return [args[0], { scaleFactor: args[1] }];
  if (name === "ApplyMatrix") { const m = args.find(a => Array.isArray(a)), o = args.find(a => a instanceof M.Mobject); if (m && o) return [o, { matrix: m.map((r: number[]) => [...r, 0].slice(0, 3)).concat(m.length === 2 ? [[0, 0, 1]] : []) }]; }
  if (name === "CyclicReplace" && args[0] instanceof M.Mobject) return [args.filter(a => a instanceof M.Mobject)];
  if (args.length === 1 && typeof args[0] === "number" && /^(Circle|Square|Dot)$/.test(name)) return [{ [name === "Square" ? "sideLength" : "radius"]: args[0] }];
  return args.map(a => { if (!a || typeof a !== "object" || Array.isArray(a) || a instanceof M.Mobject || Object.getPrototypeOf(a) !== Object.prototype) return vec(a); const out: Any = {}; for (const [k, v] of Object.entries(a as Any)) out[k] = /color$/i.test(k) && typeof v === "string" ? safeColor(v) : k === "vertices" && Array.isArray(v) ? v.map(vec) : /^(start|end|point|center|position|startPoint|endPoint|direction)$/.test(k) ? vec(v) : v; return out; });
}
/** Everything manim-web offers that can be drawn, ready to hand to a drawing. Classes also work without `new`. */
export function manimNames(): Record<string, unknown> {
  patch(); const out: Record<string, unknown> = { manim: M };
  for (const [name, v] of Object.entries({ ...M, ...REPLACED } as Any)) {
    if (!/^[A-Z]/.test(name) || AWAY.test(name)) continue;
    out[name] = typeof v !== "function" ? v : new Proxy(v as Any, { construct: (c, args) => SOLID.test(name) ? fail3d(name) : Reflect.construct(c, tidy(name, args)), apply: (c, _, args) => SOLID.test(name) ? fail3d(name) : Reflect.construct(c, tidy(name, args)) });
  }
  return out;
}
const fail3d = (name: string) => { throw new Error(`${name} needs WebGL. Draw 3D with space(): it has box, cylinder, ball, surface, graph, arrow, line, curve and axes.`); };
