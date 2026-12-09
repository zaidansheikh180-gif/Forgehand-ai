# IMPLEMENTATION_PLAN: Build Sequence

Status: Phases 1 and 2 implemented; Phase 4 TASK-003 implemented and running on the owner's phone in Termux; Phase 4 TASK-004 implemented (pending the owner's pull and a real gateway run); the rest Planned. Order follows dependencies. Proposed by Instinct, not yet approved. Work on Forgehand-ai is committed to main, no new branch (Chosen by the owner). Phase 3 (Auth) does not apply (reason below); Phase 2 is a real SQLite phase and is implemented.

| Field | Content |
| --- | --- |
| Phase 1 Setup | TASK-001 Scaffold TypeScript project, .env.example with names only, lint and test scripts. Done (2026-12-08): Node 22 + TypeScript + Express scaffold committed to main; .env.example carries env names only; install, build, lint, test and hello verified clean on Node 22 by Instinct, commands written into README (owner to confirm on his PC). TRD open questions 2 and 3 settled (Node 22, npm, Express, better-sqlite3); question 1 (web framework) stays open and does not block the server scaffold. |
| Phase 2 Database | TASK-002 SQLite file, migrations, tables from BACKEND_SCHEMA. Done when: migration runs on an empty DB and a test inserts and reads memory_entries. Done (2026-12-09): implemented and verified in Termux (19/19 tests, build, types, lint, loopback smoke test). Windows native better-sqlite3 build check pending (only matters when Forgehand runs on the PC). |
| Phase 3 Auth | Not applicable for v1: single local user, no login. Safe GitHub and app auth is handled in Phase 8 below. |
| Phase 4 Core Feature 1: Gateway client and single agent loop | TASK-003 Call the gateway by LLM_BASE_URL; list models; send a chat request; stream the reply; log X-Routed-Via. Done (2026-12-09, pending owner's Termux run): server/gateway client (listModels, chat, chatStream, GatewayError with 429/retry-after), task-scoped prompt builder, model_calls store functions, loopback API (/api/models, /api/chat) and a minimal local page with Fetch models. TASK-004 Plan-then-write loop for one agent, writes files only inside WORKSPACE_DIR. Done when: a small task produces a plan and files in a test folder, with the 429 and error paths tested (TEST-001). Done in code (2026-12-09, pending a real run against the owner's gateway): server/agent (loop, workspace guard), POST /api/tasks and GET /api/tasks/:id, tests/agent.test.ts and tests/tasks-api.test.ts. |
| Phase 5 Core Feature 2: Git per step and approvals | TASK-005 One commit per step in the generated project's repo (branch policy TBD). TASK-006 Approval gate for shell and delete. Done when: no shell command or delete runs without an approval row, proven by a test (TEST-002); each step yields one commit (TEST-003). |
| Phase 6 Core Feature 3: Workers and shared memory | TASK-007 At least 3 concurrent workers with non-overlapping files. TASK-008 Shared decision log in SQLite. TASK-009 Comparison run: single agent vs workers on the same task and follow-up edit, measuring tests, manual fixes, time, model calls, 429s. Done when: results are recorded in PROGRESS (TEST-004). Decision after that: keep, tune or drop workers. |
| Phase 7 Chat page and live preview | TASK-010 Plain chat page and preview pane wired to the server. Done when: JRN-001 works end to end by hand (TEST-005). TASK-017 Fetch models button and visible model dropdown on the chat page, filled from /v1/models (FR-012; PC mode and Away mode). Done when: the dropdown is visible, populated after a fetch, and shows an error state if the fetch fails (TEST-008). |
| Phase 8 Integrations: GitHub and Notion (v1, right after the core) | TASK-011 Auth design: GitHub is decided (fine-grained PAT (read on all repos, write on chosen repos only), in .env; Chosen), still to settle repos and permissions. Notion auth method still to decide (decision first, no code). TASK-012 GitHub connection: read on all repos, write only on chosen repos via feature branch plus PR, never main (Chosen). TASK-013 Notion connection. Later, outside v1: more connectors (Composio, others). Done when: design is approved by the owner and each connector is tested with read-only access first, with approvals for writes. GitHub work is unblocked once repos and permissions are set; Notion is Blocked on its auth decision. |
| Phase 9 3D scroll experience | TASK-014 Decide design (DESIGN.md, UI_UX_BRIEF.md). TASK-015 Build 3D scroll page driven by real agent state. Done when: page matches approved design, reduced-motion works, runs acceptably on the owner's PC (target TBD). Blocked on design. |
| Phase 10 Plugin packaging (later) | TASK-016 Expose the agent core as an MCP server (route Chosen) for VS Code, Claude Code and other coding harnesses. Verify the current MCP spec and each host's docs first. Done when: one host can call the agent and approvals still gate shell and delete. Order of hosts TBD. |
| Phase 11 Testing | TEST-006 Security pass: no secrets in repo or logs, workspace boundary, approvals. TEST-007 Accessibility pass on UI. |
| Phase 12 Deploy | Backend and agent: not applicable, local only. Frontend: hosted on Cloudflare Pages. Release is a tagged commit and README instructions. |
| Done Criteria | TBD, owner to set. Proposed: JRN-001 and JRN-002 pass on the owner's PC, workers comparison recorded, README commands verified, no secrets in git history. |

## Traceability (Proposed)
FR-001 TASK-010. FR-002 TASK-004. FR-003 TASK-005. FR-004 TASK-007. FR-005 TASK-008. FR-006 TASK-006. FR-007 TASK-003. FR-008 TASK-015. FR-009 TASK-012. FR-010 TASK-013 (Notion; other apps later). FR-011 TASK-016. FR-012 TASK-017.

## Critical path
TRD choices (framework, Node version) then TASK-001 to TASK-006. Design decisions can wait without blocking the core. Repos and permissions for the GitHub token, and the Notion auth method (TASK-011), must be settled before phase 8 starts.

## Vertical slice
First slice: type a task, get a plan, one file written, one commit, with approval for any shell step.

## Open questions
1. Order is now: core (phases 1 to 7), then GitHub and Notion (phase 8), then the 3D page (phase 9), then MCP plugin (phase 10). Is the 3D page part of v1? TBD.
2. Done criteria for v1.
3. Does the owner want the workers comparison test before building more?
