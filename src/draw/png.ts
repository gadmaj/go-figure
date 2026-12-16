import { initWasm, Resvg } from "@resvg/resvg-wasm";
let ready: Promise<void> | undefined;
/** The caller supplies the packaged WebAssembly bytes once. */
export function initPng(load: () => Uint8Array | Promise<Uint8Array>): Promise<void> {
  return ready ??= Promise.resolve(load()).then(bytes => initWasm(bytes)).catch(error => { ready = undefined; throw error; });
}
export function toPng(svg: string, width = 1280): Uint8Array {
  const image = new Resvg(svg, { fitTo: { mode: "width", value: width }, font: { loadSystemFonts: false } });
  try { return image.render().asPng(); } finally { image.free(); }
}
