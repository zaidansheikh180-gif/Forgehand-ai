import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import {
  createGatewayClient,
  GatewayError,
  GatewayConfigError,
} from "../server/gateway/client.js";
import { buildTaskMessages } from "../server/gateway/prompt.js";
import { createTempDb } from "./helpers.js";
import {
  appendMemoryEntry,
  createProject,
  createStep,
  createTask,
  listModelCalls,
  recordModelCall,
} from "../server/db/store.js";

type Handler = (req: IncomingMessage, res: ServerResponse, body: string) => void;

async function withServer(
  handler: Handler,
  run: (baseUrl: string) => Promise<void>
): Promise<void> {
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => handler(req, res, body));
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as AddressInfo;
  try {
    await run(`http://127.0.0.1:${port}/v1`);
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
  }
}

test("client requires a base URL and key", () => {
  assert.throws(() => createGatewayClient({ baseUrl: undefined, apiKey: "k" }), GatewayConfigError);
  assert.throws(() => createGatewayClient({ baseUrl: "http://x/v1", apiKey: undefined }), GatewayConfigError);
});

test("listModels sends bearer key and returns ids", async () => {
  let auth = "";
  let path = "";
  await withServer(
    (req, res) => {
      auth = String(req.headers.authorization);
      path = String(req.url);
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ data: [{ id: "model-a" }, { id: "model-b" }] }));
    },
    async (baseUrl) => {
      const client = createGatewayClient({ baseUrl: baseUrl + "/", apiKey: "secret-key" });
      const models = await client.listModels();
      assert.deepEqual(models, ["model-a", "model-b"]);
    }
  );
  assert.equal(auth, "Bearer secret-key");
  assert.equal(path, "/v1/models");
});

test("listModels strips the models/ prefix some providers add", async () => {
  await withServer(
    (_req, res) => {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ data: [{ id: "models/gemini-x" }, { id: "plain" }] }));
    },
    async (baseUrl) => {
      const client = createGatewayClient({ baseUrl, apiKey: "k" });
      assert.deepEqual(await client.listModels(), ["gemini-x", "plain"]);
    }
  );
});

test("chat returns text and X-Routed-Via", async () => {
  let sent: { model?: string; stream?: boolean; messages?: unknown[] } = {};
  await withServer(
    (req, res, body) => {
      sent = JSON.parse(body);
      res.setHeader("content-type", "application/json");
      res.setHeader("X-Routed-Via", "openrouter/some-model");
      res.end(JSON.stringify({ choices: [{ message: { content: "hello" } }] }));
    },
    async (baseUrl) => {
      const client = createGatewayClient({ baseUrl, apiKey: "k" });
      const r = await client.chat({ model: "auto", messages: [{ role: "user", content: "hi" }] });
      assert.equal(r.text, "hello");
      assert.equal(r.routedVia, "openrouter/some-model");
      assert.equal(r.statusCode, 200);
      assert.ok(r.durationMs >= 0);
    }
  );
  assert.equal(sent.model, "auto");
  assert.equal(sent.stream, false);
});

test("chatStream yields deltas, ignores keepalives, reports routedVia", async () => {
  await withServer(
    (_req, res) => {
      res.setHeader("content-type", "text/event-stream");
      res.setHeader("X-Routed-Via", "nvidia/x");
      res.write(": keepalive\n\n");
      res.write('data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n');
      // split an event across two writes
      res.write('data: {"choices":[{"delta":{"con');
      res.write('tent":"lo"}}]}\n\n');
      res.write('data: {"choices":[{"delta":{}}]}\n\n');
      res.end("data: [DONE]\n\n");
    },
    async (baseUrl) => {
      const client = createGatewayClient({ baseUrl, apiKey: "k" });
      const stream = await client.chatStream({ model: "auto", messages: [{ role: "user", content: "hi" }] });
      let text = "";
      for await (const d of stream.deltas) text += d;
      assert.equal(text, "Hello");
      assert.equal(stream.routedVia, "nvidia/x");
      assert.equal(stream.statusCode, 200);
    }
  );
});

test("429 raises a rate-limited GatewayError with retry-after", async () => {
  await withServer(
    (_req, res) => {
      res.statusCode = 429;
      res.setHeader("retry-after", "7");
      res.end("slow down");
    },
    async (baseUrl) => {
      const client = createGatewayClient({ baseUrl, apiKey: "secret-key" });
      await assert.rejects(
        client.chat({ model: "auto", messages: [{ role: "user", content: "hi" }] }),
        (err: unknown) => {
          assert.ok(err instanceof GatewayError);
          assert.equal(err.statusCode, 429);
          assert.equal(err.rateLimited, true);
          assert.equal(err.retryAfterSeconds, 7);
          assert.ok(!err.message.includes("secret-key"));
          return true;
        }
      );
    }
  );
});

test("5xx and streaming errors raise GatewayError, not rate-limited", async () => {
  await withServer(
    (_req, res) => {
      res.statusCode = 502;
      res.end("bad gateway");
    },
    async (baseUrl) => {
      const client = createGatewayClient({ baseUrl, apiKey: "k" });
      const req = { model: "auto", messages: [{ role: "user" as const, content: "hi" }] };
      await assert.rejects(client.chat(req), (e: unknown) => e instanceof GatewayError && e.statusCode === 502 && !e.rateLimited);
      await assert.rejects(client.chatStream(req), (e: unknown) => e instanceof GatewayError && e.statusCode === 502);
      await assert.rejects(client.listModels(), (e: unknown) => e instanceof GatewayError);
    }
  );
});

test("network failure and timeout raise GatewayError", async () => {
  const dead = createGatewayClient({ baseUrl: "http://127.0.0.1:1/v1", apiKey: "k" });
  await assert.rejects(dead.listModels(), GatewayError);
  await withServer(
    () => {
      /* never respond */
    },
    async (baseUrl) => {
      const client = createGatewayClient({ baseUrl, apiKey: "k", timeoutMs: 100 });
      await assert.rejects(client.listModels(), (e: unknown) => e instanceof GatewayError && e.statusCode === 0);
    }
  );
});

test("buildTaskMessages uses only the task's own memory and prompt", () => {
  const t = createTempDb();
  try {
    const p = createProject(t.db, { name: "p", folderPath: "/w/p" });
    const a = createTask(t.db, { projectId: p, prompt: "make a todo app" });
    const b = createTask(t.db, { projectId: p, prompt: "other task" });
    appendMemoryEntry(t.db, { taskId: a, kind: "decision", body: "use plain html" });
    appendMemoryEntry(t.db, { taskId: b, kind: "note", body: "SECRET-OTHER-TASK" });
    const msgs = buildTaskMessages(t.db, a, "plan the files");
    const all = JSON.stringify(msgs);
    assert.ok(all.includes("use plain html"));
    assert.ok(all.includes("plan the files"));
    assert.ok(!all.includes("SECRET-OTHER-TASK"));
    assert.ok(!all.includes("other task"));
    assert.equal(msgs[0]?.role, "system");
    assert.equal(msgs[msgs.length - 1]?.role, "user");
  } finally {
    t.cleanup();
  }
});

test("recordModelCall stores metadata only", () => {
  const t = createTempDb();
  try {
    const p = createProject(t.db, { name: "p", folderPath: "/w/p" });
    const task = createTask(t.db, { projectId: p, prompt: "x" });
    const s = createStep(t.db, { taskId: task, description: "d" });
    recordModelCall(t.db, { stepId: s, routedVia: "or/x", statusCode: 200, durationMs: 12 });
    recordModelCall(t.db, { stepId: s, routedVia: null, statusCode: 429, durationMs: 3 });
    const rows = listModelCalls(t.db, s);
    assert.equal(rows.length, 2);
    assert.equal(rows[0]?.routedVia, "or/x");
    assert.equal(rows[1]?.statusCode, 429);
    assert.equal(rows[1]?.routedVia, null);
  } finally {
    t.cleanup();
  }
});
