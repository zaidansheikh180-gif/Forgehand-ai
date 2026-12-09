# PROGRESS

## How to update this file
Append dated entries at the bottom of Log. Refresh Current status and Next up each time. Never rewrite history.

## End goal
Approved scope (Chosen by the owner): a personal agent on his PC that takes a task from a chat page, plans, writes files with a live preview, commits each step, runs 3 or more workers with shared SQLite memory, and asks before shell commands or deletes. It uses free models through FreeLLMAPI by base URL. The page is 3D and scroll-animated so the agent feels alive.
Chosen order: working core first, then GitHub and Notion integrations in v1, then the 3D page. Later: more apps (Composio and others) and a plugin through an MCP server for VS Code, Claude Code and other coding harnesses. Whether the 3D page is part of v1: TBD.

## Current status
- Repo created with README, MIT license and Node .gitignore (Verified).
- Doc spine committed to main. Phase 1 (TASK-001) core scaffold committed and verified (2026-12-08): Node 22, TypeScript, Express, better-sqlite3. No agent features yet.
- Phase 2 (TASK-002) committed and verified (2026-12-09): SQLite file, numbered migrations, all six BACKEND_SCHEMA tables, task-scoped memory store, loopback-only server bind. See the log entry for evidence.
- Phase 4 TASK-003 (2026-12-09): gateway client, task-scoped prompts, model_calls store, origin-pinned loopback API and local test page committed; 37/37 tests, build, types, lint pass off-phone. Owner's Termux run pending.
- Blocked: design (undecided), Notion auth method. GitHub auth and access rules are decided; the list of write repos is TBD.

## Next up
0. Phase 4 TASK-004 done in code; owner pulls it in Termux and, once a gateway URL and key are in .env (and WORKSPACE_DIR set), runs one small task through POST /api/tasks. Then Phase 5 (TASK-005 git per step, TASK-006 approvals).
1. Owner runs Phase 1 + Phase 2 on his PC (commands in README) and confirms; better-sqlite3 needs its native build to succeed there.
2. Phase 4: TASK-003 gateway client (list models, chat request, streaming, X-Routed-Via), prompts built only from getTaskContext per the minimal-context rule in BACKEND_SCHEMA.
3. Open design decisions (3D page) and the frontend framework question can proceed in parallel.

## Log
### 2026-12-08
- Repo Forgehand-ai created by the owner.
- Owner decisions after drafts: build the working core first; GitHub and Notion are the first v1 integrations; plugin route is an MCP server; GitHub auth is a fine-grained personal access token (read on all repos, write on chosen repos only), stored in .env; GitHub access is read on all repos and write on chosen repos only, via feature branch plus PR, never main; Forgehand-ai itself is committed to main.
- Interview answered. Spine drafted: PRD, TRD, APP_FLOW, UI_UX_BRIEF, BACKEND_SCHEMA, IMPLEMENTATION_PLAN, README, ARCHITECTURE, PROGRESS, DESIGN. Not committed yet.

### 2026-12-08 (later)
- Stack decisions by the owner: Node 22, TypeScript, Express, better-sqlite3, npm; Cloudflare Pages chosen for frontend hosting, backend stays local.
- Phase 1 (TASK-001) committed to main: TypeScript scaffold (server/, tests/, web/ placeholder), .env.example with env names only, ESLint flat config, node:test tests, package-lock. install, build, lint, test, hello and the /health endpoint verified clean on Node 22 by Instinct; owner to confirm on his PC.
- Owner decisions: backend and agent stay on his PC for v1; the frontend will be an installable PWA (mobile and desktop) alongside the website and the MCP plugin; single user, the owner. Proposed, later: phone access away from home through a private link such as Tailscale, never a public tunnel. Safety note recorded in TRD: loopback-only bind by default, pinned frontend origin, local session or capability for privileged requests.
- Owner decision: Away mode is a later feature. The website lets him paste any model's API key, kept only in his browser, and call providers directly while he is away from his PC. All features except local folder editing. TBD: browser-side agent loop and memory, which providers allow direct browser calls, key storage safety.
- Owner requirement: a Fetch models button with a clearly visible dropdown on the main chat screen, in PC mode and Away mode (FR-012). Acceptance: visible, populated after fetch, error state if the fetch fails.

### 2026-12-09
- Owner approved the Phase 2 plan with recommended defaults: trigger-enforced append-only memory_entries, ordered log (no full-text search), one SQLite file, chat-history table deferred until FR-001, store functions now only for projects/tasks/steps/memory_entries (approvals and model_calls tables exist; their store functions come with Phases 4 to 6). Evidence for this phase goes in this log, per owner choice.
- Decisions recorded in BACKEND_SCHEMA: the minimal-context rule (the only memory read path is getTaskContext(taskId), task-scoped and capped at 50; Phase 4 gateway prompts must be built only from task-scoped queries so providers receive only the context a task needs) and loopback-only bind with HOST override.
- TDD run (node:test), commits to main per repo rule:
  - RED (commit 1925b56): npm test ran 7 tests, 2 passed, 5 failed for the intended reasons only: loadConfig host default/override assertions failed (host not implemented) and the three new test files failed on missing modules (server/db/connection, server/db/migrate, server/db/store, server/app).
  - GREEN (commit f3a5fec): implemented migrations (001_init.sql: six tables, two indexes, append-only triggers, schema_migrations), store with parameterized queries, createApp extraction, loopback bind. npm test: 19/19 passed.
- Verification (2026-12-09, on this machine, Node v24): build, typecheck and lint clean; test:coverage 100.00% lines, 97.30% branches, 19/19 pass; security scan: no hardcoded secrets, no key or token values in logs, all SQL parameterized; diff review of both commits clean. Smoke test of the built server (dist/) on a temp DB_PATH: server bound to 127.0.0.1, /health returned db ok, 1 migration applied, WAL files present.
- Also committed: the owner's pending package.json allowScripts entry as its own chore commit (266d8fe). .env.example gained HOST and PORT names; README documents the loopback bind and DB auto-creation.
- Not verified on the owner's PC yet (Next up item 1).

### 2026-12-09 (Phase 4)
- Doc sync: IMPLEMENTATION_PLAN now says Phase 2 implemented and Termux-verified (Windows native SQLite check pending), Phase 3 N/A, Phase 4 TASK-003 implemented.
- TDD: RED first (tests/gateway.test.ts failed on missing server/gateway modules), then GREEN. Added tests/api.test.ts. 37/37 pass; typecheck and lint clean; build clean.
- Gateway client uses built-in fetch against LLM_BASE_URL with the unified key; errors never echo the key; 429 surfaces as GatewayError.rateLimited with retry-after; X-Routed-Via captured per call. Prompts come only from getTaskContext (minimal-context rule). /api/chat sends only the typed prompt.
- Guardrails kept: loopback bind, Host and Origin pinned to this server's own loopback address (403 otherwise), no tunnel. Router already retries on 429/5xx, so the client does not retry itself.
- Fixed on the way: empty env values (copied .env.example) now fall back to defaults; before, an empty HOST would have bound all interfaces. Test added.
- Not yet done: TASK-004 agent loop; wiring recordModelCall into steps (needs the loop).

### 2026-12-09 (Phase 4, TASK-004)
- Agent loop: one model call plans the task as at most 8 steps (JSON, one repair retry), then one call per step writes the listed files. Replies are JSON; fenced JSON is accepted.
- Guardrails: files are written only inside WORKSPACE_DIR/<project>; absolute paths, "..", NUL, symlink escapes, files outside the plan, and files over 200 KB are refused. No shell, no deletes in this phase (those need the approval gate, TASK-006). Prompts still come only from getTaskContext. Model call metadata (route, status, duration) is logged per step; no prompts, replies or keys.
- Error paths: a gateway 429 stops the task as rate_limited (earlier files kept, the router already retries), other gateway errors and bad JSON fail the task; each leaves a note in task memory.
- API: POST /api/tasks {model, prompt, project?} returns 202 and runs in the background; GET /api/tasks/:id gives status and steps. Needs WORKSPACE_DIR (503 otherwise).
- TDD evidence: tests written with the code; 49/49 pass, typecheck, lint and build clean on Node 22+. Not yet run against a real gateway (none configured).
- Not yet done: git commit per step (TASK-005), approvals (TASK-006), chat page for tasks.

### 2026-12-09 (Hosting prep)
- Owner wants Forgehand as a website usable from any device, not only Termux. Added password login (signed HttpOnly session cookie, login lockout after 5 failures, no new dependencies), PUBLIC_HOST allowance in the Host/Origin check, refusal to bind a non-loopback address without AUTH_PASSWORD, a ChatGPT-style mobile chat page (dark by default with a light toggle, slide-in menu with saved chats kept in the browser, Build mode that runs an agent task), render.yaml and DEPLOY.md.
- 56/56 tests pass (7 new in tests/auth.test.ts), lint and build clean. Smoke test of dist/: exits without auth on 0.0.0.0; with auth, /health 200, /api 401, / redirects to /login.
- Not done: the actual deploy (needs the owner's Render account), a reachable gateway for the hosted server, persistent disk.

### 2026-12-09 (Hosting prep, Tailscale route)
- Owner has no card, so Oracle, Hetzner and Render are out for now. Interim: keep running in Termux and reach it over Tailscale (private 100.x address, plain http inside the encrypted tailnet). Oracle stays the later move.
- Code: PUBLIC_ORIGIN (comma-separated full origins) replaces PUBLIC_HOST (still read, as https); Secure cookie only when the request came over https (a Secure cookie is dropped on http, which would have broken login); trust proxy only with TRUST_PROXY=1 or on Render (before, an X-Forwarded-For header could dodge the login lockout); startup warning when bound publicly with no PUBLIC_ORIGIN.
- 58/58 tests pass, lint and build clean. Smoke test with curl against the built server on 0.0.0.0: wrong Host 403, anonymous API 401, login over http sets a non-Secure cookie, cookie opens / (200).
- Not verified: Termux and Tailscale on the owner's real phone.

### 2026-12-09 (Funnel + Gemini)
- Owner chose Tailscale Funnel (public https link to the Termux server, login as the gate) and the Google Gemini free tier as the model. Verified from Tailscale source (ipn/ipnlocal/serve.go) that Funnel sets X-Forwarded-For and X-Forwarded-Proto itself, so TRUST_PROXY=1 and the https Secure cookie are right behind it; Forgehand can stay bound to loopback.
- Gemini works through the existing client: base URL https://generativelanguage.googleapis.com/v1beta/openai, bearer key. Fix: model ids like "models/x" are stripped to "x". 59/59 tests.
- Not verified on the owner's phone: Tailscale daemon and Funnel in Termux, a real Gemini call.
- Fallback if Funnel fails in Termux: Cloudflare Quick Tunnel (pkg install cloudflared). The address changes each run, so PUBLIC_ORIGIN would need updating each time.

### 2026-12-10 (publish safety)
- Server now refuses to start when PUBLIC_ORIGIN or TRUST_PROXY is set without AUTH_PASSWORD. Added scripts/smoke-auth.sh (signed-out check: / redirects, all /api calls 401, wrong Host 403, no password sent). Verified it passes against an auth-enabled build and FAILs against one without auth.
- DEPLOY.md reordered: stop old server and reset Funnel, set login locally, smoke test on loopback, only then publish and test the public URL.
