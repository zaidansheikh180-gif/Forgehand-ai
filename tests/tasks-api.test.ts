import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { createApp } from "../server/app.js";
import { loadConfig } from "../server/config.js";
import type { GatewayClient } from "../server/gateway/client.js";
import { createTempDb } from "./helpers.js";

const replies = [
  JSON.stringify({ steps: [{ description: "one", files: ["a.txt"] }] }),
  JSON.stringify({ files: [{ path: "a.txt", content: "hello" }] }),
];
const fake: GatewayClient = {
  async listModels() {
    return [];
  },
  async chat() {
    return { text: replies.shift() ?? "", routedVia: "p/m", statusCode: 200, durationMs: 1 };
  },
  async chatStream() {
    throw new Error("unused");
  },
};

async function withApp(workspaceDir: string | undefined, run: (base: string) => Promise<void>) {
  const t = createTempDb();
  const config = { ...loadConfig({}), workspaceDir };
  const app = createApp(t.db, config, () => fake);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  try {
    await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  } finally {
    await new Promise((r) => server.close(r));
    t.cleanup();
  }
}

const post = (base: string, body: unknown) =>
  fetch(base + "/api/tasks", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

test("POST /api/tasks validates input and needs WORKSPACE_DIR", async () => {
  await withApp(undefined, async (base) => {
    assert.equal((await post(base, { model: "m" })).status, 400);
    assert.equal((await post(base, { model: "m", prompt: "x" })).status, 503);
  });
});

test("POST /api/tasks runs the loop and GET reports status", async () => {
  const ws = mkdtempSync(join(tmpdir(), "forgehand-api-"));
  try {
    await withApp(ws, async (base) => {
      const r = await post(base, { model: "m", prompt: "make a file", project: "demo" });
      assert.equal(r.status, 202);
      const { taskId } = (await r.json()) as { taskId: number };
      let status = "";
      for (let i = 0; i < 50 && status !== "done"; i++) {
        await new Promise((x) => setTimeout(x, 20));
        status = ((await (await fetch(`${base}/api/tasks/${taskId}`)).json()) as { status: string }).status;
      }
      assert.equal(status, "done");
      assert.equal(readFileSync(join(ws, "demo", "a.txt"), "utf8"), "hello");
      assert.equal((await fetch(base + "/api/tasks/999")).status, 404);
      assert.equal((await fetch(base + "/api/tasks/abc")).status, 404);
    });
  } finally {
    rmSync(ws, { recursive: true, force: true });
  }
});
