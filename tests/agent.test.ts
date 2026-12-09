import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createTempDb } from "./helpers.js";
import {
  GatewayError,
  type ChatRequest,
  type ChatResult,
  type GatewayClient,
} from "../server/gateway/client.js";
import { createAgentTask, extractJson, parsePlan, runAgentTask } from "../server/agent/loop.js";
import { resolveInside, slugify, WorkspaceError, writeProjectFile } from "../server/agent/workspace.js";
import { getTask, listModelCalls, listSteps, getTaskContext } from "../server/db/store.js";

function tmp(): string {
  return mkdtempSync(join(tmpdir(), "forgehand-ws-"));
}

function fakeGateway(replies: Array<string | GatewayError>): GatewayClient & { calls: ChatRequest[] } {
  const calls: ChatRequest[] = [];
  return {
    calls,
    async listModels() {
      return [];
    },
    async chat(req): Promise<ChatResult> {
      calls.push(req);
      const next = replies.shift();
      if (next === undefined) throw new Error("no more replies");
      if (next instanceof GatewayError) throw next;
      return { text: next, routedVia: "prov/model", statusCode: 200, durationMs: 5 };
    },
    async chatStream() {
      throw new Error("not used");
    },
  };
}

const PLAN = JSON.stringify({
  steps: [
    { description: "Add page", files: ["index.html"] },
    { description: "Add style", files: ["css/style.css"] },
  ],
});
const F1 = JSON.stringify({ files: [{ path: "index.html", content: "<h1>hi</h1>" }] });
const F2 = "```json\n" + JSON.stringify({ files: [{ path: "css/style.css", content: "h1{}" }] }) + "\n```";

test("workspace: rejects absolute, dotdot, empty and NUL paths", () => {
  const root = tmp();
  try {
    for (const bad of ["/etc/passwd", "../x", "a/../../x", "", "a\0b", "C:\\x"]) {
      assert.throws(() => resolveInside(root, bad), WorkspaceError, bad);
    }
    assert.ok(resolveInside(root, "a/b.txt").endsWith("b.txt"));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("workspace: symlink pointing outside is rejected", () => {
  const root = tmp();
  const outside = tmp();
  try {
    symlinkSync(outside, join(root, "link"));
    assert.throws(() => writeProjectFile(root, "link/evil.txt", "x"), WorkspaceError);
    assert.equal(existsSync(join(outside, "evil.txt")), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(outside, { recursive: true, force: true });
  }
});

test("workspace: oversized file rejected, slugify is safe", () => {
  const root = tmp();
  try {
    assert.throws(() => writeProjectFile(root, "big.txt", "x".repeat(200_001)), WorkspaceError);
    assert.equal(slugify("../../Evil Name!!"), "evil-name");
    assert.equal(slugify("!!!"), "project");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("parsing: fenced json, bad plans", () => {
  assert.deepEqual(extractJson("text ```json\n{\"a\":1}\n``` more"), { a: 1 });
  assert.throws(() => extractJson("no json here"));
  assert.throws(() => parsePlan('{"steps":[]}'));
  assert.throws(() => parsePlan('{"steps":[{"description":"x","files":[]}]}'));
  assert.equal(parsePlan(PLAN).length, 2);
});

test("loop: small task produces a plan and files in the test folder", async () => {
  const { db, cleanup } = createTempDb();
  const ws = tmp();
  try {
    const gw = fakeGateway([PLAN, F1, F2]);
    const deps = { db, gateway: gw, model: "m", workspaceDir: ws };
    const { taskId, projectDir } = createAgentTask(deps, { projectName: "My Site", prompt: "make a page" });
    const r = await runAgentTask(deps, taskId, projectDir);
    assert.equal(r.status, "done");
    assert.deepEqual(r.filesWritten, ["index.html", "css/style.css"]);
    assert.equal(readFileSync(join(ws, "my-site", "index.html"), "utf8"), "<h1>hi</h1>");
    assert.equal(getTask(db, taskId)?.status, "done");
    const steps = listSteps(db, taskId);
    assert.equal(steps.length, 3);
    assert.ok(steps.every((s) => s.status === "done"));
    assert.equal(listModelCalls(db, steps[0]!.id)[0]?.routedVia, "prov/model");
    assert.ok(getTaskContext(db, taskId).some((e) => e.kind === "decision"));
  } finally {
    rmSync(ws, { recursive: true, force: true });
    cleanup();
  }
});

test("loop: invalid plan JSON gets one repair attempt", async () => {
  const { db, cleanup } = createTempDb();
  const ws = tmp();
  try {
    const gw = fakeGateway(["sorry, no json", PLAN, F1, F2]);
    const deps = { db, gateway: gw, model: "m", workspaceDir: ws };
    const { taskId, projectDir } = createAgentTask(deps, { projectName: "p", prompt: "t" });
    assert.equal((await runAgentTask(deps, taskId, projectDir)).status, "done");
  } finally {
    rmSync(ws, { recursive: true, force: true });
    cleanup();
  }
});

test("loop: two bad plans fail the task and write nothing", async () => {
  const { db, cleanup } = createTempDb();
  const ws = tmp();
  try {
    const gw = fakeGateway(["nope", "still nope"]);
    const deps = { db, gateway: gw, model: "m", workspaceDir: ws };
    const { taskId, projectDir } = createAgentTask(deps, { projectName: "p", prompt: "t" });
    const r = await runAgentTask(deps, taskId, projectDir);
    assert.equal(r.status, "failed");
    assert.equal(getTask(db, taskId)?.status, "failed");
    assert.deepEqual(r.filesWritten, []);
  } finally {
    rmSync(ws, { recursive: true, force: true });
    cleanup();
  }
});

test("loop: 429 mid-run stops as rate_limited, keeps earlier files, logs the call", async () => {
  const { db, cleanup } = createTempDb();
  const ws = tmp();
  try {
    const gw = fakeGateway([PLAN, F1, new GatewayError("Gateway returned 429", 429, 30)]);
    const deps = { db, gateway: gw, model: "m", workspaceDir: ws };
    const { taskId, projectDir } = createAgentTask(deps, { projectName: "p", prompt: "t" });
    const r = await runAgentTask(deps, taskId, projectDir);
    assert.equal(r.status, "rate_limited");
    assert.deepEqual(r.filesWritten, ["index.html"]);
    assert.equal(getTask(db, taskId)?.status, "rate_limited");
    const steps = listSteps(db, taskId);
    assert.equal(steps.at(-1)?.status, "failed");
    assert.equal(listModelCalls(db, steps.at(-1)!.id)[0]?.statusCode, 429);
  } finally {
    rmSync(ws, { recursive: true, force: true });
    cleanup();
  }
});

test("loop: gateway 500 fails the task", async () => {
  const { db, cleanup } = createTempDb();
  const ws = tmp();
  try {
    const gw = fakeGateway([new GatewayError("Gateway returned 500", 500)]);
    const deps = { db, gateway: gw, model: "m", workspaceDir: ws };
    const { taskId, projectDir } = createAgentTask(deps, { projectName: "p", prompt: "t" });
    assert.equal((await runAgentTask(deps, taskId, projectDir)).status, "failed");
  } finally {
    rmSync(ws, { recursive: true, force: true });
    cleanup();
  }
});

test("loop: escaping path or unplanned file is refused and nothing lands outside", async () => {
  for (const path of ["../escape.txt", "other.txt"]) {
    const { db, cleanup } = createTempDb();
    const ws = tmp();
    try {
      const plan = JSON.stringify({ steps: [{ description: "s", files: [path === "other.txt" ? "index.html" : path] }] });
      const bad = JSON.stringify({ files: [{ path, content: "x" }] });
      const gw = fakeGateway([plan, bad]);
      const deps = { db, gateway: gw, model: "m", workspaceDir: ws };
      const { taskId, projectDir } = createAgentTask(deps, { projectName: "p", prompt: "t" });
      const r = await runAgentTask(deps, taskId, projectDir);
      assert.equal(r.status, "failed", path);
      assert.equal(existsSync(join(ws, "escape.txt")), false);
      assert.equal(existsSync(join(projectDir, "other.txt")), false);
    } finally {
      rmSync(ws, { recursive: true, force: true });
      cleanup();
    }
  }
});
