# PROGRESS

## How to update this file
Append dated entries at the bottom of Log. Refresh Current status and Next up each time. Never rewrite history.

## End goal
Approved scope (Chosen by the owner): a personal agent on his PC that takes a task from a chat page, plans, writes files with a live preview, commits each step, runs 3 or more workers with shared SQLite memory, and asks before shell commands or deletes. It uses free models through FreeLLMAPI by base URL. The page is 3D and scroll-animated so the agent feels alive.
Chosen order: working core first, then GitHub and Notion integrations in v1, then the 3D page. Later: more apps (Composio and others) and a plugin through an MCP server for VS Code, Claude Code and other coding harnesses. Whether the 3D page is part of v1: TBD.

## Current status
- Repo created with README, MIT license and Node .gitignore (Verified).
- Doc spine committed to main. Phase 1 (TASK-001) core scaffold committed and verified (2026-12-08): Node 22, TypeScript, Express, better-sqlite3. No agent features yet.
- Blocked: design (undecided), Notion auth method. GitHub auth and access rules are decided; the list of write repos is TBD.

## Next up
1. Owner runs the Phase 1 scaffold on his PC (commands in README) and confirms.
2. Phase 2: TASK-002, SQLite file, migrations and tables from BACKEND_SCHEMA.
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
