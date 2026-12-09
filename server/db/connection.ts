import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import DatabaseConstructor from "better-sqlite3";

export type SqliteDatabase = DatabaseConstructor.Database;

export function openDatabase(dbPath: string): SqliteDatabase {
  const absolutePath = resolve(dbPath);
  mkdirSync(dirname(absolutePath), { recursive: true });
  const db = new DatabaseConstructor(absolutePath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  return db;
}
