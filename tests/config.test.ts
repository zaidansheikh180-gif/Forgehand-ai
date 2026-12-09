import { test } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../server/config.js";

test("loadConfig applies documented defaults", () => {
  const config = loadConfig({} as NodeJS.ProcessEnv);
  assert.equal(config.maxWorkers, 3);
  assert.equal(config.dbPath, "data/forgehand.db");
  assert.equal(config.port, 3100);
  assert.equal(config.llmBaseUrl, undefined);
});

test("loadConfig reads env values", () => {
  const config = loadConfig({
    LLM_BASE_URL: "http://localhost:3001/v1",
    MAX_WORKERS: "5",
  } as unknown as NodeJS.ProcessEnv);
  assert.equal(config.llmBaseUrl, "http://localhost:3001/v1");
  assert.equal(config.maxWorkers, 5);
});

test("loadConfig defaults host to loopback", () => {
  const config = loadConfig({} as NodeJS.ProcessEnv);
  assert.equal(config.host, "127.0.0.1");
});

test("loadConfig reads a HOST override", () => {
  const config = loadConfig({
    HOST: "0.0.0.0",
  } as unknown as NodeJS.ProcessEnv);
  assert.equal(config.host, "0.0.0.0");
});

test("empty env values (as in a copied .env.example) fall back to safe defaults", () => {
  const c = loadConfig({ HOST: "", PORT: "", DB_PATH: "", MAX_WORKERS: "" });
  assert.equal(c.host, "127.0.0.1");
  assert.equal(c.port, 3100);
  assert.equal(c.dbPath, "data/forgehand.db");
  assert.equal(c.maxWorkers, 3);
});
