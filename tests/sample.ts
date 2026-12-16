type S = { type?: string; enum?: unknown[]; const?: unknown; anyOf?: S[]; properties?: Record<string, S>; required?: string[]; items?: S; minItems?: number; maxItems?: number; minimum?: number; maximum?: number; minLength?: number; maxLength?: number; pattern?: string };
/** Repeatable random numbers, so a failure can be reproduced. */
export function seeded(text: string): () => number { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const WORDS = ["m", "2m", "A", "block", "50% off", "x_1", "a&b", "#3", "$5", "{v}", "\\alpha", "café", "a^2"];
/** Random values that satisfy a template's schema. */
export function sample(s: S, r: () => number): unknown {
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]!, between = (a = 0, b = a + 5) => a + r() * (b - a);
  if ("const" in s) return s.const;
  if (s.enum) return pick(s.enum);
  if (s.anyOf) return sample(pick(s.anyOf), r);
  if (s.type === "object") return Object.fromEntries(Object.entries(s.properties ?? {}).filter(([k]) => s.required?.includes(k) || r() < 0.5).map(([k, v]) => [k, sample(v, r)]));
  if (s.type === "array") return Array.from({ length: Math.round(between(s.minItems ?? 0, s.maxItems ?? 4)) }, () => sample(s.items!, r));
  if (s.type === "boolean") return r() < 0.5;
  if (s.type === "integer") return Math.round(between(s.minimum, s.maximum));
  if (s.type === "number") return Math.round(between(s.minimum, s.maximum) * 100) / 100;
  if (s.pattern) return Array.from({ length: Math.max(1, Math.round(between(1, s.maxLength ?? 3))) }, () => pick([..."ABCxyz129"])).join("");
  return pick(WORDS.filter(w => w.length <= (s.maxLength ?? 99)));
}
/** Keep most of a working example and change a few of its parts. */
export function mutate(s: S, example: unknown, r: () => number): unknown {
  if (s.type === "object" && example && typeof example === "object") return Object.fromEntries(Object.entries(example).map(([k, v]) => [k, r() < 0.6 ? v : mutate(s.properties![k]!, v, r)]));
  if (s.type === "array" && Array.isArray(example)) return example.map(v => r() < 0.6 ? v : mutate(s.items!, v, r));
  return s.pattern && r() < 0.8 ? example : sample(s, r);
}
