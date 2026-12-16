// The engine's output is untrusted: drawing code could have changed anything in there. Only this exact form gets through.
import { PAPER, SIZE } from "./size.ts";
const VALUE: Record<string, RegExp> = { d: /^[MLCZ0-9 .\-]*$/, fill: /^(none|#[0-9a-f]{6})$/i, "fill-opacity": /^[\d.]+$/, stroke: /^#[0-9a-f]{6}$/i, "stroke-width": /^[\d.]+$/, "stroke-linecap": /^round$/, "stroke-linejoin": /^round$/, "stroke-opacity": /^[\d.]+$/, "stroke-dasharray": /^[\d. ]+$/ };
const escape = (v: string) => v.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export function check(body: string): void {
  let at = 0; const path = /<path((?: [a-z-]+="[^"<>]*")*)\/>/y;
  while (at < body.length) { path.lastIndex = at; const m = path.exec(body); if (!m) throw new Error("The drawing came back in an unexpected form."); for (const [, k, v] of m[1]!.matchAll(/ ([a-z-]+)="([^"]*)"/g)) if (!VALUE[k!]?.test(v!)) throw new Error("The drawing came back in an unexpected form."); at = path.lastIndex; }
}
export function wrap(body: string, title: string, description: string): string {
  check(body); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE.width} ${SIZE.height}" width="${SIZE.width}" height="${SIZE.height}" role="img"><title>${escape(title)}</title><desc>${escape(description)}</desc><rect width="100%" height="100%" rx="8" fill="${PAPER}"/>${body}</svg>`;
}
