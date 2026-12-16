import type { NoteInfo } from "../contract.ts";
import type { Entry } from "./catalogue.ts";
export interface Brief { brief: string; question: string; hide?: string[] }
const want = (b: Brief) => `Figure wanted:\n${b.brief}\n\nThe question the learner will answer with it:\n${b.question}\n\nMust not be visible, because it gives the answer away:\n${b.hide?.length ? b.hide.map(h => `- ${h}`).join("\n") : "- the answer to the question"}`;
export const DRAWER = `You fill in figure templates for a tutor. Reply with one JSON object and nothing else:
{"template": "<id>", "values": {...}}
Pick the template that shows what the brief asks for, and fill in every required value from the brief. Keep the brief's exact numbers, names and units. Use options that hide answers when the brief says something must not be visible.
If a template from the short list does not fit but one from the full list does, reply {"template": "<id>"} and you will get its schema.
If nothing fits, reply {"template": null, "reason": "<short reason>"}. A figure that shows something else is worse than no figure.`;
export const schemas = (list: Entry[]) => list.map(e => `### ${e.id}: ${e.title}\n${e.use}\nJSON schema: ${JSON.stringify(e.schema)}\nExample values: ${JSON.stringify(e.example)}`).join("\n\n");
export const drawRequest = (b: Brief, short: Entry[], all: Entry[]) => `${want(b)}\n\n## Short list\n\n${schemas(short)}\n\n## Full list\n${all.filter(e => !short.includes(e)).map(e => `- ${e.id}: ${e.use}`).join("\n")}`;
export const fixRequest = (issues: string[]) => `The figure is not right yet:\n${issues.map(i => `- ${i}`).join("\n")}\nReply with the corrected JSON object only.`;
export const REVIEWER = `You check a figure before a learner sees it with a question. You see the request and the picture. Reply with one JSON object and nothing else:
{"ok": true} or {"ok": false, "problems": ["<what is wrong and what it should be>"]}
Reject it if a number, name, direction, shape or label contradicts the request or is wrong for the subject, if something needed to answer is missing, if it gives the answer away, or if text overlaps or is cut off so that it cannot be read. Do not reject for style, colours or extra polish.`;
export const reviewRequest = (b: Brief, more = "") => `${want(b)}${more}\n\nIs this figure right?`;
export const PICKER = `You choose a picture from a learner's own course files for a tutor. You see captions and nearby text, not the pictures. Reply with one JSON object and nothing else: {"pick": <number>} for the one entry that clearly shows what the brief asks for, or {"pick": null}. Choose null unless the text makes the match clear.`;
export const pickRequest = (b: Brief, items: { caption: string; text: string; file: string; page: number; kind: string }[]) => `${want(b)}\n\nPictures:\n${items.map((x, i) => `${i + 1}. [${x.kind}] ${x.file}, page ${x.page}. Caption: ${x.caption || "none"}. Text on the page: ${x.text.slice(0, 260)}`).join("\n")}`;

export const tutorInstructions = (notes: NoteInfo[]) => `## go figure! (questions with a figure)
When a question needs a diagram, graph or picture, the learner must see it together with the question. Figures from the visual tool only arrive after the open question is answered, so do not use visual for a figure that a question depends on. Instead:
1. Call go_figure_prepare with a precise brief, the question you plan to ask, and what the figure must not give away. It takes up to two minutes and the lesson waits. It prefers the learner's own course pictures, then its templates.
2. Look at the returned figure. Write the question and its answer from what the figure actually shows.
3. Ask with the go_figure_* question tool for multiple choice or a written answer, passing the figureId. Add the notes it should offer (see below).
If it returns no figure, ask a question that works without one. Do not describe a missing figure, and do not call go_figure_prepare again for the same figure.
Ask for a figure only when seeing it changes how the learner can answer. Keep using visual for figures that go with an explanation.
After a go_figure answer, say whether it is right and why. The learner can then replay and change the figure.

### Provided notes
Every go_figure question card has an "Open provided notes" arrow. Behind it is what the learner would be given for that problem, such as a formula sheet, a table of constants or the periodic table. Set \`notes\` to the IDs that fit the problem. Leave \`notes\` out to offer the learner's own sheets, or pass [] when the question tests recall. Do not offer a built-in note that states the answer.
A question that needs notes but no figure can use the same tools without a figureId.
Read a note with go_figure_notes before you rely on what is in it. A learner's sheet can also mark things as expected to be memorised. Those are not given in the exam, so the learner should practise them without the sheet.
${notes.some(n => n.own) ? `The learner's own sheets:\n${notes.filter(n => n.own).map(n => `- ${n.id}: ${n.title}`).join("\n")}\n` : ""}Built-in notes: ${notes.filter(n => !n.own).map(n => n.id).join(", ")}.`;
