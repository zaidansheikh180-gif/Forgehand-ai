# Hosting Forgehand (use it from any device)

Forgehand has a built-in password login, so it can sit on a public host. It refuses to listen on a non-loopback address unless `AUTH_PASSWORD` is set.

## Settings
| Name | Meaning |
| --- | --- |
| HOST | `0.0.0.0` on a host, loopback by default |
| AUTH_PASSWORD | Login password, 12+ characters |
| SESSION_SECRET | Random string, 32+ characters (signs the login cookie) |
| PUBLIC_HOST | Public hostname without scheme. Render sets it automatically |
| LLM_BASE_URL, LLM_API_KEY | Gateway (must be reachable from the host) |
| WORKSPACE_DIR, DB_PATH | Where projects and the SQLite file live |

## What is protected
- Every page and API call needs the login cookie (HttpOnly, SameSite=Strict, Secure on the public host, 7 days). Only `/health` is open.
- 5 wrong passwords from one address locks login for 15 minutes.
- Host and Origin must match loopback or `PUBLIC_HOST`; anything else gets 403.

## Render (free tier)
1. Render dashboard, New, Blueprint, pick this repo. `render.yaml` sets everything except the secrets.
2. Enter `AUTH_PASSWORD` (and `LLM_BASE_URL`, `LLM_API_KEY` when you have a gateway).
3. Open the `https://<name>.onrender.com` link and log in.

Free-tier limits: the service sleeps after about 15 minutes idle (first load takes up to a minute), and the disk is temporary, so the database and generated projects are lost on restart or redeploy. Keep anything you care about in git. A paid plan with a disk removes this.
