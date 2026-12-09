import express, { type Express } from "express";
import { loadConfig, type ForgehandConfig } from "./config.js";
import type { SqliteDatabase } from "./db/connection.js";

export function createApp(
  db: SqliteDatabase,
  config: ForgehandConfig = loadConfig()
): Express {
  const app = express();
  app.get("/health", (_req, res) => {
    let dbStatus = "ok";
    try {
      db.prepare("SELECT 1").get();
    } catch {
      dbStatus = "error";
    }
    res.json({
      status: "ok",
      service: "forgehand",
      maxWorkers: config.maxWorkers,
      db: dbStatus,
    });
  });
  return app;
}
