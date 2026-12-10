// Plays a round against a running server and saves screenshots to .shots/
//   node test/shot.mjs [baseUrl] [sabotage ids, comma separated]
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
const [base = "http://localhost:8080", ids = "css"] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", "--remote-debugging-port=9333", `--user-data-dir=${resolve(".shots/profile")}`, "about:blank"], { stdio: "ignore" });
let target;
for (let i = 0; i < 40 && !target; i++) { await sleep(250); target = await fetch("http://127.0.0.1:9333/json").then((r) => r.json()).then((l) => l.find((t) => t.type === "page")).catch(() => null); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let n = 0; const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) waiting.get(d.id)?.(d.result ?? d.error); else if (/exception|Log.entry/i.test(d.method)) console.log(JSON.stringify(d.params).slice(0, 400)); };
const cdp = (method, params = {}) => new Promise((r) => { waiting.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const shot = async (name) => writeFileSync(`.shots/${name}.png`, Buffer.from((await cdp("Page.captureScreenshot")).data, "base64"));
await cdp("Runtime.enable"); await cdp("Log.enable");
const view = (w, h, mobile) => cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
await view(1600, 900, false);
await cdp("Page.navigate", { url: `${base}/tv` }); await sleep(3500); await shot("1-cozy");
for (const id of ids.split(",")) {
  const body = id.startsWith("custom:") ? { type: "custom", idea: id.slice(7) } : { type: id };
  console.log(id, await (await fetch(`${base}/api/sabotage`, { method: "POST", body: JSON.stringify(body) })).text());
}
await sleep(1600); await shot("2-broken");
for (let i = 0; i < 180; i++) { await sleep(1000); if (!(await (await fetch(`${base}/api/state`)).json()).open.length) break; }
await sleep(1800); await shot("3-after");
await view(390, 844, true); await cdp("Page.navigate", { url: `${base}/play` }); await sleep(1500); await shot("4-phone");
const s = await (await fetch(`${base}/api/state`)).json();
console.log(s.score, s.events.slice(-14).map((e) => `${e.kind}: ${e.text}`).join("\n"));
await cdp("Browser.close"); chrome.kill();
