import fs from "node:fs";
import path from "node:path";
/** Name, licence and full licence text of every package in the given esbuild inputs. */
export function licences(root, inputs) {
  const packages = new Map();
  for (const input of inputs) {
    if (!input.includes("node_modules/")) continue;
    for (let dir = path.dirname(path.resolve(root, input.replace(/^[a-z]+:/, ""))); dir !== path.dirname(dir); dir = path.dirname(dir)) {
      const file = path.join(dir, "package.json"); if (!fs.existsSync(file)) continue;
      const pkg = JSON.parse(fs.readFileSync(file, "utf8")); if (!pkg.name) continue;
      const texts = fs.readdirSync(dir).filter(n => /^(licen[sc]e|copying|notice)(\.|-|$)/i.test(n) && fs.statSync(path.join(dir, n)).isFile());
      packages.set(pkg.name, `${pkg.name}@${pkg.version} (${pkg.license ?? "see licence"})\n${texts.map(n => fs.readFileSync(path.join(dir, n), "utf8")).join("\n")}`); break;
    }
  }
  return `${[...packages].sort(([a], [b]) => a.localeCompare(b)).map(([, t]) => t).join("\n\n----------------------------------------\n\n")}\n`;
}
