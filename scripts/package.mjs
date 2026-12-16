// Zip dist/ as go-figure/dist/ and check it against LearnHarness's release limits.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, ".."), { version } = JSON.parse(fs.readFileSync(path.join(root, "dist/manifest.json"), "utf8")), pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
if (version !== pkg.version) throw new Error(`manifest.json says ${version}, package.json says ${pkg.version}.`);
const work = path.join(root, "release"), zip = path.join(work, `go-figure-${version}.zip`); fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(path.join(work, "go-figure"), { recursive: true }); fs.cpSync(path.join(root, "dist"), path.join(work, "go-figure/dist"), { recursive: true });
const entries = fs.readdirSync(path.join(work, "go-figure/dist"), { recursive: true }).map(String), bad = entries.filter(f => f.split(path.sep).some(s => !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(s) || s.endsWith("."))), sizes = entries.map(f => fs.statSync(path.join(work, "go-figure/dist", f))).filter(s => s.isFile()).map(s => s.size);
if (bad.length) throw new Error(`Names the installer refuses: ${bad.join(", ")}`); if (entries.length > 760 || Math.max(...sizes) > 16 * 1048576 || sizes.reduce((a, b) => a + b, 0) > 48 * 1048576) throw new Error("Too many or too large files.");
execFileSync("zip", ["-X", "-9", "-q", "-r", zip, "go-figure"], { cwd: work, stdio: "inherit" }); fs.rmSync(path.join(work, "go-figure"), { recursive: true }); const size = fs.statSync(zip).size; if (size > 16 * 1048576) throw new Error("The ZIP is larger than 16 MiB.");
console.log(`${path.relative(root, zip)}: ${entries.length} entries, ${(size / 1048576).toFixed(1)} MiB`);
