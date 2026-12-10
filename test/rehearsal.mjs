// The real server with the stand-in model and the in-process agent.
process.env.LOCAL_AGENT = "1";
process.env.LLM_URL = "http://localhost:8099";
await import("../server.mjs");
