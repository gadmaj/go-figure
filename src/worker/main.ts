import { parentPort } from "node:worker_threads";
import { crop, scan, text, type Box } from "./pages.ts";
export type Job = { id: number; op: "scan"; file: string } | { id: number; op: "text"; file: string } | { id: number; op: "crop"; file: string; page: number; box: Box | null; width: number };
parentPort!.on("message", (job: Job) => {
  try { parentPort!.postMessage({ id: job.id, value: job.op === "scan" ? scan(job.file) : job.op === "text" ? text(job.file) : crop(job.file, job.page, job.box, job.width) }); }
  catch (error) { parentPort!.postMessage({ id: job.id, error: (error as Error).message }); }
});
