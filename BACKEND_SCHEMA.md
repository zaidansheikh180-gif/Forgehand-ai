# BACKEND_SCHEMA: Data Model and Access

Nothing exists yet. Every table is Planned. Database: SQLite (Chosen). Proposed: a single SQLite file with separate tables per job (memory, plans, run logs, approvals, settings). More databases, such as a vector store for semantic memory search, are a later option only if plain search stops being enough. Not decided. Columns are a Proposed sketch for review, not a deployed schema.

| Field | Content |
| --- | --- |
| Table: projects (DATA-001) | id integer PK; name text; folder_path text; branch text; created_at text. Planned. |
| Table: tasks (DATA-002) | id integer PK; project_id FK projects; prompt text; status text; created_at text. Planned. |
| Table: steps (DATA-003) | id integer PK; task_id FK tasks; worker_id text; description text; status text; commit_sha text null; created_at text. Planned. |
| Table: memory_entries (DATA-004) | id integer PK; task_id FK tasks; worker_id text; kind text (decision, note, result); body text; created_at text. Append-only. Planned. |
| Table: approvals (DATA-005) | id integer PK; step_id FK steps; action text (shell, delete); target text; decision text; decided_at text. Planned. |
| Table: model_calls (DATA-006) | id integer PK; step_id FK steps; routed_via text null; status_code integer; duration_ms integer; created_at text. Supports the single vs workers test. Planned. |
| Relationships | projects 1-N tasks; tasks 1-N steps; tasks 1-N memory_entries; steps 1-N approvals; steps 1-N model_calls. |
| Auth Provider | None (single local user). |
| Row Level Security | Not applicable: SQLite, one user. |
| User Roles | One role: owner. |
| File Storage | Generated projects live in a local workspace folder (WORKSPACE_DIR), each its own git repo. Not in this repo. |
| Sensitive Fields | API keys and app tokens are never stored in these tables. Prompts and generated code may be private to the owner; DB file is gitignored. |

## Indexes
TBD. Proposed: steps(task_id), memory_entries(task_id, created_at).

## Invariants (Proposed)
memory_entries are never updated or deleted. A step with a commit_sha has exactly one commit. No approval row, no shell or delete.

## API endpoints
TBD. The agent server's own HTTP or WebSocket interface for the web page is not designed yet. The gateway API it calls is documented by FreeLLMAPI: https://github.com/tashfeenahmed/freellmapi.

## Integrations data
GitHub token: in .env, not in the database (Chosen). Notion token location: TBD (Proposed: also .env). Other apps later.

## Migration and rollback
TBD. Proposed: numbered SQL migration files; DB is rebuildable from scratch for a personal tool.

## Open questions
1. Does shared memory need search, or is an ordered log enough?
2. Keep full chat history, or only plans and decisions?
3. Is one SQLite file enough, or should any job get its own store from the start?
4. Notion auth method and token location? Blocks Notion work only.
