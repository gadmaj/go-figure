import { Type, type Static } from "typebox";
export const CHOICE = "figure-choice", WRITTEN = "figure-written", PREPARE = "go_figure_prepare";
const closed = { additionalProperties: false } as const;
const notes = Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 60 }), { maxItems: 8, description: "IDs of notes behind the card's \"Open provided notes\" arrow: what the learner would be given for this problem. Leave out to offer the learner's own provided sheets. Use [] when the question tests recall." }));
const figureId = Type.String({ pattern: "^fig-[a-z0-9]{8,20}$", description: `ID returned by ${PREPARE}. Always pass it when you prepared a figure.` });
export const ChoicePayload = Type.Object({
  figureId: Type.Optional(figureId),
  notes,
  options: Type.Array(Type.String({ minLength: 1, maxLength: 400 }), { minItems: 2, maxItems: 6, description: "Answer options in Markdown. Do not add \"I don't know\": the card has it." }),
  correctIndex: Type.Integer({ minimum: 0, maximum: 5, description: "Zero-based index of the correct option. Not shown before answering." }),
}, closed);
export const WrittenPayload = Type.Object({ figureId: Type.Optional(figureId), notes }, closed);
export const ChoiceAnswer = Type.Object({ choice: Type.Union([Type.Integer({ minimum: 0, maximum: 5 }), Type.Null()]), confidence: Type.Union([0, 30, 50, 70, 90, 100].map(v => Type.Literal(v))) }, closed);
export const WrittenAnswer = Type.Object({ text: Type.String({ minLength: 1, maxLength: 20000 }) }, closed);
export type ChoicePayload = Static<typeof ChoicePayload>;
export type WrittenPayload = Static<typeof WrittenPayload>;
export type ChoiceAnswer = { choice: number | null; confidence: 0 | 30 | 50 | 70 | 90 | 100 };
export type WrittenAnswer = Static<typeof WrittenAnswer>;

export interface ModelChoice { provider: string; id: string; thinkingLevel?: "off" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max" }
export interface Settings {
  setupDone: boolean;
  /** Null uses the app's Cheap and Vision models. */
  drawer: ModelChoice | null;
  reviewer: ModelChoice | null;
  /** Folders whose PDFs and pictures may be shown. */
  folders: string[];
  useSources: boolean;
  /** Whether photographs may be used, not only diagrams. */
  realImages: boolean;
  /** Experimental: play figures after their question is answered. */
  animations: boolean;
  /** IDs of switched-on optional libraries. */
  libraries: string[];
  /** Folders of libraries the learner added. */
  customLibraries: string[];
  /** Files the learner is given in exams, such as a formula sheet. */
  sheets: string[];
  maxSeconds: number;
}
export const DEFAULTS: Settings = { setupDone: false, drawer: null, reviewer: null, folders: [], useSources: true, realImages: true, animations: false, libraries: [], customLibraries: [], sheets: [], maxSeconds: 120 };

export interface Param { name: string; value: number | boolean; min?: number; max?: number; step?: number }
export interface SourceRef { file: string; path: string; page: number; caption: string; kind: "diagram" | "photo" }
export interface FigureRecord {
  version: 1; id: string; chatId: string; createdAt: string; section: string; brief: string;
  title: string; description: string; kind: "drawing" | "template" | "library" | "source";
  /** A drawing made for this question: its code and the values that the learner can change. */
  code?: string; params?: Param[]; animated?: boolean;
  templateId?: string; libraryId?: string; values?: unknown;
  /** Where the original is. A drawing with a source was redrawn from it. */
  source?: SourceRef;
  /** Set once the question that uses this figure is answered. Playing and exploring unlock then. */
  answered: boolean;
  steps: Step[]; seconds: number; cost: number | null;
}
export interface Step { name: "source" | "analyse" | "draw" | "redraw" | "correct" | "review"; model: string; seconds: number; cost: number | null; note?: string }
/** What the browser receives. `picture` is SVG markup made by go figure!, or a PNG data URL. */
export interface FigureView extends Omit<FigureRecord, "brief" | "code"> { /** Whether playing is switched on in settings. */ animations: boolean; picture: { svg: string } | { png: string } }
export interface Progress { toolCallId: string; chatId: string; stage: "looking" | "reading" | "drawing" | "reviewing" | "fixing" | "done" | "skipped" | "none"; startedAt: number; note?: string; figureId?: string }
export interface LibraryInfo { id: string; name: string; description: string; builtin: boolean; enabled: boolean; available: boolean; status: string; templates: { id: string; title: string; use: string }[]; folder?: string; homepage?: string; error?: string }
export interface IndexStatus { running: boolean; files: number; done: number; figures: number; photos: number; errors: string[]; updatedAt: string | null }
export interface NoteInfo { id: string; title: string; subject: string; own: boolean }
export interface NoteView extends NoteInfo { kind: "text" | "html" | "image" | "pdf"; text?: string; html?: string; png?: string; pages?: number; widget?: "periodic-table"; pictures?: { svg: string; title: string }[] }
