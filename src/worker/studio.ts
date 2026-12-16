// Draws model-written code. The code runs in QuickJS, a separate JavaScript engine in WebAssembly, which has no files,
// network, timers or Node functions. It can only ask for formula outlines and for one of the tested templates.
import fs from "node:fs"; import path from "node:path"; import { parentPort, workerData } from "node:worker_threads";
import { newQuickJSWASMModuleFromVariant, newVariant, shouldInterruptAfterDeadline, type QuickJSContext, type QuickJSRuntime, type QuickJSWASMModule } from "quickjs-emscripten-core";
import release from "@jitl/quickjs-wasmfile-release-sync";
import { outline } from "../draw/glyphs.ts";
import { stencil } from "../studio/stencil.ts";
import type { Film, Input, Result } from "../studio/run.ts";
const assets = (workerData as { assets?: string } | null)?.assets ?? path.join(import.meta.dirname, "assets"), MEMORY = 320 << 20, RUN = 9000, FILM = 32_000, CALLS = 3000;
let engine: Promise<QuickJSWASMModule> | undefined, compiled: Promise<WebAssembly.Module> | undefined, library: string | undefined;
const load = () => engine ??= (compiled ??= WebAssembly.compile(new Uint8Array(fs.readFileSync(path.join(assets, "quickjs.wasm"))))).then(wasmModule => newQuickJSWASMModuleFromVariant(newVariant(release as never, { wasmModule, emscriptenModule: { printErr: () => {} } as never })));
interface Room { vm: QuickJSContext; runtime: QuickJSRuntime; asked: { calls: number } }
function evaluate(vm: QuickJSContext, code: string, name: string): void { const r = vm.evalCode(code, name); if (r.error) { const e = vm.dump(r.error) as { message?: string }; r.error.dispose(); throw new Error(String(e?.message ?? e)); } r.value.dispose(); }
/** A fresh engine with manim-web loaded. Nothing from an earlier drawing is left in it. */
async function room(): Promise<Room> {
  const Q = await load(), runtime = Q.newRuntime(); runtime.setMemoryLimit(MEMORY); runtime.setMaxStackSize(1 << 20); const vm = runtime.newContext(), asked = { calls: 0 };
  const offer = (name: string, f: (a: string, b: string) => unknown) => { const h = vm.newFunction(name, (a, b) => { try { if (++asked.calls > CALLS) throw new Error("The drawing asks for too many labels."); return vm.newString(JSON.stringify({ value: f(vm.getString(a!), b ? vm.getString(b) : "") })); } catch (e) { return vm.newString(JSON.stringify({ error: (e as Error).message.slice(0, 300) })); } }); vm.setProp(vm.global, name, h); h.dispose(); };
  offer("__outline", tex => { if (tex.length > 1200) throw new Error("A label is too long."); return outline(tex); }); offer("__template", (id, values) => stencil(id.slice(0, 80), JSON.parse(values)));
  evaluate(vm, library ??= fs.readFileSync(path.join(assets, "studio.js"), "utf8"), "studio.js"); return { vm, runtime, asked };
}
let ready: Promise<Room> | undefined;
/** QuickJS sometimes refuses to shut down after a heavy drawing or when memory ran out. Then the whole engine is dropped, with every room in it. */
const close = (r: Room) => { try { r.vm.dispose(); r.runtime.dispose(); } catch { engine = undefined; ready = undefined; kept = undefined; } };
 const warm = () => { ready ??= room(); ready.catch(() => { ready = undefined; }); return ready; };
const text = (v: unknown, n: number) => String(v ?? "").slice(0, n), texts = (v: unknown, count: number, n: number) => Array.isArray(v) ? v.slice(0, count).map(x => text(x, n)) : [];
const n = (x: unknown) => typeof x === "number" && Number.isFinite(x) ? x : undefined;
/** The last explored figure keeps its engine, so a slider does not wait for manim-web to load again. It only ever runs that figure's own code. */
let kept: { code: string; room: Room; uses: number } | undefined;
export interface Job { id: number; what: "still" | "film"; input: Input; keep?: boolean }
function run(r: Room, what: Job["what"], input: Input): Record<string, unknown> {
  r.asked.calls = 0; r.runtime.setInterruptHandler(shouldInterruptAfterDeadline(Date.now() + (what === "film" ? FILM : RUN))); const h = r.vm.newString(JSON.stringify(input)); r.vm.setProp(r.vm.global, "__input", h); h.dispose();
  const plain = (f: () => void) => { try { f(); } catch (e) { const m = (e as Error).message; throw new Error(/interrupted/.test(m) ? "The code ran too long. Use fewer steps or check for an endless loop." : /out of memory/.test(m) ? "The code used too much memory. Use fewer pieces." : m); } };
  plain(() => evaluate(r.vm, `__start("${what}")`, "run.js")); plain(() => { const jobs = r.runtime.executePendingJobs(); if (jobs.error) { const e = r.vm.dump(jobs.error) as { message?: string }; jobs.error.dispose(); throw new Error(String(e?.message ?? e)); } });
  const out = r.vm.getProp(r.vm.global, "__output"), json = r.vm.typeof(out) === "string" ? r.vm.getString(out) : ""; out.dispose(); if (!json) throw new Error("The code never finished. Every await must be on play(), wait() or motion()."); if (json.length > (what === "film" ? 24e6 : 3e6)) throw new Error("The drawing is too detailed.");
  const v = JSON.parse(json) as Record<string, unknown>; if (!v || typeof v !== "object") throw new Error("The drawing came back in an unexpected form."); if (v.error) throw new Error(text(v.error, 600)); return v;
}
const picture = (v: Record<string, unknown>): Result => ({ body: text(v.body, 2e6), texts: texts(v.texts, 120, 60), problems: texts(v.problems, 8, 300), notes: texts(v.notes, 8, 300), animated: v.animated === true, shapes: n(v.shapes) ?? 0, params: (Array.isArray(v.params) ? v.params : []).slice(0, 5).flatMap(p => p && (typeof p.value === "boolean" || n(p.value) !== undefined) ? [{ name: text(p.name, 60), value: p.value, min: n(p.min), max: n(p.max), step: n(p.step) }] : []) });
const movie = (v: Record<string, unknown>): Film => { const paths = texts(v.paths, 400_000, 2e6), frames = (Array.isArray(v.frames) ? v.frames : []).slice(0, 3000).map(f => Array.isArray(f) ? f.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < paths.length) : []), fps = n(v.fps) ?? 30; if (!frames.length || !(fps >= 10 && fps <= 60)) throw new Error("The animation came back in an unexpected form."); return { fps, seconds: frames.length / fps, paths, frames }; };
async function work({ what, input, keep }: Job): Promise<Result | Film> {
  let r: Room; if (keep && kept?.code === input.code && kept.uses < 60) { r = kept.room; kept.uses++; } else { if (keep && kept) { close(kept.room); kept = undefined; } r = await warm(); ready = undefined; if (keep) kept = { code: input.code, room: r, uses: 1 }; }
  let good = false; try { const v = run(r, what, input), out = what === "film" ? movie(v) : picture(v); good = true; return out; }
  finally { if (!keep || !good) { if (kept?.room === r) kept = undefined; close(r); } if (!keep && !ready) setImmediate(() => void warm()); }
}
let queue: Promise<unknown> = Promise.resolve(); void warm();
parentPort!.on("message", (job: Job) => { queue = queue.then(async () => { try { parentPort!.postMessage({ id: job.id, value: await work(job) }); } catch (e) { parentPort!.postMessage({ id: job.id, error: (e as Error).message }); } }); });
