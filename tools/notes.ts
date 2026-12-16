// Turn the built-in notes into plain HTML for the gallery. Covers only the Markdown the notes use.
import fs from "node:fs";
import katex from "katex";
import { NOTES } from "../src/notes/notes.ts";
import { findTemplate } from "../src/templates/index.ts";
import { renderSvg } from "../src/templates/types.ts";
const safe = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const inline = (s: string) => s.split(/(\$[^$]+\$)/).map(p => p.startsWith("$") && p.length > 2 ? katex.renderToString(p.slice(1, -1), { output: "mathml" }) : safe(p).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")).join("");
/** Bold may contain formulas, so it is closed across them. */
const line = (s: string) => inline(s).replace(/\*\*([\s\S]+?)\*\*/g, "<strong>$1</strong>");
function html(text: string): string {
  return text.trim().split(/\n{2,}/).map(block => {
    const rows = block.split("\n"), cells = (r: string, tag: string) => `<tr>${r.split("|").slice(1, -1).map(c => `<${tag}>${line(c.trim())}</${tag}>`).join("")}</tr>`;
    if (rows[0]!.startsWith("|")) return `<table>${cells(rows[0]!, "th")}${rows.slice(2).map(r => cells(r, "td")).join("")}</table>`;
    if (rows[0]!.startsWith("- ")) return `<ul>${rows.map(r => `<li>${line(r.slice(2))}</li>`).join("")}</ul>`;
    return `<p>${line(block)}</p>`;
  }).join("");
}
fs.writeFileSync(process.argv[2]!, JSON.stringify(NOTES.map(n => ({ title: n.title, subject: n.subject, html: html(n.text), widget: n.widget, pictures: (n.figures ?? []).map(f => renderSvg(findTemplate(f.templateId)!, f.values)) }))));
