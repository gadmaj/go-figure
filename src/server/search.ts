const STOP = new Set("the a an and or of to in on for with by is are be as at from that this it its show shows showing figure diagram picture image draw where which how what their each into between learner question using use".split(" "));
export const tokens = (text: string) => (text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").match(/[\p{L}\p{N}]+/gu) ?? []).filter(w => w.length > 1 && !STOP.has(w)).map(w => w.length > 4 ? w.replace(/(ing|ies|es|s|ed)$/, "") : w);
/** BM25 ranking. Returns indexes into `documents`, best first, with scores. */
export function rank(query: string, documents: readonly string[][]): { index: number; score: number }[] {
  const q = [...new Set(tokens(query))], N = documents.length || 1, average = documents.reduce((s, d) => s + d.length, 0) / N || 1;
  const frequency = new Map(q.map(w => [w, documents.reduce((n, d) => n + (d.includes(w) ? 1 : 0), 0)]));
  return documents.map((d, index) => { let score = 0; for (const w of q) { const f = d.reduce((n, x) => n + (x === w ? 1 : 0), 0); if (f) { const n = frequency.get(w)!; score += Math.log(1 + (N - n + 0.5) / (n + 0.5)) * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * d.length / average)); } } return { index, score }; }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);
}
