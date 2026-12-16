import { Worker } from "node:worker_threads";
/** A worker that starts when needed and starts again after a crash or a job that never ends. */
export class Thread<Job extends object> {
  private worker?: Worker; private next = 1; private waiting = new Map<number, { resolve(v: unknown): void; reject(e: Error): void; timer?: NodeJS.Timeout }>();
  constructor(private readonly file: string, private readonly what: string, private readonly limit?: number) {}
  private start(): Worker {
    const worker = new Worker(this.file, { env: {}, resourceLimits: { maxOldGenerationSizeMb: 768 } }); worker.unref();
    worker.on("message", (m: { id: number; value?: unknown; error?: string }) => { const w = this.waiting.get(m.id); this.waiting.delete(m.id); clearTimeout(w?.timer); if (m.error !== undefined) w?.reject(new Error(m.error)); else w?.resolve(m.value); });
    const fail = (error: Error) => { if (this.worker === worker) this.stop(error); }; worker.on("error", e => fail(e as Error)); worker.on("exit", () => fail(new Error(`The ${this.what} stopped.`))); return worker;
  }
  private stop(error: Error) { const w = this.worker; this.worker = undefined; for (const x of this.waiting.values()) { clearTimeout(x.timer); x.reject(error); } this.waiting.clear(); return w?.terminate(); }
  warm() { this.worker ??= this.start(); }
  send(job: Job): Promise<unknown> {
    this.warm(); const id = this.next++;
    return new Promise((resolve, reject) => { const timer = this.limit ? setTimeout(() => void this.stop(new Error(`The ${this.what} took too long.`)), this.limit) : undefined; timer?.unref(); this.waiting.set(id, { resolve, reject, timer }); this.worker!.postMessage({ ...job, id }); });
  }
  async dispose() { await this.stop(new Error("go figure! was turned off.")); }
}
