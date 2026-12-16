// Formula outlines as Bezier curves, so a label can be a manim-web shape. Units: 1 is one em, y up, centred on 0,0.
import { typeset } from "./tex.ts";
/** Each outline is x,y pairs: start, then two handles and an end for every curve. */
export interface Outline { width: number; height: number; /** Where the line of writing is, above or below the middle. */ base: number; paths: number[][] }
type M = [number, number, number, number]; // scale x, scale y, move x, move y
const cache = new Map<string, Outline>();
function curves(d: string): [number, number][][] {
  const out: [number, number][][] = []; let run: [number, number][] = [], x = 0, y = 0, qx = 0, qy = 0, last = "";
  const line = (a: number, b: number) => { run.push([x + (a - x) / 3, y + (b - y) / 3], [x + 2 * (a - x) / 3, y + 2 * (b - y) / 3], [a, b]); x = a; y = b; };
  const quad = (cx: number, cy: number, a: number, b: number) => { run.push([x + 2 * (cx - x) / 3, y + 2 * (cy - y) / 3], [a + 2 * (cx - a) / 3, b + 2 * (cy - b) / 3], [a, b]); qx = cx; qy = cy; x = a; y = b; };
  for (const [, c, rest] of d.matchAll(/([MLHVQTCSZ])([^MLHVQTCSZ]*)/g)) {
    const n = (rest!.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
    if (c === "M") { if (run.length) out.push(run); run = [[x = n[0]!, y = n[1]!]]; for (let i = 2; i + 1 < n.length; i += 2) line(n[i]!, n[i + 1]!); }
    else if (c === "L") for (let i = 0; i + 1 < n.length; i += 2) line(n[i]!, n[i + 1]!); else if (c === "H") for (const v of n) line(v, y); else if (c === "V") for (const v of n) line(x, v);
    else if (c === "Q") for (let i = 0; i + 3 < n.length; i += 4) quad(n[i]!, n[i + 1]!, n[i + 2]!, n[i + 3]!);
    else if (c === "T") for (let i = 0; i + 1 < n.length; i += 2) { const smooth = "QT".includes(last) || i > 0; quad(smooth ? 2 * x - qx : x, smooth ? 2 * y - qy : y, n[i]!, n[i + 1]!); }
    else if (c === "C") for (let i = 0; i + 5 < n.length; i += 6) { run.push([n[i]!, n[i + 1]!], [n[i + 2]!, n[i + 3]!], [n[i + 4]!, n[i + 5]!]); x = n[i + 4]!; y = n[i + 5]!; }
    else if (c === "Z" && run.length) { const [a, b] = run[0]!; if (Math.hypot(a - x, b - y) > 1e-6) line(a, b); out.push(run); run = []; x = a; y = b; }
    last = c!;
  }
  if (run.length) out.push(run); return out;
}
const area = (p: [number, number][]) => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]!; return s + q[0] * r[1] - r[0] * q[1]; }, 0);
export function outline(tex: string): Outline {
  const hit = cache.get(tex); if (hit) return hit;
  const t = typeset(tex), [vx, vy, vw, vh] = t.viewBox, paths: number[][] = [], stack: M[] = [[1, 1, 0, 0]]; let turn = 1;
  const put = (m: M, list: [number, number][][]) => { for (const p of list) paths.push(p.flatMap(([a, b]) => [(m[2] + m[0] * a - vx - vw / 2) / 1000, -(m[3] + m[1] * b - vy - vh / 2) / 1000].map(v => Math.round(v * 1e4) / 1e4))); };
  for (const [, close, name, attrs] of t.body.matchAll(/<(\/?)(g|path|rect|svg)\b([^>]*)>/g)) {
    if (close) { if (name === "g" || name === "svg") stack.pop(); continue; }
    const get = (k: string) => new RegExp(`\\b${k}="([^"]*)"`).exec(attrs!)?.[1], num = (k: string) => parseFloat(get(k) ?? "0"); let m = [...stack.at(-1)!] as M;
    for (const [, op, args] of (get("transform") ?? "").matchAll(/(\w+)\(([^)]*)\)/g)) { const n = args!.split(/[ ,]+/).map(Number); if (op === "translate") m = [m[0], m[1], m[2] + m[0] * n[0]!, m[3] + m[1] * (n[1] ?? 0)]; else if (op === "scale") m = [m[0] * n[0]!, m[1] * (n[1] ?? n[0]!), m[2], m[3]]; }
    if (name === "g") stack.push(m);
    else if (name === "svg") { // A stretched piece, such as a tall bracket: its own window inside the label.
      const box = (get("viewBox") ?? "0 0 1 1").split(" ").map(Number), sx = num("width") / box[2]!, sy = num("height") / box[3]!; stack.push([m[0] * sx, m[1] * sy, m[2] + m[0] * (num("x") - box[0]! * sx), m[3] + m[1] * (num("y") - box[1]! * sy)]);
    } else if (name === "path") { const list = curves(get("d") ?? ""); if (list.length) { turn = Math.sign(list.reduce((s, p) => Math.abs(area(p)) > Math.abs(s) ? area(p) : s, 0)) || 1; put(m, list); } }
    else { /* A bar behind an operator must turn the same way as its glyph, or the overlap becomes a hole. */ const x = num("x"), y = num("y"), w = num("width"), h = num("height"), c: [number, number][] = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], q = Math.sign(area(c)) === turn ? c : c.reverse(); put(m, [q.flatMap((p, i) => i ? [[q[i - 1]![0] + (p[0] - q[i - 1]![0]) / 3, q[i - 1]![1] + (p[1] - q[i - 1]![1]) / 3], [q[i - 1]![0] + 2 * (p[0] - q[i - 1]![0]) / 3, q[i - 1]![1] + 2 * (p[1] - q[i - 1]![1]) / 3], p] as [number, number][] : [p])]); }
  }
  const made = { width: t.width, height: t.height, base: Math.round((vy + vh / 2) * 10) / 1e4, paths }; if (cache.size > 800) cache.clear(); cache.set(tex, made); return made;
}
