import { Type, type Static } from "typebox";
import { COLORS, type Canvas, type Point } from "../draw/canvas.ts";
import { Axes, nice } from "../draw/axes.ts";
import { num } from "./linear.ts";
import { span, template } from "./types.ts";
const k = (description: string) => Type.Number({ minimum: -50, maximum: 50, description });
/** A fixed family of functions, so formulas never run as code. */
export const Fn = Type.Union([
  Type.Object({ type: Type.Literal("polynomial"), coefficients: Type.Array(k("From the constant term up"), { minItems: 1, maxItems: 6 }) }, { additionalProperties: false }),
  Type.Object({ type: Type.Union([Type.Literal("sin"), Type.Literal("cos"), Type.Literal("exp"), Type.Literal("gaussian"), Type.Literal("log"), Type.Literal("sigmoid")]), amplitude: k("a"), rate: k("b"), shift: k("c"), offset: k("d") }, { additionalProperties: false, description: "a*f(b*(x-c))+d. gaussian is exp(-u^2/2)." }),
]);
export type FnSpec = Static<typeof Fn>;
export const fn = (s: FnSpec) => (x: number): number => {
  if (s.type === "polynomial") return s.coefficients.reduceRight((y, a) => y * x + a, 0);
  const u = s.rate * (x - s.shift), f = { sin: Math.sin, cos: Math.cos, exp: Math.exp, gaussian: (z: number) => Math.exp(-z * z / 2), log: Math.log, sigmoid: (z: number) => 1 / (1 + Math.exp(-z)) }[s.type];
  return s.amplitude * f(u) + s.offset;
};
const x = Type.Number({ minimum: -100, maximum: 100 });
const domain = Type.Object({ min: x, max: x }, { additionalProperties: false });
export const inDomain = (f: (x: number) => number, d: { min: number; max: number }) => d.max - d.min < 0.1 ? ["domain.max must be larger than domain.min."] : Array.from({ length: 101 }, (_, i) => f(d.min + (d.max - d.min) * i / 100)).every(y => Number.isFinite(y) && Math.abs(y) < 1e5) ? [] : ["The function is undefined or too large somewhere in the domain."];
export function fitted(c: Canvas, f: (x: number) => number, d: { min: number; max: number }, zero = false): Axes {
  const ys = Array.from({ length: 201 }, (_, i) => f(d.min + (d.max - d.min) * i / 200)), low = Math.min(...ys), high = Math.max(...ys), pad = (high - low || 1) * 0.08;
  return new Axes(c, { ...nice(d.min, d.max), min: d.min, max: d.max }, nice(Math.min(low - pad, zero ? 0 : Infinity), Math.max(high + pad, zero ? 0 : -Infinity)));
}
/** A sum of terms written the way a person would, without 1x or +0. */
export const linearTex = (terms: [number, string][]) => terms.filter(([k]) => k !== 0).map(([k, name], i) => `${k < 0 ? "-" : i ? "+" : ""}${Math.abs(k) === 1 && name ? "" : num(Math.abs(k))}${name}`).join("") || "0";
const base = { f: Fn, domain };
const parabola: FnSpec = { type: "polynomial", coefficients: [1, 0, 0.25] };
const factorial = (n: number): number => n < 2 ? 1 : n * factorial(n - 1);
export const calculus = [
  template({ id: "function-graph", title: "Graph of a function", subject: "calculus", covers: ["function-grapher"], seconds: 3, use: "Plain graph of one function with optional marked points.",
    schema: Type.Object({ ...base, points: Type.Array(Type.Object({ x, name: Type.String({ minLength: 1, maxLength: 4, pattern: "^[A-Za-z0-9]+$" }) }, { additionalProperties: false }), { maxItems: 4 }) }, { additionalProperties: false }),
    example: { f: { type: "polynomial", coefficients: [0, -3, 0, 1] }, domain: { min: -2.5, max: 2.5 }, points: [{ x: -1, name: "A" }, { x: 1, name: "B" }] }, check: v => [...inDomain(fn(v.f), v.domain), ...(v.points.some(p => p.x < v.domain.min || p.x > v.domain.max) ? ["Every point must be inside the domain."] : [])],
    describe: v => `Graph of a ${v.f.type} function from x = ${v.domain.min} to ${v.domain.max}.`,
    scene(c, v, t) { const f = fn(v.f), ax = fitted(c, f, v.domain); ax.frame("x", "f(x)"); const end = v.domain.min + (v.domain.max - v.domain.min) * Math.max(0.01, span(t, 0, 0.8)); ax.plot(f, { color: COLORS.blue, width: 3.5 }, v.domain.min, end); for (const p of v.points) if (p.x <= end) { const q = ax.at(p.x, f(p.x)); c.dot(q, 6, COLORS.yellow); c.label(p.name, [q[0], q[1] - 20], { color: COLORS.yellow, halo: true }); } } }),
  template({ id: "riemann-sum", title: "Riemann sum", subject: "calculus", covers: ["riemann-sum-refinement"], seconds: 6, use: "Rectangles approximating an integral; the animation refines them.",
    schema: Type.Object({ ...base, a: x, b: x, rectangles: Type.Integer({ minimum: 1, maximum: 60 }), rule: Type.Union([Type.Literal("left"), Type.Literal("right"), Type.Literal("midpoint")]), showSum: Type.Boolean({ description: "False when the learner must compute it." }) }, { additionalProperties: false }),
    example: { f: parabola, domain: { min: 0, max: 5 }, a: 1, b: 4, rectangles: 6, rule: "left", showSum: false }, still: 0, check: v => [...inDomain(fn(v.f), v.domain), ...(v.a < v.b && v.a >= v.domain.min && v.b <= v.domain.max ? [] : ["a and b must be ordered and inside the domain."])],
    describe: v => `${v.rectangles} ${v.rule}-rule rectangles between x = ${v.a} and x = ${v.b} under a ${v.f.type} function.`,
    scene(c, v, t) { const f = fn(v.f), ax = fitted(c, f, v.domain, true), n = Math.min(120, v.rectangles * 2 ** Math.floor(Math.min(0.999, t) * 5)), h = (v.b - v.a) / n; ax.frame("x", "f(x)"); let sum = 0;
      for (let i = 0; i < n; i++) { const l = v.a + i * h, y = f(l + h * { left: 0, midpoint: 0.5, right: 1 }[v.rule]); sum += y * h; c.polygon([ax.at(l, 0), ax.at(l, y), ax.at(l + h, y), ax.at(l + h, 0)], COLORS.blue, 0.4, { color: COLORS.blue, width: n > 50 ? 0.6 : 1.4 }); }
      ax.plot(f, { color: COLORS.yellow, width: 3.5 }); c.label(`n=${n}${v.showSum ? `,\\quad S=${num(sum)}` : ""}`, [410, 24], { size: 21 }); } }),
  template({ id: "area-under-curve", title: "Area under a curve", subject: "calculus", covers: ["area-under-curve", "dynamic-rectangle-area."], seconds: 4, use: "Shaded definite integral between a and b.",
    schema: Type.Object({ ...base, a: x, b: x, showArea: Type.Boolean({ description: "False when the learner must compute it." }) }, { additionalProperties: false }), example: { f: parabola, domain: { min: 0, max: 5 }, a: 1, b: 4, showArea: true }, check: v => [...inDomain(fn(v.f), v.domain), ...(v.a < v.b && v.a >= v.domain.min && v.b <= v.domain.max ? [] : ["a and b must be ordered and inside the domain."])],
    describe: v => `Shaded area between a ${v.f.type} function and the x axis from x = ${v.a} to x = ${v.b}.`,
    scene(c, v, t) { const f = fn(v.f), ax = fitted(c, f, v.domain, true), e = v.a + (v.b - v.a) * Math.max(0.001, span(t, 0.1, 0.9)), n = 200, h = (e - v.a) / n, ys = Array.from({ length: n + 1 }, (_, i) => f(v.a + i * h)); ax.frame("x", "f(x)"); c.polygon([ax.at(v.a, 0), ...ys.map((y, i) => ax.at(v.a + i * h, y)), ax.at(e, 0)], COLORS.green, 0.45); ax.plot(f, { color: COLORS.yellow, width: 3.5 });
      for (const [p, name] of [[v.a, "a"], [v.b, "b"]] as const) { c.line(ax.at(p, 0), ax.at(p, f(p)), { width: 1.8, dash: [6, 6] }); const q = ax.at(p, 0); c.label(name, [q[0] + 12, q[1] - 14], { halo: true }); } if (v.showArea) c.label(`\\int_{${num(v.a)}}^{${num(e)}}f(x)\\,dx\\approx ${num(ys.slice(1).reduce((s, y, i) => s + (y + ys[i]!) / 2 * h, 0))}`, [410, 26], { size: 19 }); } }),
  template({ id: "tangent-line", title: "Tangent line and slope", subject: "calculus", covers: ["tangent-slope-sweep"], seconds: 5, use: "Derivative as the slope of the tangent at one point; the animation sweeps along the curve.",
    schema: Type.Object({ ...base, at: x, showSlope: Type.Boolean({ description: "False when the learner must find it." }) }, { additionalProperties: false }), example: { f: { type: "sin", amplitude: 2, rate: 1, shift: 0, offset: 0 }, domain: { min: -4, max: 4 }, at: 1, showSlope: true }, check: v => [...inDomain(fn(v.f), v.domain), ...(v.at > v.domain.min && v.at < v.domain.max ? [] : ["at must be inside the domain."])],
    describe: v => `A ${v.f.type} function with its tangent line at x = ${v.at}.`,
    scene(c, v, t) { const f = fn(v.f), ax = fitted(c, f, v.domain), w = v.domain.max - v.domain.min, p = v.domain.min + w * 0.05 + (v.at - v.domain.min - w * 0.05) * span(t, 0, 0.9), m = (f(p + 1e-5) - f(p - 1e-5)) / 2e-5; ax.frame("x", "f(x)"); ax.plot(f, { color: COLORS.blue, width: 3.5 }); ax.plot(q => f(p) + m * (q - p), { color: COLORS.yellow, width: 3 }, Math.max(v.domain.min, p - w / 4), Math.min(v.domain.max, p + w / 4)); c.dot(ax.at(p, f(p)), 7, COLORS.red); if (v.showSlope) c.label(`f'(${num(p)})\\approx ${num(m)}`, [410, 24], { color: COLORS.yellow }); } }),
  template({ id: "taylor-cosine", title: "Taylor polynomials of cos x", subject: "calculus", covers: ["taylor-cosine-approximation"], seconds: 5, use: "Taylor polynomials about zero approaching cosine.",
    schema: Type.Object({ degree: Type.Union([0, 2, 4, 6, 8, 10, 12].map(d => Type.Literal(d))) }, { additionalProperties: false }), example: { degree: 4 }, describe: v => `Cosine and its Taylor polynomials up to degree ${v.degree}.`,
    scene(c, v, t) { const ax = new Axes(c, { min: -8, max: 8, step: 2 }, { min: -3, max: 3, step: 1 }), top = Number(v.degree), shown = Math.round(top / 2 * span(t, 0, 0.9)) * 2; ax.frame("x", "y"); ax.plot(Math.cos, { color: COLORS.ink, width: 4 }); for (let d = 0; d <= shown; d += 2) ax.plot(q => { let s = 0; for (let i = 0; i <= d; i += 2) s += (i % 4 ? -1 : 1) * q ** i / factorial(i); return s; }, { color: d === shown ? COLORS.yellow : COLORS.blue, width: d === shown ? 3.5 : 1.6, opacity: d === shown ? 1 : 0.5 }); c.label(`T_{${shown}}(x)\\approx\\cos x`, [410, 24], { color: COLORS.yellow }); } }),
  template({ id: "slope-field", title: "Slope field with a solution", subject: "calculus", covers: ["slope-field"], seconds: 5, use: "Direction field of y' = a*x + b*y + c with the solution through one point.",
    schema: Type.Object({ a: Type.Number({ minimum: -3, maximum: 3 }), b: Type.Number({ minimum: -3, maximum: 3 }), c: Type.Number({ minimum: -3, maximum: 3 }), start: Type.Object({ x: Type.Number({ minimum: -3, maximum: 3 }), y: Type.Number({ minimum: -3, maximum: 3 }) }, { additionalProperties: false }), showSolution: Type.Boolean() }, { additionalProperties: false }), example: { a: 1, b: -1, c: 0, start: { x: -2, y: 1 }, showSolution: true }, describe: v => `Slope field of y' = ${v.a}x + ${v.b}y + ${v.c}, with a marked starting point.`,
    scene(c, v, t) { const ax = new Axes(c, { min: -4, max: 4, step: 1 }, { min: -4, max: 4, step: 1 }, { left: 135, top: 40, right: 625, bottom: 460 }), g = (p: number, q: number) => v.a * p + v.b * q + v.c; ax.frame("x", "y", `y'=${linearTex([[v.a, "x"], [v.b, "y"], [v.c, ""]])}`);
      for (let i = -3.75; i < 4; i += 0.5) for (let j = -3.75; j < 4; j += 0.5) { const a = Math.atan(g(i, j)), dx = 0.19 * Math.cos(a), dy = 0.19 * Math.sin(a); c.line(ax.at(i - dx, j - dy), ax.at(i + dx, j + dy), { color: COLORS.blue, width: 1.8 }); }
      if (v.showSolution) for (const s of [1, -1]) { const path: Point[] = [ax.at(v.start.x, v.start.y)]; let p = v.start.x, q = v.start.y; const h = 0.02 * s, steps = Math.round(400 * span(t, 0.1, 1)); for (let i = 0; i < steps; i++) { const k1 = g(p, q), k2 = g(p + h / 2, q + h / 2 * k1), k3 = g(p + h / 2, q + h / 2 * k2), k4 = g(p + h, q + h * k3); q += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); p += h; if (Math.abs(p) > 4 || Math.abs(q) > 4) break; path.push(ax.at(p, q)); } if (path.length > 1) c.polyline(path, { color: COLORS.yellow, width: 4 }); } c.dot(ax.at(v.start.x, v.start.y), 7, COLORS.red); } }),
];
