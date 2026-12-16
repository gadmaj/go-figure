import * as THREE from "three";
import type { Shape } from "../draw/canvas.ts";
/** Turn a frame's shapes into one triangle list, in painting order. */
export function triangles(shapes: readonly Shape[], width: number, height: number, unit: number): { position: Float32Array; color: Float32Array } {
  const position: number[] = [], color: number[] = [], tint = new THREE.Color(), x = (v: number) => (v - width / 2) / unit, y = (v: number) => (height / 2 - v) / unit;
  let r = 1, g = 1, b = 1, a = 1;
  const paint = (hex: string, opacity: number) => { tint.set(hex); r = tint.r; g = tint.g; b = tint.b; a = opacity; };
  const tri = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => { position.push(x(ax), y(ay), 0, x(bx), y(by), 0, x(cx), y(cy), 0); color.push(r, g, b, a, r, g, b, a, r, g, b, a); };
  const disc = (cx: number, cy: number, radius: number) => { const n = Math.max(8, Math.min(24, Math.ceil(radius * 3))); for (let i = 0; i < n; i++) { const p = 2 * Math.PI * i / n, q = 2 * Math.PI * (i + 1) / n; tri(cx, cy, cx + radius * Math.cos(p), cy + radius * Math.sin(p), cx + radius * Math.cos(q), cy + radius * Math.sin(q)); } };
  /** Stroke as quads with mitred joins, so see-through lines do not darken at corners. */
  const stroke = (points: readonly (readonly [number, number])[], closed: boolean, w: number, caps: boolean) => {
    const p = points.filter((q, i) => !i || Math.hypot(q[0] - points[i - 1]![0], q[1] - points[i - 1]![1]) > 0.01); if (closed && p.length > 2 && Math.hypot(p[0]![0] - p.at(-1)![0], p[0]![1] - p.at(-1)![1]) < 0.01) p.pop();
    const n = p.length; if (n < 2) return; const h = w / 2, normal = (i: number, j: number): [number, number] => { const dx = p[j]![0] - p[i]![0], dy = p[j]![1] - p[i]![1], k = Math.hypot(dx, dy); return [-dy / k, dx / k]; };
    const side: [number, number][] = p.map((_, i) => { const before = i || closed ? normal((i + n - 1) % n, i) : undefined, after = i < n - 1 || closed ? normal(i, (i + 1) % n) : undefined; if (!before || !after) return (before ?? after)!.map(v => v * h) as [number, number]; const mx = before[0] + after[0], my = before[1] + after[1], k = mx * mx + my * my; if (k < 0.35) return [after[0] * h, after[1] * h]; return [2 * mx / k * h, 2 * my / k * h]; });
    for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n, [ax, ay] = p[i]!, [bx, by] = p[j]!, s = side[i]!, e = side[j]!; tri(ax + s[0], ay + s[1], ax - s[0], ay - s[1], bx + e[0], by + e[1]); tri(ax - s[0], ay - s[1], bx - e[0], by - e[1], bx + e[0], by + e[1]); }
    if (caps && !closed && w > 1.5) for (const q of [p[0]!, p[n - 1]!]) disc(q[0], q[1], h);
  };
  for (const s of shapes) {
    if (s.kind !== "path") continue;
    if (s.fill && s.points.length > 2) { paint(s.fill, s.fillOpacity); const v = s.points.map(p => new THREE.Vector2(p[0], p[1])); for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v, []) as [number, number, number][]) tri(v[i]!.x, v[i]!.y, v[j]!.x, v[j]!.y, v[k]!.x, v[k]!.y); }
    if (!s.stroke) continue;
    paint(s.stroke.color, s.stroke.opacity);
    if (!s.stroke.dash) { stroke(s.points, s.closed, s.stroke.width, s.stroke.opacity === 1); continue; }
    const [on, off] = s.stroke.dash, path = s.closed ? [...s.points, s.points[0]!] : s.points; let drawing = true, left = on, run: [number, number][] = [[path[0]![0], path[0]![1]]];
    for (let i = 1; i < path.length; i++) { let [px, py] = path[i - 1]!; const [qx, qy] = path[i]!; let d = Math.hypot(qx - px, qy - py); while (d > left) { px += (qx - px) * left / d; py += (qy - py) * left / d; d -= left; if (drawing) { run.push([px, py]); stroke(run, false, s.stroke.width, s.stroke.opacity === 1); } drawing = !drawing; left = drawing ? on : off; run = [[px, py]]; } left -= d; if (drawing) run.push([qx, qy]); }
    if (drawing && run.length > 1) stroke(run, false, s.stroke.width, s.stroke.opacity === 1);
  }
  return { position: new Float32Array(position), color: new Float32Array(color) };
}
