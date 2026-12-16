import { parentPort } from "node:worker_threads";
import { crop, pages, scan, text, type Box } from "./pages.ts";
export type Job = { id: number; op: "scan"; file: string } | { id: number; op: "text"; file: string } | { id: number; op: "pages"; file: string } | { id: number; op: "crop"; file: string; page: number; box: Box | null; width: number; part?: Box };
parentPort!.on("message", (job: Job) => {
  try { parentPort!.postMessage({ id: job.id, value: job.op === "scan" ? scan(job.file) : job.op === "text" ? text(job.file) : job.op === "pages" ? pages(job.file) : crop(job.file, job.page, job.box, job.width, job.part) }); }
  catch (error) { parentPort!.postMessage({ id: job.id, error: (error as Error).message }); }
});
