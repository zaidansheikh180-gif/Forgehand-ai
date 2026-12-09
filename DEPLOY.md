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
Forgehand keeps running in Termux. A Tailscale node inside Termux (community Termux build, https://github.com/bropines/tailscale-termux-cli) publishes it at `https://<name>.<tailnet>.ts.net` with Funnel. Anyone with the link can reach the login page, so the password is the only gate: use a long one. Funnel only forwards to `127.0.0.1`, so Forgehand stays bound to loopback.

Order matters: nothing is published until the login is set and a signed-out check passes.

1. Stop any old server and turn Funnel off while you set up. In tmux (`tmux attach -t forgehand`) press Ctrl+C, then:
```
tailscale funnel reset
curl -s -o /dev/null -w '%{http_code}\n' -m 5 http://127.0.0.1:3100/health
```
The last line must print `000` (nothing is listening). If you have not installed Tailscale yet:
```
curl -fsSL https://raw.githubusercontent.com/bropines/tailscale-termux-cli/main/remote-install.sh | bash
tailscale up --hostname=forgehand
```
`tailscale up` prints a sign-in link. Sign in with the free Personal plan.
2. Update the app: `cd ~/Forgehand-ai && git pull origin main && npm install && npm test && npm run build`
3. Learn your address without publishing anything: `tailscale status --json | grep -m1 '"DNSName"'`. It looks like `forgehand.something.ts.net.` (drop the final dot).
4. Add settings to `.env` (later lines win). Put your address in the first line:
```
printf 'PUBLIC_ORIGIN=%s\n' 'https://forgehand.YOUR-TAILNET.ts.net' >> .env
printf 'TRUST_PROXY=1\n' >> .env
printf 'SESSION_SECRET=%s\n' "$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")" >> .env
read -rs -p 'Login password (12+ chars): ' P; echo; printf 'AUTH_PASSWORD=%q\n' "$P" >> .env; unset P
```
The server refuses to start if `PUBLIC_ORIGIN` or `TRUST_PROXY` is set without `AUTH_PASSWORD`.
5. Start it, then run the signed-out check from a second Termux session (it sends no password):
```
set -a; . ./.env; set +a; npm start
bash scripts/smoke-auth.sh http://127.0.0.1:3100 forgehand.YOUR-TAILNET.ts.net
```
It must end with `ALL PASS`. If anything says FAIL, stop and do not continue.
6. Publish and check from outside:
```
tailscale funnel --bg 3100
tailscale funnel status
bash scripts/smoke-auth.sh https://forgehand.YOUR-TAILNET.ts.net
```
Open the address on another device on mobile data and log in. DNS for a new address can take up to 10 minutes. `tailscale funnel reset` turns the public link off again at any time.

`TRUST_PROXY=1` is correct here: Funnel sets the client address and https headers itself, so the login lockout counts per real client.

## Model: Google Gemini free tier
Forgehand talks to Gemini through its OpenAI-compatible endpoint. Create a key at https://aistudio.google.com/apikey, then:
```
mkdir -p ~/forgehand-workspace
printf 'WORKSPACE_DIR=%s\n' "$HOME/forgehand-workspace" >> .env
printf 'LLM_BASE_URL=%s\n' 'https://generativelanguage.googleapis.com/v1beta/openai' >> .env
read -rs -p 'Gemini API key: ' K; echo; printf 'LLM_API_KEY=%q\n' "$K" >> .env; unset K
```
Restart the server (the signed-out check above is worth re-running), open the page, and the model picker fills from Gemini's model list. Free-tier limits apply per project and a 429 stops a task as rate_limited. Check Google's pricing page for what the free tier does with your prompts.

## Phone + Tailscale, private only (alternative)
Install the Tailscale app on the phone and each device, sign in to the same account, set `HOST=0.0.0.0` and `PUBLIC_ORIGIN=http://100.x.y.z:3100` (the phone's Tailscale address), plus `SESSION_SECRET` and `AUTH_PASSWORD` as above. Open `http://100.x.y.z:3100` from devices on the tailnet. Not public, but every device needs the app.

Notes: the phone must stay on and online with Termux kept alive (wake lock on, battery unrestricted for Termux). Only addresses listed in `PUBLIC_ORIGIN` are accepted, so other addresses get 403. List several origins separated by commas.
