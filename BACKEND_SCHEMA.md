# BACKEND_SCHEMA: Data Model and Access

Implemented in Phase 2 (TASK-002, 2026-12-09): SQLite file via better-sqlite3 (Chosen), one database file (Chosen), numbered SQL migrations in server/db/migrations applied by server/db/migrate.ts and tracked in schema_migrations. Columns below match migration 001_init.sql. Memory access is an ordered log (Chosen: no full-text search for v1; a vector store stays a later option only if plain search stops being enough).

| Field | Content |
| --- | --- |
| Table: projects (DATA-001) | id integer PK; name text; folder_path text; branch text; created_at text. Implemented (001). |
| Table: tasks (DATA-002) | id integer PK; project_id FK projects; prompt text; status text; created_at text. Implemented (001). |
| Table: steps (DATA-003) | id integer PK; task_id FK tasks; worker_id text; description text; status text; commit_sha text null; created_at text. Implemented (001). |
| Table: memory_entries (DATA-004) | id integer PK; task_id FK tasks; worker_id text; kind text (decision, note, result); body text; created_at text. Implemented (001). Append-only enforced by database triggers that abort any UPDATE or DELETE. |
| Table: approvals (DATA-005) | id integer PK; step_id FK steps; action text (shell, delete); target text; decision text; decided_at text. Implemented (001); store functions arrive with the approval gate (Phase 5). |
| Table: model_calls (DATA-006) | id integer PK; step_id FK steps; routed_via text null; status_code integer; duration_ms integer; created_at text. Implemented (001); store functions arrive with the gateway client (Phase 4). |
| Relationships | projects 1-N tasks; tasks 1-N steps; tasks 1-N memory_entries; steps 1-N approvals; steps 1-N model_calls. |
| Auth Provider | None (single local user). |
| Row Level Security | Not applicable: SQLite, one user. |
| User Roles | One role: owner. |
| File Storage | Generated projects live in a local workspace folder (WORKSPACE_DIR), each its own git repo. Not in this repo. |
| Sensitive Fields | API keys and app tokens are never stored in these tables. Prompts and generated code may be private to the owner; DB file is gitignored. |

## Indexes
Implemented (001): idx_steps_task_id on steps(task_id); idx_memory_entries_task_created on memory_entries(task_id, created_at).

## Invariants
memory_entries are never updated or deleted (enforced by triggers). A step with a commit_sha has exactly one commit. No approval row, no shell or delete.

## Minimal-context rule (Chosen, 2026-12-09)
The only memory read path is getTaskContext(taskId) in server/db/store.ts: it returns that task's entries only, newest first capped at DEFAULT_CONTEXT_LIMIT (50) and ordered chronologically, with an explicit limit parameter for smaller prompts. No global or cross-task read exists in the store. The gateway client (Phase 4) must build provider prompts only from task-scoped queries, so providers receive only the context a task needs.

## API endpoints
The server binds to loopback (127.0.0.1 by default, HOST env override) and exposes GET /health with a db status field. Agent HTTP/WebSocket interface for the web page: TBD (Phase 7). The gateway API it calls is documented by FreeLLMAPI: https://github.com/tashfeenahmed/freellmapi.

## Integrations data
GitHub token: in .env, not in the database (Chosen). Notion token location: TBD (Proposed: also .env). Other apps later.

## Migration and rollback
Implemented: numbered .sql files in server/db/migrations, applied in name order inside a transaction and recorded in schema_migrations; re-running is a no-op. The build copies migration files into dist. DB_PATH (default data/forgehand.db, gitignored) is rebuildable from scratch for a personal tool. Connection pragmas: WAL, foreign_keys ON, busy_timeout 5000.

## Open questions
1. Does shared memory need search, or is an ordered log enough? Settled 2026-12-09: ordered log, no full-text search for v1 (Chosen).
2. Keep full chat history, or only plans and decisions? Settled 2026-12-09: plans and decisions only for now; a chat-history table is deferred until the chat page (FR-001) needs one (Chosen).
3. Is one SQLite file enough, or should any job get its own store from the start? Settled 2026-12-09: one SQLite file (Chosen).
4. Notion auth method and token location? Blocks Notion work only.
