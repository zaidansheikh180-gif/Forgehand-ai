# Hosting Forgehand (use it from any device)

Forgehand has a built-in password login, so it can sit on a public host. It refuses to listen on a non-loopback address unless `AUTH_PASSWORD` is set.

## Settings
| Name | Meaning |
| --- | --- |
| HOST | `0.0.0.0` on a host, loopback by default |
| AUTH_PASSWORD | Login password, 12+ characters |
| SESSION_SECRET | Random string, 32+ characters (signs the login cookie) |
| PUBLIC_ORIGIN | Full address(es) you open it at, comma-separated, e.g. `http://100.64.0.5:3100`. Any other Host or Origin gets 403. On Render, `https://<RENDER_EXTERNAL_HOSTNAME>` is used automatically |
| TRUST_PROXY | `1` behind a proxy that sets X-Forwarded-* (automatic on Render). Leave unset otherwise |
| LLM_BASE_URL, LLM_API_KEY | Gateway (must be reachable from the host) |
| WORKSPACE_DIR, DB_PATH | Where projects and the SQLite file live |

## What is protected
- Every page and API call needs the login cookie (HttpOnly, SameSite=Strict, 7 days, Secure whenever the request came over https). Only `/health` is open.
- 5 wrong passwords from one address locks login for 15 minutes.
- Host and Origin must match loopback or `PUBLIC_ORIGIN`; anything else gets 403.

## Render (free tier)
1. Render dashboard, New, Blueprint, pick this repo. `render.yaml` sets everything except the secrets.
2. Enter `AUTH_PASSWORD` (and `LLM_BASE_URL`, `LLM_API_KEY` when you have a gateway).
3. Open the `https://<name>.onrender.com` link and log in.

Free-tier limits: the service sleeps after about 15 minutes idle (first load takes up to a minute), and the disk is temporary, so the database and generated projects are lost on restart or redeploy. Keep anything you care about in git. A paid plan with a disk removes this.

## Phone + Tailscale (no card, no sleeping)
Forgehand keeps running in Termux on the phone. Tailscale (free Personal plan) gives the phone a private 100.x address that only your own signed-in devices can reach. Traffic is encrypted by Tailscale even though the page is plain http.

1. Install the Tailscale app on the phone and on each device you will open Forgehand from. Sign in with the same account everywhere and turn Tailscale on.
2. In the phone's Tailscale app, copy the phone's 100.x.y.z address (or its MagicDNS name).
3. In Termux, in the Forgehand folder, add the settings to `.env` (later lines win when `.env` is loaded):
```
printf 'HOST=0.0.0.0\n' >> .env
printf 'PUBLIC_ORIGIN=%s\n' 'http://100.x.y.z:3100' >> .env
printf 'SESSION_SECRET=%s\n' "$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")" >> .env
read -rs -p 'Login password (12+ chars): ' P; echo; printf 'AUTH_PASSWORD=%q\n' "$P" >> .env; unset P
```
4. Restart the server in tmux: `set -a; . ./.env; set +a; npm start`.
5. On another device with Tailscale on, open `http://100.x.y.z:3100` and log in. On the phone itself use `http://127.0.0.1:3100`.

Notes: the phone must stay on, online, with Termux kept alive (wake lock on, battery set to unrestricted for Termux and Tailscale). Only addresses listed in `PUBLIC_ORIGIN` are accepted, so the phone's Wi-Fi address gets 403. To also open it by MagicDNS name, list both origins separated by a comma.
