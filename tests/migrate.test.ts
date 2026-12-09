import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase } from "../server/db/connection.js";
import { runMigrations } from "../server/db/migrate.js";

const EXPECTED_TABLES = [
  "projects",
  "tasks",
  "steps",
  "memory_entries",
  "approvals",
  "model_calls",
];

function openTempDatabase() {
  const dir = mkdtempSync(join(tmpdir(), "forgehand-migrate-"));
  const db = openDatabase(join(dir, "migrate-test.db"));
  return {
    db,
    cleanup() {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

function tableNames(db: ReturnType<typeof openDatabase>["db"]): Set<string> {
  const rows = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all() as Array<{ name: string }>;
  return new Set(rows.map((row) => row.name));
}

test("runMigrations creates all schema tables on an empty database", () => {
  const { db, cleanup } = openTempDatabase();
  try {
    const applied = runMigrations(db);
    assert.equal(applied.length, 1);
    const names = tableNames(db);
    assert.ok(names.has("schema_migrations"), "schema_migrations table missing");
    for (const table of EXPECTED_TABLES) {
      assert.ok(names.has(table), `missing table ${table}`);
    }
  } finally {
    cleanup();
  }
});

test("runMigrations records applied migration names", () => {
  const { db, cleanup } = openTempDatabase();
  try {
    runMigrations(db);
    const rows = db
      .prepare("SELECT name FROM schema_migrations")
      .all() as Array<{ name: string }>;
    assert.deepEqual(
      rows.map((row) => row.name),
      ["001_init.sql"]
    );
  } finally {
    cleanup();
  }
});

test("runMigrations is idempotent", () => {
  const { db, cleanup } = openTempDatabase();
  try {
    const first = runMigrations(db);
    const second = runMigrations(db);
    assert.deepEqual(second, []);
    assert.equal(first.length, 1);
    const count = (
      db.prepare("SELECT COUNT(*) AS count FROM schema_migrations").get() as {
        count: number;
      }
    ).count;
    assert.equal(count, first.length);
  } finally {
    cleanup();
  }
});

test("memory_entries reject updates and deletes", () => {
  const { db, cleanup } = openTempDatabase();
  try {
    runMigrations(db);
    db.exec(
      "INSERT INTO projects (name, folder_path, branch, created_at) VALUES ('demo', '/tmp/demo', NULL, '2026-12-09T00:00:00.000Z')"
    );
    db.exec(
      "INSERT INTO tasks (project_id, prompt, status, created_at) VALUES (1, 'build a demo', 'pending', '2026-12-09T00:00:00.000Z')"
    );
    db.exec(
      "INSERT INTO memory_entries (task_id, worker_id, kind, body, created_at) VALUES (1, 'worker-1', 'decision', 'use express', '2026-12-09T00:00:00.000Z')"
    );
    assert.throws(() =>
      db.prepare("UPDATE memory_entries SET body = 'tampered'").run()
    );
    assert.throws(() => db.prepare("DELETE FROM memory_entries").run());
    const row = db
      .prepare("SELECT body FROM memory_entries WHERE id = 1")
      .get() as { body: string };
    assert.equal(row.body, "use express");
  } finally {
    cleanup();
  }
});
