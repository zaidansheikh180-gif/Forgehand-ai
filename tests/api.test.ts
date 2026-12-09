import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { createApp } from "../server/app.js";
import { loadConfig } from "../server/config.js";
import { GatewayConfigError, GatewayError, type GatewayClient } from "../server/gateway/client.js";
import { createTempDb } from "./helpers.js";

const fake: GatewayClient = {
  async listModels() {
    return ["m1", "m2"];
  },
  async chat() {
    throw new Error("unused");
  },
  async chatStream(req) {
    if (req.model === "limited") throw new GatewayError("Gateway returned 429", 429, 5);
    async function* d() {
      yield "Hi ";
      yield "there";
    }
    return { deltas: d(), routedVia: "p/m", statusCode: 200 };
  },
};

async function withApp(
  gateway: GatewayClient | null,
  run: (base: string, port: number) => Promise<void>
) {
  const t = createTempDb();
  const config = { ...loadConfig({}), port: 0 };
  const app = createApp(t.db, config, () => {
    if (!gateway) throw new GatewayConfigError("LLM_BASE_URL is not set");
    return gateway;
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const port = (server.address() as AddressInfo).port;
  config.port = port;
  try {
    await run(`http://127.0.0.1:${port}`, port);
  } finally {
    await new Promise((r) => server.close(r));
    t.cleanup();
  }
}

test("GET / serves the page with a models button", async () => {
  await withApp(fake, async (base) => {
    const r = await fetch(base + "/");
    assert.equal(r.status, 200);
    const html = await r.text();
    assert.ok(html.includes("Fetch models"));
    assert.ok(html.includes("<select"));
  });
});

test("GET /api/models returns the list", async () => {
  await withApp(fake, async (base) => {
    const r = await fetch(base + "/api/models");
    assert.deepEqual(await r.json(), { models: ["m1", "m2"] });
  });
});

test("missing gateway config gives a clear 503, not a crash", async () => {
  await withApp(null, async (base) => {
    const r = await fetch(base + "/api/models");
    assert.equal(r.status, 503);
  });
});

test("POST /api/chat streams text and sets X-Routed-Via", async () => {
  await withApp(fake, async (base) => {
    const r = await fetch(base + "/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: "m1", prompt: "hello" }),
    });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("x-routed-via"), "p/m");
    assert.equal(await r.text(), "Hi there");
  });
});

test("429 from gateway is passed through with retry-after", async () => {
  await withApp(fake, async (base) => {
    const r = await fetch(base + "/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: "limited", prompt: "hello" }),
    });
    assert.equal(r.status, 429);
    assert.equal(r.headers.get("retry-after"), "5");
  });
});

test("chat validates input", async () => {
  await withApp(fake, async (base) => {
    const r = await fetch(base + "/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: "", prompt: "" }),
    });
    assert.equal(r.status, 400);
  });
});

test("foreign Origin is rejected, pinned origin is allowed", async () => {
  await withApp(fake, async (base, port) => {
    const bad = await fetch(base + "/api/models", { headers: { origin: "https://evil.example" } });
    assert.equal(bad.status, 403);
    const ok = await fetch(base + "/api/models", { headers: { origin: `http://localhost:${port}` } });
    assert.equal(ok.status, 200);
    const ok2 = await fetch(base + "/api/models", { headers: { origin: `http://127.0.0.1:${port}` } });
    assert.equal(ok2.status, 200);
  });
});

test("foreign Host header is rejected (DNS rebinding guard)", async () => {
  await withApp(fake, async (_base, port) => {
    const { request } = await import("node:http");
    const status = await new Promise<number>((resolve, reject) => {
      const req = request(
        { host: "127.0.0.1", port, path: "/api/models", headers: { host: "evil.example" } },
        (res) => {
          res.resume();
          resolve(res.statusCode ?? 0);
        }
      );
      req.on("error", reject);
      req.end();
    });
    assert.equal(status, 403);
  });
});
