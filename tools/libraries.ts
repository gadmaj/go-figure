// Draw the example of every local library template. Usage: tsx tools/libraries.ts <folder> [library]
import fs from "node:fs"; import path from "node:path";
import { crop } from "../src/worker/pages.ts";
import { available, draw, loadLibrary } from "../src/server/libraries.ts";
const [out, only] = process.argv.slice(2); fs.mkdirSync(out!, { recursive: true });
for (const name of fs.readdirSync("libraries")) {
  if (only && name !== only) continue; const l = loadLibrary(path.resolve("libraries", name), true), a = await available(l); console.log(name, a.status); if (!a.available) continue;
  for (const t of l.manifest.templates) { const s = Date.now(); try { fs.writeFileSync(`${out}/${name}-${t.id}.png`, (await draw(l, t.id, t.example, new AbortController().signal, async f => crop(f, 1, null, 1200))).png); console.log(" ", t.id, `${((Date.now() - s) / 1000).toFixed(1)} s`); } catch (e) { console.log("  FAIL", t.id, (e as Error).message); } }
}
