import { execFile, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Type, type Static } from "typebox";
import { Check, Errors } from "typebox/schema";
import type { LibraryInfo } from "../contract.ts";
import type { Entry } from "./catalogue.ts";
/** A library is a folder with library.json and one fixed script per template.
 * Models only supply values, which are checked against the template's schema first. */
const id = Type.String({ pattern: "^[a-z][a-z0-9-]{1,40}$" }), text = (max: number) => Type.String({ minLength: 1, maxLength: max });
const Manifest = Type.Object({
  id, name: text(60), description: text(300), homepage: Type.Optional(Type.String({ pattern: "^https://", maxLength: 300 })),
  runner: Type.Union([Type.Literal("python"), Type.Literal("matlab"), Type.Literal("latex"), Type.Literal("node")]),
  requires: Type.Optional(Type.Array(Type.String({ pattern: "^[A-Za-z_][A-Za-z0-9_.]*$" }), { maxItems: 10 })),
  templates: Type.Array(Type.Object({ id, title: text(80), subject: text(40), use: text(300), file: Type.String({ pattern: "^[A-Za-z0-9_-]+\\.(py|m|tex|cjs|mjs)$" }), schema: Type.Object({ type: Type.Literal("object") }), example: Type.Object({}) }), { minItems: 1, maxItems: 200 }),
});
type Manifest = Static<typeof Manifest>;
export interface Library { folder: string; manifest: Manifest; builtin: boolean }
export const COMMANDS = { python: process.platform === "win32" ? "python" : "python3", matlab: "matlab", latex: "lualatex", node: process.execPath } as const;
/** GUI apps on macOS and Linux often miss these folders in PATH. */
export const PATH = [process.env.PATH, ...(process.platform === "win32" ? [] : ["/usr/local/bin", "/opt/homebrew/bin", "/Library/TeX/texbin", path.join(os.homedir(), ".local/bin")])].filter(Boolean).join(path.delimiter);
const environment = () => ({ PATH, HOME: os.homedir(), USERPROFILE: os.homedir(), SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP, TMPDIR: process.env.TMPDIR, LANG: process.env.LANG, DISPLAY: process.env.DISPLAY, MLM_LICENSE_FILE: process.env.MLM_LICENSE_FILE, ELECTRON_RUN_AS_NODE: "1", MPLBACKEND: "Agg" }) as NodeJS.ProcessEnv;

export function loadLibrary(folder: string, builtin: boolean): Library {
  let raw: unknown; try { raw = JSON.parse(fs.readFileSync(path.join(folder, "library.json"), "utf8")); } catch (error) { throw new Error((error as NodeJS.ErrnoException).code === "ENOENT" ? "This folder has no library.json." : `library.json could not be read: ${(error as Error).message}`); }
  if (!Check(Manifest, raw)) { const first = Errors(Manifest, raw)[1][0]; throw new Error(`library.json is not valid: ${first?.instancePath || "top level"} ${first?.message ?? ""}`); }
  const manifest = raw as Manifest;
  if (new Set(manifest.templates.map(t => t.id)).size < manifest.templates.length) throw new Error("Two templates share an id.");
  for (const t of manifest.templates) {
    if (!fs.existsSync(path.join(folder, t.file))) throw new Error(`The script ${t.file} is missing.`);
    if (!Check(t.schema as never, t.example)) throw new Error(`The example for ${t.id} does not match its schema.`);
  }
  return { folder, manifest, builtin };
}
/** Run a command without a shell. Kills the whole group when cancelled or too slow. */
export function run(command: string, args: string[], { cwd, signal, seconds }: { cwd: string; signal?: AbortSignal; seconds: number }): Promise<string> {
  return new Promise((resolve, reject) => {
    const group = process.platform !== "win32", child = spawn(command, args, { cwd, env: environment(), stdio: ["ignore", "pipe", "pipe"], detached: group, windowsHide: true }); let out = "", stopped = "";
    const kill = (why: string) => { if (stopped) return; stopped = why; try { if (group && child.pid) process.kill(-child.pid, "SIGKILL"); else child.kill("SIGKILL"); } catch { child.kill("SIGKILL"); } };
    const timer = setTimeout(() => kill(`took longer than ${seconds} seconds`), seconds * 1000), abort = () => kill("was stopped"), keep = (b: Buffer) => { out = (out + b.toString()).slice(-6000); };
    signal?.addEventListener("abort", abort, { once: true }); if (signal?.aborted) abort(); child.stdout.on("data", keep); child.stderr.on("data", keep);
    const done = () => { clearTimeout(timer); signal?.removeEventListener("abort", abort); };
    child.on("error", error => { done(); reject(new Error((error as NodeJS.ErrnoException).code === "ENOENT" ? `${path.basename(command)} is not installed.` : error.message)); });
    // MATLAB leaves a background service holding the output pipe, so "close" may never come. Wait for "exit" and a moment for the last output.
    child.on("exit", code => setTimeout(() => { done(); child.stdout.destroy(); child.stderr.destroy(); if (stopped) reject(new Error(`${path.basename(command)} ${stopped}.`)); else if (code === 0) resolve(out); else reject(new Error(`${path.basename(command)} failed: ${out.trim().slice(-500) || `exit code ${code}`}`)); }, 100));
  });
}
const which = (command: string) => path.isAbsolute(command) ? command : PATH.split(path.delimiter).flatMap(d => process.platform === "win32" ? [".exe", ".cmd", ""].map(e => path.join(d, command + e)) : [path.join(d, command)]).find(f => { try { fs.accessSync(f, fs.constants.X_OK); return fs.statSync(f).isFile(); } catch { return false; } });
export async function available(library: Library): Promise<{ available: boolean; status: string }> {
  const { runner, requires = [] } = library.manifest, command = which(COMMANDS[runner]), label = { python: "Python 3", matlab: "MATLAB", latex: "LuaLaTeX", node: "Node" }[runner];
  if (!command) return { available: false, status: `${label} was not found on this computer.` };
  if (runner === "python" && requires.length) return new Promise(resolve => execFile(command, ["-I", "-c", requires.map(r => `import ${r}`).join("\n")], { env: environment(), timeout: 20000 }, error => resolve(error ? { available: false, status: `Python is installed, but ${requires.join(", ")} is not.` } : { available: true, status: "Ready" })));
  if (runner === "latex" && requires.length) { const kpse = which("kpsewhich"); for (const r of requires) if (!kpse || !await new Promise<boolean>(resolve => execFile(kpse, [`${r}.sty`], { env: environment(), timeout: 20000 }, (e, out) => resolve(!e && !!out.trim())))) return { available: false, status: `LuaLaTeX is installed, but the ${r} package is not.` }; }
  return { available: true, status: "Ready" };
}
/** TeX macros for checked values: \gfname for each field, with special characters escaped. */
export function texMacros(values: Record<string, unknown>): string {
  const escape = (s: string) => s.replace(/[\\{}$&#^_~%]/g, c => ({ "\\": "\\textbackslash{}", "^": "\\textasciicircum{}", "~": "\\textasciitilde{}" })[c] ?? `\\${c}`).replace(/[\r\n]+/g, " ");
  return Object.entries(values).map(([k, v]) => { if (!/^[A-Za-z]+$/.test(k)) throw new Error(`"${k}" cannot be a TeX name. Use letters only.`); if (v !== null && typeof v === "object") throw new Error("LaTeX templates take single values only."); return `\\newcommand{\\gf${k}}{${typeof v === "string" ? escape(v) : typeof v === "boolean" ? Number(v) : v}}`; }).join("\n");
}
export async function draw(library: Library, templateId: string, values: unknown, signal: AbortSignal, pdfToPng: (file: string) => Promise<Uint8Array>): Promise<{ png: Uint8Array }> {
  const t = library.manifest.templates.find(x => x.id === templateId); if (!t) throw new Error("This template is no longer in its library.");
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "go-figure-")), script = path.join(library.folder, t.file), input = path.join(work, "values.json"), output = path.join(work, "figure.png"), { runner } = library.manifest;
  try {
    fs.writeFileSync(input, JSON.stringify(values)); const command = which(COMMANDS[runner]) ?? COMMANDS[runner], quote = (s: string) => `'${s.replaceAll("'", "''")}'`;
    if (runner === "python") await run(command, ["-I", script, input, output], { cwd: work, signal, seconds: 60 });
    else if (runner === "node") await run(command, [script, input, output], { cwd: work, signal, seconds: 60 });
    else if (runner === "matlab") await run(command, ["-batch", `addpath(${quote(library.folder)}); ${path.basename(t.file, ".m")}(${quote(input)}, ${quote(output)})`], { cwd: work, signal, seconds: 120 });
    else { fs.writeFileSync(path.join(work, "values.tex"), texMacros(values as Record<string, unknown>)); fs.copyFileSync(script, path.join(work, "figure.tex")); await run(command, ["-no-shell-escape", "-halt-on-error", "-interaction=nonstopmode", "figure.tex"], { cwd: work, signal, seconds: 60 }); return { png: await pdfToPng(path.join(work, "figure.pdf")) }; }
    if (fs.existsSync(output)) { const png = new Uint8Array(fs.readFileSync(output)); if (png[0] !== 0x89 || png[1] !== 0x50) throw new Error("The script did not write a PNG picture."); if (png.length > 20e6) throw new Error("The picture is larger than 20 MB."); return { png }; }
    throw new Error("The script finished without writing a picture.");
  } finally { fs.rmSync(work, { recursive: true, force: true }); }
}
export class Libraries {
  constructor(private readonly root: string) {}
  load(custom: string[]): { library?: Library; folder: string; builtin: boolean; error?: string }[] {
    const shipped = fs.existsSync(this.root) ? fs.readdirSync(this.root).sort().map(n => path.join(this.root, n)).filter(f => fs.existsSync(path.join(f, "library.json"))) : [], seen = new Set<string>();
    return [...shipped.map(folder => ({ folder, builtin: true })), ...custom.map(folder => ({ folder, builtin: false }))].map(x => { try { const library = loadLibrary(x.folder, x.builtin); if (seen.has(library.manifest.id)) throw new Error(`Another library already uses the id ${library.manifest.id}.`); seen.add(library.manifest.id); return { ...x, library }; } catch (error) { return { ...x, error: (error as Error).message }; } });
  }
  enabled(custom: string[], ids: string[]): Library[] { return this.load(custom).map(x => x.library).filter(l => l !== undefined && ids.includes(l.manifest.id)) as Library[]; }
  async info(custom: string[], ids: string[]): Promise<LibraryInfo[]> {
    return Promise.all(this.load(custom).map(async x => x.library ? { id: x.library.manifest.id, name: x.library.manifest.name, description: x.library.manifest.description, homepage: x.library.manifest.homepage, builtin: x.builtin, folder: x.builtin ? undefined : x.folder, enabled: ids.includes(x.library.manifest.id), ...await available(x.library), templates: x.library.manifest.templates.map(t => ({ id: `${x.library!.manifest.id}/${t.id}`, title: t.title, use: t.use })) } : { id: x.folder, name: path.basename(x.folder), description: "", builtin: x.builtin, folder: x.folder, enabled: false, available: false, status: "Not loaded", templates: [], error: x.error }));
  }
}
export const entries = (libraries: Library[]): Entry[] => libraries.flatMap(l => l.manifest.templates.map(t => ({ id: `${l.manifest.id}/${t.id}`, title: t.title, subject: t.subject, use: `${t.use} (${l.manifest.name})`, schema: t.schema, example: t.example, libraryId: l.manifest.id })));
