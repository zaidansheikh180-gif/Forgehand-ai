import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { loadConfig, type ForgehandConfig } from "./config.js";
import type { SqliteDatabase } from "./db/connection.js";
import {
  createGatewayClient,
  GatewayConfigError,
  GatewayError,
  type GatewayClient,
} from "./gateway/client.js";
import { PAGE_HTML } from "./page.js";

export type GatewayFactory = () => GatewayClient;

export function createApp(
  db: SqliteDatabase,
  config: ForgehandConfig = loadConfig(),
  gatewayFactory: GatewayFactory = () =>
    createGatewayClient({ baseUrl: config.llmBaseUrl, apiKey: config.llmApiKey })
): Express {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  // Pinned origin + Host check: only this server's own loopback page may call it.
  app.use((req: Request, res: Response, next: NextFunction) => {
    const port = req.socket.localPort;
    const allowed = [`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`];
    const host = req.headers.host ?? "";
    const origin = req.headers.origin;
    const hostOk = allowed.includes(host);
    const originOk = origin === undefined || allowed.some((h) => origin === `http://${h}`);
    if (!hostOk || !originOk) {
      res.status(403).json({ error: "forbidden origin" });
      return;
    }
    next();
  });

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

  app.get("/", (_req, res) => {
    res.type("html").send(PAGE_HTML);
  });

  function sendError(res: Response, err: unknown): void {
    if (err instanceof GatewayConfigError) {
      res.status(503).json({ error: err.message });
    } else if (err instanceof GatewayError) {
      if (err.retryAfterSeconds !== null) res.setHeader("retry-after", String(err.retryAfterSeconds));
      res.status(err.statusCode === 429 ? 429 : 502).json({ error: err.message });
    } else {
      res.status(500).json({ error: "internal error" });
    }
  }

  app.get("/api/models", async (_req, res) => {
    try {
      res.json({ models: await gatewayFactory().listModels() });
    } catch (err) {
      sendError(res, err);
    }
  });

  // Plain prompt test: sends ONLY the typed prompt to the provider (no stored memory).
  app.post("/api/chat", async (req, res) => {
    const { model, prompt } = (req.body ?? {}) as { model?: unknown; prompt?: unknown };
    if (typeof model !== "string" || !model || typeof prompt !== "string" || !prompt.trim()) {
      res.status(400).json({ error: "model and prompt are required" });
      return;
    }
    try {
      const stream = await gatewayFactory().chatStream({
        model,
        messages: [{ role: "user", content: prompt }],
      });
      res.status(200).type("text/plain");
      if (stream.routedVia) res.setHeader("x-routed-via", stream.routedVia);
      for await (const d of stream.deltas) res.write(d);
      res.end();
    } catch (err) {
      if (res.headersSent) res.end();
      else sendError(res, err);
    }
  });

  return app;
}
