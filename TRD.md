# TRD: Technical Requirements

| Field | Content |
| --- | --- |
| Frontend | Proposed: TypeScript web app with a 3D layer (Three.js) and scroll animation (GSAP ScrollTrigger). The owner chose a 3D, scroll-animated page (Chosen); the exact libraries are Proposed. Framework (React/Vite vs plain): TBD. |
| Backend | Chosen: Node.js 22 + TypeScript server with Express, runs the agent loop, workers, file writes, git and preview (owner, 2026-12-08). The repo was created with the Node .gitignore (Verified in repo). Phase 1 scaffold committed 2026-12-08 (Verified: install, build, lint and test run clean). |
| Database | Chosen: SQLite for shared worker memory. Proposed: one SQLite file with separate tables per job (memory, plans, run logs, settings). Splitting into more databases, e.g. a vector store for semantic memory search, is a later option only if plain search stops being enough (not decided). Library: better-sqlite3 (Chosen, 2026-12-08). |
| Auth | Local single user, no login (Proposed, follows "just me"). GitHub: fine-grained personal access token (read on all repos, write on chosen repos only), stored in .env (Chosen by the owner). Notion: TBD. |
| Hosting | Chosen: backend and agent run on the owner's PC; frontend hosted on Cloudflare Pages. |
| Third-party APIs | FreeLLMAPI, self-hosted, OpenAI-compatible, used by base URL only (Chosen). Purpose: route to free models. Cost: free; upstream limits depend on provider and model (https://freellmapi.co/models). Providers configured by owner: NVIDIA, OpenRouter and 3 more (names TBD). GitHub API: v1 integration after the core; auth Chosen (fine-grained PAT, in .env); repos and permissions TBD. Notion API (v1 integration, Chosen; auth and scope TBD). Composio and other apps: later, TBD. |
| Key Libraries | Chosen: express and better-sqlite3 (in the Phase 1 scaffold); ESLint and tsx for development. MCP server SDK (later, for the plugin route): TBD. Candidates, still Proposed: openai SDK (talk to the gateway), three, gsap, a git wrapper. |
| Environment Variables (names only) | Proposed: LLM_BASE_URL (gateway URL, e.g. one ending in /v1), LLM_API_KEY (secret, the gateway's unified key), WORKSPACE_DIR (folder where projects live), GITHUB_TOKEN (secret, fine-grained PAT; name Proposed), MAX_WORKERS (default 3), DB_PATH (SQLite file). Server-only; none are client-exposed. Values never in the repo. |
| Constraints | Free-tier limits per provider and model; 429s expected. Single machine. Must ask before shell or delete. Public repo, so no secrets. |

## Decision status
| Item | Status |
| --- | --- |
| Node 22 + TypeScript + Express | Chosen (owner, 2026-12-08) |
| SQLite (better-sqlite3) | Chosen |
| Package manager: npm | Chosen (owner, 2026-12-08) |
| Gateway by base URL | Chosen |
| Three.js + GSAP | Proposed |
| React/Vite | TBD |
| Backend and agent local-only | Chosen |
| Cloudflare Pages (frontend hosting) | Chosen. Backend stays local. |
| Backend and agent on the owner's PC for v1 | Chosen. A hosted backend is a later option: it could only work through GitHub repos and would hold keys on a server. |
| Frontend as an installable PWA (mobile and desktop), alongside the website and the MCP plugin | Chosen. Single user, the owner. |
| Phone access away from home through a private link such as Tailscale, never a public tunnel | Proposed, later. |
| Away mode: website with the owner's own model API key stored in his browser, no PC backend, no local folder editing | Chosen, later feature. Details TBD (see open question 8). |

## Gateway facts (Verified from https://github.com/tashfeenahmed/freellmapi README)
- Exposes an OpenAI-compatible API under /v1, including /v1/chat/completions and /v1/models.
- Default local address in its docs: http://localhost:3001, with a unified key starting "freellmapi-" taken from its dashboard.
- Router fails over to the next provider on 429/5xx.
- Each response carries an X-Routed-Via header showing the provider and model used.
- Its own docs say it is for personal experimentation, not production.
- Requires Node 20+ if run from source (its docs). Forgehand's own Node version: TBD.

## Constraints and safety
- Shell and file deletes need owner approval each time (Chosen). Proposed: workers run commands only inside WORKSPACE_DIR.
- Forgehand-ai repo itself: commits go to main, no new branch (Chosen by the owner).
- Other GitHub repos (Chosen by the owner): read on all; write only on chosen repos; there the agent works on a feature branch, opens a PR, and never touches main.
- Generated projects in the workspace folder: branch policy TBD.
- Logs must not print the API key.
- Backend exposure (Proposed): bind to loopback (127.0.0.1) by default and verify the bind, not just a localhost health check. Pin the frontend's approved origin. Require a local session or capability for privileged requests; CORS is not authorization. No public tunnel to the backend.

## Proposed folder structure (not created yet)
```
Forgehand-ai/
  README.md  PRD.md  TRD.md  APP_FLOW.md  UI_UX_BRIEF.md
  BACKEND_SCHEMA.md  IMPLEMENTATION_PLAN.md  ARCHITECTURE.md
  PROGRESS.md  DESIGN.md
  server/    agent loop, workers, tools, git, gateway client
  web/       3D scroll page and chat UI
  data/      SQLite file (gitignored)
  .env.example   names only
```
Naming (Proposed): kebab-case files, camelCase variables, PascalCase types, stable IDs FR-/NFR-/JRN-/API-/DATA-/TASK-/TEST-.

## Development workflow
Commands: TBD. Nothing is scaffolded, so no commands are Verified.

## Security and operations
- Secrets only in a local .env that .gitignore excludes (Verified: Node .gitignore ignores .env; confirm when scaffolding).
- Private decision log lives in Notion, not in the repo.
- Backup, monitoring, rollback: Not applicable for a local personal tool, except git history.

## Open questions
1. Frontend framework: React/Vite or plain HTML plus Three.js? Blocks Phase 1.
2. Node version and package manager: settled 2026-12-08, Node 22 and npm (Chosen by the owner).
3. SQLite library settled 2026-12-08: better-sqlite3 (Chosen). Still open: does memory need search (full-text) or just a log? Blocks DATA design.
4. Worker execution model: separate processes or async tasks in one process? Blocks ARCHITECTURE detail.
5. Plugin route: MCP server (Chosen by the owner) for VS Code, Claude Code and other coding harnesses. MCP transport (stdio or HTTP), exposed tools and approval handling through the host: TBD. Official MCP docs to be checked before design. Affects whether the agent core is kept separate from the web page (Proposed: yes, core is a reusable module). Blocks FR-011.
6. Integrations: GitHub and Notion first. Use each service's own API for these (Proposed), and decide later whether Composio fronts other apps. Blocks FR-009 and FR-010.
7. Which repos get write access? Token permissions (Proposed, least privilege): read on all repos; contents and pull requests write only on the chosen repos; expiry set; token never logged. To verify in GitHub docs: a fine-grained token's repo access is set at creation, so "read all, write some" may need two tokens. Blocks FR-009 setup. Notion auth method: TBD, blocks FR-010.
8. Away mode (Chosen, later): how the agent loop and shared memory run in the browser (for example IndexedDB or sqlite-wasm), which providers allow direct browser calls (CORS), and safe key storage in the browser. Use only on the owner's own devices.

