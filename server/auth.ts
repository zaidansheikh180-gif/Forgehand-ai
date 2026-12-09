import { createHmac, timingSafeEqual, createHash } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export interface AuthOptions {
  password: string;
  secret: string;
  now?: () => number;
}

const COOKIE = "fh_session";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;

const sha = (s: string) => createHash("sha256").update(s).digest();
export const safeEqual = (a: string, b: string): boolean => timingSafeEqual(sha(a), sha(b));

export function signSession(secret: string, expiresAt: number): string {
  const body = String(expiresAt);
  const mac = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${mac}`;
}

export function verifySession(secret: string, token: string, now: number): boolean {
  const [body, mac] = token.split(".");
  if (!body || !mac || !/^\d+$/.test(body)) return false;
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  return safeEqual(mac, expected) && Number(body) > now;
}

function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return undefined;
}

const LOGIN_HTML = (msg: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Forgehand login</title>
<style>
body{font-family:system-ui,sans-serif;margin:0;padding:16px;background:#000;color:#ececec;max-width:360px}
@media (prefers-color-scheme:light){body{background:#fff;color:#0d0d0d}input{background:#f1f1f1!important;color:#0d0d0d!important}}
input,button{font:inherit;width:100%;margin:6px 0;padding:10px;border-radius:8px;border:1px solid #444;background:#1c1c1c;color:#eee;box-sizing:border-box}
button{background:#3b6ef5;border:0}
p{color:#f08080}
</style></head><body>
<h1>Forgehand</h1>
<form method="post" action="/login">
<input type="password" name="password" placeholder="Password" autocomplete="current-password" autofocus required>
<button type="submit">Log in</button>
</form>
${msg ? `<p>${msg}</p>` : ""}
</body></html>`;

/** Installs /login, /logout and a session gate. Only /health stays open. */
export function installAuth(app: import("express").Express, opts: AuthOptions): void {
  const now = opts.now ?? Date.now;
  const fails = new Map<string, number[]>();
  const clientKey = (req: Request) => req.ip ?? req.socket.remoteAddress ?? "unknown";
  const recent = (key: string) => (fails.get(key) ?? []).filter((t) => t > now() - WINDOW_MS);

  // Secure only when the request really came over https; browsers drop Secure cookies on plain http.
  const cookieAttrs = (req: Request, maxAgeSec: number) =>
    `Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSec}${req.secure ? "; Secure" : ""}`;

  app.use((_req, res, next) => {
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  app.get("/login", (_req, res) => {
    res.type("html").send(LOGIN_HTML(""));
  });

  app.post("/login", (req: Request, res: Response) => {
    const key = clientKey(req);
    if (recent(key).length >= MAX_FAILS) {
      res.status(429).type("html").send(LOGIN_HTML("Too many attempts. Try again in 15 minutes."));
      return;
    }
    const given = typeof req.body?.password === "string" ? req.body.password : "";
    if (!given || !safeEqual(given, opts.password)) {
      fails.set(key, [...recent(key), now()]);
      res.status(401).type("html").send(LOGIN_HTML("Wrong password."));
      return;
    }
    fails.delete(key);
    const token = signSession(opts.secret, now() + SESSION_MS);
    res.setHeader("Set-Cookie", `${COOKIE}=${token}; ${cookieAttrs(req, SESSION_MS / 1000)}`);
    res.redirect(303, "/");
  });

  app.post("/logout", (req, res) => {
    res.setHeader("Set-Cookie", `${COOKIE}=; ${cookieAttrs(req, 0)}`);
    res.redirect(303, "/login");
  });

  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path === "/health") {
      next();
      return;
    }
    const token = readCookie(req, COOKIE);
    if (token && verifySession(opts.secret, token, now())) {
      next();
      return;
    }
    if (req.path.startsWith("/api/")) res.status(401).json({ error: "login required" });
    else res.redirect(303, "/login");
  });
}
