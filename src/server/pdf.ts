import { Thread } from "./thread.ts";
import type { Box, ScanResult } from "../worker/pages.ts";
/** PDF work, off the app's own thread. */
export class Pdf {
  private readonly thread: Thread<{ op: string; file: string }>;
  constructor(file: string) { this.thread = new Thread(file, "PDF reader"); }
  scan(file: string) { return this.thread.send({ op: "scan", file }) as Promise<ScanResult>; }
  text(file: string) { return this.thread.send({ op: "text", file }) as Promise<{ pages: number; text: string }>; }
  pages(file: string) { return this.thread.send({ op: "pages", file }) as Promise<string[]>; }
  crop(file: string, page: number, box: Box | null, width = 1200, part?: Box) { return this.thread.send({ op: "crop", file, page, box, width, part } as never) as Promise<Uint8Array>; }
  dispose() { return this.thread.dispose(); }
}
