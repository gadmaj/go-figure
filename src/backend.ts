import fs from "node:fs";
import path from "node:path";
import { Type } from "typebox";
import type { PluginBackendContext } from "learnharness-plugin-api";
import { CHOICE, ChoiceAnswer, ChoicePayload, DEFAULTS, PREPARE, WRITTEN, WrittenAnswer, WrittenPayload, type ChoiceAnswer as Choice, type FigureRecord, type ModelChoice, type Progress, type Settings, type Step } from "./contract.ts";
import { initPng, toPng } from "./draw/png.ts";
import { findTemplate } from "./templates/index.ts";
import { renderSvg } from "./templates/types.ts";
import { facts } from "./templates/facts.ts";
import { builtin } from "./server/catalogue.ts";
import { Libraries, draw as drawLibrary, entries as libraryEntries, loadLibrary } from "./server/libraries.ts";
import { Notes, checkSheet } from "./server/notes.ts";
import { Pdf } from "./server/pdf.ts";
import { makeFigure, type Ask } from "./server/pipeline.ts";
import { tutorInstructions } from "./server/prompts.ts";
import { Sources } from "./server/sources.ts";
import { Store } from "./server/store.ts";

type Level = NonNullable<ModelChoice["thinkingLevel"]>;
const LEVELS: Level[] = ["off", "minimal", "low", "medium", "high", "xhigh", "max"];
/** The closest level the model has, going down first. */
export function nearest(wanted: Level, supported: readonly string[]): Level | undefined {
  if (!supported.length) return undefined; const at = LEVELS.indexOf(wanted);
  return [...LEVELS.slice(0, at + 1).reverse(), ...LEVELS.slice(at + 1)].find(l => supported.includes(l));
}
const object = (value: unknown): Record<string, unknown> => { if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected an object."); return value as Record<string, unknown>; };
const string = (value: unknown, name: string): string => { if (typeof value !== "string" || !value) throw new Error(`${name} is required.`); return value; };
function folderList(value: unknown, name: string): string[] {
  if (!Array.isArray(value) || value.length > 40 || value.some(v => typeof v !== "string")) throw new Error(`${name} must be a list of folders.`);
  return [...new Set((value as string[]).map(v => v.trim()).filter(Boolean).map(v => { const full = path.resolve(v.replace(/^~(?=$|[\\/])/, process.env.HOME ?? process.env.USERPROFILE ?? "~")); if (!path.isAbsolute(v) && !v.startsWith("~")) throw new Error(`Use the full path of the folder: ${v}`); if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) throw new Error(`Folder not found: ${v}`); return full; }))];
}
function fileList(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 20 || value.some(v => typeof v !== "string")) throw new Error("Provided notes must be a list of files.");
  return [...new Set((value as string[]).map(v => v.trim()).filter(Boolean).map(v => { if (!path.isAbsolute(v) && !v.startsWith("~")) throw new Error(`Use the full path of the file: ${v}`); const full = path.resolve(v.replace(/^~(?=$|[\\/])/, process.env.HOME ?? process.env.USERPROFILE ?? "~")); if (!fs.existsSync(full) || !fs.statSync(full).isFile()) throw new Error(`File not found: ${v}`); checkSheet(full); return full; }))];
}
const model = (value: unknown): ModelChoice | null => { if (value === null) return null; const v = object(value), level = v.thinkingLevel; if (level !== undefined && !LEVELS.includes(level as Level)) throw new Error("Unknown thinking level."); return { provider: string(v.provider, "provider"), id: string(v.id, "id"), ...(level ? { thinkingLevel: level as Level } : {}) }; };
/** Apply a change from the settings page, checking every field. */
export function applySettings(old: Settings, change: unknown): Settings {
  const c = object(change), next = { ...old };
  for (const [k, v] of Object.entries(c)) {
    if (k === "drawer" || k === "reviewer") next[k] = model(v);
    else if (k === "setupDone" || k === "useSources" || k === "realImages" || k === "animations") { if (typeof v !== "boolean") throw new Error(`${k} must be on or off.`); next[k] = v; }
    else if (k === "folders" || k === "customLibraries") next[k] = folderList(v, k);
    else if (k === "sheets") next.sheets = fileList(v);
    else if (k === "libraries") { if (!Array.isArray(v) || v.some(x => typeof x !== "string")) throw new Error("libraries must be a list."); next.libraries = [...new Set(v as string[])]; }
    else if (k === "maxSeconds") { if (typeof v !== "number" || !(v >= 20 && v <= 600)) throw new Error("The time limit must be between 20 and 600 seconds."); next.maxSeconds = Math.round(v); }
    else throw new Error(`Unknown setting: ${k}`);
  }
  return next;
}

export function activate(ctx: PluginBackendContext): void {
  const store = new Store(ctx.dataDirectory), pdf = new Pdf(path.join(ctx.directory, "worker.mjs")), libraries = new Libraries(path.join(ctx.directory, "libraries"));
  const sources = new Sources(path.join(ctx.dataDirectory, "sources.json"), pdf, status => ctx.events.emit("index", status));
  const png = () => initPng(() => fs.readFileSync(path.join(ctx.directory, "assets", "resvg.wasm")));
  const notes = new Notes(() => store.settings().sheets, pdf);
  const progress = new Map<string, Progress>(), running = new Map<string, AbortController>();
  ctx.cleanup(() => { sources.stop(); for (const r of running.values()) r.abort(); return pdf.dispose(); });

  const models = async () => {
    const catalog = await ctx.inference.catalog(), settings = store.settings();
    const pick = (chosen: ModelChoice | null, slot: "cheap" | "vision", level: Level) => {
      const spec = chosen ?? catalog.slots[slot]?.model; if (!spec) throw new Error(`No model is set for ${slot === "cheap" ? "drawing. Choose the Cheap model in Settings, Models" : "checking. Choose the Vision model in Settings, Models"}, or pick one in go figure! settings.`);
      const entry = catalog.models.find(m => m.provider === spec.provider && m.id === spec.id);
      return { provider: spec.provider, id: spec.id, thinkingLevel: nearest(chosen?.thinkingLevel ?? level, entry?.supportedLevels ?? []), vision: entry?.input.includes("image") ?? false, name: entry?.name ?? spec.id };
    };
    const drawer = pick(settings.drawer, "cheap", "low"), reviewer = pick(settings.reviewer, "vision", "medium");
    if (!reviewer.vision) throw new Error(`${reviewer.name} cannot look at pictures, so it cannot check figures. Pick another checking model.`);
    return { drawer, reviewer };
  };
  const ask = (chosen: Awaited<ReturnType<typeof models>>): Ask => async (who, systemPrompt, messages, signal) => {
    const { provider, id, thinkingLevel } = chosen[who], timestamp = Date.now();
    const reply = await ctx.inference.complete({ model: { provider, id, thinkingLevel }, purpose: "user", signal, context: { systemPrompt, messages: messages.map(m => m.role === "user"
      ? { role: "user" as const, timestamp, content: [{ type: "text" as const, text: m.text }, ...(m.png ? [{ type: "image" as const, mimeType: "image/png", data: Buffer.from(m.png).toString("base64") }] : [])] }
      // Earlier replies go back as quoted text, so no provider-specific history is needed.
      : { role: "user" as const, timestamp, content: [{ type: "text" as const, text: `Your earlier reply was:\n${m.text}` }] }) } });
    if (reply.stopReason === "error" || reply.stopReason === "aborted") throw new Error(reply.errorMessage || "The model call failed.");
    return { text: reply.content.flatMap(c => c.type === "text" ? [c.text] : []).join(""), cost: reply.usage.cost.total || null };
  };

  const parameters = Type.Object({
    brief: Type.String({ minLength: 10, maxLength: 4000, description: "What the figure shows: every object, number, unit, name and axis it needs." }),
    question: Type.String({ minLength: 3, maxLength: 2000, description: "The question you plan to ask with it." }),
    hide: Type.Optional(Type.String({ maxLength: 1500, description: "What must not be visible because it gives away the answer, as one plain sentence." })),
    section: Type.String({ minLength: 1, maxLength: 160, description: "Title of the current plan section. Figures are grouped by it." }),
  }, { additionalProperties: false });
  ctx.registerTools({ agents: ["teacher", "prober"], create: ({ chatId }) => [{
    name: PREPARE, label: "Prepare a figure", parameters, executionMode: "sequential" as const,
    description: "Make and check a figure before asking a question that needs one. Waits until the figure is ready, then returns it with a figureId for the go_figure question tools.",
    async execute(toolCallId: string, input: { brief: string; question: string; hide?: string; section: string }, signal?: AbortSignal) {
      const startedAt = Date.now(), settings = store.settings(), control = new AbortController(), limit = AbortSignal.timeout(settings.maxSeconds * 1000), both = AbortSignal.any([control.signal, limit, ctx.signal, ...(signal ? [signal] : [])]);
      const report = (stage: Progress["stage"], more: Partial<Progress> = {}) => { const p: Progress = { toolCallId, chatId, stage, startedAt, ...more }; progress.set(toolCallId, p); ctx.events.emit("progress", p); };
      const without = (stage: "skipped" | "none", why: string, steps: Step[] = []) => { report(stage, { note: why }); return { content: [{ type: "text" as const, text: `No figure: ${why} ${stage === "skipped" ? "Ask" : "Ask for a simpler figure once, or ask"} a question that works without a figure, and do not mention a missing one.` }], details: { stage, note: why, steps, seconds: (Date.now() - startedAt) / 1000 } }; };
      running.set(toolCallId, control); report("looking");
      try {
        await png(); const chosen = await models(), enabled = libraries.enabled(settings.customLibraries, settings.libraries);
        const result = await makeFigure(input, {
          ask: ask(chosen), modelName: who => chosen[who].name, entries: [...builtin, ...libraryEntries(enabled)],
          async draw(entry, values, s) {
            if (entry.template) { const svg = renderSvg(entry.template, values); return { svg, png: toPng(svg) }; }
            const library = enabled.find(l => l.manifest.id === entry.libraryId)!; return drawLibrary(library, entry.id.slice(entry.libraryId!.length + 1), values, s, file => pdf.crop(file, 1, null));
          },
          sources: query => settings.useSources ? sources.find(query, settings.realImages) : Promise.resolve([]),
          progress: stage => report(stage),
        }, both);
        if (!result.ok) return without("none", result.reason, result.steps);
        const { entry, source, steps, picture, leftOut = [] } = result, costs = steps.map(s => s.cost), record: FigureRecord = {
          version: 1, id: Store.newId(), chatId, createdAt: new Date().toISOString(), section: input.section, brief: input.brief, answered: false, steps, seconds: (Date.now() - startedAt) / 1000, cost: costs.every(c => c !== null) ? costs.reduce((a, b) => a! + b!, 0) : null,
          ...(source ? { kind: "source", title: source.caption || source.file, description: source.caption || `Picture from ${source.file}, page ${source.page}.`, source: { file: source.file, path: source.path, page: source.page, caption: source.caption, kind: source.kind } }
            : { kind: entry!.template ? "template" : "library", title: entry!.title, description: entry!.template ? entry!.template.describe(result.values as never) : entry!.title, templateId: entry!.id, libraryId: entry!.libraryId, values: result.values }),
        };
        store.save(record, picture); report("done", { figureId: record.id });
        const known = entry?.template ? facts(entry.id, result.values) : "", origin = source ? `Unchanged picture from the learner's file ${source.file}, page ${source.page}. Name this source in your question.` : `Template ${entry!.id} with values ${JSON.stringify(result.values)}.${known ? `\nComputed from these values, for you only: ${known}.` : ""}${leftOut.length ? `\nNot drawn, so say it in the question if the learner needs it: ${leftOut.join("; ")}.` : ""}`;
        return { content: [{ type: "text" as const, text: `figureId: ${record.id}\n${origin}\nThe learner will see this picture with your question. Base the question and its answer on what it shows.` }, { type: "image" as const, data: Buffer.from(picture.png).toString("base64"), mimeType: "image/png" }], details: { stage: "done", figureId: record.id, seconds: record.seconds } };
      } catch (error) {
        if (ctx.signal.aborted || signal?.aborted) { report("none", { note: "Stopped." }); throw error; }
        if (control.signal.aborted) return without("skipped", "The learner skipped it.");
        if (limit.aborted) return without("none", `It took longer than ${settings.maxSeconds} seconds.`);
        return without("none", (error as Error).message);
      } finally { running.delete(toolCallId); if (progress.size > 200) progress.delete(progress.keys().next().value!); }
    },
  }] });
  ctx.registerTools({ agents: ["teacher", "prober"], create: () => [{
    name: "go_figure_notes", label: "Read provided notes", description: "List the notes a go_figure question can offer, or read one by its id.", executionMode: "parallel" as const,
    parameters: Type.Object({ id: Type.Optional(Type.String({ maxLength: 60, description: "Leave out to list all notes." })) }, { additionalProperties: false }),
    async execute(_call: string, { id }: { id?: string }) { return { content: [{ type: "text" as const, text: id ? await notes.text(id) : notes.all().map(n => `${n.id}: ${n.title}${n.own ? " (the learner's own sheet)" : ""}`).join("\n") }], details: {} }; },
  }] });
  let instructions: (() => void) | undefined;
  const instruct = () => { instructions?.(); instructions = ctx.registerInstructions({ agents: ["teacher", "prober"], text: tutorInstructions(notes.all()) }); }; instruct();

  const answered = (id?: string) => { if (!id) return; store.mark(id, { answered: true }); ctx.events.emit("figures"); };
  const figureProblems = (chatId: string, id: string) => { const f = store.get(id); return !f || f.chatId !== chatId ? [`There is no figure ${id} in this session. Call ${PREPARE} first.`] : f.answered ? ["This figure was already used in an answered question, and the learner can now see it played. Prepare a new one."] : []; };
  /** A figure made minutes ago that no question has used: the tutor most likely forgot to attach it. */
  const waiting = (chatId: string) => store.list().find(f => f.chatId === chatId && !f.answered && Date.now() - Date.parse(f.createdAt) < 5 * 60000);
  const payloadProblems = (chatId: string, p: { figureId?: string; notes?: string[] }) => [...(!p.figureId && waiting(chatId) ? [`You prepared ${waiting(chatId)!.id} for the learner. Add "figureId": "${waiting(chatId)!.id}" to the payload.`] : p.figureId ? figureProblems(chatId, p.figureId) : notes.offered(p.notes).length ? [] : ["Give a figureId, or notes for the learner to open. Without either, use the normal question tools."]), ...notes.problems(p.notes)];
  ctx.registerQuestionType({
    id: CHOICE, label: "Question with a figure", contractVersion: 1, showThinking: true, questionSchema: ChoicePayload, answerSchema: ChoiceAnswer,
    probe: { toolName: "go_figure_choice_probe", description: "Ask a multiple-choice placement question with a prepared figure, provided notes or both in the same card." },
    teach: { toolName: "go_figure_choice_question", description: "Ask a multiple-choice predict or check question with a prepared figure, provided notes or both in the same card." },
    validateQuestion: ({ chatId, input: { payload: p } }) => [...payloadProblems(chatId, p), ...(p.correctIndex >= p.options.length ? ["correctIndex is outside the options."] : []), ...(new Set(p.options.map(o => o.trim())).size < p.options.length ? ["Two options are the same."] : [])],
    validateAnswer: ({ input: { payload: p }, answer }) => answer.choice !== null && answer.choice >= p.options.length ? ["That option does not exist."] : [],
    gradeAnswer: ({ input: { payload: p }, answer }) => { answered(p.figureId); const a = answer as Choice; return { correct: a.choice === null ? null : a.choice === p.correctIndex, chosen: a.choice === null ? "I don't know" : p.options[a.choice]!, correctOption: p.options[p.correctIndex]! }; },
  });
  ctx.registerQuestionType({
    id: WRITTEN, label: "Question with a figure", contractVersion: 1, showThinking: false, questionSchema: WrittenPayload, answerSchema: WrittenAnswer,
    probe: { toolName: "go_figure_written_probe", description: "Ask a written placement question with a prepared figure, provided notes or both in the same card. You grade the answer." },
    teach: { toolName: "go_figure_written_question", description: "Ask a written predict or check question with a prepared figure, provided notes or both in the same card. You grade the answer." },
    validateQuestion: ({ chatId, input: { payload: p } }) => payloadProblems(chatId, p),
    validateAnswer: ({ answer }) => answer.text.trim() ? [] : ["Write an answer first."],
    gradeAnswer: ({ input: { payload: p } }) => { answered(p.figureId); return { gradedBy: "tutor" }; },
  });

  ctx.handle("settings", async () => { const settings = store.settings(); let drawer = "", reviewer = "", problem = ""; try { const m = await models(); drawer = m.drawer.name; reviewer = m.reviewer.name; } catch (error) { problem = (error as Error).message; } return { settings, defaults: DEFAULTS, models: { drawer, reviewer, problem } }; });
  ctx.handle("settings.save", input => {
    const old = store.settings(), next = store.saveSettings(applySettings(old, input));
    if (next.folders.join("\n") !== old.folders.join("\n")) void sources.update(next.folders).catch(() => {}); if (next.sheets.join("\n") !== old.sheets.join("\n")) instruct(); ctx.events.emit("settings", next); return next;
  });
  ctx.handle("libraries", () => { const s = store.settings(); return libraries.info(s.customLibraries, s.libraries); });
  ctx.handle("libraries.add", input => { const [folder] = folderList([object(input).folder], "folder"), s = store.settings(); if (!folder) throw new Error("Choose a folder."); const l = loadLibrary(folder, false); if (libraries.load(s.customLibraries).some(x => x.library?.manifest.id === l.manifest.id)) throw new Error(`A library with the id ${l.manifest.id} is already there.`); ctx.events.emit("settings", store.saveSettings({ ...s, customLibraries: [...new Set([...s.customLibraries, folder])] })); return { id: l.manifest.id }; });
  ctx.handle("libraries.remove", input => { const folder = string(object(input).folder, "folder"), s = store.settings(); ctx.events.emit("settings", store.saveSettings({ ...s, customLibraries: s.customLibraries.filter(f => f !== folder) })); return null; });
  ctx.handle("notes", input => { const ids = object(input ?? {}).ids; return ids === "all" ? notes.all() : notes.offered(Array.isArray(ids) ? ids.map(String) : undefined); });
  ctx.handle("note", input => notes.view(string(object(input).id, "id")));
  ctx.handle("note.page", input => { const { id, page } = object(input); if (!Number.isInteger(page) || (page as number) < 1) throw new Error("Unknown page."); return notes.page(string(id, "id"), page as number); });
  ctx.handle("index", () => sources.read());
  ctx.handle("index.update", () => { void sources.update(store.settings().folders).catch(() => {}); return sources.read(); });
  ctx.handle("figure", input => store.view(string(object(input).id, "id")));
  ctx.handle("figures", input => { const chatId = object(input ?? {}).chatId; return store.list().filter(f => chatId === undefined || f.chatId === chatId).map(({ brief: _, ...f }) => ({ ...f, animated: !!(f.templateId && findTemplate(f.templateId)?.seconds) })); });
  ctx.handle("figure.delete", input => { store.remove(string(object(input).id, "id")); ctx.events.emit("figures"); return null; });
  ctx.handle("progress", input => progress.get(string(object(input).toolCallId, "toolCallId")) ?? null);
  ctx.handle("skip", input => { running.get(string(object(input).toolCallId, "toolCallId"))?.abort(); return null; });

  const { folders, useSources } = store.settings(); if (useSources && folders.length) void sources.update(folders).catch(() => {});
}
