# ARCHITECTURE

Everything below is a Planned design. Nothing is built.

## Product shape
A local, single-user AI build agent. The owner gives a task in a web page. A server plans, runs workers that write files in a workspace folder, commits each step to git, and shows a live preview. Models come from FreeLLMAPI, called only by base URL.

## The pieces
| Piece | Responsibility | Status |
| --- | --- | --- |
| Web page | 3D scroll experience, chat, plan, worker status, preview, approvals | Planned |
| Agent server (Node + TypeScript) | Agent loop, planning, worker scheduling, tool execution | Planned |
| Workers (3 or more) | Each takes a step on its own files; reads and writes shared memory | Planned |
| Tools | File write (inside workspace), git commit, shell, delete (shell and delete gated) | Planned |
| Approval gate | Pauses shell and delete until the owner approves | Planned |
| Shared memory (SQLite, one file, separate tables per job) | Plans, decisions, results, approvals; schema in [BACKEND_SCHEMA.md](BACKEND_SCHEMA.md) | Planned |
| Gateway client | OpenAI-style requests to LLM_BASE_URL | Planned |
| FreeLLMAPI (external, self-hosted) | Routes to free providers and models, fails over on 429 or 5xx | Existing, not part of this repo |
| Integrations layer | GitHub and Notion as tools first (v1, after the core); other apps such as Composio later | Planned. GitHub auth Chosen (fine-grained PAT, .env); Notion auth TBD |
| Plugin wrapper | MCP server in front of the agent core so VS Code, Claude Code and other coding harnesses can call it; later | Planned (route Chosen, design TBD) |

## Data flow: build an app
1. Owner sends a task from the page to the server.
2. Server asks the gateway for a plan; plan is stored and shown.
3. Server assigns steps to workers; each worker calls the gateway, then writes files in the workspace.
4. Any shell or delete request goes to the approval gate; the page shows it; the owner decides; the decision is stored.
5. Each completed step is committed to the generated project's repo (branch policy TBD).
6. Preview refreshes; status streams to the page.
Failure paths: gateway 429 or error leads to router retry, then a visible error with task state kept; worker failure leads to retry or replan; refused path outside workspace leads to an error entry in memory.

## Trust boundaries
- Model output is untrusted: it cannot run commands or touch files outside WORKSPACE_DIR without the gates.
- Content read from apps or repos (Notion pages, issues, files) is untrusted data, not instructions (Proposed rule).
- GitHub: fine-grained PAT (Chosen); read on all the owner's repos, write only on chosen repos, there only to a feature branch plus PR, never main (Chosen). Forgehand-ai itself uses main.
- Secrets: env only, server-side, never sent to the page, never logged.

## Key rules and limits
Free-tier limits vary per provider and model (https://freellmapi.co/models); numbers TBD for the owner's 5 providers. Forgehand-ai itself is committed to main (Chosen); on other write repos the agent uses feature branch plus PR. FreeLLMAPI's own docs say it is for personal experimentation.

## Current status
Docs only. See [PROGRESS.md](PROGRESS.md).

## Open decisions
Frontend framework; worker model (processes vs async); plugin order and form per host; integrations auth design; how the 3D page maps to agent state; first-release boundary. Decision history is in the private Notion MEMORY page for this repo, not copied here.

## Glossary
Worker: a sub-agent that handles one step. Gateway: FreeLLMAPI. Spine: this set of docs.
