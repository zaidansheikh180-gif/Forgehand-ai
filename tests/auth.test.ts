import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { createApp } from "../server/app.js";
import { loadConfig } from "../server/config.js";
import { signSession, verifySession } from "../server/auth.js";
import { createTempDb } from "./helpers.js";

const PASSWORD = "correct horse battery";
const SECRET = "s".repeat(40);

async function withApp(env: Record<string, string>, run: (base: string, host: string) => Promise<void>) {
  const t = createTempDb();
  const app = createApp(t.db, loadConfig(env));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const port = (server.address() as AddressInfo).port;
  try {
    await run(`http://127.0.0.1:${port}`, `127.0.0.1:${port}`);
  } finally {
    await new Promise((r) => server.close(r));
    t.cleanup();
  }
}

const login = (base: string, password: string) =>
  fetch(base + "/login", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "password=" + encodeURIComponent(password),
    redirect: "manual",
  });

const authEnv = { AUTH_PASSWORD: PASSWORD, SESSION_SECRET: SECRET };

test("session tokens verify, expire and reject tampering", () => {
  const t = signSession(SECRET, 2000);
  assert.equal(verifySession(SECRET, t, 1000), true);
  assert.equal(verifySession(SECRET, t, 3000), false);
  assert.equal(verifySession("x".repeat(40), t, 1000), false);
  assert.equal(verifySession(SECRET, "2000.bad", 1000), false);
  assert.equal(verifySession(SECRET, "junk", 1000), false);
});

test("AUTH_PASSWORD without SESSION_SECRET refuses to build the app", () => {
  const t = createTempDb();
  try {
    assert.throws(() => createApp(t.db, loadConfig({ AUTH_PASSWORD: PASSWORD })));
  } finally {
    t.cleanup();
  }
});

test("without auth configured, behavior is unchanged", async () => {
  await withApp({}, async (base) => {
    assert.equal((await fetch(base + "/")).status, 200);
  });
});

test("with auth, pages and API need a login; /health stays open", async () => {
  await withApp(authEnv, async (base) => {
    const home = await fetch(base + "/", { redirect: "manual" });
    assert.equal(home.status, 303);
    assert.equal(home.headers.get("location"), "/login");
    assert.equal((await fetch(base + "/api/models")).status, 401);
    assert.equal((await fetch(base + "/api/tasks/1")).status, 401);
    assert.equal((await fetch(base + "/health")).status, 200);
    assert.equal((await fetch(base + "/login")).status, 200);
  });
});

test("wrong password is rejected and locked out after 5 tries", async () => {
  await withApp(authEnv, async (base) => {
    for (let i = 0; i < 5; i++) assert.equal((await login(base, "nope")).status, 401);
    assert.equal((await login(base, PASSWORD)).status, 429);
  });
});

test("right password sets an HttpOnly strict cookie that opens the app", async () => {
  await withApp(authEnv, async (base) => {
    const r = await login(base, PASSWORD);
    assert.equal(r.status, 303);
    const cookie = r.headers.get("set-cookie") ?? "";
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Strict/);
    const pair = cookie.split(";")[0];
    const home = await fetch(base + "/", { headers: { cookie: pair } });
    assert.equal(home.status, 200);
    const out = await fetch(base + "/logout", { method: "POST", headers: { cookie: pair }, redirect: "manual" });
    assert.match(out.headers.get("set-cookie") ?? "", /Max-Age=0/);
  });
});

test("public origins are allowed only when configured; Secure cookie only over https", async () => {
  const env = { ...authEnv, PUBLIC_ORIGIN: "http://100.64.0.5:3100, https://forgehand.example.com", TRUST_PROXY: "1" };
  await withApp(env, async (base) => {
    const form = "application/x-www-form-urlencoded";
    const bad = await fetch(base + "/login", { method: "POST", headers: { origin: "https://evil.example.com" } });
    assert.equal(bad.status, 403);
    const http = await fetch(base + "/login", {
      method: "POST",
      headers: { origin: "http://100.64.0.5:3100", "content-type": form },
      body: "password=" + PASSWORD,
      redirect: "manual",
    });
    assert.equal(http.status, 303);
    assert.doesNotMatch(http.headers.get("set-cookie") ?? "", /Secure/);
    const https = await fetch(base + "/login", {
      method: "POST",
      headers: { origin: "https://forgehand.example.com", "content-type": form, "x-forwarded-proto": "https" },
      body: "password=" + PASSWORD,
      redirect: "manual",
    });
    assert.equal(https.status, 303);
    assert.match(https.headers.get("set-cookie") ?? "", /Secure/);
  });
});

test("an unlisted public origin is refused when none is configured", async () => {
  await withApp(authEnv, async (base) => {
    const r = await fetch(base + "/login", { method: "POST", headers: { origin: "http://100.64.0.5:3100" } });
    assert.equal(r.status, 403);
  });
});

test("bad PUBLIC_ORIGIN fails fast", () => {
  assert.throws(() => loadConfig({ PUBLIC_ORIGIN: "ftp://x" }));
});
