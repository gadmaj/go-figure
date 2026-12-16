/** Create an element. Text is always inserted as text, never as markup. */
export function el<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, className = "", text?: string): HTMLElementTagNameMap[K] { const e = doc.createElement(tag); if (className) e.className = className; if (text !== undefined) e.textContent = text; return e; }
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
export const message = (error: unknown) => error instanceof Error ? error.message : String(error);
export const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4v16h16"/><path d="M7 16C9 4 12 8 13 11s4 5 7-5"/></svg>';
