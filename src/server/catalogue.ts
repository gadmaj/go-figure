import type { TSchema } from "typebox";
import { Errors } from "typebox/schema";
import { render, type Template } from "../templates/types.ts";
import { TEMPLATES } from "../templates/index.ts";
import { tokens } from "./search.ts";
/** One thing the drawer can choose: a built-in template, or one from an optional library. */
export interface Entry { id: string; title: string; subject: string; use: string; schema: unknown; example: unknown; template?: Template; libraryId?: string }
export const builtin: Entry[] = TEMPLATES.map(t => ({ id: t.id, title: t.title, subject: t.subject, use: t.use, schema: t.schema, example: t.example, template: t }));
/** Problems with the drawer's values, in words it can act on. Empty means they can be drawn. */
export function problems(entry: Entry, values: unknown): string[] {
  const [ok, errors] = Errors(entry.schema as TSchema, values);
  if (!ok) return errors.slice(0, 6).map(e => `${e.instancePath || "values"}: ${e.message}${"params" in e ? ` ${JSON.stringify(e.params)}` : ""}`);
  if (!entry.template) return [];
  try {
    const own = entry.template.check?.(values as never) ?? []; if (own.length) return own;
    const over = render(entry.template, values).overflow(); return over > 14 ? ["Parts of the drawing fall outside the figure. Use smaller values or shorter names."] : [];
  } catch (error) { return [(error as Error).message]; }
}
/** Entries that best match the brief, best first. */
export function shortlist(entries: Entry[], brief: string, count = 8, least = 0): Entry[] {
  const words = new Set(tokens(brief)), score = (e: Entry) => { let s = 0; for (const [text, weight] of [[e.title, 3], [e.id, 3], [e.use, 2], [e.subject, 1]] as const) for (const w of new Set(tokens(text))) if (words.has(w)) s += weight; return s; };
  return entries.map(e => ({ e, s: score(e) })).filter(x => x.s >= least).sort((a, b) => b.s - a.s).slice(0, count).map(x => x.e);
}
