import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import katex from "katex";
import { NOTES } from "../src/notes/notes.ts";
import { ELEMENTS } from "../src/notes/elements.ts";
import { Notes, htmlText, sealed, sheetId } from "../src/server/notes.ts";
import { findTemplate } from "../src/templates/index.ts";
import { problems } from "../src/server/catalogue.ts";
test("every formula in the built-in notes is valid, and every table row is complete", () => {
  assert.equal(new Set(NOTES.map(n => n.id)).size, NOTES.length); let count = 0;
  for (const n of NOTES) {
    assert.equal((n.text.match(/\$/g)?.length ?? 0) % 2, 0, `${n.id}: unmatched $`);
    for (const [, tex] of n.text.matchAll(/\$([^$]+)\$/g)) { count++; assert.doesNotThrow(() => katex.renderToString(tex!, { throwOnError: true, strict: "error" }), `${n.id}: ${tex}`); }
    let width = 0; for (const line of n.text.split("\n")) { if (!line.startsWith("|")) { width = 0; continue; } const cells = line.split("|").length; if (width) assert.equal(cells, width, `${n.id}: ${line}`); width = cells; }
    for (const f of n.figures ?? []) assert.deepEqual(problems({ ...findTemplate(f.templateId)!, template: findTemplate(f.templateId) } as never, f.values), []);
  }
  assert.ok(count > 200);
});
test("the periodic table has every element in its own place", () => {
  assert.equal(ELEMENTS.length, 118); assert.equal(new Set(ELEMENTS.map(e => `${e.row}/${e.column}`)).size, 118); assert.equal(new Set(ELEMENTS.map(e => e.symbol)).size, 118);
  const at = (s: string) => { const e = ELEMENTS.find(x => x.symbol === s)!; return [e.number, e.row, e.column]; };
  for (const [s, ...want] of [["He", 2, 1, 18], ["Al", 13, 3, 13], ["Fe", 26, 4, 8], ["Ba", 56, 6, 2], ["La", 57, 9, 3], ["Hf", 72, 6, 4], ["Rn", 86, 6, 18], ["U", 92, 10, 6], ["Og", 118, 7, 18]] as [string, ...number[]][]) assert.deepEqual(at(s), want, s);
});
test("sheet text keeps formulas and leaves out markup", () => {
  const text = htmlText(`<html><head><title>T</title><style>p{}</style></head><body><script>bad()</script><h2>Rule &amp; law</h2><p>Use <span class="katex"><span class="katex-mathml"><math><semantics><mrow><mi>E</mi></mrow><annotation encoding="application/x-tex">E = mc^2</annotation></semantics></math></span><span class="katex-html" aria-hidden="true"><span>E=mc</span><br><span>2</span></span></span> here.</p><ul><li>One</li></ul><table><tr><td>a</td><td>b</td></tr></table></body></html>`);
  assert.match(text, /## Rule & law/); assert.match(text, /Use \$E = mc\^2\$ here\./); assert.match(text, /- One/); assert.match(text, /a \| b/); assert.doesNotMatch(text, /bad|E=mc2|mrow/);
});
test("own sheets are offered by default and sealed", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gf-notes-")); try {
    const page = path.join(dir, "sheet.html"), md = path.join(dir, "my_extra-notes.md"); fs.writeFileSync(path.join(dir, "a.css"), "p{color:red}"); fs.writeFileSync(path.join(dir, "..", "gf-outside.css"), "secret"); fs.writeFileSync(page, `<head><title>Sheet &amp; more</title><link rel="stylesheet" href="a.css"><link rel="stylesheet" href="../gf-outside.css"></head><p>x`); fs.writeFileSync(md, "# Hi");
    let files = [page, md]; const notes = new Notes(() => files, undefined as never);
    assert.deepEqual(notes.offered().map(n => n.title), ["Sheet & more", "my extra notes"]); assert.deepEqual(notes.offered([]), []); assert.deepEqual(notes.offered(["units", sheetId(md)]).map(n => n.own), [false, true]);
    assert.equal(notes.problems(["units", "nope"]).length, 1); const v = await notes.view(sheetId(page)); assert.match(v.html!, /^<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'/); assert.match(v.html!, /p\{color:red\}/); assert.doesNotMatch(v.html!, /secret/);
    assert.equal((await notes.view("right-hand-rule")).pictures!.length, 2); files = []; await assert.rejects(notes.view(sheetId(md)), /no longer in go figure! settings/); assert.match(sealed("<p>bare", dir), /^<meta/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(path.join(dir, "..", "gf-outside.css"), { force: true }); }
});
