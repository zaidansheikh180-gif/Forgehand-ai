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
import { createAgentTask, runAgentTask } from "./agent/loop.js";
import { installAuth } from "./auth.js";
import { getTask, listSteps } from "./db/store.js";

export type GatewayFactory = () => GatewayClient;

export function createApp(
  db: SqliteDatabase,
  config: ForgehandConfig = loadConfig(),
  gatewayFactory: GatewayFactory = () =>
    createGatewayClient({ baseUrl: config.llmBaseUrl, apiKey: config.llmApiKey })
): Express {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  // Pinned origin + Host check: only loopback, or the one configured public host, may call it.
  const publicHost = config.authPassword ? config.publicHost : undefined;
  if (publicHost) app.set("trust proxy", 1);
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path === "/health") {
      next();
      return;
    }
    const port = req.socket.localPort;
    const allowed = [`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`];
    const origins = allowed.map((h) => `http://${h}`);
    if (publicHost) {
      allowed.push(publicHost);
      origins.push(`https://${publicHost}`);
    }
    const host = req.headers.host ?? "";
    const origin = req.headers.origin;
    const hostOk = allowed.includes(host);
    const originOk = origin === undefined || origins.includes(origin);
    if (!hostOk || !originOk) {
      res.status(403).json({ error: "forbidden origin" });
      return;
    }
    next();
  });

  app.use(express.urlencoded({ extended: false, limit: "4kb" }));
  if (config.authPassword) {
    if (!config.sessionSecret) throw new Error("SESSION_SECRET is required when AUTH_PASSWORD is set");
    installAuth(app, {
      password: config.authPassword,
      secret: config.sessionSecret,
      secureCookie: Boolean(publicHost),
    });
  } else {
    app.post("/logout", (_req, res) => res.redirect(303, "/"));
  }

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

  // Start an agent task. Runs in the background; poll GET /api/tasks/:id.
  app.post("/api/tasks", (req, res) => {
    const { model, prompt, project } = (req.body ?? {}) as {
      model?: unknown;
      prompt?: unknown;
      project?: unknown;
    };
    if (typeof model !== "string" || !model || typeof prompt !== "string" || !prompt.trim()) {
      res.status(400).json({ error: "model and prompt are required" });
      return;
    }
    if (!config.workspaceDir) {
      res.status(503).json({ error: "WORKSPACE_DIR is not set" });
      return;
    }
    try {
      const gateway = gatewayFactory();
      const deps = { db, gateway, model, workspaceDir: config.workspaceDir };
      const name = typeof project === "string" && project.trim() ? project : prompt.slice(0, 40);
      const { taskId, projectDir } = createAgentTask(deps, { projectName: name, prompt });
      void runAgentTask(deps, taskId, projectDir).catch(() => undefined);
      res.status(202).json({ taskId });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get("/api/tasks/:id", (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const task = Number.isFinite(id) ? getTask(db, id) : null;
    if (!task) {
      res.status(404).json({ error: "task not found" });
      return;
    }
    res.json({ taskId: task.id, status: task.status, steps: listSteps(db, task.id) });
  });

  return app;
}
