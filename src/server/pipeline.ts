import type { Progress, Step } from "../contract.ts";
import { problems, shortlist, type Entry } from "./catalogue.ts";
import { DRAWER, PICKER, REVIEWER, drawRequest, fixRequest, pickRequest, reviewRequest, schemas, type Brief } from "./prompts.ts";
export interface Message { role: "user" | "assistant"; text: string; png?: Uint8Array }
export interface Reply { text: string; cost: number | null }
/** One model call. `who` picks the configured drawer or reviewer. */
export type Ask = (who: "drawer" | "reviewer", system: string, messages: Message[], signal: AbortSignal) => Promise<Reply>;
export interface Candidate { caption: string; text: string; file: string; path: string; page: number; kind: "diagram" | "photo"; png(): Promise<Uint8Array> }
export interface Deps {
  ask: Ask; modelName(who: "drawer" | "reviewer"): string; entries: Entry[];
  draw(entry: Entry, values: unknown, signal: AbortSignal): Promise<{ svg?: string; png: Uint8Array }>;
  sources(query: string): Promise<Candidate[]>;
  progress(stage: Progress["stage"], note?: string): void;
}
export type Outcome = { ok: true; picture: { svg?: string; png: Uint8Array }; entry?: Entry; values?: unknown; leftOut?: string[]; source?: Candidate; steps: Step[] } | { ok: false; reason: string; steps: Step[] };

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

export async function makeFigure(brief: Brief, deps: Deps, signal: AbortSignal): Promise<Outcome> {
  const steps: Step[] = [], stop = (reason: string): Outcome => ({ ok: false, reason, steps });
  const call = async (name: Step["name"], who: "drawer" | "reviewer", system: string, messages: Message[], note?: string) => {
    const started = Date.now(), step: Step = { name, model: deps.modelName(who), seconds: 0, cost: null, note }; steps.push(step);
    try { const reply = await deps.ask(who, system, messages, signal); step.cost = reply.cost; return reply.text; } finally { step.seconds = (Date.now() - started) / 1000; }
  };
  const review = async (png: Uint8Array, more?: string, leftOut?: string[]): Promise<string[]> => {
    const reply = json(await call("review", "reviewer", REVIEWER, [{ role: "user", text: reviewRequest(brief, more, leftOut), png }])), list = Array.isArray(reply.problems) ? reply.problems.filter(p => typeof p === "string") : [];
    const found = reply.ok === true ? [] : list.length ? list : ["The reviewer rejected the figure without a reason."]; steps.at(-1)!.note = found.join(" ") || "approved"; return found;
  };

  deps.progress("looking");
  const candidates = await deps.sources(`${brief.brief} ${brief.question}`);
  if (candidates.length) {
    try {
      const pick = json(await call("source", "drawer", PICKER, [{ role: "user", text: pickRequest(brief, candidates) }])).pick, chosen = typeof pick === "number" ? candidates[pick - 1] : undefined;
      if (chosen) { const png = await chosen.png(); deps.progress("reviewing"); if (!(await review(png, `\n\nThis picture comes from the learner's course files (${chosen.file}, page ${chosen.page}) and is used unchanged.`)).length) return { ok: true, picture: { png }, source: chosen, steps }; }
    } catch (error) { if (signal.aborted) throw error; /* fall back to a template */ }
  }

  deps.progress("drawing");
  const short = shortlist(deps.entries, `${brief.brief} ${brief.question}`), talk: Message[] = [{ role: "user", text: drawRequest(brief, short, deps.entries) }];
  type Drawn = { entry: Entry; values: unknown; leftOut: string[]; picture: { svg?: string; png: Uint8Array } };
  /** Ask until the values can be drawn: three tries, because bad values cost one cheap call. */
  const draw = async (who: "drawer" | "reviewer", name: Step["name"]): Promise<Drawn | string> => {
    let last = "";
    for (let attempt = 0; attempt < 3; attempt++) {
      const text = await call(name, who, DRAWER, talk); talk.push({ role: "assistant", text });
      let reply: Record<string, unknown>; try { reply = json(text); } catch (error) { last = (error as Error).message; talk.push({ role: "user", text: fixRequest([last]) }); continue; }
      if (reply.template === null) return `No template fits: ${typeof reply.reason === "string" ? reply.reason.slice(0, 300) : "no reason given"}`;
      const entry = deps.entries.find(e => e.id === reply.template);
      if (!entry) { last = `There is no template called ${JSON.stringify(reply.template)}.`; talk.push({ role: "user", text: fixRequest([last]) }); continue; }
      if (reply.values === undefined) { last = "The values were missing."; talk.push({ role: "user", text: `${schemas([entry])}\n\nReply with the JSON object including values.` }); continue; }
      const wrong = problems(entry, reply.values); if (wrong.length) { last = wrong.join(" "); steps.at(-1)!.note = last; talk.push({ role: "user", text: fixRequest(wrong) }); continue; }
      const leftOut = Array.isArray(reply.left_out) ? reply.left_out.filter(x => typeof x === "string").slice(0, 8).map(x => x.slice(0, 200)) : [];
      try { return { entry, values: reply.values, leftOut, picture: await deps.draw(entry, reply.values, signal) }; } catch (error) { if (signal.aborted) throw error; last = (error as Error).message; steps.at(-1)!.note = last; talk.push({ role: "user", text: fixRequest([last]) }); }
    }
    return `The template could not be filled in: ${last}`;
  };
  let rejected = "";
  for (const [who, name] of [["drawer", "draw"], ["drawer", "redraw"], ["reviewer", "correct"]] as const) {
    if (name !== "draw") deps.progress("fixing");
    const drawn = await draw(who, name); if (typeof drawn === "string") { steps.at(-1)!.note = drawn; if (name !== "redraw" && (who === "reviewer" || drawn.startsWith("No template fits"))) return stop(rejected ? `The figure did not pass review: ${rejected}` : drawn); continue; }
    deps.progress("reviewing"); const found = await review(drawn.picture.png, undefined, drawn.leftOut); if (!found.length) return { ok: true, ...drawn, steps }; rejected = found.join(" ").slice(0, 600);
    talk.push({ role: "user", text: fixRequest(found) });
  }
  return stop(`The figure did not pass review: ${rejected}`);
}
