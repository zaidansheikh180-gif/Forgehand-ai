import type { SqliteDatabase } from "./connection.js";

export type MemoryKind = "decision" | "note" | "result";

export interface MemoryEntry {
  id: number;
  taskId: number;
  workerId: string | null;
  kind: MemoryKind;
  body: string;
  createdAt: string;
}

export interface ProjectInput {
  name: string;
  folderPath: string;
  branch?: string | null;
}

export interface TaskInput {
  projectId: number;
  prompt: string;
  status?: string;
}

export interface StepInput {
  taskId: number;
  workerId?: string | null;
  description: string;
  status?: string;
}

export interface MemoryEntryInput {
  taskId: number;
  workerId?: string | null;
  kind: MemoryKind;
  body: string;
}

export const DEFAULT_CONTEXT_LIMIT = 50;

function nowIso(): string {
  return new Date().toISOString();
}

function insertedId(lastInsertRowid: number | bigint): number {
  return Number(lastInsertRowid);
}

export function createProject(db: SqliteDatabase, input: ProjectInput): number {
  const result = db
    .prepare(
      "INSERT INTO projects (name, folder_path, branch, created_at) VALUES (?, ?, ?, ?)"
    )
    .run(input.name, input.folderPath, input.branch ?? null, nowIso());
  return insertedId(result.lastInsertRowid);
}

export function createTask(db: SqliteDatabase, input: TaskInput): number {
  const result = db
    .prepare(
      "INSERT INTO tasks (project_id, prompt, status, created_at) VALUES (?, ?, ?, ?)"
    )
    .run(input.projectId, input.prompt, input.status ?? "pending", nowIso());
  return insertedId(result.lastInsertRowid);
}

export function createStep(db: SqliteDatabase, input: StepInput): number {
  const result = db
    .prepare(
      "INSERT INTO steps (task_id, worker_id, description, status, commit_sha, created_at) VALUES (?, ?, ?, ?, NULL, ?)"
    )
    .run(
      input.taskId,
      input.workerId ?? null,
      input.description,
      input.status ?? "pending",
      nowIso()
    );
  return insertedId(result.lastInsertRowid);
}

export function appendMemoryEntry(
  db: SqliteDatabase,
  input: MemoryEntryInput
): number {
  const result = db
    .prepare(
      "INSERT INTO memory_entries (task_id, worker_id, kind, body, created_at) VALUES (?, ?, ?, ?, ?)"
    )
    .run(input.taskId, input.workerId ?? null, input.kind, input.body, nowIso());
  return insertedId(result.lastInsertRowid);
}

export function getTaskContext(
  db: SqliteDatabase,
  taskId: number,
  limit: number = DEFAULT_CONTEXT_LIMIT
): MemoryEntry[] {
  const rows = db
    .prepare(
      "SELECT id, task_id, worker_id, kind, body, created_at FROM memory_entries WHERE task_id = ? ORDER BY id DESC LIMIT ?"
    )
    .all(taskId, limit) as Array<{
    id: number;
    task_id: number;
    worker_id: string | null;
    kind: MemoryKind;
    body: string;
    created_at: string;
  }>;
  return rows
    .map((row) => ({
      id: row.id,
      taskId: row.task_id,
      workerId: row.worker_id,
      kind: row.kind,
      body: row.body,
      createdAt: row.created_at,
    }))
    .reverse();
}

export interface ModelCallInput {
  stepId: number;
  routedVia: string | null;
  statusCode: number;
  durationMs: number;
}

export interface ModelCall extends ModelCallInput {
  id: number;
  createdAt: string;
}

/** Metadata only: no prompt, reply or key is ever stored here. */
export function recordModelCall(db: SqliteDatabase, input: ModelCallInput): number {
  const result = db
    .prepare(
      "INSERT INTO model_calls (step_id, routed_via, status_code, duration_ms, created_at) VALUES (?, ?, ?, ?, ?)"
    )
    .run(input.stepId, input.routedVia, input.statusCode, input.durationMs, nowIso());
  return insertedId(result.lastInsertRowid);
}

export function listModelCalls(db: SqliteDatabase, stepId: number): ModelCall[] {
  const rows = db
    .prepare(
      "SELECT id, step_id, routed_via, status_code, duration_ms, created_at FROM model_calls WHERE step_id = ? ORDER BY id"
    )
    .all(stepId) as Array<{
    id: number;
    step_id: number;
    routed_via: string | null;
    status_code: number;
    duration_ms: number;
    created_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    stepId: r.step_id,
    routedVia: r.routed_via,
    statusCode: r.status_code,
    durationMs: r.duration_ms,
    createdAt: r.created_at,
  }));
}

export function setTaskStatus(db: SqliteDatabase, taskId: number, status: string): void {
  db.prepare("UPDATE tasks SET status = ? WHERE id = ?").run(status, taskId);
}

export function setStepStatus(db: SqliteDatabase, stepId: number, status: string): void {
  db.prepare("UPDATE steps SET status = ? WHERE id = ?").run(status, stepId);
}

export interface TaskRow {
  id: number;
  projectId: number;
  prompt: string;
  status: string;
  createdAt: string;
}

export interface StepRow {
  id: number;
  taskId: number;
  description: string;
  status: string;
  commitSha: string | null;
}

export function getTask(db: SqliteDatabase, taskId: number): TaskRow | null {
  const r = db
    .prepare("SELECT id, project_id, prompt, status, created_at FROM tasks WHERE id = ?")
    .get(taskId) as
    | { id: number; project_id: number; prompt: string; status: string; created_at: string }
    | undefined;
  return r
    ? { id: r.id, projectId: r.project_id, prompt: r.prompt, status: r.status, createdAt: r.created_at }
    : null;
}

export function listSteps(db: SqliteDatabase, taskId: number): StepRow[] {
  const rows = db
    .prepare("SELECT id, task_id, description, status, commit_sha FROM steps WHERE task_id = ? ORDER BY id")
    .all(taskId) as Array<{
    id: number;
    task_id: number;
    description: string;
    status: string;
    commit_sha: string | null;
  }>;
  return rows.map((r) => ({
    id: r.id,
    taskId: r.task_id,
    description: r.description,
    status: r.status,
    commitSha: r.commit_sha,
  }));
}
