import type { PluginFrontendContext, PluginQuestionAnswerState, PluginQuestionEditorHandle, PluginQuestionRenderer } from "learnharness-plugin-api";
import { CHOICE, WRITTEN, type ChoiceAnswer, type ChoicePayload, type WrittenAnswer, type WrittenPayload } from "../contract.ts";
import { el } from "./dom.ts";
import { mountFigure } from "./figure.ts";
import { mountNotes } from "./notes.ts";
const LETTERS = "ABCDEF", UNSURE = "unsure";
/** Width that shows the figure at full size. */
const WIDTH = 760;
const card = (container: HTMLElement, ctx: PluginFrontendContext, question: string, { figureId, notes }: WrittenPayload, signal: AbortSignal, unlocked: boolean) => {
  const doc = container.ownerDocument, root = el(doc, "div", "gf-question"), text = el(doc, "div"), figure = el(doc, "div"), extra = el(doc, "div"); root.append(text, figure, extra); container.append(root);
  ctx.ui.mountMarkdown(text, { text: question }, { signal }); if (figureId) void mountFigure(figure, ctx, figureId, { signal, unlocked }); else figure.remove(); void mountNotes(extra, ctx, notes, signal); signal.addEventListener("abort", () => root.remove(), { once: true }); return root;
};
const read = <T,>(a: PluginQuestionAnswerState): T | undefined => a.status === "empty" ? undefined : a.value as T;

const choice = (ctx: PluginFrontendContext): PluginQuestionRenderer<ChoicePayload, ChoiceAnswer> => ({
  id: CHOICE, supportedContractVersions: [1],
  mountQuestion: (container, { input, signal }) => { card(container, ctx, input.question, input.payload, signal, false); },
  mountAnswerEditor(container, { input, active, answer, signal, onChange }): PluginQuestionEditorHandle {
    const doc = container.ownerDocument, root = el(doc, "div", "gf-answer"), list = el(doc, "div"), sure = el(doc, "div"); root.append(list, sure); container.append(root);
    type Draft = { key: string | null; confidence: ChoiceAnswer["confidence"] };
    const from = (a: PluginQuestionAnswerState): Draft => { const v = read<{ choice?: number | null; confidence?: ChoiceAnswer["confidence"] }>(a); return { key: v?.choice === undefined ? null : v.choice === null ? UNSURE : String(v.choice), confidence: v?.confidence ?? 50 }; };
    let draft = from(answer), on = active;
    const selected = () => draft.key === null ? [] : [draft.key];
    const publish = () => onChange(draft.key === null ? { status: "empty" } : { status: "ready", value: draft.key === UNSURE ? { choice: null, confidence: 0 } : { choice: Number(draft.key), confidence: draft.confidence } });
    const options = ctx.ui.mountOptionList(list, { label: "Answer options", mode: "single", disabled: !on, selected: selected(), options: [...input.payload.options.map((o, i) => ({ key: String(i), label: o, markdown: o, letter: LETTERS[i] })), { key: UNSURE, label: "I don't know" }], onChange(keys) { draft = { ...draft, key: keys[0] ?? null }; show(); publish(); } }, { signal });
    const confidence = ctx.ui.mountConfidencePicker(sure, { label: "How sure are you?", value: draft.confidence, disabled: !on, onChange(value) { draft = { ...draft, confidence: value }; show(); publish(); } }, { signal });
    const show = () => { options.update({ selected: selected(), disabled: !on }); confidence.update({ value: draft.confidence, disabled: !on }); sure.hidden = draft.key === null || draft.key === UNSURE; }; show();
    return { update(next) { draft = from(next.answer); on = next.active; show(); }, focus: () => options.focus(), getPreferredContentWidth: () => WIDTH, dispose() { options.dispose(); confidence.dispose(); root.remove(); } };
  },
  formatGradingBadge(grading) {
    const correct = "result" in grading && grading.result && typeof grading.result === "object" && !Array.isArray(grading.result) ? grading.result.correct : undefined;
    return correct === true ? { text: "Correct", color: "var(--lh-success)" } : correct === false ? { text: "Incorrect", color: "var(--lh-error)" } : correct === null ? { text: "Not sure" } : undefined;
  },
  mountAnswered(container, { input, answer, signal }) {
    const root = card(container, ctx, input.question, input.payload, signal, true), doc = container.ownerDocument, options = el(doc, "div"), p = input.payload; root.append(options);
    ctx.ui.mountAnsweredOptions(options, { label: "Your answer", options: [...p.options.map((o, i) => ({ key: String(i), label: o, markdown: o, letter: LETTERS[i], selected: answer.choice === i, correct: i === p.correctIndex ? true : answer.choice === i ? false : undefined })), ...(answer.choice === null ? [{ key: UNSURE, label: "I don't know", selected: true }] : [])] }, { signal });
    if (answer.choice !== null) { const sure = el(doc, "div"); root.append(sure); ctx.ui.mountConfidenceReadout(sure, { label: "Your confidence", value: answer.confidence }, { signal }); }
  },
});
const written = (ctx: PluginFrontendContext): PluginQuestionRenderer<WrittenPayload, WrittenAnswer> => ({
  id: WRITTEN, supportedContractVersions: [1],
  mountQuestion: (container, { input, signal }) => { card(container, ctx, input.question, input.payload, signal, false); },
  mountAnswerEditor(container, { active, answer, signal, onChange }): PluginQuestionEditorHandle {
    const root = el(container.ownerDocument, "div", "gf-answer"); container.append(root); let text = read<WrittenAnswer>(answer)?.text ?? "";
    const set = (value: string) => { text = value; field.update({ value }); onChange(value.trim() ? { status: "ready", value: { text: value } } : value ? { status: "unready", value: { text: value } } : { status: "empty" }); };
    const field = ctx.ui.mountTextarea(root, { label: "Your answer", placeholder: "Write your answer", rows: 4, value: text, disabled: !active, onChange: set }, { signal });
    return { update(next) { text = read<WrittenAnswer>(next.answer)?.text ?? ""; field.update({ value: text, disabled: !next.active }); }, focus: () => field.focus(), appendTranscript: spoken => set(text && !/\s$/.test(text) ? `${text} ${spoken}` : text + spoken), getPreferredContentWidth: () => WIDTH, dispose() { field.dispose(); root.remove(); } };
  },
  mountAnswered(container, { input, answer, signal }) { const root = card(container, ctx, input.question, input.payload, signal, true), text = el(container.ownerDocument, "div", "gf-written"); root.append(text); ctx.ui.mountMarkdown(text, { text: answer.text }, { signal }); },
});
export function registerQuestions(ctx: PluginFrontendContext) { ctx.registerQuestionRenderer(choice(ctx) as unknown as PluginQuestionRenderer); ctx.registerQuestionRenderer(written(ctx) as unknown as PluginQuestionRenderer); }
