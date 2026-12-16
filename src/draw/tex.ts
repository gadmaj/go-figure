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
  const label = { body: html.slice(open[0].length, html.lastIndexOf("</svg>")), width: viewBox[2] / 1000, height: viewBox[3] / 1000, viewBox };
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
