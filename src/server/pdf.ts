import { Worker } from "node:worker_threads";
import type { Box, ScanResult } from "../worker/pages.ts";
import type { Job } from "../worker/main.ts";
/** One thread for PDF work. It starts when needed and restarts if a file crashes it. */
export class Pdf {
  private worker?: Worker; private next = 1; private waiting = new Map<number, { resolve(v: unknown): void; reject(e: Error): void }>();
  constructor(private readonly file: string) {}
  private send(job: { op: "scan" | "text"; file: string } | { op: "crop"; file: string; page: number; box: Box | null; width: number }): Promise<unknown> {
    if (!this.worker) {
      const worker = new Worker(this.file); this.worker = worker; worker.unref();
      worker.on("message", (m: { id: number; value?: unknown; error?: string }) => { const w = this.waiting.get(m.id); this.waiting.delete(m.id); if (m.error !== undefined) w?.reject(new Error(m.error)); else w?.resolve(m.value); });
      const fail = (error: Error) => { if (this.worker === worker) { this.worker = undefined; for (const w of this.waiting.values()) w.reject(error); this.waiting.clear(); } };
      worker.on("error", error => fail(error as Error)); worker.on("exit", () => fail(new Error("The PDF reader stopped.")));
    }
    const id = this.next++; return new Promise((resolve, reject) => { this.waiting.set(id, { resolve, reject }); this.worker!.postMessage({ ...job, id } as Job); });
  }
  scan(file: string) { return this.send({ op: "scan", file }) as Promise<ScanResult>; }
  text(file: string) { return this.send({ op: "text", file }) as Promise<{ pages: number; text: string }>; }
  crop(file: string, page: number, box: Box | null, width = 1200) { return this.send({ op: "crop", file, page, box, width }) as Promise<Uint8Array>; }
  async dispose() { const w = this.worker; this.worker = undefined; for (const x of this.waiting.values()) x.reject(new Error("go figure! was turned off.")); this.waiting.clear(); await w?.terminate(); }
}
