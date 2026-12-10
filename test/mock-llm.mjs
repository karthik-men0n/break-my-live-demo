// Stand-in for the LLM gateway, so the loop can be rehearsed offline:
//   node test/mock-llm.mjs   (then run the server with LLM_URL=http://localhost:8099)
import http from "node:http";
import { readFileSync } from "node:fs";

const read = (n) => readFileSync(new URL(`../pristine/${n}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
http.createServer(async (req, res) => {
  let raw = "";
  for await (const c of req) raw += c;
  if (!raw) return res.end("mock");
  const ask = JSON.parse(raw);
  await new Promise((r) => setTimeout(r, 1500));
  let content, stop = "end_turn";
  if (ask.output_config?.format) {
    content = [{ type: "text", text: JSON.stringify({ allowed: !/forbidden/.test(raw), title: "Disco moon", css: ".moon{animation:disco 2s infinite}\n@keyframes disco{50%{background:#f0f;transform:scale(3)}}", html: '<div class="disco-note" style="position:fixed;z-index:9;top:40vh;left:30vw;font-size:8vw">DISCO</div>' }) }];
  } else {
    stop = "tool_use";
    const first = ask.messages[0].content;
    content = [];
    for (const [, path, text] of first.matchAll(/<file path="([^"]+)">\n([\s\S]*?)\n<\/file>/g))
      if (text !== read(path)) content.push({ type: "tool_use", id: `toolu_${path}`, name: "edit_file", input: { path, old_text: text, new_text: read(path), quip: `Tidying ${path}` } });
    content.push({ type: "tool_use", id: "toolu_check", name: "check_site", input: { quip: "Let us see" } });
  }
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ id: "msg_mock", type: "message", role: "assistant", model: ask.model, content, stop_reason: stop, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
}).listen(8099, () => console.log("mock LLM on 8099"));
