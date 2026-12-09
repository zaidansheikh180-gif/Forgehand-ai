# Forgehand

A personal AI agent that plans and builds small apps with free LLM models. Planned: several workers share one memory, every step is a git commit, and risky actions need your approval. For one user (the owner).

**Status: Phase 1 scaffold.** The doc spine is on main and the TypeScript core scaffold runs: install, build, lint, test and hello verified clean on Node 22. No agent features yet. See [PROGRESS.md](PROGRESS.md).

## The experience (planned)
You type a task. The agent shows a plan, writes files into a local folder, shows a live preview, and commits each step. A 3D, scroll-animated page makes the agent feel alive (design not decided).

## Stack
| Part | Status |
| --- | --- |
| Node.js 22 + TypeScript + Express | Chosen |
| SQLite shared memory (better-sqlite3) | Chosen |
| Models through FreeLLMAPI, by base URL only | Chosen. Gateway: https://github.com/tashfeenahmed/freellmapi |
| 3D page (Three.js, GSAP) | Proposed |
| Backend and agent run on the owner's PC; frontend on Cloudflare Pages | Chosen |

Details: [TRD.md](TRD.md). Secrets live in a local .env that is never committed; names are in the TRD.

## Later goals
Planned order: working core first, then GitHub and Notion connections, then the 3D page. Later: more apps such as Composio, and expose the agent as an MCP server so VS Code, Claude Code and other coding harnesses can use it. GitHub will use a fine-grained token (read on all repos, write on chosen repos only), kept in .env; Notion auth is still TBD; MCP tool design is TBD.

## Build order
See [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

## Setup and commands
Requires Node 22+. Copy `.env.example` to `.env` and fill in your values (never commit `.env`).

Windows (VS Code terminal):
```
npm.cmd install
npm.cmd run build
npm.cmd test
npm.cmd run hello
npm.cmd run dev
```

macOS/Linux: the same commands with `npm` instead of `npm.cmd`.

- `npm run hello`: smoke check, prints one hello line.
- `npm run dev`: starts the server with reload; health check at http://localhost:3100/health.
- `npm start`: runs the built server from `dist/`.
- `npm run lint` and `npm run typecheck`: code checks.
- `npm run test:coverage`: tests with coverage.

The server binds to loopback (127.0.0.1) by default; set `HOST` in `.env` to override. The SQLite database is created and migrated automatically at `DB_PATH` (default `data/forgehand.db`, gitignored).

## Hosting
To use Forgehand from any device, host it with the built-in password login. See [DEPLOY.md](DEPLOY.md).

## Project documents
- [PRD.md](PRD.md): what and why
- [TRD.md](TRD.md): stack and constraints
- [APP_FLOW.md](APP_FLOW.md): screens and journeys
- [UI_UX_BRIEF.md](UI_UX_BRIEF.md): look and feel (all TBD)
- [BACKEND_SCHEMA.md](BACKEND_SCHEMA.md): data model
- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md): order of work
- [ARCHITECTURE.md](ARCHITECTURE.md): system overview
- [PROGRESS.md](PROGRESS.md): status and log
- [DESIGN.md](DESIGN.md): design rules

License: MIT (see LICENSE).


## Run on a phone (Termux)
```
cp .env.example .env   # then set LLM_BASE_URL (ends in /v1) and LLM_API_KEY
npm install && npm test && npm run build
set -a; . ./.env; set +a; npm start
```
Open http://127.0.0.1:3100 in the phone browser. Tap Fetch models, pick one, send a prompt. The server listens on loopback only.
