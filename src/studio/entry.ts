// The bundle that the sealed engine loads.
import type { Outline } from "../draw/glyphs.ts";
import { film, still, type Engine, type Input, type Stencil } from "./run.ts";
declare const __outline: (tex: string, none: string) => string, __template: (id: string, values: string) => string;
const ask = <T>(json: string): T => { const r = JSON.parse(json) as { value: T; error?: string }; if (r.error) throw new Error(r.error); return r.value; }, seen = new Map<string, Outline>();
/** The sealed engine can only pass text in and out. */
Object.assign(globalThis, { __start(what: "still" | "film") {
  const g = globalThis as unknown as { __input: string; __output?: string }, engine: Engine = { outline: tex => { const old = seen.get(tex); if (old) return old; const made = ask<Outline>(__outline(tex, "")); seen.set(tex, made); return made; }, template: (id, values) => ask<Stencil>(__template(String(id), JSON.stringify(values ?? {}))) };
  g.__output = undefined; (what === "film" ? film : still)(JSON.parse(g.__input) as Input, engine).then(r => { g.__output = JSON.stringify(r); }, (e: Error) => { g.__output = JSON.stringify({ error: String(e?.message ?? e) }); });
} });
