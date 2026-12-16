import type { Progress, SourceRef, Step } from "../contract.ts";
import { EXAMPLES } from "../studio/examples/index.ts";
import type { Drawing } from "./studio.ts";
import { problems, shortlist, type Entry } from "./catalogue.ts";
import { ANALYST, DRAWER, PICKER, REVIEWER, analysisRequest, drawRequest, fixRequest, pickRequest, reviewRequest, type Brief, type Plan, type Used } from "./prompts.ts";
import { closest } from "./shelf.ts";
export interface Message { role: "user" | "assistant"; text: string; png?: Uint8Array | Uint8Array[] }
export interface Reply { text: string; cost: number | null }
/** Who does a step. The analyst is the checking model with more thinking. */
export type Who = "drawer" | "reviewer" | "analyst";
export type Ask = (who: Who, system: string, messages: Message[], signal: AbortSignal) => Promise<Reply>;
/** A figure the learner already has. It is redrawn, never shown as it is. Photographs are the exception, if they are allowed. */
export interface Original { ref: SourceRef; where: string; /** Text of the page, which gives exact numbers when the picture is small. */ text?: string; /** Use the picture itself. */ photo: boolean; png(): Promise<Uint8Array>; crop(box: [number, number, number, number]): Promise<Uint8Array> }
export interface Candidate { caption: string; text: string; file: string; path: string; page: number; kind: "diagram" | "photo"; png(): Promise<Uint8Array> }
export interface Deps {
  ask: Ask; modelName(who: Who): string;
  /** Whether the drawing model can look at pictures. */
  drawerSees: boolean;
  /** Whether figures may move after the answer. */
  moves?: boolean;
  run(code: string, title: string, description: string): Promise<Drawing>;
  png(svg: string): Uint8Array;
  templates: Entry[];
  /** Templates of libraries that the learner switched on. */
  libraries: Entry[];
  library(entry: Entry, values: unknown, signal: AbortSignal): Promise<{ svg?: string; png: Uint8Array }>;
  /** The figure the tutor pointed at. */
  original?: Original;
  sources(query: string): Promise<Candidate[]>;
  /** Figures already used in this part of the course. */
  shelf(query: string): Used[];
  progress(stage: Progress["stage"], note?: string): void;
}
export interface Made { code: string; alt: string; drawing: Drawing }
export type Outcome = { ok: true; picture: { svg?: string; png: Uint8Array }; made?: Made; entry?: Entry; values?: unknown; leftOut: string[]; source?: SourceRef; photo?: boolean; /** What the file says the problem is. */ problem?: string; steps: Step[] } | { ok: false; reason: string; steps: Step[] };

/** First JSON object in a reply, allowing for code fences and stray words. */
export function json(text: string): Record<string, unknown> {
  for (let start = text.indexOf("{"); start >= 0; start = text.indexOf("{", start + 1)) {
    let depth = 0, quoted = false;
    for (let i = start; i < text.length; i++) {
      const c = text[i]; if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; continue; }
      if (c === '"') quoted = true; else if (c === "{") depth++; else if (c === "}" && --depth === 0) { try { const value: unknown = JSON.parse(text.slice(start, i + 1)); if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>; } catch { /* try the next brace */ } break; }
    }
  }
  throw new Error("The reply was not a JSON object.");
}
/** The parts of the drawer's reply. */
export function reply(text: string): { code: string; alt: string; leftOut: string[] } {
  const fence = /```(?:js|javascript|ts|typescript)?[ \t]*\n([\s\S]*?)(?:\n```|$)/.exec(text), head = fence ? text.slice(0, fence.index) : "", line = (name: string) => new RegExp(`^\\W*${name}\\W*:\\s*\\**\\s*(.+)$`, "im").exec(head)?.[1]?.trim() ?? "";
  if (!fence?.[1]?.trim()) throw new Error("The reply had no code. Put the drawing code between ```js and ```.");
  const left = line("LEFT OUT"); return { code: fence[1].trim(), alt: line("ALT").slice(0, 300), leftOut: !left || /^(none|nothing|n\/a|-)\W*$/i.test(left) ? [] : left.split(/;\s*/).slice(0, 8).map(x => x.slice(0, 200)) };
}
const texts = (v: unknown, count: number, size: number) => Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x.trim()).slice(0, count).map(x => x.slice(0, size)) : [];
function plan(r: Record<string, unknown>): Plan | undefined {
  const keep = texts(r.keep, 40, 300), outline = typeof r.outline === "string" ? r.outline.slice(0, 3000) : ""; if (r.found === false || !outline && !keep.length) return;
  const b = Array.isArray(r.box) && r.box.length === 4 && r.box.every(v => typeof v === "number" && v >= 0 && v <= 1) ? r.box as Plan["box"] : undefined;
  return { outline, keep, remove: texts(r.remove, 12, 300), examples: texts(r.examples, 3, 80), box: b && b[2] - b[0] > 0.05 && b[3] - b[1] > 0.03 ? b : undefined, problem: typeof r.problem === "string" ? r.problem.trim().slice(0, 2000) : "" };
}

export async function makeFigure(brief: Brief, deps: Deps, signal: AbortSignal): Promise<Outcome> {
  const steps: Step[] = [], stop = (reason: string): Outcome => ({ ok: false, reason, steps }), query = `${brief.brief} ${brief.question}`;
  const call = async (name: Step["name"], who: Who, system: string, messages: Message[]) => {
    const started = Date.now(), step: Step = { name, model: deps.modelName(who), seconds: 0, cost: null }; steps.push(step);
    try { const r = await deps.ask(who, system, messages, signal); step.cost = r.cost; return r.text; } finally { step.seconds = (Date.now() - started) / 1000; }
  }, note = (text: string) => { steps.at(-1)!.note = text.slice(0, 600); };
  const review = async (png: Uint8Array | Uint8Array[], more: Parameters<typeof reviewRequest>[1]): Promise<string[]> => {
    const r = json(await call("review", "reviewer", REVIEWER, [{ role: "user", text: reviewRequest(brief, more), png }])), found = r.ok === true ? [] : texts(r.problems, 10, 500); if (r.ok !== true && !found.length) found.push("The reviewer rejected the figure without a reason."); note(found.join(" ") || "approved"); return found;
  };

  // An original: the one the tutor named, or a match in the learner's course files.
  let original = deps.original, design: Plan | undefined, before: Uint8Array | undefined;
  if (!original) {
    const found = await deps.sources(query).catch(() => []);
    if (found.length) try {
      deps.progress("looking"); const pick = json(await call("source", "drawer", PICKER, [{ role: "user", text: pickRequest(brief, found) }])).pick, c = typeof pick === "number" ? found[pick - 1] : undefined;
      if (c) { note(`${c.file}, page ${c.page}`); original = { ref: { file: c.file, path: c.path, page: c.page, caption: c.caption, kind: c.kind }, where: `from ${c.file}, page ${c.page}${c.caption ? `, with the caption "${c.caption}"` : ""}`, text: c.text, photo: c.kind === "photo", png: c.png, crop: c.png }; }
    } catch (error) { if (signal.aborted) throw error; /* Draw without it. */ }
  }
  if (original) try {
    deps.progress("reading"); const page = await original.png();
    if (original.photo) { deps.progress("reviewing"); if (!(await review(page, { more: `\n\nThis photograph comes from the learner's course files (${original.ref.file}, page ${original.ref.page}) and is used unchanged.` })).length) return { ok: true, picture: { png: page }, source: original.ref, photo: true, leftOut: [], steps }; original = undefined; }
    else {
      design = plan(json(await call("analyse", "analyst", ANALYST, [{ role: "user", text: analysisRequest(brief, original.where, EXAMPLES, original.text), png: page }])));
      if (!design) { note("no figure for this question on the page"); if (deps.original) return stop("The page you named has no figure for this question. Check the page number, or leave source out and describe the figure in the brief."); original = undefined; }
      else { note(`${design.keep.length} parts to keep, ${design.remove.length} to leave out`); before = design.box ? await original.crop(design.box).catch(() => page) : page; }
    }
  } catch (error) { if (signal.aborted || deps.original) throw error; original = undefined; design = undefined; before = undefined; }

  deps.progress("drawing");
  const used = deps.shelf(query), near = design?.examples.flatMap(id => EXAMPLES.filter(e => e.id === id)) ?? [], examples = [...new Set([...near, ...closest(EXAMPLES, query, 3)])].slice(0, used.length ? 2 : 3), [template] = shortlist(deps.templates, query, 1, 9);
  const talk: Message[] = [{ role: "user", text: drawRequest(brief, { moves: deps.moves, plan: design, examples, used, template, libraries: deps.libraries }), ...(before && deps.drawerSees ? { png: before } : {}) }];
  type Drawn = Omit<Extract<Outcome, { ok: true }>, "ok" | "steps"> & { layout: string[] };
  /** Ask until the code runs: three tries, because an error costs one quick call. */
  const draw = async (who: Who, name: Step["name"]): Promise<Drawn | string> => {
    let last = "", best: Drawn | undefined;
    for (let attempt = 0; attempt < 3; attempt++) {
      const text = await call(attempt ? "redraw" : name, who, DRAWER, talk); talk.push({ role: "assistant", text });
      const retry = (why: string[]) => { last = why.join(" "); note(last); talk.push({ role: "user", text: fixRequest(why) }); };
      if (deps.libraries.length && /^\s*(```json\s*)?\{/.test(text)) {
        try { const r = json(text), entry = deps.libraries.find(e => e.id === r.template); if (!entry) { retry(["There is no such library template. Write the code yourself."]); continue; } const wrong = problems(entry, r.values); if (wrong.length) { retry(wrong); continue; } return { entry, values: r.values, leftOut: [], layout: [], picture: await deps.library(entry, r.values, signal) }; } catch (error) { if (signal.aborted) throw error; retry([(error as Error).message]); continue; }
      }
      try {
        const { code, alt, leftOut } = reply(text), drawing = await deps.run(code, "", alt); signal.throwIfAborted();
        const drawn: Drawn = { made: { code, alt, drawing }, leftOut, layout: drawing.problems, source: original?.ref, picture: { svg: drawing.svg, png: deps.png(drawing.svg) } };
        if (!drawing.problems.length) return drawn; if (!best || drawing.problems.length < best.layout.length) best = drawn;
        if (attempt) return best; retry(drawing.problems);
      } catch (error) { if (signal.aborted) throw error; retry([(error as Error).message]); }
    }
    return best ?? `The drawing code did not work: ${last}`;
  };
  let rejected = "";
  for (const [who, name] of [["drawer", "draw"], ["drawer", "redraw"], ["reviewer", "correct"]] as const) {
    if (name !== "draw") deps.progress("fixing");
    const drawn = await draw(who, name); if (typeof drawn === "string") { note(drawn); rejected ||= drawn; continue; }
    deps.progress("reviewing"); const png = drawn.picture.png, found = await review(before ? [before, png] : png, { plan: design, leftOut: drawn.leftOut, layout: drawn.layout, facts: drawn.made?.drawing.notes }); if (!found.length) return { ok: true, ...drawn, problem: design?.problem || undefined, steps }; rejected = found.join(" ").slice(0, 600);
    talk.push({ role: "user", text: fixRequest(found) });
  }
  return stop(`The figure did not pass review: ${rejected}`);
}
