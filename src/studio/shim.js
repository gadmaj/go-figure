// What manim-web expects to find when it loads. None of it reaches outside the engine.
(() => {
  if (typeof window !== "undefined" || typeof process !== "undefined") return; // Only inside the sealed engine.
  const g = globalThis, none = () => {}, zero = () => 0; let now = 0;
  g.self = g; g.performance = { now: () => (now += 0.01) }; g.console = { log: none, warn: none, error: none, info: none, debug: none, trace: none };
  g.setTimeout = g.setInterval = g.requestAnimationFrame = zero; g.clearTimeout = g.clearInterval = g.cancelAnimationFrame = none; g.queueMicrotask = f => { Promise.resolve().then(f); };
  g.navigator = { userAgent: "go-figure", platform: "", appVersion: "1", vendor: "", language: "en" };
  g.URL = class { constructor(u) { this.href = String(u); } }; g.TextEncoder = class { encode(s) { return new Uint8Array([...String(s)].map(c => c.charCodeAt(0))); } }; g.TextDecoder = class { decode() { return ""; } };
  g.AbortController = class { constructor() { this.signal = { aborted: false, addEventListener: none }; } abort() {} }; g.Event = g.CustomEvent = g.HTMLElement = class {}; g.EventTarget = class { addEventListener() {} removeEventListener() {} dispatchEvent() {} };
  g.window = { innerWidth: 960, innerHeight: 540, devicePixelRatio: 1, addEventListener: none, removeEventListener: none, setTimeout: zero, clearTimeout: none, requestAnimationFrame: zero, cancelAnimationFrame: none, performance: g.performance };
  let seed = 7; Math.random = () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
})();
