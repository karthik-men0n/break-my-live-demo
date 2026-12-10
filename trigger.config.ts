import { syncEnvVars } from "@trigger.dev/build/extensions/core";
import { defineConfig } from "@trigger.dev/sdk";

export default defineConfig({
  project: process.env.TRIGGER_PROJECT_REF ?? "set TRIGGER_PROJECT_REF in .env",
  dirs: ["./trigger"],
  maxDuration: 720,
  processKeepAlive: true,
  build: {
    extensions: [
      // Copies the two values the task needs from .env on every deploy
      syncEnvVars(() => {
        const { SITE_URL, AGENT_TOKEN } = process.env;
        if (!SITE_URL?.startsWith("https://") || !AGENT_TOKEN) throw new Error("Set a public https SITE_URL and AGENT_TOKEN in .env before deploying");
        return { SITE_URL, AGENT_TOKEN };
      }),
    ],
  },
});
