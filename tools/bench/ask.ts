// Model calls for the benchmark. "anthropic/<model>" uses ANTHROPIC_API_KEY. "opencode:<provider>/<model>" uses the
// opencode command and whatever it is signed in to; its agent has no tools, so the prompt is all it sees.
import { spawn } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { completeSimple, getModel } from "@earendil-works/pi-ai/compat";
import type { Message, Reply } from "../../src/server/pipeline.ts";
export interface Caller { name: string; sees: boolean; spent: number; tokens: { input: number; output: number; calls: number }; call(system: string, messages: Message[], level: string, signal: AbortSignal): Promise<Reply> }
const pictures = (m: Message) => !m.png ? [] : Array.isArray(m.png) ? m.png : [m.png], said = (m: Message) => m.role === "user" ? m.text : `Your earlier reply was:\n${m.text}`;
function anthropic(name: string): Caller {
  const [provider, id] = name.split("/") as [string, string], m = getModel(provider as never, id as never) as Parameters<typeof completeSimple>[0] | undefined; if (!m) throw new Error(`Unknown model ${name}.`);
  const c: Caller = { name: id, sees: true, spent: 0, tokens: { input: 0, output: 0, calls: 0 }, async call(systemPrompt, messages, level, signal) {
    const r = await completeSimple(m, { systemPrompt, messages: messages.map(x => ({ role: "user" as const, timestamp: Date.now(), content: [{ type: "text" as const, text: said(x) }, ...pictures(x).map(p => ({ type: "image" as const, mimeType: "image/png", data: Buffer.from(p).toString("base64") }))] })) }, { reasoning: level === "off" ? undefined : level as never, signal });
    if (r.stopReason === "error" || r.stopReason === "aborted") throw new Error(r.errorMessage ?? "The call failed."); c.spent += r.usage.cost.total; c.tokens.input += r.usage.input + r.usage.cacheRead + r.usage.cacheWrite; c.tokens.output += r.usage.output; c.tokens.calls++; return { text: r.content.flatMap(b => b.type === "text" ? [b.text] : []).join(""), cost: r.usage.cost.total };
  } }; return c;
}
let folder: string | undefined;
function opencode(name: string): Caller {
  folder ??= (() => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "go-figure-bench-")); fs.mkdirSync(path.join(d, ".opencode/agents"), { recursive: true }); fs.writeFileSync(path.join(d, "opencode.json"), JSON.stringify({ share: "disabled", autoupdate: false })); fs.writeFileSync(path.join(d, ".opencode/agents/plain.md"), '---\ndescription: Answers without tools\nmode: primary\npermission:\n  "*": deny\n---\nFollow the instructions in the message. Answer with text only.\n'); return d; })();
  const c: Caller = { name, sees: false, spent: 0, tokens: { input: 0, output: 0, calls: 0 }, call: (system, messages, _level, signal) => new Promise((resolve, reject) => {
    const files = messages.flatMap(pictures).map((p, i) => { const f = path.join(folder!, `${Date.now()}-${c.tokens.calls}-${i}.png`); fs.writeFileSync(f, p); return f; }), child = spawn("opencode", ["run", "--standalone", "--archived", "--agent", "plain", "-m", name, "--format", "json", ...files.flatMap(f => ["--file", f]), "--", `${system}\n\n${messages.map(said).join("\n\n---\n\n")}`], { cwd: folder, env: { ...process.env, PWD: folder }, signal, stdio: ["ignore", "pipe", "pipe"] }); let out = "", err = "";
    child.stdout.on("data", d => { out += d; }); child.stderr.on("data", d => { err += d; }); child.on("error", reject); child.on("close", () => { let text = "", cost = 0, bad = ""; for (const line of out.split("\n")) try { const e = JSON.parse(line); if (e.type === "text") text += e.part?.text ?? ""; if (e.type === "step_finish") { cost += e.part?.cost ?? 0; c.tokens.input += (e.part?.tokens?.input ?? 0) + (e.part?.tokens?.cache?.read ?? 0); c.tokens.output += e.part?.tokens?.output ?? 0; } if (e.type === "error") bad = e.error?.message ?? "The call failed."; } catch { /* not an event */ } c.tokens.calls++; c.spent += cost; if (!text) reject(new Error(bad || err.slice(0, 300) || "The model sent nothing.")); else resolve({ text, cost }); });
  }) }; return c;
}
export const caller = (name: string): Caller => name.startsWith("opencode:") ? opencode(name.slice(9)) : anthropic(name);
