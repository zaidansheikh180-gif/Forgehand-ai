import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { SqliteDatabase } from "./connection.js";

const MIGRATIONS_DIR = fileURLToPath(new URL("./migrations/", import.meta.url));

const CREATE_SCHEMA_MIGRATIONS = `
  CREATE TABLE IF NOT EXISTS schema_migrations (
    id integer PRIMARY KEY,
    name text NOT NULL UNIQUE,
    applied_at text NOT NULL
  )
`;

export function runMigrations(db: SqliteDatabase): string[] {
  db.exec(CREATE_SCHEMA_MIGRATIONS);
  const appliedRows = db
    .prepare("SELECT name FROM schema_migrations")
    .all() as Array<{ name: string }>;
  const applied = new Set(appliedRows.map((row) => row.name));
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  const appliedNow: string[] = [];
  const record = db.prepare(
    "INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)"
  );
  for (const file of files) {
    if (applied.has(file)) {
      continue;
    }
    const sql = readFileSync(join(MIGRATIONS_DIR, file), "utf8");
    db.transaction(() => {
      db.exec(sql);
      record.run(file, new Date().toISOString());
    })();
    appliedNow.push(file);
  }
  return appliedNow;
}
