# PROGRESS

## How to update this file
Append dated entries at the bottom of Log. Refresh Current status and Next up each time. Never rewrite history.

## End goal
Approved scope (Chosen by the owner): a personal agent on his PC that takes a task from a chat page, plans, writes files with a live preview, commits each step, runs 3 or more workers with shared SQLite memory, and asks before shell commands or deletes. It uses free models through FreeLLMAPI by base URL. The page is 3D and scroll-animated so the agent feels alive.
Chosen order: working core first, then GitHub and Notion integrations in v1, then the 3D page. Later: more apps (Composio and others) and a plugin through an MCP server for VS Code, Claude Code and other coding harnesses. Whether the 3D page is part of v1: TBD.

## Current status
- Repo created with README, MIT license and Node .gitignore (Verified).
- Doc spine: drafts under owner review. No application code. Nothing is built.
- Blocked: design (undecided), Notion auth method. GitHub auth and access rules are decided; the list of write repos is TBD.

## Next up
1. Owner reviews the spine files and answers open questions.
2. Commit approved docs to main, one file per commit (owner wants no new branch).
3. TRD decisions (framework, Node version), then TASK-001.

## Log
### 2026-12-08
- Repo Forgehand-ai created by the owner.
- Owner decisions after drafts: build the working core first; GitHub and Notion are the first v1 integrations; plugin route is an MCP server; GitHub auth is a fine-grained personal access token (read on all repos, write on chosen repos only), stored in .env; GitHub access is read on all repos and write on chosen repos only, via feature branch plus PR, never main; Forgehand-ai itself is committed to main.
- Interview answered. Spine drafted: PRD, TRD, APP_FLOW, UI_UX_BRIEF, BACKEND_SCHEMA, IMPLEMENTATION_PLAN, README, ARCHITECTURE, PROGRESS, DESIGN. Not committed yet.
