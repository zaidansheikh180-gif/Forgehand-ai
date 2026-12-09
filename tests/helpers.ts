import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase, type SqliteDatabase } from "../server/db/connection.js";
import { runMigrations } from "../server/db/migrate.js";

export interface TempDb {
  db: SqliteDatabase;
  path: string;
  cleanup: () => void;
}

export function createTempDb(): TempDb {
  const dir = mkdtempSync(join(tmpdir(), "forgehand-test-"));
  const path = join(dir, "forgehand-test.db");
  const db = openDatabase(path);
  runMigrations(db);
  return {
    db,
    path,
    cleanup() {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
