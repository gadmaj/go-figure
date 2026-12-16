import { typeset } from "./tex.ts";

export type Anchor = "start" | "middle" | "end";
export type Point = readonly [number, number];
export interface Stroke { color?: string; width?: number; dash?: readonly [number, number]; opacity?: number }
export const COLORS = {
  ink: "#ece6e2", muted: "#9a9a9a", grid: "#2f3b40", paper: "#111111",
  blue: "#58c4dd", yellow: "#ffff00", red: "#fc6255", green: "#83c167", purple: "#b189c6", orange: "#ff862f", teal: "#5cd0b3", pink: "#d147bd",
} as const;
export const SERIES = [COLORS.blue, COLORS.yellow, COLORS.green, COLORS.red, COLORS.purple, COLORS.orange, COLORS.teal, COLORS.pink] as const;

/** Everything a figure can contain. The SVG still and the manim-web player both read this list. */
export type Shape =
  | { kind: "path"; points: Point[]; closed: boolean; fill?: string; fillOpacity: number; stroke?: Required<Pick<Stroke, "color" | "width" | "opacity">> & Pick<Stroke, "dash"> }
  | { kind: "label"; tex: string; at: Point; size: number; color: string; anchor: Anchor; rotate: number; halo: boolean; opacity: number };

const n = (value: number) => {
  if (!Number.isFinite(value)) throw new Error("A figure coordinate is not a finite number.");
  return String(Math.round(value * 100) / 100);
};
const attr = (value: string) => value.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const stroked = ({ color = COLORS.ink, width = 2.5, dash, opacity = 1 }: Stroke) => ({ color, width, dash, opacity });

function labelSvg(s: Extract<Shape, { kind: "label" }>): string {
  const t = typeset(s.tex), w = t.width * s.size, h = t.height * s.size, x = s.anchor === "start" ? 0 : s.anchor === "end" ? -w : -w / 2;
  const box = s.halo ? `<rect x="${n(x - 4)}" y="${n(-h / 2 - 3)}" width="${n(w + 8)}" height="${n(h + 6)}" rx="4" fill="${COLORS.paper}" fill-opacity="0.85"/>` : "";
  return `<g transform="translate(${n(s.at[0])} ${n(s.at[1])})${s.rotate ? ` rotate(${n(s.rotate)})` : ""}" color="${attr(s.color)}"${s.opacity === 1 ? "" : ` opacity="${n(s.opacity)}"`}>${box}<svg x="${n(x)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" viewBox="${t.viewBox.join(" ")}" overflow="visible">${t.body}</svg></g>`;
}

/** Drawing surface in pixels. Only fixed shapes exist, so no markup can enter from a spec. */
export class Canvas {
  readonly shapes: Shape[] = [];
  constructor(readonly width = 760, readonly height = 520) {}
  path(points: readonly Point[], { closed = false, fill, fillOpacity = 0.25, stroke }: { closed?: boolean; fill?: string; fillOpacity?: number; stroke?: Stroke } = {}) {
    if (points.length < 2) return;
    for (const p of points) if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) throw new Error("A figure coordinate is not a finite number.");
    this.shapes.push({ kind: "path", points: [...points], closed, fill, fillOpacity, stroke: stroke && stroked(stroke) });
  }
  line(a: Point, b: Point, stroke: Stroke = {}) { this.path([a, b], { stroke }); }
  polyline(points: readonly Point[], stroke: Stroke = {}) { this.path(points, { stroke }); }
  polygon(points: readonly Point[], fill: string, fillOpacity = 0.25, stroke?: Stroke) { this.path(points, { closed: true, fill, fillOpacity, stroke }); }
  arc(c: Point, r: number, from: number, to: number, stroke: Stroke = {}, ry = r) {
    const steps = Math.max(2, Math.ceil(Math.abs(to - from) / 0.08));
    this.polyline(Array.from({ length: steps + 1 }, (_, i) => { const a = from + (to - from) * i / steps; return [c[0] + r * Math.cos(a), c[1] - ry * Math.sin(a)] as Point; }), stroke);
  }
  ellipse(c: Point, rx: number, ry: number, { fill, fillOpacity = 0.25, stroke, rotate = 0 }: { fill?: string; fillOpacity?: number; stroke?: Stroke; rotate?: number } = {}) {
    const steps = Math.max(20, Math.min(96, Math.ceil(Math.max(rx, ry))));
    this.path(Array.from({ length: steps }, (_, i) => { const a = 2 * Math.PI * i / steps, x = rx * Math.cos(a), y = ry * Math.sin(a); return [c[0] + x * Math.cos(rotate) - y * Math.sin(rotate), c[1] + x * Math.sin(rotate) + y * Math.cos(rotate)] as Point; }), { closed: true, fill, fillOpacity, stroke });
  }
  dot(c: Point, r = 6, color: string = COLORS.ink) { this.ellipse(c, r, r, { fill: color, fillOpacity: 1 }); }
  ring(c: Point, r: number, stroke: Stroke = {}, fill?: string, fillOpacity = 0.25) { this.ellipse(c, r, r, { stroke, fill, fillOpacity }); }
  rect(x: number, y: number, w: number, h: number, { fill, fillOpacity = 0.25, stroke }: { fill?: string; fillOpacity?: number; stroke?: Stroke } = {}) { this.path([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { closed: true, fill, fillOpacity, stroke }); }
  arrow(a: Point, b: Point, stroke: Stroke = {}) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), size = Math.max(length, 0.001);
    const head = Math.min(6 + 3.2 * (stroke.width ?? 2.5), size * 0.45), u: Point = [(b[0] - a[0]) / size, (b[1] - a[1]) / size], base: Point = [b[0] - u[0] * head, b[1] - u[1] * head];
    this.line(a, base, stroke);
    this.polygon([b, [base[0] - u[1] * head * 0.42, base[1] + u[0] * head * 0.42], [base[0] + u[1] * head * 0.42, base[1] - u[0] * head * 0.42]], stroke.color ?? COLORS.ink, stroke.opacity ?? 1);
  }
  /** Smooth curve through data points that never overshoots them (monotone cubic along `along`). */
  curve(points: readonly Point[], stroke: Stroke = {}, along: 0 | 1 = 0) {
    if (points.length < 3) return this.polyline(points, stroke);
    const other = along === 0 ? 1 : 0, p = points[0]![along] <= points.at(-1)![along] ? points : [...points].reverse();
    const d = p.slice(1).map((q, i) => (q[other] - p[i]![other]) / (q[along] - p[i]![along]));
    const m = p.map((_, i) => i === 0 ? d[0]! : i === p.length - 1 ? d.at(-1)! : d[i - 1]! * d[i]! <= 0 ? 0 : 2 * d[i - 1]! * d[i]! / (d[i - 1]! + d[i]!));
    const out: Point[] = [p[0]!];
    for (let i = 1; i < p.length; i++) for (let k = 1; k <= 16; k++) {
      const a = p[i - 1]!, b = p[i]!, h = b[along] - a[along], s = k / 16, v = a[along] + h * s;
      const w = (1 + 2 * s) * (1 - s) ** 2 * a[other] + s * (1 - s) ** 2 * h * m[i - 1]! + s * s * (3 - 2 * s) * b[other] + s * s * (s - 1) * h * m[i]!;
      out.push(along === 0 ? [v, w] : [w, v]);
    }
    this.polyline(out, stroke);
  }
  /** Place TeX centred vertically on `at`. `halo` keeps it readable over lines. */
  label(tex: string, at: Point, { size = 20, color = COLORS.ink as string, anchor = "middle" as Anchor, rotate = 0, halo = false, opacity = 1 } = {}) {
    typeset(tex); // Reject bad TeX while the values can still be corrected.
    this.shapes.push({ kind: "label", tex, at, size, color, anchor, rotate, halo, opacity });
  }
  /** How far the drawing runs past the canvas edge, in pixels. */
  overflow(): number {
    let worst = 0;
    const see = (x: number, y: number) => { worst = Math.max(worst, -x, -y, x - this.width, y - this.height); };
    for (const s of this.shapes) {
      if (s.kind === "path") { for (const p of s.points) see(p[0], p[1]); continue; }
      const t = typeset(s.tex), w = t.width * s.size, h = t.height * s.size / 2, x = s.anchor === "start" ? 0 : s.anchor === "end" ? -w : -w / 2, a = s.rotate * Math.PI / 180;
      for (const [dx, dy] of [[x, -h], [x + w, -h], [x, h], [x + w, h]] as const) see(s.at[0] + dx * Math.cos(a) - dy * Math.sin(a), s.at[1] + dx * Math.sin(a) + dy * Math.cos(a));
    }
    return worst;
  }
  toSvg(title: string, description: string): string {
    const body = this.shapes.map(s => {
      if (s.kind === "path") {
        const line = s.stroke ? ` stroke="${attr(s.stroke.color)}" stroke-width="${n(s.stroke.width)}" stroke-linecap="round" stroke-linejoin="round"${s.stroke.dash ? ` stroke-dasharray="${s.stroke.dash.map(n).join(" ")}"` : ""}${s.stroke.opacity === 1 ? "" : ` stroke-opacity="${n(s.stroke.opacity)}"`}` : "";
        return `<path d="M${s.points.map(p => `${n(p[0])} ${n(p[1])}`).join("L")}${s.closed ? "Z" : ""}" ${s.fill ? `fill="${attr(s.fill)}" fill-opacity="${n(s.fillOpacity)}"` : `fill="none"`}${line}/>`;
      }
      return labelSvg(s);
    }).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(this.width)} ${n(this.height)}" width="${n(this.width)}" height="${n(this.height)}" role="img"><title>${attr(title)}</title><desc>${attr(description)}</desc><rect width="100%" height="100%" rx="10" fill="${COLORS.paper}"/>${body}</svg>`;
  }
  /** The labels as separate boxes, for layering over a moving figure. Equal `key`s look the same, so a label can be moved without drawing it again. */
  tags(): Tag[] {
    return this.shapes.flatMap(s => {
      if (s.kind !== "label") return []; const t = typeset(s.tex), w = t.width * s.size, h = t.height * s.size, x = s.anchor === "start" ? 0 : s.anchor === "end" ? -w : -w / 2, size = Math.round(s.size * 4) / 4;
      return [{ key: `${size}|${s.halo}|${s.tex}`, x: s.at[0] + x - 4, y: s.at[1] - h / 2 - 3, width: w + 8, height: h + 6, pivot: [4 - x, h / 2 + 3] as Point, rotate: s.rotate, color: s.color, opacity: s.opacity,
        svg: () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w + 8)} ${n(h + 6)}" aria-hidden="true">${s.halo ? `<rect width="100%" height="100%" rx="4" fill="${COLORS.paper}" fill-opacity="0.85"/>` : ""}<svg x="4" y="3" width="${n(w)}" height="${n(h)}" viewBox="${t.viewBox.join(" ")}" overflow="visible">${t.body}</svg></svg>` }];
    });
  }
}
export interface Tag { key: string; x: number; y: number; width: number; height: number; /** Point to rotate about, inside the box. */ pivot: Point; rotate: number; color: string; opacity: number; svg(): string }
