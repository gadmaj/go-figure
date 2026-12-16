import { Type } from "typebox";
import { COLORS, type Canvas, type Point } from "../draw/canvas.ts";
import { type Axes, plane } from "../draw/axes.ts";
import { span, template } from "./types.ts";
const entry = Type.Number({ minimum: -4, maximum: 4 });
const matrix = Type.Object({ a: entry, b: entry, c: entry, d: entry }, { additionalProperties: false, description: "Matrix [[a, b], [c, d]]" });
type M = { a: number; b: number; c: number; d: number };
export const num = (x: number) => String(Math.round(x * 100) / 100);
const tex = (m: M) => `A=\\begin{bmatrix}${num(m.a)}&${num(m.b)}\\\\${num(m.c)}&${num(m.d)}\\end{bmatrix}`;
/** The map part-way from the identity to the matrix. */
const between = (m: M, k: number) => ([x, y]: Point): Point => [x + k * (m.a * x + m.b * y - x), y + k * (m.c * x + m.d * y - y)];
function warped(c: Canvas, ax: Axes, map: (p: Point) => Point, reach: number) {
  ax.grid();
  for (let i = -reach; i <= reach; i++) for (const flip of [false, true]) {
    const a = map(flip ? [-reach, i] : [i, -reach]), b = map(flip ? [reach, i] : [i, reach]);
    const part = clip(a, b, ax.x.max); if (part) c.line(ax.at(...part[0]), ax.at(...part[1]), { color: COLORS.blue, width: i === 0 ? 2.4 : 1.2, opacity: i === 0 ? 0.9 : 0.45 });
  }
}
/** Trim a segment to the visible square. */
function clip(a: Point, b: Point, r: number): [Point, Point] | undefined {
  let t0 = 0, t1 = 1; const d = [b[0] - a[0], b[1] - a[1]] as const;
  for (const k of [0, 1] as const) for (const s of [1, -1]) { const p = s * d[k], q = r - s * a[k]; if (Math.abs(p) < 1e-12) { if (q < 0) return; } else { const t = q / p; if (p > 0) t1 = Math.min(t1, t); else t0 = Math.max(t0, t); } }
  return t0 < t1 ? [[a[0] + t0 * d[0], a[1] + t0 * d[1]], [a[0] + t1 * d[0], a[1] + t1 * d[1]]] : undefined;
}
const arrow = (c: Canvas, ax: Axes, v: Point, color: string, name?: string) => { c.arrow(ax.at(0, 0), ax.at(...v), { color, width: 4 }); if (name) { const p = ax.at(...v), k = Math.hypot(...v) || 1; c.label(name, [p[0] + 20 * v[0] / k, p[1] - 20 * v[1] / k], { size: 22, color, halo: true }); } };
const reachOf = (...ps: Point[]) => Math.max(3, Math.ceil(Math.max(...ps.flatMap(p => p.map(Math.abs))) + 0.8));
/** Real eigenpairs of a 2x2 matrix. */
export function eigen(m: M): { value: number; vector: Point }[] {
  const tr = m.a + m.d, det = m.a * m.d - m.b * m.c, disc = tr * tr / 4 - det;
  if (disc < -1e-9) return [];
  const root = Math.sqrt(Math.max(0, disc));
  return (root < 1e-9 ? [tr / 2] : [tr / 2 + root, tr / 2 - root]).map(value => {
    const v: Point = Math.abs(m.b) > 1e-9 ? [m.b, value - m.a] : Math.abs(m.c) > 1e-9 ? [value - m.d, m.c] : Math.abs(value - m.a) < 1e-9 ? [1, 0] : [0, 1], k = Math.hypot(...v);
    return { value, vector: [v[0] / k, v[1] / k] };
  });
}
export const linear = [
  template({ id: "linear-map", title: "Linear transformation of the plane", subject: "linear-algebra", covers: ["grid-transform.", "basis-vectors"], seconds: 5,
    use: "How a 2x2 matrix moves the grid and the basis vectors; optionally one extra vector.",
    schema: Type.Object({ matrix, vector: Type.Optional(Type.Object({ x: entry, y: entry }, { additionalProperties: false })), showMatrix: Type.Boolean({ description: "False when the learner must find the matrix." }) }, { additionalProperties: false }),
    example: { matrix: { a: 1, b: 1, c: -0.5, d: 1.5 }, vector: { x: 1, y: 1 }, showMatrix: true },
    describe: v => `The plane's grid and basis vectors after a linear map. The first basis vector lands on (${v.matrix.a}, ${v.matrix.c}) and the second on (${v.matrix.b}, ${v.matrix.d}).`,
    scene(c, v, t) {
      const m = v.matrix, map = between(m, span(t, 0.15, 0.85)), w: Point | undefined = v.vector && [v.vector.x, v.vector.y];
      const ax = plane(c, reachOf([m.a, m.c], [m.b, m.d], ...(w ? [w, between(m, 1)(w)] : [])), { left: 125, top: 5, right: 635, bottom: 515 });
      warped(c, ax, map, ax.x.max); arrow(c, ax, map([1, 0]), COLORS.green, "\\hat{\\imath}"); arrow(c, ax, map([0, 1]), COLORS.red, "\\hat{\\jmath}");
      if (w) arrow(c, ax, map(w), COLORS.yellow, "\\vec{v}"); if (v.showMatrix) c.label(tex(m), [10, 40], { size: 19, halo: true, anchor: "start" });
    } }),
  template({ id: "determinant-area", title: "Determinant as signed area", subject: "linear-algebra", covers: ["determinant-area", "manimlabs:determinant-area"], seconds: 5,
    use: "The unit square becomes a parallelogram whose signed area is the determinant.",
    schema: Type.Object({ matrix, showDeterminant: Type.Boolean({ description: "False when the learner must compute it." }) }, { additionalProperties: false }),
    example: { matrix: { a: 2, b: 1, c: 0.5, d: 1.5 }, showDeterminant: true },
    describe: v => `The unit square mapped to a parallelogram by the matrix with rows (${v.matrix.a}, ${v.matrix.b}) and (${v.matrix.c}, ${v.matrix.d}).`,
    scene(c, v, t) {
      const m = v.matrix, map = between(m, span(t, 0.15, 0.85)), det = m.a * m.d - m.b * m.c;
      const ax = plane(c, reachOf([m.a, m.c], [m.b, m.d], [m.a + m.b, m.c + m.d]), { left: 125, top: 5, right: 635, bottom: 515 });
      warped(c, ax, map, ax.x.max); c.polygon(([[0, 0], [1, 0], [1, 1], [0, 1]] as Point[]).map(p => ax.at(...map(p))), det < 0 ? COLORS.red : COLORS.yellow, 0.4, { color: det < 0 ? COLORS.red : COLORS.yellow });
      arrow(c, ax, map([1, 0]), COLORS.green); arrow(c, ax, map([0, 1]), COLORS.red); c.label(tex(m), [10, 40], { size: 19, halo: true, anchor: "start" });
      if (v.showDeterminant) c.label(`\\det A=${num(det)}`, [690, 50], { size: 19, color: COLORS.yellow, opacity: span(t, 0.8, 1) });
    } }),
  template({ id: "eigenvectors", title: "Eigenvectors keep their direction", subject: "linear-algebra", covers: ["eigenvector-stretch"], seconds: 5,
    use: "Eigenvectors before and after a 2x2 map: on their eigenline they only stretch, while an ordinary vector turns. Needs real eigenvalues.",
    schema: Type.Object({ matrix, showValues: Type.Boolean({ description: "Label the eigenvalues." }), showBefore: Type.Boolean({ description: "Also draw each vector as it was before the map." }), showOrdinary: Type.Boolean({ description: "Add a vector that is not an eigenvector, for comparison." }) }, { additionalProperties: false }), example: { matrix: { a: 2, b: 1, c: 1, d: 2 }, showValues: true, showBefore: true, showOrdinary: true },
    check: v => eigen(v.matrix).length ? [] : ["This matrix has no real eigenvalues, so it has no eigenlines to draw."],
    describe: v => `Eigenlines of the matrix with rows (${v.matrix.a}, ${v.matrix.b}) and (${v.matrix.c}, ${v.matrix.d}), compared with an ordinary vector that changes direction.`,
    scene(c, v, t) {
      const m = v.matrix, map = between(m, span(t, 0.15, 0.85)), pairs = eigen(m), other: Point = [Math.cos(1.25), Math.sin(1.25)];
      const ax = plane(c, reachOf(between(m, 1)(other), ...pairs.map(p => between(m, 1)(p.vector))), { left: 125, top: 5, right: 635, bottom: 515 }), r = ax.x.max;
      const before = (p: Point) => c.arrow(ax.at(0, 0), ax.at(...p), { color: COLORS.ink, width: 2.5 });
      warped(c, ax, map, r);
      pairs.forEach((p, i) => { const color = [COLORS.yellow, COLORS.teal][i]!, k = r / Math.max(...p.vector.map(Math.abs)); c.line(ax.at(-k * p.vector[0], -k * p.vector[1]), ax.at(k * p.vector[0], k * p.vector[1]), { color, width: 1.6, dash: [7, 7] }); arrow(c, ax, map(p.vector), color); if (v.showBefore && t > 0.05) before(p.vector); if (v.showValues) c.label(`\\lambda_${i + 1}=${num(p.value)}`, [690, 45 + 34 * i], { size: 19, color }); });
      if (v.showOrdinary) { arrow(c, ax, map(other), COLORS.pink); if (v.showBefore && t > 0.05) before(other); } if (v.showBefore) { c.arrow([20, 488], [52, 488], { color: COLORS.ink, width: 2.5 }); c.label("\\text{before}", [60, 488], { size: 17, anchor: "start" }); } c.label(tex(m), [10, 40], { size: 19, halo: true, anchor: "start" });
    } }),
  template({ id: "vectors-in-plane", title: "Vectors in the plane", subject: "linear-algebra", covers: ["plane-vector", "cartesian-plane"], seconds: 4,
    use: "One or two vectors with components, or their sum. Also points on the coordinate plane.",
    schema: Type.Object({ u: Type.Object({ x: Type.Number({ minimum: -8, maximum: 8 }), y: Type.Number({ minimum: -8, maximum: 8 }) }, { additionalProperties: false }), w: Type.Optional(Type.Object({ x: Type.Number({ minimum: -8, maximum: 8 }), y: Type.Number({ minimum: -8, maximum: 8 }) }, { additionalProperties: false })), showSum: Type.Boolean(), showComponents: Type.Boolean({ description: "Dashed components of u." }) }, { additionalProperties: false }),
    example: { u: { x: 3, y: 1 }, w: { x: 1, y: 2 }, showSum: true, showComponents: false }, check: v => v.showSum && !v.w ? ["showSum needs w."] : [],
    describe: v => `Vector u = (${v.u.x}, ${v.u.y})${v.w ? ` and vector w = (${v.w.x}, ${v.w.y})` : ""} from the origin.`,
    scene(c, v, t) {
      const u: Point = [v.u.x, v.u.y], w: Point | undefined = v.w && [v.w.x, v.w.y], s: Point | undefined = w && [u[0] + w[0], u[1] + w[1]], k = span(t, 0, 0.35), q = span(t, 0.3, 0.65);
      const ax = plane(c, reachOf(u, ...(w ? [w] : []), ...(v.showSum && s ? [s] : [])), { left: 125, top: 5, right: 635, bottom: 515 }); ax.cross();
      if (v.showComponents) { c.line(ax.at(u[0], 0), ax.at(...u), { color: COLORS.red, dash: [6, 6] }); c.line(ax.at(0, u[1]), ax.at(...u), { color: COLORS.green, dash: [6, 6] }); }
      if (v.showSum && w && s) { c.line(ax.at(...u), ax.at(u[0] + w[0] * q, u[1] + w[1] * q), { color: COLORS.yellow, dash: [7, 7] }); c.line(ax.at(...w), ax.at(w[0] + u[0] * q, w[1] + u[1] * q), { color: COLORS.blue, dash: [7, 7] }); }
      arrow(c, ax, [u[0] * k, u[1] * k], COLORS.blue, "\\vec{u}"); if (w) arrow(c, ax, [w[0] * k, w[1] * k], COLORS.yellow, "\\vec{w}");
      if (v.showSum && s && t > 0.66) { const z = span(t, 0.65, 1); arrow(c, ax, [s[0] * z, s[1] * z], COLORS.green, "\\vec{u}+\\vec{w}"); }
    } }),
];
