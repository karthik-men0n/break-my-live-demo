import { logger, task } from "@trigger.dev/sdk";
import { defend, signOff } from "../src/agent";

function need(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set in this Trigger.dev environment`);
  return value;
}

export const defendTheCabin = task({
  id: "defend-the-cabin",
  queue: { concurrencyLimit: 2 }, // one on duty, plus room for a replacement
  maxDuration: 720,
  retry: { maxAttempts: 1 }, // the server pages a new run if this one dies
  run: async (payload: { shift: string }) => {
    const siteUrl = need("SITE_URL");
    const token = need("AGENT_TOKEN");
    try {
      return await defend({ siteUrl, token, shift: payload.shift, log: (line) => logger.info(line) });
    } catch (error) {
      await signOff(siteUrl, token, payload.shift);
      throw error;
    }
  },
});
