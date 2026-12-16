import { mathjax } from "mathjax-full/js/mathjax.js";
import { TeX } from "mathjax-full/js/input/tex.js";
import { SVG } from "mathjax-full/js/output/svg.js";
import { liteAdaptor } from "mathjax-full/js/adaptors/liteAdaptor.js";
import { RegisterHTMLHandler } from "mathjax-full/js/handlers/html.js";
import "mathjax-full/js/input/tex/base/BaseConfiguration.js";
import "mathjax-full/js/input/tex/ams/AmsConfiguration.js";
import "mathjax-full/js/input/tex/boldsymbol/BoldsymbolConfiguration.js";

// Labels become paths, so the card and the reviewer's PNG match without any fonts.
const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const document = mathjax.document("", {
  InputJax: new TeX({ packages: ["base", "ams", "boldsymbol"], maxBuffer: 2048 }),
  OutputJax: new SVG({ fontCache: "none" }),
});

/** Browsers can round a thin curved bar away at small sizes, turning = into − and ≤ into <. Rectangles are never
 * rounded away, so put one over each level bar of + − = ± ≤ ≥ and the like. */
const BARRED = new Set(["2B", "2212", "3D", "B1", "2213", "2260", "2261", "2264", "2265", "2190", "2192", "2194", "27F5", "27F6", "27F7", "21D0", "21D2", "21D4"]);
export function bars(path: string): { x: number; y: number; width: number; height: number }[] {
  const edges: { y: number; from: number; to: number }[] = []; let x = 0, y = 0, startX = 0, startY = 0;
  const go = (toX: number, toY: number) => { if (Math.abs(toY - y) <= 3 && Math.abs(toX - x) >= 120) edges.push({ y: (y + toY) / 2, from: Math.min(x, toX), to: Math.max(x, toX) }); x = toX; y = toY; };
  for (const [, command, rest] of path.matchAll(/([A-Z])([^A-Z]*)/g)) {
    const n = (rest!.match(/-?[\d.]+/g) ?? []).map(Number);
    if (command === "Z") go(startX, startY); else if (command === "H") for (const v of n) go(v, y); else if (command === "V") y = n.at(-1) ?? y;
    else if (command === "L") for (let i = 0; i + 1 < n.length; i += 2) go(n[i]!, n[i + 1]!); else if (n.length > 1) { x = n.at(-2)!; y = n.at(-1)!; if (command === "M") { startX = x; startY = y; } }
  }
  return edges.flatMap((a, i) => edges.slice(i + 1).flatMap(b => { const height = Math.abs(a.y - b.y), from = Math.max(a.from, b.from), to = Math.min(a.to, b.to); return height >= 15 && height <= 60 && to - from >= 120 ? [{ x: from, y: Math.min(a.y, b.y), width: to - from, height }] : []; }));
}
const steady = (body: string) => body.replace(/<path data-c="([0-9A-F]+)" d="([^"]*)"([^>]*)><\/path>/g, (all, code: string, d: string, more: string) => BARRED.has(code) ? all + bars(d).map(b => `<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}"${/ transform="[^"]*"/.exec(more)?.[0] ?? ""}></rect>`).join("") : all);

export interface Label { body: string; width: number; height: number; viewBox: [number, number, number, number] }
const cache = new Map<string, Label>();

/** Typeset TeX. Sizes are in em. Throws on invalid TeX instead of drawing an error. */
export function typeset(source: string): Label {
  const hit = cache.get(source);
  if (hit) return hit;
  const html = adaptor.innerHTML(document.convert(source, { display: false }));
  const error = /data-mjx-error="([^"]*)"/.exec(html);
  if (error) throw new Error(`Invalid label "${source}": ${error[1]}`);
  // Characters missing from the TeX fonts would need a system font, which the reviewer's picture does not have.
  if (html.includes("<text")) throw new Error(`The label "${source}" has characters that cannot be drawn. Use plain letters or TeX.`);
  const open = /^<svg[^>]*viewBox="([^"]+)"[^>]*>/.exec(html);
  if (!open) throw new Error(`Could not typeset "${source}".`);
  const viewBox = open[1]!.split(" ").map(Number) as Label["viewBox"];
  const label = { body: steady(html.slice(open[0].length, html.lastIndexOf("</svg>"))), width: viewBox[2] / 1000, height: viewBox[3] / 1000, viewBox };
  if (cache.size > 500) cache.clear();
  cache.set(source, label);
  return label;
}

/** Plain words as TeX text. MathJax text mode shows % # & _ literally; only
 * characters that would start a command, group or math are replaced. */
export function words(value: string): string {
  const plain = value.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  return `\\text{${plain.replace(/[\\{}$]/g, " ")}}`;
}
