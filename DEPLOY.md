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

## Phone + Tailscale Funnel (no card, no sleeping, public https link)
Forgehand keeps running in Termux. A Tailscale node inside Termux (community Termux build of Tailscale, https://github.com/bropines/tailscale-termux-cli) publishes it at `https://<name>.<tailnet>.ts.net` with Funnel. Anyone with the link can reach the login page, so the password is the only gate: use a long one. Funnel only forwards to `127.0.0.1`, so Forgehand stays bound to loopback and the phone's Wi-Fi never exposes it.

1. Termux: install the Tailscale build, sign in, publish port 3100:
```
curl -fsSL https://raw.githubusercontent.com/bropines/tailscale-termux-cli/main/remote-install.sh | bash
tailscale up --hostname=forgehand
tailscale funnel --bg 3100
tailscale funnel status
```
`tailscale up` prints a sign-in link; open it and sign in (free Personal plan). If `funnel` prints a link asking you to enable HTTPS or Funnel, open it and accept. `funnel status` shows your public address. DNS for a new address can take up to 10 minutes.
2. Add settings to `.env` (later lines win). Replace the address with the one from `funnel status`:
```
printf 'PUBLIC_ORIGIN=%s\n' 'https://forgehand.YOUR-TAILNET.ts.net' >> .env
printf 'TRUST_PROXY=1\n' >> .env
printf 'SESSION_SECRET=%s\n' "$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")" >> .env
read -rs -p 'Login password (12+ chars): ' P; echo; printf 'AUTH_PASSWORD=%q\n' "$P" >> .env; unset P
```
3. Restart the server in tmux: `set -a; . ./.env; set +a; npm start`, then open the address from any device.

`TRUST_PROXY=1` is correct here: Funnel sets the client address and https headers itself. The login lockout counts per real client address.

## Model: Google Gemini free tier
Forgehand talks to Gemini through its OpenAI-compatible endpoint. Create a key at https://aistudio.google.com/apikey, then:
```
mkdir -p ~/forgehand-workspace
printf 'WORKSPACE_DIR=%s\n' "$HOME/forgehand-workspace" >> .env
printf 'LLM_BASE_URL=%s\n' 'https://generativelanguage.googleapis.com/v1beta/openai' >> .env
read -rs -p 'Gemini API key: ' K; echo; printf 'LLM_API_KEY=%q\n' "$K" >> .env; unset K
```
Restart the server, open the page, and the model picker fills from Gemini's model list. Free-tier limits apply per project and a 429 stops a task as rate_limited. Check Google's pricing page for what the free tier does with your prompts.

## Phone + Tailscale, private only (alternative)
Install the Tailscale app on the phone and each device, sign in to the same account, set `HOST=0.0.0.0` and `PUBLIC_ORIGIN=http://100.x.y.z:3100` (the phone's Tailscale address), plus `SESSION_SECRET` and `AUTH_PASSWORD` as above. Open `http://100.x.y.z:3100` from devices on the tailnet. Not public, but every device needs the app.

Notes: the phone must stay on and online with Termux kept alive (wake lock on, battery unrestricted for Termux). Only addresses listed in `PUBLIC_ORIGIN` are accepted, so other addresses get 403. List several origins separated by commas.
