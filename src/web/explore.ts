// Turns a template's numbers and switches into controls, so a learner can change the figure.
import type { Template } from "../templates/types.ts";
type Schema = { type?: string; properties?: Record<string, Schema>; items?: Schema; minimum?: number; maximum?: number };
export interface Control { path: (string | number)[]; label: string; kind: "number" | "integer" | "boolean"; min: number; max: number; step: number; value: number | boolean }
const words = (name: string | number) => typeof name === "number" ? String(name + 1) : name.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([a-z])(\d)/g, "$1 $2").toLowerCase();
export function controls(template: Template, values: unknown, limit = 12): Control[] {
  const out: Control[] = [], visit = (s: Schema | undefined, v: unknown, path: (string | number)[]) => {
    if (!s || out.length >= limit) return;
    if (typeof v === "boolean") out.push({ path, label: path.map(words).join(" "), kind: "boolean", min: 0, max: 1, step: 1, value: v });
    else if (typeof v === "number" && s.minimum !== undefined && s.maximum !== undefined) {
      // Sliders accept only min + a whole number of steps, so start the range where the current value fits.
      const step = s.type === "integer" ? 1 : 10 ** Math.floor(Math.log10((s.maximum - s.minimum) / 100)), min = Number((v - Math.floor((v - s.minimum) / step + 1e-9) * step).toPrecision(12));
      out.push({ path, label: path.map(words).join(" "), kind: s.type === "integer" ? "integer" : "number", min, max: s.maximum, step, value: v });
    }
    else if (Array.isArray(v)) v.forEach((x, i) => visit(s.items, x, [...path, i]));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) visit(s.properties?.[k], x, [...path, k]);
  };
  visit(template.schema as Schema, values, []); return out;
}
/** A copy of `values` with one entry replaced. */
export function change(values: unknown, path: readonly (string | number)[], next: unknown): unknown {
  if (!path.length) return next; const copy = structuredClone(values) as Record<string | number, unknown>; let at = copy;
  for (const k of path.slice(0, -1)) at = at[k] as Record<string | number, unknown>; at[path.at(-1)!] = next; return copy;
}
/** Why these values cannot be drawn, or undefined when they can. */
export function refusal(template: Template, values: unknown): string | undefined { try { return template.check?.(values as never)[0]; } catch (error) { return (error as Error).message; } }
