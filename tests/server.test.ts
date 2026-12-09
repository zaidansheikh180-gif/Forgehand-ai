import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { createApp } from "../server/app.js";
import { createTempDb } from "./helpers.js";

test("server binds to loopback by default", async () => {
  const temp = createTempDb();
  const app = createApp(temp.db);
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address() as AddressInfo;
    assert.equal(address.address, "127.0.0.1");
  } finally {
    server.close();
    temp.cleanup();
  }
});

test("health endpoint reports database status", async () => {
  const temp = createTempDb();
  const app = createApp(temp.db);
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(response.status, 200);
    const body = (await response.json()) as {
      status: string;
      service: string;
      db: string;
    };
    assert.equal(body.status, "ok");
    assert.equal(body.service, "forgehand");
    assert.equal(body.db, "ok");
  } finally {
    server.close();
    temp.cleanup();
  }
});
