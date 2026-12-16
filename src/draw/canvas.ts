import { typeset } from "./tex.ts";

export type Anchor = "start" | "middle" | "end";
export interface Stroke { color?: string; width?: number; dash?: string; opacity?: number }
export const COLORS = {
  ink: "#ece6e2", muted: "#9a9a9a", grid: "#2f3b40", paper: "#111111",
  blue: "#58c4dd", yellow: "#ffff00", red: "#fc6255", green: "#83c167", purple: "#b189c6", orange: "#ff862f", teal: "#5cd0b3",
} as const;
export type Point = readonly [number, number];

const n = (value: number) => {
  if (!Number.isFinite(value)) throw new Error("A figure coordinate is not a finite number.");
  return String(Math.round(value * 100) / 100);
};
const attr = (value: string) => value.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Small SVG builder in pixel coordinates. Only fixed shapes: no raw markup enters from a spec. */
export class Canvas {
  private parts: string[] = [];
  constructor(readonly width: number, readonly height: number, private readonly title: string, private readonly description: string) {}
  private stroke({ color = COLORS.ink, width = 2.5, dash, opacity }: Stroke) {
    return `stroke="${attr(color)}" stroke-width="${n(width)}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${attr(dash)}"` : ""}${opacity === undefined ? "" : ` opacity="${n(opacity)}"`}`;
  }
  line(a: Point, b: Point, stroke: Stroke = {}) { this.parts.push(`<path d="M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}" fill="none" ${this.stroke(stroke)}/>`); }
  polyline(points: readonly Point[], stroke: Stroke = {}) { this.parts.push(`<path d="M${points.map(p => `${n(p[0])} ${n(p[1])}`).join("L")}" fill="none" ${this.stroke(stroke)}/>`); }
  polygon(points: readonly Point[], fill: string, opacity = 0.25, stroke?: Stroke) { this.parts.push(`<path d="M${points.map(p => `${n(p[0])} ${n(p[1])}`).join("L")}Z" fill="${attr(fill)}" fill-opacity="${n(opacity)}" ${stroke ? this.stroke(stroke) : ""}/>`); }
  circle(c: Point, r: number, fill = "none", stroke?: Stroke) { this.parts.push(`<circle cx="${n(c[0])}" cy="${n(c[1])}" r="${n(r)}" fill="${attr(fill)}" ${stroke ? this.stroke(stroke) : ""}/>`); }
  arrow(a: Point, b: Point, stroke: Stroke = {}) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length < 1) return;
    const head = Math.min(14, length * 0.45), u: Point = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    const base: Point = [b[0] - u[0] * head, b[1] - u[1] * head];
    this.line(a, base, stroke);
    this.polygon([b, [base[0] - u[1] * head * 0.42, base[1] + u[0] * head * 0.42], [base[0] + u[1] * head * 0.42, base[1] - u[0] * head * 0.42]], stroke.color ?? COLORS.ink, 1);
  }
  /** Place TeX centred vertically on `at`. `halo` keeps it readable over lines. */
  label(tex: string, at: Point, { size = 20, color = COLORS.ink, anchor = "middle" as Anchor, rotate = 0, halo = false }: { size?: number; color?: string; anchor?: Anchor; rotate?: number; halo?: boolean } = {}) {
    const t = typeset(tex), w = t.width * size, h = t.height * size;
    const x = anchor === "start" ? 0 : anchor === "end" ? -w : -w / 2;
    const box = halo ? `<rect x="${n(x - 4)}" y="${n(-h / 2 - 3)}" width="${n(w + 8)}" height="${n(h + 6)}" rx="4" fill="${COLORS.paper}" fill-opacity="0.85"/>` : "";
    this.parts.push(`<g transform="translate(${n(at[0])} ${n(at[1])})${rotate ? ` rotate(${n(rotate)})` : ""}" color="${attr(color)}">${box}<svg x="${n(x)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" viewBox="${t.viewBox.join(" ")}" overflow="visible">${t.body}</svg></g>`);
  }
  toString(): string {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(this.width)} ${n(this.height)}" width="${n(this.width)}" height="${n(this.height)}" role="img"><title>${attr(this.title)}</title><desc>${attr(this.description)}</desc><rect width="100%" height="100%" rx="10" fill="${COLORS.paper}"/>${this.parts.join("")}</svg>`;
  }
}
