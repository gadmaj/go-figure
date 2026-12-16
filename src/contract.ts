import { Type, type Static } from "typebox";
export const CHOICE = "figure-choice", WRITTEN = "figure-written", PREPARE = "go_figure_prepare";
const closed = { additionalProperties: false } as const;
const figureId = Type.String({ pattern: "^fig-[a-z0-9]{8,20}$", description: `ID returned by ${PREPARE}` });
export const ChoicePayload = Type.Object({
  figureId,
  options: Type.Array(Type.String({ minLength: 1, maxLength: 400 }), { minItems: 2, maxItems: 6, description: "Answer options in Markdown. Do not add \"I don't know\": the card has it." }),
  correctIndex: Type.Integer({ minimum: 0, maximum: 5, description: "Zero-based index of the correct option. Not shown before answering." }),
}, closed);
export const WrittenPayload = Type.Object({ figureId }, closed);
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
  /** IDs of switched-on optional libraries. */
  libraries: string[];
  /** Folders of libraries the learner added. */
  customLibraries: string[];
  maxSeconds: number;
}
export const DEFAULTS: Settings = { setupDone: false, drawer: null, reviewer: null, folders: [], useSources: true, realImages: true, libraries: [], customLibraries: [], maxSeconds: 120 };

export interface SourceRef { file: string; path: string; page: number; caption: string; kind: "diagram" | "photo" }
export interface FigureRecord {
  version: 1; id: string; chatId: string; createdAt: string; section: string; brief: string;
  title: string; description: string; kind: "template" | "library" | "source";
  templateId?: string; libraryId?: string; values?: unknown; source?: SourceRef;
  /** Set once the question that uses this figure is answered. Playing and exploring unlock then. */
  answered: boolean; posed: boolean;
  steps: Step[]; seconds: number; cost: number | null;
}
export interface Step { name: "source" | "draw" | "redraw" | "correct" | "review"; model: string; seconds: number; cost: number | null; note?: string }
/** What the browser receives. `picture` is SVG markup made by go figure!, or a PNG data URL. */
export interface FigureView extends Omit<FigureRecord, "brief"> { picture: { svg: string } | { png: string } }
export interface Progress { toolCallId: string; chatId: string; stage: "looking" | "drawing" | "reviewing" | "fixing" | "done" | "skipped" | "none"; startedAt: number; note?: string; figureId?: string }
export interface LibraryInfo { id: string; name: string; description: string; builtin: boolean; enabled: boolean; available: boolean; status: string; templates: { id: string; title: string; use: string }[]; folder?: string; homepage?: string; error?: string }
export interface IndexStatus { running: boolean; files: number; done: number; figures: number; photos: number; errors: string[]; updatedAt: string | null }
