// Hands one of the tested templates to drawing code as plain shapes.
import { Value } from "typebox/value";
import { Axes } from "../draw/axes.ts"; import { findTemplate } from "../templates/index.ts"; import { render } from "../templates/types.ts";
import type { Stencil } from "./run.ts";
export function stencil(id: string, values: unknown): Stencil {
  const t = findTemplate(id); if (!t) throw new Error(`There is no template "${id}".`);
  const v = values && typeof values === "object" && Object.keys(values).length ? { ...t.example as object, ...values } : t.example; if (!Value.Check(t.schema, v)) { const e = [...Value.Errors(t.schema, v)][0]; throw new Error(`The values for template "${id}" do not fit: ${e ? `${e.instancePath || "/"} ${e.message}` : "check the list of values"}.`); } const wrong = t.check?.(v as never) ?? []; if (wrong.length) throw new Error(wrong[0]);
  Axes.made.length = 0; const c = render(t, v); return { width: c.width, height: c.height, shapes: c.shapes, axes: Axes.made.splice(0).map(a => ({ x: [a.x.min, a.x.max], y: [a.y.min, a.y.max], box: [a.box.left, a.box.top, a.box.right, a.box.bottom] })) };
}
