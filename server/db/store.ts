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
