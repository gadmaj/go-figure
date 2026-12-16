// Facts computed from a figure's values. Only the tutor sees them, so its answers match the picture.
import { crossing, tieLine } from "./eutectic.ts";
import { fn } from "./calculus.ts";
import { eigen } from "./linear.ts";
import { erf, levelDepth } from "./crystals.ts";
const n = (x: number, d = 3) => String(Number(x.toPrecision(d))), rad = (a: number) => a * Math.PI / 180, g = 9.81;
const WAYS = ["right", "up and to the right", "up", "up and to the left", "left", "down and to the left", "down", "down and to the right"];
/** A direction in words, with its angle from the right, counterclockwise. */
export const way = (degrees: number) => { const a = ((degrees % 360) + 360) % 360, at = Math.round(a / 45) % 8; return Math.abs(a - at * 45) < 0.5 || a > 359.5 ? WAYS[at]! : `${n(a)} degrees counterclockwise from the right`; };
/** Direction of the force on a charge moving at `velocity` degrees in the page. */
export const forceAngle = (v: { field: string; charge: string; velocity: number }) => v.velocity + (v.field === "into the page" ? 90 : -90) * (v.charge === "negative" ? -1 : 1);
const lever = (c: number, [a, b]: readonly [number, number], left: string, right: string, unit: string) => `${left} at ${n(a)} ${unit}, ${right} at ${n(b)} ${unit}; mass fractions ${left} ${n((b - c) / (b - a))}, ${right} ${n((c - a) / (b - a))}`;
const integral = (f: (x: number) => number, a: number, b: number) => { const h = (b - a) / 1000; let s = f(a) + f(b); for (let i = 1; i < 1000; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; };
function steel(c: number, t: number): string | undefined {
  if (t < 727) { const a = crossing([[0.005, 400], [0.01, 550], [0.022, 727]], t)!; return c <= a ? "only α" : `α + Fe3C: ${lever(c, [a, 6.7], "α", "Fe3C", "wt% C")}`; }
  if (t === 727 || t === 1147 || t > 1390) return;
  const acm = crossing([[0.76, 727], [1.3, 900], [2.14, 1147]], t);
  if (acm !== undefined) { const a = crossing([[0.022, 727], [0.015, 820], [0, 912]], t) ?? 0, a3 = crossing([[0.76, 727], [0.35, 810], [0, 912]], t) ?? 0; return c <= a ? "only α" : c < a3 ? `α + γ: ${lever(c, [a, a3], "α", "γ", "wt% C")}` : c <= acm ? "only γ (austenite)" : `γ + Fe3C: ${lever(c, [acm, 6.7], "γ", "Fe3C", "wt% C")}`; }
  const s = crossing([[2.14, 1147], [1.2, 1330], [0.16, 1493]], t)!, l = crossing([[4.3, 1147], [2.5, 1330], [0.53, 1493]], t)!, r = crossing([[4.3, 1147], [5.5, 1230], [6.7, 1310]], t) ?? 99;
  return c <= s ? "only γ (austenite)" : c < l ? `γ + L: ${lever(c, [s, l], "γ", "L", "wt% C")}` : c <= r ? "only L" : `L + Fe3C: ${lever(c, [r, 6.7], "L", "Fe3C", "wt% C")}`;
}
/* eslint-disable @typescript-eslint/no-explicit-any -- values were checked against each template's schema */
const FACTS: Record<string, (v: any) => (string | undefined | false)[]> = {
  "pb-sn-phase-diagram": v => [...v.alloys.map((a: any) => { const t = tieLine(a.composition, v.temperature); if (t) { const [l, r] = t.field.split(" + ") as [string, string], flip = t.field === "β + L"; return `${a.name} (${a.composition} wt% Sn, ${v.temperature} °C) is in ${t.field}: ${lever(a.composition, t.ends, flip ? r : l, flip ? l : r, "wt% Sn")}`; }
    const t1 = v.temperature, c = a.composition, left = t1 < 183 ? crossing([[2, 0], [4, 50], [7, 100], [11, 150], [18.3, 183]], t1) : crossing([[18.3, 183], [13, 240], [6, 290], [0, 327]], t1), right = t1 < 183 ? crossing([[99.8, 0], [99.6, 50], [99.4, 100], [99, 150], [97.8, 183]], t1) : crossing([[97.8, 183], [98.6, 208], [100, 232]], t1); return `${a.name} (${c} wt% Sn, ${t1} °C) is single-phase: ${left !== undefined && c <= left ? "α" : right !== undefined && c >= right ? "β" : "L"}`; }), "Eutectic: 61.9 wt% Sn at 183 °C; solubility limits 18.3 and 97.8 wt% Sn"],
  "iron-carbon-diagram": v => [v.alloy && `${v.alloy.carbon} wt% C at ${v.alloy.temperature} °C: ${steel(v.alloy.carbon, v.alloy.temperature) ?? "on or near a reaction line"}`, "Eutectoid 0.76 wt% C at 727 °C; eutectic 4.30 wt% C at 1147 °C; most carbon in α 0.022, in γ 2.14 wt%"],
  "unit-cell": v => [({ "simple cubic": "1 atom per cell, coordination number 6, a = 2R, packing factor 0.52", BCC: "2 atoms per cell, coordination number 8, a = 4R/√3, packing factor 0.68", FCC: "4 atoms per cell, coordination number 12, a = 2R√2, packing factor 0.74" } as any)[v.structure]],
  "crystal-plane": v => [v.plane && `Plane (${v.plane.h} ${v.plane.k} ${v.plane.l}); intercepts ${["h", "k", "l"].map((k, i) => `${"xyz"[i]} ${v.plane[k] ? `${v.plane[k] < 0 ? "-" : ""}${Math.abs(v.plane[k]) === 1 ? "1" : `1/${Math.abs(v.plane[k])}`}` : "never"}`).join(", ")}, measured from the point O`, v.direction && `Direction [${v.direction.u} ${v.direction.v} ${v.direction.w}]`],
  "resolved-shear": v => [`Schmid factor cos φ cos λ = ${n(Math.cos(rad(v.phi)) * Math.cos(rad(v.lambda)))}`],
  "bragg-diffraction": () => ["Extra path on each side is d sin θ, in total 2d sin θ"],
  "fatigue-cycle": v => [`Mean ${n((v.maximum + v.minimum) / 2)} MPa, range ${n(v.maximum - v.minimum)} MPa, amplitude ${n((v.maximum - v.minimum) / 2)} MPa${v.maximum ? `, stress ratio ${n(v.minimum / v.maximum)}` : ""}`],
  "diffusion-profile": v => [v.markDepth !== undefined && `At ${v.markDepth} mm: ${v.hours.map((h: number) => `${n(v.surface - (v.surface - v.initial) * erf(v.markDepth / 2000 / Math.sqrt(v.diffusivity * 1e-12 * h * 3600)))} wt% after ${h} h`).join(", ")}`, v.markLevel !== undefined && `${v.markLevel} wt% is reached at ${v.hours.map((h: number) => `${n(levelDepth(v, v.markLevel, h))} mm after ${h} h`).join(", ")}`, "The same concentration moves to a depth proportional to the square root of time"],
  "stress-strain": v => [`Elastic strain at the yield strength ${n(v.yield / v.modulus / 1000)}, modulus ${v.modulus} GPa`],
  projectile: v => { const a = rad(v.angle), x = v.speed * Math.cos(a), y = v.speed * Math.sin(a), T = (y + Math.sqrt(y * y + 2 * g * v.height)) / g; return [`Without air drag: top height ${n(v.height + y * y / 2 / g)} m at ${n(y / g)} s, flight time ${n(T)} s, range ${n(x * T)} m, slowest at the top with ${n(x)} m/s`]; },
  "inclined-plane": v => [`Weight along the slope is mg sin θ = ${v.mass ? `${n(v.mass * g * Math.sin(rad(v.angle)))} N` : `${n(Math.sin(rad(v.angle)))} mg`}, normal force mg cos θ = ${v.mass ? `${n(v.mass * g * Math.cos(rad(v.angle)))} N` : `${n(Math.cos(rad(v.angle)))} mg`}. Friction on a block at rest or sliding down points up the slope`],
  "thin-lens": v => { const i = v.focalLength * v.objectDistance / (v.objectDistance - v.focalLength), m = -i / v.objectDistance; return [`Image distance ${n(i)} (${i > 0 ? "real, on the far side" : "virtual, on the object's side"}), magnification ${n(m)} (${m < 0 ? "inverted" : "upright"})`]; },
  "charge-in-field": v => [`The force on this ${v.charge} charge points ${way(forceAngle(v))}. The path is a circle`],
  "right-hand-rule": v => [v.rule === "curl" ? "Thumb along the current, fingers along the field" : "Index finger is the first vector, middle finger the second, thumb the result"],
  "riemann-sum": v => { const f = fn(v.f), h = (v.b - v.a) / v.rectangles, k = ({ left: 0, midpoint: 0.5, right: 1 } as any)[v.rule], s = Array.from({ length: v.rectangles }, (_, i) => f(v.a + (i + k) * h) * h).reduce((a, b) => a + b, 0), I = integral(f, v.a, v.b); return [`Sum ${n(s, 4)}, integral ${n(I, 4)}: the sum is ${Math.abs(s - I) < 1e-9 * Math.max(1, Math.abs(I)) ? "equal" : s < I ? "smaller" : "larger"}`]; },
  "area-under-curve": v => [`Signed area ${n(integral(fn(v.f), v.a, v.b), 4)}`],
  "tangent-line": v => { const f = fn(v.f); return [`Slope at x = ${v.at} is ${n((f(v.at + 1e-5) - f(v.at - 1e-5)) / 2e-5, 4)}, value ${n(f(v.at), 4)}`]; },
  "linear-map": v => [`Determinant ${n(v.matrix.a * v.matrix.d - v.matrix.b * v.matrix.c)}; i goes to (${v.matrix.a}, ${v.matrix.c}), j to (${v.matrix.b}, ${v.matrix.d})`],
  "determinant-area": v => [`Determinant ${n(v.matrix.a * v.matrix.d - v.matrix.b * v.matrix.c)}`],
  eigenvectors: v => [eigen(v.matrix).map(p => `eigenvalue ${n(p.value)} along (${p.vector.map(x => n(x)).join(", ")})`).join("; ")],
  "normal-distribution": v => [v.from !== undefined && `Share between ${v.from} and ${v.to}: ${n((erf((v.to - v.mean) / v.sd / Math.SQRT2) - erf((v.from - v.mean) / v.sd / Math.SQRT2)) / 2)}`],
  "complex-plane": v => [`Modulus ${n(Math.hypot(v.real, v.imaginary))}, angle ${n(Math.atan2(v.imaginary, v.real) * 180 / Math.PI)} degrees`],
  "two-link-arm": v => [`End of the arm at (${n(v.l1 * Math.cos(rad(v.theta1)) + v.l2 * Math.cos(rad(v.theta1 + v.theta2)))}, ${n(v.l1 * Math.sin(rad(v.theta1)) + v.l2 * Math.sin(rad(v.theta1 + v.theta2)))})`],
  "hash-table": v => [`Buckets: ${v.keys.map((k: number) => `${k} → ${k % v.size}`).join(", ")}`],
};
export const facts = (id: string, values: unknown): string => (FACTS[id]?.(values) ?? []).filter(Boolean).join(". ");
export const withFacts = Object.keys(FACTS);
