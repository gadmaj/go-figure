// Starts a private copy of LearnHarness with the built plugin. Needs LH_STANDALONE (the app's
// resources/server/standalone folder), LH_RUNTIME (its Electron binary) and CHROME_PATH.
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import puppeteer from "puppeteer-core";
export const CHAT = "chat_go_figure_test", delay = ms => new Promise(r => setTimeout(r, ms));
export async function until(test, label, seconds = 30) { const end = Date.now() + seconds * 1000; let last; while (Date.now() < end) { try { const v = await test(); if (v) return v; } catch (e) { last = e; } await delay(100); } throw new Error(`Timed out: ${label}${last ? ` (${last.message})` : ""}`); }
const listen = s => new Promise((ok, no) => { s.once("error", no); s.listen(0, "127.0.0.1", () => ok(s.address().port)); });
export async function boot({ plugin = "dist", respond, env = {}, models, keepHome = false, nodeTitle = "Phase diagrams" }) {
  for (const k of ["LH_STANDALONE", "LH_RUNTIME", "CHROME_PATH"]) if (!process.env[k]) throw new Error(`Set ${k}.`);
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "go-figure-test-")), home = path.join(scratch, "home"), data = path.join(home, "data"), requests = [];
  fs.mkdirSync(path.join(data, "plugins", "go-figure"), { recursive: true }); fs.cpSync(plugin, path.join(data, "plugins", "go-figure", "dist"), { recursive: true }); fs.mkdirSync(path.join(data, "chats")); fs.writeFileSync(path.join(home, "auth.json"), "{}\n");
  const spec = models?.strong ?? { provider: "custom", id: "teacher" }, tree = { nodes: [{ id: "node", title: nodeTitle }], edges: [], version: 1 };
  const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } };
  const assistant = (id, content, stopReason = "toolUse") => ({ id, role: "assistant", api: "openai-completions", provider: spec.provider, model: spec.id, content, stopReason, timestamp: 2, usage }), result = (id, toolCallId, toolName, details) => ({ id, role: "toolResult", toolCallId, toolName, content: [{ type: "text", text: "Done." }], details, isError: false, timestamp: 3 });
  fs.writeFileSync(path.join(data, "chats", `${CHAT}.json`), JSON.stringify({ version: 1, id: CHAT, title: "go figure! test", tree, createdAt: new Date(0).toISOString(), updatedAt: new Date().toISOString(), settings: { model: spec }, messages: [
    { id: "u", role: "user", content: `Teach me: ${nodeTitle}.`, timestamp: 1 },
    assistant("a1", [{ type: "toolCall", id: "c1", name: "probe_done", arguments: { assessment: { strands: [{ strand: "Basics", assessment: "Ready." }] } } }]), result("r1", "c1", "probe_done", { ok: true }),
    assistant("a2", [{ type: "toolCall", id: "c2", name: "plan_init", arguments: { mermaid: `graph TD\n  node[${nodeTitle}]` } }]), result("r2", "c2", "plan_init", { ok: true, tree }), assistant("a3", [{ type: "text", text: "Let's start." }], "stop")] }));
  // A stand-in for a model service. Only used when no real models are given.
  const mock = http.createServer((req, res) => {
    if (req.method === "GET") { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ object: "list", data: ["teacher", "cheap", "vision"].map(id => ({ id, object: "model", context_length: 200000, max_output_tokens: 8000, architecture: { input_modalities: id === "cheap" ? ["text"] : ["text", "image"] } })) })); return; }
    let body = ""; req.on("data", c => { body += c; }); req.on("end", async () => {
      const input = JSON.parse(body); requests.push(input); let reply; try { reply = await respond(input, requests.length); } catch (e) { res.writeHead(500); res.end(JSON.stringify({ error: { message: String(e) } })); return; } if (res.destroyed) return;
      res.writeHead(200, { "content-type": "text/event-stream" }); const chunk = (delta, finish_reason = null) => res.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: input.model, choices: [{ index: 0, delta, finish_reason }] })}\n\n`); chunk({ role: "assistant" });
      if (typeof reply === "string") { chunk({ content: reply }); chunk({}, "stop"); } else { chunk({ tool_calls: [{ index: 0, id: `call_${requests.length}`, type: "function", function: { name: reply.name, arguments: JSON.stringify(reply.input) } }] }); chunk({}, "tool_calls"); } res.end("data: [DONE]\n\n");
    });
  });
  const mockPort = await listen(mock), hold = http.createServer(), port = await listen(hold); await new Promise(r => hold.close(r)); const base = `http://127.0.0.1:${port}`, log = fs.openSync(path.join(scratch, "server.log"), "w");
  const clean = { PATH: process.env.PATH, LANG: "en_US.UTF-8", HOME: keepHome ? process.env.HOME : home, USERPROFILE: home, TMPDIR: scratch, XDG_CONFIG_HOME: keepHome ? process.env.XDG_CONFIG_HOME : path.join(home, "config"), LH_DATA_DIR: data, LH_AUTH_FILE: path.join(home, "auth.json"), NODE_ENV: "production", ...(models ? {} : { LH_IGNORE_ENV_KEYS: "1" }), ...env };
  let child; const start = () => { child = spawn(process.env.LH_RUNTIME, [path.join(process.env.LH_STANDALONE, "server.js")], { cwd: process.env.LH_STANDALONE, env: { ...clean, ELECTRON_RUN_AS_NODE: "1", HOSTNAME: "127.0.0.1", PORT: String(port) }, stdio: ["ignore", log, log] }); };
  start();
  // The server waits for open pages to disconnect, so do not wait long.
  const stop = async () => { const old = child, gone = new Promise(r => old.once("exit", r)); if (old.exitCode !== null || old.signalCode) return; old.kill(); await Promise.race([gone, delay(1500)]); if (old.exitCode === null && !old.signalCode) { old.kill("SIGKILL"); await gone; } };
  const serverLog = () => fs.readFileSync(path.join(scratch, "server.log"), "utf8"); let browser; const app = {};
  const close = async () => { await browser?.close().catch(() => {}); await stop(); mock.close(); mock.closeAllConnections(); await delay(300); fs.rmSync(scratch, { recursive: true, force: true }); };
  const ready = () => until(async () => { if (child.exitCode !== null) throw new Error(serverLog().slice(-800)); return (await fetch(base)).status === 200; }, "the app server to start", 60);
  try {
    await ready();
    const api = async (url, method = "GET", body, headers = {}) => { const r = await fetch(base + url, { method, headers: { "content-type": "application/json", Origin: base, "Sec-Fetch-Site": "same-origin", ...headers }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), text = await r.text(); if (r.status >= 300) throw new Error(`${method} ${url}: ${r.status} ${text.slice(0, 400)}`); const value = text ? JSON.parse(text) : null; return Object.assign({ value }, { etag: r.headers.get("etag") }); };
    await api("/api/plugins", "PUT", { enabled: true });
    const enabled = (await api("/api/plugins/go-figure", "PUT", { enabled: true })).value.plugins.find(p => p.id === "go-figure"); if (enabled.status !== "active") throw new Error(`The plugin did not start: ${enabled.error}`);
    if (!models) { const { etag } = await api("/api/custom-provider"); await api("/api/custom-provider", "POST", { baseUrl: `http://127.0.0.1:${mockPort}/v1`, authMode: "keyless" }, { "If-Match": etag }); }
    const slots = models ?? { strong: spec, cheap: { provider: "custom", id: "cheap" }, vision: { provider: "custom", id: "vision" } };
    await api("/api/settings/models", "PUT", Object.fromEntries(Object.entries(slots).map(([k, m]) => [k, { model: { provider: m.provider, id: m.id }, ...(m.thinkingLevel ? { thinkingLevel: m.thinkingLevel } : {}) }])));
    const call = async (operation, input) => { const v = (await api("/api/plugins/go-figure/call", "POST", { operation, input: input ?? null })).value; return v && typeof v === "object" && "result" in v ? v.result : v; };
    const open = async ({ width = 1440, height = 1000 } = {}) => {
      browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: true, userDataDir: path.join(scratch, "chrome"), args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-first-run", "--disable-sync", "--disable-background-networking"] }); const page = await browser.newPage(); app.lastPage = page; await page.setViewport({ width, height }); page.setDefaultTimeout(30000);
      const errors = app.errors = [], outside = []; page.on("pageerror", e => errors.push(String(e))); page.on("console", m => { if (m.type() === "error") errors.push(m.text()); }); await page.setRequestInterception(true);
      page.on("request", r => { const u = new URL(r.url()); if (/^(https?|wss?):$/.test(u.protocol) && u.origin !== base) { outside.push(r.url()); void r.abort(); } else void r.continue(); }); await page.goto(`${base}/chat/${CHAT}`, { waitUntil: "domcontentloaded" }); return { page, errors, outside };
    };
    return Object.assign(app, { base, data, scratch, api, call, open, close, requests, serverLog, restart: async () => { await stop(); start(); await ready(); }, chat: async () => (await api(`/api/chats/${CHAT}`)).value });
  } catch (error) { console.error(serverLog().slice(-1500)); await close(); throw error; }
}
