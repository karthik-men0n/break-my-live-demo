# Break My Live Demo

A cozy winter page runs live on an exe.dev VM. The crowd scans a QR code and sabotages its source files. A Trigger.dev agent repairs them on screen.

```
phone ── /api/sabotage ──▶ server on exe.dev VM ── edits live/*.{html,css,js}
                              │  ▲
              tasks.trigger   │  │ read, edit, check (and model calls)
                              ▼  │
                    Trigger.dev task "defend-the-cabin"
```

The task never sees a clean copy, only house rules (`pristine/COZY.md`) and the broken source. Its model calls go back through the VM to exe.dev's LLM gateway, so there is no Anthropic key to manage. After each repair it stays on call for 90 seconds, so the next attack gets an instant response.

## Set up

1. `ssh-keygen -t ed25519`, then `ssh exe.dev` to sign up.
2. Create a Trigger.dev project. Put its ref in `.env` as `TRIGGER_PROJECT_REF`. Create a **Production** API key with "Trigger only" access and put it in `.env` as `TRIGGER_SECRET_KEY`.
3. `bash scripts/deploy-exe.sh <vm-name>` (Git Bash). This also writes `SITE_URL`.
4. `npx trigger login`, then `npm run trigger:deploy`.

## On the night

- TV: `/tv`, full screen with F11
- Host phone: `/admin#<ADMIN_TOKEN>` to pause, restore or start a new game
- If an attack lasts 150 seconds, the site restores itself from backup and the crowd gets the point. Change `FAILSAFE_SECONDS` to taste.
- If Trigger.dev is unreachable, set `LOCAL_AGENT=1` in `~/cabin/.env` on the VM and run `sudo systemctl restart cabin`. The terminal says it is the local agent.
- Logs: `ssh <vm-name>.exe.xyz journalctl -fu cabin`

## Safety

Custom prompts are screened by the model, then stripped of scripts and URLs. The page runs in a sandboxed frame with no network access, and only `app.js` may run.

## Rehearse without accounts

`node test/mock-llm.mjs`, and in another terminal `node --env-file=.env test/rehearsal.mjs`. `npm test` covers the sabotage and repair checks.
