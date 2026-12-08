# PRD: Product Requirements

Status labels used in every doc: Verified, Chosen, Proposed, Planned, Assumption, TBD, Blocked. Nothing in Forgehand is built yet unless a doc says Verified.

| Field | Content |
| --- | --- |
| App Name | Forgehand (repo: Forgehand-ai). Chosen. |
| Tagline | TBD |
| Problem | Chosen (owner's goal): one personal AI agent that can plan and build small apps using only free LLM models, with several sub-agents working together. Free models have per-provider limits, so the agent has to work with a router instead of one paid API. |
| Target User | Chosen: just the owner. No public users in v1. |
| Core Features (Must Have) | FR-001 Chat page where the owner gives the agent a task. FR-002 Agent plans first, then writes files, with a live preview of the result. FR-003 One git commit per step. FR-004 At least 3 sub-agents (workers) can run at once. FR-005 Shared memory between workers, stored in SQLite. FR-006 Asks the owner before running shell commands or deleting files. FR-007 Talks to the model gateway (FreeLLMAPI) by base URL only. FR-008 3D, scroll-animated web page that makes the agent feel alive. All Chosen by the owner in the interview; details are Proposed until reviewed. |
| Nice to Have | Connect to the owner's GitHub so the agent can work directly on his repos. GitHub and Notion are the first integrations in v1 (Chosen by the owner, after the core works). GitHub auth is Chosen (fine-grained personal access token (read on all repos, write on chosen repos only), kept in .env). Notion auth is TBD and blocks Notion. Later: more apps through the same integrations layer, such as Composio (owner's words: "numerous apps like notion, composio and more"); list TBD. Ship the agent as a plugin for another tool (owner's words: "make it as a plugin if possible"); hosts named by the owner: VS Code, Claude Code and other coding harnesses. Model picker (Proposed). |
| Out of Scope | Public users and accounts (Chosen). Bundling FreeLLMAPI inside this repo (Chosen: base URL only). Anything not listed above: TBD. |
| User Stories | As the owner, I want to type a task in the chat so that the agent plans it and builds it. As the owner, I want to see a live preview while files are written so that I can judge progress. As the owner, I want a git commit per step so that I can undo any step. As the owner, I want 3 or more workers so that independent parts of a task run in parallel. As the owner, I want a prompt before shell commands or deletes so that the agent cannot damage my files. As the owner, I want a page that feels alive so that the agent feels like a presence, not a form. |
| Success Metrics | TBD. The owner has not given any. Proposed starting test (from the prep notes, not yet approved): same small app task and follow-up edit on one agent vs two or three workers, compared on tests, manual fixes, elapsed time, model calls and 429 errors. |

## Product outcome and release boundary
- Desired outcome (Chosen): the owner describes an app, the agent plans, builds, previews and commits it in a local folder, asking before risky actions.
- Build order (Chosen, owner: "we'll build the working core first"): FR-001 to FR-007 working with a plain page first. Then GitHub and Notion integrations (v1, owner: "for v1, we'll first connect GitHub and notion"). The 3D scroll page (FR-008) comes after the core. Whether FR-008 counts as part of v1: TBD.
- Non-goals: public hosting of the backend and agent, multi-user, bundling the gateway.
- Delivery surfaces (Chosen, owner): the frontend is an installable PWA on mobile and desktop, alongside the website and the MCP plugin. Single user, the owner.
- Backend and agent stay on the owner's PC for v1 (Chosen). A hosted backend is a later option; it could only work through GitHub repos and would hold keys on a server.
- Later (Proposed): reach the PC backend from his phone away from home through a private link such as Tailscale, never a public tunnel.
- Away mode (Chosen, later feature): the website lets the owner paste any model's API key, stored only in his browser, and calls providers directly, so he can use it away from his PC. It keeps all features (planner, sub-agents, shared memory, GitHub, Notion) except local folder editing, which needs the PC backend. Use only on his own devices. TBD: how the agent loop and shared memory run in the browser (for example IndexedDB or sqlite-wasm), which providers allow direct browser calls (CORS), and how the key is stored safely.
- Fetch models (Chosen requirement): the main chat screen has a Fetch models button and a clearly visible dropdown to pick which model to work with, in both PC mode and Away mode, filled from the provider's OpenAI-compatible /v1/models. See FR-012.

## Requirements catalogue
| ID | Requirement | Priority | Status | Acceptance criteria (Proposed) |
| --- | --- | --- | --- | --- |
| FR-001 | Chat input and message history | Must | Planned | Owner sends a task and sees streamed replies. |
| FR-002 | Plan, then write files, with live preview | Must | Planned | A plan is shown before any file is written; preview refreshes after each step. |
| FR-003 | One git commit per step | Must | Planned | Each step ends in one commit with a readable message. Which branch generated projects use: TBD (see Open questions). |
| FR-004 | At least 3 concurrent workers | Must | Planned | 3 workers run at once on non-overlapping files. |
| FR-005 | Shared memory in SQLite | Must | Planned | Workers read and write one decision log; survives restart. |
| FR-006 | Approval before shell or delete | Must | Planned | No shell command or delete runs without an explicit owner approval in the UI. |
| FR-007 | Gateway by base URL | Must | Planned | Changing one env var points the agent at another OpenAI-compatible endpoint. |
| FR-008 | 3D scroll-animated page | Must | Planned | TBD: what "alive" means in observable terms (see Open questions). |
| FR-009 | GitHub connection to work on owner's repos | Must (v1, after core) | Planned | Chosen by the owner: read access on all his repos; write only on a few chosen repos; on those, work on a feature branch and open a PR, never touch their main. Auth Chosen: fine-grained PAT, in .env. TBD: the list of write repos. Starts after the core. |
| FR-010 | Integrations layer, first app Notion in v1; more apps later (Composio, others) | Must for Notion (v1, after core); Nice for the rest | Blocked | TBD: Notion auth method, what the agent may read or change, and approval rules for writes. |
| FR-011 | Agent usable as a plugin in a host tool | Nice (later) | Planned | Route Chosen by the owner: expose the agent as an MCP server so VS Code, Claude Code and other coding harnesses can use it. TBD: which tools it exposes, which host first, and whether a VS Code panel is also wanted. |
| FR-012 | Fetch models button and visible model dropdown on the main chat screen (PC mode and Away mode) | Must | Planned | Chosen by the owner: pick which model to work with from a clearly visible dropdown filled by fetching the provider's OpenAI-compatible /v1/models. Acceptance (Proposed): the dropdown is visible; it is populated after the fetch; it shows an error state if the fetch fails. Reason: the owner's earlier TensorEngine Fetch models showed no dropdown. |
| FR-013 | Side navigation on the website | Must | Planned | Chosen by the owner: a ChatGPT-style, collapsible side navigation with chat history and links to API keys, Settings, Integrations and more. Sections beyond those three: TBD. Design stays TBD; the button spec in DESIGN.md applies to every button. |

Repo workflow for this project (Chosen by the owner: "don't create a new branch, work in main itself"): Forgehand-ai changes, including these docs, are committed to main, no new branch. This applies to the Forgehand-ai repo itself; it does not change the FR-009 rule for other repos.

## Non-functional requirements
- Privacy: no keys in the repo; env var names only (Chosen rule).
- Performance, accessibility, browser support: TBD. No numeric targets given.
- Cost: free models only (Chosen). Limits are per provider and model, so no single rate figure applies (Verified: https://freellmapi.co/models).

## Assumptions and risks
| Item | Impact if wrong | Check |
| --- | --- | --- |
| Free models are good enough to plan and write code (Assumption) | Output quality too low | Run the single vs workers test on the owner's configured providers. |
| 3 workers do not hit rate limits too often (Assumption) | Many 429s, slow runs | Count 429s in the test. |
| A 3D page does not slow the machine (Assumption) | Laggy UI | Measure on the owner's PC, TBD target. |

## Open questions
1. Tagline; and is the 3D page part of v1 or a later release? (It is built after the core.) Blocks README wording.
2. Success metrics: any of your own? Blocks nothing yet.
3. What does "alive" mean for the page: idle motion, reacts to agent state, reacts to scroll, all? Blocks FR-008 acceptance criteria.
4. Is the chat itself inside the 3D page, or is the 3D page a separate landing page? Blocks APP_FLOW screens.
5. GitHub: which repos get write access (the rest are read only)? Notion: auth method, which pages or databases, read only or write? Is Composio meant as the connector hub for later apps? Blocks FR-009 (write repo list) and FR-010.
6. Plugin via MCP server (Chosen). Which tools does the MCP server expose (whole agent as one task tool, or smaller tools), which host first, and is it after v1? Blocks FR-011 and the server/web split.
7. Names of the 3 extra providers beyond NVIDIA and OpenRouter. Blocks nothing, needed for the rate-limit table.
8. Branch policy for projects the agent generates in the workspace folder (commit to main, or a branch)? Blocks FR-003 details.
